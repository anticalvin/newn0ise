// Work you can walk up to. A shift is one task after another until you knock off, each a small mission of the usual kind (quests.js), so the map, the markers, the clock and the controller all work the same.
//   taxi    a rank marshal gives you a minibus: pick people up along the way, take them where they are going, paid by the head
//   police  a desk sergeant gives you a car and sends you to calls: fights, runners, statements, plates. Bring them in without a gun and it pays more; hurt a bystander and you are out
//   crew    whoever keeps a corner by day has errands: collect, carry, lean on the others. Work for a crew and its corners let you pass
//   rider   a shop with parcels: door to door against the clock, tips for being early
//   guard   a shop with somebody at the door needs one more: rounds, permits, trouble, people who did not pay
//   medic   a hospital is short of a driver: get there in time, treat them, bring them in
//   fixer   a mechanic sends you out to cars that will not start, or to fetch one
//   stock   a corner shop needs its shelves filled: load up, bring it back in one piece
//   pads    a gym needs somebody to hold the pads (gym.js runs that game)
// Tasks, ranks and pay are pure (tools/work-test.mjs). Crews and people are made up; nothing here says how any of it is really done.
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { CREWS } from './turf.js';
import { dress, lookOf } from './looks.js';
import { palette } from './rig.js';
import { Callouts } from './callouts.js';
import { ambulance } from './rescue.js';

