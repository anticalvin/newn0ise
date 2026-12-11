// adoptLooseParts: an eye mesh and an arm mesh that hang off the scene root must end up under bones, at the same place in the world.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { adoptLooseParts } from '../src/core/rigimport.js';
const bone = (n, x, y, z, p) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); p && p.add(b); return b; };
const scene = new THREE.Group(), hips = bone('hips', 0, 1, 0, scene), spine = bone('spine', 0, 0.2, 0, hips), chest = bone('chest', 0, 0.2, 0, spine), head = bone('head', 0, 0.45, 0, chest);
const uaL = bone('ua', 0.2, 0.3, 0, chest), laL = bone('la', 0, -0.3, 0, uaL), hL = bone('h', 0, -0.3, 0, laL), fL = bone('fl', 0.1, -1, 0, hips), fR = bone('fr', -0.1, -1, 0, hips);
const mesh = (n, x, y, z, s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s)); m.name = n; m.position.set(x, y, z); scene.add(m); return m; };
const eye = mesh('Eye_L', 0.03, 1.9, 0.1, 0.03), arm = mesh('Sleeve', 0.2, 1.8, 0, 0.12), body = mesh('Body', 0, 1.2, 0, 1.6);
scene.updateMatrixWorld(true); const before = [eye, arm].map(m => m.getWorldPosition(new THREE.Vector3()).toArray());
const out = adoptLooseParts(scene, { hips, spine, chest, head, 'upArm.L': uaL, 'lowArm.L': laL, 'hand.L': hL, 'foot.L': fL, 'foot.R': fR }, 1.7);
assert.equal(eye.parent, head); assert.equal(arm.parent, uaL); assert.equal(body.parent, scene, 'a figure-sized rigid mesh stays put');
head.rotation.x = 0.5; uaL.rotation.z = 1; scene.updateMatrixWorld(true);
assert.notDeepEqual(eye.getWorldPosition(new THREE.Vector3()).toArray(), before[0], 'the eye now follows the head');
assert.notDeepEqual(arm.getWorldPosition(new THREE.Vector3()).toArray(), before[1], 'the arm part follows the arm');
head.rotation.x = 0; uaL.rotation.z = 0; scene.updateMatrixWorld(true);
before.forEach((b, i) => assert.ok(new THREE.Vector3(...b).distanceTo([eye, arm][i].getWorldPosition(new THREE.Vector3())) < 1e-6, 'world position kept'));
console.log('rigloose ok', out);
