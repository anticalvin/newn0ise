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
globalThis.document ??= { createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {} }) }) };
const { buildCarModel } = await import('../src/core/carmodel.js'); const { Box3 } = await import('three');
test('the engine tray stays under the bonnet of every vehicle, however short its nose', () => { for (const id in VEHICLES) { const m = buildCarModel(id), t = m.root.getObjectByName('engine tray'); m.root.updateMatrixWorld(true); const b = new Box3().setFromObject(t); assert(b.max.z < VEHICLES[id].L / 2 && b.max.z > b.min.z, id + ' ' + b.max.z); m.dispose(); } });
test('the bakkie tailgate folds down behind the bed and takes its lamps along', () => { const m = buildCarModel('bakkie'), g = m.trunk.pivot.children[0], n = g.children.length; assert(n >= 3, n); m.togglePanel(2); for (let i = 0; i < 90; i++) m.update(1 / 60); m.root.updateMatrixWorld(true); const b = new Box3().setFromObject(g); assert(b.min.z < -VEHICLES.bakkie.L / 2 - .3, b.min.z); assert(b.max.y < .1, b.max.y); });
test('the sports coupe is low, has two doors with one handle each, and its side vent clears the door', () => { const p = VEHICLES.sports, box = [], g = trafficGeometry('sports'); modernSkin(p, 'sports').fittings((w, h, d, x, y, z, c, ry, role) => box.push({ w, h, d, x, y, z, c, role })); g.computeBoundingBox(); assert(g.boundingBox.max.y < 1.32); assert.equal(box.filter(b => b.h === .024 && b.d === .17).length, 2); const d = modernDoor(p, 'sports'), v = box.filter(b => b.h === .1 && b.d === .34); assert.equal(v.length, 2); for (const b of v) { assert(b.z + b.d / 2 < d.z0); assert(b.z - b.d / 2 > -p.wb / 2 + p.wr - .06); } });
