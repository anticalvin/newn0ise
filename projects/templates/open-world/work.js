// Work you can walk up to. A shift is one task after another until you knock off, each a small mission of the usual kind (quests.js), so the map, the markers, the clock and the controller all work the same.
//   taxi    a rank marshal gives you a minibus: pick people up along the way, take them where they are going, paid by the head
//   police  a desk sergeant gives you a car and sends you to calls: fights, runners, statements, plates. Bring them in without a gun and it pays more; hurt a bystander and you are out
//   crew    whoever keeps a corner by day has errands: collect, carry, lean on the others. Work for a crew and its corners let you pass
//   rider   a shop with parcels: door to door against the clock, tips for being early
//   pads    a gym needs somebody to hold the pads (gym.js runs that game)
// Tasks, ranks and pay are pure (tools/work-test.mjs). Crews and people are made up; nothing here says how any of it is really done.
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { CREWS } from './turf.js';
import { dress, lookOf } from './looks.js';
import { palette } from './rig.js';

export const TRADES = {
  taxi: { name: 'Taxi driver', role: 'Rank marshal', pay: 'R 11 a head', vc: 'taxi', rank: ['Spare driver', 'Regular', 'Own route', 'Lead driver', 'Rank royalty'], who: ['Bra Sipho', 'Mama Joyce', 'Uncle Faizel', 'Bhut’ Themba'], says: ['My driver did not show up. There is a minibus, there is a full queue and there is you. Fill it and move.', 'You drive, they pay by the head. Do not leave empty and do not brake like a learner.'] },
  police: { name: 'Police officer', role: 'Desk sergeant', pay: 'R 260 a call', vc: 'police', rank: ['Reservist', 'Constable', 'Sergeant', 'Warrant officer', 'Captain'], who: ['Sergeant Nel', 'Sergeant Mokoena', 'Sergeant Daniels', 'Sergeant Govender'], says: ['We are four short tonight. Take a car, answer the radio, and keep your gun where it is unless you need it.', 'Every call is somebody’s worst day. Get there quickly and bring them in standing up.'] },
  crew: { name: 'Run with a crew', role: 'Keeps the corner by day', pay: 'R 320 a run', vc: null, rank: ['Nobody', 'Runner', 'Trusted', 'Right hand', 'Family'], who: ['Slim', 'Checkers', 'Two-Step', 'Vero'], says: ['You want in? Nobody walks in. You run first, you ask later.', 'I have errands. You have legs. Do not open anything.'] },
  rider: { name: 'Deliveries', role: 'Has parcels to send', pay: 'R 70 a drop', vc: null, rank: ['New face', 'Knows the streets', 'Fast hands', 'Never late', 'Legend'], who: ['Thandi', 'Mr Pillay', 'Oom Jan', 'Sis Lerato'], says: ['Phones ring, food gets cold. Take these round for me, any way you like.', 'Three doors, one of you. Early gets a tip.'] },
};
/* tasks done before each step up, and what a rank adds to the pay */
export const STEPS = [0, 4, 12, 28, 55];
export const level = n => STEPS.reduce((l, s, i) => n >= s ? i : l, 0);
export const wage = (base, n) => Math.round(base * (1 + level(n) * .12) / 5) * 5;
export const FARE = 11, SEATS = 15, STRIKES = 3;
/* what a minibus earns: by the head, a little more the further it went, less for every knock */
export const takings = (heads, km, bumps, n) => Math.max(0, wage(heads * (FARE + km * 4), n) - bumps * 15);
const go = (near, text, o = {}) => ({ do: 'go', at: { near }, text, r: 16, ...o }), hold = (near, text, secs, o = {}) => ({ do: 'hold', at: { near }, text, secs, r: 5, ...o }), fight = (near, n, crew, text, o = {}) => ({ do: 'fight', at: { near }, n, crew, text, r: 60, ...o }), pick = (l, r) => l[Math.floor(r * l.length) % l.length];
/* the next thing to do. n: tasks done in this trade, i: which task of this shift, r(k): 0..1 for this task, o: { crew } */
export function task(trade, n, i, r, o = {}) {
  const T = TRADES[trade], L = level(n), q = { id: 'shift:' + trade + ':' + i, shift: trade, name: T.name, who: [T.name], intro: '', steps: [] }, far = (a, b) => { const k = 1 + L * .12, lo = Math.round((a + r(9) * (b - a) * .5) * k); return [lo, Math.round(lo + (b - a) * .6 * k)]; };
  if (T.vc) q.steps.push(i ? { do: 'ride', vc: T.vc, text: trade === 'taxi' ? 'Get back in a minibus' : 'Get back in a police car' } : { do: 'ride', vc: T.vc, at: { near: [6, 90] }, park: true, text: trade === 'taxi' ? 'Take the minibus' : 'Take the police car' });
  if (trade === 'taxi') { q.pay = 0; q.steps.push({ do: 'on', event: 'work:run', at: { near: far(800, 1700) }, text: 'Pick people up and drive on', r: 18, fares: true }); return q; }
  if (trade === 'police') {
    const k = i === 0 ? 0 : Math.floor(r(1) * 4), crew = pick(CREWS, r(2))[0]; q.pay = wage([260, 300, 180, 240][k], n);
    if (k === 0) { q.name = 'Fight in the street'; q.steps.push(fight(far(240, 620), 2 + (L > 1 ? 1 : 0), crew, 'Break up the fight')); }
    else if (k === 1) { q.name = 'Somebody is running'; q.steps.push(fight(far(220, 560), 1, 'Runner', 'Catch the runner', { run: true, limit: 170 })); }
    else if (k === 2) { q.name = 'A statement'; const f = far(260, 700); q.steps.push(go(f, 'Drive to the caller', { by: 'car', stop: 1 }), hold(f, 'Take the statement', 2.4)); if (r(3) > .55) q.steps.push(fight([60, 190], 1, 'Runner', 'That is them. Catch the runner', { run: true, limit: 140 })); }
    else { q.name = 'Plates that do not match'; const f = far(260, 700); q.steps.push(go(f, 'Find the parked car', { by: 'car', stop: 1 }), hold(f, 'Check the car', 2)); if (r(3) > .4) q.steps.push(fight([14, 60], 2, crew, 'They want it back')); }
    return q;
  }
  if (trade === 'crew') {
    const k = i === 0 ? 0 : Math.floor(r(1) * 4), rival = pick(CREWS.filter(c => c[0] !== o.crew), r(2))[0]; q.pay = wage([320, 520, 380, 460][k], n);
    if (k === 0) { q.name = 'Round the doors'; const l = [[60, 220], [160, 340], [260, 460]].slice(0, 2 + (L > 0 ? 1 : 0)); l.forEach((f, j) => q.steps.push(hold(f, ['Collect the first envelope', 'And the second', 'The last one'][j], 1.6))); if (r(3) > .6) q.steps.push(fight([20, 90], 2, rival, rival + ' want those envelopes')); }
    else if (k === 1) { q.name = 'A message for ' + rival; q.steps.push(fight(far(200, 560), 2 + Math.min(2, L), rival, 'Make ' + rival + ' listen')); }
    else if (k === 2) { q.name = 'Do not open it'; const f = far(500, 1200); q.steps.push(hold([40, 160], 'Pick up the bag', 1.4), go(f, 'Get the bag across town', { limit: 150 }), hold(f, 'Hand it over', 1.2)); if (r(3) > .5) q.steps.splice(1, 0, { do: 'heat', stars: 1, text: 'Somebody talked. Police are looking for that bag' }); }
    else { q.name = 'Hold the corner'; q.steps.push(fight([20, 110], 2, rival, 'Keep ' + rival + ' off the corner'), fight([20, 110], 2 + (L > 1 ? 1 : 0), rival, 'They came back with friends')); }
    return q;
  }
  const a = far(140, 520), b = [a[0] + 60, a[1] + 260]; q.name = 'Parcel ' + (i + 1); q.pay = wage(70 + Math.round(r(4) * 5) * 10, n); q.tip = 60; q.steps.push(hold(r(5) > .5 ? a : b, 'Take it to the door', 1, { limit: 80, by: 'foot' })); return q;
}
/* where people wait: every so often along the way, never at either end. path: [{x,z}] */
export function waiting(path, r, gap = 170) { let L = 0; const s = [0]; for (let i = 1; i < path.length; i++) s.push(L += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)); const out = []; for (let d = 60 + r(20) * 50, k = 0; d < L - 90; d += gap * (.7 + r(21 + k) * .7), k++) { let i = 1; while (s[i] < d) i++; const a = path[i - 1], b = path[i], u = (d - s[i - 1]) / (s[i] - s[i - 1] || 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; out.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, n: 1 + Math.floor(r(40 + k) * 3.2) }); } return out; }
const RANKS = /^(taxirank|rank(cape|jozi|durban|square))$/, hail = ch => { ch.armR.up.rotation.set(-2.5, 0, -.25); ch.armR.lo.rotation.set(-.35, 0, 0); };

