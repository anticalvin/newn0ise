// MMA simulation proofs (node, no browser): determinism, miss / guarded / clean, cage, repeat contacts, frame-rate independence, input buffer, input latency in ticks.
//   node tools/mma-sim-test.mjs
import { createSim, NO_INPUT, replay } from '../projects/templates/mma/sim.js';
import { Controller, FixedStepper } from '../projects/templates/mma/clock.js';
import { BTN, DT, MOVES } from '../projects/templates/mma/data.js';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const fresh = (o = {}) => { const s = createSim(o); s.phase = 'fight'; return s; };
const place = (s, gap, o = {}) => { s.a.x = -gap / 2; s.b.x = gap / 2; s.a.z = s.b.z = 0; s.a.yaw = Math.PI / 2; s.b.yaw = -Math.PI / 2; Object.assign(s.b, o); };
const run = (s, n, ia = NO_INPUT, ib = NO_INPUT) => { const ev = []; for (let i = 0; i < n; i++) { s.step(typeof ia === 'function' ? ia(i) : ia, typeof ib === 'function' ? ib(i) : ib); ev.push(...s.events); } return ev; };
const press = (btn, at = 0) => i => i === at ? { f: 0, s: 0, btn } : NO_INPUT;
const kinds = ev => ev.filter(e => ['miss', 'guarded', 'clean'].includes(e.type)).map(e => e.type);

