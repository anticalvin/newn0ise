// Every town, street, farm and dam in South Africa outside the three detailed city regions. tools/world/country.py packs OpenStreetMap into quarter-degree cells; this file reads the
// cells near you and turns each square kilometre into the same tile record the cities use, so roads, traffic, people, shops, police and missions work in Upington exactly as they do in
// Cape Town. Streets, footprints, names and land use are mapped data. Ground height comes from the national relief, storeys are inferred where nobody mapped them, and houses are filled in
// (hs: 'infill') along streets whose houses nobody has drawn yet. No three.js here, so node can test it.
import { mappedBusinessFields, sourceBusinessName } from './business-display.js';
import { CLASSES, resample, markTight } from './roads.js';
import { span } from './railbridges.js';

export const LINE = ['secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'track', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'motorway', 'trunk', 'primary', 'river', 'rail'];
const RIVER = 15, RAIL = 16, TRACK = 6;
export const AREA = ['water', 'water', 'wood', 'scrub', 'park', 'grass', 'pitch', 'farmland', 'vineyard', 'orchard', 'residential', 'commercial', 'industrial', 'beach', 'rock', 'wetland'];
const KIND = ['yes', 'house', 'hut', 'apartments', 'retail', 'hotel', 'industrial', 'silo', 'church', 'mosque', 'school', 'greenhouse', 'shed'];
const S = 1000, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---- cell file -> plain columns (coordinates still 0..65535, y north) ---- */
export function decode(u8) {
  let o = 4; const len = new DataView(u8.buffer, u8.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + len))); o += len; const [L, LP, A, AP, B, SP = -1] = head.n;
  const bytes = n => u8.subarray(o, o += n), varint = n => { const r = new Uint32Array(n); for (let i = 0; i < n; i++) { let v = 0, s = 0, b; do { b = u8[o++]; v |= (b & 127) << s; s += 7; } while (b & 128); r[i] = v; } return r; }, zig = n => { const r = new Uint16Array(n); let p = 0; for (let i = 0; i < n; i++) { let v = 0, s = 0, b; do { b = u8[o++]; v |= (b & 127) << s; s += 7; } while (b & 128); p += v & 1 ? -((v + 1) >> 1) : v >> 1; r[i] = p; } return r; };
  const out = { names: head.names, pois: head.pois, lines: { n: 0 }, areas: { n: 0 }, blds: { n: 0 } };
  if (L) out.lines = { n: L, cls: bytes(L), flag: bytes(L), lanes: bytes(L), name: varint(L), count: varint(L), x: zig(LP), y: zig(LP) };
  if (A) out.areas = { n: A, kind: bytes(A), count: varint(A), x: zig(AP), y: zig(AP) };
  if (B) out.blds = { n: B, x: zig(B), y: zig(B), w: varint(B), d: varint(B), a: bytes(B), h: bytes(B), k: bytes(B) };
  if (B && SP >= 0) { const b = out.blds, c = b.count = bytes(B), at = b.at = new Uint32Array(B); for (let i = 0, q = 0; i < B; i++) { at[i] = q; q += c[i]; } b.sx = new Int16Array(zig(SP).buffer); b.sy = new Int16Array(zig(SP).buffer); }
  return out;
}

/* Cell fractions -> frame metres. A 16 x 16 net of exact positions with straight lines between them: within 4 cm of the real projection, and both cells at a border use the same net. */
export function net(frame, row, col, cell = 0.25) {
  const N = 16, X = new Float64Array((N + 1) ** 2), Z = new Float64Array((N + 1) ** 2);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const p = frame.toLocal((row + j / N) * cell, (col + i / N) * cell); X[j * (N + 1) + i] = p.x; Z[j * (N + 1) + i] = p.z; }
  return (x, y, out) => { const u = x / 65535 * N, v = y / 65535 * N, i = Math.min(N - 1, u | 0), j = Math.min(N - 1, v | 0), a = u - i, b = v - j, k = j * (N + 1) + i, k2 = k + N + 1; out[0] = (X[k] * (1 - a) + X[k + 1] * a) * (1 - b) + (X[k2] * (1 - a) + X[k2 + 1] * a) * b; out[1] = (Z[k] * (1 - a) + Z[k + 1] * a) * (1 - b) + (Z[k2] * (1 - a) + Z[k2 + 1] * a) * b; };
}

