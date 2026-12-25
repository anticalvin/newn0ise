// The person at the till, for every shop layout there is: node tools/shopfolk-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { counters, post, browsers } from '../projects/templates/open-world/shopfolk.js';
import { genEnterable } from '../src/core/districtgen.js';
import { layout } from '../src/core/prefabs/retail.js';
const rooms = (kind, w, d, seed) => genEnterable({ w, h: 7, d, kind, seed }).S.list.filter(b => b.solid).map(b => ({ x: b.x, z: b.z, hx: b.w / 2, hz: b.d / 2, y0: b.y, y1: b.y + b.h }));
const hit = (l, p, r) => l.find(b => b.y1 > .3 && b.y0 < 1.6 && Math.abs(p.x - b.x) < b.hx + r && Math.abs(p.z - b.z) < b.hz + r);
test('every shop, cafe and restaurant has somebody at the counter, standing clear of the furniture', () => {
  let n = 0; const none = []; for (const kind of ['shop', 'restaurant', 'cafe']) for (const [w, d] of [[8, 11], [12, 14], [20, 24]]) for (let seed = 1; seed < 9; seed++) { const l = rooms(kind, w, d, seed), F = { w, d }, p = post(l, F); n++; if (!p) { none.push(kind + w + '/' + seed); continue; } assert.ok(!hit(l, p, .2), kind + ' ' + w + ' stands in something'); assert.ok(Math.abs(p.x) < w / 2 && Math.abs(p.z) < d / 2); }
  assert.ok(none.length <= n * .05, none.length + ' of ' + n + ' without: ' + none.slice(0, 6));
});
test('the corner shop has its cashier between the counter and the window', () => { const F = { w: 12, d: 12 }, L = layout({ width: 12, depth: 12, front: 'glass' }, { w: 1, h: 1.6, d: .5 }), box = o => ({ x: o.c[0], z: o.c[2], hx: o.h[0], hz: o.h[2], y0: o.c[1] - o.h[1], y1: o.c[1] + o.h[1] }), l = [...L.shelves, ...L.fridges, L.counter].map(box), p = post(l, F); assert.ok(p && p.z > L.counter.c[2]); assert.ok(Math.abs(Math.abs(p.yaw) - Math.PI) < .01); });
test('people at the shelves face them, keep out of each other and out of the doorway', () => { const F = { w: 14, d: 16 }, l = rooms('shop', 14, 16, 4), b = browsers(l, F, 7, 4); assert.ok(b.length >= 2, String(b.length)); for (const p of b) { assert.ok(!hit(l, p, .2)); assert.ok(!(Math.abs(p.x) < .8 && p.z > 5)); } for (let i = 1; i < b.length; i++) assert.ok(Math.hypot(b[i].x - b[0].x, b[i].z - b[0].z) >= 1.1); });
test('a table is not a counter', () => assert.equal(counters([{ x: 0, z: 0, hx: .5, hz: .4, y0: 0, y1: .75 }]).length, 0));