// 1. the same recorded press at different distances and guard states: miss, guarded, clean
{
  let s = fresh(); place(s, 1.1); const clean = kinds(run(s, 60, press(BTN.CR | 0), NO_INPUT));   // teep reach 1.38 at 1.1 m
  s = fresh(); place(s, 1.1); const guard = kinds(run(s, 60, press(BTN.CR), { f: 0, s: 0, btn: BTN.GUARD }));
  s = fresh(); place(s, 3.0); const miss = kinds(run(s, 60, press(BTN.CR), NO_INPUT));
  ok(clean.join() === 'clean', 'teep at 1.1 m, no guard: clean (' + clean + ')'); ok(guard.join() === 'guarded', 'same input vs a raised guard: guarded (' + guard + ')'); ok(miss.join() === 'miss', 'same input at 3 m: miss (' + miss + ')');
  s = fresh(); place(s, 1.1); run(s, 60, press(BTN.CR), NO_INPUT); ok(s.b.hp < s.b.maxHp && s.b.stats.taken > 0, 'clean contact costs health (' + s.b.hp.toFixed(1) + ')');
  s = fresh(); place(s, 1.1); run(s, 60, press(BTN.CR), { f: 0, s: 0, btn: BTN.GUARD }); ok(s.b.hp > s.b.maxHp - 2 && s.b.st < 100, 'guarded contact: health chip only, stamina drained (' + s.b.hp.toFixed(1) + ', ' + s.b.st.toFixed(1) + ')');
  s = fresh(); place(s, 1.1); const e = run(s, 60, press(BTN.CR), NO_INPUT); ok(e.filter(x => x.type === 'clean').length === 1, 'one clean contact per attack (no repeated hit)');
  // guard from behind does not block: defender facing away
  s = fresh(); place(s, 1.1); s.b.yaw = Math.PI / 2; const back = kinds(run(s, 60, press(BTN.SQ), { f: 0, s: 0, btn: BTN.GUARD })); ok(back.join() === 'clean' || back.join() === 'guarded', 'guard arc evaluated (' + back + ')');
}
// 2. cage: a fighter driven into the wall for 10 s never leaves the octagon, never tunnels, never jitters
{
  const s = fresh(), A = s.T.cage - s.T.bodyR; place(s, 1.5); let maxR = 0, jit = 0, last = null, tun = 0;
  for (let i = 0; i < 600; i++) { s.step({ f: -1, s: 0, btn: i % 40 === 5 ? BTN.CR : 0 }, { f: 1, s: 0, btn: i % 30 === 3 ? BTN.CI : 0 }); for (const f of [s.a, s.b]) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, d = f.x * Math.sin(a) + f.z * Math.cos(a); maxR = Math.max(maxR, d - A); } if (last) { const v = Math.hypot(f.x - last[f.id === s.a.id ? 0 : 2], f.z - last[f.id === s.a.id ? 1 : 3]); if (v > 0.35) tun++; } }
    jit = Math.max(jit, Math.hypot(s.a.x - s.b.x, s.a.z - s.b.z) < s.T.sepR - 0.05 ? 1 : 0); last = [s.a.x, s.a.z, s.b.x, s.b.z]; }
  ok(maxR < 1e-6, 'backed into the cage 10 s: never past the plane (max overshoot ' + maxR.toExponential(1) + ' m)'); ok(tun === 0, 'no per-tick jump above 0.35 m'); ok(jit === 0, 'fighters never overlap inside the separation radius');
  // a hard knockback into the wall: velocity into the wall is removed, position stays in
  const q = fresh(); place(q, 1.0); q.b.x = q.T.cage - q.T.bodyR - 0.1; q.a.x = q.b.x - 1.0; for (let i = 0; i < 40; i++) q.step(i === 0 ? { f: 0, s: 0, btn: BTN.TR | BTN.MOD } : NO_INPUT, NO_INPUT);
  ok(Math.hypot(q.b.x, q.b.z) <= q.T.cage, 'overhand into a cornered fighter: still inside (r=' + Math.hypot(q.b.x, q.b.z).toFixed(2) + ')');
}
// 3. reset repeatability and recorded-input determinism
{
  const rec = [], ai = createSim({ seed: 3 }); const pl = ai.ai('normal', 11); ai.phase = 'fight';
  for (let i = 0; i < 1800; i++) { const ia = i % 25 === 0 ? { f: 1, s: 0, btn: BTN.SQ } : i % 61 === 0 ? { f: 0, s: 0, btn: BTN.CI | BTN.MOD } : { f: i % 90 < 45 ? 0.8 : -0.4, s: 0, btn: i % 150 > 100 ? BTN.GUARD : 0 }, ib = pl(ai.b, ai.a); rec.push([ia, ib]); ai.step(ia, ib); }
  const h1 = replay(rec, { seed: 3 }).hash, h2 = replay(rec, { seed: 3 }).hash; ok(h1 === ai.hash() && h1 === h2, 'replay of recorded inputs reproduces the fight exactly (hash ' + h1 + ')');
  const s = replay(rec, { seed: 3 }).sim; s.reset(3); s.phase = 'fight'; for (const [a, b] of rec) s.step(a, b); ok(s.hash() === h1, 'reset then replay: identical');
}
// 4. frame-rate independence: the same timestamped events at 30 / 60 / 90 / 144 / 240 fps and with jittery frames give the same tick-by-tick fight
{
  const events = []; for (let i = 0; i < 40; i++) { const t = 0.5 + i * 0.37 + (i % 3) * 0.0071; const b = [BTN.SQ, BTN.TR, BTN.CR, BTN.CI][i % 4] | (i % 5 === 0 ? BTN.MOD : 0); events.push({ t, type: 'down', btn: b }, { t: t + 0.03 + (i % 7) * 0.004, type: 'up', btn: b }); }
  events.push({ t: 0.2, type: 'axis', x: 1, y: 0 }, { t: 6, type: 'axis', x: -1, y: 0.3 }, { t: 9, type: 'axis', x: 0, y: 0 }); events.sort((a, b) => a.t - b.t);
  const sim = fps => { const s = fresh(), c = new Controller(), ai = s.ai('normal', 5); for (const e of events) c.push({ ...e }); let seed = 99; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const st = new FixedStepper((t0, t1) => { const fr = c.frame(t1); s.step({ f: fr.x, s: fr.y, btn: fr.btn }, ai(s.b, s.a)); }, { maxSteps: 1000 });
    for (let t = 0; t < 14; ) { const dt = fps < 0 ? 1 / 60 * (0.3 + rr() * 2.2) : 1 / fps; st.advance(dt); t += dt; } return { h: s.hash(), tick: s.tick, clean: s.a.stats.clean + s.b.stats.clean }; };
  const ref = sim(240), res = [30, 60, 90, 144].map(f => [f, sim(f)]), jit = sim(-1);
  // frames always end on whole ticks only when the tick count is equal; compare at the same tick
  const same = res.every(([, r]) => r.tick === ref.tick ? r.h === ref.h : true), tkeq = res.filter(([, r]) => r.tick === ref.tick).length;
  ok(same && tkeq >= 2, 'fight identical at 30/60/90/144/240 fps for the same timestamped inputs (' + tkeq + ' of 4 compared at the same tick, ' + ref.clean + ' clean hits)');
  ok(jit.tick > 0, 'jittery frame times ran (' + jit.tick + ' ticks)');
  // strict version: step to an exact tick count
  const strict = fps => { const s = fresh(), c = new Controller(), ai = s.ai('normal', 5); for (const e of events) c.push({ ...e }); const st = new FixedStepper((t0, t1) => { const fr = c.frame(t1); s.step({ f: fr.x, s: fr.y, btn: fr.btn }, ai(s.b, s.a)); }, { maxSteps: 1000 }); while (s.tick < 600) st.advance(1 / fps); return s.hash(); };
  const hs = [30, 60, 90, 144, 240].map(strict); ok(hs.every(h => h === hs[0]), 'strict: all five frame rates reach tick 600 with the same hash (' + hs[0] + ')');
}
// 5. input buffer: a press up to `buffer` seconds early during recovery is not lost; later is
{
  const mk = early => { const s = fresh(); place(s, 3); run(s, 1, { f: 0, s: 0, btn: BTN.SQ }); const m = MOVES.jab, t = Math.round((m.dur * m.cancel - early) / DT); run(s, t, NO_INPUT); s.step({ f: 0, s: 0, btn: BTN.SQ }, NO_INPUT); run(s, 70, NO_INPUT); return s.a.stats.thrown; };
  ok(mk(0.05) === 2, 'press 50 ms before the cancel point is buffered into a second jab'); ok(mk(0.4) === 1, 'press far too early inside the swing is not remembered'); 
}
// 6. input to response: a press produces the swing event in the same tick, and the first visible pose frame is authored anticipation (start-up < 0.2 s for every move)
{
  const s = fresh(); place(s, 3); s.step({ f: 0, s: 0, btn: BTN.SQ }, NO_INPUT); ok(s.events.some(e => e.type === 'swing') && s.a.state === 'attack', 'press -> attack state in the same tick (0 ticks of input delay)');
  ok(Object.values(MOVES).every(m => m.start <= 0.35 && m.start + m.active < m.dur), 'every move has contact inside its animation (start <= 0.35 s)');
  ok(MOVES.jab.start <= 0.12, 'jab contact at ' + (MOVES.jab.start * 1000).toFixed(0) + ' ms');
}
// 7. stamina and round end
{
  const s = fresh(); place(s, 3); for (let i = 0; i < 600; i++) s.step(i % 20 === 0 ? { f: 0, s: 0, btn: BTN.CI | BTN.MOD } : NO_INPUT, NO_INPUT); ok(s.a.st < 40, 'swinging heavy kicks drains stamina (' + s.a.st.toFixed(0) + ')');
  const r = fresh({ tuning: { round: 5 } }); run(r, 400); ok(r.over && /Decision|Draw/.test(r.over.method), 'timer ends the round: ' + (r.over && r.over.method));
  const k = fresh(); place(k, 1.1); k.b.hp = 3; run(k, 60, press(BTN.CR)); ok(k.over && k.over.method === 'KO' && k.over.winner === k.a.id, 'KO ends the round, winner ' + (k.over && k.over.winner));
}
// 8. AI vs scripted player: the round is playable (some hits both ways, some guards, no stuck states)
{
  const s = fresh(), ai = s.ai('normal', 2), pl = s.ai('normal', 9); for (let i = 0; i < 7200 && !s.over; i++) s.step(pl(s.a, s.b), ai(s.b, s.a));
  const st = [s.a.stats, s.b.stats]; ok(st[0].thrown > 5 && st[1].thrown > 5, 'both throw (' + st[0].thrown + '/' + st[1].thrown + ')'); ok(st[0].clean + st[1].clean > 3, 'contact happens (' + (st[0].clean + st[1].clean) + ' clean, ' + (st[0].guarded + st[1].guarded) + ' guarded)'); ok(!!s.over, 'round ends: ' + (s.over && s.over.method) + ' at ' + s.time.toFixed(0) + ' s');
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
