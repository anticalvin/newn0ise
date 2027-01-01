// Streets ready before you arrive (open-world/lead.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { leadSpeed, leadPoints, jobBudget, REACH } from '../projects/templates/open-world/lead.js';
test('on foot only the spot you stand on counts', () => assert.deepEqual(leadPoints(5, 6, 1, 2), [{ x: 5, z: 6 }]));
test('at speed the road ahead counts, never further than the reach', () => { const p = leadPoints(0, 0, 0, 44); assert.ok(p.length >= 4); assert.ok(p.every(q => Math.abs(q.x) < 1e-9 && q.z >= 0 && q.z <= REACH)); assert.equal(p.at(-1).z, 660); assert.equal(leadPoints(0, 0, 0, 90).at(-1).z, REACH); });
test('in reverse it looks behind you', () => assert.ok(leadPoints(0, 0, 0, -12).at(-1).z < 0));
test('speed goes up at once and down slowly', () => { assert.equal(leadSpeed(0, 40, .25), 40); assert.equal(leadSpeed(40, 0, .25), 39); assert.equal(leadSpeed(3, 20, .25), 20); let v = 40; for (let i = 0; i < 80; i++) v = leadSpeed(v, 0, .25); assert.equal(v, 0); });
test('building takes what the frame has left, and never stops', () => { assert.equal(jobBudget(6, 2, 0), 6); assert.equal(jobBudget(6, 2, 40), 9); assert.ok(jobBudget(40, 5, 40) >= 5); assert.ok(jobBudget(40, 5, 0) >= 3); for (let c = 0; c < 60; c++) assert.ok(jobBudget(c, 3, 40) <= 9); });
