// Road-on-ground quality metrics over the committed Cape Town tiles, headless (no browser).
// It builds every tile the way GeoWorld does (HeightField, then carveRoads) and measures what a driver or a camera would notice:
//   grade      longitudinal slope of the road surface, over 8 m
//   cross      cross-slope: height difference between the two road edges / width (a road should not tilt sideways)
//   seam       change of grade where a road crosses a tile edge (the two tiles are carved on their own)
//   rough      RMS of the second difference of the surface at 4 m spacing, in cm (bumps)
//   step       height jump between the ground at a junction and the ground 6 m up each branch is not measured; see grade
// Usage: node tools/world/road_quality.mjs [--json] [--region capetown]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HeightField } from '../../projects/templates/open-world/terrain.js';
import { carveRoads, CLASSES, laneInfo, resample } from '../../projects/templates/open-world/roads.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const region = process.argv.includes('--region') ? process.argv[process.argv.indexOf('--region') + 1] : 'capetown';
const dir = path.join(ROOT, 'data/world/za', region), T = 1000;
const tiles = new Map();
for (const f of fs.readdirSync(dir)) {
  const m = /^t_(-?\d+)_(-?\d+)\.json$/.exec(f); if (!m) continue;
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), tx = +m[1], tz = +m[2];
  if (process.argv.includes('--runtime-carve')) delete data.hc;   // measure the old per-tile runtime carve for comparison
  const hf = new HeightField(data); if (!hf.baked) carveRoads(hf, data); tiles.set(tx + '_' + tz, { tx, tz, ox: tx * T, oz: tz * T, data, hf });
}
// the surface as RENDERED: terrainGeometry splits each cell into triangles (a,c,b) and (b,c,d), so sample that, not the bilinear height the carve works with
const H = (x, z) => {
  const t = tiles.get(Math.floor(x / T) + '_' + Math.floor(z / T)); if (!t) return NaN;
  const hf = t.hf, st = hf.step, n = hf.n, lx = Math.min(T - 1e-6, x - t.ox), lz = Math.min(T - 1e-6, z - t.oz), i = Math.min(n - 2, Math.floor(lx / st)), j = Math.min(n - 2, Math.floor(lz / st)), fx = lx / st - i, fz = lz / st - j;
  const a = hf.h[j * n + i], b = hf.h[j * n + i + 1], c = hf.h[(j + 1) * n + i], d = hf.h[(j + 1) * n + i + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
};
const mx = a => a.reduce((m, v) => v > m ? v : m, 0);
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

const grades = [], cross = [], seams = [], rough = [], ways = new Map();
let carLen = 0, steepLen = 0, tilted = 0, samples = 0;
for (const t of tiles.values()) for (const r of t.data.roads) {
  const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || r.tunnel === 'yes' || r.tunnel === 'building_passage' || (r.bridge && r.bridge !== 'no')) continue;
  const info = laneInfo(r), width = info.lanes >= 4 && cls.w < 11 ? cls.w + 2 : cls.w, pts = [];
  for (let i = 0; i < r.p.length; i += 2) pts.push([t.ox + r.p[i] / 10, t.oz + r.p[i + 1] / 10]);
  const sub = resample(pts, 4); if (sub.length < 3) continue;
  const ys = sub.map(p => H(p[0], p[1])); if (ys.some(Number.isNaN)) continue;
  for (let i = 0; i + 2 < sub.length; i++) { const d2 = ys[i] - 2 * ys[i + 1] + ys[i + 2]; rough.push(d2 * 100); }
  for (let i = 0; i + 2 < sub.length; i++) {                                       // grade over 8 m centred on i+1
    const L = Math.hypot(sub[i + 2][0] - sub[i][0], sub[i + 2][1] - sub[i][1]) || 8, g = Math.abs(ys[i + 2] - ys[i]) / L; grades.push(g); carLen += 4; if (g > 0.12) steepLen += 4;
    const p0 = sub[i], p1 = sub[i + 2]; let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const q = sub[i + 1], a = H(q[0] - dz * width / 2, q[1] + dx * width / 2), b = H(q[0] + dz * width / 2, q[1] - dx * width / 2);
    if (!Number.isNaN(a) && !Number.isNaN(b)) { const c = Math.abs(a - b) / width; cross.push(c); samples++; if (c > 0.06) tilted++; }
  }
  const k = r.id; if (!ways.has(k)) ways.set(k, []); ways.get(k).push({ pts, t });
}
// seams: join the pieces of one way that meet on a tile edge, then compare the grade 10 m before and after the edge
const onEdge = v => { const m = ((v % T) + T) % T; return m < 0.25 || m > T - 0.25; };
for (const pieces of ways.values()) {
  if (pieces.length < 2) continue;
  for (const A of pieces) for (const B of pieces) {
    if (A === B) continue;
    const e = A.pts.at(-1), s = B.pts[0]; if (Math.hypot(e[0] - s[0], e[1] - s[1]) > 0.3 || !(onEdge(e[0]) || onEdge(e[1]))) continue;
    const joined = A.pts.concat(B.pts.slice(1)), sub = resample(joined, 2), m = sub.reduce((bi, p, i) => Math.hypot(p[0] - e[0], p[1] - e[1]) < Math.hypot(sub[bi][0] - e[0], sub[bi][1] - e[1]) ? i : bi, 0);
    if (m < 5 || m + 5 >= sub.length) continue;
    const y = i => H(sub[i][0], sub[i][1]), g1 = (y(m) - y(m - 5)) / 10, g2 = (y(m + 5) - y(m)) / 10; if (Number.isNaN(g1 + g2)) continue;
    seams.push(Math.abs(g2 - g1));
  }
}
const out = {
  region, tiles: tiles.size, carRoadKm: +(carLen / 1000).toFixed(1),
  gradePct: { p50: +(pct(grades, .5) * 100).toFixed(1), p95: +(pct(grades, .95) * 100).toFixed(1), max: +(mx(grades) * 100).toFixed(1), over12Share: +(steepLen / carLen * 100).toFixed(1) },
  crossSlopePct: { p50: +(pct(cross, .5) * 100).toFixed(1), p95: +(pct(cross, .95) * 100).toFixed(1), max: +(mx(cross) * 100).toFixed(1), over6Share: +(tilted / samples * 100).toFixed(1) },
  seam: { count: seams.length, gradeBreakPct: { p50: +(pct(seams, .5) * 100).toFixed(2), p95: +(pct(seams, .95) * 100).toFixed(2), max: +(mx(seams) * 100).toFixed(2) } },
  roughCm: { rms: +Math.sqrt(rough.reduce((s, v) => s + v * v, 0) / rough.length).toFixed(1), p95: +pct(rough.map(Math.abs), .95).toFixed(1) },
};
// --check: the gate. Thresholds sit just outside what the bake achieves on Cape Town, so a regression in the baker, the runtime or the data fails loudly.
if (process.argv.includes('--check')) {
  const fails = [], baked = [...tiles.values()].filter(t => t.hf.baked).length;
  if (baked !== tiles.size) fails.push(baked + ' of ' + tiles.size + ' tiles are baked (run node tools/world/bake_roads.mjs)');
  let edge = 0; for (const t of tiles.values()) { const r = tiles.get((t.tx + 1) + '_' + t.tz), b = tiles.get(t.tx + '_' + (t.tz + 1)); const n = t.hf.n;
    for (let k = 0; k < n; k++) { if (r && Math.abs(t.hf.h[k * n + n - 1] - r.hf.h[k * n]) > 0.011) edge++; if (b && Math.abs(t.hf.h[(n - 1) * n + k] - b.hf.h[k]) > 0.011) edge++; } }
  if (edge) fails.push(edge + ' shared border samples differ between neighbouring tiles');
  const lim = [['crossSlopePct.over6Share', out.crossSlopePct.over6Share, 7], ['gradePct.over12Share', out.gradePct.over12Share, 9], ['seam p95', out.seam.gradeBreakPct.p95, 10], ['seam p50', out.seam.gradeBreakPct.p50, 2.5], ['roughCm.rms', out.roughCm.rms, 12]];
  for (const [n, v, max] of lim) if (v > max) fails.push(n + ' = ' + v + ' (limit ' + max + ')');
  console.log(fails.length ? 'road quality FAILED:\n - ' + fails.join('\n - ') : 'road quality ok: ' + JSON.stringify({ over6: out.crossSlopePct.over6Share, over12: out.gradePct.over12Share, seamP95: out.seam.gradeBreakPct.p95, rough: out.roughCm.rms }));
  process.exit(fails.length ? 1 : 0);
}
console.log(process.argv.includes('--json') ? JSON.stringify(out) : JSON.stringify(out, null, 1));
