// SurfaceMap: the one answer to "what is on the ground here?" for the streamed world. No three.js, no DOM: plain typed arrays, so node can test it.
// Each loaded tile gets a 2 m raster of surface classes made from the SAME records the meshes are made from (road centrelines + the width the road mesh uses, pavements, paths,
// building footprints, parks, water, beach). Anything that wants to place something on the ground asks here: tree scatter, terrain vertex colour, props, later pedestrians
// and decals. Nothing here is saved: it is derived from the tile data, so it is rebuilt when a tile loads or a feature is edited (`rebuildTile`).
import { Squares } from './nearby.js';
import { CLASSES, laneInfo, carriageWidth, resample, roadEndCaps } from './roads.js';
import { doorway } from './homeplan.js';

export const SURF = { NONE: 0, GREEN: 1, WATER: 2, BEACH: 3, PAVEMENT: 4, PATH: 5, ROAD: 6, BUILDING: 7, PLAZA: 8, APRON: 9, YARD: 10 };   // PLAZA: the hard ground between buildings in a city centre. YARD: earth that feet and wheels have worn bare
export const SURF_NAME = Object.fromEntries(Object.entries(SURF).map(([k, v]) => [v, k.toLowerCase()]));
export const CELL = 2;                                  // metres per cell
const GREEN_KINDS = new Set(['park', 'grass', 'wood', 'scrub', 'pitch', 'rock']);
const PAVE_FROM = 0.1, PAVE_TO = 1.7;                   // the sidewalk ribbon in roadGeometries spans width/2 + 0.1 .. width/2 + 1.7 on each side
export const roadWidth = r => carriageWidth(r);

function fillPoly(g, n, p, v) {   // p: flat metres [x,z,...] tile-local
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < p.length; i += 2) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < z0) z0 = p[i + 1]; if (p[i + 1] > z1) z1 = p[i + 1]; }
  const j0 = Math.max(0, Math.floor(z0 / CELL)), j1 = Math.min(n - 1, Math.floor(z1 / CELL)), i0 = Math.max(0, Math.floor(x0 / CELL)), i1 = Math.min(n - 1, Math.floor(x1 / CELL));
  for (let j = j0; j <= j1; j++) {
    const z = (j + 0.5) * CELL, xs = [];
    for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) { const za = p[a + 1], zb = p[b + 1]; if ((za > z) !== (zb > z)) xs.push((p[b] - p[a]) * (z - za) / (zb - za) + p[a]); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.max(i0, Math.ceil(xs[k] / CELL - 0.5)), b = Math.min(i1, Math.floor(xs[k + 1] / CELL - 0.5)); for (let i = a; i <= b; i++) g[j * n + i] = Math.max(g[j * n + i], v); }
  }
}
/* paint cells whose centre is between `d0` and `d1` of the polyline (a band), never lowering a class already painted that beats `v` */
/* the way a street runs, as 160 to 254 over a quarter turn: paving joints look the same every ninety degrees */
/* in steps of three degrees: pieces of one street share a step, so its slabs do not start again at every bend in the survey */
export const heading = (dx, dz) => 160 + Math.round((Math.round((((Math.atan2(dz, dx) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) / (Math.PI / 2) * 30) % 30) / 30 * 94);
function paintBand(g, n, pts, d0, d1, v, over, dir = null) {
  for (let s = 0; s + 1 < pts.length; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, way = dir && heading(dx, dz);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - d1) / CELL)), i1 = Math.min(n - 1, Math.floor((Math.max(ax, bx) + d1) / CELL));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - d1) / CELL)), j1 = Math.min(n - 1, Math.floor((Math.max(az, bz) + d1) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d >= d0 && d <= d1 && over(g[j * n + i], v)) { g[j * n + i] = Math.max(g[j * n + i], v); if (dir) dir[j * n + i] = way; }
    }
  }
}
const stronger = (cur, v) => cur < v;                   // classes are ordered by how hard they exclude vegetation

