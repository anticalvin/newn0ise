import test from 'node:test'; import assert from 'node:assert/strict';
import { STORY, SIDE, HUBS, TOWNS, tick, nextStory, progress, sideFor, sidesFrom, fair, goods, till } from '../projects/templates/open-world/quests.js';
import { readFileSync } from 'node:fs';
const man = JSON.parse(readFileSync(new URL('../data/world/za/manifest.json', import.meta.url)));
const c = { x: 0, z: 0, driving: false, vc: null, speed: 0, stars: 0, holding: false, foes: 0, event: null };
test('every story place is a real coordinate inside its own city, and every step has words', () => {
  for (const [k, l] of Object.entries(STORY)) { const [s, w, n, e] = man.regions[k].bbox, inside = ([a, b]) => a > s && a < n && b > w && b < e; assert.ok(inside([HUBS[k].lat, HUBS[k].lon]), k); assert.equal(l.length, 4);
    for (const q of l) { assert.ok(q.intro && q.pay > 0); for (const st of q.steps) { assert.ok(st.text, q.id); if (Array.isArray(st.at)) assert.ok(inside(st.at), q.id + ' ' + st.text); } } }
});
test('ids are unique', () => { const ids = [...Object.values(STORY).flat(), ...SIDE].map(q => q.id); assert.equal(new Set(ids).size, ids.length); });
test('go: distance, vehicle, on foot and stopping all count', () => {
  const s = { at: { x: 10, z: 0 } }; assert.equal(tick({ do: 'go', r: 5 }, s, c, 0.1), 'far'); assert.equal(tick({ do: 'go', r: 12 }, s, c, 0.1), 'done'); assert.equal(tick({ do: 'go', r: 12, by: 'car' }, s, c, 0.1), 'car');
  assert.equal(tick({ do: 'go', r: 12, stop: 1 }, s, { ...c, driving: true, speed: 9 }, 0.1), 'stop'); assert.equal(tick({ do: 'go', r: 12, by: 'foot' }, s, { ...c, driving: true }, 0.1), 'foot');
});
test('hold needs an unbroken hold; a limit fails the step', () => {
  const st = { do: 'hold', secs: 1, r: 4 }, s = { at: { x: 0, z: 0 } }; assert.equal(tick(st, s, c, 0.1), 'ready'); for (let i = 0; i < 6; i++) assert.equal(tick(st, s, { ...c, holding: true }, 0.1), 'holding'); tick(st, s, c, 0.1); assert.equal(s.h, 0);
  let r; for (let i = 0; i < 12 && r !== 'done'; i++) r = tick(st, s, { ...c, holding: true }, 0.1); assert.equal(r, 'done'); assert.equal(tick({ do: 'go', limit: 2 }, { t: 1.95 }, c, 0.1), 'fail');
});
test('fight, ride, bring, lose and shop events', () => {
  assert.equal(tick({ do: 'fight', r: 60 }, { at: { x: 0, z: 0 } }, c, 0.1), 'fight'); assert.equal(tick({ do: 'fight', r: 60 }, { at: { x: 0, z: 0 }, spawned: true }, c, 0.1), 'done'); assert.equal(tick({ do: 'ride', vc: 'taxi' }, {}, { ...c, driving: true, vc: 'sedan' }, 0.1), 'car'); assert.equal(tick({ do: 'ride', vc: null }, {}, { ...c, driving: true, vc: 'sedan' }, 0.1), 'done');
  assert.equal(tick({ do: 'bring', vc: 'taxi', r: 9 }, { at: { x: 0, z: 0 } }, { ...c, driving: true, vc: 'taxi' }, 0.1), 'done'); assert.equal(tick({ do: 'lose' }, {}, { ...c, stars: 2 }, 0.1), 'hot'); assert.equal(tick({ do: 'rob', kind: 'jeweller' }, {}, { ...c, event: 'rob:spaza' }, 0.1), 'far'); assert.equal(tick({ do: 'rob', kind: 'jeweller' }, {}, { ...c, event: 'rob:jeweller' }, 0.1), 'done');
});
test('story order, side jobs and shops are stable', () => {
  assert.equal(nextStory('durban', {}).id, 'db1'); assert.equal(nextStory('durban', { db1: 1 }).id, 'db2'); assert.equal(nextStory('durban', { db1: 1, db2: 1, db3: 1, db4: 1 }), null); assert.deepEqual(progress('durban', { db1: 1 }), { done: 1, of: 4 });
  for (const w of ['city', 'trail', 'road']) for (let i = 0; i < 50; i++) { const q = sideFor(w, i / 50); assert.equal(q.where, w); assert.equal(q, sideFor(w, i / 50)); } assert.ok(goods('durban').some(g => /Bunny/.test(g[0]))); assert.ok(till(0.5, 18) > till(0.5, 9));
});
test('every town with a note is a real place in the shipped data', () => {
  const have = new Set([...JSON.parse(readFileSync(new URL('../data/world/za/national.json', import.meta.url))).places, ...JSON.parse(readFileSync(new URL('../data/world/za/localities.json', import.meta.url))).places].map(p => p.n)); for (const n of Object.keys(TOWNS)) assert.ok(have.has(n), n);
});

