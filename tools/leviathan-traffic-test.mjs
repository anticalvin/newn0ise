// LEVIATHAN traffic: signals, car following with momentum, systemic events. Headless, against the real streamed-world Sim and RoadGraph on a synthetic 5x5 street grid.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { RoadGraph } from '../projects/templates/open-world/roads.js';
import { Sim } from '../projects/templates/open-world/sim.js';
import { Signals, PLAN } from '../src/core/city/signals.js';
import { WorldEvents } from '../src/core/city/events.js';

function grid(n = 5, gap = 120) {   // n x n junctions, primary east-west, secondary north-south, coordinates in decimetres inside tile "t"
  const g = new RoadGraph(), roads = []; let id = 1;
  for (let i = 0; i < n; i++) { roads.push({ id: id++, c: 'primary', p: Array.from({ length: n }, (_, j) => [j * gap * 10, i * gap * 10]).flat() }); roads.push({ id: id++, c: 'secondary', p: Array.from({ length: n }, (_, j) => [i * gap * 10, j * gap * 10]).flat() }); }
  g.addTile('t', { roads }, 0, 0); return g;
}
const place = (sim, g, count) => { let k = 0; for (const e of g.byTile.get('t')) { if (k >= count) break; sim.actors.set('t#c' + k, { id: 't#c' + k, kind: 'car', ak: e.a.k, bk: e.b.k, t: (k * 0.37) % 1, dir: k % 2 ? 1 : -1, speed: 0.9 + (k % 3) * 0.1, seed: 1000 + k * 7919, hue: 0.1, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: 't' }); k++; } };
const run = (sim, secs, f, fx = 300, fz = 300) => { for (let i = 0; i < secs * 20; i++) { sim.update(0.05, fx, fz); if (f) f(); } };

