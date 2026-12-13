import { test } from 'node:test'; import assert from 'node:assert/strict';
import { RoadGraph } from '../projects/templates/open-world/roads.js';
import { StreetRun, planRun } from '../src/core/city/streetrun.js';
function grid(n = 12, gap = 150) { const g = new RoadGraph(), roads = []; let id = 1; for (let i = 0; i < n; i++) { roads.push({ id: id++, c: 'tertiary', p: Array.from({ length: n }, (_, j) => [j * gap * 10, i * gap * 10]).flat() }); roads.push({ id: id++, c: 'tertiary', p: Array.from({ length: n }, (_, j) => [i * gap * 10, j * gap * 10]).flat() }); } g.addTile('t', { roads }, 0, 0); return g; }
test('a run plans a real route 600-2600 m long with evenly spaced checkpoints ending at the destination', () => {
  const g = grid(), run = planRun(g, { x: 300, z: 300 }, 7); assert.ok(run, 'a route exists');
  assert.ok(run.length > 600 && run.length < 2600); assert.ok(run.cp.length >= 5); const last = run.route[run.route.length - 1], end = run.cp[run.cp.length - 1];
  assert.ok(Math.hypot(last.x - end.x, last.z - end.z) < 1e-6); assert.ok(run.par > run.length / 25);
  const again = planRun(g, { x: 300, z: 300 }, 7); assert.deepEqual(again.cp, run.cp, 'deterministic for a seed');
});
test('driving the route hits every checkpoint in order and finishes, with splits and a par delta', () => {
  const g = grid(), run = planRun(g, { x: 300, z: 300 }, 3); const ev = []; const pts = []; for (let s = 0; s <= run.length; s += 5) pts.push(run.at(s));
  for (const p of pts) ev.push(...run.update(p, 0.4)); const cps = ev.filter(e => e.type === 'checkpoint'), fin = ev.filter(e => e.type === 'finish');
  assert.equal(cps.length, run.cp.length); assert.deepEqual(cps.map(e => e.index), cps.map((_, i) => i)); assert.equal(fin.length, 1); assert.ok(run.done && run.splits.every((s, i) => i === 0 || s > run.splits[i - 1]));
  assert.ok(Number.isFinite(fin[0].delta)); assert.deepEqual(run.update({ x: 0, z: 0 }, 1), [], 'nothing after finish');
});
test('standing still or going off route records nothing; cancel stops the clock', () => {
  const g = grid(), run = planRun(g, { x: 300, z: 300 }, 5); for (let i = 0; i < 50; i++) assert.deepEqual(run.update({ x: -500, z: -500 }, 0.5), []);
  assert.equal(run.next, 0); assert.ok(run.t > 24); const t = run.t; run.cancel(); run.update({ x: 0, z: 0 }, 5); assert.equal(run.t, t);
});
test('a graph with no far junction plans nothing', () => { const g = new RoadGraph(); g.addTile('t', { roads: [{ id: 1, c: 'tertiary', p: [0, 0, 500, 0] }] }, 0, 0); assert.equal(planRun(g, { x: 0, z: 0 }, 1), null); });
