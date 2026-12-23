// Cut harbour basins to their mapped shape. Radar elevation blurs docks, marinas and canals into dry land; OpenStreetMap's coastline follows the quays, with land on its left and water on its right.
// Every ground sample on the water side becomes sea (seaDepth), unless a road, pavement or building stands there. Reads data/world/za/coast.json (written by venues.py). Run after cape-shore.mjs and dry_land.mjs.
// Usage: node tools/world/harbours.mjs [--region capetown,durban]
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { RegionFrame } from '../../projects/templates/open-world/georef.js';
import { HeightField } from '../../projects/templates/open-world/terrain.js';
import { rasterizeTile, CELL, SURF } from '../../projects/templates/open-world/surface.js';
const root = new URL('../../data/world/za/', import.meta.url), mp = new URL('manifest.json', root), man = JSON.parse(fs.readFileSync(mp)), coast = JSON.parse(fs.readFileSync(new URL('coast.json', root))), i0 = process.argv.indexOf('--region'), C = 200, REACH = 700;
for (const name of (i0 < 0 ? 'capetown,durban' : process.argv[i0 + 1]).split(',')) {
  const R = man.regions[name], F = new RegionFrame(R.zone, R.e0, R.n0), cells = new Map(), segs = [];
  for (const l of coast[name]) { const p = []; for (let i = 0; i < l.length; i += 2) { const q = F.toLocal(l[i], l[i + 1]); p.push([q.x, q.z]); } for (let i = 0; i + 1 < p.length; i++) segs.push([...p[i], ...p[i + 1]]); }
  segs.forEach((s, k) => { for (let i = Math.floor(Math.min(s[0], s[2]) / C); i <= Math.floor(Math.max(s[0], s[2]) / C); i++) for (let j = Math.floor(Math.min(s[1], s[3]) / C); j <= Math.floor(Math.max(s[1], s[3]) / C); j++) { const c = i + ',' + j; (cells.get(c) || cells.set(c, []).get(c)).push(k); } });
  /* signed distance to the coastline: positive on the water side. Where two segments share the nearest corner, the one the point stands more squarely beside decides. */
  const side = (x, z) => { let best = 1e9, sq = 0, sign = 0; const ci = Math.floor(x / C), cj = Math.floor(z / C); for (let r = 0; r <= Math.ceil(REACH / C); r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; for (const k of cells.get((ci + i) + ',' + (cj + j)) || []) { const [ax, az, bx, bz] = segs[k], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), d = Math.hypot(x - ax - dx * t, z - az - dz * t), perp = (dx * (z - az) - dz * (x - ax)) / L; if (d < best - 1e-6 || (d < best + 1e-6 && Math.abs(perp) > sq)) { best = d; sq = Math.abs(perp); sign = Math.sign(perp); } } } if (best < r * C) break; } return best > REACH ? null : best * sign; };
  let n = 0, wrote = 0; for (const e of Object.values(R.tiles)) {
    const file = new URL(e.file, root), t = JSON.parse(fs.readFileSync(file)), G = R.grid + 1, ox = t.tx * R.tile, oz = t.tz * R.tile; if (side(ox + 500, oz + 500) === null && [[0, 0], [1000, 0], [0, 1000], [1000, 1000]].every(([a, b]) => side(ox + a, oz + b) === null)) continue;
    const hf = new HeightField(t), depth = t.seaDepth ? Buffer.from(t.seaDepth, 'base64') : Buffer.alloc(G * G), { g, n: gn } = rasterizeTile(t, t.size); let hit = 0;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = j * G + i; if (depth[k] > 20 || hf.h[k] > 9) continue; const x = i * hf.step, z = j * hf.step, d = side(ox + x, oz + z); if (d === null || d < 1.5) continue;
      const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let built = false; for (let a = Math.max(0, cz - 2); a < Math.min(gn, cz + 3) && !built; a++) for (let b = Math.max(0, cx - 2); b < Math.min(gn, cx + 3); b++) if (g[a * gn + b] >= SURF.PAVEMENT && g[a * gn + b] !== SURF.PLAZA) { built = true; break; } if (built) continue; const v = Math.round(Math.min(90, 38 + d * 1.6)); if (v > depth[k]) { depth[k] = v; hit++; } }
    if (!hit) continue; n += hit; wrote++; t.seaDepth = depth.toString('base64'); const b = Buffer.from(JSON.stringify(t)); fs.writeFileSync(file, b); e.bytes = b.length; e.sha256 = createHash('sha256').update(b).digest('hex');
  }
  // neighbouring tiles share their border samples but each only sees its own roads and walls: where they disagree, the shallower one wins on both sides
  const edge = new Map(), T = []; for (const e of Object.values(R.tiles)) { const file = new URL(e.file, root), t = JSON.parse(fs.readFileSync(file)); T.push([e, file, t, t.seaDepth ? Buffer.from(t.seaDepth, 'base64') : null]); }
  const N = R.grid, rim = (t, d, f) => { for (let k = 0; k <= N; k++) for (const [i, j] of [[k, 0], [k, N], [0, k], [N, k]]) f((t.tx * N + i) + ',' + (t.tz * N + j), j * (N + 1) + i); };
  for (const [, , t, d] of T) rim(t, d, (key, k) => { const v = d ? d[k] : 0; if (!edge.has(key) || edge.get(key) > v) edge.set(key, v); });
  let mended = 0; for (const [e, file, t, d] of T) { if (!d) continue; let ch = 0; rim(t, d, (key, k) => { if (d[k] !== edge.get(key)) { d[k] = edge.get(key); ch++; } }); if (!ch) continue; mended += ch; t.seaDepth = d.toString('base64'); const b = Buffer.from(JSON.stringify(t)); fs.writeFileSync(file, b); e.bytes = b.length; e.sha256 = createHash('sha256').update(b).digest('hex'); }
  console.log(`${name}: ${mended} border samples matched to their neighbours`);
  console.log(`${name}: ${n} samples opened to the sea in ${wrote} tiles`);
}
fs.writeFileSync(mp, JSON.stringify(man, null, 1));