/* A decoded cell placed in a frame, with everything sorted into the 1 km squares it touches. */
export class Cell {
  constructor(raw, frame, row, col) {
    this.row = row; this.col = col; this.names = raw.names; const at = net(frame, row, col), q = [0, 0]; this.base = ((row + 200) * 1000 + col) * 1e7; this.tiles = new Map();
    const tile = (tx, tz) => { const k = tx + '_' + tz; let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { lines: [], areas: [], blds: [], pois: [], car: 0 }); return t; };
    const place = (x, y, n) => { const p = new Float64Array(n * 2); for (let i = 0; i < n; i++) { at(x[i], y[i], q); p[i * 2] = q[0]; p[i * 2 + 1] = q[1]; } return p; };
    const L = this.lines = raw.lines; if (L.n) { L.p = place(L.x, L.y, L.x.length); L.at = new Uint32Array(L.n); L.x = L.y = null; }
    for (let i = 0, o = 0; i < L.n; i++) { const n = L.count[i], car = L.cls[i] < RIVER; L.at[i] = o; let last = null, before = null; for (let k = 0; k + 1 < n; k++) { const a = (o + k) * 2, x0 = Math.floor(Math.min(L.p[a], L.p[a + 2]) / S), x1 = Math.floor(Math.max(L.p[a], L.p[a + 2]) / S), z0 = Math.floor(Math.min(L.p[a + 1], L.p[a + 3]) / S), z1 = Math.floor(Math.max(L.p[a + 1], L.p[a + 3]) / S); for (let tx = x0; tx <= x1; tx++) for (let tz = z0; tz <= z1; tz++) { const t = tile(tx, tz); if (t === last || t === before) continue; if (t.lines.at(-1) !== i && !t.lines.includes(i, -6)) { t.lines.push(i); if (car || L.cls[i] === RAIL && L.flag[i] & 2) t.car++; } before = last; last = t; } } o += n; }
    const A = this.areas = raw.areas; if (A.n) { A.p = place(A.x, A.y, A.x.length); A.at = new Uint32Array(A.n); A.x = A.y = null; }
    for (let i = 0, o = 0; i < A.n; i++) { const n = A.count[i]; A.at[i] = o; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let k = o; k < o + n; k++) { a = Math.min(a, A.p[k * 2]); b = Math.max(b, A.p[k * 2]); c = Math.min(c, A.p[k * 2 + 1]); d = Math.max(d, A.p[k * 2 + 1]); } for (let tx = Math.floor(a / S); tx <= Math.floor(b / S); tx++) for (let tz = Math.floor(c / S); tz <= Math.floor(d / S); tz++) { const s = clipPoly(A.p.subarray(o * 2, (o + n) * 2), tx * S, tz * S, S); if (s.length > 5) tile(tx, tz).areas.push([i, s]); } o += n; }
    const B = this.blds = raw.blds; if (B.n) { B.p = place(B.x, B.y, B.n); B.x = B.y = null; } for (let i = 0; i < B.n; i++) tile(Math.floor(B.p[i * 2] / S), Math.floor(B.p[i * 2 + 1] / S)).blds.push(i);
    // the grid turns slightly between longitude and the frame's north: footprint angles turn with it
    const o = [0, 0], e = [0, 0]; at(0, 32768, o); at(65535, 32768, e); this.turn = Math.atan2(e[1] - o[1], e[0] - o[0]);
    this.pois = raw.pois.map((p, i) => { at(p[2], p[3], q); const r = { id: this.base + 9e6 + i, ...mappedBusinessFields(p[0], p[1] || ''), x: q[0], z: q[1], e: p[4] || '' }; tile(Math.floor(q[0] / S), Math.floor(q[1] / S)).pois.push(r); return r; });
  }
}
/* Sutherland-Hodgman against one square; flat [x, z, ...] in and out, frame metres */
export function clipPoly(p, x0, z0, s) {
  let q = Array.from(p); for (const [ax, lim, sg] of [[0, x0, 1], [0, x0 + s, -1], [1, z0, 1], [1, z0 + s, -1]]) { const o = []; for (let i = 0, n = q.length; i < n; i += 2) { const j = (i + n - 2) % n, a = (q[j + ax] - lim) * sg, b = (q[i + ax] - lim) * sg; if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); o.push(q[j] + (q[i] - q[j]) * t, q[j + 1] + (q[i + 1] - q[j + 1]) * t); } if (b >= 0) o.push(q[i], q[i + 1]); } q = o; if (q.length < 6) return []; } return q;
}
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/* a polyline cut to a square: runs of whole decimetres relative to the corner, identical on both sides of a shared edge */
export function clipLine(p, o, n, x0, z0, s = S) {
  const runs = []; let run = null; const put = (x, z) => { const X = Math.round(x * 10) - x0 * 10, Z = Math.round(z * 10) - z0 * 10; if (!run) runs.push(run = []); const m = run.length; if (!m || run[m - 2] !== X || run[m - 1] !== Z) run.push(X, Z); };
  for (let k = 0; k + 1 < n; k++) {
    const i = (o + k) * 2, ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az; let lo = 0, hi = 1, off = false;
    for (const [a, d, l] of [[ax, dx, x0], [az, dz, z0]]) { if (!d) { if (a < l || a >= l + s) off = true; continue; } const u = (l - a) / d, v = (l + s - a) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); }
    if (off || lo >= hi) { run = null; continue; } if (lo > 0) run = null; put(ax + dx * lo, az + dz * lo); put(ax + dx * hi, az + dz * hi); if (hi < 1) run = null;
  }
  return runs.filter(r => r.length > 3);
}

