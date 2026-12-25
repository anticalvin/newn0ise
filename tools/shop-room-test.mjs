// The shop you stand in is a room, not a block: shots and eyes cross it, its walls and shelves stop them: node tools/shop-room-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sightline } from '../projects/templates/open-world/police.js';
const src = fs.readFileSync('projects/templates/open-world/manager.js', 'utf8');
const cut = n => { const i = src.indexOf('\n  ' + n + '('), j = src.indexOf('\n', i + 1); return src.slice(i + 3, j); };
const W = new (Function(`return class{${cut('solidAt')}\n${cut('shopWalls')}\n${cut('inStore')}}`)());
Object.assign(W, { home: null, storeActive: true, store: { id: 7 }, storeFrame: { cx: 100, cz: 50, yaw: 0, w: 10, d: 12, y: 3 }, origin: { x: 100, z: 50 }, sim: { time: 1 }, walker: { x: 100, z: 50 }, bi: { inside: (x, z) => Math.abs(x - 100) < 6 && Math.abs(z - 50) < 7 ? { id: 7 } : x > 140 ? { id: 9 } : null }, storeBoxes: () => [{ c: [0, 1, 2], h: [2, 1, .3], q: [0, 0, 0, 1] }, { nothing: 1 }] });
test('open inside the shop, solid everywhere else', () => { assert.equal(W.solidAt(101, 51), null); assert.equal(W.solidAt(150, 50).id, 9); W.storeActive = false; assert.equal(W.solidAt(101, 51).id, 7); W.storeActive = true; });
test('shelves are given in region metres, and none from far away', () => { const l = W.shopWalls(100, 50, 5); assert.equal(l.length, 1); assert.deepEqual(l[0].c, [100, 1, 52]); assert.equal(W.shopWalls(400, 50, 5).length, 0); });
test('your own flat is not a block, a house you walked into is left to its own walls', () => { W.storeActive = false; W.home = {}; assert.equal(W.solidAt(101, 51), null); W.home = { visit: true }; assert.equal(W.solidAt(101, 51).id, 7); W.home = null; W.storeActive = true; });
test('an officer in the shop sees you across it', () => { assert.equal(sightline(W, 97, 47, 103, 53), true); W.storeActive = false; assert.equal(sightline(W, 97, 47, 103, 53), false); });
import { eats, sells } from '../projects/templates/open-world/shopfolk.js';
test('a shop sells what the map says it sells, and a chicken shop is not a clothes shop', () => { assert.equal(sells('clothes'), 'clothes'); assert.equal(sells('supermarket'), 'food'); assert.equal(sells('shop', 'Town Hardware'), 'tools'); assert.equal(sells('shop', 'shop'), ''); assert.equal(eats('', 'KFC'), 'restaurant'); assert.equal(eats('cafe'), 'cafe'); assert.equal(eats('', 'shop'), null); });
