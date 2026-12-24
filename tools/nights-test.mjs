// Nights: every region has its own look by day and after dark, borders drift instead of cutting, and the lamps' light follows the player across tiles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDENTITY, gradeAt } from '../projects/templates/open-world/identity.js';
import { LampWindow, GROUND, gateSun, shadeFragment } from '../projects/templates/open-world/ground.js';
import { lampMap } from '../projects/templates/open-world/lighting.js';
import * as THREE from 'three';

const flat = g => [...g.gain, ...g.shade, g.sat, g.contrast];
test('every region has a day and a night grade, subtle ones, and the cities differ', () => {
  for (const k in IDENTITY) for (const g of [IDENTITY[k].grade, IDENTITY[k].night]) for (const v of flat(g)) assert.ok(v > .8 && v < 1.3, k + ' ' + v);
  const keys = ['capetown', 'johannesburg', 'durban', 'wild']; for (const a of keys) for (const b of keys) if (a < b) for (const w of ['grade', 'night']) assert.ok(flat(IDENTITY[a][w]).reduce((s, v, i) => s + Math.abs(v - flat(IDENTITY[b][w])[i]), 0) > .15, `${a} and ${b} look the same (${w})`);
});
test('the grade slides from one region to the next', () => {
  const out = gradeAt(IDENTITY.capetown, 1, {}); assert.deepEqual(flat(out), flat(IDENTITY.capetown.grade)); const was = out.gain[2]; gradeAt(IDENTITY.johannesburg, 1, out, .1); assert.ok(Math.abs(out.gain[2] - was) < .03, 'one step is small');
  for (let i = 0; i < 200; i++) gradeAt(IDENTITY.johannesburg, 0, out, .1); flat(out).forEach((v, i) => assert.ok(Math.abs(v - flat(IDENTITY.johannesburg.night)[i]) < 1e-3)); assert.equal(IDENTITY.capetown.grade.gain[2], 1.03, 'the record is not written to');
});
test('lamp light is the same through the window as in its tile, on both sides of a border', () => {
  const lamp = [[995, 0, 500, Math.PI / 2, 1]], a = { key: 'a', ox: 0, oz: 0, lampTex: lampMap(lamp) }, b = { key: 'b', ox: 1000, oz: 0, lampTex: lampMap([[4, 0, 500, 0, 1]]) }, w = { tiles: new Map([['a', a], ['b', b]]) }, L = new LampWindow();
  assert.equal(L.update(w, 1000, 500), true); assert.equal(L.update(w, 1003, 501), false, 'nothing to do for a step');
  for (const [x, z] of [[991, 503], [997, 499], [1005, 503], [900, 500]]) { const t = x < 1000 ? a : b, d = t.lampTex.image.data, k = (Math.floor(z / 2) * 500 + Math.floor((x - t.ox) / 2)) * 4; assert.equal(L.at(x, z), (d[k] + d[k + 1]) / 255, x + ',' + z); }
  assert.ok(L.at(997, 503) > .3 && L.at(1005, 503) > .3); assert.equal(L.at(900, 500), 0); w.tiles.delete('b'); assert.equal(L.update(w, 1000, 500), true, 'a tile that leaves takes its light along'); assert.equal(L.at(1005, 503), 0); L.dispose(); assert.equal(GROUND.uLampBox.value.z, 0);
});
test('the moon keeps its shape and loses its shine; lamps and headlights keep theirs', () => {
  for (const f of [gateSun(THREE.ShaderLib.standard.fragmentShader, 'vec3(0.)'), shadeFragment(THREE.ShaderLib.standard.fragmentShader)]) { assert.equal(f.split('uniform float uNight;').length, 2, 'declared once'); assert.equal(f.split('vec3 shineWas').length, 2, 'the store is made once'); assert.ok(f.indexOf('vec3 shineWas') < f.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), 'outside the loop, which is unrolled for every sun light'); const i = f.indexOf('shineWas = reflectedLight'), j = f.indexOf('mix( reflectedLight.directSpecular, shineWas'); assert.ok(i > f.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )') && j > i && f.indexOf('RE_Direct( directLight', i) < j, 'round the directional light only'); }
});
