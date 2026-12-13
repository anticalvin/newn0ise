// Interior clearance (pure): across every enterable building kind, many sizes, heights and seeds, no furniture collider touches a door / doorway / stair-landing clearance zone and a
// walkable path (flood fill on the collision grid, capsule radius included) leads from the street door through every storey to every doorway and stair foot.
import test from 'node:test'; import assert from 'node:assert/strict';
import { genEnterable } from '../src/core/districtgen.js'; import { KINDS } from '../src/core/buildingkinds.js';
import { checkBuilding, clearanceZones } from '../src/core/city/clearance.js';
const KINDS_E = Object.keys(KINDS).filter(k => KINDS[k].enterable), SIZES = [[8.5, 11.5], [9.5, 12], [10.6, 11], [12, 13], [14, 13.4], [17, 14], [10, 10.5]];
const run = (seeds, front = 1) => { const fails = []; let n = 0;
  for (const kind of KINDS_E) for (const [w, d] of SIZES) for (const h of [6.6, 9.9, 13.2]) for (let seed = 1; seed <= seeds; seed++) { const g = genEnterable({ w, d, h, front, wall: 'stucco1', seed: seed * 97 + w * 3 | 0, kind }); n++; const p = checkBuilding(g, w, d); if (p.length) fails.push(`${kind} ${w}x${d}x${h} seed ${seed}: ${p[0]}`); }
  return { fails, n }; };
test('every kind has doors to keep clear (the test is not vacuous)', () => {
  assert.deepEqual(KINDS_E.sort(), ['cafe', 'home', 'restaurant', 'salon', 'shop']);
  const g = genEnterable({ w: 12, d: 13, h: 9.9, kind: 'home', seed: 3 }); assert.ok(g.doorways.length >= 2 && clearanceZones(g, 12, 13).length >= 6 && g.furniture[1] > g.furniture[0]);
});
test('no furniture in any door, doorway or stair-landing zone, and every door and stair is reachable, for all kinds, sizes and 12 seeds', () => {
  const { fails, n } = run(12); assert.ok(n > 1000, 'cases ' + n); assert.equal(fails.length, 0, fails.length + ' of ' + n + ' buildings fail; first: ' + fails.slice(0, 6).join(' || '));
});
test('the same holds for buildings facing -z', () => { const { fails } = run(3, -1); assert.equal(fails.length, 0, fails.slice(0, 4).join(' || ')); });
test('control: furniture dropped into a door zone or across the way is caught', () => {
  const w = 12, d = 13, g = genEnterable({ w, d, h: 6.6, kind: 'shop', seed: 5 }); assert.deepEqual(checkBuilding(g, w, d), []);
  const z1 = d / 2 - 0.3, bad = { ...g, S: { list: [...g.S.list.slice(0, g.furniture[1]), { x: 0, y: 0, z: z1 - 0.8, w: 1.2, h: 0.9, d: 0.6, mat: 'wood', solid: true }, ...g.S.list.slice(g.furniture[1])] }, furniture: [g.furniture[0], g.furniture[1] + 1] };
  assert.ok(checkBuilding(bad, w, d).some(p => /front door/.test(p)), 'a counter in front of the street door is reported');
  const wall = { ...g, S: { list: [...g.S.list.slice(0, g.furniture[1]), { x: 0, y: 0, z: 3.2, w: 12, h: 1.2, d: 0.5, mat: 'wood', solid: true }, ...g.S.list.slice(g.furniture[1])] }, furniture: [g.furniture[0], g.furniture[1] + 1] };
  assert.ok(checkBuilding(wall, w, d).length > 0, 'a shelf run that seals the room off is reported');
});
