// Every tile is laid on its own, so a pavement or a cycle path at its edge used to run on across a street that lies in the tile next door. This writes, for each city, the pieces of
// street within REACH metres outside every tile: data/world/za/<city>/edges.json, { "x_z": [road, ...] } with p in tenths of a metre from that tile's corner, as in the tiles themselves.
// Run after bake_roads.mjs, bake_decks.mjs or stand_buildings.mjs changed a road. Usage: node tools/world/bake_edges.mjs [--check]
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { CLASSES, markTight } from '../../projects/templates/open-world/roads.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), dir = path.join(root, 'data/world/za'), REACH = 14, KEEP = ['id', 'c', 'lanes', 'oneway', 'sidewalk', 'layer', 'tight'];
/* the pieces of one road that come within reach of a tile's square: runs of points, in that tile's own tenths */
export function pieces(p, dx, dz, size, reach = REACH) {
  const out = []; let run = null; for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i] + dx, az = p[i + 1] + dz, bx = p[i + 2] + dx, bz = p[i + 3] + dz, r = reach * 10, s = size * 10; if (Math.max(ax, bx) < -r || Math.min(ax, bx) > s + r || Math.max(az, bz) < -r || Math.min(az, bz) > s + r) { run = null; continue; }
    if (!run) out.push(run = [ax, az]); run.push(bx, bz);
  } return out;
}
const flat = r => { const c = CLASSES[r.c]; return c?.car && c.w >= 4 && !r.tunnel && !r.deck && !(r.bridge && r.bridge !== 'no'); };
export function edges(tiles) {
  const out = {}; for (const [k, t] of tiles) { const [x, z] = k.split('_').map(Number); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j) continue; const key = (x + i) + '_' + (z + j); if (!tiles.has(key)) continue;
    for (const r of t.roads) { if (!flat(r)) continue; for (const p of pieces(r.p, -i * t.size * 10, -j * t.size * 10, t.size)) { const q = {}; for (const f of KEEP) if (r[f] !== undefined) q[f] = r[f] === true ? 1 : r[f]; q.p = p; (out[key] ||= []).push(q); } } } }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'))), check = process.argv.includes('--check'); let bad = 0;
  for (const region of ['capetown', 'johannesburg', 'durban']) {
    const tiles = new Map(); for (const [k, e] of Object.entries(man.regions[region].tiles)) { const { roads, buildings, size } = JSON.parse(fs.readFileSync(path.join(dir, e.file))), t = { roads, buildings, size: size || 1000 }; markTight(t); delete t.buildings; tiles.set(k, t); }
    const E = edges(tiles), txt = JSON.stringify(E), sha256 = crypto.createHash('sha256').update(txt).digest('hex'), f = path.join(dir, region, 'edges.json'); if (check) { if (man.regions[region].edges?.sha256 !== sha256 || !fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== txt) { bad++; console.log(region + ': out of date'); } } else { fs.writeFileSync(f, txt); man.regions[region].edges = { file: region + '/edges.json', bytes: txt.length, sha256 }; console.log(region, Object.keys(E).length + ' tiles,', Object.values(E).flat().length + ' pieces,', (txt.length / 1024 | 0) + ' KB'); }
  }
  if (!check) fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(man, null, 1)); process.exit(bad ? 1 : 0);
}
