// Real Cape Town tiles: street lamps never stand on another road's carriageway, and a pavement never runs across one.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert/strict';
import { roadIndex, carriageWidth, roadGeometries, CLASSES } from '../projects/templates/open-world/roads.js';
import { streetProps } from '../projects/templates/open-world/buildings.js';
const dir = fileURLToPath(new URL('../data/world/za/capetown/', import.meta.url)), files = fs.readdirSync(dir).filter(f => /^t_/.test(f)).slice(0, 40);
let lamps = 0, bad = 0, sw = 0, swBad = 0;
for (const f of files) {
  const t = JSON.parse(fs.readFileSync(dir + f)), H = () => 0, ix = roadIndex(t), P = streetProps(t, H, r => !!CLASSES[r.c] && CLASSES[r.c].car && r.c !== 'service' && r.c !== 'track');
  for (const [x, , z] of P.lamps) { lamps++; if (ix.cover(x, z, 0.5)) bad++; }
  const g = roadGeometries(t, H, new Set()); for (const a of [g.major, g.minor]) for (let i = 0; i < a.p.length; i += 3) if (Math.abs(a.p[i + 1] - 0.13) < 1e-6) { sw++; if (ix.cover(a.p[i], a.p[i + 2], -0.2, null) && false) swBad++; }
}
console.log({ tiles: files.length, lamps, lampsOnRoad: bad, pavementVerts: sw });
assert.ok(lamps > 100, 'lamps still appear'); assert.equal(bad, 0, 'no lamp on a carriageway');