export class Work {
  constructor(life) { this.l = life; this.w = life.w; this.on = null; this.stops = []; this.stats = { shifts: 0, tasks: 0, heads: 0 }; }
  get me() { const m = this.l.data.me.work; return m && typeof m === 'object' ? m : this.l.data.me.work = {}; }
  done(t) { return this.me[t]?.n || 0; }
  /* how a crew sees you: tasks done for it */
  friend(crew) { return this.me.crews?.[crew] || 0; }
  passes(crew) { return this.friend(crew) >= 3; }
  /* ---- who hires, for life.js: people standing where the work is ---- */
  *staff() {
    const w = this.w, f = w.focus(); if (!w.regionKey) return;
    for (const t of w.tiles.values()) {
      if (t.state !== 'ready') continue; const S = w.stage?.sets.get(t.key); if (S && !t.marshals) { t.marshals = []; S.L.spots.forEach((s, i) => { if (!RANKS.test(s.q.name) || t.marshals.length > 1) return; const c = Math.cos(s.yaw), n = Math.sin(s.yaw), b = s.q.size[1] + .8, x = s.x + b * n + t.ox + c * 2, z = s.z + b * c + t.oz - n * 2; if (!w.bi.inside(x, z)) t.marshals.push({ id: 'work:taxi' + t.key + i, x, z, yaw: s.yaw, where: 'work', trade: 'taxi', name: pick(TRADES.taxi.who, h1(t.tx, t.tz, 501 + i)) }); }); }
      if (!t.senders) { t.senders = []; const l = (w.graph.byTile.get(t.key) || []).filter(e => e.cls.car && e.len > 20 && /^(primary|secondary|tertiary|residential|unclassified)$/.test(e.c)); if (l.length > 12 && h1(t.tx, t.tz, 514) < .4) { const e = l[Math.floor(h1(t.tx, t.tz, 511) * l.length)], p = this.l.spot(e, .3, h1(t.tx, t.tz, 512) > .5 ? 1 : -1); if (!w.bi.inside(p.x, p.z)) t.senders.push({ id: 'work:rider' + t.key, ...p, where: 'work', trade: 'rider', name: pick(TRADES.rider.who, h1(t.tx, t.tz, 513)) }); } }
      yield* t.marshals || []; yield* t.senders;
    }
    for (const s of w.police?.stations || []) { if (Math.hypot(s.x - f.x, s.z - f.z) > 3600) continue; if (!s.desk || s.deskOf !== w.frame) { const n = !w.tilePending(s.x, s.z) && w.graph.nearest(s.x, s.z, 120, true); if (n) { const a = this.l.spot(n.edge, n.t, 1), b = this.l.spot(n.edge, n.t, -1), p = Math.hypot(a.x - s.x, a.z - s.z) < Math.hypot(b.x - s.x, b.z - s.z) ? a : b; s.desk = { id: 'work:police' + Math.round(s.x) + '_' + Math.round(s.z), ...p, where: 'work', trade: 'police', name: pick(TRADES.police.who, h1(Math.round(s.x), Math.round(s.z), 521)), at: s.name }; s.deskOf = w.frame; } } if (s.desk) yield s.desk; }
    for (const s of this.l.turf?.list || []) if (!this.l.turf.live(s) && s.d < 900) { const crew = this.l.turf.crew(s)[0]; yield { id: 'work:crew' + s.id, x: s.x, z: s.z, yaw: s.yaw, where: 'work', trade: 'crew', name: pick(TRADES.crew.who, s.seed), crew }; }
  }
  car() { const Q = this.on && this.l.quest, id = Q?.step?.park && Q.s.parkedAs, a = id && this.w.sim.actors.get(id), c = this.w.car, me = this.w.walker; if (!a || this.w.driving) return null; const d = Math.hypot(a.x - me.x, a.z - me.z); return d < 3.4 && !(c.root.visible && Math.hypot(c.x - me.x, c.z - me.z) < d) ? a : null; }
  offer(o) { const T = TRADES[o.trade]; return this.on ? null : { name: T.name, pay: T.pay.replace(/^R /, ''), shift: o.trade }; }
  talk(o) {
    const w = this.w, T = TRADES[o.trade], n = this.done(o.trade), sh = w.shell, role = (o.crew ? o.crew + ' · ' : o.at ? o.at + ' · ' : '') + T.role; this.ask = o;
    if (this.on) return this.on.trade === o.trade ? sh.talk(o.name, role, this.on.n ? `That is ${this.on.n} done and R ${this.on.sum} made. Stopping here?` : 'You have not done anything yet.', [['life:work:stop', 'Knock off'], ['close', 'Keep going']]) : sh.talk(o.name, role, 'You are on somebody else’s clock. Finish there first.', [['close', 'Later'], ['life:work:stop', 'Knock off now']]);
    if (this.l.quest) return sh.talk(o.name, role, 'You look busy. Finish what you are doing and come back.', [['close', 'Later'], ['life:drop', 'Drop the current job']]);
    if (o.trade === 'police' && w.police?.stars) return sh.talk(o.name, role, 'There is a description on my desk and it looks a lot like you.', [['close', 'Leave quickly']]);
    if ((this.me.sacked?.[o.trade] || 0) > Date.now()) return sh.talk(o.name, role, 'After last time? Come back when I have forgotten.', [['close', 'Fair enough']]);
    const L = level(n), next = STEPS[L + 1]; sh.talk(o.name, role, pick(T.says, h1(n, 7, 531)) + (n ? ` You are ${T.rank[L].toLowerCase()} here${next ? `, ${next - n} more to move up` : ''}.` : ''), [['life:work:start', 'Start a shift', T.pay], ['close', 'Not today']], T.name);
  }
  act(a) { const w = this.w; w.play.close(); if (a === 'stop') return this.stop(); if (a === 'start' && this.ask) return this.begin(this.ask); if (a === 'pads') return this.l.gyms.start(this.l.gyms.at, 'pads'); if (a === 'turf') { const s = this.l.turf.on?.s; if (!s) return; this.l.turf.end(true); this.begin({ trade: 'crew', crew: this.l.turf.crew(s)[0], x: s.x, z: s.z, name: 'Vero' }); } }
  begin(o) {
    if (this.on || this.l.quest) return false; this.on = { trade: o.trade, boss: o.name, crew: o.crew || null, i: 0, n: 0, sum: 0, bad: 0, wait: 0, seed: Math.random() * 1e5 | 0, at: { x: o.x, z: o.z } }; this.stats.shifts++; const T = TRADES[o.trade]; if (this.w.police) this.w.police.duty = o.trade === 'police'; this.w.shell.card(T.name, T.rank[level(this.done(o.trade))] + (o.crew ? ' · ' + o.crew : '') + ' · talk to ' + o.name + ' or drop the job to stop', true); return this.give();
  }
  give() { const O = this.on, r = k => h1(O.seed, O.i, 540 + k), q = task(O.trade, this.done(O.trade), O.i, r, { crew: O.crew }); O.r = r; O.fare = null; this.clear(); const ok = this.l.start(q, O.i ? null : { x: O.at.x, z: O.at.z, name: O.boss }); if (!ok) this.stop(); else if (O.i) this.w.say(q.name + (q.pay ? ' · R ' + q.pay : ''), 3200); return ok; }
  /* a task of the shift came off (life.js win) */
  did(Q) {
    const O = this.on, w = this.w, l = this.l; if (!O) return; const M = this.me[O.trade] ||= { n: 0, made: 0 }, was = level(M.n), left = Q.s0 ?? 0; let pay = Q.q.pay || 0, note = '';
    if (O.trade === 'taxi') { const F = O.last || { heads: 0, km: 0, bumps: 0 }; pay = takings(F.heads, F.km, F.bumps, M.n); note = F.heads + (F.heads === 1 ? ' passenger' : ' passengers') + (F.bumps ? ', and complaints' : ''); this.stats.heads += F.heads; }
    else if (O.trade === 'rider') { const tip = Math.round(Q.q.tip * left / 5) * 5; if (tip >= 10) { pay += tip; note = 'R ' + tip + ' tip for being early'; } }
    else if (O.trade === 'police' && !O.shot) { pay += 60; note = 'no shots fired'; }
    O.shot = false; M.n++; M.made += pay; O.n++; O.sum += pay; O.i++; O.wait = 2.2; this.stats.tasks++; if (O.crew) { const C = this.me.crews ||= {}; C[O.crew] = (C[O.crew] || 0) + 1; if (C[O.crew] === 3) w.say(O.crew + ' know you now. Their corners let you pass', 4200); } if (pay) l.pay(pay); l.mood.did('win'); w.a.fx?.play?.('pickup', .8);
    const up = level(M.n); if (up > was) w.shell.card(TRADES[O.trade].rank[up], 'You moved up. Better pay from here', true); else w.say(`R ${pay}${note ? ' · ' + note : ''} · R ${O.sum} this shift`, 3600); l.save();
  }
  missed(why) { const O = this.on; if (!O) return; O.bad++; O.i++; O.wait = 2.6; if (/went down/.test(why)) return this.stop('They sent somebody else'); if (O.bad >= STRIKES) return this.sack('Three jobs gone wrong'); this.w.say(why + ` · strike ${O.bad} of ${STRIKES}`, 3400); }
  sack(why) { const O = this.on; if (!O) return; (this.me.sacked ||= {})[O.trade] = Date.now() + 8 * 60e3; this.stop(why, 'Sacked'); }
  stop(why, title = 'Shift over') { const O = this.on; if (!O) return; this.on = null; this.clear(); if (this.w.police) this.w.police.duty = false; if (this.l.quest?.q.shift) this.l.end(); this.w.shell.card(title, (why ? why + ' · ' : '') + (O.n ? `${O.n} done, R ${O.sum} made` : 'Nothing done'), true); this.l.save(); }
  /* something you did on duty (police.js crime): true when it is part of the job */
  allowed(e) { const O = this.on; if (O?.trade !== 'police') return false; if (e.kind === 'shot') O.shot = true; if (/^(fight|shot|hazard)$/.test(e.kind)) return true; if (this.l.foes.some(f => f.owner === 'quest' && Math.hypot(f.who.x - e.x, f.who.z - e.z) < 6)) return true; if (e.kind === 'crash' && (e.strength || 1) < .8) return true; if (e.kind !== 'kill' && ++O.bad < STRIKES) { this.w.say(`That was a member of the public · strike ${O.bad} of ${STRIKES}`, 3400); return true; } this.sack('A member of the public got hurt'); return false; }
  clear() { for (const s of this.stops) this.gone(s); this.stops.length = 0; }
  gone(s) { for (const ac of s.men || []) this.w.a.combat.remove(ac); s.men = null; s.dot?.removeFromParent(); s.dot = null; }
  update(dt) {
    const O = this.on, w = this.w, l = this.l, Q = l.quest; if (!O) return; if (!Q) { if ((O.wait -= dt) <= 0 && !w.play.panel && !w.home && !w.ko?.down) this.give(); return; } if (!Q.q.shift) return; const st = Q.step, s = Q.s;
    if (st.limit && s.limit) Q.s0 = Math.max(0, 1 - s.t / s.limit); if (st.fares) this.fares(dt, st, s); if (st.run && s.spawned) this.runner(dt, st);
  }
  /* the minibus: who is waiting, who is on, and what it was like */
  fares(dt, st, s) {
    const w = this.w, O = this.on, l = this.l, c = w.car, me = w.driving ? c : w.walker; if (!s.at) return; let F = O.fare;
    if (!F) { if (!s.at.snapped && Math.hypot(s.at.x - me.x, s.at.z - me.z) < 420) return; const path = w.graph.route({ x: me.x, z: me.z }, s.at, { maxNodes: 24000 }); F = O.fare = { heads: 0, bumps: 0, km: 0, v: 0, t: 0, x: me.x, z: me.z }; if (path?.length > 1) for (const p of waiting(path, O.r)) { const n = w.graph.nearest(p.x, p.z, 12, true); if (!n || /^(motorway|trunk)/.test(n.edge.c) || n.edge.r.deck || n.edge.r.bridge) continue; const a = l.spot(n.edge, n.t, 1), b = l.spot(n.edge, n.t, -1), q = (a.x - p.x) * p.dz - (a.z - p.z) * p.dx > 0 ? a : b; if (w.bi.inside(q.x, q.z)) continue; this.stops.push({ ...q, n: p.n, t: 0, id: O.seed + '_' + O.i + '_' + this.stops.length }); } }
    if (!F.named && !w.tilePending(s.at.x, s.at.z)) { F.named = true; F.to = w.graph.nearest(s.at.x, s.at.z, 60, true)?.edge.r.name || ''; }
    F.km += Math.hypot(me.x - F.x, me.z - F.z) / 1000; F.x = me.x; F.z = me.z; const v = Math.abs(c.speed || 0), on = w.driving && c.clsId === 'taxi'; if (F.v - v > 7 && F.v > 8 && on) { F.bumps++; w.say(pick(['“Driver! There are people in here!”', '“My eggs. My EGGS.”', '“I will walk from here next time.”'], F.bumps / 3.1), 2600); } F.v += (v - F.v) * Math.min(1, dt * 12);
    for (const q of [...this.stops]) {
      const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 78 && !q.men && !w.tilePending(q.x, q.z)) { q.men = []; for (let k = 0; k < q.n; k++) { const x = q.x + Math.cos(q.yaw) * (k - (q.n - 1) / 2) * .8, z = q.z - Math.sin(q.yaw) * (k - (q.n - 1) / 2) * .8, id = 'fare' + q.id + k, ac = w.a.combat.add('civilian', x - w.origin.x, z - w.origin.z, q.yaw, { y: w.pavement(x, z, w.groundAt(x, z)), palette: palette(id) }); ac.brain = null; ac.noRespawn = ac.civilian = true; ac.name = 'Passenger'; l.floor(ac); dress(ac, lookOf(id, { hour: w.a.env.p.time })); if (!k) ac.character.poser = hail; q.men.push(ac); } q.dot = new THREE.Sprite(l.dotMat); q.dot.scale.setScalar(.34); l.group.add(q.dot); }
      if (!q.men) continue; if (d > 120) { this.gone(q); this.stops.splice(this.stops.indexOf(q), 1); continue; } q.dot.position.set(q.x - w.origin.x, q.men[0].pos.y + 2.25, q.z - w.origin.z); if (q.men.some(ac => ac.hp <= 0 || ac.fall)) { for (const ac of q.men) ac.character.poser = null; this.stops.splice(this.stops.indexOf(q), 1); setTimeout(() => this.gone(q), 6000); continue; }
      const stopped = on && v < 1.2 && d < 8.5, room = F.heads + q.n <= SEATS; if (stopped && !room && !q.full) { q.full = true; w.say('Full. They will take the next one', 2200); }
      const dx = me.x - q.x, dz = me.z - q.z; for (const ac of [...q.men]) { const X = me.x - w.origin.x - ac.pos.x, Z = me.z - w.origin.z - ac.pos.z, L = Math.hypot(X, Z) || 1; ac.yaw = Math.atan2(X, Z); if (stopped && room) { ac.character.poser = null; ac.intent.mx = X / L; ac.intent.mz = Z / L; ac.intent.run = false; q.t += dt / q.men.length; if (L < 2.1 || q.t > 4) { w.a.combat.remove(ac); q.men.splice(q.men.indexOf(ac), 1); F.heads++; w.a.fx?.play?.('click', .8); w.a.hap?.(); } } else ac.intent.mx = ac.intent.mz = 0; } void dx; void dz;
      if (!q.men.length) { this.gone(q); this.stops.splice(this.stops.indexOf(q), 1); w.say(F.heads + ' on board · ' + pick(['“Two to ' + (F.to || 'the end') + '.”', '“After the robot, driver.”', '“Pass this to the front.”', '“Morning. Morning. Morning.”'], (F.heads * .37) % 1), 2400); }
    }
    st.text = (F.to || 'End of the line') + ` · ${F.heads}/${SEATS} on`; const d = Math.hypot(s.at.x - me.x, s.at.z - me.z); if (on && d < 18 && v < 1.2) { if (!F.heads) { if (!F.told) { F.told = true; w.say('Nobody on board, nobody pays. Pick people up on the way', 3400); } if (!this.stops.some(q => Math.hypot(q.x - me.x, q.z - me.z) < 400)) { O.last = F; l.event = 'work:run'; } } else { O.last = { ...F }; l.event = 'work:run'; w.a.fx?.play?.('click', 1); } }
  }
  /* somebody who will not stop for you: away down the street, tiring; a hand on them is enough */
  runner(dt, st) {
    const w = this.w, me = w.driving ? w.car : w.walker, f = this.l.foes.find(f => f.owner === 'quest' && !f.out); if (!f) return; const ac = f.ac, x = f.who.x, z = f.who.z, d = Math.hypot(x - me.x, z - me.z); f.calm = true; if (ac.brain) ac.brain.aggro = false; f.wind = (f.wind ?? 26) - (d < 26 ? dt : -dt * .4);
    if ((f.turnT = (f.turnT || 0) - dt) < 0) { f.turnT = .5; let best = null, bs = -1e9; const away = Math.atan2(x - me.x, z - me.z); for (let i = -4; i < 5; i++) { const a = away + i * .4; let r = 1; for (; r < 9; r += 1.6) if (w.bi.inside(x + Math.sin(a) * r, z + Math.cos(a) * r) || !w.clear(x + Math.sin(a) * r, z + Math.cos(a) * r)) break; const sc = r - Math.abs(i) * .7 - Math.abs(Math.atan2(Math.sin(a - (f.dir ?? a)), Math.cos(a - (f.dir ?? a)))) * .8; if (sc > bs) { bs = sc; best = a; } } f.dir = best; }
    ac.sentry = () => { const go = d < 34; ac.faceTarget = false; ac.intent.mx = go ? Math.sin(f.dir) : 0; ac.intent.mz = go ? Math.cos(f.dir) : 0; ac.intent.run = go && f.wind > 0; ac.intent.analog = go && f.wind <= 0; if (!go) ac.yaw = Math.atan2(me.x - x, me.z - z); }; const s = this.l.quest.s; if (s.at) { s.at.x = x; s.at.z = z; }
    if (!w.driving && d < 1.35) { ac.hp = 0; ac.startDown?.({ x: Math.sin(f.dir), z: Math.cos(f.dir) }, 2.2, true); w.a.hap?.(); w.a.fx?.play?.('thud', .8); w.say('Got them', 2000); }
  }
  /* people waiting for you, on the small map */
  marks(at, c) { for (const q of this.stops) at(q.x, q.z, () => { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); c.fillStyle = '#121314'; c.font = '700 11px system-ui'; c.textAlign = 'center'; c.fillText(q.n, 0, 4); }); }
}
