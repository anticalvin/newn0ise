// Skipping what stands still must never change where anything is. node tools/stillmatrix-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
const P = THREE.Object3D.prototype, plain = { updateMatrixWorld: P.updateMatrixWorld, updateWorldMatrix: P.updateWorldMatrix };
await import('../src/core/stillmatrix.js'); const quick = { updateMatrixWorld: P.updateMatrixWorld, updateWorldMatrix: P.updateWorldMatrix };
const as = (w, f) => { Object.assign(P, w); try { return f(); } finally { Object.assign(P, quick); } };
let seed = 7; const R = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296, pick = l => l[Math.floor(R() * l.length)];
const same = (a, b, say) => a.forEach((o, i) => { for (let k = 0; k < 16; k++) assert.ok(Math.abs(o.matrixWorld.elements[k] - b[i].matrixWorld.elements[k]) < 1e-9, say + ' object ' + i); });
test('the same places as three itself, whatever is done to the tree', () => {
  const make = () => { const l = [new THREE.Scene()]; for (let i = 1; i < 90; i++) l.push(i % 9 ? new THREE.Object3D() : new THREE.Bone()); return l; }, A = make(), B = make(), both = f => { f(A); f(B); };
  for (let i = 1; i < 90; i++) { const p = Math.floor(R() * i); both(l => l[p].add(l[i])); }
  for (let step = 0; step < 4000; step++) {
    const i = 1 + Math.floor(R() * 89), j = 1 + Math.floor(R() * 89), a = R() * 9, b = R() * 6, what = Math.floor(R() * 11);
    if (what < 2) both(l => l[i].position.set(a, b, -a)); else if (what === 2) both(l => l[i].rotation.set(a, b, 0)); else if (what === 3) both(l => l[i].scale.setScalar(.5 + b / 6));
    else if (what === 4) { let u = A[j], loop = false; while (u) { if (u === A[i]) loop = true; u = u.parent; } if (!loop) both(l => l[j].add(l[i])); }
    else if (what === 5) { as(quick, () => A[i].updateWorldMatrix(true, false)); as(plain, () => B[i].updateWorldMatrix(true, false)); }
    else if (what === 6) { as(quick, () => A[i].updateMatrixWorld(true)); as(plain, () => B[i].updateMatrixWorld(true)); }
    else if (what === 7) both(l => l[i].matrix.makeRotationFromQuaternion(l[i].quaternion));   // borrowed as scratch, as debris does
    else if (what === 8) both(l => { l[i].visible = !l[i].visible; }); else if (what === 9) both(l => l[i].updateMatrix());
    else { as(quick, () => A[0].updateMatrixWorld()); as(plain, () => B[0].updateMatrixWorld()); same(A, B, 'step ' + step); }
  }
});
test('nothing is worked out for a street that stands still', () => { const s = new THREE.Scene(); for (let i = 0; i < 500; i++) { const g = new THREE.Group(); g.position.x = i; g.add(new THREE.Object3D()); s.add(g); } s.updateMatrixWorld(); let n = 0; const M = THREE.Matrix4.prototype, was = M.multiplyMatrices; M.multiplyMatrices = function (...a) { n++; return was.apply(this, a); }; s.updateMatrixWorld(); assert.equal(n, 0); s.children[3].position.y = 1; s.updateMatrixWorld(); M.multiplyMatrices = was; assert.equal(n, 2, 'only the one that moved, and what hangs on it'); });
