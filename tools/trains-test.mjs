// Trains on mapped lines: node tools/trains-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { chain, grow, measure, flip, at, along, consist, CARS, Trains } = await import('../projects/templates/open-world/trains.js');
const L = (id, p, o = {}) => ({ id, p, ...o });
const line = [L(1, [0, 0, 1000, 0]), L(2, [2000, 0, 1000, 0], { bridge: true }), L(3, [2000, 0, 3000, 100]), L(4, [2000, 0, 2000, 900]), L(5, [-900, 0, 0, 0]), L(6, [0, 500, 900, 500])];
test('ways are joined end to end, whichever way they were drawn, and a sharp branch is not taken', () => {
  const C = chain(line, 1500, 0); assert.deepEqual([...C.used].sort(), [1, 2, 3, 5]); for (let i = 1; i < C.pts.length; i++) assert.ok(C.pts[i].x !== C.pts[i - 1].x); assert.equal(C.seg.length, C.pts.length - 1); assert.ok(Math.abs(C.len - (3900 + Math.hypot(1000, 100) - 1000)) < 1);
  for (const f of [false, true]) { if (f) flip(C); const q = along(C, 1500, 0); assert.ok(at(C, q.d).way.bridge, 'the bridge stays a bridge in both directions'); assert.ok(Math.abs(at(C, q.d).x - 1500) < .01); assert.ok(!at(C, along(C, 500, 0).d).way.bridge); }
  assert.equal(chain(line, 0, 9000), null);
});
test('a line can be extended while a train is on it without moving the train', () => { const C = chain(line.slice(0, 1), 500, 0); const b = at(C, 800).x; assert.equal(grow(C, line, 0, 0, 5000, false), 2); measure(C); assert.equal(at(C, 800).x, b); });
test('a train is coupled nose to tail and the same number is always the same train', () => { for (let n = 1; n < 40; n++) { const T = consist(n); assert.deepEqual(T, consist(n)); let d = 0; for (const c of T.cars) { assert.ok(Math.abs(c.back - CARS[c.t][0] / 2 - d) < 1e-6); d += CARS[c.t][0]; } assert.ok(T.cars.length <= 26 && Math.abs(T.len - d) < 1e-6 && T.cars[0].t === 'loco'); } });
const world = (x, z) => { const group = new THREE.Group(), w = { ready: true, land: { on: true, lines: () => [L(1, [-4000, 0, 0, 0]), L(2, [0, 0, 4000, 0])] }, frame: {}, group, origin: { x: 0, z: 0 }, walker: { x, y: 0, z }, car: { x: 500, y: 0, z: 500, speed: 0 }, driving: false, tour: {}, launch: { root: {} }, focus: () => w.walker, tileAt: () => null, heightAt: () => 0, graph: { cells: new Map([[1, 1]]), nearest: () => ({ x: 0, z: 0, edge: {} }) }, sim: { time: 0, actors: new Map(), events: { emit() { w.crash = 1; } } }, a: { env: { day: 1 }, player: { hp: 120 } }, hits: 0, hitPlayer() { w.hits++; }, say() {} }; return w; };
test('it comes from out of sight, passes, holds the traffic at the crossing and goes', () => {
  const w = world(0, 30), T = new Trains(w); w.sim.actors.set('c', { kind: 'car', x: 0, z: 9 }); w.sim.actors.set('far', { kind: 'car', x: 600, z: 9 }); assert.ok(T.call(3)); const t0 = T.train; assert.ok(t0.me - t0.d >= 640 && t0.d >= t0.len); let near = 1e9, held = 0, n = 0;
  while (T.train && n++ < 9000) { T.update(1 / 20); w.sim.time += 1 / 20; for (const b of T.box) near = Math.min(near, Math.hypot(b.x, b.z - 30)); const c = w.sim.actors.get('c'); if (c.stopT > w.sim.time) held++; } assert.ok(near < 31, 'it came past'); assert.ok(held > 200, 'traffic waited ' + held); assert.ok(!(w.sim.actors.get('far').stopT > 0)); assert.equal(T.train, null, 'and left'); assert.equal(w.hits, 0);
});
test('stand on the rails and it hits you; beside it you are kept out of the wagons', () => {
  const w = world(0, .4), T = new Trains(w); T.call(3); for (let n = 0; n < 2400 && !w.hits; n++) { T.update(1 / 20); w.sim.time += 1 / 20; } assert.ok(w.hits); w.walker.z = 9; for (let n = 0; n < 40; n++) T.update(1 / 20); const p = T.push(0, 1.2, .35, 0); assert.ok(p && p.z > 1.8 && Math.abs(p.x) < .01); assert.equal(T.push(0, 4, .35, 0), null); assert.equal(T.push(0, 1.2, .35, -9), null, 'you can walk under the bridge');
  w.driving = true; Object.assign(w.car, { x: 0, z: 1, speed: 12 }); T.update(1 / 20); assert.ok(w.crash && Math.abs(w.car.z) > 2.4 && w.a.player.hp < 120);
});
test('a short siding nearer than the main line is passed over', () => { const w = world(0, 0), main = w.land.lines(); w.land.lines = () => [L(9, [-200, 2, 200, 2]), ...main.map(l => ({ ...l, p: l.p.map((v, i) => i % 2 ? 12 : v) }))]; const T = new Trains(w); assert.ok(T.call(3)); assert.ok(!T.train.C.used.has(9)); });
test('no line, or no room to come from, means no train', () => { const w = world(0, 0); w.land.lines = () => []; assert.equal(new Trains(w).call(1), false); w.land.lines = () => [L(1, [-300, 0, 300, 0])]; assert.equal(new Trains(w).call(1), false); });
test('the track sits in the ground on both sides, and its rails are where the wheels run', async () => { const { lay, HIGH, BANK } = await import('../projects/templates/open-world/countryside.js');
  for (const slope of [0, .12, -.3]) { const H = (x, z) => 40 + z * slope + x * .02, L = lay({ rails: [{ p: [100, 500, 3000, 500, 6000, 900] }] }, H), p = L.bank.p; let hi = 0; for (let i = 0; i < p.length; i += 12) { assert.ok(p[i + 1] < H(p[i], p[i + 2]), 'left foot'); assert.ok(p[i + 10] < H(p[i + 9], p[i + 11]), 'right foot'); assert.ok(p[i + 4] > H(p[i + 3], p[i + 5]) && p[i + 7] > H(p[i + 6], p[i + 8]), 'the crown is over the ground'); }
    const s = L.steel.p; for (let i = 0; i < s.length; i += 24) { const cx = (s[i] + s[i + 21]) / 2, cz = (s[i + 2] + s[i + 23]) / 2; hi = Math.max(hi, Math.abs(s[i + 4] - H(cx, cz) - HIGH)); } if (!slope) assert.ok(hi < .02, String(hi)); assert.ok(BANK > 2 && L.bank.i.length > 100); } });
