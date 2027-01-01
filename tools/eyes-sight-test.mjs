// Through the sights: whatever the hand does with the gun, the point you look through is in the middle of the view and the barrel runs along it.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { line } from '../projects/templates/open-world/eyes.js';
test('the sight is in the middle of the view and the barrel looks where you look', () => {
  for (let n = 0; n < 40; n++) {
    const r = k => Math.sin(n * 12.9 + k * 78.2), hand = new THREE.Group(), mount = new THREE.Group(), group = new THREE.Group(), cam = new THREE.PerspectiveCamera(60, 1.6, .05, 100);
    hand.position.set(r(1), 1.4 + r(2) * .2, r(3)); hand.rotation.set(r(4), r(5) * 3, r(6)); hand.scale.setScalar(1 + r(7) * .1); hand.add(mount); mount.add(group); mount.position.set(0, -.028, .004); mount.rotation.x = -Math.PI / 2; if (n % 2) group.position.set(.01, .02, .03);
    cam.position.set(r(8), 1.6, r(9)); cam.rotation.set(r(10) * .8, r(11) * 3, 0, 'YXZ'); const at = new THREE.Vector3(0, .09, .05); line(mount, group, cam, at, .25, 1); hand.updateMatrixWorld(true);
    const s = group.localToWorld(at.clone()), p = s.clone().project(cam); assert.ok(Math.hypot(p.x, p.y) < 1e-6, 'sight at ' + p.x + ', ' + p.y); assert.ok(Math.abs(s.distanceTo(cam.position) - .25) < 1e-6);
    const e = group.matrixWorld.elements, b = new THREE.Vector3(-e[8], -e[9], -e[10]).normalize(); assert.ok(b.dot(cam.getWorldDirection(new THREE.Vector3())) > .999999);
  }
});
