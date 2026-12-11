// Unit tests for the Table Mountain hike rules (projects/templates/open-world/summitlogic.js) and the trail data. Run: node --test tools/summit-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Trail, STATIONS, VIEWPOINTS, LANDMARKS, resolveViewpoints, photoHit, findScrambles, Stamina, WeatherCycle, WEATHER, Dassie, Baboon, Run, medalFor, blankProgress, titlesFor, plantAllowed, compassDeg, compassName, fmtTime, MEDALS } from '../projects/templates/open-world/summitlogic.js';
import { RegionFrame } from '../projects/templates/open-world/georef.js';
const data = JSON.parse(readFileSync(new URL('../data/world/za/capetown/summit.json', import.meta.url)));
const trail = new Trail(data.pts), frame = new RegionFrame(34, 262000, 6241000);

test('trail: length matches the mapped OSM route and has no gaps', () => {
  assert.equal(data.pts.length, 334);
  assert.ok(Math.abs(trail.length - 2054.24) < 1, 'length ' + trail.length);
  assert.ok(trail.maxGap() < 30, 'gap ' + trail.maxGap());
  for (let i = 1; i < trail.p.length; i++) assert.ok(trail.p[i].s > trail.p[i - 1].s, 'strictly increasing s at ' + i);
});
test('trail: starts at the Platteklip trailhead and ends in the upper gorge (lat/lon)', () => {
  const a = frame.toLatLon(trail.p[0].x, trail.p[0].z), b = frame.toLatLon(trail.p.at(-1).x, trail.p.at(-1).z);
  assert.ok(Math.abs(a.lat + 33.9553) < 0.0006 && Math.abs(a.lon - 18.4158) < 0.0006, JSON.stringify(a));
  assert.ok(Math.abs(b.lat + 33.9619) < 0.0006 && Math.abs(b.lon - 18.4076) < 0.0006, JSON.stringify(b));
});
test('trail: at() and nearest() agree; stations lie on the trail and are in order', () => {
  let last = -1;
  for (const st of STATIONS) { const s = st.s === 'end' ? trail.length : st.s, q = trail.at(s), n = trail.nearest(q.x, q.z); assert.ok(n.d < 0.01, st.id + ' off trail ' + n.d); assert.ok(Math.abs(n.s - s) < 1, st.id + ' s'); assert.ok(s > last); last = s; }
  for (let s = 0; s <= trail.length; s += 37) { const q = trail.at(s), n = trail.nearest(q.x, q.z); assert.ok(Math.abs(n.s - s) < 2 || n.d < 3, 's=' + s); }
});
test('stations are reachable: walking the trail visits all of them in order', () => {
  const run = new Run(trail, STATIONS); run.start(); const order = [];
  for (let s = 0; s <= trail.length; s += 1.5) { const q = trail.at(s); const before = run.reached.size; run.tick(1, q.x, q.z); if (run.reached.size > before) order.push([...run.reached].at(-1)); }
  assert.deepEqual(order, STATIONS.map(x => x.id)); assert.ok(run.onFoot());
});
test('stations cannot be skipped by starting mid-route (teleport) or by the cableway', () => {
  const run = new Run(trail, STATIONS); run.start(); const q = trail.at(1900); run.tick(1, q.x, q.z);
  assert.ok(!run.reached.has('lower') && !run.reached.has('gorge'), 'a teleport must not tick earlier stations'); assert.ok(!run.onFoot());
  const r2 = new Run(trail, STATIONS); r2.start(); r2.useCable(); for (let s = 0; s <= trail.length; s += 2) { const p = trail.at(s); r2.tick(1, p.x, p.z); } assert.ok(!r2.onFoot(), 'cableway disqualifies the foot medal');
  const res = r2.summit(null, 12); assert.equal(res.medal, 'ride');
});
test('medals follow the thresholds; progression and titles', () => {
  assert.equal(medalFor(MEDALS[0].secs - 1), 'gold'); assert.equal(medalFor(MEDALS[1].secs - 1), 'silver'); assert.equal(medalFor(MEDALS[2].secs - 1), 'bronze'); assert.equal(medalFor(99999), 'finisher');
  const p = blankProgress(); assert.deepEqual(titlesFor(p).map(t => t.id), ['walker']);
  const run = new Run(trail, STATIONS, p); run.start(); for (let s = 0; s <= trail.length; s += 1.5) { const q = trail.at(s); run.tick(1.2, q.x, q.z); }
  const r = run.summit({ inCloud: true }, 6.5); assert.equal(r.foot, true); assert.ok(p.summits === 1 && p.cloudSummit && p.dawnSummit && p.bestSecs);
  const ids = titlesFor(p).map(t => t.id); for (const id of ['climber', 'cloud', 'dawn']) assert.ok(ids.includes(id), id);
  assert.equal(run.summit(null, 12), null, 'a second summit call in the same run does nothing');
});
test('viewpoints resolve inside Cape Town and can be photographed only when close and facing', () => {
  const { viewpoints, landmarks } = resolveViewpoints(trail, frame); assert.equal(viewpoints.length, VIEWPOINTS.length); assert.ok(Object.keys(landmarks).length === Object.keys(LANDMARKS).length);
  for (const v of viewpoints) { assert.ok(Number.isFinite(v.x) && Number.isFinite(v.bearing)); const near = photoHit(v, v.x, v.z, v.bearing); assert.ok(near.ok, v.id); assert.ok(!photoHit(v, v.x, v.z, v.bearing + Math.PI).ok, v.id + ' backwards'); assert.ok(!photoHit(v, v.x + 40, v.z, v.bearing).ok, v.id + ' far'); }
  const run = new Run(trail, STATIONS); assert.ok(run.collectViewpoint('v-mouth')); assert.ok(!run.collectViewpoint('v-mouth'));
  for (const v of viewpoints) if (!v.plateau) assert.ok(trail.nearest(v.x, v.z).d < 12, v.id + ' beside the trail');
});
test('scrambles: the steepest stretches are chosen, separated and ordered', () => {
  const H = (x, z) => { const n = trail.nearest(x, z); return 400 + n.s * 0.3 + (n.s > 800 && n.s < 840 ? (n.s - 800) * 0.8 : 0) + (n.s > 1500 && n.s < 1540 ? (n.s - 1500) * 0.7 : 0); };
  const sc = findScrambles(trail, H, 3, 36, 0.3); assert.ok(sc.length >= 2); for (let i = 1; i < sc.length; i++) assert.ok(sc[i].s0 >= sc[i - 1].s1);
  assert.ok(sc.some(c => c.s0 > 760 && c.s0 < 860)); assert.ok(sc.every(c => c.kind === 'ladder' || c.kind === 'chain'));
  assert.equal(findScrambles(trail, () => 100, 3).length, 0, 'flat ground has no scrambles');
});
test('stamina: uphill running drains, rest restores, exhaustion slows, water refills with a cooldown, wind and cold cost more', () => {
  const s = new Stamina(); for (let i = 0; i < 100; i++) s.tick(0.1, { speed: 5, grade: 0.4, run: true }); assert.ok(s.v < 70, 'run up drains ' + s.v);
  const a = new Stamina(), b = new Stamina(); for (let i = 0; i < 100; i++) { a.tick(0.1, { speed: 1.9, grade: 0.4 }); b.tick(0.1, { speed: 1.9, grade: 0.4, env: { wind: 1, cold: 1 } }); } assert.ok(b.v < a.v, 'weather costs stamina');
  const e = new Stamina(); for (let i = 0; i < 400; i++) e.tick(0.1, { speed: 5, grade: 0.5, run: true }); assert.ok(e.exhausted && e.speedMul() < 1 && !e.canRun());
  for (let i = 0; i < 100; i++) e.tick(0.1, {}); assert.ok(!e.exhausted && e.v > 25, 'rest recovers');
  const w = new Stamina(); w.v = 10; assert.ok(w.drink('lower', 0)); assert.ok(w.v >= 70); assert.ok(!w.drink('lower', 30), 'cooldown'); assert.ok(w.drink('lower', 200));
  const sc = new Stamina(); sc.tick(1, { scrambling: true }); assert.ok(sc.v < 100);
});
test('weather: deterministic by seed, tablecloth only above the cloud base, rain and wind rise with height', () => {
  const run = seed => { const w = new WeatherCycle(seed); const seq = []; for (let i = 0; i < 4000; i++) { w.tick(0.5); if (!seq.length || seq.at(-1) !== w.state) seq.push(w.state); } return seq.join(','); };
  assert.equal(run(7), run(7)); assert.notEqual(run(7), run(8)); assert.ok(run(7).split(',').length > 6);
  const w = new WeatherCycle(1, 'tablecloth'); w.blend = 1; assert.equal(w.at(1000).inCloud, true); assert.equal(w.at(300).inCloud, false); assert.ok(w.at(1000).vis < w.at(300).vis);
  assert.ok(w.at(1000).wind > w.at(100).wind); assert.ok(!new WeatherCycle(1, 'clear').at(1050).inCloud);
  assert.ok(Object.keys(WEATHER).every(k => WEATHER[k].vis > 0 && WEATHER[k].wind <= 1)); assert.equal(w.force('nope'), false);
});
test('dassie: sunbathes, goes alert, flees to cover, returns when calm; running scares from farther', () => {
  const d = new Dassie('d1', 0, 0, 3); d.tick(0.1, 50, 0, 1); assert.equal(d.state, 'sun');
  d.tick(0.1, 6, 0, 1); assert.equal(d.state, 'alert'); for (let i = 0; i < 40; i++) d.tick(0.1, 3, 0, 1); assert.ok(['flee', 'hide'].includes(d.state));
  for (let i = 0; i < 40; i++) d.tick(0.1, 3, 0, 1); assert.equal(d.state, 'hide'); assert.ok(d.hidden && !d.photographable(3, 0));
  for (let i = 0; i < 200; i++) d.tick(0.1, 60, 0, 0); assert.equal(d.state, 'sun'); assert.ok(d.photographable(5, 0));
  const r = new Dassie('d2', 0, 0, 3); r.tick(0.1, 11, 0, 5); assert.equal(r.state, 'alert'); const w = new Dassie('d3', 0, 0, 3); w.tick(0.1, 11, 0, 1); assert.equal(w.state, 'sun');
});
test('baboon: goes curious then bold, steals once, can be scared off by charging, cools down', () => {
  const b = new Baboon('b1', 0, 0, 5); let ev = null; b.tick(0.1, 15, 0, 1, false); assert.equal(b.state, 'curious');
  for (let i = 0; i < 600 && !ev; i++) ev = b.tick(0.1, 0, 0, 0, false) || ev; assert.equal(ev, 'steal'); assert.equal(b.state, 'flee'); assert.ok(b.cool > 30);
  const c = new Baboon('b2', 0, 0, 5); c.state = 'bold'; c.x = 6; c.z = 0; assert.equal(c.tick(0.1, 0, 0, 5, true), 'scared'); assert.equal(c.state, 'flee');
  for (let i = 0; i < 100; i++) b.tick(0.1, 0, 0, 0, false); assert.ok(b.state !== 'bold', 'does not steal again during cooldown');
});
test('surface exclusion: nothing grows on the tread, verge or cliff', () => {
  const q = trail.at(900); assert.ok(!plantAllowed(trail, q.x, q.z, 0.2)); assert.ok(!plantAllowed(trail, q.x + 1.5, q.z, 0.2)); assert.ok(plantAllowed(trail, q.x + 12, q.z + 12, 0.2)); assert.ok(!plantAllowed(trail, q.x + 12, q.z + 12, 1.2));
});
test('compass and time formatting', () => {
  assert.equal(Math.round(compassDeg(Math.PI)), 0); assert.equal(Math.round(compassDeg(Math.PI / 2)), 90); assert.equal(compassName(compassDeg(0)), 'S'); assert.equal(compassName(compassDeg(-Math.PI / 2)), 'W'); assert.equal(fmtTime(125), '2:05');
});

