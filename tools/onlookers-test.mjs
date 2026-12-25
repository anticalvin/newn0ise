// People notice: what is worth stopping for, who stops, and which way they jump. Run: node tools/onlookers-test.mjs
import assert from 'node:assert';
import { show, curious, pose, clear, line, Onlookers, MOST } from '../projects/templates/open-world/onlookers.js';
import { step } from '../projects/templates/open-world/habits.js';
import { LIVELY } from '../projects/templates/open-world/sim.js';
let n = 0; const test = (name, f) => { f(); n++; console.log('  ok  ' + name); };
test('a wall high up, a jump and a long drift are a show; a step up is not', () => { assert.equal(show({ up: 6, drift: 0, air: 0 }), 'climb'); assert.equal(show({ up: 2, drift: 0, air: 0 }), null); assert.equal(show({ up: 0, drift: 1.2, air: 0 }), 'drift'); assert.equal(show({ up: 0, drift: 2, air: .8 }), 'air'); });
test('about half of them stop, and every pose exists', () => { let k = 0; for (let i = 0; i < 1000; i++) { const a = { hue: (i * .6180339) % 1 }; k += curious(a, 'drift'); for (const q of ['climb', 'drift', 'air']) assert(LIVELY[pose(a, q)], pose(a, q)); } assert(k > 500 && k < 660, k); for (const q of ['climb', 'drift', 'air', 'dive']) for (let i = 0; i < 9; i++) assert(line(q, i).length > 6); });
test('they jump away from the side the car is on, and not for one that misses, is slow or is past', () => { const c = { x: 0, z: 0, vx: 0, vz: 15 }; assert(clear(c, { x: .5, z: 9 }).x > .9); assert(clear(c, { x: -.5, z: 9 }).x < -.9); assert.equal(clear(c, { x: 3, z: 9 }), null); assert.equal(clear(c, { x: 0, z: -2 }), null); assert.equal(clear(c, { x: 0, z: 60 }), null); assert.equal(clear({ ...c, vz: 3 }, { x: 0, z: 3 }), null); });
test('a jump is far enough to be missed', () => { for (const l of [0, .4, 1, -.9]) { const j = clear({ x: 0, z: 0, vx: 0, vz: 15 }, { x: l, z: 9 }); assert(Math.abs(l + j.x * j.t * 3.9) > 1.9, l + ' ' + j.t); assert(j.t < 9 / 15 + .2); } });
test('watchers gather, turn with you, and go on their way when it is over', () => {
  const actors = new Map(); for (let i = 0; i < 40; i++) actors.set(i, { id: i, kind: 'ped', tier: 'near', hue: (i * .6180339) % 1, x: 5 + i % 8 * 2, z: 4 + i / 8, yaw: 0, seed: i }); const w = { sim: { actors, time: 0, leave() {} }, walker: { x: 0, z: 0, y: 9, c: {} }, tour: {}, heightAt: () => 0, say() {}, resolve: () => ({}) }, o = new Onlookers(w);
  const run = secs => { for (let i = 0; i < secs * 20; i++) { w.sim.time += .05; o.update(.05); for (const a of actors.values()) step(a, .05, w.sim.time); } }; run(2); assert.equal(o.folk.size, MOST); const a = [...o.folk][0]; w.walker.x = 40; run(1); assert(Math.abs(a.trip.yaw - Math.atan2(40 - a.x, -a.z)) < .02); w.walker.c = null; run(9); assert.equal([...actors.values()].filter(p => p.trip).length, 0); assert.equal(o.folk.size, 0);
});
console.log(n + ' passed');