test('every story point in every city is on dry land, close to a road', async () => {
  const fs = await import('node:fs'), root = new URL('../data/world/za/', import.meta.url), man = JSON.parse(fs.readFileSync(new URL('manifest.json', root)));
  const { RegionFrame } = await import('../projects/templates/open-world/georef.js'), { HeightField } = await import('../projects/templates/open-world/terrain.js'), Q = await import('../projects/templates/open-world/quests.js');
  const tiles = {}, tile = (c, k) => { const id = c + k; if (!(id in tiles)) { const e = man.regions[c].tiles[k]; const t = e && JSON.parse(fs.readFileSync(new URL(e.file, root))); tiles[id] = t ? { t, hf: new HeightField(t) } : null; } return tiles[id]; };
  for (const city of Object.keys(Q.STORY)) {
    const m = man.regions[city], f = new RegionFrame(m.zone, m.e0, m.n0, true), pts = new Map(), walk = o => { if (Array.isArray(o) && o.length === 2 && typeof o[0] === 'number' && o[0] < -20 && o[1] > 15) pts.set(o.join(), o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
    walk(Q.STORY[city]); walk([[Q.HUBS[city].lat, Q.HUBS[city].lon]]); assert.ok(pts.size > 3);
    for (const [lat, lon] of pts.values()) {
      const p = f.toLocal(lat, lon), T = m.tile, tx = Math.floor(p.x / T), tz = Math.floor(p.z / T), here = tile(city, tx + '_' + tz); assert.ok(here, `${city} ${lat},${lon} has no map tile`);
      const h = here.hf.at(p.x - tx * T, p.z - tz * T); assert.ok(h > 0.6, `${city} ${lat},${lon} is in the water (${h.toFixed(1)} m)`); let best = 1e9;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = tile(city, (tx + a) + '_' + (tz + b)); if (q) for (const r of q.t.roads) for (let i = 2; i < r.p.length; i += 2) { const ax = r.p[i - 2] / 10 + (tx + a) * T, az = r.p[i - 1] / 10 + (tz + b) * T, ex = r.p[i] / 10 + (tx + a) * T - ax, ez = r.p[i + 1] / 10 + (tz + b) * T - az, u = Math.max(0, Math.min(1, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(p.x - ax - ex * u, p.z - az - ez * u)); } }
      assert.ok(best < 130, `${city} ${lat},${lon} is ${Math.round(best)} m from a road`);
    }
  }
});

const all = SIDE, KIND = ['house', 'flats', 'office', 'shop', 'shed'], IN = ['enter', 'take', 'safe', 'knock', 'talk', 'floor', 'flat', 'flatknock', 'out'], ON = ['photo', 'paint', 'spray', 'bout', 'game', 'sold', 'in:take', 'in:safe'];
test('side jobs are many and unalike: no two share a shape, and between them they use every system', () => {
  assert.ok(all.filter(q => q.where === 'city').length >= 28, 'city ' + all.filter(q => q.where === 'city').length); const uses = new Set(); for (const q of all) { assert.ok(q.pay > 0 && q.intro.length > 30 && q.who.length > 1, q.id); for (const st of q.steps) { assert.ok(st.text, q.id); uses.add(st.do + (st.mode || st.event || st.what || '')); if (st.do === 'in') assert.ok(KIND.includes(st.kind) && IN.includes(st.what), q.id); if (st.do === 'on') assert.ok(ON.includes(st.event), q.id + ' ' + st.event); } } assert.ok(uses.size >= 22, uses.size + ' kinds of step');
  const shape = q => q.steps.map(s => s.do + (s.mode || s.event || s.what || '') + (s.by || '')).join(' '), n = new Map(); for (const q of all) n.set(shape(q), (n.get(shape(q)) || 0) + 1); assert.ok(Math.max(...n.values()) <= 3, JSON.stringify([...n].filter(a => a[1] > 3)));
});
test('inland nobody asks for a boat', () => { for (let i = 0; i < 200; i++) assert.ok(!sideFor('city', i / 200, false).sea); });
test('indoors: the right building, the right thing, as many times as asked, and quietly when it has to be', () => {
  const st = { do: 'in', what: 'take', kind: 'house', n: 2, quiet: 1, r: 18 }, s = { at: { x: 0, z: 0, id: 7 } }; assert.equal(tick(st, s, c, .1), 'door'); assert.equal(tick(st, s, { ...c, inside: true, here: 9, event: 'in:take' }, .1), 'door'); assert.equal(tick(st, s, { ...c, inside: true, here: 7, event: 'in:take' }, .1), 'inside'); assert.equal(tick(st, s, { ...c, inside: true, here: 7, event: 'in:take' }, .1), 'done');
  assert.equal(tick(st, { at: { x: 0, z: 0, id: 7 } }, { ...c, inside: true, here: 7, event: 'in:seen' }, .1), 'fail'); assert.equal(tick({ do: 'in', what: 'enter' }, { at: { x: 0, z: 0, id: 7 } }, { ...c, inside: true, here: 7 }, .1), 'done');
  const out = { at: { x: 0, z: 0, id: 7 } }, leave = { do: 'in', what: 'out' }; assert.equal(tick(leave, out, { ...c, inside: true, here: 7 }, .1), 'inside'); assert.equal(tick(leave, out, { ...c, inside: false, here: 7 }, .1), 'done');
});
test('events, modes and staying out', () => { const s = {}; assert.equal(tick({ do: 'on', event: 'photo', n: 2 }, s, { ...c, event: 'photo' }, .1), 'todo'); assert.equal(tick({ do: 'on', event: 'photo', n: 2 }, s, { ...c, event: 'photo' }, .1), 'done'); assert.equal(tick({ do: 'on', event: 'photo', r: 5 }, { at: { x: 50, z: 0 } }, { ...c, event: 'photo' }, .1), 'far'); assert.equal(tick({ do: 'mode', mode: 'boat' }, {}, { ...c, mode: 'boat' }, .1), 'done'); const k = {}; let r; for (let i = 0; i < 25; i++) r = tick({ do: 'stay', mode: 'boat', secs: 2 }, k, { ...c, mode: 'boat' }, .1); assert.equal(r, 'done'); });
test('a time limit is never shorter than the road there, and never shorter than written', () => {
  assert.equal(fair({ do: 'go', by: 'car' }, 900), 0); assert.equal(fair({ do: 'go', by: 'car', limit: 55 }, 200), 55); assert.ok(fair({ do: 'go', by: 'car', limit: 55 }, 1728) >= 1728 / 13); assert.ok(fair({ do: 'go', by: 'foot', limit: 85 }, 673) >= 673 / 5);
  const st = { do: 'go', at: 'x', limit: 5 }, s = { t: 6, limit: 20, at: { x: 100, z: 0 } }; assert.equal(tick(st, s, c, .1), 'far'); assert.equal(tick(st, { t: 6, at: { x: 100, z: 0 } }, c, .1), 'fail');
});
test('a job that cannot be done here hands over to another of the same sort, never to one that needs the sea', () => {
  for (const q of SIDE) { const l = sidesFrom(q); assert.equal(l[0], q); assert.equal(new Set(l).size, l.length); assert.ok(l.length > 1 && l.every(o => o.where === q.where && (o === q || !o.sea)), q.id); }
});
