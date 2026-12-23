// The saloon and the police car share one curved body: node tools/saloon-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLES, trafficGeometry } from '../src/core/carmodel.js';
import { modernSkin, modernDoor } from '../src/core/carmodern.js';
for (const id of ['saloon', 'police']) test(id + ': four round lamps, everything on the car, and a door that takes its own trim with it', () => {
  const p = VEHICLES[id], s = modernSkin(p, p.modern), box = []; s.fittings((w, h, d, x, y, z, c, ry, role) => box.push({ w, h, d, x, y, z, c, role })); assert.equal(p.modern, 'saloon');
  assert.equal(box.filter(b => b.role === 'round' && b.c === 0xf1f3ea).length, 4);
  for (const b of box) assert(Math.abs(b.z) < p.L / 2 + .1 && Math.abs(b.x) < p.W / 2 + .15 && b.y > .3 && b.y < p.H + .2, JSON.stringify(b));
  const d = modernDoor(p, 'saloon'); for (const b of box.filter(b => b.role === 'door')) assert(b.z - b.d / 2 > d.z0 - .01 && b.z + b.d / 2 < d.z1 + .01); assert(box.some(b => b.role === 'door' && b.h < .06 && b.d > .5));
  assert.equal(box.some(b => b.c === 0x17407f), id === 'police'); const g = trafficGeometry(id); g.computeBoundingBox(); assert(Math.abs(g.boundingBox.min.y) < .02); for (const v of g.attributes.position.array) assert(Number.isFinite(v));
});
