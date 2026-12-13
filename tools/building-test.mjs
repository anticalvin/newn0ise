import test from 'node:test'; import assert from 'node:assert/strict';
import { planBuilding, wallPieces, checkPlan, layoutRoom, stairRun, PlanError } from '../src/core/buildplan.js';
import { FURNITURE } from '../src/core/furniture.js';
const size = id => { const f = FURNITURE.find(x => x[0] === id); return f ? f[2] : null; };
const two = { width: 8, depth: 6, rooms: [{ id: 'a', type: 'living', x0: 0, z0: 0, x1: 5, z1: 6 }, { id: 'b', type: 'bedroom', x0: 5, z0: 0, x1: 8, z1: 6 }] };
test('two rooms share one wall', () => {
  const w = wallPieces(checkPlan(two).rooms); const shared = w.filter(p => p.axis === 'z' && p.c === 5); assert.equal(shared.length, 1); assert.equal(shared[0].exterior, false); assert.equal(shared[0].b - shared[0].a, 6);
  assert.equal(w.filter(p => p.exterior).length, 6);   // n and s of each room, plus w of a and e of b
});
test('a door splits its wall and sets the opening; windows repeat on every floor', () => {
  const r = planBuilding({ ...two, floors: 2, openings: [{ room: 'a', side: 's', kind: 'door', at: 1.5 }, { room: 'b', side: 'e', kind: 'window' }], stairs: 'a' });
  const doors = r.parts.filter(p => p.parameters.opening === 'door'); assert.equal(doors.length, 1); assert.equal(doors[0].floor, 0);
  assert.equal(r.parts.filter(p => p.parameters.opening === 'window').length, 2);
  assert.equal(r.parts.filter(p => p.prefab === 'build.stairs').length, 1); assert.equal(r.parts.filter(p => p.prefab === 'build.roof').length, 1);
});
test('the stairwell is cut out of the upper slab, not the ground slab', () => {
  const r = planBuilding({ width: 8, depth: 7, floors: 2, stairs: 'main' }); const area = f => r.parts.filter(p => p.prefab === 'build.floor' && p.floor === f).reduce((s, p) => s + p.parameters.width * p.parameters.depth, 0);
  assert.ok(area(1) < area(0) - 3, `upper ${area(1)} should be smaller than ground ${area(0)}`);
});
test('errors say what is wrong', () => {
  assert.throws(() => planBuilding({ width: 4, depth: 4, floors: 2, stairs: 'main' }), e => e instanceof PlanError && e.code === 'building.stairs_fit');
  assert.throws(() => checkPlan({ width: 6, depth: 6, rooms: [{ id: 'a', x0: 0, z0: 0, x1: 4, z1: 4 }, { id: 'b', x0: 3, z0: 3, x1: 6, z1: 6 }] }), e => e.code === 'building.room_overlap');
  assert.throws(() => checkPlan({ width: 6, depth: 6, rooms: [{ id: 'a', x0: 0, z0: 0, x1: 9, z1: 4 }] }), e => e.code === 'building.room_outside');
  assert.throws(() => checkPlan({ openings: [{ room: 'zz', side: 'n' }] }), e => e.code === 'building.invalid');
});
test('furnishing stays inside the room, skips what does not fit and never overlaps', () => {
  const room = { id: 'a', x0: 0, z0: 0, x1: 4, z1: 4 }; const f = layoutRoom(room, 'bedroom', 0.2, size);
  assert.ok(f.items.length >= 3); for (const it of f.items) { assert.ok(it.position[0] > 0.1 && it.position[0] < 3.9 && it.position[2] > 0.1 && it.position[2] < 3.9, it.assetId + ' ' + it.position); }
  const tiny = layoutRoom({ id: 't', x0: 0, z0: 0, x1: 1.5, z1: 1.5 }, 'bedroom', 0.2, size); assert.ok(tiny.skipped.includes('furniture.bed')); assert.equal(stairRun(2.8).steps, 16);
});
