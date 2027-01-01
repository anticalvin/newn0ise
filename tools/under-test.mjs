import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { UnderCars, shade, SPOTS } from '../projects/templates/open-world/under.js';
test('the shade is full close by, gone far off and gone in the air', () => { assert.equal(shade(5), 1); assert.equal(shade(90), 0); assert.equal(shade(5, .6), 0); assert.ok(shade(75) > .4 && shade(75) < .6); });
test('one draw, never more than its places, and nothing drawn with no cars', () => {
  const g = new THREE.Group(), u = new UnderCars(g), p = new THREE.Vector3(1, 2, 3), q = new THREE.Quaternion(); assert.equal(g.children.length, 1);
  u.begin(); u.end(); assert.equal(u.mesh.visible, false); u.begin(); for (let i = 0; i < SPOTS + 9; i++) u.add(p, q, 1.7, 4.2, 10); assert.equal(u.add(p, q, 1.7, 4.2, 200), false); u.end(); assert.equal(u.mesh.count, SPOTS); assert.equal(u.mesh.visible, true);
  const m = new THREE.Matrix4(); u.mesh.getMatrixAt(0, m); const at = new THREE.Vector3().setFromMatrixPosition(m); assert.ok(at.y > 2.1 && at.y < 2.14); assert.equal(p.y, 2); u.dispose(); assert.equal(g.children.length, 0);
});
