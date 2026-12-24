// What people on the pavement get up to: node tools/habits-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, doorFor, jogs, set, step } from '../projects/templates/open-world/habits.js';
const man = (o = {}) => ({ id: 'a', x: 0, z: 0, yaw: 0, speed: 1.3, hue: .3, panic: 0, ...o });
test('into a shop and out again, back to the very spot, with nobody visible while inside', () => {
  const a = man(); set(a, 'shop', 5, 2, 0, 10); let T = 0, inside = 0, last = [0, 0]; for (; T < 60 && a.trip; T += 1 / 30) { step(a, 1 / 30, T); if (a.trip) { assert.ok(Math.hypot(a.trip.x - last[0], a.trip.z - last[1]) < .06); last = [a.trip.x, a.trip.z]; } if (a.inside > T) inside++; } assert.ok(!a.trip); assert.ok(inside > 280 && inside < 320); assert.ok(Math.hypot(...last) < .1);
});
test('a fright turns them round, and a knock-down holds them where they are', () => { const a = man(); set(a, 'shop', 8, 0, 0, 10); for (let T = 0; T < 2; T += .05) step(a, .05, T); const x = a.trip.x; a.down = 5; step(a, .05, 2); assert.equal(a.trip.x, x); a.down = 0; a.panic = 99; for (let T = 2; T < 8 && a.trip; T += .05) step(a, .05, T); assert.ok(!a.trip); assert.ok(!a.inside); });
test('they get on a taxi that has stopped close by, and only then', () => { const c = { x: -3, z: 0, yaw: 0, hail: 9 }; const a = man(); assert.ok(decide(a, .45, [], [c], 0, 12)); assert.equal(a.trip.kind, 'ride'); assert.ok(!decide(man(), .45, [], [{ ...c, x: -30 }], 0, 12)); assert.ok(!decide(man({ still: {} }), .1, [], [c], 0, 12)); });
test('shops are for opening hours, and a door across the road is not theirs', () => { const d = [{ x: 4, z: 0, yaw: 0 }]; assert.ok(decide(man(), .1, d, [], 0, 12)); assert.ok(!decide(man(), .1, d, [], 0, 2)); assert.equal(doorFor([{ x: 14, z: 0 }], 0, 0), null); });
test('a few people jog, morning and evening', () => { const n = h => Array.from({ length: 1000 }, (_, i) => jogs(i / 1000, h)).filter(Boolean).length; assert.ok(n(7) > 20 && n(7) < 120); assert.equal(n(12), 0); });