/* the ends of roads just outside a square, so a crossing at its edge knows every street that meets there (junctions.js). lines: whole ways in frame metres; gives { id, c, p } in the square's own decimetres */
export function beyond(lines, ox, oz, m = 45) {
  const out = []; for (const w of lines) { if (!w.car || w.tunnel) continue; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; for (const q of clipLine(w.p, 0, w.p.length / 2, ox + a * S, oz + b * S)) { const p = [...q].map((v, i) => v + (i % 2 ? b : a) * S * 10); let near = false; for (let i = 0; i < p.length && !near; i += 2) near = p[i] > -m * 10 && p[i] < (S + m) * 10 && p[i + 1] > -m * 10 && p[i + 1] < (S + m) * 10; if (!near) continue; const r = { id: w.id, c: w.c, p }; if (w.one) r.oneway = 'yes'; if (w.lanes) r.lanes = String(w.lanes); if (w.bridge) r.bridge = 'yes'; if (w.dirt) { r.dirt = true; r.sidewalk = 'no'; } out.push(r); } } } return out;
}

/* Where one road passes over another, how much each point of the upper road (and everything joined to it) is raised: 6.2 m at the crossing, easing to nothing 130 m along the road. */
const CLEAR = 6.2, RAMP = 130, hump = d => d <= 14 ? CLEAR : d >= RAMP ? 0 : CLEAR * (1 - ease((d - 14) / (RAMP - 14)));
export function lifts(ways) {
  const key = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10), over = [], under = new Map(), C = 40;
  for (const w of ways) { if (!w.car || w.tunnel) continue; if (w.bridge) over.push(w); for (let i = 0; i + 3 < w.p.length; i += 2) { const s = [w.p[i], w.p[i + 1], w.p[i + 2], w.p[i + 3], w]; for (let a = Math.floor(Math.min(s[0], s[2]) / C); a <= Math.floor(Math.max(s[0], s[2]) / C); a++) for (let b = Math.floor(Math.min(s[1], s[3]) / C); b <= Math.floor(Math.max(s[1], s[3]) / C); b++) { const k = a + ',' + b, l = under.get(k); if (l) l.push(s); else under.set(k, [s]); } } }
  if (!over.length) return null; const starts = [];
  for (const w of over) { let along = 0; for (let i = 0; i + 3 < w.p.length; i += 2) { const ax = w.p[i], az = w.p[i + 1], dx = w.p[i + 2] - ax, dz = w.p[i + 3] - az, L = Math.hypot(dx, dz), seen = new Set(); for (let a = Math.floor(Math.min(ax, ax + dx) / C); a <= Math.floor(Math.max(ax, ax + dx) / C); a++) for (let b = Math.floor(Math.min(az, az + dz) / C); b <= Math.floor(Math.max(az, az + dz) / C); b++) for (const s of under.get(a + ',' + b) || []) { if (s[4] === w || s[4].bridge || seen.has(s)) continue; seen.add(s); const ex = s[2] - s[0], ez = s[3] - s[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((s[0] - ax) * ez - (s[1] - az) * ex) / D, u = ((s[0] - ax) * dz - (s[1] - az) * dx) / D; if (t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999) starts.push([w, i, t * L]); } along += L; } void along; }
  if (!starts.length) return null;
  const nodes = new Map(), dist = new Map(), direct = new Map(); for (const w of ways) if (w.car && !w.tunnel) for (let i = 0; i + 3 < w.p.length; i += 2) { const a = key(w.p[i], w.p[i + 1]), b = key(w.p[i + 2], w.p[i + 3]), L = Math.hypot(w.p[i + 2] - w.p[i], w.p[i + 3] - w.p[i + 1]); (nodes.get(a) || nodes.set(a, []).get(a)).push([b, L]); (nodes.get(b) || nodes.set(b, []).get(b)).push([a, L]); }
  const open = []; for (const [w, i, s] of starts) { const L = Math.hypot(w.p[i + 2] - w.p[i], w.p[i + 3] - w.p[i + 1]); open.push([key(w.p[i], w.p[i + 1]), s], [key(w.p[i + 2], w.p[i + 3]), L - s]); let m = direct.get(w); if (!m) direct.set(w, m = []); m.push([i, s]); }
  while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][1] < open[m][1]) m = i; const [k, d] = open[m]; open[m] = open.at(-1); open.pop(); if (d >= RAMP || (dist.get(k) ?? 1e9) <= d) continue; dist.set(k, d); for (const [b, L] of nodes.get(k) || []) if (d + L < RAMP) open.push([b, d + L]); }
  /* lift at `s` metres into segment i of way w */
  return (w, i, s) => { const L = Math.hypot(w.p[i + 2] - w.p[i], w.p[i + 3] - w.p[i + 1]), a = (dist.get(key(w.p[i], w.p[i + 1])) ?? 1e9) + s, b = (dist.get(key(w.p[i + 2], w.p[i + 3])) ?? 1e9) + L - s; let d = Math.min(a, b); for (const [j, t] of direct.get(w) || []) if (j === i) d = Math.min(d, Math.abs(t - s)); return hump(d); };
}

