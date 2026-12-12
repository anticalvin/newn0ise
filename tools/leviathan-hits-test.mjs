// LEVIATHAN: traffic hits people, and the rig palette. Headless, real Sim, no browser.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { RoadGraph } from '../projects/templates/open-world/roads.js';
import { Sim } from '../projects/templates/open-world/sim.js';
import { palette } from '../projects/templates/open-world/rig.js';

const mk = () => { const g = new RoadGraph(); g.addTile('t', { roads: [{ id: 1, c: 'primary', p: [0, 0, 6000, 0] }] }, 0, 0); return { g, sim: new Sim(g) }; };
const car = (sim, x, z, yaw, v) => { const a = { id: 'c', kind: 'car', tier: 'near', x, z, yaw, v, ak: 'a', bk: 'b', t: 0, dir: 1, speed: 1 }; sim.actors.set('c', a); return a; };
const ped = (sim, id, x, z) => { const a = { id, kind: 'ped', tier: 'near', x, z, yaw: 0 }; sim.actors.set(id, a); return a; };
const spy = () => { const calls = { fall: [], rig: [] }; return { calls, fall: (a, y, s) => calls.fall.push([a.id, +y.toFixed(2), +s.toFixed(1)]), rigHit: (a, o) => calls.rig.push([a.id, +o.dmg.toFixed(1), o.kind]) }; };

test('a moving car knocks down a pedestrian in front of it, once, and stops for a moment', () => {
  const { sim } = mk(), c = car(sim, 0, 0, Math.PI / 2, 10), p = ped(sim, 'p', 2, 0), br = spy();
  assert.equal(sim.trafficHits(null, br), null); assert.deepEqual(br.calls.fall.map(f => f[0]), ['p']); assert.ok(c.stopT > sim.time && c.v === 0, 'the car stops');
  assert.ok(p.vx > 0, 'knocked the way the car was going'); assert.ok(sim.events.list.some(e => e.kind === 'crash'), 'a crash event is raised');
  c.v = 10; c.stopT = 0; sim.trafficHits(null, br); assert.equal(br.calls.fall.length, 1, 'the cooldown stops a second hit on the same person');
});
test('a rigged pedestrian is hit through the rig, with a damage that grows with speed', () => {
  const { sim } = mk(), c = car(sim, 0, 0, Math.PI / 2, 14), p = ped(sim, 'q', 2, 0.4); p.rig = {}; const br = spy(); sim.trafficHits(null, br);
  assert.equal(br.calls.fall.length, 0); assert.equal(br.calls.rig.length, 1); assert.equal(br.calls.rig[0][2], 'prop'); assert.ok(br.calls.rig[0][1] > 30);
});
test('people beside, behind or far from the car, and a slow or stopped car, hit nobody', () => {
  const { sim } = mk(), c = car(sim, 0, 0, Math.PI / 2, 10), br = spy(); ped(sim, 'side', 1, 3.2); ped(sim, 'behind', -4, 0); ped(sim, 'far', 12, 0);
  sim.trafficHits(null, br); assert.equal(br.calls.fall.length, 0); c.v = 1.5; ped(sim, 'front', 2, 0); sim.trafficHits(null, br); assert.equal(br.calls.fall.length, 0);
  c.v = 10; c.wreck = sim.time + 5; sim.trafficHits(null, br); assert.equal(br.calls.fall.length, 0, 'a wreck does not drive');
});
test('the on-foot player is struck by a car coming at them and nobody else is reported', () => {
  const { sim } = mk(), c = car(sim, 0, 0, Math.PI / 2, 9), br = spy(); const hit = sim.trafficHits({ x: 2.5, z: 0.5 }, br);
  assert.ok(hit && hit.car === c && hit.sp === 9); assert.ok(c.stopT > sim.time);
  const far = mk(); car(far.sim, 0, 0, Math.PI / 2, 9); assert.equal(far.sim.trafficHits({ x: 2.5, z: 6 }, br), null, 'standing on the pavement is safe');
});
test('rig palettes are deterministic per person and varied across people', () => {
  assert.deepEqual(palette('x#p1'), palette('x#p1')); const set = new Set(Array.from({ length: 40 }, (_, i) => palette('t#p' + i).jacket)); assert.ok(set.size >= 5);
});
