// Heights for every bridge, flyover and the ramps that lead to them, solved over a whole region at once. Replaces every `deck` in the tiles.
//
// The road network is one graph (a vertex shared by two ways is one node with one height, so there is never a step where roads meet). Then:
//   1. ground roads sit on the carved ground; a run of bridge pieces spans straight between its two abutments, never below the land;
//   2. wherever two roads cross in plan without a junction, the one on the higher OSM layer needs 5.6 m of air over the other;
//   3. a needed height spreads outwards along the network, falling at the class's grade, so approaches ramp up through as many ways and side streets as it takes;
//   4. crests and sags are rounded, and the crossings checked again, bottom layer first, until nothing moves.
// Only ways that end up off the ground keep a `deck` (centimetres, one per 5 m station). Runs after bake_roads.mjs.
// Usage: node tools/world/bake_decks.mjs [--region capetown,johannesburg,durban] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CLASSES, resample, carriageWidth } from '../../projects/templates/open-world/roads.js';
import { loadRegion, isBridge, isTunnel } from './road_audit.mjs';

const STOREY = 6.4, CLEAR = 5.65, UNKNOWN = 5.2, GRADE = { motorway: 0.045, trunk: 0.05, primary: 0.06, secondary: 0.065, tertiary: 0.075 };
const gradeOf = r => GRADE[r.c] ?? (/_link$/.test(r.c) ? 0.075 : CLASSES[r.c].car ? 0.095 : 0.3);
const layerOf = r => { const l = Number(r.layer); return Number.isFinite(l) && r.layer != null ? l : isBridge(r) ? 1 : 0; };

