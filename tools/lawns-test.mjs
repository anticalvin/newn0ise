// The strip between a pavement and a park belongs to the park (node, pure). Run: node tools/lawns-test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { SURF, lawns } from '../projects/templates/open-world/surface.js';
const S = SURF, n = 24, map = row => { const g = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = row(i, j); return g; };
test('one or two paved squares between a pavement and a lawn become lawn', () => { for (const w of [1, 2, 3]) { const g = map(i => i < 8 ? S.ROAD : i < 9 ? S.PAVEMENT : i < 9 + w ? S.PLAZA : S.GREEN); assert.ok(lawns(g, n) > 0); for (let j = 4; j < n - 4; j++) for (let i = 9; i < n - 4; i++) assert.equal(g[j * n + i], S.GREEN); } });
test('a real square beside a lawn stays paved, and so does the ground in front of a wall', () => { const wide = map(i => i < 9 ? S.PAVEMENT : i < 15 ? S.PLAZA : S.GREEN), wall = map(i => i < 9 ? S.PAVEMENT : i < 11 ? S.PLAZA : S.BUILDING); for (const g of [wide, wall]) { const was = g.slice(); assert.equal(lawns(g, n), 0); assert.deepEqual(g, was); } });
