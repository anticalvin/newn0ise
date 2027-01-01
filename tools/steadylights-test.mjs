import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { SteadyLights, patchDarkLights } from '../src/core/steadylights.js'; import { patchSunShadows } from '../src/core/sunshadow.js';
const count = s => { const n = { PointLight: 0, SpotLight: 0 }; s.traverseVisible(o => { if (o.type in n) n[o.type]++; }); return n; };
test('hiding, showing, adding back and removing lights never changes how many there are', () => {
  const s = new THREE.Scene(), car = new THREE.Group(), fx = new THREE.Group(), flash = new THREE.PointLight(); car.add(new THREE.SpotLight()); s.add(car, new THREE.PointLight()); const k = new SteadyLights(s); fx.add(flash); s.add(fx); k.update('world'); const was = count(s); assert.deepEqual(was, { PointLight: 2, SpotLight: 1 });
  for (const f of [() => car.visible = false, () => flash.visible = false, () => s.remove(fx), () => s.add(fx), () => car.visible = true, () => flash.visible = true]) { f(); k.update('world'); assert.deepEqual(count(s), was); } assert.equal(k.raised, 0);
});
test('a light hidden at the start already has its place', () => { const s = new THREE.Scene(), car = new THREE.Group(); car.add(new THREE.SpotLight()); car.visible = false; s.add(car); const k = new SteadyLights(s); k.update(); assert.equal(count(s).SpotLight, 1); car.visible = true; k.update(); assert.equal(count(s).SpotLight, 1); assert.equal(k.raised, 0); });
test('another place starts again with its own number', () => { const s = new THREE.Scene(), g = new THREE.Group(); for (let i = 0; i < 8; i++) g.add(new THREE.PointLight()); s.add(g); const k = new SteadyLights(s); k.update('a'); s.remove(g); k.update('a'); assert.equal(count(s).PointLight, 8); k.update('b'); assert.equal(count(s).PointLight, 0); });
test('the light loops skip lights that give nothing, once, with or without the sun patch', () => {
  for (const order of [[patchDarkLights, patchSunShadows], [patchSunShadows, patchDarkLights]]) { const c = { lights_fragment_begin: THREE.ShaderChunk.lights_fragment_begin }; for (const f of order) assert.equal(f(c), true); const one = c.lights_fragment_begin; patchDarkLights(c); assert.equal(c.lights_fragment_begin, one); for (const kind of ['POINT', 'SPOT']) { const a = one.indexOf(`NUM_${kind}_LIGHTS > 0 ) && defined( RE_Direct )`), b = one.indexOf('unroll_loop_end', a); assert.match(one.slice(a, b), /> 0\. \) RE_Direct/); } }
});
test('a lamp that starts or stops throwing a shadow changes neither number', () => {
  const s = new THREE.Scene(), a = new THREE.SpotLight(), b = new THREE.SpotLight(); s.add(a, b); const k = new SteadyLights(s), n = () => { let all = 0, cast = 0; s.traverseVisible(o => { if (o.isSpotLight) { all++; cast += o.castShadow; } }); return [all, cast].join(); }; k.update('w', { SpotLight: 2, SpotShadow: 1 }); const was = n(); assert.equal(was, '3,1');
  for (const f of [() => a.castShadow = true, () => { a.castShadow = false; b.castShadow = true; }, () => b.castShadow = false]) { f(); k.update('w'); assert.equal(n(), was); } assert.equal(k.raised, 0);
});