test('signals: the two axes are never green together, and every phase appears', () => {
  const g = grid(), S = new Signals(); const node = [...g.nodes.values()].find(n => n.edges.size === 4 && S.info(n).on);
  assert.ok(node, 'a 4-way junction of a primary and a secondary is signalised');
  const es = [...node.edges]; const seen = new Set(); let bothGreen = 0;
  for (let t = 0; t < 200; t += 0.5) { const st = es.map(e => S.state(node, e, t)); st.forEach(x => seen.add(x)); const gr = es.filter((e, i) => st[i] === 'green').map(e => S.info(node).axis.get(e)); if (new Set(gr).size > 1) bothGreen++; }
  assert.equal(bothGreen, 0); assert.deepEqual([...seen].sort(), ['amber', 'green', 'red']);
  assert.equal(S.state({ k: 'x', edges: new Set() }, es[0], 5), null, 'no signal at a non-junction');
});
test('signals: residential side streets stay unsignalised', () => {
  const g = new RoadGraph(); g.addTile('t', { roads: [{ id: 1, c: 'residential', p: [0, 0, 1000, 0] }, { id: 2, c: 'residential', p: [500, -500, 500, 500] }, { id: 3, c: 'residential', p: [500, 0, 500, 900] }] }, 0, 0);
  const S = new Signals(); assert.ok([...g.nodes.values()].every(n => !S.info(n).on));
});
test('events: strength holds then fades to nothing, and the world forgets', () => {
  const E = new WorldEvents(); const e = E.emit('crash', 0, 0, { ttl: 40, radius: 50 });
  E.tick(10); const a = E.level(e); E.tick(20); const b = E.level(e); E.tick(15);
  assert.equal(a, 1); assert.ok(b < 1 && b > 0); assert.equal(E.list.length, 0); assert.equal(E.near(0, 0), null);
});
test('traffic: cars obey red lights (none crosses a stop line on red at speed), keep a gap, and keep moving', () => {
  const g = grid(), sim = new Sim(g); place(sim, g, 40); let minGap = 1e9, moving = 0, samples = 0, redRuns = 0, overlapFrames = 0;
  const S = sim.signals;
  run(sim, 15); // let them place
  const prev = new Map();
  run(sim, 240, () => {
    const cars = [...sim.actors.values()].filter(a => a.tier === 'near');
    for (const a of cars) {
      samples++; if ((a.v || 0) > 0.5) moving++;
      for (const b of cars) if (a.id < b.id) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < minGap) minGap = d; if (d < 2) overlapFrames++; }
      // red-light run: was before the node on a red, now past it, moving fast
      const node = g.nodes.get(a.dir > 0 ? a.bk : a.ak), e = sim.edgeOf(a); const key = a.id; const p = prev.get(key);
      if (p && node && e && p.node === node && p.edge === e && S.state(node, e, sim.time) === 'red' && p.dn > 8 && (a.dir > 0 ? 1 - a.t : a.t) * e.len < 1.5 && a.v > 3) redRuns++;
      prev.set(key, { node, edge: e, dn: (a.dir > 0 ? 1 - a.t : a.t) * (e ? e.len : 0) });
    }
  });
  assert.ok(samples > 1000, 'enough near cars were simulated: ' + samples);
  assert.equal(redRuns, 0, 'red-light runs');
  assert.ok(moving / samples > 0.35, 'traffic keeps flowing, moving share ' + (moving / samples).toFixed(2));
  console.log('# traffic: samples', samples, 'moving share', (moving / samples).toFixed(2), 'closest centres', minGap.toFixed(2), 'overlap pair-frames', overlapFrames);
  assert.ok(overlapFrames / samples < 0.015, 'cars rarely overlap (crossing flows at junctions have no priority rules yet): ' + overlapFrames + ' pair-frames of ' + samples + ' samples');
});
test('systemic event: a crash stops the struck car, slows traffic behind it, and everything recovers gradually', () => {
  const g = grid(), sim = new Sim(g); place(sim, g, 24); const R = (s, f) => run(sim, s, f, 150, 150);
  R(25); const cars = () => [...sim.actors.values()].filter(a => a.kind === 'car' && a.tier === 'near');
  const car = cars().find(a => (a.v || 0) > 3); assert.ok(car, 'a moving near car exists');
  const base = cars().filter(a => a !== car && Math.hypot(a.x - car.x, a.z - car.z) < 50).map(a => a.v || 0);
  car.wreck = sim.time + 30; car.v = 0; sim.events.emit('crash', car.x, car.z, { strength: 1, radius: 60, ttl: 40 });
  R(12); assert.equal(car.v, 0, 'the wreck stays put');
  const lv = sim.events.near(car.x, car.z); assert.ok(lv && lv.level > 0.9, 'event is at full strength early');
  const queued = cars().filter(a => a !== car && Math.hypot(a.x - car.x, a.z - car.z) < 50).map(a => a.v || 0);
  const mean = v => v.reduce((x, y) => x + y, 0) / (v.length || 1);
  console.log('# crash: mean speed within 50 m before', mean(base).toFixed(1), 'during', mean(queued).toFixed(1), 'm/s');
  // fourteen moments, the same with and without a crash, over 20 s: one instant says more about the lights than about the crash
  const pace = crash => { let n = 0, v = 0; for (let k = 0; k < 14; k++) { const g = grid(), sim = new Sim(g); place(sim, g, 24); run(sim, 25 + Math.floor(k / 2) * 9, null, 150, 150); const near = () => [...sim.actors.values()].filter(a => a.tier === 'near'), m = near().filter(a => a.v > 3), c = m[k % m.length], { x, z } = c; if (crash) { c.wreck = sim.time + 30; c.v = 0; sim.events.emit('crash', x, z, { strength: 1, radius: 60, ttl: 40 }); } run(sim, 20, () => { for (const a of near()) if (a !== c && Math.hypot(a.x - x, a.z - z) < 50) { n++; v += a.v || 0; } }, 150, 150); } return v / n; };
  const calm = pace(false), slow = pace(true); console.log('# mean over 20 s, no crash', calm.toFixed(1), 'crash', slow.toFixed(1)); assert.ok(slow < calm * 0.7, 'traffic around the crash is slower');
  R(35); assert.equal(sim.events.list.filter(e => e.kind === 'crash').length, 0, 'event expired'); assert.ok(!(car.wreck > sim.time), 'wreck cleared');
  R(40); const after = []; for (let k = 0; k < 30; k++) { R(1); for (const a of cars()) if (Math.hypot(a.x - car.x, a.z - car.z) < 50) after.push(a.v || 0); }   // half a minute, so that it is not about one red light
  console.log('# after recovery mean', mean(after).toFixed(1)); assert.ok(mean(after) > mean(queued), 'speeds recover');
});
test('a pedestrian near a crash stops and looks once, then walks on', () => {
  const g = grid(), sim = new Sim(g); const n0 = [...g.nodes.values()][0], e0 = [...n0.edges][0];
  const ped = { id: 't#p1', kind: 'ped', ak: e0.a.k, bk: e0.b.k, t: 0.5, dir: 1, speed: 1.3, seed: 9, hue: 0.3, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: 't' }; sim.actors.set(ped.id, ped);
  sim.update(0.05, 0, 0); sim.update(0.05, 0, 0); sim.events.emit('crash', ped.x + 6, ped.z, { ttl: 20, radius: 40 }); sim.update(0.05, 0, 0); sim.update(0.05, 0, 0);
  assert.ok(ped.gawk > sim.time, 'gawking'); const t0 = ped.t; run(sim, 2); assert.equal(ped.t, t0, 'stands still while looking');
  run(sim, 14); assert.notEqual(ped.t, t0, 'walks on after'); const m = ped.mem; run(sim, 1); assert.equal(ped.mem, m, 'reacts once');
});

