// Things that happen in the street by themselves (node, pure). Run: node tools/happens-test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { KINDS, choose, lasts, rest, reward, NEAR, FAR } from '../projects/templates/open-world/happens.js';
test('something different every time, day and night', () => { for (const h of [3, 9, 14, 21]) { const n = new Set(); let last = null; for (let i = 0; i < 200; i++) { const k = choose((i * .618) % 1, h, last); assert.notEqual(k, last); n.add(last = k); } assert.equal(n.size, Object.keys(KINDS).length); } assert.ok(KINDS[choose(.9999999, 12)] && KINDS[choose(0, 12)]); });
test('it always ends by itself, and there is a pause after', () => { for (const k in KINDS) for (const r of [0, .5, 1]) assert.ok(lasts(k, r) >= 40 && lasts(k, r) <= 150); assert.ok(rest(0, 12) >= 40 && rest(0, 2) > rest(0, 12)); assert.ok(reward(0) > 0 && reward(1) <= 200); assert.ok(NEAR > 40 && FAR < 130); });
