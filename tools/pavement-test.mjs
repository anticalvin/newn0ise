// A pavement stops at every road it meets, also between two corners of its line: node tools/pavement-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearRuns, upstand } from '../projects/templates/open-world/roads.js';
const line = [[0, 0], [40, 0], [80, 0]], ys = [0, 4, 4];
test('a side street half way between two corners cuts it', () => { const l = clearRuns(line, ys, p => !(p[0] > 17 && p[0] < 24)); assert.equal(l.length, 2); assert.ok(l[0][0].at(-1)[0] <= 17 && l[0][0].at(-1)[0] >= 14); assert.ok(l[1][0][0][0] >= 24 && l[1][0][0][0] <= 27); assert.ok(l[1][0].some(p => p[0] === 40), 'its own corner is kept'); assert.ok(Math.abs(l[0][1].at(-1) - l[0][0].at(-1)[0] / 10) < 1e-9, 'level with the street'); });
test('nothing in the way: the same corners and no more', () => { const l = clearRuns(line, ys, () => true); assert.equal(l.length, 1); assert.deepEqual(l[0][0], line); assert.deepEqual(l[0][1], ys); });
test('nothing clear, nothing laid', () => assert.equal(clearRuns(line, ys, () => false).length, 0));

// people stand on the ground that is drawn, not on the land it was let down from
const { HeightField, terrainGeometry } = await import('../projects/templates/open-world/terrain.js'); const { StreetFloor } = await import('../projects/templates/open-world/decks.js');
test('the height people stand at is the drawn triangle, let down beside a street', () => {
  const grid = 8, n = grid + 1, heights = Array.from({ length: n * n }, (_, k) => Math.sin(k % n) * 2 + Math.cos((k / n | 0) * 1.3) * 3 + 10), hf = new HeightField({ grid, size: 80, heights });
  assert.equal(hf.seen(33, 41), hf.at(33, 41), 'the land itself until it is drawn');
  const g = terrainGeometry(hf, new Array(n * n).fill(''), 1, () => 1), F = new StreetFloor({ attributes: { position: g.attributes.position }, index: { array: g.index.array.slice(0, grid * grid * 6) } }); let low = 0;
  for (let i = 0; i < 300; i++) { const x = 1 + (i * 7.31) % 78, z = 1 + (i * 3.77) % 78, y = hf.seen(x, z); assert.ok(Math.abs(y - F.at(x, z, y + .3, y - .01)) < 1e-3, x + ',' + z); if (hf.at(x, z) - y > .1) low++; }
  assert.ok(low > 100, 'it is let down');
});
test('a strip over the drawn ground is what you stand on; nothing there gives the ground', () => { const F = new StreetFloor({ attributes: { position: { array: new Float32Array([0, .12, 0, 10, .12, 0, 0, .12, 10]) } }, index: { array: new Uint16Array([0, 1, 2]) } }); assert.ok(Math.abs(F.at(2, 2, 0, -.17) - .12) < 1e-6); assert.equal(F.at(9, 9, 0, -.17), -.17); assert.equal(F.at(50, 50, 0, -.17), -.17); assert.equal(F.at(50, 50, 3), 3); });
test('a kerb has a face that reaches into the tar on either side of the street, wound to be seen from above', () => { for (const side of [1, -1]) { const a = { p: [], c: [], i: [] }; upstand(a, [[0, 0], [10, 0]], [2, 2], 4.05 * side, 3.96 * side, .118); const y = a.p.filter((_, k) => k % 3 === 1); assert.ok(Math.max(...y) > 2.1 && Math.min(...y) < 2); assert.ok(a.p.filter((_, k) => k % 3 === 2).some(z => Math.abs(z) < 4)); const v = k => a.p.slice(k * 3, k * 3 + 3), [A, B, C] = a.i.slice(0, 3).map(v); assert.ok((B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0); } });
