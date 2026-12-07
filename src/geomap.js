/* Map: a real place as 3D objects, from free keyless open data. No dependencies: plain typed arrays out, no three here, so it runs in a page and in node.
   Data: OpenStreetMap through the Overpass API (buildings, roads, water, green areas) and Terrarium elevation tiles (Mapzen, AWS open data).
   The idea (pick a place, pull open data, build a 3D city in the browser) follows OpenGeoWorld by Urban Geo Analytics (MIT, https://github.com/perezjoan/opengeoworld).
   No code was copied: this is a smaller reimplementation with our own geometry. See docs/MAP.md.
   Frame: local metres, x east, y up, z south (north is -z), origin at the picked point. Terrain height is relative: its lowest point is 0.
   Everything is built in short slices (yield every ~10 ms) with progress and cancel, and feature counts are capped so a phone survives. */

export const CREDIT = 'Map data © OpenStreetMap contributors (ODbL). Elevation: Mapzen Terrarium on AWS open data. Idea after OpenGeoWorld by Urban Geo Analytics (MIT).';
export const LICENSE_URL = 'https://www.openstreetmap.org/copyright';
export const RADII = [250, 500, 1000];
export const CAPS = { 250: { buildings: 900, roads: 700, water: 80, green: 160, grid: 72 }, 500: { buildings: 1500, roads: 1100, water: 120, green: 240, grid: 88 }, 1000: { buildings: 2200, roads: 1500, water: 160, green: 300, grid: 104 } };
export const LAYERS = [['terrain', 'Terrain', '#8f8b84'], ['buildings', 'Buildings', '#dcd8d0'], ['roads', 'Roads', '#3b3b3f'], ['water', 'Water', '#6a93b5'], ['green', 'Green areas', '#86a477']];
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const TILE = z => (x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const M_LAT = 110574, M_LON = 111320;

export const abortError = () => Object.assign(new Error('Cancelled'), { name: 'AbortError' });
export const isAbort = e => !!e && (e.name === 'AbortError' || e.code === 'abort');
let ch = null; const nextTask = () => new Promise(r => { if (typeof document === 'undefined' || typeof MessageChannel === 'undefined') return setTimeout(r); if (!ch) ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
function slicer(signal) { let t = performance.now(); return async () => { if (signal && signal.aborted) throw abortError(); if (performance.now() - t > 10) { await nextTask(); t = performance.now(); if (signal && signal.aborted) throw abortError(); } }; }

/* ---------- projection ---------- */
export const project = (lat0, lon0) => { const k = Math.cos(lat0 * Math.PI / 180) * M_LON; return (lat, lon) => [(lon - lon0) * k, -(lat - lat0) * M_LAT]; };
export const unproject = (lat0, lon0) => { const k = Math.cos(lat0 * Math.PI / 180) * M_LON; return (x, z) => [lat0 - z / M_LAT, lon0 + x / k]; };
export const bboxOf = (lat, lon, r) => { const dl = r / M_LAT, dn = r / (Math.cos(lat * Math.PI / 180) * M_LON); return { s: lat - dl, n: lat + dl, w: lon - dn, e: lon + dn }; };

/* ---------- fetching ---------- */
function timed(signal, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms), f = () => c.abort(); if (signal) { if (signal.aborted) c.abort(); else signal.addEventListener('abort', f, { once: true }); } return { signal: c.signal, done: () => { clearTimeout(t); if (signal) signal.removeEventListener('abort', f); } }; }
export function overpassQuery(b) {
  const bb = `(${b.s.toFixed(6)},${b.w.toFixed(6)},${b.n.toFixed(6)},${b.e.toFixed(6)})`;
  return `[out:json][timeout:25];(way["building"]${bb};way["highway"]${bb};way["natural"="water"]${bb};way["waterway"~"^(river|stream|canal)$"]${bb};way["landuse"~"^(grass|forest|meadow|recreation_ground|village_green|cemetery)$"]${bb};way["leisure"~"^(park|garden|pitch|playground)$"]${bb};way["natural"~"^(wood|scrub|grassland)$"]${bb};relation["natural"="water"]${bb};relation["leisure"="park"]${bb};);out geom qt;`;
}
export async function fetchOverpass(b, { signal, fetchImpl = fetch } = {}) {
  let last = null;
  for (const url of OVERPASS) {
    const t = timed(signal, 30000);
    try {
      const r = await fetchImpl(url, { method: 'POST', body: 'data=' + encodeURIComponent(overpassQuery(b)), headers: { 'content-type': 'application/x-www-form-urlencoded' }, signal: t.signal });
      if (!r.ok) throw new Error('The map server answered ' + r.status);
      const j = await r.json(); t.done(); return j;
    } catch (e) { t.done(); if (signal && signal.aborted) throw abortError(); last = e; }
  }
  throw new Error('Could not reach the map servers (' + (last && last.message || 'no answer') + ')');
}
export async function geocode(q, { signal, fetchImpl = fetch } = {}) {
  const t = timed(signal, 12000);
  try {
    const r = await fetchImpl('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=' + encodeURIComponent(q), { signal: t.signal, headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('Search answered ' + r.status);
    return (await r.json()).map(x => ({ name: x.display_name, lat: +x.lat, lon: +x.lon }));
  } catch (e) { if (signal && signal.aborted) throw abortError(); throw new Error('Search failed: ' + (e.name === 'AbortError' ? 'timed out' : e.message)); } finally { t.done(); }
}

/* Terrarium: height = R*256 + G + B/256 - 32768 metres */
export const decodeTerrarium = (rgba, n = rgba.length / 4) => { const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = rgba[i * 4] * 256 + rgba[i * 4 + 1] + rgba[i * 4 + 2] / 256 - 32768; return out; };
const tileXY = (lat, lon, z) => { const n = 2 ** z, s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
export const pickZoom = (lat, r, grid) => Math.max(10, Math.min(14, Math.ceil(Math.log2(156543 * Math.cos(lat * Math.PI / 180) * grid / (2 * r)))));
async function tilePixels(url, signal, fetchImpl) {
  const t = timed(signal, 20000);
  try {
    const r = await fetchImpl(url, { signal: t.signal }); if (!r.ok) throw new Error('tile ' + r.status);
    const bmp = await createImageBitmap(await r.blob()); const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); return decodeTerrarium(g.getImageData(0, 0, 256, 256).data, 65536);
  } finally { t.done(); }
}
/* elevation sampler for the square around the pick: {hAt(x,z) metres above sea level} */
export async function fetchElevation(lat, lon, r, grid, { signal, fetchImpl = fetch } = {}) {
  const z = pickZoom(lat, r, grid), b = bboxOf(lat, lon, r), [x0, y0] = tileXY(b.n, b.w, z), [x1, y1] = tileXY(b.s, b.e, z);
  const tx0 = Math.floor(x0), ty0 = Math.floor(y0), tx1 = Math.floor(x1), ty1 = Math.floor(y1), W = (tx1 - tx0 + 1) * 256, H = (ty1 - ty0 + 1) * 256, buf = new Float32Array(W * H);
  const jobs = []; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) jobs.push(tilePixels(TILE(z)(tx, ty), signal, fetchImpl).then(px => { for (let y = 0; y < 256; y++) buf.set(px.subarray(y * 256, y * 256 + 256), ((ty - ty0) * 256 + y) * W + (tx - tx0) * 256); }));
  await Promise.all(jobs);
  const un = unproject(lat, lon);
  return { source: 'terrarium', z, hAt: (x, zz) => { const [la, lo] = un(x, zz), [fx, fy] = tileXY(la, lo, z), px = Math.max(0, Math.min(W - 1.001, (fx - tx0) * 256 - .5)), py = Math.max(0, Math.min(H - 1.001, (fy - ty0) * 256 - .5)), i = px | 0, j = py | 0, u = px - i, v = py - j, o = j * W + i; return (buf[o] * (1 - u) + buf[o + 1] * u) * (1 - v) + (buf[o + W] * (1 - u) + buf[o + W + 1] * u) * v; } };
}
/* fixture elevation: {n, h:[n*n]} over the square [-r,r], row = north to south */
export function gridElevation(f, r) { const n = f.n; return { source: 'fixture', hAt: (x, z) => { const u = Math.max(0, Math.min(n - 1.001, (x + r) / (2 * r) * (n - 1))), v = Math.max(0, Math.min(n - 1.001, (z + r) / (2 * r) * (n - 1))), i = u | 0, j = v | 0, a = u - i, c = v - j, o = j * n + i, h = f.h; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - c) + (h[o + n] * (1 - a) + h[o + n + 1] * a) * c; } }; }

/* One call for the page: download everything, tell progress, throw a readable error. Elevation that fails only flattens the ground. */
export async function loadArea({ lat, lon, radius, signal, onProgress = () => {}, fetchImpl = fetch }) {
  const cap = CAPS[radius] || CAPS[500], b = bboxOf(lat, lon, radius), warnings = [];
  onProgress('Downloading streets and buildings', .05);
  const osmP = fetchOverpass(b, { signal, fetchImpl });
  onProgress('Downloading terrain', .1);
  const elP = fetchElevation(lat, lon, radius, cap.grid, { signal, fetchImpl }).catch(e => { if (isAbort(e) || (signal && signal.aborted)) throw abortError(); warnings.push('Terrain data was not reachable, so the ground is flat.'); return null; });
  const [osm, el] = await Promise.all([osmP, elP]);
  return { lat, lon, radius, osm, elev: el, warnings };
}

/* ---------- geometry helpers ---------- */
const hash = id => { let h = 2166136261 ^ +id; h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const area2 = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
/* ear clipping on a ring [[x,z],..]; returns index triples into the ring (counter-clockwise in x/z maths, y up). Falls back to a fan if the ring is degenerate. */
export function triangulate(ring) {
  const n = ring.length; if (n < 3) return []; const idx = [...Array(n).keys()]; if (area2(ring) < 0) idx.reverse();
  const out = [], cross = (a, b, c) => (ring[b][0] - ring[a][0]) * (ring[c][1] - ring[a][1]) - (ring[b][1] - ring[a][1]) * (ring[c][0] - ring[a][0]);
  const inside = (p, a, b, c) => { const d1 = cross(a, b, p), d2 = cross(b, c, p), d3 = cross(c, a, p); return d1 >= 0 && d2 >= 0 && d3 >= 0; };
  let guard = n * n + 10;
  while (idx.length > 3 && guard-- > 0) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 1e-9) continue;
      let ok = true; for (const j of idx) { if (j === a || j === b || j === c) continue; if (inside(j, a, b, c)) { ok = false; break; } }
      if (ok) { out.push([a, b, c]); idx.splice(i, 1); cut = true; break; }
    }
    if (!cut) { for (let i = 1; i < idx.length - 1; i++) out.push([idx[0], idx[i], idx[i + 1]]); return out; }
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}
class Mesh {
  constructor() { this.p = []; }
  tri(a, b, c, up) { const cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (up && cy < 0) [b, c] = [c, b]; this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
  get tris() { return this.p.length / 9; }
  done(normal) {
    const p = new Float32Array(this.p), n = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 9) {
      let nx = 0, ny = 1, nz = 0;
      if (!normal) { const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]; nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
      for (let k = 0; k < 3; k++) { n[i + k * 3] = nx; n[i + k * 3 + 1] = ny; n[i + k * 3 + 2] = nz; }
    }
    return { positions: p, normals: n };
  }
}
/* split triangles longer than maxEdge so a flat polygon can follow the ground */
function drapeTris(tris, maxEdge, hAt, lift, out, depth = 0) {
  for (const [a, b, c] of tris) {
    const ab = Math.hypot(a[0] - b[0], a[2] - b[2]), bc = Math.hypot(b[0] - c[0], b[2] - c[2]), ca = Math.hypot(c[0] - a[0], c[2] - a[2]);
    if (depth < 3 && Math.max(ab, bc, ca) > maxEdge) {
      const m = (p, q) => [(p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2], ab_ = m(a, b), bc_ = m(b, c), ca_ = m(c, a);
      drapeTris([[a, ab_, ca_], [ab_, b, bc_], [ca_, bc_, c], [ab_, bc_, ca_]], maxEdge, hAt, lift, out, depth + 1);
    } else out.tri([a[0], hAt(a[0], a[2]) + lift, a[2]], [b[0], hAt(b[0], b[2]) + lift, b[2]], [c[0], hAt(c[0], c[2]) + lift, c[2]], true);
  }
}
const ROAD_W = { motorway: 12, trunk: 11, primary: 9, secondary: 8, tertiary: 7, residential: 6, unclassified: 6, living_street: 5, service: 3.5, pedestrian: 4, footway: 1.8, path: 1.6, cycleway: 2, steps: 1.8, track: 3, motorway_link: 6, trunk_link: 6, primary_link: 6, secondary_link: 5, tertiary_link: 5 };
const WATER_W = { river: 14, canal: 8, stream: 3 };
const GREEN_TAG = t => t.leisure === 'park' || t.leisure === 'garden' || t.leisure === 'pitch' || t.leisure === 'playground' || /^(grass|forest|meadow|recreation_ground|village_green|cemetery)$/.test(t.landuse || '') || /^(wood|scrub|grassland)$/.test(t.natural || '');
const coords = (g, P) => (g || []).map(n => P(n.lat, n.lon));
/* a ribbon along a polyline, draped; width in metres */
function ribbon(m, line, w, hAt, lift, R) {
  const pts = []; for (let i = 0; i < line.length; i++) { const p = line[i]; if (i === 0) { pts.push(p); continue; } const q = pts[pts.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]), k = Math.ceil(d / 12); for (let s = 1; s <= k; s++) pts.push([q[0] + (p[0] - q[0]) * s / k, q[1] + (p[1] - q[1]) * s / k]); }
  const runs = []; let run = []; for (const p of pts) { if (Math.abs(p[0]) <= R && Math.abs(p[1]) <= R) run.push(p); else { if (run.length > 1) runs.push(run); run = []; } } if (run.length > 1) runs.push(run);
  for (const r of runs) {
    const L = [], Rr = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const nx = -dz * w / 2, nz = dx * w / 2; L.push([r[i][0] + nx, r[i][1] + nz]); Rr.push([r[i][0] - nx, r[i][1] - nz]);
    }
    for (let i = 0; i + 1 < r.length; i++) {
      const A = [L[i][0], hAt(L[i][0], L[i][1]) + lift, L[i][1]], B = [Rr[i][0], hAt(Rr[i][0], Rr[i][1]) + lift, Rr[i][1]], C = [Rr[i + 1][0], hAt(Rr[i + 1][0], Rr[i + 1][1]) + lift, Rr[i + 1][1]], D = [L[i + 1][0], hAt(L[i + 1][0], L[i + 1][1]) + lift, L[i + 1][1]];
      m.tri(A, B, C, true); m.tri(A, C, D, true);
    }
  }
}
const clampRing = (r, R) => r.map(p => [Math.max(-R, Math.min(R, p[0])), Math.max(-R, Math.min(R, p[1]))]);
const centroid = r => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
const closed = r => r.length > 3 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1];
const num = v => { const m = /^\s*(-?\d+(?:[.,]\d+)?)/.exec(String(v || '')); return m ? +m[1].replace(',', '.') : NaN; };
export function buildingHeight(t, id) {
  let h = num(t.height); if (h > 0) return { h: Math.min(h, 400), from: 'mapped' };
  const lv = num(t['building:levels']); if (lv > 0) return { h: Math.min(lv * 3.2 + 1, 400), from: 'mapped' };
  return { h: (/^(house|detached|residential|garage|shed|hut|cabin|terrace)$/.test(t.building) ? 6.5 : 10) * (0.8 + hash(id) * .6), from: 'estimated' };
}

