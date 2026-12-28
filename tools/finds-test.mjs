// What is hidden out in the country, who is wearing what, and which animals live where: node tools/finds-test.mjs
import { addSeparates } from '../src/separates.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { findIn, spotOf, haul, KINDS, CLASSICS, CELL } from '../projects/templates/open-world/finds.js';
import { GOODS } from '../projects/templates/open-world/goods.js';
import { readFileSync, existsSync } from 'node:fs';
import { lookOf, HATS, BAGS, CAST, tagOf } from '../projects/templates/open-world/looks.js';
import { habitat, SPECIES } from '../projects/templates/open-world/fauna.js';
import { trafficGeometry, VEHICLES } from '../src/core/carmodel.js';
import { VEHICLE_CLASSES, TRAFFIC_MIX } from '../src/core/vehclasses.js';

const grid = city => { const l = []; for (let a = -1150; a < -1100; a++) for (let b = 600; b < 660; b++) { const f = findIn(a, b, city); if (f) l.push(f); } return l; };
test('the country hides more than the city, every kind turns up, and the same patch always hides the same thing', () => {
  const c = grid(false), t = grid(true); assert.ok(c.length > 1500 && c.length < 2200, String(c.length)); assert.ok(t.length < c.length * .7); for (const k in KINDS) assert.ok(c.filter(f => f.kind === k).length > 100, k); assert.ok(!t.some(f => f.kind === 'plane' || f.kind === 'claim'));
  assert.deepEqual(findIn(-1130, 620), findIn(-1130, 620));
});
test('every spot to try is inside its own patch', () => { for (const f of grid(false).slice(0, 200)) for (let i = 0; i < 10; i++) { const s = spotOf(f, i); assert.equal(Math.floor(s.lat / CELL), f.a); assert.equal(Math.floor(s.lon / CELL), f.b); } });
test('a country strongbox is a big haul, everything in a find is a real thing, and every classic is a car a mechanic can price', () => {
  let top = 0; const cars = new Set(); for (const f of grid(false)) { const q = haul(f); for (const g of q.goods) assert.ok(GOODS[g], g); if (f.kind === 'box') { assert.ok(q.cash >= 9000); top = Math.max(top, q.cash); } assert.ok(q.cash || q.goods.length || q.car); if (q.car) cars.add(q.car); } assert.ok(top > 60000); assert.deepEqual([...cars].sort(), [...CLASSICS].sort());
});
test('the old cars stand on the road, fit their length, and never drive past as ordinary traffic', () => {
  for (const id of CLASSICS) { const c = VEHICLE_CLASSES[id], p = VEHICLES[c.model], g = trafficGeometry(c.model); g.computeBoundingBox(); const b = g.boundingBox; assert.ok(Math.abs(b.min.y) < .03, id + ' floor ' + b.min.y); assert.ok(Math.abs(b.max.y - p.H) < .12, id + ' roof ' + b.max.y); assert.ok(b.max.z - b.min.z < p.L + .35, id); for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(id); assert.ok(!TRAFFIC_MIX.some(m => m[0] === id)); }
});
test('people differ: heights, hats and bags, and somebody who sleeps outside never looks like a commuter', () => {
  const L = Array.from({ length: 600 }, (_, i) => lookOf('p' + i)), n = f => L.filter(f).length; assert.ok(Math.max(...L.map(l => l.tall)) - Math.min(...L.map(l => l.tall)) > .14); assert.ok(n(l => l.hat) > 120 && n(l => l.hat) < 420); assert.ok(n(l => l.bag) > 100); for (const l of L) { assert.ok(!l.hat || HATS.includes(l.hat)); assert.ok(!l.bag || BAGS.includes(l.bag)); assert.ok(!l.blanket && !l.vest); }
  for (let i = 0; i < 80; i++) { const l = lookOf('r' + i, { rough: true }); assert.ok(l.hat); assert.ok(!l.vest); }
});
test('every animal named for a place exists', () => { for (const lat of [-33.9, -30, -26, -24.5, -28]) for (const lon of [18.4, 22, 26, 29, 31.6]) for (const coast of [true, false]) for (const city of [true, false]) for (const region of ['capetown', 'durban', 'johannesburg', null]) for (const h of [3, 200]) for (const id of habitat({ lat, lon, h, city, region, coast })) assert.ok(SPECIES[id], id); });
test('every garment the cast wears is in the wardrobe, in the right place, and each special kind of person has somebody to be', () => {
  const lib = addSeparates(JSON.parse(readFileSync(new URL('../assets/human/library.json', import.meta.url)))), kinds = new Map(lib.clothes.map(c => [c.id, c.slot || c.kind])), hair = new Set(lib.hair.map(h => h.id || h)); const skip = ['sex', 'tag', 'years', 'build', 'dyes', 'also', 'styled'];
  for (const p of CAST) for (const [k, v] of Object.entries(p)) { if (skip.includes(k)) continue; if (k === 'hair') assert.ok(hair.has(v[0]) || existsSync(new URL('../assets/human/a/' + v[0] + '.json', import.meta.url)), v[0]); else assert.ok(kinds.has(v[0]) && [k, 'clothes'].includes(kinds.get(v[0])), k + ' ' + v[0]); }
  assert.ok(CAST.filter(p => !p.tag).length >= 14); assert.ok(CAST.filter(p => p.also === 'crew').length >= 4); for (const t of ['rough', 'work', 'law']) assert.ok(CAST.filter(p => p.tag === t).length >= 2); assert.equal(tagOf({ kind: 'rough' }), 'rough'); assert.equal(tagOf(null), null);
});
