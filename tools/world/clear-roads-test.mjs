import test from 'node:test';import assert from 'node:assert/strict';
import { cut, area, inside, half, pushBack } from './clear_roads.mjs';
const B = { id: 7, k: 'retail', n: 'Shop', h: 8, p: [0, 0, 400, 0, 400, 300, 0, 300] };
test('a street through a building leaves two buildings and a clear road', () => { const P = cut(B, [[200, 0, 200, 300, 60]]); assert.equal(P.length, 2); assert.equal(P[0].id, 7); assert.ok(P[1].id < 0 && !P[1].n); for (const q of P) { assert.ok(!inside(q.p, 200, 150) && !inside(q.p, 255, 150)); assert.ok(Math.abs(area(q.p) - 140 * 300) < 400); } });
test('a sliver is not kept, and a line that misses changes nothing', () => { assert.equal(cut(B, [[30, 0, 30, 300, 60]]).length, 1); assert.equal(area(half(B.p, -50, 0, 1, 0, 0)), area(B.p)); });
test('a wall in a lane moves back behind the kerb and stays there', () => { const road = [[-30, -500, -30, 500, 40]], p = pushBack(B.p, road); assert.deepEqual(p, [15, 0, 400, 0, 400, 300, 15, 300]); assert.equal(pushBack(p, road), null); });