/* Build the class raster for a tile record (the parsed tile json). `size` metres square. In one go it takes 50 to 120 ms, which is a dropped frame for every square you drive into: the world takes it a step at a time. */
export function rasterizeTile(data, size, portDry = null) { const g = rasterizeSteps(data, size, portDry); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export function* rasterizeSteps(data, size, portDry = null) {
  let k = 0; const some = every => ++k % every === 0;
  const n = Math.ceil(size / CELL), g = new Uint8Array(n * n), dir = new Uint8Array(n * n), counts = new Uint32Array(10);
  for (const a of data.areas || []) {
    const v = GREEN_KINDS.has(a.k) ? SURF.GREEN : a.k === 'water' ? SURF.WATER : a.k === 'beach' || a.k === 'sand' ? SURF.BEACH : 0; if (!v) continue;
    fillPoly(g, n, a.p.map(q => q / 10), v); if (some(6)) yield;
  }
  const roads = []; yield;
  for (const r of [...data.roads || [], ...data.near || []]) {
    const cls = CLASSES[r.c]; if (!cls || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue;
    const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]); if (pts.length < 2) continue;
    roads.push({ r, cls, pts, info: laneInfo(r) });
  }
  for (const b of data.buildings || []) { fillPoly(g, n, b.p.map(q => q / 10), SURF.BUILDING); if (some(120)) yield; } yield;
  for (const { r, cls, pts, info } of roads) { if (some(30)) yield;   // pavements first, so a road always wins where two meet
    const bridge = r.bridge && r.bridge !== 'no'; if (!cls.car || cls.w < 4 || bridge || info.sidewalk === 'none') continue;
    const hw = roadWidth(r, cls, info) / 2; paintBand(g, n, pts, hw + PAVE_FROM, hw + PAVE_TO, SURF.PAVEMENT, (c, v) => c !== SURF.ROAD && c !== SURF.PATH && stronger(c, v), dir);
  }
  yield; for (const { cls, pts, r, info } of roads) { if (some(60)) yield; if (cls.car) continue; paintBand(g, n, pts, 0, Math.max(cls.w, 1.6) / 2 + 0.3, SURF.PATH, (c, v) => c !== SURF.ROAD && stronger(c, v)); void r; void info; }
  yield; for (const { r, cls, pts, info } of roads) { if (some(60)) yield; if (!cls.car) continue; if (r.air?.some(v => v > 1.3)) { const sub = resample(pts, 5), w = roadWidth(r, cls, info) / 2; if (sub.length === r.air.length) { for (let i = 1; i < sub.length; i++) { const up = Math.min(r.air[i], r.air[i - 1]) > 1.3; paintBand(g, n, [sub[i - 1], sub[i]], 0, w, up ? SURF.PATH : SURF.ROAD, up ? c => c !== SURF.ROAD : () => true); } continue; } }   /* under a raised road lies bare earth */
    paintBand(g, n, pts, 0, roadWidth(r, cls, info) / 2, SURF.ROAD, () => true); }
  for (let e = 0, E = data.roadEndsChecked?data.ends:roadEndCaps(data); e < E.length; e += 7) if (E[e + 6] === 0) { const c = [[E[e] / 10, E[e + 1] / 10], [E[e] / 10 + 0.01, E[e + 1] / 10]], R = E[e + 5] / 10; paintBand(g, n, c, 0, R + 0.6, SURF.ROAD, () => true); paintBand(g, n, c, R, R + 2.4, SURF.PAVEMENT, stronger); }   // turning circles
  for (const b of data.hard?.bands || []) paintBand(g, n, b.p, 0, b.w, SURF.PATH, stronger); for (const p of data.hard?.polys || []) fillPoly(g, n, p, SURF.APRON);   // runways, circuits and aprons (venues.js)
  // Mapped concrete/asphalt port yards are open working hardstand, not grass,
  // inventable plots, or replacement roads. Explicit water, vegetation,
  // footprints, pavement and carriageways already rasterized always win.
  let portFinish=null;
  for(const a of data.areas||[]){if(a.k!=='portyard'||!['concrete','asphalt'].includes(a.surface))continue;portFinish ||= new Uint8Array(n*n);fillPoly(portFinish,n,a.p.map(v=>v/10),a.surface==='concrete'?2:1);yield;}
  if(portFinish){for(let q=0;q<g.length;q++)if(portFinish[q]){if(g[q]===SURF.NONE&&(!portDry||portDry((q%n+.5)*CELL,(Math.floor(q/n)+.5)*CELL))){g[q]=SURF.APRON;}else if(g[q]!==SURF.APRON)portFinish[q]=0;if(q&&q%32768===0)yield;}}
  yield; yield* pave(g, n, data); yield; lawns(g, n); yield; if (!data.country) { yield* tidySteps(g, n); yield; }
  for (let i = 0; i < g.length; i++) counts[g[i]]++;
  /* the paving runs on from the kerb to the wall behind it, six metres at most, over any footway mapped on it */
  for (let k = 0, on = dir; k < 3; k++) { yield; const was = on.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; if (on[q] || g[q] !== SURF.PLAZA && g[q] !== SURF.PATH) continue; on[q] = was[q - 1] || was[q + 1] || was[q - n] || was[q + n]; } }
  return { n, g, dir, counts, ...(portFinish?{portFinish}:{}) };
}

