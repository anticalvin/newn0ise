// The body flank must have a real opening where the door panel sits, so opening the door never reveals a second closed door.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VEHICLES, GROUND, doorRect, cutDoorOpenings } from '../src/core/carmodel.js';

for (const [name, p] of Object.entries(VEHICLES)) test(`${name}: flank has no surface inside the door opening, and the opening clears the wheel arch and the belt line`, () => {
  const r = doorRect(p); assert.ok(r.z0 >= -p.wb / 2 + p.wr + 0.1, 'opening starts after the rear arch'); assert.ok(r.z1 <= p.wb / 2 - p.wr - 0.1, 'opening ends before the front arch'); assert.ok(r.y1 < p.belt - 0.1 && r.y1 > r.y0 + 0.2, 'sane height'); assert.ok(r.z1 > r.z0 + 0.6, 'sane width');
  // a synthetic flank cap on the +x and -x sides covering the whole cabin, as two big triangles each (what an extruded profile gives)
  const v = [], n = [], uv = [], W = p.W / 2, quad = (x, nx) => { const a = [x, GROUND + 0.3, -2.4], b = [x, GROUND + 0.3, 2.4], c = [x, GROUND + p.belt, 2.4], d = [x, GROUND + p.belt, -2.4]; for (const t of [[a, b, c], [a, c, d]]) for (const q of t) { v.push(...q); n.push(nx, 0, 0); uv.push(q[2], q[1]); } };
  quad(W, 1); quad(-W, -1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const cut = cutDoorOpenings(g, p, r), pos = cut.attributes.position; let inside = 0, area = 0, total = 0;
  for (let i = 0; i < pos.count; i += 3) { const [A, B, C] = [0, 1, 2].map(k => new THREE.Vector3(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k))), cz = (A.z + B.z + C.z) / 3, cy = (A.y + B.y + C.y) / 3; area += new THREE.Triangle(A, B, C).getArea(); if (cz > r.z0 + 1e-3 && cz < r.z1 - 1e-3 && cy > r.y0 + GROUND + 1e-3 && cy < r.y1 + GROUND - 1e-3) inside++; }
  assert.equal(inside, 0, 'triangle centroids inside the opening'); total = 2 * 4.8 * (p.belt - 0.3);
  assert.ok(Math.abs((total - area) - 2 * (r.z1 - r.z0) * (r.y1 - r.y0)) < 1e-3, 'removed area equals the opening (both sides), nothing else lost');
});
