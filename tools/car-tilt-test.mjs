// The car stands on the ground it is on (projects/templates/open-world/vehicle.js): its up points the way the hill's does.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Car } from '../projects/templates/open-world/vehicle.js';
const rest = (yaw, ground, secs = 2) => { const c = new Car({ physicsOnly: true }); Object.assign(c, { x: 0, z: 0, y: ground(0, 0), yaw, speed: 0 }); const w = { groundAt: ground, roadAt: () => ({ d: 0, edge: { cls: { w: 10, speed: 30 }, c: 'primary', r: {} } }), resolve: (x, z) => ({ x, z, moved: false }) }; for (let i = 0; i < secs * 60; i++) { c.update(1 / 60, 0, 0, true, w); c.x = c.z = 0; c.speed = c.lat = 0; } const m = new THREE.Object3D(); m.rotation.set(...c.lean(), 'ZXY'); const r = new THREE.Object3D(); r.rotation.y = c.yaw; r.add(m); r.updateMatrixWorld(true); return { c, up: new THREE.Vector3(0, 1, 0).transformDirection(m.matrixWorld) }; };
for (const [name, gx, gz] of [['a hill to the east', .3, 0], ['a hill to the south', 0, .3], ['a steep corner', .28, -.35]]) test(name + ', facing eight ways', () => { const n = new THREE.Vector3(-gx, 1, -gz).normalize(); for (let k = 0; k < 8; k++) { const { up } = rest(k * Math.PI / 4, (x, z) => gx * x + gz * z), off = up.angleTo(n) * 57.3; assert.ok(off < 2.5, `facing ${k * 45}: ${off.toFixed(1)} degrees off the ground`); } });
test('a wheel past the edge of a high road does not tip the car over', () => { const { c } = rest(0, x => x > .8 ? -8 : 0); assert.ok(Math.abs(c.roll) < .1 && Math.abs(c.pitch) < .1); });