export const TRADES = {
  taxi: { name: 'Taxi driver', role: 'Rank marshal', pay: 'R 11 a head', vc: 'taxi', rank: ['Spare driver', 'Regular', 'Own route', 'Lead driver', 'Rank royalty'], who: ['Bra Sipho', 'Mama Joyce', 'Uncle Faizel', 'Bhut’ Themba'], says: ['My driver did not show up. There is a minibus, there is a full queue and there is you. Fill it and move.', 'You drive, they pay by the head. Do not leave empty and do not brake like a learner.'] },
  police: { name: 'Police officer', role: 'Desk sergeant', pay: 'R 260 a call', vc: 'police', rank: ['Reservist', 'Constable', 'Sergeant', 'Warrant officer', 'Captain'], who: ['Sergeant Nel', 'Sergeant Mokoena', 'Sergeant Daniels', 'Sergeant Govender'], says: ['We are four short tonight. Take a car, answer the radio, and keep your gun where it is unless you need it.', 'Every call is somebody’s worst day. Get there quickly and bring them in standing up.'] },
  crew: { name: 'Run with a crew', role: 'Keeps the corner by day', pay: 'R 320 a run', vc: null, rank: ['Nobody', 'Runner', 'Trusted', 'Right hand', 'Family'], who: ['Slim', 'Checkers', 'Two-Step', 'Vero'], says: ['You want in? Nobody walks in. You run first, you ask later.', 'I have errands. You have legs. Do not open anything.'] },
  rider: { name: 'Deliveries', role: 'Has parcels to send', pay: 'R 70 a drop', vc: null, rank: ['New face', 'Knows the streets', 'Fast hands', 'Never late', 'Legend'], who: ['Thandi', 'Mr Pillay', 'Oom Jan', 'Sis Lerato'], says: ['Phones ring, food gets cold. Take these round for me, any way you like.', 'Three doors, one of you. Early gets a tip.'] },
  guard: { name: 'Security guard', role: 'Shift supervisor', pay: 'R 190 a round', vc: null, base: true, rank: ['Relief guard', 'Regular', 'Senior guard', 'Site leader', 'Control room'], who: ['Mr Dlamini', 'Ms Petersen', 'Bongani', 'Auntie Rose'], says: ['Two did not come in. You walk, you look, you talk first. Most of the job is talking.', 'Doors, gates, faces. If somebody makes trouble, move them on. Hands only.'] },
  medic: { name: 'Ambulance crew', role: 'Ambulance shift lead', pay: 'R 280 a call', vc: 'courier', base: true, rank: ['Volunteer', 'Driver', 'Attendant', 'Crew lead', 'Station lead'], who: ['Sister Adams', 'Brother Khumalo', 'Nomsa', 'Dr Reddy'], says: ['I have an ambulance and nobody to drive it. Get there, help them up, bring them in gently.', 'Fast on the way out. Slow on the way back. That is the whole job.'] },
  fixer: { name: 'Breakdown mechanic', role: 'Runs the workshop', pay: 'R 240 a car', vc: 'bakkie', base: true, rank: ['Spare hands', 'Apprentice', 'Mechanic', 'Foreman', 'Best hands in town'], who: ['Oom Piet', 'Zodwa', 'Rashied', 'Mr Chetty'], says: ['Phone does not stop. Take the bakkie, get them moving, come back with their money.', 'Nine out of ten is a battery. The tenth is also a battery.'] },
  stock: { name: 'Stock driver', role: 'Keeps the shop', pay: 'R 230 a load', vc: 'van', base: true, rank: ['Extra hands', 'Loader', 'Driver', 'Knows every depot', 'Partner'], who: ['Mama Nandi', 'Abdi', 'Mr Naidoo', 'Tannie Bets'], says: ['The shelves are empty and my driver is asleep. Take the van. Eggs are at the back, so think about the eggs.', 'Load up, come back, carry it in. Do not take the speed bumps personally.'] },
};
/* tasks done before each step up, and what a rank adds to the pay */
export const STEPS = [0, 4, 12, 28, 55];
export const level = n => STEPS.reduce((l, s, i) => n >= s ? i : l, 0);
export const wage = (base, n) => Math.round(base * (1 + level(n) * .12) / 5) * 5;
export const FARE = 11, SEATS = 15, STRIKES = 3;
/* what a minibus earns: by the head, a little more the further it went, less for every knock */
export const takings = (heads, km, bumps, n) => Math.max(0, wage(heads * (FARE + km * 4), n) - bumps * 15);
const go = (near, text, o = {}) => ({ do: 'go', at: near === 'giver' ? near : { near }, text, r: 16, ...o }), hold = (near, text, secs, o = {}) => ({ do: 'hold', at: near === 'giver' ? near : { near }, text, secs, r: 5, ...o }), fight = (near, n, crew, text, o = {}) => ({ do: 'fight', at: { near }, n, crew, text, r: 60, ...o }), pick = (l, r) => l[Math.floor(r * l.length) % l.length];
const RIDE = { courier: 'the ambulance', bakkie: 'the bakkie', van: 'the van' }, WHERE = ['the back gate', 'the side door', 'the parking', 'the loading door', 'the alley', 'the meter boxes'], WHAT = ['cold drinks', 'bread and eggs', 'maize meal', 'airtime and batteries', 'paraffin stoves', 'soap powder'];
/* the next thing to do. n: tasks done in this trade, i: which task of this shift, r(k): 0..1 for this task, o: { crew } */
export function task(trade, n, i, r, o = {}) {
  const T = TRADES[trade], L = level(n), q = { id: 'shift:' + trade + ':' + i, shift: trade, name: T.name, who: [T.name], intro: '', steps: [] }, far = (a, b) => { const k = 1 + L * .12, lo = Math.round((a + r(9) * (b - a) * .5) * k); return [lo, Math.round(lo + (b - a) * .6 * k)]; };
  if (T.vc && !(trade === 'fixer' && i && r(1) > .72)) q.steps.push(i ? { do: 'ride', vc: T.vc, text: trade === 'taxi' ? 'Get back in a minibus' : T.vc === 'police' ? 'Get back in a police car' : 'Get back in ' + RIDE[T.vc] } : { do: 'ride', vc: T.vc, at: { near: [6, 90] }, park: true, text: trade === 'taxi' ? 'Take the minibus' : T.vc === 'police' ? 'Take the police car' : 'Take ' + RIDE[T.vc] });
  if (trade === 'taxi') { q.pay = 0; q.steps.push({ do: 'on', event: 'work:run', at: { near: far(800, 1700) }, text: 'Pick people up and drive on', r: 18, fares: true }); return q; }
  if (trade === 'police') {
    const k = i === 0 ? 0 : Math.floor(r(1) * 4), crew = pick(CREWS, r(2))[0]; q.pay = wage([260, 300, 180, 240][k], n);
    if (k === 0) { q.name = 'Fight in the street'; q.steps.push(fight(far(240, 620), 2 + (L > 1 ? 1 : 0), crew, 'Break up the fight')); }
    else if (k === 1) { q.name = 'Somebody is running'; q.steps.push(fight(far(220, 560), 1, 'Runner', 'Catch the runner', { run: true, limit: 170 })); }
    else if (k === 2) { q.name = 'A statement'; const f = far(260, 700); q.steps.push(go(f, 'Drive to the caller', { by: 'car', stop: 1 }), hold(f, 'Take the statement', 2.4, { scene: 'stand' })); if (r(3) > .55) q.steps.push(fight([60, 190], 1, 'Runner', 'That is them. Catch the runner', { run: true, limit: 140 })); }
    else { q.name = 'Plates that do not match'; const f = far(260, 700); q.steps.push(go(f, 'Find the parked car', { by: 'car', stop: 1 }), hold(f, 'Check the car', 2, { scene: 'car' })); if (r(3) > .4) q.steps.push(fight([14, 60], 2, crew, 'They want it back')); }
    return q;
  }
  if (trade === 'crew') {
    const k = i === 0 ? 0 : Math.floor(r(1) * 4), rival = pick(CREWS.filter(c => c[0] !== o.crew), r(2))[0]; q.pay = wage([320, 520, 380, 460][k], n);
    if (k === 0) { q.name = 'Round the doors'; const l = [[60, 220], [160, 340], [260, 460]].slice(0, 2 + (L > 0 ? 1 : 0)); l.forEach((f, j) => q.steps.push(hold(f, ['Collect the first envelope', 'And the second', 'The last one'][j], 1.6, { scene: 'stand' }))); if (r(3) > .6) q.steps.push(fight([20, 90], 2, rival, rival + ' want those envelopes')); }
    else if (k === 1) { q.name = 'A message for ' + rival; q.steps.push(fight(far(200, 560), 2 + Math.min(2, L), rival, 'Make ' + rival + ' listen')); }
    else if (k === 2) { q.name = 'Do not open it'; const f = far(500, 1200); q.steps.push(hold([40, 160], 'Pick up the bag', 1.4), go(f, 'Get the bag across town', { limit: 150 }), hold(f, 'Hand it over', 1.2, { scene: 'stand' })); if (r(3) > .5) q.steps.splice(1, 0, { do: 'heat', stars: 1, text: 'Somebody talked. Police are looking for that bag' }); }
    else { q.name = 'Hold the corner'; q.steps.push(fight([20, 110], 2, rival, 'Keep ' + rival + ' off the corner'), fight([20, 110], 2 + (L > 1 ? 1 : 0), rival, 'They came back with friends')); }
    return q;
  }
  if (trade === 'guard') {
    const k = i === 0 ? 0 : Math.floor(r(1) * 4); q.pay = wage([190, 230, 260, 170][k], n);
    if (k === 0) { q.name = 'Walk the block'; const s = Math.floor(r(2) * WHERE.length); [[30, 90], [60, 150], [90, 210]].forEach((f, j) => q.steps.push(hold(f, 'Check ' + WHERE[(s + j) % WHERE.length], 1.3))); if (r(3) > .55) q.steps.push(fight([14, 60], 1, 'Trouble', 'Somebody is behind the shop. Move them on')); }
    else if (k === 1) { q.name = 'He did not pay'; q.steps.push(fight([24, 80], 1, 'Runner', 'Catch the shoplifter', { run: true, limit: 120 })); }
    else if (k === 2) { q.name = 'Trouble at the door'; q.steps.push(fight([8, 40], 2 + (L > 2 ? 1 : 0), 'Trouble', 'Move them on. Hands only')); }
    else { q.name = 'Permits, please'; q.steps.push(hold([40, 120], 'Ask for the permit', 2, { scene: 'stand' }), hold([90, 200], 'And this one', 2, { scene: 'stand' })); if (r(3) > .5) q.steps.push(fight([14, 70], 1, 'Runner', 'No permit, and off he goes. Catch him', { run: true, limit: 120 })); }
    return q;
  }
  if (trade === 'medic') {
    const f = far(260, 780), k = Math.floor(r(1) * 3); q.name = ['Fall on the pavement', 'Collapsed in the street', 'Hit by a scooter'][k]; q.pay = wage([280, 340, 320][k], n); q.steps.push(go(f, 'Get to them', { by: 'car', stop: 1, limit: 75, siren: true, r: 24 }), hold(f, 'Help them', 3, { scene: 'hurt' }));
    if (i === 0 || r(3) > .35) q.steps.push({ do: 'on', event: 'work:aboard', text: 'Let them climb in', aboard: true, limit: 30 }, go('giver', 'Bring them in, gently', { by: 'car', stop: 1, r: 26, limit: 130 })); else q.name += ', nothing broken'; return q;
  }
  if (trade === 'fixer') {
    const f = far(240, 760); if (i && r(1) > .72) { q.name = 'Fetch it for the owner'; q.pay = wage(220, n); q.steps.push({ do: 'ride', vc: 'hatch', at: { near: far(160, 420) }, park: true, text: 'Fetch the customer’s car' }, { do: 'bring', vc: 'hatch', at: 'giver', r: 26, text: 'Bring it to the workshop' }); return q; }
    q.name = ['Will not start', 'Steam everywhere', 'Flat battery', 'Funny noise'][Math.floor(r(4) * 4)]; q.pay = wage(240 + Math.round(r(5) * 4) * 20, n); q.steps.push(go(f, 'Get to the breakdown', { by: 'car', stop: 1, r: 24 }), hold(f, 'Get it going', 3.4, { scene: 'broken' })); return q;
  }
  if (trade === 'stock') {
    const f = far(420, 980), w = WHAT[Math.floor(r(4) * WHAT.length)]; q.name = 'A load of ' + w; q.pay = wage(230 + Math.round(r(5) * 4) * 20, n); q.steps.push(go(f, 'Drive to the depot', { by: 'car', stop: 1, r: 24 }), hold(f, 'Load the ' + w, 2.2, { scene: 'stand' }), { do: 'bring', vc: 'van', at: 'giver', r: 24, text: 'Bring it to the shop, in one piece', frail: true }, hold('giver', 'Carry it in', 1.6)); return q;
  }
  const a = far(140, 520), b = [a[0] + 60, a[1] + 260]; q.name = 'Parcel ' + (i + 1); q.pay = wage(70 + Math.round(r(4) * 5) * 10, n); q.tip = 60; q.steps.push(hold(r(5) > .5 ? a : b, 'Take it to the door', 1, { limit: 80, by: 'foot', scene: 'stand' })); return q;
}
/* is there a seat for everybody still standing here? `left` is who has not got in yet, not how many there were */
export const seats = (heads, left) => heads + left <= SEATS;
/* people who ride with you again and again: the same face, the same name, and a little more each time */
export const REGULARS = [['Ouma Lettie', 'the clinic, and slowly'], ['Sibu', 'work, and I am late'], ['Miss Abrahams', 'school. Marking never ends'], ['Bra Pat', 'my cousin. Again'], ['Nokuthula', 'the market before the tomatoes go']];
export const thanks = rides => Math.min(60, 10 + rides * 5);
/* where people wait: every so often along the way, never at either end. path: [{x,z}] */
export function waiting(path, r, gap = 170) { let L = 0; const s = [0]; for (let i = 1; i < path.length; i++) s.push(L += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)); const out = []; for (let d = 60 + r(20) * 50, k = 0; d < L - 90; d += gap * (.7 + r(21 + k) * .7), k++) { let i = 1; while (s[i] < d) i++; const a = path[i - 1], b = path[i], u = (d - s[i - 1]) / (s[i] - s[i - 1] || 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; out.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, n: 1 + Math.floor(r(40 + k) * 3.2) }); } return out; }
const RANKS = /^(taxirank|rank(cape|jozi|durban|square))$/, hail = ch => { ch.armR.up.rotation.set(-2.5, 0, -.25); ch.armR.lo.rotation.set(-.35, 0, 0); };

