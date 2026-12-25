// node tools/sitting-test.mjs : which way a seat faces, and the seats of a room (projects/templates/open-world/sitting.js)
import test from 'node:test'; import assert from 'node:assert/strict';
import { facing, Sitting, SEAT } from '../projects/templates/open-world/sitting.js'; import { THINGS } from '../projects/templates/open-world/insides.js';
const back = (a, r = .25) => Array.from({ length: 9 }, (_, i) => { const u = (i % 3 - 1) * .2, y = .7 + Math.floor(i / 3) * .15; return [Math.sin(a) * r + Math.cos(a) * u, y, Math.cos(a) * r - Math.sin(a) * u]; }).flat();
test('you sit with the back of the chair behind you, whichever way it stands', () => { for (let a = -3; a < 3; a += .5) { const f = facing(back(a), .45); assert.ok(Math.cos(f - a) < -.99, a + ' ' + f); } });
test('a crate or a stool has no front', () => { assert.equal(facing([.2, .45, .2, -.2, .45, .2, .2, .45, -.2, -.2, .45, -.2], .45), null); assert.equal(facing([.3, .8, 0, -.3, .8, 0, 0, .8, .3, 0, .8, -.3], .45), null); });
test('rooms offer their seats, in front of the furniture', () => { for (const k in SEAT) assert.ok(THINGS[k], k); const l = new Sitting({}).spots({ things: [{ k: 'sofa', x: 2, z: 1, yaw: Math.PI, d: .88 }, { k: 'safe', x: 0, z: 0, yaw: 0, d: 1 }] }); assert.equal(l.length, 1); assert.ok(Math.abs(l[0][0] - 2) < 1e-9 && l[0][1] < .3); assert.equal(l[0][4], 'sit:0'); });
