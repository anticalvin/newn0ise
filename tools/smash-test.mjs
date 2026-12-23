import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import { BREAKS, STANDS, struck } from '../projects/templates/open-world/smash.js';
import { alleys } from '../projects/templates/open-world/clutter.js';
import { BuildingIndex } from '../projects/templates/open-world/buildings.js';
test('a moving car reaches what is ahead of it and nothing beside or behind', () => {
  const at = (x, z, k = 'bin') => [x, 0, z, 0, k]; const l = [at(0, 2), at(3, 2), at(0, -5), at(0, 9), at(.5, 1, 'bollards')]; assert.deepEqual(struck(l, 0, 0, 0, 1.35, 3), [l[0]]); l[0].gone = true; assert.equal(struck(l, 0, 0, 0, 1.35, 3).length, 0); assert.ok(STANDS.has('bollards') && !BREAKS.bollards);
});
test('alleys fill with bins and boxes that stand clear of every wall', () => {
  const t = JSON.parse(fs.readFileSync(new URL('../data/world/za/capetown/t_-2_4.json', import.meta.url))), bi = new BuildingIndex(); bi.addTile('a', t, 0, 0); const l = alleys(t, () => 3, (x, z) => !bi.inside(x, z), (x, z) => !bi.resolve(x, z, .35).moved); assert.ok(l.length > 20 && l.length <= 130, l.length); for (const q of l) { assert.ok(BREAKS[q[4]], q[4]); assert.equal(bi.inside(q[0], q[2]), null); }
});