import { planPeak, routeTo, peakMedal, peakPar, nextHit } from '../projects/templates/open-world/peaklogic.js';
test('peak challenge: finds a summit, routes to it, checkpoints reachable in order, medals scale', () => {
  const hill = (x, z) => 600 + 400 * Math.exp(-((x - 1500) ** 2 + (z + 800) ** 2) / 1e6);
  const p = planPeak(hill, 0, 0); assert.ok(p, 'peak found'); assert.ok(p.gain > 100, 'gain ' + p.gain); assert.ok(Math.hypot(p.x - 1500, p.z + 800) < 700, 'near the hill');
  const r = routeTo(p.start, p, 20); assert.equal(r.stations.length, 4); assert.ok(r.length > 300);
  const T = new Trail(r.pts); assert.ok(T.maxGap() <= 20.5); assert.ok(Math.abs(T.length - r.length) < 1);
  const reached = new Set(); for (let s = 0; s <= r.length; s += 10) { const q = T.at(s), h = nextHit(r.stations, T.at.bind(T), reached, q.x, q.z); if (h) reached.add(h.id); }
  assert.deepEqual([...reached], ['c1', 'c2', 'c3', 'top']);
  assert.equal(nextHit(r.stations, T.at.bind(T), new Set(), p.x, p.z), null, 'cannot skip to the top');
  assert.equal(peakMedal(2000, 300, peakPar(2000, 300) * 0.5), 'gold'); assert.equal(peakMedal(2000, 300, peakPar(2000, 300) * 3), 'finisher');
  assert.equal(planPeak(() => 20, 0, 0), null, 'flat ground has no peak'); assert.equal(planPeak(() => -5, 0, 0), null, 'sea has no peak');
});