test('a driver stops for someone standing in the lane, passes someone on the pavement, and cannot stop in no distance', () => {
  const go = (off, side) => { const g = new RoadGraph(); g.addTile('t', { roads: [{ id: 1, c: 'primary', p: [0, 0, 6000, 0] }] }, 0, 0); const e = g.byTile.get('t')[0], sim = new Sim(g); sim.actors.set('t#c0', { id: 't#c0', kind: 'car', vc: 'sedan', ak: e.a.k, bk: e.b.k, t: .3, dir: 1, speed: 1, seed: 7, hue: .1, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: 't' });
    const c = sim.actors.get('t#c0'); run(sim, 5, null, 300, 0); assert.ok(c.v > 8, 'moving'); const hx = Math.sin(c.yaw), hz = Math.cos(c.yaw); sim.foot = { x: c.x + hx * off + hz * side, z: c.z + hz * off - hx * side, y: 0 }; const from = c.x * hx + c.z * hz, at = sim.foot.x * hx + sim.foot.z * hz; run(sim, 14, null, 300, 0); return { v: c.v, left: at - (c.x * hx + c.z * hz), went: c.x * hx + c.z * hz - from }; };
  const lane = go(60, 0); assert.ok(lane.v < .2 && lane.left > 2.5, `stopped ${lane.left.toFixed(1)} m short`); assert.ok(go(60, 2.6).left < 0, 'drives past the pavement'); assert.ok(go(4, 0).went > 1, 'no brakes are that good');
});

