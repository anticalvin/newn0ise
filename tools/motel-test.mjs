// Motel rooms you can go into, and a car body that leans: node tools/motel-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener ||= () => {};
const R = '../projects/templates/open-world/', { rooms, WALLS, floorOf } = await import(R + 'motels.js'), { floorPlan } = await import(R + 'insides.js');
test('seven rooms, each inside the motel, each with its door on the walkway and a bed', () => {
  for (const yaw of [0, .8, -2.4]) { const L = rooms([500, 20, 700, yaw]); assert.equal(L.length, 7); assert.equal(new Set(L.map(r => r.id)).size, 7); let safes = 0;
    for (const r of L) { const loc = p => { const x = p.x - 500, z = p.z - 700; return [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)]; }, [u, v] = loc(r.F), [du, dv] = loc(r.f); assert.ok(Math.abs(u - WALLS[0][0]) + 1.7 <= WALLS[0][2] + .01); assert.ok(Math.abs(v - WALLS[0][1]) + 2.8 <= WALLS[0][4] + .01); assert.ok(Math.abs(du - (u + r.F.door)) < 1e-6 && Math.abs(dv - (WALLS[0][1] + WALLS[0][4])) < 1e-6);
      const P = floorPlan('house', r.F, r.seed, 0, r.h); assert.equal(P.rooms[0].t, 'motel'); assert.ok(P.things.some(t => /bed|single/.test(t.k)), 'bed in ' + r.room); assert.ok(P.spots.length > 0); assert.ok(!P.walls.some(w => w.holes.some(h => h.k === 'window'))); if (P.has) safes++; } assert.ok(safes < 7); }
});
test('the paving: a step up at the walkway, level tar, sloping off at the edge, nothing beyond', () => { const m = [0, 10, 0, 0]; assert.equal(floorOf(m, 0, -2.2), 10.2); assert.equal(floorOf(m, 0, 5), 10.03); assert.ok(floorOf(m, 0, 11.6) < 9.5 + .1); assert.equal(floorOf(m, 0, 13), null); });
