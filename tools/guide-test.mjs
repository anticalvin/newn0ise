import test from 'node:test';
import assert from 'node:assert/strict';
import { trail } from '../projects/templates/open-world/guide.js';
const line = x => [{ x, z: 0 }, { x: 100, z: 0 }, { x: 100, z: 400 }];
test('arrows are evenly spaced, point along the road and turn with it', () => { const t = trail(line(0)); assert.ok(t.length > 7); for (let i = 1; i < t.length; i++) assert.ok(Math.abs(t[i][3] - t[i - 1][3] - 14) < 1e-6); assert.ok(Math.abs(t[0][2] - Math.PI / 2) < 1e-9); assert.ok(Math.abs(t.at(-1)[2]) < 1e-9); });
test('they stand still while you drive', () => { const key = p => p[0].toFixed(3) + ',' + p[1].toFixed(3), a = new Set(trail(line(0)).map(key)), b = trail(line(5)); assert.ok(b.filter(p => a.has(key(p))).length >= b.length - 1); });
test('nothing to draw without a route', () => { assert.deepEqual(trail(null), []); assert.deepEqual(trail([{ x: 0, z: 0 }]), []); assert.deepEqual(trail([{ x: 0, z: 0 }, { x: 0, z: 0 }]), []); });
