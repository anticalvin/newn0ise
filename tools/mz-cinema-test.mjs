// The film look of MZANZI: the curve, the blur's idea of movement, the air, the street in the paint and what blows about.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { filmRGB, cinemaGrade } from '../src/core/filmcurve.js';
import { MotionPass, shutterShare, isCut, SHUTTER, MAX_MOVERS } from '../src/core/motionpass.js';
import { phase } from '../src/core/sunbeampass.js';
import { streamedLook, renderPolicy } from '../src/core/render-profile.js';
import { sideNow } from '../projects/templates/open-world/streetcube.js';
import { wrapOffset } from '../projects/templates/open-world/drift.js';

test('film curve: mid grey holds, it only ever climbs, stays inside the screen and survives bad pixels', () => {
  const g = v => filmRGB([v, v, v])[0]; assert.ok(Math.abs(g(.18) - .18) < .004, g(.18)); let last = -1; for (let v = 0; v < 30; v += .01) { const y = g(v); assert.ok(y >= last - 1e-9 && y >= 0 && y <= 1); last = y; }
  assert.ok(g(.02) < .02, 'a toe in the shadows'); for (const c of [[NaN, 1, 1], [1e9, 0, 0], [-1, .2, .2]]) for (const x of filmRGB(c)) assert.ok(Number.isFinite(x) && x >= 0 && x <= 1); assert.notDeepEqual(filmRGB([.5, .2, .1], 0), filmRGB([.5, .2, .1], 1));
});
test('cinema grade: gold only when the sun is low, never touches the region\'s own numbers', () => {
  const g = Object.freeze({ gain: Object.freeze([1, 1, 1]), shade: Object.freeze([1, 1, 1]), sat: 1, contrast: 1 }), noon = cinemaGrade(g, { gold: 0, day: 1 }), dusk = cinemaGrade(g, { gold: 1, day: 1 }); assert.deepEqual(noon.gain, [1, 1, 1]); assert.ok(dusk.gain[0] > 1.05 && dusk.gain[2] < .9); assert.equal(cinemaGrade(g, { gold: 1, interior: true }), g); assert.equal(cinemaGrade(undefined), undefined);
});
test('a shutter never stays open longer than itself, and a cut is not movement', () => {
  assert.equal(shutterShare(1 / 120), 1); assert.ok(Math.abs(shutterShare(1 / 30) * (1 / 30) - SHUTTER) < 1e-9); assert.equal(shutterShare(0), 0);
  assert.equal(isCut(1.5, 1, 1 / 30), false); assert.equal(isCut(40, 1, 1 / 30), true); assert.equal(isCut(0, -1, 1 / 30), true); assert.equal(isCut(0, 1, 0), true);
});
const rig = () => { const p = new MotionPass(), c = new THREE.PerspectiveCamera(60, 16 / 9, .4, 1000), car = new THREE.Matrix4(); p.camera = c; const at = (frame, x, carX, ox = 0) => { c.position.set(x - ox, 2, 6); c.updateMatrixWorld(true); car.makeTranslation(carX - ox, 0, 0); p.motion = { frame, dt: 1 / 30, origin: { x: ox, z: 0 }, boxes: [{ key: 'mine', m: car, c: [0, .8, 0], h: [1, .8, 2] }] }; return p.step(); };
  const was = (M, x, y, z) => { const v = new THREE.Vector4(x, y, z, 1).applyMatrix4(M); return [v.x / v.w, v.y / v.w]; }; return { p, c, at, was }; };
test('the car the camera follows stays sharp while the street goes by', () => {
  const { p, c, at, was } = rig(); assert.equal(at(1, 0, 0), false); assert.equal(at(2, 1, 1), true); const U = p.find.uniforms; assert.equal(U.n.value, 1);
  const inBox = new THREE.Vector4(0, -1.2, -6, 1).applyMatrix4(U.inBox.value[0]); const mine = was(U.boxBack.value[0], inBox.x, inBox.y, inBox.z), street = was(U.back.value, 0, -1.2, -6), now = was(c.projectionMatrix, 0, -1.2, -6);
  assert.ok(Math.hypot(mine[0] - now[0], mine[1] - now[1]) < 1e-5); assert.ok(Math.abs(street[0] - now[0]) > .05); p.dispose();
});
test('moving the floating origin is not movement', () => {
  const { p, c, at, was } = rig(); at(1, 1000, 1000, 0); assert.equal(at(2, 1000, 1000, 1000), true); const a = was(p.find.uniforms.back.value, .5, -1, -8), b = was(c.projectionMatrix, .5, -1, -8); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4); p.forget(); assert.equal(at(3, 1000, 1000, 1000), false); p.dispose();
});
test('a pass can be switched off: three keeps its own `clear` flag on every pass', () => { const p = new MotionPass(); assert.equal(typeof p.forget, 'function'); assert.equal(p.clear, false); p.dispose(); });
test('no more movers than the shader has room for', () => { const { p, c } = rig(); c.updateMatrixWorld(true); const boxes = Array.from({ length: 30 }, (_, i) => ({ key: i, m: new THREE.Matrix4(), c: [0, 0, 0], h: [1, 1, 1] })); for (const frame of [1, 2]) { p.motion = { frame, dt: 1 / 60, boxes }; p.step(); } assert.equal(p.find.uniforms.n.value, MAX_MOVERS); p.dispose(); });
test('dust throws light onward', () => { assert.ok(phase(1) > 4 * phase(0)); assert.ok(phase(-1) > 0); });
test('only the full picture gets shafts; the film curve is there on every tier but the old one', () => {
  const base = { strength: .3, beam: { density: .002 }, grade: null }; const full = streamedLook(base, renderPolicy({ shed: 0 })), less = streamedLook(base, renderPolicy({ shed: 1 })), lean = streamedLook(base, renderPolicy({ fine: false }));
  assert.equal(full.beam, base.beam); assert.equal(less.beam, null); assert.equal(lean.beam, null); assert.ok(full.film > 0 && lean.film === full.film); assert.deepEqual(streamedLook(base, renderPolicy({ mode: 'legacy' })), {});
});
test('the street cube draws every side in turn, fewer when the processor is short', () => { const sides = b => Array.from({ length: 36 }, (_, i) => sideNow(i, b)).filter(x => x >= 0); assert.deepEqual([...new Set(sides(0))], [0, 1, 2, 3, 4, 5]); assert.equal(sides(0).length, 36); assert.equal(sides(1).length, 18); assert.equal(sides(3).length, 12); });
test('leaves keep their place when the origin moves', () => { const box = 38, at = o => (((5 - wrapOffset(o, box) + o) % box) + box) % box; for (const o of [0, 1000, -3000, 12000]) assert.ok(Math.abs(at(o) - 5) < 1e-9); });
