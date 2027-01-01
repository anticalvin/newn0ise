// A driver in traffic looks the same and costs four draws, not twenty-one.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { buildCarModel } from '../src/core/carmodel.js'; import { seatedDriver } from '../projects/templates/open-world/vehicle-occupants.js';
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || x) * (h || y)) }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
globalThis.document ||= { createElement: () => ({ getContext: () => ctx, width: 1, height: 1, style: {} }) };
test('a seated driver is one draw for each material, with every triangle kept', () => {
  const car = buildCarModel('saloon'), d = seatedDriver(car, 'a1'); assert.ok(d, 'a driver'); let draws = 0, tris = 0; const mats = new Set(); d.traverse(o => { if (o.isMesh) { draws++; tris += o.geometry.index.count / 3; mats.add(o.material); } });
  assert.equal(draws, 4); assert.equal(mats.size, 4); assert.ok(tris > 1500, tris + ' triangles'); const b = new THREE.Box3().setFromObject(d), s = b.getSize(new THREE.Vector3()); assert.ok(s.y > .5 && s.y < 1.3 && s.x < .8, s.toArray().join());
});