/* metres along a line. A tunnel shorter than 700 m (Chapman's Peak's half-tunnel, an underpass) is an open cutting here, because nothing draws the inside of one. */
const long = (p, o, n) => { let d = 0; for (let q = o + 1; q < o + n; q++) d += Math.hypot(p[q * 2] - p[q * 2 - 2], p[q * 2 + 1] - p[q * 2 - 1]); return d; };
export class Country {
  constructor(base = 'data/world/za/country/') { this.base = base; this.index = null; this.cells = new Map(); this.raw = new Map(); this.frame = null; this.stats = { cells: 0, tiles: 0, bytes: 0, ms: 0, failed: 0 }; }
  get on() { return !!this.index; }
  async open() { if (this.index) return true; try { const r = await fetch(this.base + 'index.json'); if (!r.ok) return false; this.index = await r.json(); this.stamp = this.index.source.sha256.slice(0, 6) + this.index.version; return true; } catch { return false; } }
  setFrame(frame, covered = null) { this.frame = frame; this.covered = covered; this.cells.clear(); this.lru = new Map(); }
  /* which cells a square of half-width r round (x, z) touches */
  around(x, z, r) { const a = [this.frame.toLatLon(x - r, z - r), this.frame.toLatLon(x + r, z + r), this.frame.toLatLon(x + r, z - r), this.frame.toLatLon(x - r, z + r)], la = a.map(p => p.lat), lo = a.map(p => p.lon), out = []; for (let i = Math.floor(Math.min(...la) * 4); i <= Math.floor(Math.max(...la) * 4); i++) for (let j = Math.floor(Math.min(...lo) * 4); j <= Math.floor(Math.max(...lo) * 4); j++) out.push(i + '_' + j); return out; }
  async fetchRaw(k) {
    if (this.raw.has(k)) return this.raw.get(k); const r = await fetch(this.base + k + '.n0c?v=' + this.stamp); if (!r.ok) throw new Error('country cell ' + k + ' ' + r.status); let u8 = new Uint8Array(await r.arrayBuffer()); this.stats.bytes += u8.length;
    if (u8[0] === 0x1f && u8[1] === 0x8b) u8 = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); this.raw.set(k, u8); while (this.raw.size > 24) this.raw.delete(this.raw.keys().next().value); return u8;
  }
  /* load what is near; resolves when it is all here. Cells far away are let go. */
  async load(x, z, r = 7500) {
    if (!this.index || !this.frame) return; const frame = this.frame, want = this.around(x, z, r); for (const k of [...this.cells.keys()]) if (!want.includes(k) && this.cells.size > 6) this.cells.delete(k);
    await Promise.all(want.map(async k => { if (this.cells.has(k)) return; if (!this.index.cells[k]) { this.cells.set(k, null); return; } this.cells.set(k, undefined); try { const u8 = await this.fetchRaw(k); if (this.frame !== frame) return; const t0 = performance.now(), [row, col] = k.split('_').map(Number); this.cells.set(k, new Cell(decode(u8), frame, row, col)); this.stats.ms = Math.max(this.stats.ms, performance.now() - t0); this.stats.cells++; this.gen = (this.gen || 0) + 1; } catch (e) { this.stats.failed++; if (this.frame === frame) this.cells.delete(k); console.warn(e.message); } }));
  }
  ready(x, z, r = 0) { return !this.index || this.around(x, z, r).every(k => this.cells.has(k) && this.cells.get(k) !== undefined); }
  parts(tx, tz) { const k = tx + '_' + tz, out = []; for (const c of this.cells.values()) { const t = c?.tiles.get(k); if (t) out.push([c, t]); } return out; }
  has(tx, tz) { return !this.covered?.(tx, tz) && this.parts(tx, tz).some(([, t]) => t.car || t.blds.length || t.areas.some(a => a[1].length)); }
  /* tiles worth streaming round a point */
  near(x, z, r) { const out = []; for (let tx = Math.floor((x - r) / S); tx <= Math.floor((x + r) / S); tx++) for (let tz = Math.floor((z - r) / S); tz <= Math.floor((z + r) / S); tz++) if (this.has(tx, tz)) out.push({ key: tx + '_' + tz, tx, tz }); return out; }
  /* every mapped line that comes near a rectangle, whole, in frame metres: { c, n, ref, car, bridge, tunnel, p } */
  lines(x0, z0, x1, z1, want = null) {
    const out = [], seen = new Set(); for (let tx = Math.floor(x0 / S); tx <= Math.floor(x1 / S); tx++) for (let tz = Math.floor(z0 / S); tz <= Math.floor(z1 / S); tz++) for (const [c, t] of this.parts(tx, tz)) for (const i of t.lines) { const id = c.base + i; if (seen.has(id)) continue; seen.add(id); const L = c.lines, k = L.cls[i]; if (want && !want(k)) continue; const o = L.at[i], n = L.count[i]; let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let q = o; q < o + n; q++) { const x = L.p[q * 2], z = L.p[q * 2 + 1]; if (x < a) a = x; if (x > b) b = x; if (z < d) d = z; if (z > e) e = z; } if (b < x0 || a > x1 || e < z0 || d > z1) continue; out.push(this.way(c, i)); }
    return out;
  }
  /* the railway through one square: the same record a country tile carries, for the three cities, whose own files have no lines. road(x, z) is the ground's height. */
  railSpan(w,ox,oz,road) {
    const points=[];let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let i=0;i<w.p.length;i+=2){const x=w.p[i],z=w.p[i+1];points.push([x-ox,z-oz]);minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);}
    const roads=this.lines(minX-32,minZ-32,maxX+32,maxZ+32,k=>k<RIVER).filter(r=>!r.bridge&&!r.mappedTunnel).map(r=>({...r,p:Array.from(r.p,(n,i)=>n-(i%2?oz:ox))}));
    return span(w.id,points,(x,z)=>road(x+ox,z+oz),roads);
  }
  railsIn(tx, tz, road) {
    const ox=tx*S,oz=tz*S,out=[];
    for(const w of this.lines(ox,oz,ox+S,oz+S,k=>k===RAIL)){if(w.tunnel)continue;const runs=clipLine(w.p,0,w.p.length/2,ox,oz);if(!runs.length)continue;const s=w.bridge?this.railSpan(w,ox,oz,road):null;for(const p of runs)out.push({p,bridge:w.bridge,span:s});}
    return out;
  }
  way(c, i) { const L = c.lines; return L.w?.[i] || ((L.w ||= [])[i] = (() => { const k = L.cls[i], f = L.flag[i], o = L.at[i], nm = c.names[L.name[i]] || '', [n, ref] = nm.split('|'); return { id: c.base + i, c: LINE[k], k, n, ref: ref || '', car: k < RIVER, one: !!(f & 1), bridge: !!(f & 2), dirt: !!(f & 4), mappedTunnel:!!(f&16), tunnel: !!(f & 16) && long(L.p, o, L.count[i]) > 700, lanes: L.lanes[i], p: L.p.subarray(o * 2, (o + L.count[i]) * 2) }; })()); }
  pool(c, i) { const A = c.areas; return (A.w ||= [])[i] ||= (() => { const p = A.p.subarray(A.at[i] * 2, (A.at[i] + A.count[i]) * 2); let x = 0, z = 0, a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let q = 0; q < p.length; q += 2) { x += p[q]; z += p[q + 1]; a = Math.min(a, p[q]); b = Math.max(b, p[q]); d = Math.min(d, p[q + 1]); e = Math.max(e, p[q + 1]); } return { p, x: x / p.length * 2, z: z / p.length * 2, box: [a, d, b, e] }; })(); }
  water(x0, z0, x1, z1) { const out = [], seen = new Set(); for (let tx = Math.floor(x0 / S); tx <= Math.floor(x1 / S); tx++) for (let tz = Math.floor(z0 / S); tz <= Math.floor(z1 / S); tz++) for (const [c, t] of this.parts(tx, tz)) for (const [i] of t.areas) { if (c.areas.kind[i] > 1 || seen.has(c.base + i)) continue; seen.add(c.base + i); out.push(this.pool(c, i)); } return out.filter(w => w.box[2] > x0 && w.box[0] < x1 && w.box[3] > z0 && w.box[1] < z1); }
  pois(x, z, r, test = null) { const out = []; for (const c of this.cells.values()) for (const p of c?.pois || []) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && (!test || test(p))) out.push(p); return out; }

  /* One square kilometre as a tile record. `ground` gives (tile-local grid n + 1 square of heights, carved for these roads); see wilds.field. */
  tile(tx, tz, ground) {
    const k = tx + '_' + tz, hit = this.lru.get(k); if (hit) { this.lru.delete(k); this.lru.set(k, hit); return hit; }
    const ox = tx * S, oz = tz * S, parts = this.parts(tx, tz), roads = [], buildings = [], areas = [], pois = [], rails = [], rivers = [], built = parts.reduce((n, [, t]) => n + t.blds.length, 0), near = this.lines(ox - 160, oz - 160, ox + S + 160, oz + S + 160, q => q < RIVER), lift = near.some(w => w.bridge) ? lifts(near) : null, G = ground.field(ox, oz, 80), n = Math.sqrt(G.length) | 0, step = S / (n - 1);
    const hAt = (x, z) => { const u = clamp(x / step, 0, n - 1.001), v = clamp(z / step, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; return (G[j * n + i] * (1 - a) + G[j * n + i + 1] * a) * (1 - b) + (G[(j + 1) * n + i] * (1 - a) + G[(j + 1) * n + i + 1] * a) * b; };
    for (const [c, t] of parts) {
      for (const i of t.lines) {
        const w = this.way(c, i), runs = clipLine(w.p, 0, w.p.length / 2, ox, oz); if (w.k === RAIL) { if (!runs.length || w.tunnel) continue; const s=w.bridge?this.railSpan(w,ox,oz,ground.road):null; for (const p of runs) rails.push({ p, bridge: w.bridge, span: s }); continue; } if (w.k === RIVER) { for (const p of runs) rivers.push({ p, n: w.n }); continue; }
        runs.forEach((p, q) => {
          const r = { id: w.id + q * 1e5, c: w.c, p }; if (w.n) r.name = w.n; if (w.ref) r.ref = w.ref; if (w.one) r.oneway = 'yes'; if (w.lanes) r.lanes = String(w.lanes); if (w.bridge) r.bridge = 'yes'; if (w.tunnel) r.tunnel = 'yes'; r.surface = w.dirt ? 'unpaved' : 'asphalt'; if (w.dirt) r.dirt = true; if (w.dirt) r.sidewalk = 'no';
          if ((lift || w.bridge) && !w.tunnel) { const pts = []; for (let e = 0; e < p.length; e += 2) pts.push([p[e] / 10, p[e + 1] / 10]); const sub = resample(pts, 5), W = w.p; let up = 0, seg = 0; const L = sub.map(([x, z]) => { const X = x + ox, Z = z + oz; let best = 1e9, bi = seg, bs = 0; for (let e = 0; e + 3 < W.length; e += 2) { const dx = W[e + 2] - W[e], dz = W[e + 3] - W[e + 1], l2 = dx * dx + dz * dz || 1, u = clamp(((X - W[e]) * dx + (Z - W[e + 1]) * dz) / l2, 0, 1), d = (X - W[e] - dx * u) ** 2 + (Z - W[e + 1] - dz * u) ** 2; if (d < best) { best = d; bi = e; bs = u * Math.sqrt(l2); } } seg = bi; const v = lift ? lift(w, bi, bs) : 0; up = Math.max(up, v); return v; }); if (up > 0.06 || w.bridge) r.deck = sub.map(([x, z], e) => Math.round(((w.bridge ? ground.road(x + ox, z + oz) - 0.3 : hAt(x, z)) + L[e]) * 100)); }
          roads.push(r);
        });
      }
      for (const [i, p] of t.areas) areas.push({ id: c.base + 8e6 + i, k: c.areas.kind[i] === 7 ? 'crop' + Math.floor(hash(i, c.row, c.col) * 4) : AREA[c.areas.kind[i]], ...(c.areas.kind[i] < 2 ? { y: ground.level(this.pool(c, i)) } : null), p: p.map((v, q) => Math.round((v - (q % 2 ? oz : ox)) * 10)) });
      const B = c.blds; for (const i of t.blds) {
        const w = B.w[i] / 2, d = B.d[i] / 2, a = -B.a[i] / 256 * Math.PI + c.turn, ca = Math.cos(a), sa = Math.sin(a), x = B.p[i * 2] - ox, z = B.p[i * 2 + 1] - oz, id = c.base + 1e6 + i, kind = KIND[B.k[i]], area = w * d, r = hash(i, c.row, c.col), p = [];
        const nc = B.count?.[i] || 0, box = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box.push(Math.round((x + u * w / 2 * ca - v * d / 2 * sa) * 10), Math.round((z + u * w / 2 * sa + v * d / 2 * ca) * 10));
        if (nc) { const ct = Math.cos(c.turn), st = Math.sin(c.turn); for (let q = B.at[i]; q < B.at[i] + nc; q++) { const e = B.sx[q] / 4, s = -B.sy[q] / 4; p.push(Math.round((x + e * ct - s * st) * 10), Math.round((z + e * st + s * ct) * 10)); } } else p.push(...box);
        buildings.push({ id, k: kind, ...(nc ? { box } : null), h: B.h[i] ? B.h[i] / 2 : height(kind, area, r), hs: B.h[i] ? 'levels' : 'inferred', p, cx: x, cz: z, r: Math.hypot(w, d) / 2 });
      }
      for (const p of t.pois) pois.push({ id: p.id, k: p.k, n: p.n || (p.k === 'amenity:fuel' ? p.e : ''), x: Math.round((p.x - ox) * 10), z: Math.round((p.z - oz) * 10), e: p.e });
    }
    // two half-streets drawn on top of each other in neighbouring cells never happen (the extractor cuts at the border), but a building on a road does: the road wins
    const clear = roadClear(roads); let list = buildings.filter(b => b.r > 40 || clear(b.cx, b.cz, 0.4)); list = list.concat(infill(roads, list, areas, clear, tx, tz)); nameThem(list, pois); walks(roads, list);
    for (const b of list) { paint(b, this.style, hash(b.id % 1e9, tx, tz)); delete b.r; delete b.cx; delete b.cz; }
    const data = { v: 1, tx, tz, size: S, grid: n - 1, heights: G, country: true, near: lift ? [] : beyond(near, ox, oz), town: list.length > 45, roads, buildings: list, areas, pois, rails, rivers, ends: ends(roads, list, near, ox, oz) }; markTight(data); this.lru.set(k, data); this.stats.tiles++; while (this.lru.size > 24) this.lru.delete(this.lru.keys().next().value); return data;
  }
}