/* What is left over behind that, when it is small: a court, an entry, the gap between two houses. The street's slabs run on into it, instead of a second paving a few metres wide. */
export const CORNER = 400;   // cells of 2 m by 2 m
export function corners(g, n, dir) {
  const seen = new Uint8Array(n * n), on = q => g[q] === SURF.PLAZA && !dir[q];
  for (let s = 0; s < n * n; s++) {
    if (seen[s] || !on(s)) continue; const l = [s]; seen[s] = 1; let rim = [];
    for (let k = 0; k < l.length; k++) { const q = l[k], i = q % n; for (const e of [i ? -1 : 0, i < n - 1 ? 1 : 0, -n, n]) { const o = q + e; if (!e || o < 0 || o >= n * n) continue; if (dir[o] && g[o] !== SURF.ROAD) rim.push([q, dir[o]]); else if (!seen[o] && on(o)) { seen[o] = 1; l.push(o); } } }
    if (l.length > CORNER || !rim.length) continue; const mine = new Set(l); while (rim.length) { const next = []; for (const [q, v] of rim) { if (!mine.delete(q)) continue; dir[q] = v; const i = q % n; for (const e of [i ? -1 : 0, i < n - 1 ? 1 : 0, -n, n]) if (e && mine.has(q + e)) next.push([q + e, v]); } rim = next; }
  }
}

