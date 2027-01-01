// Joining a car's still parts must change how many draws it takes and nothing you can see or break.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || x) * (h || y)) }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
globalThis.document ||= { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }) };
const { buildCarModel } = await import('../src/core/carmodel.js'), { VEHICLE_CLASSES } = await import('../src/core/vehclasses.js');
const MODELS = [...new Set(Object.values(VEHICLE_CLASSES).map(c => c.model))];
/* every corner of every triangle, by colour: sums that do not depend on which mesh holds it */
function sum(root) { root.updateMatrixWorld(true); const by = {}, v = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3(); let draws = 0;
  root.traverse(o => { if (!o.isMesh) return; draws++; const g = o.geometry, ix = g.index, c = ix ? ix.count : g.attributes.position.count, k = [].concat(o.material)[0].color.getHexString() + o.castShadow, s = by[k] ||= [0, 0, 0, 0, 0, 0, 0, 0]; N.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < c; i++) { const j = ix ? ix.getX(i) : i; v.fromBufferAttribute(g.attributes.position, j).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(g.attributes.normal, j).applyMatrix3(N).normalize(); [1, v.x, v.y, v.z, v.lengthSq(), n.x, n.y, n.z].forEach((q, e) => s[e] += q); } });
  return { by, draws }; }
const same = (a, b, what) => { assert.deepEqual(Object.keys(a.by).sort(), Object.keys(b.by).sort(), what); for (const k in a.by) a.by[k].forEach((q, i) => assert.ok(Math.abs(q - b.by[k][i]) < 1e-2 * Math.max(1, Math.sqrt(a.by[k][0])), `${what} ${k} [${i}] ${q} ${b.by[k][i]}`)); };
for (const p of MODELS) test(p + ' looks the same with fewer draws, shut and open', () => {
  const a = buildCarModel(p, '#4477aa', false), b = buildCarModel(p, '#4477aa'), A = sum(a.root), B = sum(b.root); same(A, B, p); assert.ok(B.draws < A.draws * .8, `${A.draws} to ${B.draws}`);
  for (const m of [a, b]) { m.trunk.target = 1; m.doors.forEach((d, i) => m.setDoor(i, true)); m.update(10); m.hood.pivot.rotation.x = -.7; m.wheels.forEach(w => { w.tyre.rotation.x = w.rim.rotation.x = 1; w.pivot.rotation.y = .3; }); } same(sum(a.root), sum(b.root), p + ' open');
});
test('what other code takes hold of is still there', () => { for (const p of MODELS) { const a = buildCarModel(p, '#4477aa', false), b = buildCarModel(p, '#4477aa'), parts = m => { const r = []; m.root.traverse(o => o.userData.part && r.push(o.userData.part + o.name)); return r.sort(); }; assert.deepEqual(parts(a), parts(b)); for (const m of [...b.dentMeshes, ...b.glassMeshes]) { let o = m; while (o.parent) o = o.parent; assert.equal(o, b.root, p); } for (const w of b.wheels) { assert.equal(w.pivot.children[0], w.tyre); assert.equal(w.pivot.children[1], w.rim); } } });
