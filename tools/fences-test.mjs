// Farm fences beside country roads: node tools/fences-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { plan, Fences } = await import('../projects/templates/open-world/fences.js');
const { carriageWidth } = await import('../projects/templates/open-world/roads.js');
const road = (id, c, p, o = {}) => ({ id, c, p, ...o }), tile = (roads, o = {}) => ({ country: true, town: false, roads, ...o });
test('fences keep off every road, leave ways through, and are the same every visit', () => {
  let posts = 0, open = 0; for (let id = 1; id < 12; id++) { const a = road(id, 'secondary', [0, 5000, 10000, 5000]), b = road(500 + id, 'track', [5000, 0, 5000, 10000]), d = tile([a, b]), runs = plan(d); assert.deepEqual(runs, plan(d));
    for (const r of runs) { assert.ok(r.p.length > 2 && r.p.length < 27); for (const [x, z] of r.p) { posts++; assert.ok(Math.abs(z - 500) - carriageWidth(a) / 2 > 6.4); assert.ok(Math.abs(x - 500) - carriageWidth(b) / 2 > 6.4); } for (let i = 1; i < r.p.length; i++) assert.ok(Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]) < 12.1); } if (!runs.some(r => r.p.some(p => p[0] < 200))) open++; }
  assert.ok(posts > 1200, posts); assert.ok(open < 6);
});
test('towns, cities, streets and bridges have none', () => { const r = road(3, 'secondary', [0, 5000, 10000, 5000]); assert.equal(plan(tile([r], { town: true })).length, 0); assert.equal(plan({ roads: [r] }).length, 0); assert.equal(plan(tile([road(3, 'residential', r.p)])).length, 0); assert.equal(plan(tile([road(3, 'secondary', r.p, { bridge: 'yes' })])).length, 0); assert.equal(plan(tile([r]), () => false).length, 0); });
test('driving through takes a post down and slows the car, driving past does not', () => {
  const w = { bi: { resolve: () => ({ moved: false }) }, surface: { classAt: () => 0 }, focus: () => ({ x: 500, z: 500 }), a: {}, driving: true, car: null }, f = new Fences(w), t = { key: 'k', ox: 0, oz: 0, props: new THREE.Group(), data: tile([road(5, 'secondary', [0, 5000, 10000, 5000])]) }; w.tileAt = () => t; f.build(t, () => 0); const S = f.sets.get('k'), q = S.posts.find((p, i) => S.posts[i + 1] && p.spans.length === 2);
  w.car = { x: q.x, z: 500, yaw: Math.PI / 2, speed: 20 }; f.update(); assert.equal(S.posts.filter(p => p.down).length, 0); w.car = { x: q.x, z: q.z, yaw: 0, speed: 20 }; f.update(); assert.ok(q.down); assert.ok(w.car.speed < 20); const n = S.posts.filter(p => p.down).length; f.update(); assert.equal(S.posts.filter(p => p.down).length, n); f.drop(t); assert.equal(f.sets.size, 0);
});