/* In a town, bits of lawn or sand too small to be one are paved over: a row of single squares along an alley is drawn as a string of blobs. A soft square stays when most of some three by three round it is soft too, and when its patch is bigger than a parked car. */
const mild = c => c === SURF.NONE || c === SURF.GREEN || c === SURF.BEACH, laid = c => c === SURF.PLAZA || c === SURF.PATH || c === SURF.APRON;
export function tidy(g, n) { const s = tidySteps(g, n); for (;;) { const r = s.next(); if (r.done) return r.value; } }
function* tidySteps(g, n) {
  let made = 0; for (let pass = 0; pass < 2; pass++) {
    const full = new Uint8Array(n * n), keep = new Uint8Array(n * n); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; let k = 0; for (let b = -n; b <= n; b += n) for (let a = -1; a < 2; a++) if (mild(g[q + a + b])) k++; if (k >= 7) full[q] = 1; if (i === 1 && j % 125 === 0) yield; } yield;
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; if (full[q]) for (let b = -n; b <= n; b += n) for (let a = -1; a < 2; a++) keep[q + a + b] = 1; } yield;
    for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) { const q = j * n + i; if (!mild(g[q]) || keep[q]) continue; if (g[q - 1] === SURF.PLAZA || g[q + 1] === SURF.PLAZA || g[q - n] === SURF.PLAZA || g[q + n] === SURF.PLAZA) { g[q] = SURF.PLAZA; made++; } } yield;
  }
  const seen = new Uint8Array(n * n); for (let s = 0; s < n * n; s++) { if (seen[s] || !mild(g[s])) continue; const l = [s]; seen[s] = 1; let hard = 0, rim = 0, edge = false; for (let k = 0; k < l.length; k++) { const q = l[k], i = q % n; if (!i || i === n - 1 || q < n || q >= n * (n - 1)) edge = true; for (const e of [i ? -1 : 0, i < n - 1 ? 1 : 0, -n, n]) { const o = q + e; if (!e || o < 0 || o >= n * n) continue; if (mild(g[o])) { if (!seen[o]) { seen[o] = 1; l.push(o); } } else { rim++; if (laid(g[o]) || g[o] === SURF.PAVEMENT || g[o] === SURF.ROAD) hard++; } } } if (!edge && l.length <= 9 && hard > rim * .8) { for (const q of l) g[q] = SURF.PLAZA; made += l.length; } }
  return made;
}
/* A park is mapped to its own fence, a metre or two short of the pavement. What is left between them belongs to the lawn: paved, it is a row of scallops along the straight edge of the pavement. */
export function lawns(g, n) {
  const back = []; for (let j = 4; j < n - 4; j++) for (let i = 4; i < n - 4; i++) { const q = j * n + i; if (g[q] !== SURF.PLAZA) continue;
    for (const e of [1, n, n + 1, n - 1]) { let a = -1, b = -1, w = 1; for (let k = 1; k < 4 && a < 0; k++) { const c = g[q + e * k]; if (c === SURF.PLAZA) w++; else a = c; } for (let k = 1; k < 4 && b < 0; k++) { const c = g[q - e * k]; if (c === SURF.PLAZA) w++; else b = c; } const street = c => c === SURF.PAVEMENT || c === SURF.PATH; if (w < 4 && (a === SURF.GREEN && (b === SURF.GREEN || street(b)) || b === SURF.GREEN && street(a))) { back.push(q); break; } } }
  for (const q of back) g[q] = SURF.GREEN; return back.length;
}
/* Where buildings stand shoulder to shoulder, or the map says shops and industry, nothing grows between them: that ground is paved. Judged on 20 m blocks over a 100 m neighbourhood. */
function* pave(g, n, data) {
  const B = 10, m = Math.ceil(n / B), built = new Float32Array(m * m), trade = new Uint8Array(n * n), sum = new Float64Array((m + 1) * (m + 1));
  for (const a of data.areas || []) if (/^(commercial|retail|industrial)$/.test(a.k)) fillPoly(trade, n, a.p.map(q => q / 10), 1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (g[j * n + i] === SURF.BUILDING) built[(j / B | 0) * m + (i / B | 0)]++;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) sum[(j + 1) * (m + 1) + i + 1] = built[j * m + i] + sum[j * (m + 1) + i + 1] + sum[(j + 1) * (m + 1) + i] - sum[j * (m + 1) + i];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 2), b = Math.min(m, i + 3), c = Math.max(0, j - 2), d = Math.min(m, j + 3), k = (sum[d * (m + 1) + b] - sum[c * (m + 1) + b] - sum[d * (m + 1) + a] + sum[c * (m + 1) + a]) / ((b - a) * (d - c) * B * B);
    const dense = k > 0.24; if (!dense && k < 0.1) continue;
    for (let y = j * B; y < Math.min(n, (j + 1) * B); y++) for (let x = i * B; x < Math.min(n, (i + 1) * B); x++) { const q = y * n + x; if (g[q] === SURF.NONE && (dense || trade[q])) g[q] = SURF.PLAZA; }
  }
  yield;
  // the leftover strip between a pavement and the wall behind it is paved too, wherever the building stands right at the street
  for (let j = 3; j < n - 3; j++) for (let i = 3; i < n - 3; i++) { const q = j * n + i; if (g[q] !== SURF.NONE) continue; for (const e of [1, n]) { let a = 0, b = 0; for (let k = 1; k < 4; k++) { a = a || (g[q + e * k] || 0); b = b || (g[q - e * k] || 0); } const by = c => c === SURF.PAVEMENT || c === SURF.ROAD; if ((a === SURF.PAVEMENT && b === SURF.BUILDING) || (b === SURF.PAVEMENT && a === SURF.BUILDING) || !data.country && by(a) && by(b) && (a === SURF.PAVEMENT || b === SURF.PAVEMENT)) {   /* and so is a wedge between two streets */ g[q] = SURF.PLAZA; break; } } }
  yield;
  // a sliver of grass or sand between a pavement and the footpath beside it is no lawn: both are one pavement
  if (!data.country) { const fill = []; for (let j = 3; j < n - 3; j++) for (let i = 3; i < n - 3; i++) { const q = j * n + i, c = g[q]; if (c !== SURF.NONE && c !== SURF.GREEN && c !== SURF.BEACH) continue; for (const e of [1, n]) { let a = 0, b = 0; for (let k = 1; k < 4; k++) { const A = g[q + e * k], B = g[q - e * k]; if (!a && A >= SURF.PAVEMENT) a = A; if (!b && B >= SURF.PAVEMENT) b = B; } if (a === SURF.PAVEMENT && b === SURF.PATH || a === SURF.PATH && b === SURF.PAVEMENT) { fill.push(q); break; } } } for (const q of fill) g[q] = SURF.PLAZA; }
}

