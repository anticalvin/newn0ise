// Bake roads into the ground for a whole region, offline, with every tile in view.
//
// Why: carving a tile on its own (roads.js carveRoads) cannot see the road continue in the next tile, leaves the border samples uncarved, and gives each way its own
// elevation at a junction. Measured on the Cape Town tiles that left a median grade break of 4% (worst 54%) wherever a road crosses a tile edge, and one road sample in eight tilted
// more than 6% sideways. Here the region is one height grid and one road network:
//   1. every way is joined across tile edges into one chain, resampled to <= 4 m;
//   2. the chain's elevation is the raw DEM along it, smoothed along the road (odd reflection at the ends, so a hill slope is kept and only noise goes) and grade-limited;
//   3. every junction (an OSM vertex shared by two chains) gets ONE elevation, weighted to the wider road, and the chains are bent to meet it (iterated);
//   4. the ground is flattened across each road (a level shelf, so no sideways tilt) and blended into the land, on the global grid, so tile borders are carved like any other sample.
// The result is stored per tile as `hc`: int16 centimetre offsets from the raw `hm` (raw stays untouched, so the bake is repeatable and can be undone). HeightField adds it, and
// the runtime carve is skipped for baked tiles. Shared border samples receive the identical value in both tiles, so seams are exact by construction.
// Usage: node tools/world/bake_roads.mjs [--region capetown] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CLASSES, laneInfo, resample } from '../../projects/templates/open-world/roads.js';

export const BAKE_VERSION = 3;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d;
const smooth01 = t => t * t * (3 - 2 * t);
// How steep each kind of road may be, and how far its bumps are ironed out (times the base width). Engineers cut and fill a highway; a back street rides the hill (Cape Town's steepest mapped streets are about 18%).
const RULE = { motorway: [.065, 3.4], trunk: [.075, 2.8], motorway_link: [.085, 2], trunk_link: [.085, 2], primary: [.12, 1.9], primary_link: [.12, 1.6], secondary: [.15, 1.5], secondary_link: [.15, 1.4], tertiary: [.18, 1.2] };
const ruleOf = c => RULE[c] || [.2, 1];
const MARGIN = +(process.env.BAKE_MARGIN || 0.8), BLEND = +(process.env.BAKE_BLEND || 1.6);   // shelf margin and blend width in grid cells
const JUNCTION_REACH = 34;
const TIE_REACH = +(process.env.BAKE_TIE_REACH || 24), TIE_BASE = +(process.env.BAKE_TIE_BASE || 0.05), TIE_SLOPE = +(process.env.BAKE_TIE_SLOPE || 0.03), TIE_SWEEPS = +(process.env.BAKE_SWEEPS || 60);       // metres over which a chain is bent to meet its junction elevation

