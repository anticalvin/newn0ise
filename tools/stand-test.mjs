// Parked cars and traffic stand on the hill they are on (projects/templates/open-world/stand.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { lie, turn, BASE, TRACK } from '../projects/templates/open-world/stand.js';
const wheels = (H, yaw) => { const p = lie(H, 0, 0, yaw), q = new THREE.Quaternion(...turn(yaw, p.f, p.r)), out = []; for (const f of [BASE, -BASE]) for (const r of [TRACK, -TRACK]) { const v = new THREE.Vector3(r, 0, f).applyQuaternion(q); out.push(p.y + v.y - H(v.x, v.z)); } return { out, q, p }; };
for (const [name, gx, gz] of [['flat', 0, 0], ['a hill to the east', .28, 0], ['a hill to the south', 0, .3], ['a steep corner', .2, -.26]]) test(name + ': all four wheels touch, whichever way it faces', () => { const H = (x, z) => 5 + gx * x + gz * z, n = new THREE.Vector3(-gx, 1, -gz).normalize(); for (let k = 0; k < 12; k++) { const { out, q } = wheels(H, k * Math.PI / 6); for (const g of out) assert.ok(Math.abs(g) < .03, 'gap ' + g); assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(q).angleTo(n) < .03); const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q); assert.ok(Math.abs(Math.sin(Math.atan2(fwd.x, fwd.z) - k * Math.PI / 6)) < .05, 'still faces the same way'); assert.ok(Math.abs(q.length() - 1) < 1e-6); } });
test('a drop beside it does not tip it over', () => { const { p } = wheels(x => x > .5 ? -9 : 0, 0); assert.equal(p.f, 0); assert.equal(p.r, 0); assert.equal(p.y, 0); });