test('a driver at speed stops behind a standing vehicle instead of running into it', () => {
  const g = new RoadGraph(); g.addTile('t', { roads: [{ id: 1, c: 'primary', p: [0, 0, 6000, 0] }] }, 0, 0); const e = g.byTile.get('t')[0], sim = new Sim(g), car = (id, t, o = {}) => sim.actors.set(id, { id, kind: 'car', vc: 'sedan', ak: e.a.k, bk: e.b.k, t, dir: 1, speed: 1, seed: 7, hue: .1, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: 't', ...o });
  car('t#a', .3); car('t#b', .62, { stopT: 1e9 }); let hit = 0, top = 0; const a = sim.actors.get('t#a'), b = sim.actors.get('t#b'); let near = 99; run(sim, 17, () => { top = Math.max(top, a.v || 0); if (Math.hypot(a.x - b.x, a.z - b.z) < 4.4 || a.wreck > sim.time) hit++; }, 300, 0); assert.ok(top > 10, 'was moving'); assert.equal(hit, 0); assert.ok(a.v < .2 && Math.hypot(a.x - b.x, a.z - b.z) < 12, 'queues behind it');
  run(sim, 25, () => { near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); }, 380, 0); assert.ok(a.x > b.x + 10, 'then pulls out round it'); assert.ok(near > 2.2, 'and never through it: ' + near.toFixed(2)); assert.ok(!(a.wreck > sim.time));
});
test('drivers brake for a corner and drive round it on a curve, with no jump and no sudden turn of the wheel', () => {
  const g = new RoadGraph(); g.addTile('t', { roads: [{ id: 1, c: 'residential', p: [0, 0, 2000, 0] }, { id: 2, c: 'residential', p: [2000, 0, 2000, 2000] }] }, 0, 0); const e = g.byTile.get('t').find(q => q.way === 1 || q.r.id === 1), sim = new Sim(g); sim.actors.set('t#c', { id: 't#c', kind: 'car', vc: 'sedan', ak: e.a.x < e.b.x ? e.a.k : e.b.k, bk: e.a.x < e.b.x ? e.b.k : e.a.k, t: .55, dir: 1, speed: 1, seed: 7, hue: .1, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: 't' });
  const c = sim.actors.get('t#c'); let last = null, jump = 0, turn = 0, slow = 99, fast = 0; run(sim, 22, () => { if (last) { jump = Math.max(jump, Math.hypot(c.x - last.x, c.z - last.z)); let d = Math.abs(c.yaw - last.yaw); if (d > Math.PI) d = 2 * Math.PI - d; turn = Math.max(turn, d); } last = { x: c.x, z: c.z, yaw: c.yaw }; if (c.x > 175 && c.z < 25) slow = Math.min(slow, c.v); fast = Math.max(fast, c.v); }, 180, 20);
  assert.ok(c.z > 30, 'got round: ' + c.x.toFixed(0) + ', ' + c.z.toFixed(0)); assert.ok(fast > 8 && slow < 5.2, 'slows down: ' + slow); assert.ok(jump < .9, 'no jump: ' + jump.toFixed(2)); assert.ok(turn < .25, 'no snap: ' + turn.toFixed(2));
});
test('people choose errands on the very first frame, before any taxi has been counted', () => {
  const start = () => { const g = grid(), sim = new Sim(g), e = g.byTile.get('t')[0]; for (let k = 0; k < 40; k++) sim.actors.set('t#p' + k, { id: 't#p' + k, kind: 'ped', ak: e.a.k, bk: e.b.k, t: (k + 1) / 42, dir: 1, speed: 1, seed: k * 97 + 5, hue: k / 40, x: 0, z: 0, yaw: 0 }); sim.rng = () => 0; sim.doors = () => []; return sim; };
  const sim = start(); assert.ok(Array.isArray(sim.waiting), 'the taxis waiting are a list from the start'); sim.update(.05, 60, 0);
  const bad = start(); bad.waiting = bad.fleet.taxi; assert.throws(() => bad.update(.05, 60, 0), /not iterable/);   // the old fault: this proves the case above really reaches that line
});
test('a car on a corner carries on when the street behind it, or the one ahead, has been unloaded', () => {
  for (const far of ['pv', 'nx']) { const g = grid(), sim = new Sim(g), l = g.byTile.get('t'), e = l[0], a = { id: 't#c0', kind: 'car', ak: e.a.k, bk: e.b.k, t: far === 'pv' ? .02 : .98, dir: 1, x: 0, z: 0, yaw: 0 }, at = far === 'pv' ? e.a.k : e.b.k, o = [...g.nodes.get(at).edges].find(q => q !== e); a[far] = { e: o, at };
    assert.ok(sim.corner(a, e), 'curves while both streets are there'); g.nodes.delete(o.a.k === at ? o.b.k : o.a.k); assert.equal(sim.corner(a, e), false); assert.ok(sim.place(a)); assert.ok(Number.isFinite(a.x + a.z + a.yaw)); }
});
