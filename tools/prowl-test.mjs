// node tools/prowl-test.mjs : trouble after dark (projects/templates/open-world/prowl.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { stalk, share, late } from '../projects/templates/open-world/prowl.js'; import { Incidents } from '../projects/templates/open-world/incidents.js';
test('only after dark', () => { assert.ok(late(22) && late(2)); assert.ok(!late(12) && !late(18)); });
test('unseen they close in, watched they stop, and long enough they give up', () => { const o = {}; assert.equal(stalk(o, .1, { d: 25 }), 'hurry'); assert.equal(stalk(o, .1, { d: 12 }), 'close'); assert.equal(stalk(o, .1, { d: 12, seen: true }), 'wait'); let r; for (let i = 0; i < 60; i++) r = stalk(o, .1, { d: 12, seen: true }); assert.equal(r, 'scared'); });
test('a gun in your hand or enough distance ends it', () => { assert.equal(stalk({}, .1, { d: 15, armed: true }), 'scared'); assert.equal(stalk({}, .1, { d: 70 }), 'lost'); assert.equal(stalk({}, .1, { d: 2 }), 'ask'); });
test('the bag is worth more than what a thief runs with', () => { for (let r = 0; r < 1; r += .1) assert.ok(share(r) >= 1100 && share(r) <= 2800); });
test('the street has its own trouble and the new kinds next to it', () => { for (const k of ['run', 'rough', 'tail', 'clash', 'follow', 'meet', 'grab', 'answer']) assert.equal(typeof Incidents.prototype[k], 'function', k); });
