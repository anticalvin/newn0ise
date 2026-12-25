// One person, one skeleton: garments over the same bones share it, a garment with another rest pose keeps its own: node tools/skeleton-share-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { shareSkeletons } from '../src/core/rigimport.js';
const body = () => {
  const root = new THREE.Group(), a = new THREE.Bone(), b = new THREE.Bone(); b.position.y = 1; a.add(b); root.add(a); root.updateMatrixWorld(true);
  const mesh = off => { const g = new THREE.BoxGeometry(), n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(.25), 4)); const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()), k = new THREE.Skeleton([a, b]); if (off) k.boneInverses[1].elements[13] += off; m.bind(k, new THREE.Matrix4()); root.add(m); return m; };
  mesh(0); mesh(0); mesh(0); mesh(.2); return root;
};
test('garments over the same bones share one skeleton after a clone, and still follow the bones', () => {
  const c = clone(body()), M = []; c.traverse(m => m.isSkinnedMesh && M.push(m)); assert.equal(new Set(M.map(m => m.skeleton)).size, 4); assert.equal(shareSkeletons(c), 2); assert.equal(new Set(M.map(m => m.skeleton)).size, 2);
  assert.notEqual(M[3].skeleton, M[0].skeleton, 'another rest pose keeps its own'); const bones = []; c.traverse(b => b.isBone && bones.push(b)); assert.ok(M.every(m => m.skeleton.bones[1] === bones[1]), 'bones of this person, not of the template');
  const p = new THREE.Vector3(); bones[1].position.y = 3; c.updateMatrixWorld(true); M[0].skeleton.update(); const e = M[2].skeleton.boneMatrices; assert.ok(Math.abs(e[16 + 13] - 2) < 1e-6); void p;
});
