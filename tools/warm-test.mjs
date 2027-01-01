// Shaders before sight: the parts of src/core/warm.js that need no graphics card.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Warm, variant, pictures } from '../src/core/warm.js';

const prog = () => { const p = { ok: false, read: 0, isReady: () => p.ok, getUniforms: () => { p.read++; }, getAttributes() {} }; return p; };
function world() {
  const scene = new THREE.Scene(), props = new Map(), get = o => { if (!props.has(o)) props.set(o, {}); return props.get(o); }, sent = [], built = [];
  const renderer = { isWebGLRenderer: true, properties: { get }, getContext: () => ({ getExtension: () => ({}) }), getRenderTarget: () => null, setRenderTarget() {}, initTexture: t => { sent.push(t); get(t).__version = t.version; },
    compile: s => s.traverse(o => { for (const m of [].concat(o.material)) { const q = get(m); if (!q.currentProgram) { q.currentProgram = m.userData.p ||= prog(); built.push(m); } } }) };
  const a = { renderer, scene, camera: new THREE.PerspectiveCamera(), geo: { ready: true } }, w = new Warm(a); assert.ok(w.start()); return { a, w, scene, sent, built };
}
const box = m => new THREE.Mesh(new THREE.BoxGeometry(), m || new THREE.MeshBasicMaterial());

test('a new thing is held back until its shader is ready, then shown once', () => {
  const { w, scene } = world(), m = box(); scene.add(m); w.update(); assert.equal(m.layers.mask, 0); w.update(); assert.equal(m.layers.mask, 0);
  m.material.userData.p.ok = true; w.update(); assert.equal(m.layers.mask, 1); assert.equal(m.material.userData.p.read, 1); w.stop();
});
test('a second thing with a known material is never held back', () => {
  const { w, scene } = world(), m = box(); scene.add(m); w.update(); m.material.userData.p.ok = true; w.update(); const n = box(m.material); scene.add(n); w.update(); assert.equal(n.layers.mask, 1); w.stop();
});
test('only a few are built at once, and the rest still get their turn', () => {
  const { w, scene, built } = world(), all = [...Array(12)].map(() => box()); scene.add(...all); w.update(); assert.ok(built.length <= 4, built.length + ' at once'); assert.ok(all.every(m => m.layers.mask === 0));
  for (let i = 0; i < 20; i++) { built.forEach(m => { m.userData.p.ok = true; }); w.update(); } assert.equal(built.length, 12); assert.ok(all.every(m => m.layers.mask === 1)); w.stop();
});
test('pictures go one a frame', () => {
  const { w, scene, sent } = world(), tex = () => { const t = new THREE.DataTexture(new Uint8Array(4 * 256 * 256), 256, 256); t.needsUpdate = true; return t; }, m = box(new THREE.MeshStandardMaterial({ map: tex(), normalMap: tex(), roughnessMap: tex() })); scene.add(m); w.update(); m.material.userData.p.ok = true;
  const counts = []; for (let i = 0; i < 5; i++) { const n = sent.length; w.update(); counts.push(sent.length - n); } assert.ok(counts.every(n => n <= 1), counts.join()); assert.equal(sent.length, 3); assert.equal(m.layers.mask, 1); w.stop();
});
test('a shader that never comes does not hide a thing for ever', () => {
  const { w, scene } = world(), m = box(), real = performance.now; scene.add(m); w.update(); try { const t = real.call(performance); performance.now = () => t + 5000; w.update(); assert.equal(m.layers.mask, 0, 'drawn before its program is ready, which stops the game'); performance.now = () => t + 9000; w.update(); } finally { performance.now = real; } assert.equal(m.layers.mask, 1); assert.equal(w.stats.late, 1); w.stop();
});
test('stopping shows everything that was waiting', () => { const { w, scene } = world(), all = [...Array(9)].map(() => box()); scene.add(...all); w.update(); w.stop(); assert.ok(all.every(m => m.layers.mask === 1)); });
test('a look can be made ready before it is worn', async () => { const { w } = world(), g = new THREE.Group(), m = box(); g.add(m); let done = false; const p = w.prepare(g).then(() => { done = true; }); w.update(); await null; assert.equal(done, false); m.material.userData.p.ok = true; w.update(); await p; assert.ok(done); assert.equal(m.layers.mask, 1); w.stop(); });
test('what changes the shader changes the variant', () => { const m = new THREE.MeshBasicMaterial(), g = new THREE.BoxGeometry(), a = new THREE.Mesh(g, m), b = new THREE.InstancedMesh(g, m, 2), c = new THREE.InstancedMesh(g, m, 2); c.setColorAt(0, new THREE.Color()); assert.equal(new Set([a, b, c].map(variant)).size, 3); assert.equal(pictures([m], () => false).length, 0); });
test('a person is seen when every part is ready, never a body without its clothes', () => {
  const { w, scene } = world(), g = new THREE.Group(), skin = box(), shirt = box(), old = box(); scene.add(old); w.update(); old.material.userData.p.ok = true; w.update(); g.userData.whole = true; const shoe = box(old.material); g.add(skin, shirt, shoe); scene.add(g);
  w.update(); assert.ok([skin, shirt, shoe].every(m => m.layers.mask === 0)); skin.material.userData.p.ok = true; w.update(); w.update(); assert.ok([skin, shirt, shoe].every(m => m.layers.mask === 0), 'half dressed');
  shirt.material.userData.p.ok = true; w.update(); assert.ok([skin, shirt, shoe].every(m => m.layers.mask === 1)); assert.equal(w.wait.length, 0); w.stop();
});
