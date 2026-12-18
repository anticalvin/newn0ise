// Surface shader scope: a look on some parts of an object leaves the others alone, and the protect controls reach the shader.
//   node --test tools/surface-scope-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createSurface, SURF } from '../src/surface.js';

function model() {
  const holder = new THREE.Group(), mk = (part, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color })); m.userData.modelPart = part; holder.add(m); return m; };
  const cloth = mk('body.cloth', 0xf3ecdc), eye = mk('body.eye_unit.eye', 0x111111), plus = mk('body.eye_unit.plus', 0xfff8e6);
  return { o: { id: 1, name: 'n0body', holder, surf: null }, cloth, eye, plus };
}
const on = m => m.userData.surfOnU.value;

test('dither on the cloth only: the eyes and the plus stay off, and the object says so', () => {
  const S = { objs: [] }, sf = createSurface({ THREE, S, objById: () => null }), { o, cloth, eye, plus } = model(); S.objs.push(o);
  sf.pick(o, 'dither'); sf.set(o, { parts: ['body.cloth'] });
  assert.equal(on(cloth.material), 1); assert.equal(on(eye.material), 0); assert.equal(on(plus.material), 0);
  assert.deepEqual(o.surfShared, []);
  sf.set(o, { parts: [] }); assert.equal(on(eye.material), 1, 'no parts chosen means the whole object');
  assert.deepEqual(sf.partsOf(o), ['body.cloth', 'body.eye_unit.eye', 'body.eye_unit.plus']);
});

test('parts that share a material are reported instead of silently both getting the look', () => {
  const S = { objs: [] }, sf = createSurface({ THREE, S, objById: () => null }), { o, cloth, eye } = model(); S.objs.push(o);
  eye.material = cloth.material;
  sf.pick(o, 'dither'); sf.set(o, { parts: ['body.cloth'] });
  assert.ok(o.surfShared.includes('body.cloth') && o.surfShared.includes('body.eye_unit.eye'));
});

test('grain size, highlight and shadow protection are uniforms (no recompile) and the shader has the logic', () => {
  const S = { objs: [] }, sf = createSurface({ THREE, S, objById: () => null }), { o } = model(); S.objs.push(o);
  sf.pick(o, 'dither'); sf.set(o, { sc: 2.5, hp: 0.4, sm: 0.3 });
  assert.equal(o.surfU.uSS.value, 2.5); assert.equal(o.surfU.uSHp.value, 0.4); assert.equal(o.surfU.uSSm.value, 0.3);
  const m = o.holder.children[0].material; const sh = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <dithering_fragment>' }; m.onBeforeCompile(sh, {});
  assert.match(sh.fragmentShader, /if\(uSOn<\.5\)return c;/); assert.match(sh.fragmentShader, /uSHp>0\./); assert.match(sh.fragmentShader, /uSSm>0\./); assert.ok(sh.uniforms.uSOn && sh.uniforms.uSHp);
  assert.ok(SURF.some(([id]) => id === 'dither'));
});
