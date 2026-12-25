// Running up and down a mountain: the legs keep turning over like legs. They used to whirl right round, because the hips sank a metre into the hill. node tools/hill-legs-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { Gait, twoBone, footAnkle } from '../src/core/soma/gait.js';
const G = { L1: .44, L2: .43, ankle: .08, hipX: .09, hipY: .93 }, pole = new THREE.Vector3(0, .35, 1), v = () => new THREE.Vector3();
export function run(slope, speed, bump = 0, fps = 40) {
  const g = new Gait(), root = new THREE.Object3D(), ch = { root, stW: 0, motion: null }, ground = (x, z) => z * slope + bump * Math.sin(z * 2.1) * Math.sin(x * 1.7 + z * .6), last = [], dt = 1 / fps; let z = 0, turn = 0, wild = 0, over = 0, sunk = 0, n = 0;
  for (let i = 0; i < fps * 6; i++) { z += speed * dt; root.position.set(0, ground(0, z), z); root.updateMatrixWorld(); g.update(ch, dt, { vf: speed, vs: 0, onGround: true, speed, slopeF: Math.atan(slope) }, G, ground, .93); if (i < fps) continue;
    for (let k = 0; k < 2; k++) { n++; const hip = new THREE.Vector3((k ? 1 : -1) * .09, g.hipY, z), a = footAnkle(g.f[k], G.ankle, v()), K = v(), A = v(); twoBone(hip, a, G.L1, G.L2, pole, K, A); const d = K.clone().sub(hip).normalize(), e = A.clone().sub(K).normalize(); if (d.y > .35) over++; if (last[k]) { const q = Math.max(d.angleTo(last[k][0]), e.angleTo(last[k][1])) * 57.3; turn = Math.max(turn, q); if (q > 60) wild++; } last[k] = [d, e]; } sunk = Math.max(sunk, ground(0, z) + .93 - g.hipY); }
  return { turn, wild: wild / n, over: over / n, sunk };
}
for (const [slope, speed, bump] of [[0, 6.7, 0], [.3, 3, .2], [.5, 6, 0], [.8, 6, 0], [1, 5, 0], [.7, 6, .25], [-.35, 6, 0], [-.5, 6, 0], [-.8, 6, 0], [-.6, 5, .1]])
  test(`slope ${slope}, ${speed} m/s, bumps of ${bump} m`, () => { const r = run(slope, speed, bump); assert.ok(r.wild < .01, 'a leg whirls: ' + JSON.stringify(r)); assert.ok(r.over < .02, 'thighs above the hips: ' + JSON.stringify(r)); assert.ok(r.sunk < .4, 'the hips are in the hill: ' + JSON.stringify(r)); });
