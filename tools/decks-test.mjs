// Which road is under the wheels (projects/templates/open-world/decks.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Decks, level } from '../projects/templates/open-world/decks.js';
const slab = (d, id, x0, z0, x1, z1, y, y1 = y) => d.add({ p: [x0, y, z0, x1, y1, z0, x0, y, z1, x1, y1, z1], i: [0, 1, 2, 2, 1, 3] }, 0, { id }), one = (d, x, z, g, l, w) => level([[d, x, z]], g, l, w);
test('the road you are on wins over a low one under it, whichever was stored first', () => { for (const o of [0, 1]) { const d = new Decks(), A = () => slab(d, 1, 0, 0, 40, 10, 8), B = () => slab(d, 2, 0, 0, 40, 10, .5); o ? (A(), B()) : (B(), A()); assert.equal(one(d, 20, 5, 0, 8), 8); assert.equal(one(d, 20, 5, 0, .5), .5); assert.equal(one(d, 20, 5, 0, 0), .5); } });
test('a sliver with no road drawn in it does not drop you', () => { const d = new Decks(); slab(d, 1, 0, 0, 20, 10, 8); slab(d, 2, 21.2, 0, 40, 10, 8); assert.equal(one(d, 20.6, 5, 0, 8), 8); assert.equal(one(d, 60, 5, 0, 8), 0); });
test('a road that ends in the next square still carries you over the border', () => { const a = new Decks(), b = new Decks(); slab(a, 1, 960, 0, 1000, 10, 8); slab(b, 1, 3, 0, 40, 10, 8); assert.equal(level([[b, 1, 5], [a, 1001, 5]], 0, 8), 8); });
test('two roads that part: actual lower and upper direct contact remain independent', () => {
 const d=new Decks();slab(d,1,0,0,100,10,8,8);slab(d,2,0,0,100,10,8,14);
 for(const way of [1,2]){let y=8,prefer=way;for(let x=0;x<100;x+=.5){const hit={candidate:way};y=level([[d,x,5]],0,y,undefined,prefer,hit);prefer=hit.way;assert.equal(prefer,way);}if(way===1)assert.equal(y,8);else assert.ok(y>13.5);}
 const hit={candidate:2};assert.equal(level([[d,75,5]],0,8,undefined,1,hit),8);assert.equal(hit.way,1,'cannot take a different altitude just because road graph is near');
});
test('driving under a bridge stays under it', () => { const d = new Decks(); slab(d, 1, 0, 0, 40, 10, 5.5); assert.equal(one(d, 20, 5, 0, 0), 0); });
test('off the side of a high road you do fall', () => { const d = new Decks(); slab(d, 1, 0, 0, 40, 10, 8); assert.equal(one(d, 20, 12, 0, 8), 0); });
test('traffic finds its own road at any altitude', () => { const d = new Decks(); slab(d, 7, 0, 0, 40, 10, 1708); assert.equal(one(d, 20, 5, 1700, 1700, 7), 1708); });
