// A pavement stops at every road it meets, also between two corners of its line: node tools/pavement-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearRuns } from '../projects/templates/open-world/roads.js';
const line = [[0, 0], [40, 0], [80, 0]], ys = [0, 4, 4];
test('a side street half way between two corners cuts it', () => { const l = clearRuns(line, ys, p => !(p[0] > 17 && p[0] < 24)); assert.equal(l.length, 2); assert.ok(l[0][0].at(-1)[0] <= 17 && l[0][0].at(-1)[0] >= 14); assert.ok(l[1][0][0][0] >= 24 && l[1][0][0][0] <= 27); assert.ok(l[1][0].some(p => p[0] === 40), 'its own corner is kept'); assert.ok(Math.abs(l[0][1].at(-1) - l[0][0].at(-1)[0] / 10) < 1e-9, 'level with the street'); });
test('nothing in the way: the same corners and no more', () => { const l = clearRuns(line, ys, () => true); assert.equal(l.length, 1); assert.deepEqual(l[0][0], line); assert.deepEqual(l[0][1], ys); });
test('nothing clear, nothing laid', () => assert.equal(clearRuns(line, ys, () => false).length, 0));
