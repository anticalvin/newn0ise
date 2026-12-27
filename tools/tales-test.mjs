// The stories: every way through every chapter ends, and ends as something. node --test tools/tales-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { FRIENDS, TALES, holds, said, open, perks, ending } from '../projects/templates/open-world/tales.js'; import { tick } from '../projects/templates/open-world/quests.js'; import { frame } from '../projects/templates/open-world/talkcam.js';
/* plays a chapter every possible way */
function* ways(t, steps, i, facts, path = []) {
  assert.ok(path.length < 60, t.id + ' never ends'); while (steps[i] && !holds(steps[i], facts)) i++; const st = steps[i]; if (!st) { yield { facts, path }; return; }
  if (st.do !== 'meet') { yield* ways(t, steps, i + 1, facts, [...path, st.text]); return; }
  const l = said(st.lines, facts); assert.ok(l.length, t.id + ': nothing to say at ' + st.text); const ask = (st.ask || [{ t: 'Right' }]).filter(a => holds(a, facts)); assert.ok(ask.some(a => !a.cost), t.id + ': no free answer');
  for (const a of ask) { const n = [...steps]; if (a.then) n.splice(i + 1, 0, ...a.then); yield* ways(t, n, i + 1, a.set ? { ...facts, [a.set]: 1 } : facts, [...path, a.t]); }
}
const before = { receipt: [{}], road: [{}] };
test('every way through every chapter ends as one of its endings, and every ending can be reached', () => {
  const ends = id => Object.keys(TALES.find(t => t.id === id).ends); let n = 0;
  for (const t of TALES) { let starts = [{}]; if (t.id === 'remembers') { starts = []; for (const a of ends('receipt')) for (const b of ends('road')) for (const c of ends('table')) for (const d of ends('echoes')) starts.push({ [a]: 1, [b]: 1, [c]: 1, [d]: 1 }); }
    const got = new Set(); for (const s of starts) for (const w of ways(t, t.steps, 0, s)) { n++; const e = Object.keys(t.ends).filter(k => w.facts[k]); assert.equal(e.length, 1, t.id + ' ended ' + e); got.add(ending(t, w.facts)); } assert.deepEqual([...got].sort(), Object.keys(t.ends).sort(), t.id); }
  console.log(n, 'ways through'); void before;
});
test('chapters open in an order with no dead end', () => { const done = {}; for (let i = 0; i < 9; i++) for (const t of TALES) if (!done[t.id] && open(t, done)) done[t.id] = Object.keys(t.ends)[0]; assert.equal(Object.keys(done).length, TALES.length); assert.ok(!open(TALES.at(-1), {})); });
test('how it ended changes what you pay and get, once each', () => { assert.deepEqual(perks({}), { sell: 1, taxi: 1, club: 0, respect: 1, names: false }); assert.deepEqual(perks({ receipt: 'guitar:fair', road: 'route:war', table: 'club:mine' }), { sell: 1.2, taxi: .5, club: 500, respect: 1, names: false }); assert.equal(perks({ road: 'route:sold' }).taxi, 1.5); });
test('meeting and chasing', () => { const c = { x: 0, z: 0 }, at = { x: 1, z: 0 }; assert.equal(tick({ do: 'meet', r: 3 }, { at: { x: 40, z: 0 } }, c, .1), 'far'); assert.equal(tick({ do: 'meet', r: 3 }, { at }, c, .1), 'todo'); assert.equal(tick({ do: 'meet' }, { at, met: true }, c, .1), 'done'); assert.equal(tick({ do: 'chase' }, {}, c, .1), 'far'); assert.equal(tick({ do: 'chase' }, { lost: true }, c, .1), 'fail'); assert.equal(tick({ do: 'chase' }, { met: true }, c, .1), 'done'); });
test('the camera is never inside either of two people, whichever way they stand', () => { for (let a = 0; a < 6.28; a += .5) for (const d of [.9, 1.6, 2.6]) for (let s = 0; s < 3; s++) { const p = { x: 0, z: 0, y: 5 }, q = { x: Math.sin(a) * d, z: Math.cos(a) * d, y: 5.2 }, f = frame(p, q, s); for (const m of [p, q]) assert.ok(Math.hypot(f.from.x - m.x, f.from.z - m.z) > .42, `${s} ${d}`); } });
test('everybody who stands about afterwards belongs to an ending', () => { const all = new Set(TALES.flatMap(t => Object.keys(t.ends))); for (const k in FRIENDS) { assert.ok(all.has(k), k); assert.ok(FRIENDS[k].length > 2); } });
test('the newer chapters: money that is promised is paid, cargo is loaded before it is asked for, and a search stays in one building', async () => {
  const { chapters, EVERY_DAY, AFTER } = await import('../projects/templates/open-world/chapters.js'); void chapters;
  for (const t of TALES) { let loaded = false; for (const s of t.steps) { if (s.load) loaded = true; if (s.need) assert.ok(loaded, t.id + ': ' + s.text); } const homes = new Set(t.steps.filter(s => s.do === 'in').map(s => s.at.near.join() + s.kind)); assert.ok(homes.size < 2, t.id);
    for (const [k, [, what]] of Object.entries(t.ends)) { const m = /R (\d+) into EishBank/.exec(what); if (m) assert.equal(perks({ [t.id]: k }).club, +m[1], k); if (/crews think twice/.test(what)) assert.ok(perks({ [t.id]: k }).respect < 1, k); } }
  for (const k in EVERY_DAY) assert.ok(TALES.some(t => t.ends[k]), k); for (const k in AFTER) assert.ok(AFTER[k].every(l => l && typeof l === 'string'), k);
});
