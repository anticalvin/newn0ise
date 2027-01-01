// Two walls never share one place: node tools/walls-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inset, stepsBack } from '../projects/templates/open-world/buildings.js';
const sq = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
test('a low part that shares a wall with a tall one steps back; the tall one and a neighbour back to back stay put', () => {
  const tall = sq(0, 0, 200, 200), low = sq(0, 0, 200, 300), next = sq(200, 0, 100, 200), m = stepsBack([{ parts: [{ p: tall, h: 40 }, { p: low, h: 8 }] }, { p: next, h: 60 }]); assert.equal(m.get(low), 1); assert.ok(!m.has(tall)); assert.ok(!m.has(next));
});
test('one identical volume mapped twice, wound either way: only one visible shell', () => { const a = sq(0, 0, 100, 100), b = [0, 0, 0, 100, 100, 100, 100, 0]; const m=stepsBack([{ p: a, h: 9 }, { p: b, h: 9 }]);assert.equal(m.size,0);assert.equal(m.hidden.size,1);assert.ok(m.hidden.has(b)); });
test('parts stacked on top of each other do not count as the same wall', () => { const a = sq(0, 0, 100, 100), b = sq(0, 0, 100, 100); assert.equal(stepsBack([{ parts: [{ p: a, h: 10 }, { p: b, h: 30, mh: 10 }] }]).size, 0); });
test('a ring moves inward whichever way it is wound', () => { for (const [xs, zs, s] of [[[0, 10, 10, 0], [0, 0, 10, 10], 1], [[0, 0, 10, 10], [0, 10, 10, 0], -1]]) { const [X, Z] = inset(xs, zs, .5, s); assert.deepEqual([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)].map(v => +v.toFixed(6)), [.5, 9.5, .5, 9.5]); } });
test('the middle of Cape Town: quick to work out, and few buildings are touched', () => { const t = JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_-2_4.json', import.meta.url))), a = performance.now(), m = stepsBack(t.buildings), ms = performance.now() - a; console.log('#', m.size, 'of', t.buildings.length, 'in', ms.toFixed(1), 'ms'); assert.ok(m.size > 5); assert.ok(ms < 400); });
