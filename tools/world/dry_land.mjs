// Built land never sits at wave height. Any ground sample beside a road, pavement or building that is not sea (or next to it) and lies under 1.5 m is lifted to 1.5 m,
// through the road-bake offsets (`hc`), so the raw DEM stays untouched. Harbour basins and beaches keep their shape. Run after cape-shore.mjs and before bake_decks.mjs.
// Usage: node tools/world/dry_land.mjs [--region capetown,durban]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadRegion } from './road_audit.mjs';
import { decodeHM } from '../../projects/templates/open-world/terrain.js';
import { rasterizeTile, CELL, SURF } from '../../projects/templates/open-world/surface.js';
const DRY = 1.5, i0 = process.argv.indexOf('--region'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), mp = path.join(root, 'data/world/za/manifest.json');
for (const region of (i0 < 0 ? 'capetown,durban' : process.argv[i0 + 1]).split(',')) {
  const tiles = loadRegion(root, region), man = JSON.parse(fs.readFileSync(mp, 'utf8')), lift = new Map(), sea = new Set(), key = (x, z) => x * 100003 + z; let n = 0, wrote = 0;
  for (const t of tiles.values()) if (t.data.seaDepth) { const G = t.data.grid, d = Buffer.from(t.data.seaDepth, 'base64'); for (let k = 0; k < d.length; k++) if (d[k]) sea.add(key(t.tx * G + k % (G + 1), t.tz * G + Math.floor(k / (G + 1)))); }
  for (const t of tiles.values()) { if (Math.min(...t.hf.h) > DRY || !t.data.hc) continue; const G = t.data.grid, m = G + 1, { g, n: gn } = rasterizeTile(t.data, t.data.size);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const h = t.hf.h[j * m + i]; if (h >= DRY) continue; const X = t.tx * G + i, Z = t.tz * G + j; let wet = false; for (let a = -1; a <= 1 && !wet; a++) for (let b = -1; b <= 1; b++) if (sea.has(key(X + a, Z + b))) { wet = true; break; } if (wet) continue;
      const cx = Math.floor(i * t.hf.step / CELL), cz = Math.floor(j * t.hf.step / CELL); let built = false; for (let a = Math.max(0, cz - 10); a < Math.min(gn, cz + 11) && !built; a++) for (let b = Math.max(0, cx - 10); b < Math.min(gn, cx + 11); b++) if (g[a * gn + b] >= SURF.PAVEMENT) { built = true; break; } if (built) lift.set(key(X, Z), DRY); } }
  for (const t of tiles.values()) { if (!t.data.hc) continue; const G = t.data.grid, m = G + 1, hc = decodeHM(t.data.hc); let hit = false; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) if (lift.has(key(t.tx * G + i, t.tz * G + j))) { const k = j * m + i, d = DRY - t.hf.h[k]; if (d > 0.005) { hc[k] = Math.round(hc[k] + d * 100); hit = true; n++; } }
    if (!hit) continue; t.data.hc = Buffer.from(hc.buffer, hc.byteOffset, hc.byteLength).toString('base64'); const b = Buffer.from(JSON.stringify(t.data)); fs.writeFileSync(t.file, b); wrote++; const e = man.regions[region].tiles[t.tx + '_' + t.tz]; if (e) { e.bytes = b.length; e.sha256 = crypto.createHash('sha256').update(b).digest('hex'); } }
  fs.writeFileSync(mp, JSON.stringify(man, null, 1)); console.log(`${region}: ${n} samples lifted in ${wrote} tiles`);
}
