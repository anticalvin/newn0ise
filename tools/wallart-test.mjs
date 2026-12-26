import test from 'node:test'; import assert from 'node:assert/strict';
import { shown } from '../projects/templates/open-world/wallart.js';
test('art waits for its wall and its picture, then comes in softly', () => { assert.equal(shown(0, .1, .5, true), 0); assert.equal(shown(0, .1, 1, false), 0); let k = 0, n = 0; while (k < 1 && n < 99) { const q = shown(k, 1 / 60, 1, true); assert.ok(q > k && q - k < .05); k = q; n++; } assert.ok(n > 20 && n < 60); });