/* pure core, used by the CLI and by the tests: tiles = [{tx,tz,data}] (data as in a tile json, `hm` raw), returns Map 'tx_tz' -> Int16Array hc */
export function bakeRegion(tiles, { T = 1000 } = {}) {
  const G = tiles[0].data.grid, step = T / G;
  const txs = tiles.map(t => t.tx), tzs = tiles.map(t => t.tz), tx0 = Math.min(...txs), tz0 = Math.min(...tzs);
  const NX = (Math.max(...txs) - tx0 + 1) * G + 1, NZ = (Math.max(...tzs) - tz0 + 1) * G + 1, have = new Uint8Array(NX * NZ), raw = new Float32Array(NX * NZ);
  for (const t of tiles) {
    const u = Buffer.from(t.data.hm, 'base64'), h = new Int16Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), n = G + 1;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = ((t.tz - tz0) * G + j) * NX + (t.tx - tx0) * G + i; raw[k] = h[j * n + i] / 10; have[k] = 1; }
  }
  // a survey hole (one sample 217 m under the sea off the West Coast) is not a place: take the middle of its neighbours. Applied through `hc`, so `hm` stays untouched.
  const holes = new Map(); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; if (!have[k]) continue; const n = [k - 1, k + 1, k - NX, k + NX, k - NX - 1, k - NX + 1, k + NX - 1, k + NX + 1].filter(q => have[q]).map(q => raw[q]).sort((a, b) => a - b), lo = n[0], hi = n.at(-1); if (raw[k] < lo - 45 || raw[k] > hi + 45) holes.set(k, n[n.length >> 1] - raw[k]); }
  for (const [k, d] of holes) raw[k] += d;
  const X0 = tx0 * T, Z0 = tz0 * T;
  const rawAt = (x, z) => {
    const fx = Math.min(NX - 1.0001, Math.max(0, (x - X0) / step)), fz = Math.min(NZ - 1.0001, Math.max(0, (z - Z0) / step)), i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j;
    return (raw[j * NX + i] * (1 - tx) + raw[j * NX + i + 1] * tx) * (1 - tz) + (raw[(j + 1) * NX + i] * (1 - tx) + raw[(j + 1) * NX + i + 1] * tx) * tz;
  };

  // ---- 1. chains: pieces of one way joined across tile edges ----
  const pieces = new Map();
  for (const t of tiles) for (const r of t.data.roads) {
    const cls = CLASSES[r.c]; if (!cls || cls.w < 3 || r.tunnel === 'yes' || r.tunnel === 'building_passage' || (r.bridge && r.bridge !== 'no')) continue;
    const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([t.tx * T + r.p[i] / 10, t.tz * T + r.p[i + 1] / 10]); if (pts.length < 2) continue;
    const k = r.id + '|' + r.c; if (!pieces.has(k)) pieces.set(k, []); pieces.get(k).push({ r, cls, pts });
  }
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.25;
  const chains = [];
  for (const list of pieces.values()) {
    let work = list.map(p => ({ r: p.r, cls: p.cls, pts: p.pts.slice() }));
    for (let again = true; again;) {
      again = false;
      outer: for (let a = 0; a < work.length; a++) for (let b = 0; b < work.length; b++) {
        if (a === b) continue; const A = work[a], B = work[b];
        if (same(A.pts.at(-1), B.pts[0])) { A.pts = A.pts.concat(B.pts.slice(1)); work.splice(b, 1); again = true; break outer; }
        if (same(A.pts.at(-1), B.pts.at(-1))) { A.pts = A.pts.concat(B.pts.slice(0, -1).reverse()); work.splice(b, 1); again = true; break outer; }
      }
    }
    for (const w of work) {
      const info = laneInfo(w.r), width = info.lanes >= 4 && w.cls.w < 11 ? w.cls.w + 2 : w.cls.w, pts = resample(w.pts, 4);
      if (pts.length < 2) continue;
      const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      chains.push({ id: w.r.id, max: ruleOf(w.r.c)[0], iron: ruleOf(w.r.c)[1], cls: w.cls, car: !!w.cls.car, width, pts, s, y: null });
    }
  }

  // ---- 2. elevation along each chain ----
  for (const c of chains) {
    const n = c.pts.length, y0 = c.pts.map(p => rawAt(p[0], p[1])), sigma = (12 + 1.2 * c.width) * c.iron, reach = sigma * 2.6, y = new Float64Array(n);
    const L = c.s[n - 1], at = (i) => i;                                                   // extended sample j: real index, or reflected through an end
    for (let i = 0; i < n; i++) {
      let sw = 0, sy = 0;
      for (let j = i; j >= -n; j--) { const jj = j < 0 ? -j : j; if (jj >= n) break; const sj = j < 0 ? -c.s[jj] : c.s[jj], d = c.s[i] - sj; if (d > reach) break; const yj = j < 0 ? 2 * y0[0] - y0[jj] : y0[jj], w = Math.exp(-d * d / (2 * sigma * sigma)); sw += w; sy += w * yj; if (j === i) continue; }
      for (let j = i + 1; j < 2 * n; j++) { const jj = j < n ? j : 2 * (n - 1) - j; if (jj < 0) break; const sj = j < n ? c.s[j] : 2 * L - c.s[jj], d = sj - c.s[i]; if (d > reach) break; const yj = j < n ? y0[j] : 2 * y0[n - 1] - y0[jj], w = Math.exp(-d * d / (2 * sigma * sigma)); sw += w; sy += w * yj; }
      y[i] = sy / sw; void at;
    }
    limitGrade(c, y); c.y = y;
  }

  // ---- 3. junctions: one elevation per shared OSM vertex ----
  const nodes = new Map(), key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
  chains.forEach((c, ci) => c.pts.forEach((p, i) => { const k = key(p); let a = nodes.get(k); if (!a) nodes.set(k, a = []); a.push([ci, i]); }));
  const junctions = [...nodes.values()].filter(a => a.length > 1 && new Set(a.map(v => v[0])).size > 1);
  // one pass, no iteration: the target at a junction is the width-weighted mean of the SMOOTHED profiles that meet there (so it cannot compound). Each chain then takes the exact residual at
  // its junction vertices, blended smoothly between consecutive junctions and fading over JUNCTION_REACH beyond the first and last one.
  const fix = chains.map(() => []);
  for (const a of junctions) {
    let sw = 0, sy = 0; for (const [ci, i] of a) { const w = chains[ci].width ** 2; sw += w; sy += w * chains[ci].y[i]; }
    const target = sy / sw; for (const [ci, i] of a) fix[ci].push([i, target - chains[ci].y[i]]);
  }
  chains.forEach((c, ci) => {
    const f = fix[ci]; if (!f.length) return; f.sort((p, q) => p[0] - q[0]);
    const k = []; for (const v of f) { const last = k.at(-1); if (last && last[0] === v[0]) last[1] = (last[1] + v[1]) / 2; else k.push(v.slice()); }   // a vertex met twice (loop closure) keeps the mean
    const res = new Float64Array(c.y.length);
    for (let i = 0; i < res.length; i++) {
      const s = c.s[i]; let q = 0; while (q < k.length && k[q][0] < i) q++;
      if (q < k.length && k[q][0] === i) { res[i] = k[q][1]; continue; }
      const prev = q > 0 ? k[q - 1] : null, next = q < k.length ? k[q] : null;
      if (prev && next) { const sa = c.s[prev[0]], sb = c.s[next[0]]; res[i] = prev[1] + (next[1] - prev[1]) * smooth01((s - sa) / (sb - sa || 1)); }
      else if (prev) res[i] = prev[1] * (1 - smooth01(Math.min(1, (s - c.s[prev[0]]) / JUNCTION_REACH)));
      else res[i] = next[1] * (1 - smooth01(Math.min(1, (c.s[next[0]] - s) / JUNCTION_REACH)));
    }
    for (let i = 0; i < res.length; i++) c.y[i] += res[i];
  });

  // ---- 3b. level the network: roads that share grid cells may not differ by more than a gentle cross-slope ----
  // Roads alone on the hillside carve cleanly (under 1% of samples tilt), but where two roads lie within a few cells of each other (dual carriageways, service lanes, side streets) they
  // want different heights and a 10 m grid can only join them with a tilt. So every pair of nearby stations on different roads (or far apart on one road: hairpins) is tied by
  // |y_i - y_j| <= TIE_BASE + TIE_SLOPE * distance. Projected until it holds, the wider road moving less, with the chains re-smoothed and the junctions re-met between sweeps.
  const cell = new Map(); chains.forEach((c, ci) => c.pts.forEach((p, i) => { const k = Math.floor(p[0] / TIE_REACH) + ',' + Math.floor(p[1] / TIE_REACH); let a = cell.get(k); if (!a) cell.set(k, a = []); a.push(ci, i); }));
  const ties = [];
  chains.forEach((c, ci) => c.pts.forEach((p, i) => {
    const cx = Math.floor(p[0] / TIE_REACH), cz = Math.floor(p[1] / TIE_REACH), best = new Map();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const arr = cell.get((cx + a) + ',' + (cz + b)); if (!arr) continue;
      for (let q = 0; q < arr.length; q += 2) { const cj = arr[q], j = arr[q + 1]; if (cj < ci || (cj === ci && (j <= i || Math.abs(chains[cj].s[j] - c.s[i]) < 70))) continue;
        const d = Math.hypot(chains[cj].pts[j][0] - p[0], chains[cj].pts[j][1] - p[1]); if (d > TIE_REACH) continue; const o = best.get(cj); if (!o || d < o[0]) best.set(cj, [d, j]); } }
    for (const [cj, [d, j]] of best) ties.push([ci, i, cj, j, TIE_BASE + TIE_SLOPE * d]);
  }));
  for (let sweep = 0; sweep < TIE_SWEEPS; sweep++) {
    for (const [ci, i, cj, j, lim] of ties) {
      const A = chains[ci], B = chains[cj], diff = A.y[i] - B.y[j]; if (Math.abs(diff) <= lim) continue;
      const ex = diff - Math.sign(diff) * lim, wa = A.width, wb = B.width; A.y[i] -= ex * wb / (wa + wb); B.y[j] += ex * wa / (wa + wb);
    }
    for (const c of chains) for (let rep = 0; rep < 2; rep++) { const y = c.y, t = Float64Array.from(y); for (let i = 1; i < y.length - 1; i++) y[i] = (t[i - 1] + 2 * t[i] + t[i + 1]) / 4; }
    for (const a of junctions) { let sw = 0, sy = 0; for (const [ci, i] of a) { const w = chains[ci].width ** 2; sw += w; sy += w * chains[ci].y[i]; } const m = sy / sw; for (const [ci, i] of a) chains[ci].y[i] = m; }
    if (sweep % 6 === 5 || sweep === TIE_SWEEPS - 1) for (const c of chains) limitGrade(c, c.y);   // tying roads together may not steepen them again
  }

  // ---- 4. carve the global grid ----
  const bestW = new Float32Array(NX * NZ), bestY = new Float64Array(NX * NZ), sumW = new Float64Array(NX * NZ);
  for (const c of chains) {
    const flat = c.width / 2 + (c.car && c.cls.w >= 4 ? 2.6 : 0.4) + step * MARGIN, blend = step * BLEND, reach = flat + blend;
    for (let q = 0; q < c.pts.length - 1; q++) {
      const [ax, az] = c.pts[q], [bx, bz] = c.pts[q + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - X0) / step)), i1 = Math.min(NX - 1, Math.ceil((Math.max(ax, bx) + reach - X0) / step));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - Z0) / step)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(az, bz) + reach - Z0) / step));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = X0 + i * step, z = Z0 + j * step, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - (ax + dx * t), z - (az + dz * t)); if (d >= reach) continue;
        const k = j * NX + i, w = d <= flat ? 1 : 1 - smooth01((d - flat) / blend), y = c.y[q] + (c.y[q + 1] - c.y[q]) * t;
        if (w <= 0) continue; if (w > bestW[k]) bestW[k] = w;
        const near = Math.max(0, d - c.width / 2), pull = w * w * c.width * c.width / (1 + near * near * .25) ** 2; sumW[k] += pull; bestY[k] += pull * y;   // roads that share ground share its height by nearness and width: no steps between them
      }
    }
  }
  for (let k = 0; k < bestY.length; k++) if (sumW[k] > 0) bestY[k] /= sumW[k];
  const out = new Map(); let touched = 0;
  for (const t of tiles) {
    const n = G + 1, hc = new Int16Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = ((t.tz - tz0) * G + j) * NX + (t.tx - tx0) * G + i;
      if (holes.has(k) && !(bestW[k] > 0)) hc[j * n + i] = Math.max(-32000, Math.min(32000, Math.round(holes.get(k) * 100)));
      if (bestW[k] > 0) { hc[j * n + i] = Math.max(-32000, Math.min(32000, Math.round(((bestY[k] - raw[k]) * bestW[k] + (holes.get(k) || 0)) * 100))); touched++; }
    }
    out.set(t.tx + '_' + t.tz, hc);
  }
  return { hc: out, stats: { tiles: tiles.length, chains: chains.length, junctions: junctions.length, carvedSamples: touched, roadKm: +(chains.reduce((s, c) => s + c.s.at(-1), 0) / 1000).toFixed(1) } };
}

