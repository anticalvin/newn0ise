// How people fall (src/core/soma/limp.js), on a real Rapier world without a browser. `--old` measures the bodies as they were, for comparison.
import RAPIER from '@dimforge/rapier3d-compat'; import * as THREE from 'three'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { SomaRig, bodyDef } from '../src/core/soma/rig.js'; import { Limp, REACH, STOPS, angles } from '../src/core/soma/limp.js'; import { tame } from '../src/core/soma/fall.js'; import { mulberry } from '../src/core/charmotion.js';
await RAPIER.init(); const OLD = process.argv.includes('--old'), DT = 1 / 60;
function fall(seed, { dead = true, part = 'torso', push = 3, G = -9.81 } = {}) {
  const rnd = mulberry(seed), w = new RAPIER.World({ x: 0, y: G, z: 0 }); w.timestep = DT; w.createCollider(RAPIER.ColliderDesc.cuboid(30, .5, 30).setTranslation(0, -.5, 0).setFriction(.9));
  const rig = new SomaRig(RAPIER, w, bodyDef({ height: 1.65, mass: 70, arms: true }), [0, 0, 0], 0, { collisionGroups: (4 << 16) | 0xffff, solid: true, damping: 1.1, sleep: true, reach: OLD ? null : STOPS }), a = rnd() * 6.283, d = { x: Math.sin(a), z: Math.cos(a) };
  for (const b of Object.values(rig.parts)) b.setLinvel({ x: d.x * push, y: push * .18, z: d.z * push }, true); for (const k of Object.keys(REACH)) rig.target[k] = new THREE.Quaternion();
  const t = rig.p(part); rig.parts[part].applyImpulseAtPoint({ x: d.x * 60, y: 8, z: d.z * 60 }, t, true);
  const limp = OLD ? null : new Limp(rig, { rnd, dead, part }); let top = 0;
  for (let i = 0; i < 300; i++) { tame(rig); if (OLD) { if (i * DT < .16) rig.drive(DT); } else { rig.drive(DT, n => limp.strength(n)); limp.step(DT); } w.step(); if (i > 60) top = Math.max(top, ...Object.values(rig.parts).map(b => Math.hypot(b.linvel().x, b.linvel().y, b.linvel().z))); }
  /* the shape on the ground: how long it lies, how tightly it is folded, how far joints are past their reach */
  const P = n => rig.p(n), names = Object.keys(rig.parts), c = rig.com().p, spread = names.reduce((s, n) => s + P(n).distanceTo(c), 0) / names.length, high = Math.max(...names.map(n => P(n).y)), low = Math.min(...names.map(n => P(n).y));
  const tall = Math.max(P('head').distanceTo(P('footL')), P('head').distanceTo(P('footR'))); let past = 0, who = ''; for (const j of rig.joints) { const q = rig.q(j.a).invert().multiply(rig.q(j.b)); const v = angles(q, new THREE.Vector3()).toArray(); if (j.key === 'knee' || j.key === 'elbow' || j.key === 'shoulder') continue; v.forEach((x, i) => { const [l, h] = REACH[j.b][i]; const e = Math.max(l - x, x - h); if (e > past) { past = e; who = j.b + 'xyz'[i] + (x < l ? '-' : '+'); } }); }
  const inv = rig.q('pelvis').invert(), pel = P('pelvis'), shape = ['head', 'forearmL', 'forearmR', 'shinL', 'shinR'].flatMap(n => P(n).sub(pel).applyQuaternion(inv).toArray()), up = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.q('torso')).y, v = rig.com().v.length(), asleep = Object.values(rig.parts).every(b => b.isSleeping());
  w.free(); return { who, tall, spread, high, low, past, shape, up, v, asleep, top };
}
const N = 60, dist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0)), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
const parts = ['torso', 'head', 'thighL', 'shinR', 'upperArmL', 'pelvis'], all = Array.from({ length: N }, (_, i) => fall(i + 1, { part: parts[i % 6], dead: i % 3 > 0, push: 1.5 + i % 5 }));
const same = Array.from({ length: 16 }, (_, i) => fall(500 + i, { part: 'torso' })), ball = all.filter(r => r.tall < .7).length; let near = 9; for (let i = 0; i < 16; i++) for (let j = 0; j < i; j++) near = Math.min(near, dist(same[i].shape, same[j].shape));
console.log(`# head to foot ${mean(all.map(r => r.tall)).toFixed(2)} m (least ${Math.min(...all.map(r => r.tall)).toFixed(2)}), balled up ${ball}/${N}, joints past their reach by up to ${Math.max(...all.map(r => r.past)).toFixed(2)} rad (mean ${mean(all.map(r => r.past)).toFixed(2)}), closest two alike ${near.toFixed(2)}, still up ${all.filter(r => r.high > .75).length}, moving at 4 s ${all.filter(r => r.v > .1).length}, asleep ${all.filter(r => r.asleep).length}, face up ${all.filter(r => r.up > 0).length}, fastest part ${Math.max(...all.map(r => r.top)).toFixed(1)}`);
if (process.argv.includes('--who')) console.log(all.filter(r => r.past > .3 || r.tall < .95).map(r => r.who + r.past.toFixed(1) + '/' + r.tall.toFixed(2)).join(' '));
if (!OLD) {
  test('nobody ends in a ball: head and feet lie apart', () => assert.ok(ball === 0, ball + ' of ' + N));
  test('joints stay inside the reach of a real one', () => assert.ok(all.every(r => r.past < .45), String(Math.max(...all.map(r => r.past)))));
  test('everybody ends up lying on the ground, not in it, and still', () => { for (const r of all) { assert.ok(r.high < .75, 'high ' + r.high); assert.ok(r.low > -.05, 'low ' + r.low); assert.ok(r.v < .1, 'moving ' + r.v); } });
  test('no two falls end alike', () => assert.ok(near > .2, String(near)));
  test('people land on their backs and on their faces', () => { const f = all.filter(r => r.up > 0).length; assert.ok(f > N * .2 && f < N * .8, String(f)); });
}
