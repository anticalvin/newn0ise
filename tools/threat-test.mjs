// node --test tools/threat-test.mjs : where fire comes from, and help with aiming on a controller (threat.js, aim.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { arcs, bearing, tally } from '../projects/templates/open-world/threat.js'; import { curve, snapTo } from '../projects/templates/open-world/aim.js';
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, (m || '') + a + ' ' + b);
test('ahead is up, right is right', () => { near(bearing(0, -5, 0), 0); near(bearing(5, 0, 0), Math.PI / 2); near(bearing(-5, 0, 0), -Math.PI / 2); near(bearing(-5, 0, Math.PI / 2), 0, 'a quarter turn left'); });
test('somebody behind you taking aim shows; in front of you they do not; a hit always does', () => { const back = { id: 1, x: 0, z: 9, aim: .5 }, front = { id: 2, x: 0, z: -9, aim: .5 }; assert.deepEqual(arcs([back, front], 0).map(q => q.id), [1]); const l = arcs([back, { ...front, hit: .5 }], 0); assert.deepEqual(l.map(q => q.kind), ['hit', 'aim']); assert.equal(arcs(Array(20).fill(back), 0).length, 6); });
test('the count of a fight', () => { assert.equal(tally([{ out: false }]), ''); assert.equal(tally([{ out: false }, { out: true }, {}]), '●○●'); assert.equal(tally([{ out: true }, { out: true }]), ''); });
test('the stick is finer in the middle and still reaches full speed', () => { near(curve(1), 1); near(curve(-1), -1); assert.ok(curve(.3) < .13 && curve(.3) > .05); for (let i = 1; i <= 10; i++) assert.ok(curve(i / 10) > curve(i / 10 - .1)); });
test('raising the gun turns to the nearest in front, never to one behind', () => { const m = (x, z) => ({ x, z, y0: -.7, y1: 0 }), d = { x: 0, y: 0, z: 1 }, q = snapTo(d, [m(1, 8), m(6, 8), m(0, -5)]); near(q[0], Math.atan2(1, 8)); assert.ok(q[1] > 0 && q[1] < .1); assert.equal(snapTo(d, [m(0, -5), m(9, 3)]), null); });

import { verdict } from '../projects/templates/open-world/squad.js';
test('how a fight went is said in few words', () => { assert.deepEqual(verdict({ out: 3, ran: 1, lost: 0, secs: 41.4 }), ['Not a scratch', '3 down · 1 ran · 41 s']); assert.equal(verdict({ out: 1, ran: 0, lost: 90, secs: 5 })[0], 'Barely standing'); });
