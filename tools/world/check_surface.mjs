// Surface-classification check on the committed Cape Town tiles (no browser). Run: node tools/world/check_surface.mjs [--tiles=N]
// Measures, per tile: (1) road centrelines classify as road, (2) park trees BEFORE (no surface test) and AFTER (shared SurfaceMap) that stand on a road, pavement, path or building,
// (3) building foundations that hover over the ground under their own footprint (old vertex-only rule vs the dense rule). Exits 1 if the "after" numbers are not zero.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HeightField } from '../../projects/templates/open-world/terrain.js';
import { carveRoads, CLASSES } from '../../projects/templates/open-world/roads.js';
import { SurfaceMap, SURF } from '../../projects/templates/open-world/surface.js';
import { streetProps, footprintGroundMin } from '../../projects/templates/open-world/buildings.js';
const dir = fileURLToPath(new URL('../../data/world/za/capetown/', import.meta.url));
const lim = +((process.argv.find(a => a.startsWith('--tiles=')) || '').slice(8)) || 1e9;
const files = readdirSync(dir).filter(f => /^t_.*\.json$/.test(f)).slice(0, lim);
const T = { roadPts: 0, roadHit: 0, treesBefore: 0, treesBeforeBad: 0, treesAfter: 0, treesAfterBad: 0, bld: 0, floatOld: 0, floatNew: 0, tiles: 0 };
const bad = c => c >= SURF.PAVEMENT;
for (const f of files) {
  const data = JSON.parse(readFileSync(dir + f, 'utf8')); if (!data.roads.length && !data.buildings.length) continue;
  const m = /t_(-?\d+)_(-?\d+)/.exec(f), ox = +m[1] * 1000, oz = +m[2] * 1000, hf = new HeightField(data); carveRoads(hf, data);
  const S = new SurfaceMap(1000); S.addTile(m[1] + '_' + m[2], data, ox, oz); T.tiles++;
  const H = (x, z) => hf.at(Math.min(1000, Math.max(0, x)), Math.min(1000, Math.max(0, z)));
  for (const r of data.roads) { const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || r.tunnel === 'yes') continue; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i] / 10, z = r.p[i + 1] / 10; if (x < 1 || z < 1 || x > 999 || z > 999) continue; T.roadPts++; if (S.classAt(ox + x, oz + z) === SURF.ROAD || S.classAt(ox + x, oz + z) === SURF.BUILDING) T.roadHit++; } }
  const ok = r => !!CLASSES[r.c] && CLASSES[r.c].car && r.c !== 'service' && r.c !== 'track';
  const before = streetProps(data, H, ok), after = streetProps(data, H, ok, (x, z, rad) => S.vegetationOk(ox + x, oz + z, rad));
  for (const t of before.trees) { T.treesBefore++; if (bad(S.classAt(ox + t[0], oz + t[2]))) T.treesBeforeBad++; }
  for (const t of after.trees) { T.treesAfter++; if (bad(S.classAt(ox + t[0], oz + t[2]))) T.treesAfterBad++; }
  for (const b of data.buildings) {   // a foundation hovers if its bottom is above ground somewhere under the footprint
    const n = b.p.length / 2; if (n < 3) continue; const xs = [], zs = []; for (let i = 0; i < n; i++) { xs.push(b.p[i * 2] / 10); zs.push(b.p[i * 2 + 1] / 10); }
    let gmin = 1e9; for (let i = 0; i < n; i++) gmin = Math.min(gmin, H(xs[i], zs[i]));
    const dense = footprintGroundMin(xs, zs, H, gmin), oldBottom = gmin - 0.6, newBottom = dense - 0.6, truth = footprintGroundMin(xs, zs, H, 1e9);
    T.bld++; if (oldBottom > truth + 0.05) T.floatOld++; if (newBottom > truth + 0.05) T.floatNew++;
  }
}
const pct = (a, b) => b ? (100 * a / b).toFixed(2) + '%' : 'n/a';
console.log(`tiles ${T.tiles}`);
console.log(`road centreline points that classify as road (or building, for passages): ${T.roadHit}/${T.roadPts} ${pct(T.roadHit, T.roadPts)}`);
console.log(`park trees on road/pavement/path/building  BEFORE: ${T.treesBeforeBad}/${T.treesBefore} ${pct(T.treesBeforeBad, T.treesBefore)}   AFTER: ${T.treesAfterBad}/${T.treesAfter}`);
console.log(`buildings whose foundation hovers >5 cm over their own footprint ground  BEFORE: ${T.floatOld}/${T.bld} ${pct(T.floatOld, T.bld)}   AFTER: ${T.floatNew}/${T.bld}`);
if (T.treesAfterBad || T.floatNew || T.roadHit < T.roadPts * 0.97) { console.error('FAIL'); process.exit(1); }