/* wall and roof colours by climate: whitewash and slate in the Cape, plaster and tin in the Karoo, face brick and tile on the Highveld, pastels by the sea */
const PAINT = {
  westcape: [[0xf3efe6, 0xece5d6, 0xe8dcc6, 0xf6f3ec, 0xd8cdb8], [0x55585b, 0x6b5f57, 0x7d4b3b, 0x4c5052]], karoo: [[0xf0e6d2, 0xe3cfa9, 0xd9b98a, 0xefe9dc, 0xc99f78, 0xb9cdc4], [0x8d9392, 0xa8a59b, 0x7f4a3a, 0x9b4f3d, 0x6f7f78]],
  bushveld: [[0xe2cfa8, 0xd0a878, 0xa9694a, 0xefe3cc, 0xb8805a], [0x8a4a38, 0x6f6a62, 0x9aa09c, 0x5e6b4d]], eastcoast: [[0xf2ead6, 0xf0cfa8, 0xb9d3cd, 0xe9b9a0, 0xd9e2c4, 0xf5f1e6], [0x9b4a38, 0x7f8a86, 0x6f5a50, 0xa65a44]], wild: [[0xb06a4c, 0x9b5f48, 0xe6d3b0, 0xd8bd94, 0xefe6d6, 0xc2875f], [0x8f4635, 0x6a5a52, 0x8c9291, 0x7a4a3c]]
};
const STEEL = [0xb9bec0, 0xa7b0b4, 0xc6c2b6, 0x8fa0a6, 0xa9b5a4], hex = v => '#' + v.toString(16).padStart(6, '0');
export function paint(b, style, r) { const [w, f] = PAINT[style] || PAINT.wild, i = Math.floor(r * 9973), big = b.k === 'industrial' || b.k === 'yes' && b.r > 26; b.col = hex(b.k === 'church' ? 0xf4f0e6 : big ? STEEL[i % 5] : w[i % w.length]); b.rc = hex(big ? STEEL[(i >> 3) % 5] : b.k === 'hut' ? 0x8b7448 : f[(i >> 3) % f.length]); if (b.k === 'house' && r > 0.45) b.rs = 'gabled'; if (b.k === 'church') { b.rs = 'gabled'; b.rh = 4.2; } }
/* storeys nobody mapped: from what it is and how big it is */
export function height(k, area, r) {
  if (k === 'house' || k === 'hut') return area > 190 && r > 0.72 ? 5.8 : 2.9 + r * 0.7; if (k === 'shed' || k === 'greenhouse') return 2.7 + r; if (k === 'apartments') return 6.4 + Math.floor(r * 3) * 3; if (k === 'retail') return area > 900 ? 6.5 : 3.8 + r * 1.2; if (k === 'hotel') return 6.4 + Math.floor(r * 3) * 3;
  if (k === 'industrial') return 6 + r * 3; if (k === 'silo') return area < 150 ? 18 : 9; if (k === 'church') return area > 260 ? 8 : 5.4; if (k === 'mosque') return 7; if (k === 'school') return area > 500 ? 6.6 : 3.6;
  return area > 1400 ? 7 + r * 2 : area > 420 ? 4.4 + r * 2.4 : 2.9 + r * 0.9;
}
/* a tarred street with houses along it has a pavement, however few of them the map knows; a road through the veld has none. Few towns have every house mapped, so this counts the ones that stand there in the end. */
export function walks(roads, buildings) {
  const C = 45, at = new Set(), key = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C); for (const b of buildings) { let x = 0, z = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i] / 10 / n; z += b.p[i + 1] / 10 / n; } at.add(key(x, z)); }
  for (const r of roads) { if (r.sidewalk) continue; let n = 0, on = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, dx = r.p[i + 2] / 10 - ax, dz = r.p[i + 3] / 10 - az, k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 30)); for (let j = 0; j < k; j++) { const x = ax + dx * (j + .5) / k, z = az + dz * (j + .5) / k; n++; let hit = 0; for (const e of [-1, 0, 1]) for (const f of [-1, 0, 1]) if (at.has(key(x + e * C, z + f * C))) hit++; if (hit > 1) on++; } } if (on < n * .5) r.sidewalk = 'no'; }
}
function roadClear(roads) {
  const C = 25, m = new Map(); for (const r of roads) { const cls = CLASSES[r.c]; if (!cls) continue; for (let i = 0; i + 3 < r.p.length; i += 2) { const s = [r.p[i] / 10, r.p[i + 1] / 10, r.p[i + 2] / 10, r.p[i + 3] / 10, cls.w / 2]; for (let a = Math.floor((Math.min(s[0], s[2]) - 20) / C); a <= Math.floor((Math.max(s[0], s[2]) + 20) / C); a++) for (let b = Math.floor((Math.min(s[1], s[3]) - 20) / C); b <= Math.floor((Math.max(s[1], s[3]) + 20) / C); b++) { const k = a * 4096 + b; const l = m.get(k); if (l) l.push(s); else m.set(k, [s]); } } }
  return (x, z, pad) => { for (const s of m.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) || []) { const ex = s[2] - s[0], ez = s[3] - s[1], t = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (Math.hypot(x - s[0] - ex * t, z - s[1] - ez * t) < s[4] + pad) return false; } return true; };
}
/* Streets whose houses nobody has mapped: a plot every 21 m on both sides, houses facing the street. Only where a residential street has nothing drawn near it. */
export function infill(roads, blds, areas, clear, tx, tz) {
  const out = [], C = 50, m = new Map(), put = (x, z, r, inferred = 0) => { const k = Math.floor(x / C) * 4096 + Math.floor(z / C); (m.get(k) || m.set(k, []).get(k)).push([x, z, r, inferred]); }, hit = (x, z, r, mapped = false) => { const a = Math.floor(x / C), b = Math.floor(z / C); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const q of m.get(i * 4096 + j) || []) if (!(mapped && q[3]) && Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return true; return false; };
  for (const b of blds) put(b.cx, b.cz, b.r); const wet = areas.filter(a => /water|wetland|beach|pitch|park|wood/.test(a.k)); let id = 0;
  for (const r of roads) {
    if (r.c !== 'residential' && r.c !== 'living_street' || r.bridge) continue; const w = CLASSES[r.c].w / 2; let d = 12;
    for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, dx = r.p[i + 2] / 10 - ax, dz = r.p[i + 3] / 10 - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; for (; d < L; d += 21) { const X = ax + ux * d, Z = az + uz * d; if (hit(X, Z, 34, true)) continue; for (const s of [-1, 1]) { const h = hash(Math.round(X) + tx * 1000, Math.round(Z) + tz * 1000, s), W = 9 + h * 5, D = 8 + hash(id, tx, tz) * 4, off = w + 5.5 + D / 2 + h * 3, x = X - uz * off * s, z = Z + ux * off * s, rad = Math.hypot(W, D) / 2; if (h < 0.12 || x < rad || z < rad || x > S - rad || z > S - rad || hit(x, z, rad + 0.8) || !clear(x, z, rad * 0.8) || wet.some(a => inPoly(a.p, x * 10, z * 10))) continue; const p = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(Math.round((x + u * W / 2 * ux - v * D / 2 * uz) * 10), Math.round((z + u * W / 2 * uz + v * D / 2 * ux) * 10)); out.push({ id: ((tx + 4000) * 8192 + tz + 4000) * 4096 + id++, k: 'house', h: 2.9 + h * 0.6, hs: 'infill', p, cx: x, cz: z, r: rad }); put(x, z, rad, 1); if (out.length > 420) return out; } } d -= L; }
  }
  return out;
}
/* a mapped name belongs to the building it stands in */
function nameThem(blds, pois) { for (const p of pois) { if (!p.n && !/fuel|worship/.test(p.k)) continue; const x = p.x / 10, z = p.z / 10; for (const b of blds) { if (Math.abs(b.cx - x) > b.r || Math.abs(b.cz - z) > b.r || !inPoly(b.p, p.x, p.z)) continue; const [g, v] = p.k.split(':'); if (!b.n && p.n) { b.n = p.n; const source=sourceBusinessName(p); if (source!==p.n) b.sourceName=source; } if (g === 'shop' && !b.shop) b.shop = v; if (g === 'amenity' && !b.am) b.am = v; if (v === 'place_of_worship' && b.k === 'yes') b.k = p.e && p.e !== 'christian' ? 'mosque' : 'church'; break; } } }
/* what stands where a road really stops: a turning circle on a street, a gate on a farm road (the format bake_decks.mjs writes for the cities) */
export function ends(roads, blds, near, ox, oz) {
  const deg = new Map(), key = (x, z) => Math.round(x) + ',' + Math.round(z), out = []; for (const w of near) for (let i = 0; i < w.p.length; i += 2) { const k = key(w.p[i] * 10, w.p[i + 1] * 10), e = i === 0 || i === w.p.length - 2 ? 1 : 2; deg.set(k, (deg.get(k) || 0) + e); }
  for (const r of roads) { const cls = CLASSES[r.c], n = r.p.length; if (!cls || r.bridge || r.deck || /^(motorway|trunk|primary|secondary|tertiary)/.test(r.c)) continue; for (const [i, j] of [[0, 2], [n - 2, n - 4]]) { const x = r.p[i], z = r.p[i + 1]; if (x <= 0 || z <= 0 || x >= 10000 || z >= 10000 || deg.get(key(x + ox * 10, z + oz * 10)) !== 1) continue; const dx = x - r.p[j], dz = z - r.p[j + 1], L = Math.hypot(dx, dz) || 1, hw = cls.w / 2; let room = 12; for (const b of blds) if (Math.abs(b.p[0] - x) < 600 && Math.abs(b.p[1] - z) < 600) for (let e = 0, f = b.p.length - 2; e < b.p.length; f = e, e += 2) { const ex = b.p[e] - b.p[f], ez = b.p[e + 1] - b.p[f + 1], t = clamp(((x - b.p[f]) * ex + (z - b.p[f + 1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); room = Math.min(room, Math.hypot(b.p[f] + ex * t - x, b.p[f + 1] + ez * t - z) / 10); } const kind = r.c === 'service' || r.c === 'track' ? 1 : 0; if (kind && (room < 2.5 || r.c === 'track')) continue; out.push(x, z, Math.round(dx / L * 100), Math.round(dz / L * 100), Math.round(hw * 10), kind ? 0 : Math.round(Math.max(0, Math.min(room - 0.8, Math.max(hw + 2.6, 6.5))) * 10), kind); } }
  return out;
}
export { RIVER, RAIL, TRACK };
