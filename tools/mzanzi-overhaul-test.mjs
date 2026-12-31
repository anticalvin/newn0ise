// Supermarkets, people, hot calls, precincts and honest walls: the pure rules of the New Year overhaul.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aisles, facing, isGrocery, sizeOf, SIZES, SHELF, CATS, PACKS, stock, special, price } from '../projects/templates/open-world/grocerplan.js';
import { FOOD } from '../projects/templates/open-world/daily-rules.js';
import { floorPlan, field } from '../projects/templates/open-world/insides.js';
import { who, needs, wants, lands } from '../projects/templates/open-world/minds.js';
import { call, pays, gap, CALLS, MOST } from '../projects/templates/open-world/hotcalls.js';
import { PRECINCTS, kept } from '../projects/templates/open-world/precincts.js';
import { unseen, BuildingIndex } from '../projects/templates/open-world/buildings.js';
import { merge } from '../projects/templates/open-world/mergeparts.js';
import * as THREE from 'three';

test('grocery stores are told from bottle stores, clothing branches and petrol stations', () => {
  for (const [k, n] of [['shop:supermarket', 'Shoprite'], ['shop:convenience', 'Kwikspar'], ['shop:butcher', 'Oom Piet'], ['shop:department_store', 'Woolworths']]) assert.ok(isGrocery(k, n), n);
  for (const [k, n] of [['shop:alcohol', 'Tops at Spar'], ['shop:supermarket', 'LiquorShop Checkers'], ['shop:clothes', 'Pick n Pay Clothing'], ['amenity:cafe', 'Woolworths Cafe'], ['shop:shoes', 'Bata']]) assert.ok(!isGrocery(k, n), n);
  assert.equal(sizeOf('shop:supermarket', 'Checkers Hyper'), 2); assert.equal(sizeOf('shop:supermarket', 'Spar'), 1); assert.equal(sizeOf('shop:convenience', 'Mini Shop'), 0);
});
test('from the door of every size of shop you can walk to every shelf, every till and back', () => {
  for (const [w, d] of SIZES) for (const k of [.92, 1, 1.08]) for (const s of [-1, 1]) for (const seed of [3, 77, 4021]) {
    const W = w * k, D = d * (1.86 - k * .9), door = s * (W / 2 - (w > 15 ? 3 : 2)), A = aisles(W, D, door, seed), P = floorPlan('grocery', { w: W, d: D, door }, seed), F = field(P, W, D, door, D / 2 - .9); assert.ok(A.stops.length >= 10, 'places to stand'); assert.ok(A.tills.length >= 1);
    const lost = A.stops.filter(q => F.steps(q.x, q.z) < 0); assert.equal(lost.length, 0, `${W.toFixed(1)}x${D.toFixed(1)}: ${lost.length} shelves out of reach`); for (const t of A.tills) for (const q of [t.pay, t.queue]) assert.ok(F.steps(...q) >= 0, 'a till out of reach');
    const cats = new Set(A.bays.map(b => b.cat)); for (const c of ['produce', 'dairy', 'butchery', 'bakery']) assert.ok(cats.has(c), c + ' in ' + W); for (const q of A.stops) assert.ok(facing(A, q.x, q.z), 'you face the shelf you stand at');
  }
});
test('what is on the shelves is on sale, and what is on sale can be eaten', () => { for (const [c, l] of Object.entries(SHELF)) { assert.ok(CATS[c]); for (const n of l) assert.ok(FOOD[n], n); } assert.equal(new Set(PACKS.map(p => p.n)).size, 64); const b = aisles(19, 17, 6, 5).bays.find(q => q.kind === 'gondola'); let n = 0; stock(b, 5, (p, x, y, z, w) => { n++; assert.equal(p.cat, b.cat); assert.ok(Math.abs(x) + w / 2 <= b.w / 2 + .01); }); assert.ok(n > 40); const c = special(9, 4); assert.equal(c, special(9, 4)); assert.ok(price(100, c, 9, 4) < price(100, c === 'dairy' ? 'bakery' : 'dairy', 9, 4)); });
test('people have a life of their own, the same one every time', () => {
  const a = { seed: 5150, id: 'x' }; assert.deepEqual(who(a), who({ ...a })); for (let i = 0; i < 400; i++) { const q = { seed: i * 7919 }, w = who(q); assert.ok(w.age >= 21 && w.age < 70); for (let h = 0; h < 24; h += 3) for (const v of Object.values(needs(q, h))) assert.ok(v >= 0 && v <= 100); }
  const n = needs(a, 13); assert.ok(needs(a, 13, { food: 30 }).food >= n.food); assert.equal(wants({ food: 90, energy: 80, fun: 70, social: 60 }), null); assert.equal(wants({ food: 9, energy: 80, fun: 70, social: 60 }), 'food'); assert.ok(lands('gift', a, n, 0).rel > 0); assert.ok(lands('about', a, n, -60).rel < 0);
});
test('hot calls pay more and ask more the longer the streak', () => {
  for (const [name, , base, , make] of CALLS) for (let k = 0; k <= MOST; k++) { const l = make(k); assert.ok(l.length >= 3 && l.every(s => s.do && (s.text || s.do === 'ride')), name); for (const s of l) { if (s.limit) assert.ok(s.limit >= 30, name + ' leaves no time'); if (s.do === 'fight') assert.ok(s.n >= 2 && s.n <= 8); } assert.ok(pays(base, k + 1) >= pays(base, k)); }
  const seen = []; for (let i = 0; i < 6; i++) { const q = call(i, .5, seen); assert.ok(!seen.includes(q.name)); seen.push(q.name); } assert.ok(gap(3, .5) < gap(0, .5));
});
test('famous streets are looked after and lie in their own city', () => { assert.ok(PRECINCTS.length >= 20); assert.equal(kept('capetown', -1508, 2563), .1); assert.equal(kept('johannesburg', -1508, 2563), 1); for (const r of ['capetown', 'johannesburg', 'durban']) assert.ok(PRECINCTS.filter(p => p.r === r).length >= 5); });
test('nothing you cannot see stops you', () => {
  const sq = (s, o = {}) => ({ id: 1, k: 'yes', h: 6, p: [0, 0, s, 0, s, s, 0, s], ...o }); assert.ok(!unseen(sq(100))); assert.ok(unseen(sq(15)), 'a sliver'); assert.ok(unseen(sq(100, { mh: 4 })), 'a bridge overhead'); assert.ok(unseen(sq(100, { h: .4 })), 'a slab'); assert.ok(unseen(sq(100, { parts: [{ mh: 5, h: 9 }] })) && !unseen(sq(100, { parts: [{ mh: 5, h: 9 }, { h: 4 }] })));
  const B = new BuildingIndex(); B.addTile('t', { buildings: [sq(100, { id: 7 })] }, 0, 0); assert.ok(B.resolve(5, 5, .3).moved); B.byTile.get('t')[0].ghost = true; assert.ok(!B.resolve(5, 5, .3).moved, 'not before it is drawn');
});
test('pieces of a square put together are the same corners and triangles', () => { const g = [1, 2, 3].map(i => new THREE.BoxGeometry(i, i, i)), m = merge(g); assert.equal(m.index.count, 108); assert.equal(m.attributes.position.count, 72); assert.equal(m.attributes.position.getX(24), g[1].attributes.position.getX(0)); assert.equal(m.index.getX(36), g[1].index.getX(0) + 24); });
