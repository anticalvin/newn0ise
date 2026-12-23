// The power-line file and its reader: node tools/pylons-test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { expand, tower } from '../projects/templates/open-world/pylons.js';
const f = JSON.parse(readFileSync('data/world/za/power.json')); let towers = 0;
for (const l of f.lines) { assert(l[0] >= 88 && l[0] <= 800, 'voltage ' + l[0]); assert(l[1].length >= 4 && l[1].length % 2 === 0); assert(!l[2] || l[2].length === l[1].length / 2, 'one flag per point'); const p = expand(l, f.q); for (const [x, y, up] of p) { assert(x > 10 && x < 40 && y > -36 && y < -20, 'outside southern Africa ' + x + ' ' + y); if (up) towers++; } }
assert(towers > 200000, 'towers ' + towers);
const bare = expand([132, [400000, -600000, 400, 0], ''], 20000); assert(bare.length > 4 && bare.every(p => p[2]), 'a line nobody mapped towers on is filled in'); assert.deepEqual(expand([132, [400000, -600000, 400, 0], '10'], 20000).map(p => p[2]), [true, false]);
const g = tower({ h: 22, base: 1.5, top: .55, arms: [[15, 3]], wires: [[3, 14]] }); g.computeBoundingBox(); assert(g.boundingBox.min.y > -.2 && g.boundingBox.max.y < 22.3 && g.boundingBox.max.x > 2.9); assert([...g.attributes.position.array].every(Number.isFinite));
console.log('pylons-test: ok', f.lines.length, 'lines', towers, 'towers');
