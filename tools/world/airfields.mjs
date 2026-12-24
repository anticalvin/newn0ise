// One gentle surface for every airfield in the country, written to data/world/za/airfields.json. node tools/world/airfields.mjs [--check]
// Reads the mapped runways, taxiways and aprons (venues/) and the ground the game uses there (city tiles, their borders, the fine relief, the national grid), groups what belongs together and fits a plane with a slight
// bend to it, ignoring the bumps (hangars, trees and parked aircraft are in the survey). Run after venues.py, relief.py, despike.py and any change to the baked ground.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { HeightField, decodeHM } from '../../projects/templates/open-world/terrain.js';
import { RegionFrame } from '../../projects/templates/open-world/georef.js';
import { Relief, unpack } from '../../projects/templates/open-world/relief.js';
import { level, outside } from '../../projects/templates/open-world/airfields.js';
const root = new URL('../../data/world/za/', import.meta.url), json = f => JSON.parse(fs.readFileSync(new URL(f, root))), man = json('manifest.json'), check = process.argv.includes('--check');
const d = man.national.dem, D = new Int16Array(new Uint8Array(fs.readFileSync(new URL(d.file, root))).buffer), relief = new Relief(''); relief.use(json('relief/index.json'));
const coarse = (lat, lon) => { const fx = (lon - d.west) / d.step, fy = (d.north - lat) / d.step, x = Math.floor(fx), y = Math.floor(fy), u = fx - x, v = fy - y, c = d.cols; return (D[y * c + x] * (1 - u) + D[y * c + x + 1] * u) * (1 - v) + (D[(y + 1) * c + x] * (1 - u) + D[(y + 1) * c + x + 1] * u) * v; };
const R = Object.entries(man.regions).map(([k, r]) => ({ k, r, F: new RegionFrame(r.zone, r.e0, r.n0), hz: r.horizon ? json(r.horizon.file).relief : {}, t: new Map() }));
const ground = (lat, lon) => {
  for (const q of R) { const p = q.F.toLocal(lat, lon), key = Math.floor(p.x / 1000) + '_' + Math.floor(p.z / 1000), e = q.r.tiles[key]; if (!e) continue; let h = q.t.get(key); if (!h) q.t.set(key, h = new HeightField(json(e.file))); return h.at(p.x - Math.floor(p.x / 1000) * 1000, p.z - Math.floor(p.z / 1000) * 1000); }
  const c = relief.cell(lat, lon); if (c && !c.h) c.h = unpack(new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL('relief/' + c.k + '.n0r', root)))), c.n); return relief.at(lat, lon, coarse(lat, lon));
};
const hull = p => { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = l => { const o = []; for (const q of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...half(p), ...half(p.reverse())]; };
const solve = (A, b) => { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } } const x = []; for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x; };
const all = []; for (const f of fs.readdirSync(new URL('venues/', root)).sort()) if (/^-\d+_\d+\.json$/.test(f)) all.push(...json('venues/' + f).filter(r => r.p && /^(runway|taxiway|apron)$/.test(r.k)));
const M = 110900, far = (a, b) => Math.hypot((a[0] - b[0]) * M, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180)), run = r => { let l = 0; for (let i = 2; i < r.p.length; i += 2) l += far([r.p[i - 2], r.p[i - 1]], [r.p[i], r.p[i + 1]]); return l; };
const runways = all.filter(r => r.k === 'runway').map(r => ({ r, len: run(r) })).filter(q => q.len > 250), groups = [];
for (const q of runways) { const near = groups.filter(g => g.some(o => far(o.r.a, q.r.a) < 900 + (o.len + q.len) * .3)); const g = [q, ...near.flat()]; for (const n of near) groups.splice(groups.indexOf(n), 1); groups.push(g); }
const out = []; let worst = 0, was = 0;
for (const g of groups) {
  const a = [g.reduce((s, q) => s + q.r.a[0], 0) / g.length, g.reduce((s, q) => s + q.r.a[1], 0) / g.length], k = 111320 * Math.cos(a[0] * Math.PI / 180), long = Math.max(...g.map(q => q.len)), uv = (lat, lon) => [(lon - a[1]) * k, -(lat - a[0]) * M], pts = [];
  const add = (r, w) => { for (let i = 0; i < r.p.length; i += 2) { const [u, v] = uv(r.p[i], r.p[i + 1]); for (const [x, y] of [[w, w], [-w, w], [w, -w], [-w, -w]]) pts.push([u + x, v + y]); } };
  for (const q of g) add(q.r, long > 1200 ? 70 : 26); if (long > 1200) for (const r of all) if (r.k !== 'runway' && g.some(q => far(q.r.a, r.a) < q.len * .5 + 500)) add(r, 24);
  const p = hull(pts), P = p.flat(), r = Math.max(...p.map(q => Math.hypot(...q))), S = []; const st = Math.max(22, r / 26); for (let u = -r; u <= r; u += st) for (let v = -r; v <= r; v += st) if (!outside(P, u, v)) { const h = ground(a[0] - v / M, a[1] + u / k); if (Number.isFinite(h)) S.push([u / r, v / r, h]); }
  if (S.length < 6) continue; let c = null, use = S; for (let pass = 0; pass < 4; pass++) { const A = [...Array(6)].map((_, i) => [...Array(6)].map((_, j) => i === j ? [1e-6, .02, .02, .25, .25, .25][i] * use.length : 0)), b = Array(6).fill(0); for (const [u, v, h] of use) { const f = [1, u, v, u * u, u * v, v * v]; for (let i = 0; i < 6; i++) { b[i] += f[i] * (h - S[0][2]); for (let j = 0; j < 6; j++) A[i][j] += f[i] * f[j]; } } c = solve(A, b); c[0] += S[0][2]; const e = S.map(q => q[2] - level({ c, r: 1 }, q[0], q[1])), sd = Math.sqrt(e.reduce((s, x) => s + x * x, 0) / e.length) || 1; const keep = S.filter((_, i) => e[i] < sd * 1.1 && e[i] > -sd * 1.8); if (keep.length < 6) break; use = keep; }
  const f = { a: a.map(x => +x.toFixed(6)), r: Math.round(r), p: P.map(Math.round), c }; let mx = 0; for (const q of g) for (let i = 2; i < q.r.p.length; i += 2) { const A = uv(q.r.p[i - 2], q.r.p[i - 1]), B = uv(q.r.p[i], q.r.p[i + 1]), L = Math.hypot(A[0] - B[0], A[1] - B[1]); if (L > 40) mx = Math.max(mx, Math.abs(level(f, ...A) - level(f, ...B)) / L); }
  const cap = long > 1200 ? .018 : .035; if (mx > cap) for (let i = 1; i < 6; i++) c[i] *= cap / mx; f.c = c.map(x => +x.toFixed(2)); worst = Math.max(worst, Math.min(mx, cap)); if (mx > cap) was++; out.push(f);
}
out.sort((x, y) => x.a[0] - y.a[0] || x.a[1] - y.a[1]); const text = JSON.stringify({ format: 'n0ise.world.airfields', version: 1, fields: out }), file = new URL('airfields.json', root);
if (check) { const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text; console.log(same ? 'airfields match the ground' : 'airfields are out of date'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, text); console.log(`${out.length} airfields from ${runways.length} runways, ${(text.length / 1024).toFixed(0)} KB, steepest runway ${(worst * 100).toFixed(1)}%, ${was} on slopes that were eased`);
