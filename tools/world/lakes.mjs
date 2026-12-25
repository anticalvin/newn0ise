// Dams, vleis and ponds in the cities get a bed. The radar survey records a lake's surface as ground, so every inland water in a city tile was a painted patch you could walk over.
// Each mapped water area gets one level (the low third of its own shoreline) and the ground inside falls away from the shore, down to 6 m in the middle of a big one. Ground under roads and buildings is left alone.
// node tools/world/lakes.mjs [--region capetown] [--dry]. Run last of the ground tools. Areas that already carry a level (y) are skipped, so it can be run again. Writes data/world/za/lakes.json for the runtime.
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { fork } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { HeightField } from '../../projects/templates/open-world/terrain.js';
import { resample, carriageWidth, CLASSES } from '../../projects/templates/open-world/roads.js';
import { bedAt } from '../../projects/templates/open-world/lakes.js';
const root = new URL('../../data/world/za/', import.meta.url), arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1]; }, dry = process.argv.includes('--dry'), S = 1000;
export function shore(p, x, z) { let ins = false, d = 1e9; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const [ax, az] = p[a], [bx, bz] = p[b]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) ins = !ins; const ex = ax - bx, ez = az - bz, t = Math.max(0, Math.min(1, ((x - bx) * ex + (z - bz) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x - bx - ex * t, z - bz - ez * t)); } return { ins, d }; }
function bake(region, out) {
  const mp = new URL('manifest.json', root), man = JSON.parse(fs.readFileSync(mp)), R = man.regions[region], T = Object.values(R.tiles).map(e => { const file = new URL(e.file, root); return { e, file, d: JSON.parse(fs.readFileSync(file)) }; }), G = T[0].d.grid, step = S / G, key = (a, b) => a + ',' + b, H = new Map();
  for (const t of T) { t.hf = new HeightField(t.d); for (let k = 0; k < t.hf.h.length; k++) H.set(key(t.d.tx * G + k % (G + 1), t.d.tz * G + Math.floor(k / (G + 1))), t.hf.h[k]); }
  const hAt = (x, z) => { const fx = x / step, fz = z / step, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => H.get(key(a, b)) ?? NaN; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const built = new Set(), roads = new Map();
  for (const t of T) { const ox = t.d.tx * S, oz = t.d.tz * S;
    for (const b of t.d.buildings || []) { for (let i = 0; i < b.p.length; i += 2) { const gx = Math.floor((ox + b.p[i] / 10) / step), gz = Math.floor((oz + b.p[i + 1] / 10) / step); for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) built.add(key(gx + a, gz + c)); } }
    for (const r of t.d.roads) { if (r.deck || (r.bridge && r.bridge !== 'no') || (r.tunnel && r.tunnel !== 'no') || !CLASSES[r.c]) continue; const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([ox + r.p[i] / 10, oz + r.p[i + 1] / 10]); if (p.length < 2) continue; const w = CLASSES[r.c].car ? carriageWidth(r) / 2 + 2 : 1.5; for (const [x, z] of resample(p, 5)) { const n = Math.ceil((w + step) / step), gx = Math.round(x / step), gz = Math.round(z / step); for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) if (Math.hypot((gx + a) * step - x, (gz + c) * step - z) < w + step) built.add(key(gx + a, gz + c)); const k = key(Math.floor(x / 50), Math.floor(z / 50)); if (CLASSES[r.c].car) (roads.get(k) || roads.set(k, []).get(k)).push([x, z]); } } }
  let lakes = 0, points = 0, small = 0, deepest = 0; const set = new Map(), list = [];
  for (const t of T) for (const a of t.d.areas || []) {
    if (a.k !== 'water') continue; const p = []; for (let i = 0; i < a.p.length; i += 2) p.push([t.d.tx * S + a.p[i] / 10, t.d.tz * S + a.p[i + 1] / 10]); if (a.y !== undefined) { list.push([a.y, p]); continue; }
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), ring = resample([...p, p[0]], 10).map(q => hAt(...q)).filter(Number.isFinite).sort((m, n) => m - n); if (ring.length < 6) { small++; continue; }
    let y = ring[Math.floor(ring.length * .3)] - .3; if (ring[Math.floor(ring.length * .5)] < .4) continue;   // tidal: the sea already fills it
    const cells = []; for (let i = Math.floor(x0 / step) - 1; i <= Math.ceil(x1 / step) + 1; i++) for (let j = Math.floor(z0 / step) - 1; j <= Math.ceil(z1 / step) + 1; j++) { const k = key(i, j); if (!H.has(k)) continue; const s = shore(p, i * step, j * step); if (s.ins || s.d < step * 1.5) cells.push([k, s]); }
    const wet = cells.filter(([k, s]) => s.ins && s.d > 1.5 && !built.has(k)); if (wet.length < 3) { small++; continue; }
    for (let i = Math.floor(x0 / 50); i <= Math.floor(x1 / 50); i++) for (let j = Math.floor(z0 / 50); j <= Math.floor(z1 / 50); j++) for (const [x, z] of roads.get(key(i, j)) || []) if (shore(p, x, z).ins) y = Math.min(y, hAt(x, z) - .35);   // a causeway stays dry
    if (Number.isNaN(y)) continue; y = Math.max(.9, Math.round(y * 100) / 100); a.y = y; t.touched = true; lakes++; list.push([y, p]);
    for (const [k, s] of cells) { if (s.ins && s.d > 1.5 && !built.has(k)) { const b = bedAt(y, s.d); set.set(k, Math.min(set.get(k) ?? 1e9, b)); points++; deepest = Math.max(deepest, y - b); } else if (!built.has(k) && !set.has(k) && H.get(k) < y + .25) set.set(k, y + .25); }
  }
  for (const [k, v] of set) H.set(k, v);
  let wrote = 0; for (const t of T) { const n = G + 1, raw = Buffer.from(t.d.hm, 'base64'), hc = t.d.hc ? Buffer.from(t.d.hc, 'base64') : null, sea = t.d.seaDepth ? Buffer.from(t.d.seaDepth, 'base64') : Buffer.alloc(n * n); let ch = !!t.touched; if (!hc) throw new Error('no road heights in ' + t.e.file);
    for (let k = 0; k < n * n; k++) { const q = key(t.d.tx * G + k % n, t.d.tz * G + Math.floor(k / n)); if (!set.has(q)) continue; const v = set.get(q); if (Math.abs(v - t.hf.h[k]) < .02) continue; ch = true; if (v < 0) sea[k] = Math.min(255, Math.max(1, Math.round(-v * 10))); else { sea[k] = 0; hc.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 100 - raw.readInt16LE(k * 2) * 10))), k * 2); } }
    if (!ch) continue; wrote++; t.wrote = true; if (dry) continue; t.d.hc = hc.toString('base64'); if (sea.some(Boolean)) t.d.seaDepth = sea.toString('base64'); const b = Buffer.from(JSON.stringify(t.d)); fs.writeFileSync(t.file, b); t.e.bytes = b.length; t.e.sha256 = createHash('sha256').update(b).digest('hex'); }
  out.tiles = T.filter(t => t.touched || t.wrote).map(t => t.e); out[region] = list.map(([y, p]) => [y, ...p.flatMap(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10])]);
  console.log(`${region}: ${lakes} lakes and ponds dug, ${points} ground points, deepest ${deepest.toFixed(1)} m, ${small} too small for the ground grid, ${wrote} tiles`);
}
/* the cities do not touch each other: one process each, and only the parent writes the shared files */
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--child')) { const out = {}; bake(arg('region'), out); process.send(out, () => process.exit(0)); }
  else {
    const f = new URL('lakes.json', root), all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}, mp = new URL('manifest.json', root), man = JSON.parse(fs.readFileSync(mp)), list = arg('region') ? [arg('region')] : ['capetown', 'johannesburg', 'durban'];
    await Promise.all(list.map(r => new Promise((ok, no) => { const c = fork(fileURLToPath(import.meta.url), ['--child', '--region', r, ...(dry ? ['--dry'] : [])]); c.on('message', o => { all[r] = o[r]; const by = new Map(Object.values(man.regions[r].tiles).map(e => [e.file, e])); for (const e of o.tiles) Object.assign(by.get(e.file), e); }); c.on('exit', n => n ? no(new Error(r + ' failed')) : ok()); })));
    if (!dry) { fs.writeFileSync(mp, JSON.stringify(man, null, 1)); fs.writeFileSync(f, JSON.stringify(all)); }
  }
}