export function solve(tiles) {
  const X = [], Z = [], G = [], links = [], bridgeN = [], id = new Map(), ways = [], isCar = [];
  const node = (x, z, g, car) => { const k = Math.round(x * 100) * 1e8 + Math.round(z * 100); let n = id.get(k); if (n === undefined) { n = X.length; id.set(k, n); X.push(x); Z.push(z); G.push(g); links.push([]); bridgeN.push(1); isCar.push(0); } if (car) isCar[n] = 1; return n; };
  for (const t of tiles.values()) for (const [index, r] of t.data.roads.entries()) {
    const cls = CLASSES[r.c]; if (!cls || isTunnel(r) || (!cls.car && cls.w < 1.5)) continue;
    const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]); const sub = resample(pts, 5); if (sub.length < 2) continue;
    const br = isBridge(r), hw = carriageWidth(r) / 2, ns = sub.map(([x, z], i) => {
      let g = t.hf.at(x, z); if (br) { const a = sub[Math.max(0, i - 1)], b = sub[Math.min(sub.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * hw, nz = (b[0] - a[0]) / L * hw; g = Math.max(g, t.hf.at(x + nx, z + nz), t.hf.at(x - nx, z - nz)); }
      return node(x + t.ox, z + t.oz, g, cls.car); });
    const gr = gradeOf(r); for (let i = 1; i < ns.length; i++) if (ns[i] !== ns[i - 1]) { const L = Math.hypot(X[ns[i]] - X[ns[i - 1]], Z[ns[i]] - Z[ns[i - 1]]); links[ns[i]].push(ns[i - 1], L, gr); links[ns[i - 1]].push(ns[i], L, gr); }
    if (!br) for (const n of ns) bridgeN[n] = 0;
    ways.push({ t, index, r, ns, br, lyr: layerOf(r), hw, car: cls.car });
  }
  const N = X.length, base = Float64Array.from(G);
  // 1. bridge runs: interior nodes interpolate between abutments along the network (harmonic average), never under the land
  { const inner = []; for (let n = 0; n < N; n++) if (bridgeN[n] && links[n].length) inner.push(n);
    const val = Float64Array.from(G); for (let it = 0; it < 400; it++) { let move = 0; const seq = it & 1 ? inner.slice().reverse() : inner; for (const n of seq) { const l = links[n]; if (l.length < 6) continue; let s = 0, w = 0; for (let q = 0; q < l.length; q += 3) { s += val[l[q]] / l[q + 1]; w += 1 / l[q + 1]; } let v = val[n] + (s / w - val[n]) * 1.6; if (v < G[n]) v = G[n]; const d = Math.abs(v - val[n]); if (d > move) move = d; val[n] = v; } if (move < 0.01) break; }
    for (const n of inner) base[n] = Math.max(base[n], val[n]) + 0.05; }
  // 2. crossings
  const C = 20, cells = new Map(), segs = [];
  for (const w of ways) { if (!w.car && !w.br) continue; for (let i = 1; i < w.ns.length; i++) { const a = w.ns[i - 1], b = w.ns[i], s = { a, b, w }; segs.push(s); for (let cx = Math.floor(Math.min(X[a], X[b]) / C); cx <= Math.floor(Math.max(X[a], X[b]) / C); cx++) for (let cz = Math.floor(Math.min(Z[a], Z[b]) / C); cz <= Math.floor(Math.max(Z[a], Z[b]) / C); cz++) { const k = cx * 100003 + cz; (cells.get(k) || cells.set(k, []).get(k)).push(s); } } }
  const cross = [], done = new Set(), crossed = new Set();
  for (const s of segs) { if (!s.w.br) continue; const near = new Set(); for (const p of [s.a, s.b]) for (const o of cells.get(Math.floor(X[p] / C) * 100003 + Math.floor(Z[p] / C)) || []) near.add(o);
    for (const o of near) { if (o.w === s.w || o.a === s.a || o.a === s.b || o.b === s.a || o.b === s.b) continue;
      const rx = X[s.b] - X[s.a], rz = Z[s.b] - Z[s.a], qx = X[o.b] - X[o.a], qz = Z[o.b] - Z[o.a], det = rx * qz - rz * qx; if (Math.abs(det) < 1e-3) continue;
      const u = ((X[o.a] - X[s.a]) * qz - (Z[o.a] - Z[s.a]) * qx) / det, v = ((X[o.a] - X[s.a]) * rz - (Z[o.a] - Z[s.a]) * rx) / det; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      let hi = s, lo = o; if (o.w.lyr > s.w.lyr || (o.w.lyr === s.w.lyr && o.w.br && o.w.r.id > s.w.r.id)) [hi, lo] = [o, s]; const key = Math.min(hi.a, hi.b) + '|' + Math.min(lo.a, lo.b); if (done.has(key)) continue; done.add(key);
      crossed.add(hi.w.r.id); cross.push({ hi, lo, u: hi === s ? u : v, v: hi === s ? v : u, lyr: hi.w.lyr }); } }
  /* a road has width: where two cross at a slant, the edge of the upper one is over the lower one long before and after their middles meet. Every station of it there needs the same air */
  for (const c of cross.slice()) { const w = c.hi.w, lo = c.lo.w, i0 = w.ns.indexOf(c.hi.a), j0 = lo.ns.indexOf(c.lo.a); for (const dir of [-1, 1]) for (let i = dir < 0 ? i0 : i0 + 1, far = 0; i >= 0 && i < w.ns.length && far < 90; i += dir, far += 5) { const n = w.ns[i]; let best = null, bd = 1e9;
    for (let j = Math.max(1, j0 - 20); j < Math.min(lo.ns.length, j0 + 22); j++) { const a = lo.ns[j - 1], b = lo.ns[j], ex = X[b] - X[a], ez = Z[b] - Z[a], t = Math.max(0, Math.min(1, ((X[n] - X[a]) * ex + (Z[n] - Z[a]) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(X[a] + ex * t - X[n], Z[a] + ez * t - Z[n]); if (d < bd) { bd = d; best = { a, b, w: lo, t }; } }
    if (!best || bd > w.hw + lo.hw || best.a === n || best.b === n) break; cross.push({ hi: { a: n, b: n, w }, lo: best, u: 0, v: best.t, lyr: c.lyr, edge: true }); } }
  cross.sort((a, b) => a.lyr - b.lyr);
  const y = Float64Array.from(base), floor = Float64Array.from(base);
  // binary heap on height, highest first
  const spread = (seeds, block) => { const h = [], up = i => { while (i) { const p = (i - 1) >> 1; if (h[p][0] >= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, down = () => { let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < h.length && h[c][0] > h[m][0]) m = c; if (m === i) return; [h[m], h[i]] = [h[i], h[m]]; i = m; } };
    for (const [n, v] of seeds) if (v > y[n] + 1e-3) { y[n] = v; h.push([v, n]); up(h.length - 1); }
    while (h.length) { const [v, n] = h[0], last = h.pop(); if (h.length) { h[0] = last; down(); } if (v < y[n] - 1e-6) continue; const l = links[n]; for (let q = 0; q < l.length; q += 3) { const m = l[q], nv = v - l[q + 1] * l[q + 2]; if (block && block.has(m)) continue; if (nv > y[m] + 1e-3) { y[m] = nv; h.push([nv, m]); up(h.length - 1); } } } };
  // a bridge with no mapped road beneath it still crosses something (a railway, a canal): give it air unless the land already falls away or water is there
  { const seeds = []; for (const w of ways) { if (!w.br || !w.car || crossed.has(w.r.id) || /^(service|track|living_street)$/.test(w.r.c)) continue; let L = 0; for (let i = 1; i < w.ns.length; i++) L += Math.hypot(X[w.ns[i]] - X[w.ns[i - 1]], Z[w.ns[i]] - Z[w.ns[i - 1]]); if (L < 14) continue; const drop = Math.max(...w.ns.map(n => base[n] - w.t.hf.at(X[n] - w.t.ox, Z[n] - w.t.oz))); if (drop > 3) continue; const wet = (w.t.data.areas || []).some(a => a.k === 'water' && inside(a.p || a.o, (X[w.ns[w.ns.length >> 1]] - w.t.ox) * 10, (Z[w.ns[w.ns.length >> 1]] - w.t.oz) * 10)); if (wet) continue; for (const n of w.ns.slice(1, -1).length ? w.ns.slice(1, -1) : w.ns) seeds.push([n, G[n] + UNKNOWN * Math.max(1, Math.min(2, w.lyr))]); } spread(seeds); }
  // a main road never meets the end of its bridge at a wall: where the survey leaves one, the approach climbs to it
  { const seeds = []; for (const w of ways) { if (!w.car || !/^(motorway|trunk|primary|secondary)/.test(w.r.c)) continue; for (let i = 1; i < w.ns.length; i++) { const a = w.ns[i - 1], b = w.ns[i], d = y[b] - y[a], L = Math.hypot(X[b] - X[a], Z[b] - Z[a]) || 1; if (Math.abs(d) / L > .12 && (w.br || /^(motorway|trunk)/.test(w.r.c))) seeds.push([d > 0 ? b : a, Math.max(y[a], y[b]) + .01]); } } spread(seeds); }
  const at = (s, t) => y[s.a] + (y[s.b] - y[s.a]) * t; let left = 0;
  const lift = () => { let n = 0; for (const c of cross) { const need = at(c.lo, c.v) + CLEAR - at(c.hi, c.u); if (need <= 0.02) continue; n++; const lowside = new Set([c.lo.a, c.lo.b]); const top = e => Math.max(y[e], Math.min(y[e] + need, base[e] + STOREY * Math.max(1, c.hi.w.lyr) + 2.5));   // ramps that wind over themselves (a parkade) would otherwise lift each other for ever
      for (const n of [c.hi.a, c.hi.b]) if (!lowside.has(n)) floor[n] = Math.max(floor[n], top(n)); spread([[c.hi.a, top(c.hi.a)], [c.hi.b, top(c.hi.b)]], lowside); } return n; };
  for (let round = 0; round < 6; round++) {
    left = lift(); if (!left && round) break;
    // 4. round the crests and sags of what was lifted
    const up = []; for (let n = 0; n < N; n++) if (y[n] > base[n] + 0.02 || bridgeN[n]) up.push(n);
    for (let it = 0; it < 14; it++) for (const n of up) { const l = links[n]; if (l.length !== 6) continue; const avg = (y[l[0]] * l[4] + y[l[3]] * l[1]) / (l[1] + l[4]); y[n] = Math.max(floor[n], y[n] + (avg - y[n]) * 0.5); }
  }
  lift(); left = cross.filter(c => !c.edge && at(c.lo, c.v) + CLEAR - at(c.hi, c.u) > 0.6).length;
  const merged = gores({ X, Z, y, G, links, ways, cells, C, floor, base, cross });
  return { X, Z, y, G, ways, cross, left, N, merged };
}
/* Where a slip road leaves or joins, the two carriageways lie on top of one another for up to some hundred metres. There they are one surface: the smaller road takes the height of the bigger one,
   station by station, for as long as they overlap, and only then eases to where it is going, no steeper than it must be. */
const RANK = { motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5, motorway_link: 4, trunk_link: 4, primary_link: 3, secondary_link: 3, tertiary_link: 2 }, rank = w => (RANK[w.r.c] || 0) * 100 + w.hw;
export function gores({ X, Z, y, G, links, ways, cells, C, floor, cross }) {
  const over = new Set(); for (const c of cross) over.add(c.hi.w.r.id + '|' + c.lo.w.r.id).add(c.lo.w.r.id + '|' + c.hi.w.r.id);   // a road it passes over or under is never the one it joins
  const at = new Map(); for (const w of ways) if (w.car && RANK[w.r.c]) for (const n of w.ns) (at.get(n) || at.set(n, []).get(n)).push(w);
  const tied = new Map(), pass = w => /^(motorway|trunk)/.test(w.r.c);
  /* the piece of a bigger road this spot lies on, at about this height */
  const master = (w, n, level) => { let best = null, bd = 1e9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of cells.get((Math.floor(X[n] / C) + i) * 100003 + Math.floor(Z[n] / C) + j) || []) { const o = s.w; if (o === w || !o.car || !RANK[o.r.c] || rank(o) < rank(w) || rank(o) === rank(w) && String(o.r.id) >= String(w.r.id) || s.a === n || s.b === n || over.has(w.r.id + '|' + o.r.id)) continue;
      const ex = X[s.b] - X[s.a], ez = Z[s.b] - Z[s.a], L2 = ex * ex + ez * ez || 1, raw = ((X[n] - X[s.a]) * ex + (Z[n] - Z[s.a]) * ez) / L2, t = Math.max(0, Math.min(1, raw)), d = Math.hypot(X[s.a] + ex * t - X[n], Z[s.a] + ez * t - Z[n]); if (d > o.hw + w.hw - .5 || d >= bd) continue;
      const past = (raw < 0 ? -raw : raw > 1 ? raw - 1 : 0) * Math.sqrt(L2); if (past > 1.5 || past > .05 && (raw < 0 ? s.a === o.ns[0] : s.b === o.ns.at(-1))) continue;   /* past its end there is no road to lie on */ const h = y[s.a] + (y[s.b] - y[s.a]) * t; if (Math.abs(h - level) > 1.2) continue; bd = d; best = { s, t, h }; } return best; };
  /* how high a spot must be for the bridge ahead still to be reached: nothing is tied lower than that */
  const ramp = .085, need = Float64Array.from(G, () => -1e9); { let wave = []; for (let n = 0; n < G.length; n++) if (floor[n] > G[n] + .3 && at.has(n)) { need[n] = floor[n]; wave.push(n); } while (wave.length) { const next = []; for (const n of wave) { const l = links[n]; for (let k = 0; k < l.length; k += 3) { const v = need[n] - l[k + 1] * ramp; if (v > need[l[k]] + .01 && v > G[l[k]] - 1) { need[l[k]] = v; next.push(l[k]); } } } wave = next; } }
  const moved = new Set(), fast = ways.filter(w => w.car && RANK[w.r.c]).sort((a, b) => rank(b) - rank(a));
  for (let turn = 0; turn < 3; turn++) for (const w of fast) for (const e of [0, 1]) {
    const ns = e ? w.ns.slice().reverse() : w.ns, first = ns[0], others = (at.get(first) || []).filter(o => o !== w); if (!others.some(o => rank(o) > rank(w) || rank(o) === rank(w) && String(o.r.id) < String(w.r.id) || tied.has(first))) continue; if (!pass(w) && !others.some(pass)) continue;
    let level = y[first]; for (let i = 1; i < ns.length; i++) { const n = ns[i]; if (at.get(n).some(o => rank(o) > rank(w))) { level = y[n]; continue; } const m = master(w, n, level); if (!m || m.h < need[n] - .05) break; tied.set(n, m); moved.add(w); y[n] = level = m.h; }
  }
  /* beyond the nose it may climb or fall at no more than this; where a bridge ahead needs its height that wins, and the slope is what is left */
  const q = [...tied.keys()], far = new Map(q.map(n => [n, 0])), eases = n => { const l = at.get(n) || []; return l.length && l.every(o => /_link$/.test(o.r.c) || moved.has(o)); }; for (let i = 0; i < q.length; i++) { const n = q[i], l = links[n]; for (let k = 0; k < l.length; k += 3) { const m = l[k], d = far.get(n) + l[k + 1]; if (far.has(m) && far.get(m) <= d || d > 260 || !eases(m)) continue; far.set(m, d); const lo = y[n] - l[k + 1] * ramp, hi = y[n] + l[k + 1] * ramp, was = y[m]; y[m] = Math.max(Math.min(was, hi), lo, floor[m] > G[m] + .3 ? Math.min(floor[m], was) : -1e9); if (Math.abs(y[m] - was) > .005) q.push(m); } }
  /* the climb that is left is shared out evenly along the ramp, not taken in one place */
  const free = q.filter(n => !tied.has(n) && links[n].length === 6); for (let it = 0; it < 160; it++) { let move = 0; for (const n of it & 1 ? free : free.slice().reverse()) { const l = links[n], v = Math.max((y[l[0]] * l[4] + y[l[3]] * l[1]) / (l[1] + l[4]), floor[n] > G[n] + .3 ? Math.min(floor[n], y[n]) : G[n] - .05); move = Math.max(move, Math.abs(v - y[n])); y[n] += (v - y[n]) * .9; } if (move < .004) break; }
  return tied.size;
}
/** Every place a drivable road simply stops, region-wide: [{tile, way, last (point index), x, z, dx, dz}] with (dx, dz) pointing onwards. */
export function stubs(tiles) {
  const deg = new Map(), out = [], has = (x, z) => tiles.has(Math.floor(x / 1000) + '_' + Math.floor(z / 1000)), drive = r => CLASSES[r.c]?.car && CLASSES[r.c].w >= 4;
  for (const t of tiles.values()) for (const r of t.data.roads) if (CLASSES[r.c]?.car) for (let i = 0; i < r.p.length; i += 2) { const k = Math.round(t.ox * 10 + r.p[i]) + ',' + Math.round(t.oz * 10 + r.p[i + 1]); deg.set(k, (deg.get(k) || 0) + (i === 0 || i === r.p.length - 2 ? 1 : 2)); }
  for (const t of tiles.values()) for (const r of t.data.roads) { if (!drive(r) || isTunnel(r) || r.p.length < 4) continue;
    for (const last of [0, r.p.length - 2]) { const x = r.p[last] / 10, z = r.p[last + 1] / 10; if (deg.get(Math.round(t.ox * 10 + r.p[last]) + ',' + Math.round(t.oz * 10 + r.p[last + 1])) !== 1) continue; if (![[-3, 0], [3, 0], [0, -3], [0, 3]].every(([a, b]) => has(x + t.ox + a, z + t.oz + b))) continue;
      let q = last ? last - 2 : 2; const px = r.p[q] / 10, pz = r.p[q + 1] / 10, L = Math.hypot(x - px, z - pz) || 1; out.push({ t, r, last, x, z, dx: (x - px) / L, dz: (z - pz) / L }); } }
  return out;
}
/** Roads that stop a few metres short of the road they were heading for are joined to it: the gap is in the survey, not on the ground. */
export function join(tiles) {
  let n = 0; const touched = new Set();
  for (const s of stubs(tiles)) { let best = null; const hwS = carriageWidth(s.r) / 2;
    for (const o of s.t.data.roads) { if (o === s.r || !CLASSES[o.c]?.car || CLASSES[o.c].w < 4 || isTunnel(o) || layerOf(o) !== layerOf(s.r) || /^motorway/.test(o.c) !== /^motorway/.test(s.r.c)) continue;
      for (let i = 0; i + 3 < o.p.length; i += 2) { const ax = o.p[i] / 10, az = o.p[i + 1] / 10, ex = o.p[i + 2] / 10 - ax, ez = o.p[i + 3] / 10 - az, L2 = ex * ex + ez * ez; if (!L2) continue; const u = Math.max(0, Math.min(1, ((s.x - ax) * ex + (s.z - az) * ez) / L2)), qx = ax + ex * u, qz = az + ez * u, d = Math.hypot(qx - s.x, qz - s.z); if (d > carriageWidth(o) / 2 + 5 || (best && d >= best.d)) continue; if (d > 0.5 && ((qx - s.x) * s.dx + (qz - s.z) * s.dz) / d < 0.35) continue; best = { o, i, u, qx, qz, d }; } }
    if (!best) continue; const X = Math.round(best.qx * 10), Z = Math.round(best.qz * 10), o = best.o; if (X < 0 || Z < 0 || X > 10000 || Z > 10000) continue;
    const near = [best.i, best.i + 2].find(k => Math.hypot(o.p[k] - X, o.p[k + 1] - Z) < 8), jx = near === undefined ? X : o.p[near], jz = near === undefined ? Z : o.p[near + 1]; if (near === undefined) { o.p.splice(best.i + 2, 0, X, Z); delete o.deck; }
    if (s.r.p[s.last] !== jx || s.r.p[s.last + 1] !== jz) { if (s.last) s.r.p.push(jx, jz); else s.r.p.unshift(jx, jz); delete s.r.deck; } n++; touched.add(s.t); void hwS;
  }
  return { n, touched };
}
/** What stands at the end of every road that really does end. kind 0: turning circle, 1: gate, 2: road closed. Stored per tile as flat integers [x, z, dx, dz, halfWidth, radius, kind] (dm, dx/dz in hundredths). */
export function ends(tiles, bounds) {
  const count = [0, 0, 0]; for (const t of tiles.values()) delete t.data.ends;
  for (const s of stubs(tiles)) { const hw = carriageWidth(s.r) / 2, major = /^(motorway|trunk|primary|secondary|tertiary)/.test(s.r.c), X = s.x + s.t.ox, Z = s.z + s.t.oz;
    if (major && Math.min(X - bounds[0], bounds[1] - X, Z - bounds[2], bounds[3] - Z) < 1200) continue;   // a main road leaving the mapped city carries on as the national road
    let room = 12; for (const b of s.t.data.buildings) { for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) { const ax = b.p[j] / 10, az = b.p[j + 1] / 10, ex = b.p[i] / 10 - ax, ez = b.p[i + 1] / 10 - az, L2 = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((s.x - ax) * ex + (s.z - az) * ez) / L2)), d = Math.hypot(ax + ex * u - s.x, az + ez * u - s.z); if (d < room) room = d; if (Math.abs(ax - s.x) > 400) break; } }
    const kind = major ? 2 : s.r.c === 'service' || s.r.c === 'track' ? 1 : 0, R = kind ? 0 : Math.min(room - 0.8, Math.max(hw + 2.6, 6.5)); if (kind === 1 && room < 2.5) continue;   // a driveway that ends at a building needs nothing
    (s.t.data.ends ||= []).push(Math.round(s.x * 10), Math.round(s.z * 10), Math.round(s.dx * 100), Math.round(s.dz * 100), Math.round(hw * 10), Math.round(Math.max(0, R) * 10), kind); count[kind]++; }
  return count;
}
const inside = (p, x, z) => { if (!Array.isArray(p)) return false; const q = Array.isArray(p[0]) ? p[0] : p; let c = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > z) !== (q[j + 1] > z) && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), dry = process.argv.includes('--dry');
  const mp = path.join(root, 'data/world/za/manifest.json');
  for (const region of (arg('--region') || 'capetown,johannesburg,durban').split(',')) {
    const t0 = Date.now(), tiles = loadRegion(root, region), before = new Map([...tiles.values()].map(t => [t, t.data.ends?.join()])), gap = join(tiles), s = solve(tiles); let decks = 0, wrote = 0; const dirty = new Set(gap.touched), all = [...tiles.values()], withRoads = all.filter(t => t.data.roads.length), box = [Math.min(...withRoads.map(t => t.ox)), Math.max(...withRoads.map(t => t.ox)) + 1000, Math.min(...withRoads.map(t => t.oz)), Math.max(...withRoads.map(t => t.oz)) + 1000], kinds = ends(tiles, box); for (const t of all) if (t.data.ends?.join() !== before.get(t)) dirty.add(t);
    for (const w of s.ways) { if (w.r.mole) continue;   /* a quay's own height comes from quays.mjs */ const lifted = w.br || w.ns.some(n => Math.abs(s.y[n] - s.G[n]) > 0.06), had = !!w.r.deck; if (lifted) { w.r.deck = w.ns.map(n => Math.round(s.y[n] * 100)); decks++; dirty.add(w.t); } else if (had) { delete w.r.deck; dirty.add(w.t); } }
    if (!dry) { const man = JSON.parse(fs.readFileSync(mp, 'utf8')); for (const t of dirty) { const b = Buffer.from(JSON.stringify(t.data)); fs.writeFileSync(t.file, b); wrote++; const e = man.regions[region].tiles[t.tx + '_' + t.tz]; if (e) { e.bytes = b.length; e.sha256 = crypto.createHash('sha256').update(b).digest('hex'); } } fs.writeFileSync(mp, JSON.stringify(man, null, 1)); }
    console.log(`${region}: ${s.N} stations, ${s.cross.length} crossings, ${s.left} still short, ${decks} ways with a deck, ${s.merged} stations tied to the road they join, ${gap.n} gaps joined, ends: ${kinds[0]} turning circles, ${kinds[1]} gates, ${kinds[2]} closures, ${wrote} tiles written, ${Date.now() - t0} ms`);
  }
}