/* What a paved block is laid with: 1 tar, 2 concrete, 3 brick, 4 gravel, times 12 (under the 64 where the angle of a pavement starts). One finish from street to street, the houses in between included, so a square never changes from tar to sand half way across.
   A block that runs over the edge of the square is concrete, because its other half cannot be asked. The two cells round it carry the same code, for the ragged edge. */
export const FINISH_STEP = 12;
export function finishes(g, n, rural = false) {
  const f = new Uint8Array(n * n), on = c => c === SURF.PLAZA || c === SURF.APRON, one = c => on(c) || c === SURF.BUILDING || c === SURF.YARD, stack = new Int32Array(n * n);
  for (let s = 0; s < n * n; s++) { if (f[s] || !on(g[s])) continue; let top = 0, size = 0, edge = false; const mine = []; stack[top++] = s; f[s] = 255;
    while (top) { const q = stack[--top], i = q % n; mine.push(q); size++; if (i === 0 || i === n - 1 || q < n || q >= n * (n - 1)) edge = true; for (const e of [i ? -1 : 0, i < n - 1 ? 1 : 0, -n, n]) { const k = q + e; if (e && k >= 0 && k < n * n && !f[k] && one(g[k])) { f[k] = 255; stack[top++] = k; } } }
    const h = Math.abs(Math.sin(s * 12.9898 + size * 78.233) * 43758.5453) % 1, kind = edge ? 2 : rural && h > .6 ? 4 : h < .36 ? 1 : h < .7 ? 2 : 3; for (const q of mine) f[q] = kind * FINISH_STEP; }
  for (let q = 0; q < n * n; q++) if (!on(g[q])) f[q] = 0;
  for (let r = 0; r < 2; r++) { const was = f.slice(); for (let q = n + 1; q < n * n - n - 1; q++) if (!was[q]) f[q] = was[q - 1] || was[q + 1] || was[q - n] || was[q + n]; }
  return f;
}
export class SurfaceMap {
  constructor(tileSize = 1000) { this.T = tileSize; this.tiles = new Squares(); this.version = 0; }
  addTile(tk, data, ox, oz, portDry = null) { const g = this.addSteps(tk, data, ox, oz, portDry); for (;;) { const r = g.next(); if (r.done) return r.value; } }
  /* the same a step at a time; the square is only here after the last one */
  *addSteps(tk, data, ox, oz, portDry = null) { const r = yield* rasterizeSteps(data, this.T,portDry); this.tiles.set(tk, { ...r, portDry, rural: !!data.country && !data.town, ox, oz, rev: ++this.version }); return r.counts; }
  rebuildTile(tk, data) { const t = this.tiles.get(tk); if (!t) return null; return this.addTile(tk, data, t.ox, t.oz,t.portDry); }   // called after an edit that changes roads or buildings of that tile
  removeTile(tk) { this.tiles.delete(tk); }
  tileFor(x, z) { return this.tiles.cell(Math.floor(x / this.T), Math.floor(z / this.T)); }
  /* class id at region metres; NONE where no tile is loaded */
  classAt(x, z) {
    const t = this.tileFor(x, z); if (!t) return SURF.NONE;
    const i = Math.floor((x - t.ox) / CELL), j = Math.floor((z - t.oz) / CELL); if (i < 0 || j < 0 || i >= t.n || j >= t.n) return SURF.NONE;
    return t.g[j * t.n + i];
  }
  /* a mapped footway that runs over paving is part of that paving: no second strip is laid on top of it. Tile metres */
  pavedRound(tk, x, z) { const t = this.tiles.get(tk); if (!t) return false; let k = 0; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]]) { const i = Math.floor((x + a) / CELL), j = Math.floor((z + b) / CELL), c = i < 0 || j < 0 || i >= t.n || j >= t.n ? 0 : t.g[j * t.n + i]; if (c === SURF.PAVEMENT || c === SURF.PLAZA || c === SURF.BUILDING || c === SURF.ROAD) k++; } return k >= 5; }
  nameAt(x, z) { return SURF_NAME[this.classAt(x, z)]; }
  /* Is a plant of this radius allowed here? Roads, pavements, paths, buildings, water and beach exclude it, with a margin of `r` all round. `allow` lists classes a deliberate planting may use
     (street trees in tree pits: ['PAVEMENT']). Accidental growth (scatter) passes nothing. */
  vegetationOk(x, z, r = 0.5, allow = []) { if (doorway(x, z, r)) return false;
    const ok = c => c === SURF.NONE || c === SURF.GREEN || allow.includes(SURF_NAME[c].toUpperCase());
    if (!ok(this.classAt(x, z))) return false;
    if (r <= 0) return true;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (!ok(this.classAt(x + Math.cos(a) * r, z + Math.sin(a) * r))) return false; }
    return true;
  }
  /* tile-local accessor for terrain colouring: fraction (0..1) of the 5 samples around (lx,lz) that are paved or built */
  pavedNear(tk, lx, lz, q) {
    const t = this.tiles.get(tk); if (!t) return 0; let hit = 0;
    for (const [dx, dz] of [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]]) {
      const i = Math.floor((lx + dx) / CELL), j = Math.floor((lz + dz) / CELL); if (i < 0 || j < 0 || i >= t.n || j >= t.n) continue;
      const c = t.g[j * t.n + i]; if (c >= SURF.PAVEMENT && c < SURF.PLAZA) hit++;
    }
    return hit / 5;
  }
  /* lay a surface under a plot, turned by yaw (tile-local metres), wherever nothing but open ground is mapped. True when something changed. */
  pave(tk, x, z, yaw, w, d, cls) {
    const t = this.tiles.get(tk); if (!t) return false; const s = Math.sin(yaw), c = Math.cos(yaw), R = Math.hypot(w, d); let hit = false;
    for (let j = Math.max(0, Math.floor((z - R) / CELL)); j <= Math.min(t.n - 1, Math.floor((z + R) / CELL)); j++) for (let i = Math.max(0, Math.floor((x - R) / CELL)); i <= Math.min(t.n - 1, Math.floor((x + R) / CELL)); i++) {
      const dx = (i + .5) * CELL - x, dz = (j + .5) * CELL - z, q = j * t.n + i; if (Math.abs(dx * c - dz * s) > w || Math.abs(dx * s + dz * c) > d || t.g[q] !== SURF.NONE && t.g[q] !== SURF.GREEN) continue; t.g[q] = cls; hit = true; }
    return hit;
  }
  /* the ground of every yard at once: f(x, z) gives its class or 0. Roads, pavements, paths, buildings and water stay as they are */
  paint(tk, f) { const t = this.tiles.get(tk); if (!t) return false; let hit = false; for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const q = j * t.n + i, g = t.g[q]; if (g !== SURF.NONE && g !== SURF.PLAZA && g !== SURF.GREEN) continue; const c = f((i + .5) * CELL, (j + .5) * CELL); if (c && c !== g) { t.g[q] = c; hit = true; } } return hit; }
  /* the same raster for the ground shader: red where the ground is hard, green where feet and tyres keep the grass worn (beside roads, paths and walls), blue under forecourts and a quarter of it under roads, alpha where it is a pavement */
  groundPixels(tk) {
    const t = this.tiles.get(tk); if (!t) return null; const { n, g } = t, dir = t.dir || new Uint8Array(n * n), d = new Uint8Array(n * n * 4), firm = c => c === SURF.PLAZA || c === SURF.PAVEMENT;
    if (t.dir) corners(g, n, dir);   // also over what the yards laid since
    /* the strip along the kerb is a mesh of its own with a straight edge. The land under it is hard only where more paving goes on behind it: beside a lawn, 2 m squares would show past that edge as blobs */
    const on = q => { for (const e of [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1, 2, -2, 2 * n, -2 * n]) { const c = g[q + e]; if (c === SURF.PLAZA || c === SURF.APRON) return true; } return false; };
    /* a road's own edge squares are wider than the tar, most of all where a lane comes in at an angle. With only soft ground beside them they are trodden earth, or a corner of grey paving sticks out of the lawn */
    const soft = c => c === SURF.GREEN || c === SURF.NONE || c === SURF.BEACH || c === SURF.YARD, verge = q => { let k = 0; for (const e of [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]) { const c = g[q + e]; if (c === undefined || c === SURF.ROAD || c === SURF.PATH) continue; if (!soft(c)) return false; k++; } return k > 0; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, c = g[q]; if (c === SURF.APRON) {d[q*4]=255;d[q*4+2]=t.portFinish?.[q]===1?64:255;} else if (c === SURF.PLAZA || c === SURF.PAVEMENT && on(q)) d[q * 4] = 255; else if (c === SURF.ROAD && !t.rural) { if (!verge(q)) { d[q * 4] = 255; d[q * 4 + 2] = 64; } } else if (c === SURF.BUILDING) { d[q * 4] = 128; let hard = 0; for (const e of [1, -1, n, -n, 2, -2, 2 * n, -2 * n]) if (g[q + e] === SURF.PLAZA) hard = 255; else if (g[q + e] === SURF.NONE) hard ||= 90; d[q * 4] = hard || 128; }
      if (c === SURF.PATH || c === SURF.PAVEMENT || c === SURF.BUILDING || c === SURF.ROAD || c === SURF.YARD) d[q * 4 + 1] = 255; if (c === SURF.PATH && (dir[q] || firm(g[q - 1]) || firm(g[q + 1]) || firm(g[q - n]) || firm(g[q + n]))) d[q * 4] = 255; if (c === SURF.PAVEMENT || dir[q] && (c === SURF.PLAZA || c === SURF.PATH)) d[q * 4 + 3] = dir[q] || 160; }
    /* a boundary that runs across the squares is a staircase, and the shader's halfway line between two steps is a wave. Where only paving and soft ground meet, the steps are smoothed out first, so that line runs straight */
    { const free = new Uint8Array(n * n), ok = c => c === SURF.PLAZA || c === SURF.NONE || c === SURF.GREEN || c === SURF.BEACH || c === SURF.PATH; for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; let all = true, a = 0, b = 0; for (let y = -n; y <= n && all; y += n) for (let x = -1; x < 2; x++) { const c = g[q + x + y]; if (!ok(c)) { all = false; break; } if (d[(q + x + y) * 4] > 127) a++; else b++; } free[q] = all && a && b ? 1 : 0; }
      for (let k = 0; k < 2; k++) { const was = new Uint8Array(n * n); for (let q = 0; q < n * n; q++) was[q] = d[q * 4]; for (let q = n + 1; q < n * n - n - 1; q++) if (free[q]) d[q * 4] = Math.round((was[q] * 4 + 2 * (was[q - 1] + was[q + 1] + was[q - n] + was[q + n]) + was[q - n - 1] + was[q - n + 1] + was[q + n - 1] + was[q + n + 1]) / 16); } }
    const f = finishes(g, n, t.rural); for (let q = 0; q < n * n; q++) if (g[q] === SURF.GREEN) d[q * 4 + 3] = 64; else if (g[q]===SURF.APRON&&t.portFinish?.[q])d[q*4+3]=t.portFinish[q]*FINISH_STEP; else if (f[q] && !d[q * 4 + 3]) d[q * 4 + 3] = f[q];
    return { n, data: d };
  }
  stats() { const out = {}; for (const [k, t] of this.tiles) out[k] = Object.fromEntries([...t.counts].map((c, i) => [SURF_NAME[i], c]).filter(x => x[1])); return out; }
}
