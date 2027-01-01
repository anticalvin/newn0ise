// The way they come after you: node tools/chase-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Trail, part, flankAt, hideOut } from '../projects/templates/open-world/chase.js';
/* a wall along x = 0 from z = -20 to z = 6: you ran up one side, round the end and back down the other */
const crosses = (ax, az, bx, bz) => { if ((ax < 0) === (bx < 0)) return false; const t = -ax / (bx - ax), z = az + (bz - az) * t; return z < 6 && z > -20; };
test('they come round the end of the wall you ran round, and never through it', () => {
  const T = new Trail(); for (let z = 0; z <= 8; z += .5) T.drop(-2, z, 0); for (let x = -2; x <= 3; x += .5) T.drop(x, 8, 0); for (let z = 8; z >= -6; z -= .5) T.drop(3, z, 0);
  const p = { x: -4, z: -6 }; let n = 0; while (Math.hypot(p.x - 3, p.z + 6) > 1.2 && n++ < 4000) { const q = crosses(p.x, p.z, 3, -6) ? T.next(p.x, p.z, (x, z) => !crosses(p.x, p.z, x, z)) : { x: 3, z: -6 }; assert.ok(q, 'they give up'); const d = Math.hypot(q.x - p.x, q.z - p.z) || 1, X = p.x + (q.x - p.x) / d * .08, Z = p.z + (q.z - p.z) / d * .08; assert.ok(!crosses(p.x, p.z, X, Z), 'through the wall'); p.x = X; p.z = Z; } assert.ok(n < 4000, 'they never arrive');
});
test('the trail is short, and a drive or a door starts a new one', () => { const T = new Trail(); for (let i = 0; i < 300; i++) T.drop(i * 1.5, 0, i); assert.ok(T.l.length <= 70); T.drop(9000, 0, 0); assert.equal(T.l.length, 1); T.drop(9000.2, 0, 0); assert.equal(T.l.length, 1); });
test('one holds and the others go round either side', () => { assert.deepEqual([0, 1, 2, 3].map(i => part(i).side), [0, 1, -1, 0]); const a = flankAt(0, 0, 0, -1, 1, 10), b = flankAt(0, 0, 0, -1, -1, 10); assert.ok(Math.abs(Math.hypot(a.x, a.z) - 10) < 1e-9); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 15); assert.ok(a.z > 0 && b.z > 0, 'on their own side of you'); });
test('hit in the open they find something to stand behind, or stay when there is nothing', () => { const low = (x, z) => x > 2 && x < 5 && z > 8, h = hideOut(0, 10, 0, 0, low, () => true); assert.ok(h && low(h.x, h.z)); assert.equal(hideOut(0, 10, 0, 0, () => false, () => true), null); });

test('a wall between here and there is walked round, on one side, without dithering', async () => { const { steer } = await import('../projects/templates/open-world/chase.js'); const wall = (x, z) => z > 4 && z < 5 && Math.abs(x) < 6, m = {}; let x = 0, z = 0, T = 0, turns = 0, last = 0; while (T < 30 && Math.hypot(x, z - 12) > 1) { const h = steer(m, x, z, Math.atan2(-x, 12 - z), T, wall), X = x + Math.sin(h) * .05, Z = z + Math.cos(h) * .05; if (!wall(X, Z)) { x = X; z = Z; } if (m.side && last && m.side !== last) turns++; if (m.side) last = m.side; T += 1 / 30; } assert.ok(Math.hypot(x, z - 12) <= 1, 'arrived'); assert.ok(turns <= 1); });
