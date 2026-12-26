import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { starsOf, unitsFor, nearestStation, cool, follow, STARS, hunt, LOST, ahead, starsOf as sOf, RANK, afoot, REST, GAP, Police } from '../projects/templates/open-world/police.js';
test('stars rise with heat and units follow stars', () => { assert.equal(starsOf(0), 0); assert.equal(starsOf(STARS[0]), 1); assert.equal(starsOf(2), 2); assert.equal(starsOf(99), 5); assert.equal(unitsFor(3), 2); assert.equal(unitsFor(5), 3); });
test('one more of them for every star, five at the very most, and the last one who fell still counts for a while', () => { assert.deepEqual([1, 2, 3, 4, 5].map(s => RANK[s].men), [1, 2, 3, 4, 5]); for (let s = 1; s < 6; s++) assert.ok(RANK[s].units * 2 >= RANK[s].men && RANK[s].units <= 3); assert.equal(afoot([{ alive: true }, { alive: false, deadT: 3 }, { alive: false, deadT: REST + 1 }]), 2); assert.ok(GAP > 1); });
test('people get out of a car one at a time, never past what the stars allow, and the last seat is the last one', () => {
  const P = Object.create(Police.prototype), out = []; Object.assign(P, { stars: 3, officers: [], units: [], w: { bi: { resolve: () => ({ moved: false }) } }, post(x, z) { out.push(T); P.officers.push({ alive: true, who: { x, z } }); } }); let T = 0; const cars = [0, 30, 60].map(x => ({ x, z: 0, yaw: 0 })); P.units = cars; for (const u of cars) P.spawnOfficers(u);
  for (; T < 20; T += .1) { const n = P.officers.length; for (const u of cars) P.unload(u, .1); assert.ok(P.officers.length <= 3); if (T < .4) assert.equal(n, 0); } assert.equal(P.officers.length, 3); assert.equal(cars.reduce((n, u) => n + u.seats, 0), 3);
  P.officers[0].alive = false; P.officers[0].deadT = 5; for (const u of cars) P.unload(u, 5); assert.equal(P.officers.length, 3, 'nobody takes a place at once'); P.officers[0].deadT = 20; for (const u of cars) P.unload(u, 5); assert.equal(P.officers.length, 4);
});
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
test('while they can see you it never fades, running makes it worse up to a limit, and hiding works after a while', () => {
  assert.equal(hunt(2, 5, { seen: true, unseen: 0, met: true, runs: false }), 2); let h = 2; for (let i = 0; i < 600; i++) h = hunt(h, .1, { seen: true, unseen: 0, met: true, runs: true, cap: 3.4 }); assert.ok(h > 3 && h <= 3.4); assert.equal(sOf(h), 3);
  assert.equal(hunt(6, 1, { seen: true, unseen: 0, met: true, runs: true, cap: 3.4 }), 6, 'the limit never takes stars away');
  assert.ok(hunt(2, 5, { seen: false, unseen: LOST - 1, met: true, runs: true }) > 1.9); assert.ok(hunt(2, 5, { seen: false, unseen: LOST + 1, met: true, runs: true }) < 1.6);
});
test('a new route never sends a patrol car back to the crossing it just left', () => {
  assert.deepEqual(ahead({ x: 2, z: 40 }, [{ x: 0, z: 0 }, { x: 0, z: 100 }, { x: 80, z: 100 }]).map(p => p.z), [100, 100]); assert.equal(ahead({ x: 0, z: -30 }, [{ x: 0, z: 0 }, { x: 0, z: 100 }]).length, 2);
  /* planning again every two and a half seconds still gets there */
  const road = [{ x: 0, z: 0 }, { x: 0, z: 120 }, { x: 90, z: 120 }, { x: 90, z: 240 }], u = { x: 0, z: 20, yaw: 0, v: 10 }; let path = [], n = 0, at = 0; for (; n < 1200; n++) { if (n % 50 === 0) { let i = 0, bd = 1e9; for (let k = 0; k < 3; k++) { const mx = (road[k].x + road[k + 1].x) / 2, mz = (road[k].z + road[k + 1].z) / 2, d = Math.abs(u.x - mx) + Math.abs(u.z - mz); if (d < bd) { bd = d; i = k; } } path = ahead(u, road.slice(i).map(p => ({ ...p }))); } follow(u, path, .05, 24); if (Math.hypot(u.x - 90, u.z - 240) < 9) break; at = n; }
  assert.ok(at * .05 < 45, 'arrived in ' + at * .05 + ' s');
});
