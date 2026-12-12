import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { starsOf, unitsFor, nearestStation, cool, follow, STARS } from '../projects/templates/open-world/police.js';
test('stars rise with heat and units follow stars', () => { assert.equal(starsOf(0), 0); assert.equal(starsOf(STARS[0]), 1); assert.equal(starsOf(2), 2); assert.equal(starsOf(99), 4); assert.equal(unitsFor(3), 3); });
test('the nearest station is chosen, and none is chosen beyond the range', () => {
  const l = [{ name: 'a', x: 0, z: 0 }, { name: 'b', x: 500, z: 0 }]; assert.equal(nearestStation(l, 400, 0).station.name, 'b'); assert.equal(nearestStation(l, 9000, 0), null);
});
test('heat cools slowly while police are coming and fast once you got away', () => { assert.ok(cool(2, 10, false) > 1.8); assert.ok(cool(2, 10, true) < 1.2); assert.equal(cool(0.01, 10, true), 0); });
test('a unit follows its waypoints, reaches them and slows for turns', () => {
  const u = { x: 0, z: 0, yaw: 0, v: 0 }, path = [{ x: 0, z: 60 }, { x: 60, z: 60 }, { x: 60, z: 0 }]; let vmax = 0, steps = 0;
  while (path.length && steps++ < 4000) { follow(u, path, 0.05); vmax = Math.max(vmax, u.v); if (path.length === 1 && Math.hypot(path[0].x - u.x, path[0].z - u.z) < 7) break; }
  assert.ok(Math.hypot(u.x - 60, u.z) < 9, 'ended near the last waypoint'); assert.ok(vmax > 8 && vmax <= 19.01);
});
test('real SAPS stations ship in the data, including Woodstock near the spawn', () => {
  const j = JSON.parse(readFileSync(new URL('../data/world/za/police.json', import.meta.url))); assert.ok(j.stations.length >= 6); const w = j.stations.find(s => /Woodstock/.test(s.name)); assert.ok(w);
  assert.ok(j.stations.every(s => !/port of entry|MPECC/i.test(s.name)));
});
