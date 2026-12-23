import test from 'node:test'; import assert from 'node:assert/strict';
import { STORY, SIDE, HUBS, TOWNS, tick, nextStory, progress, sideFor, goods, till } from '../projects/templates/open-world/quests.js';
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