/* a clear bit of pavement to one side of a door */
const beside = (w, p, side, out) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); for (const q of [side, -side, side + 1.4, -side - 1.4]) for (const o of [out, out + .8]) { const x = p.x + c * q + s * o, z = p.z - s * q + c * o; if (!w.bi.inside(x, z) && w.graph.clearOfRoads(x, z, .2)) return { x, z, yaw: p.yaw }; } return null; };
export class Work {
  constructor(life) { this.l = life; this.w = life.w; this.on = null; this.stops = []; this.stats = { shifts: 0, tasks: 0, heads: 0 }; this.calls = new Callouts(this); }
  get me() { const m = this.l.data.me.work; return m && typeof m === 'object' ? m : this.l.data.me.work = {}; }
  done(t) { return this.me[t]?.n || 0; }
  /* how a crew sees you: tasks done for it */
  friend(crew) { return this.me.crews?.[crew] || 0; }
  passes(crew) { return this.friend(crew) >= 3; }
  /* ---- who hires, for life.js: people standing where the work is ---- */
  *staff() {
    const w = this.w, f = w.focus(); if (!w.inTown) return;
    for (const t of w.tiles.values()) {
      if (t.state !== 'ready') continue; const S = w.stage?.sets.get(t.key); if (S && !t.marshals) { t.marshals = []; S.L.spots.forEach((s, i) => { if (!RANKS.test(s.q.name) || t.marshals.length > 1) return; const c = Math.cos(s.yaw), n = Math.sin(s.yaw), b = s.q.size[1] + .8, x = s.x + b * n + t.ox + c * 2, z = s.z + b * c + t.oz - n * 2; if (!w.bi.inside(x, z)) t.marshals.push({ id: 'work:taxi' + t.key + i, x, z, yaw: s.yaw, where: 'work', trade: 'taxi', name: pick(TRADES.taxi.who, h1(t.tx, t.tz, 501 + i)) }); }); }
      if (!t.senders) { t.senders = []; const l = (w.graph.byTile.get(t.key) || []).filter(e => e.cls.car && e.len > 20 && /^(primary|secondary|tertiary|residential|unclassified)$/.test(e.c)); if (l.length > 12 && h1(t.tx, t.tz, 514) < .4) { const e = l[Math.floor(h1(t.tx, t.tz, 511) * l.length)], p = this.l.spot(e, .3, h1(t.tx, t.tz, 512) > .5 ? 1 : -1); if (!w.bi.inside(p.x, p.z)) t.senders.push({ id: 'work:rider' + t.key, ...p, where: 'work', trade: 'rider', name: pick(TRADES.rider.who, h1(t.tx, t.tz, 513)) }); } }
      if (t.guards && !t.bosses) { t.bosses = []; for (const p of t.guards) { if (t.bosses.length > 3) break; if (p.n0 < .5 || p.seed > .62) continue; const o = beside(w, p, 3.4, 1.3); if (o) t.bosses.push({ id: 'work:' + p.id, ...o, where: 'work', trade: 'guard', name: pick(TRADES.guard.who, p.seed * 1.6) }); } }
      yield* t.marshals || []; yield* t.senders; yield* t.bosses || [];
    }
    /* every taxi rank and bus terminus on the map needs drivers, whatever happens to stand there */
    if (w.land?.on && (this.poiOf !== w.frame || Math.hypot(this.poiX - f.x, this.poiZ - f.z) > 400 || !this.ranks.length && w.sim.time > this.poiT)) { this.poiT = w.sim.time + 6; const old = this.poiOf === w.frame ? this.ranks : []; this.poiOf = w.frame; this.poiX = f.x; this.poiZ = f.z; this.ranks = (w.land.pois(f.x, f.z, 3600, q => /^amenity:(taxi|bus_station)$/.test(q.k)) || []).map(q => old.find(o => o.x === q.x && o.z === q.z) || { x: q.x, z: q.z, n: q.n }); }
    for (const s of this.ranks || []) { if (!s.lead) { if (w.tilePending(s.x, s.z)) continue; const n = w.graph.nearest(s.x, s.z, 140, true); if (!n || /^(motorway|trunk)/.test(n.edge.c)) continue; const p = [1, -1].map(k => this.l.spot(n.edge, n.t, k, 1.6)).filter(q => !w.bi.inside(q.x, q.z)).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!p) continue; s.lead = { id: 'work:taxi' + Math.round(s.x) + '_' + Math.round(s.z), ...p, where: 'work', trade: 'taxi', at: s.n || null, name: pick(TRADES.taxi.who, h1(Math.round(s.x), Math.round(s.z), 525)) }; } yield s.lead; }
    for (const s of w.hospitals?.all() || []) { if (s.police) continue; s.lead ||= { id: 'work:medic' + Math.round(s.door.x) + '_' + Math.round(s.door.z), ...(beside(w, { ...s.door, yaw: s.yaw }, 4.2, s.deep + 1.4) || { x: s.door.x + Math.sin(s.yaw) * (s.deep + 1.4), z: s.door.z + Math.cos(s.yaw) * (s.deep + 1.4), yaw: s.yaw }), where: 'work', trade: 'medic', at: s.place.n, name: pick(TRADES.medic.who, h1(Math.round(s.door.x), Math.round(s.door.z), 522)) }; yield s.lead; }
    { const o = this.standby(f); if (o) yield o; }
    for (const s of this.l.stalls.all()) { const T = s.kind === 'garage' ? 'fixer' : s.kind === 'spaza' ? 'stock' : null; if (!T || Math.hypot(s.x - f.x, s.z - f.z) > 2600) continue; if (s.hirer === undefined) { const q = h1(Math.round(s.x), Math.round(s.z), 523); if (w.tilePending(s.x, s.z)) continue; const o = (T === 'fixer' || q < .5) && beside(w, s, T === 'fixer' ? 3.4 : 3.1, T === 'fixer' ? 8.2 : 2.9); s.hirer = o ? { id: 'work:' + T + s.id, ...o, where: 'work', trade: T, at: s.name, name: pick(TRADES[T].who, h1(Math.round(s.z), Math.round(s.x), 524)) } : null; } if (s.hirer) yield s.hirer; }
    for (const s of w.police?.stations || []) { if (Math.hypot(s.x - f.x, s.z - f.z) > 3600) continue; if (!s.desk || s.deskOf !== w.frame) { const n = !w.tilePending(s.x, s.z) && w.graph.nearest(s.x, s.z, 120, true); if (n) { const p = [0, 7, -7, 14, -14, 22, -22].flatMap(m => [1, -1].map(k => this.l.spot(n.edge, Math.max(.02, Math.min(.98, n.t + m / n.edge.len)), k))).filter(q => !w.bi.inside(q.x, q.z)).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (p) s.desk = { id: 'work:police' + Math.round(s.x) + '_' + Math.round(s.z), ...p, where: 'work', trade: 'police', name: pick(TRADES.police.who, h1(Math.round(s.x), Math.round(s.z), 521)), at: s.name }; s.deskOf = w.frame; } } if (s.desk) yield s.desk; }
    for (const s of this.l.turf?.list || []) if (!this.l.turf.live(s) && s.d < 900) { const crew = this.l.turf.crew(s)[0]; yield { id: 'work:crew' + s.id, x: s.x, z: s.z, yaw: s.yaw, where: 'work', trade: 'crew', name: pick(TRADES.crew.who, s.seed), crew }; }
  }
  /* no hospital near: an ambulance on standby at a pharmacy or a filling station, as they are between calls */
  standby(f) {
    const w = this.w, near = (x, z, r) => { for (const s of w.hospitals?.all() || []) if (!s.police && Math.hypot(s.door.x - x, s.door.z - z) < r) return true; return false; }, P = this.post; if (P && P.of === w.frame && Math.hypot(P.lead.x - f.x, P.lead.z - f.z) < 1500 && (this.on?.at === P.lead || !near(f.x, f.z, 1100))) return P.lead;
    if (!w.land?.on || w.settling || this.postT > w.sim.time) return null; this.postT = w.sim.time + 5; this.post = null; if (near(f.x, f.z, 1300)) return null;
    for (const q of (w.land.pois(f.x, f.z, 1100, q => /^(amenity:(pharmacy|fuel|clinic|doctors)|shop:(supermarket|convenience))$/.test(q.k)) || []).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z)).slice(0, 8)) { if (w.tilePending(q.x, q.z)) continue; const n = w.graph.nearest(q.x, q.z, 90, true); if (!n || /^(motorway|trunk)/.test(n.edge.c)) continue; const p = [1, -1].map(k => this.l.spot(n.edge, n.t, k, 1.4)).filter(o => !w.bi.inside(o.x, o.z)).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (!p) continue; this.post = { of: w.frame, lead: { id: 'work:medic' + Math.round(q.x) + '_' + Math.round(q.z), ...p, where: 'work', trade: 'medic', at: 'Ambulance on standby', name: pick(TRADES.medic.who, h1(Math.round(q.x), Math.round(q.z), 522)) } }; return this.post.lead; } return null;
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
    if (this.on || this.l.quest) return false; this.on = { trade: o.trade, boss: o.name, crew: o.crew || null, i: 0, n: 0, sum: 0, bad: 0, wait: 0, seed: Math.random() * 1e5 | 0, at: { x: o.x, z: o.z } }; this.stats.shifts++; const T = TRADES[o.trade]; this.w.shell.card(T.name, T.rank[level(this.done(o.trade))] + (o.crew ? ' · ' + o.crew : '') + ' · talk to ' + o.name + ' or drop the job to stop', true); return this.give();
  }
  give() { const O = this.on, r = k => h1(O.seed, O.i, 540 + k), q = task(O.trade, this.done(O.trade), O.i, r, { crew: O.crew }); O.r = r; O.fare = null; this.clear(); const ok = this.l.start(q, O.i && !TRADES[O.trade].base ? null : { x: O.at.x, z: O.at.z, name: O.boss }); if (!ok) this.stop(); else if (O.i) this.w.say(q.name + (q.pay ? ' · R ' + q.pay : ''), 3200); return ok; }
  /* a task of the shift came off (life.js win) */
  did(Q) {
    const O = this.on, w = this.w, l = this.l; if (!O) return; const M = this.me[O.trade] ||= { n: 0, made: 0 }, was = level(M.n), left = Q.s0 ?? 0; let pay = Q.q.pay || 0, note = '';
    if (O.trade === 'taxi') { const F = O.last || { heads: 0, km: 0, bumps: 0 }; pay = takings(F.heads, F.km, F.bumps, M.n) + (F.regular || 0); note = F.heads + (F.heads === 1 ? ' passenger' : ' passengers') + (F.bumps ? ', and complaints' : F.regular ? ', and ' + F.reg[0] + ' says thank you' : ''); this.stats.heads += F.heads; }
    else if (O.trade === 'rider') { const tip = Math.round(Q.q.tip * left / 5) * 5; if (tip >= 10) { pay += tip; note = 'R ' + tip + ' tip for being early'; } }
    else if (O.trade === 'police' && !O.shot) { pay += 60; note = 'no shots fired'; }
    if (O.trade === 'guard' && !O.shot && Q.q.steps.some(s => s.do === 'fight')) { pay += 40; note = 'no weapons'; } else if (O.trade === 'medic') { if (O.aboard) { this.calls.drop(O.at.x, O.at.z); } if (O.knocks) { pay = Math.max(60, pay - O.knocks * 40); note = 'a rough ride'; } else if (O.aboard) { pay += 50; note = 'a smooth ride'; } } else if (O.trade === 'stock') { if (O.knocks) { pay = Math.max(50, pay - O.knocks * 35); note = O.knocks === 1 ? 'one box broken' : O.knocks + ' boxes broken'; } else { pay += 40; note = 'nothing broken'; } }
    O.aboard = false; O.knocks = 0; O.shot = false; M.n++; M.made += pay; O.n++; O.sum += pay; O.i++; O.wait = 2.2; this.stats.tasks++; if (O.crew) { const C = this.me.crews ||= {}; C[O.crew] = (C[O.crew] || 0) + 1; if (C[O.crew] === 3) w.say(O.crew + ' know you now. Their corners let you pass', 4200); } if (pay) l.pay(pay); l.mood.did('win'); w.a.fx?.play?.('pickup', .8);
    const up = level(M.n); if (up > was) w.shell.card(TRADES[O.trade].rank[up], 'You moved up. Better pay from here', true); else w.say(`R ${pay}${note ? ' · ' + note : ''} · R ${O.sum} this shift`, 3600); l.save();
  }
  missed(why) { const O = this.on; if (!O) return; O.bad++; O.i++; O.wait = 2.6; if (/went down/.test(why)) return this.stop('They sent somebody else'); if (O.bad >= STRIKES) return this.sack('Three jobs gone wrong'); this.w.say(why + ` · strike ${O.bad} of ${STRIKES}`, 3400); }
  sack(why) { const O = this.on; if (!O) return; (this.me.sacked ||= {})[O.trade] = Date.now() + 8 * 60e3; this.stop(why, 'Sacked'); }
  stop(why, title = 'Shift over') { const O = this.on; if (!O) return; this.on = null; this.clear(); this.calls.leave(); if (this.l.quest?.q.shift) this.l.end(); this.w.shell.card(title, (why ? why + ' · ' : '') + (O.n ? `${O.n} done, R ${O.sum} made` : 'Nothing done'), true); this.l.save(); }
  /* something you did on duty (police.js crime): true when it is part of the job */
  allowed(e) { const O = this.on; if (O?.trade === 'guard') { if (e.kind === 'shot') O.shot = true; return e.kind === 'fight' && this.l.foes.some(f => f.owner === 'quest' && Math.hypot(f.who.x - e.x, f.who.z - e.z) < 6); } if (O?.trade !== 'police') return false; if (e.kind === 'shot') O.shot = true; if (/^(fight|shot|hazard)$/.test(e.kind)) return true; if (this.l.foes.some(f => f.owner === 'quest' && Math.hypot(f.who.x - e.x, f.who.z - e.z) < 6)) return true; if (e.kind === 'crash' && (e.strength || 1) < .8) return true; if (e.kind !== 'kill' && ++O.bad < STRIKES) { this.w.say(`That was a member of the public · strike ${O.bad} of ${STRIKES}`, 3400); return true; } this.sack('A member of the public got hurt'); return false; }
  clearAll() { this.clear(); this.calls.clear(); }
  clear() { for (const s of this.stops) this.gone(s); this.stops.length = 0; }
  gone(s) { for (const ac of s.men || []) this.w.a.combat.remove(ac); s.men = null; s.dot?.removeFromParent(); s.dot = null; }
  update(dt) {
    this.calls.update(dt); this.livery(dt); const O = this.on, w = this.w, l = this.l, Q = l.quest; if (!O) return; if (!Q) { if ((O.wait -= dt) <= 0 && !w.play.panel && !w.home && !w.ko?.down) this.give(); return; } if (!Q.q.shift) return; const st = Q.step, s = Q.s;
    if (st.limit && s.limit) Q.s0 = Math.max(0, 1 - s.t / s.limit); if (O.aboard || st.frail) this.careful(st); if (st.fares) this.fares(dt, st, s); if (st.run && s.spawned) this.runner(dt, st);
  }
  /* somebody or something in the back that does not like being thrown about */
  careful(st) { const O = this.on, w = this.w, c = w.car, v = Math.abs(c.speed || 0); if (w.driving && (O.v0 ?? v) - v > 5.5 && w.sim.time > (O.knockT || 0)) { O.knocks = (O.knocks || 0) + 1; O.knockT = w.sim.time + 1.5; w.say(st.frail ? pick(['Something broke back there', 'That was the eggs', 'A box went over'], O.knocks / 3.1) : pick(['“Ow. OW.”', '“Is this the ambulance or the accident?”', '“Gently!”'], O.knocks / 3.1), 2200); } O.v0 = (O.v0 ?? v) + (v - (O.v0 ?? v)) * .2; }
  /* the ambulance you drive looks like one, parked or moving, and its lamps turn on the way to somebody */
  livery(dt) {
    const w = this.w, O = this.on, l = this.l, Q = l.quest; if (O?.trade !== 'medic') { if (this.amb) { this.amb.g.removeFromParent(); this.amb.g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.amb = null; } return; }
    const A = this.amb ||= ambulance(), id = Q?.step?.park && Q.s.parkedAs, a = id && w.sim.actors.get(id), mine = w.car.clsId === 'courier' && w.car.root.visible && !a; A.t = (A.t || 0) + dt; const on = Q?.step?.siren && w.driving && mine, f = Math.floor(A.t * 6) % 2; A.lamps.forEach((b, i) => b.material.color.setHex(on && f === i ? 0xff3a2a : 0x551111));
    A.g.visible = !!(mine || a?.x); if (mine) { if (A.g.parent !== w.car.root) { w.car.root.add(A.g); A.g.position.set(0, 0, 0); A.g.rotation.set(0, 0, 0); } } else if (a?.x) { if (A.g.parent !== l.group) l.group.add(A.g); const v=w.sim.visualPose(a);A.g.position.set(v.x - w.origin.x, w.groundAt(v.x, v.z), v.z - w.origin.z); w.sim.lies(a, A.g.quaternion,v.yaw); } A.g.scale.set(mine ? 1.006 : 1.035, 1, 1);
    if (on && (this.sirenT = (this.sirenT || 0) - dt) < 0) { this.sirenT = .55; this.hi = !this.hi; const fx = w.a.fx; if (fx?.sound && fx.audio?.state === 'running') fx.tone?.('triangle', this.hi ? 760 : 570, this.hi ? 740 : 580, .5, .03); w.sim.events?.emit('siren', w.car.x, w.car.z, { strength: .4, radius: 60, ttl: 2 }); }
  }
  /* the minibus: who is waiting, who is on, and what it was like */
  fares(dt, st, s) {
    const w = this.w, O = this.on, l = this.l, c = w.car, me = w.driving ? c : w.walker; if (!s.at) return; let F = O.fare;
    if (!F) { if (!s.at.snapped && Math.hypot(s.at.x - me.x, s.at.z - me.z) < 420) return; const path = w.graph.route({ x: me.x, z: me.z }, s.at, { maxNodes: 24000 }); F = O.fare = { heads: 0, bumps: 0, km: 0, v: 0, t: 0, x: me.x, z: me.z }; if (path?.length > 1) for (const p of waiting(path, O.r)) { const n = w.graph.nearest(p.x, p.z, 12, true); if (!n || /^(motorway|trunk)/.test(n.edge.c) || n.edge.r.deck || n.edge.r.bridge) continue; const a = l.spot(n.edge, n.t, 1), b = l.spot(n.edge, n.t, -1), q = (a.x - p.x) * p.dz - (a.z - p.z) * p.dx > 0 ? a : b; if (w.bi.inside(q.x, q.z)) continue; this.stops.push({ ...q, n: p.n, t: 0, id: O.seed + '_' + O.i + '_' + this.stops.length }); } }
    if (!F.asked) { F.asked = true; if (!this.stops.length && !F.heads) { F.heads = 2 + Math.floor(O.r(61) * 4); w.say(F.heads + ' people got in at the rank. Straight through', 2800); } }   // a short run with no stop on it is never an empty one
    if (!F.named && !w.tilePending(s.at.x, s.at.z)) { F.named = true; F.to = w.graph.nearest(s.at.x, s.at.z, 60, true)?.edge.r.name || ''; }
    F.km += Math.hypot(me.x - F.x, me.z - F.z) / 1000; F.x = me.x; F.z = me.z; const v = Math.abs(c.speed || 0), on = w.driving && c.clsId === 'taxi'; if (F.v - v > 7 && F.v > 8 && on) { F.bumps++; w.say(pick(['“Driver! There are people in here!”', '“My eggs. My EGGS.”', '“I will walk from here next time.”'], F.bumps / 3.1), 2600); } F.v += (v - F.v) * Math.min(1, dt * 12);
    for (const q of [...this.stops]) {
      const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 78 && !q.men && !w.tilePending(q.x, q.z)) { q.men = []; for (let k = 0; k < q.n; k++) { const x = q.x + Math.cos(q.yaw) * (k - (q.n - 1) / 2) * .8, z = q.z - Math.sin(q.yaw) * (k - (q.n - 1) / 2) * .8, reg = !k && q === this.stops[0] && !F.reg && O.i && O.r(60) < .6 ? REGULARS[Math.floor(O.r(61) * REGULARS.length)] : null, id = reg ? 'regular' + reg[0] : 'fare' + q.id + k, ac = w.a.combat.add('civilian', x - w.origin.x, z - w.origin.z, q.yaw, { y: w.pavement(x, z, w.groundAt(x, z)), palette: palette(id) }); ac.brain = null; ac.noRespawn = ac.civilian = true; ac.name = reg ? reg[0] : 'Passenger'; ac.fareId = id; if (reg) { F.reg = reg; ac.regular = reg; } l.floor(ac); dress(ac, lookOf(id, { hour: w.a.env.p.time })); if (!k) ac.character.poser = hail; q.men.push(ac); } q.dot = new THREE.Sprite(l.dotMat); q.dot.scale.setScalar(.34); l.group.add(q.dot); }
      if (!q.men) continue; if (d > 120) { this.gone(q); this.stops.splice(this.stops.indexOf(q), 1); continue; } q.dot.position.set(q.x - w.origin.x, q.men[0].pos.y + 2.25, q.z - w.origin.z); if (q.men.some(ac => ac.hp <= 0 || ac.fall)) { for (const ac of q.men) ac.character.poser = null; this.stops.splice(this.stops.indexOf(q), 1); setTimeout(() => this.gone(q), 6000); continue; }
      const stopped = on && v < 1.2 && d < 8.5, room = seats(F.heads, q.men.length); if (stopped && !room && !q.full) { q.full = true; w.say('Full. They will take the next one', 2200); }
      const dx = me.x - q.x, dz = me.z - q.z; for (const ac of [...q.men]) { const X = me.x - w.origin.x - ac.pos.x, Z = me.z - w.origin.z - ac.pos.z, L = Math.hypot(X, Z) || 1; ac.yaw = Math.atan2(X, Z); if (stopped && room) { ac.character.poser = null; ac.intent.mx = X / L; ac.intent.mz = Z / L; ac.intent.run = false; q.t += dt / q.men.length; if (L < 2.1 || q.t > 4) { w.a.combat.remove(ac); q.men.splice(q.men.indexOf(ac), 1); F.heads++; (F.ids ||= []).push(ac.fareId); if (ac.regular) { const R = this.me.regulars ||= {}, n = R[ac.name] = (R[ac.name] || 0) + 1; F.regular = thanks(n); q.quiet = true; w.say(n > 1 ? `${ac.name}: “You again! Good. ${ac.regular[1][0].toUpperCase() + ac.regular[1].slice(1)}.”` : `${ac.name}: “Take me to ${ac.regular[1]}.”`, 3600); } w.a.fx?.play?.('click', .8); w.a.hap?.(); } } else ac.intent.mx = ac.intent.mz = 0; } void dx; void dz;
      if (!q.men.length) { this.gone(q); this.stops.splice(this.stops.indexOf(q), 1); if (!q.quiet) w.say(F.heads + ' on board · ' + pick(['“Two to ' + (F.to || 'the end') + '.”', '“After the robot, driver.”', '“Pass this to the front.”', '“Morning. Morning. Morning.”'], (F.heads * .37) % 1), 2400); }
    }
    st.text = (F.to || 'End of the line') + ` · ${F.heads}/${SEATS} on`; const d = Math.hypot(s.at.x - me.x, s.at.z - me.z); if (on && d < 18 && v < 1.2) { if (!F.heads) { if (!F.told) { F.told = true; w.say('Nobody on board, nobody pays. Pick people up on the way', 3400); } if (!this.stops.some(q => Math.hypot(q.x - me.x, q.z - me.z) < 400)) { O.last = F; l.event = 'work:run'; } } else { O.last = { ...F }; this.alight(F, s.at); l.event = 'work:run'; w.a.fx?.play?.('click', 1); } }
  }
  /* end of the line: the people who got in get out, and go their way */
  alight(F, at) { const w = this.w, c = w.car, n = w.graph.nearest(c.x, c.z, 60, true), ids = [...(F.ids || [])].reverse().slice(0, 4); if (!n) return; const a = [1, -1].map(k => this.l.spot(n.edge, n.t, k, 1.5)).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0]; void at; ids.forEach((id, i) => { const s = i % 2 ? 1 : -1, x = a.x + Math.cos(a.yaw) * s * (9 + i * 3), z = a.z - Math.sin(a.yaw) * s * (9 + i * 3), t = i * .9; this.calls.later.push({ t, f: () => this.calls.drop(x, z, id) }); }); }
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
