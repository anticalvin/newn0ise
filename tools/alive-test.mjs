// node --test tools/alive-test.mjs : which parts of a person get skin, cloth and hair shading (src/core/alive.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { alive, partOf, ACTIVE_WORLD, SOAK } from '../src/core/alive.js';
const mesh = (m, kind) => Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), m), { userData: kind ? { kind } : {} }), skin = () => new THREE.MeshPhysicalMaterial({ sheen: .6 });
test('skin, clothes and hair; never lashes, eyes or glasses', () => { assert.equal(partOf(mesh(skin()), skin()), 'skin'); const s = new THREE.MeshStandardMaterial(); assert.equal(partOf(mesh(s, 'clothes'), s), 'cloth'); assert.equal(partOf(mesh(s, 'hair'), s), 'hair'); assert.equal(partOf(mesh(s, 'eyelashes'), s), null); const eye = new THREE.MeshPhysicalMaterial({ clearcoat: 1 }); assert.equal(partOf(mesh(eye), eye), null); });
test('added once, and what was there before still runs', () => { let ran = 0; const m = new THREE.MeshStandardMaterial(); m.onBeforeCompile = () => ran++; alive(alive(mesh(m, 'clothes'))); const sh = { uniforms: {}, fragmentShader: '#include <common>\n#include <roughnessmap_fragment>\n#include <lights_fragment_end>' }; m.onBeforeCompile(sh); assert.equal(ran, 1); assert.equal(sh.fragmentShader.split('uniform float uSoak').length, 2); assert.ok(sh.uniforms.uSoak); });

test('new city lighting is inactive outside the streamed world', () => {
  const m=new THREE.MeshStandardMaterial(); alive(mesh(m,'clothes'));
  const sh={uniforms:{},fragmentShader:'#include <common>\n#include <roughnessmap_fragment>\n#include <lights_fragment_end>'};
  m.onBeforeCompile(sh); assert.equal(ACTIVE_WORLD.value,0); assert.equal(SOAK.value,0);
  assert.equal(sh.uniforms.uAliveWorld,ACTIVE_WORLD); assert.match(sh.fragmentShader,/if\(uAliveWorld>\.5\)/);
});