/* forward and backward pass: |dy/ds| <= the limit for its class, moving each sample as little as it can (the smaller change wins at each end) */
function limitGrade(c, y) {
  const n = y.length, a = Float64Array.from(y), b = Float64Array.from(y);
  for (let i = 1; i < n; i++) { const m = c.max * (c.s[i] - c.s[i - 1]); a[i] = Math.max(a[i - 1] - m, Math.min(a[i - 1] + m, a[i])); }
  for (let i = n - 2; i >= 0; i--) { const m = c.max * (c.s[i + 1] - c.s[i]); b[i] = Math.max(b[i + 1] - m, Math.min(b[i + 1] + m, b[i])); }
  for (let i = 0; i < n; i++) y[i] = (a[i] + b[i]) / 2;
}

function sha(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const region = arg('--region', 'capetown'), dry = process.argv.includes('--dry'), dir = path.join(ROOT, 'data/world/za', region), mp = path.join(ROOT, 'data/world/za/manifest.json');
  const man = JSON.parse(fs.readFileSync(mp, 'utf8')), reg = man.regions[region], T = reg.tile || 1000;
  const tiles = fs.readdirSync(dir).map(f => /^t_(-?\d+)_(-?\d+)\.json$/.exec(f) && { f, tx: +RegExp.$1, tz: +RegExp.$2 }).filter(Boolean);
  for (const t of tiles) t.data = JSON.parse(fs.readFileSync(path.join(dir, t.f), 'utf8'));
  const t0 = Date.now(), { hc, stats } = bakeRegion(tiles, { T });
  console.log('baked', JSON.stringify(stats), (Date.now() - t0) + ' ms');
  if (!dry) {
    for (const t of tiles) {
      const h = hc.get(t.tx + '_' + t.tz); t.data.hc = Buffer.from(h.buffer, h.byteOffset, h.byteLength).toString('base64'); t.data.hcv = BAKE_VERSION;
      const p = path.join(dir, t.f); fs.writeFileSync(p, JSON.stringify(t.data));
      const ent = reg.tiles[t.tx + '_' + t.tz]; if (ent) { ent.bytes = fs.statSync(p).size; ent.sha256 = sha(p); }
    }
    reg.terrain.roadBake = { version: BAKE_VERSION, tool: 'tools/world/bake_roads.mjs', field: 'hc', unit: 'centimetres, added to hm/10', note: 'roads carved into the ground across tile edges; hm is the untouched DEM' };
    fs.writeFileSync(mp, JSON.stringify(man, null, 1)); console.log('wrote', tiles.length, 'tiles and the manifest');
  }
}