/* ---------- the build: data -> {layers:{terrain,buildings,roads,water,green}, stats, bounds} ---------- */
export async function buildMap(data, { signal, onProgress = () => {} } = {}) {
  const { lat, lon, radius: R } = data, cap = CAPS[R] || CAPS[500], P = project(lat, lon), tick = slicer(signal), notes = [...(data.warnings || [])];
  const els = data.osm && data.osm.elements || [];
  /* terrain */
  onProgress('Shaping the terrain', .0);
  const N = cap.grid, step = 2 * R / (N - 1), hs = new Float32Array(N * N); let lo = Infinity, hi = -Infinity;
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const h = data.elev ? data.elev.hAt(-R + i * step, -R + j * step) : 0; hs[j * N + i] = h; if (h < lo) lo = h; if (h > hi) hi = h; } await tick(); }
  if (!data.elev) lo = hi = 0;
  for (let i = 0; i < hs.length; i++) hs[i] -= lo;
  const hAt = (x, z) => { const u = Math.max(0, Math.min(N - 1.001, (x + R) / step)), v = Math.max(0, Math.min(N - 1.001, (z + R) / step)), i = u | 0, j = v | 0, a = u - i, c = v - j, o = j * N + i; return (hs[o] * (1 - a) + hs[o + 1] * a) * (1 - c) + (hs[o + N] * (1 - a) + hs[o + N + 1] * a) * c; };
  const tpos = new Float32Array(N * N * 3), tidx = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 3; tpos[o] = -R + i * step; tpos[o + 1] = hs[j * N + i]; tpos[o + 2] = -R + j * step; }
  let k = 0; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; tidx.set([a, c, b, b, c, d], k); k += 6; }
  const layers = { terrain: { positions: tpos, indices: tidx, smooth: true } };
  const dist = c => Math.hypot(c[0], c[1]);
  const poly = e => { const t = e.tags || {}; let rings = []; if (e.type === 'way') { const r = coords(e.geometry, P); if (r.length >= 4 && closed(r)) rings = [r.slice(0, -1)]; } else if (e.type === 'relation') for (const m of e.members || []) if (m.type === 'way' && m.role !== 'inner') { const r = coords(m.geometry, P); if (r.length >= 4 && closed(r)) rings.push(r.slice(0, -1)); } return { t, rings }; };
  /* buildings */
  onProgress('Raising buildings', .25);
  const B = els.filter(e => e.type === 'way' && e.tags && e.tags.building).map(e => ({ e, r: poly(e).rings[0] })).filter(x => x.r && x.r.length >= 3 && dist(centroid(x.r)) <= R * 1.05).sort((a, b) => dist(centroid(a.r)) - dist(centroid(b.r)));
  const bm = new Mesh(); let nB = 0, estB = 0;
  for (const { e, r: ring0 } of B) {
    if (nB >= cap.buildings) break;
    let ring = clampRing(ring0, R); if (ring.length > 160) continue; if (Math.abs(area2(ring)) < 4) continue;
    let gmin = Infinity, gmax = -Infinity; for (const p of ring) { const h = hAt(p[0], p[1]); if (h < gmin) gmin = h; if (h > gmax) gmax = h; }
    const { h, from } = buildingHeight(e.tags, e.id); if (from === 'estimated') estB++;
    const base = gmin - .6, top = gmax + h, c = centroid(ring);
    for (const [a, b, d] of triangulate(ring)) bm.tri([ring[a][0], top, ring[a][1]], [ring[b][0], top, ring[b][1]], [ring[d][0], top, ring[d][1]], true);
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], A = [p[0], base, p[1]], Bq = [q[0], base, q[1]], C = [q[0], top, q[1]], D = [p[0], top, p[1]];
      const ex = q[0] - p[0], ez = q[1] - p[1], mx = (p[0] + q[0]) / 2 - c[0], mz = (p[1] + q[1]) / 2 - c[1], faceOut = (ex * mz - ez * mx) > 0; // (A,B,C) has horizontal normal (-ez, ex): keep it when it points away from the centre
      if (faceOut) { bm.tri(A, Bq, C); bm.tri(A, C, D); } else { bm.tri(A, C, Bq); bm.tri(A, D, C); }
    }
    nB++; if (nB % 25 === 0) { onProgress('Raising buildings', .25 + .3 * nB / Math.min(B.length, cap.buildings)); } await tick();
  }
  layers.buildings = bm.done(false);
  /* roads */
  onProgress('Laying roads', .6);
  const RD = els.filter(e => e.type === 'way' && e.tags && e.tags.highway && !e.tags.tunnel && ROAD_W[e.tags.highway]).map(e => ({ e, l: coords(e.geometry, P) })).filter(x => x.l.length > 1).sort((a, b) => dist(a.l[0]) - dist(b.l[0]));
  const rm = new Mesh(); let nR = 0;
  for (const { e, l } of RD) { if (nR >= cap.roads) break; ribbon(rm, l, num(e.tags.width) > 0 ? Math.min(num(e.tags.width), 30) : ROAD_W[e.tags.highway], hAt, .22, R); nR++; if (nR % 30 === 0) await tick(); }
  layers.roads = rm.done(true);
  /* water */
  onProgress('Filling water', .75);
  const wm = new Mesh(); let nW = 0;
  const WP = els.filter(e => e.tags && (e.tags.natural === 'water' || e.tags.water)).map(poly).filter(x => x.rings.length);
  for (const { rings } of WP) { if (nW >= cap.water) break; for (const r0 of rings) { const ring = clampRing(r0, R); if (ring.length > 200) continue; let mn = Infinity; for (const p of ring) mn = Math.min(mn, hAt(p[0], p[1])); for (const [a, b, d] of triangulate(ring)) wm.tri([ring[a][0], mn + .12, ring[a][1]], [ring[b][0], mn + .12, ring[b][1]], [ring[d][0], mn + .12, ring[d][1]], true); } nW++; await tick(); }
  for (const e of els) { if (nW >= cap.water) break; if (e.type === 'way' && e.tags && WATER_W[e.tags.waterway]) { const l = coords(e.geometry, P); if (l.length > 1) { ribbon(wm, l, WATER_W[e.tags.waterway], hAt, .18, R); nW++; } } }
  layers.water = wm.done(true);
  /* green areas */
  onProgress('Planting green areas', .85);
  const gm = new Mesh(); let nG = 0;
  const GP = els.filter(e => e.tags && GREEN_TAG(e.tags) && !(e.tags.natural === 'water')).map(poly).filter(x => x.rings.length);
  for (const { rings } of GP) { if (nG >= cap.green) break; for (const r0 of rings) { const ring = clampRing(r0, R); if (ring.length > 200 || Math.abs(area2(ring)) < 20) continue; const tr = triangulate(ring).map(([a, b, d]) => [[ring[a][0], 0, ring[a][1]], [ring[b][0], 0, ring[b][1]], [ring[d][0], 0, ring[d][1]]]); drapeTris(tr, 18, hAt, .1, gm); } nG++; await tick(); }
  layers.green = gm.done(true);
  const total = { buildings: B.length, roads: RD.length, water: WP.length, green: GP.length };
  const shown = { buildings: nB, roads: nR, water: nW, green: nG };
  for (const key of Object.keys(total)) if (total[key] > shown[key]) notes.push(`Showing ${shown[key]} of ${total[key]} ${key} nearest the centre, so it stays light on a phone.`);
  if (!data.elev) notes.push('No terrain data: the ground is flat.');
  onProgress('Done', 1);
  return { layers, hAt, bounds: { half: R, height: hi - lo }, stats: { shown, total, estimatedHeights: estB, relief: +(hi - lo).toFixed(1), triangles: Object.fromEntries(Object.entries(layers).map(([n, l]) => [n, l.indices ? l.indices.length / 3 : l.positions.length / 9])) }, notes, origin: { lat, lon, radius: R }, source: { osm: !!(data.osm && data.osm.elements), elevation: data.elev ? data.elev.source : 'none' } };
}
