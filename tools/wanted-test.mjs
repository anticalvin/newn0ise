// What the police know about a car (node, pure). Run: node tools/wanted-test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Known, RING, KEEP_S, caller, doubt, phoneTime, HOLD } from '../projects/templates/open-world/wanted.js';
import { RANK, FIRST, NEXT, starsOf, STARS } from '../projects/templates/open-world/police.js';
test('a car is known by shape and colour, inside a ring round the place', () => { const k = new Known(); assert.equal(k.where('a|1', 0, 0, 0), ''); k.set('a|1', 100, 0, 0); assert.equal(k.where('a|1', 100 + RING - 1, 0, 5), 'ring'); assert.equal(k.where('a|1', 100 + RING + 1, 0, 5), 'list'); assert.equal(k.where('a|2', 100, 0, 5), '', 'a respray ends it'); assert.equal(k.where('b|1', 100, 0, 5), ''); assert.equal(k.where('a|1', 100, 0, KEEP_S + 1), ''); assert.equal(k.b, null); });
test('it survives a save', () => { const k = new Known(); k.set('a|1', 1, 2, 3); assert.equal(new Known(JSON.parse(JSON.stringify(k.b))).where('a|1', 1, 2, 4), 'ring'); assert.equal(new Known({}).b, null); });
test('the nearest who saw it phones, unless they are down', () => { const a = { x: 5, z: 0 }, b = { x: 9, z: 0 }; assert.equal(caller([b, a], 0, 0), a); a.dead = true; assert.equal(caller([b, a], 0, 0), b); b.gone = true; assert.equal(caller([b, a], 0, 0), null); assert.equal(caller([{ x: 90, z: 0 }], 0, 0), null); });
test('a call takes time, and longer for the driver', () => { for (let i = 1; i < 40; i++) { assert.ok(phoneTime(i) >= 8 && phoneTime(i) <= 13); assert.ok(phoneTime(i, true) >= 13); } });
test('a patrol needs a look, a longer one outside the ring', () => { assert.equal(doubt(80, true), null); assert.equal(doubt(40, false), null); assert.ok(doubt(20, false) > doubt(20, true)); });
test('the ring holds exactly one star', () => assert.equal(starsOf(HOLD), 1));
test('police come from somewhere: nobody in the first seconds, never more than four cars or seven officers', () => { assert.ok(FIRST >= 8); for (let s = 1; s < 6; s++) { assert.ok(NEXT[s] >= 10); assert.ok(RANK[s].units <= 4 && RANK[s].men <= 7); } assert.equal(STARS.length, 5); });
