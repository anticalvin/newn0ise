// Why people log in together. Everything here runs on one timetable worked out from the clock alone, so every page, the WebSocket room and the database agree without asking each other:
//   blackouts  every ten minutes one place loses its power for everybody. Five relays have to be held until they run. Two people at one relay mend it twice as fast. Whoever helped is paid
//   work       parcels between real places. The room checks where you are when you pick one up and when you put it down
//   traces     a candle, a lantern, a paper boat left where you stood, lit for everybody for three days
// supabase/migrations/*_neural_net_shared_network.sql holds the same tables and the same sums; tools/neural-net-network-test.mjs compares the two.
export const PERIOD = 600, WARN = 60, RELAY = 8, REACH = 2.8, SHIFT = 300;
export const RELAYS = {
  market: [[2,0.01,-15],[-4,0.01,5],[-2,0.02,-35],[1,0.01,16],[4,0.01,-3]],
  hotel: [[-9,0,-32.4],[12,0,-18.4],[12,0,-43.4],[-10,0,-12.4],[12,0.02,-2.4]],
  roofs: [[-6,0,30],[6,0,29],[-6,0,21],[6,0,21],[3,0,29]],
  arcade: [[-9,0.02,-11],[9,0.01,-6],[-2,0.01,-3],[-9,0.02,11],[9,0.01,11]],
  over: [[44,0,48],[-9,0,-5],[-37,0,55],[-36,0,20],[21,0,5]],
  club: [[11,0.01,-14],[-11,0.01,-12],[2,0.01,-4],[10,0.01,3],[11,0.01,14]],
  railway: [[3,0.03,-8],[-7,0.03,-39],[-7,0.03,10],[7,0,-27],[-7,0.01,-21]],
  tvs: [[42,0,43],[-9,0,3],[-45,0,41],[23,0,14],[-29,0,20]],
  laundry: [[-4,0.02,-7.4],[4,0.01,-3.4],[-4,0.01,-1.4],[5,0.01,7.6],[-5,0.01,7.6]],
  main: [[-20,0,-10],[35,0,3],[12,0,-21],[37,0,36],[-37,0,35]],
  archive: [[3,0.01,-16],[-9,0.01,2],[-8,0.01,-31],[9,0.01,3],[8,0.01,-31]],
  exchange: [[-20,0.01,-19],[26,0.02,-24],[4,0.01,-11],[26,0.02,3],[-26,0.01,5]],
};
export const ORDER = Object.keys(RELAYS);
/** [sector, name, x, z] */
export const STOPS = [
  ["street", "Sulphur Street kiosk", -6.4, 24],
  ["market", "The noodle counter", 1, 16],
  ["records", "B Side, behind the till", 2, 0.6],
  ["laundry", "Machine 4, Spin Cycle", 4, 2.6],
  ["hotel", "The Night Clerk", 6, -2.4],
  ["cinema", "Row C, the empty seat", 0, -3.4],
  ["roofs", "The pigeon loft", -6, 27],
  ["tvs", "Under the big screen", -9, 3],
  ["railway", "Platform clock", 6, 17],
  ["elm", "Number 9, Elm Street", 3, 12],
  ["archive", "Reading desk", 9, 3],
  ["arcade", "Prize counter", -7, 3],
  ["exchange", "Window 6", 4, -11],
  ["flood", "The last pontoon", 12, -3],
];
export const TRACES = { candle: ['Candle', 4], boat: ['Paper boat', 4], flower: ['Flowers', 5], lantern: ['Lantern', 9], star: ['Paper star', 14] };
export const TITLES = [[0, 'Visitor'], [2, 'Regular'], [6, 'Night shift'], [14, 'Lineman'], [30, 'Switchboard'], [60, 'Keeper of the lights']];
export const titleOf = rep => TITLES.reduce((a, t) => (rep >= t[0] ? t[1] : a), '');
/** The blackout of this moment. `on` is false in the minute of warning before it. */
export const blackout = sec => { const e = Math.floor(sec / PERIOD), t = sec - e * PERIOD; return { e, place: ORDER[(e * 5 + 2) % ORDER.length], on: t >= WARN, left: Math.ceil(PERIOD - t), until: Math.max(0, Math.ceil(WARN - t)) }; };
/** Three parcels waiting right now. */
export const offers = sec => { const b = Math.floor(sec / SHIFT), n = STOPS.length; return [0, 1, 2].map(k => { const from = (b * 3 + k * 5) % n, to = (from + 1 + (b * 7 + k * 4) % (n - 1)) % n; return { b, k, from, to, pay: 10 + ((b + k) % 4) * 4 }; }); };
export const wage = work => 15 + Math.min(25, Math.floor(work));
const near = (p, x, z, r = REACH) => Math.hypot(p.x - x, p.z - z) <= r;

/** The room's side of it. `tell(p, m)` answers one person, `all(m, sector)` everybody. `p.sim` is {coins, rep, job} and is kept with the person. */
export class Sim {
  constructor({ clock, tell, all, keep, traces = [], kept = [] }) { Object.assign(this, { clock, tell, all, keep, traces, kept, e: -1, done: [0, 0, 0, 0, 0], by: new Map(), over: false, n: traces.reduce((a, t) => Math.max(a, t.id), 0) }); }
  now() { return this.clock() / 1000; }
  view(p) { return { k: 'sim', now: this.now(), coins: p.sim.coins, rep: p.sim.rep, job: p.sim.job, e: this.e, done: this.done.map(v => Math.round(v * 100) / 100), over: this.over, kept: this.kept.filter(e => e > this.e - 12).length, traces: this.traces.filter(t => t.s === p.sector).map(({ s, ...t }) => t) }; }
  tick(players) { const b = blackout(this.now()); if (b.e === this.e) return; this.e = b.e; this.done = [0, 0, 0, 0, 0]; this.by.clear(); this.over = false; const old = this.now() - 3 * 86400; this.traces = this.traces.filter(t => t.at > old); for (const p of players) this.tell(p, this.view(p)); }
  hold(p, i, players) {
    const b = blackout(this.now()), r = RELAYS[b.place][i]; if (!r || !b.on || this.over || p.sector !== b.place || !near(p, r[0], r[2]) || this.done[i] >= RELAY) return; const t = this.now(), gain = Math.min(1, Math.max(0, t - (p.held ?? t - 0.5))); p.held = t; this.done[i] = Math.min(RELAY, this.done[i] + gain); this.by.set(p, (this.by.get(p) || 0) + gain);
    if (this.done.every(v => v >= RELAY)) { this.over = true; this.kept.push(b.e); this.kept = this.kept.slice(-12); for (const [q, w] of this.by) { const n = wage(w); q.sim.coins += n; q.sim.rep++; this.keep(q); this.tell(q, { k: 'pay', n, why: 'The lights are back' }); } this.all({ k: 'lit', place: b.place, by: [...this.by.keys()].map(q => q.name).slice(0, 6) }); }
    for (const q of players) if (q.sector === p.sector) this.tell(q, this.view(q));
  }
  job(p, m) {
    const J = p.sim.job, say = text => this.tell(p, { k: 'note', text }); if (m.op === 'drop') p.sim.job = null;
    else if (m.op === 'take') { const o = offers(this.now())[m.n]; if (!o) return; if (J) return say('Finish the parcel you have, or give it up first.'); p.sim.job = { from: o.from, to: o.to, pay: o.pay, got: 0 }; }
    else if (m.op === 'touch' && J) { const [s, , x, z] = STOPS[J.got ? J.to : J.from]; if (p.sector !== s || !near(p, x, z, 3.4)) return; if (!J.got) J.got = this.now(); else { if (this.now() - J.got < 10) return; p.sim.coins += J.pay; p.sim.rep++; p.sim.job = null; this.tell(p, { k: 'pay', n: J.pay, why: 'Parcel delivered' }); } } else return;
    this.keep(p); this.tell(p, this.view(p));
  }
  trace(p, m, players) {
    const say = text => this.tell(p, { k: 'note', text }), T = Object.hasOwn(TRACES, m.kind) && TRACES[m.kind], t = this.now(); if (!T) return; if (p.sector.startsWith('home:')) return say('Your rooms have their own things. Leave this somewhere other people walk.'); if (t - (p.left || 0) < 5) return say('Give the last one a moment.'); if (p.sim.coins < T[1]) return say(`A ${T[0].toLowerCase()} is ${T[1]} coins. Carry a parcel or mend a relay first.`); if (this.traces.filter(q => q.s === p.sector).length >= 60) return say('There is no room left here. Try another place.');
    p.left = t; p.sim.coins -= T[1]; this.traces.push({ id: ++this.n, s: p.sector, kind: m.kind, x: Math.round(p.x * 100) / 100, y: Math.round((p.y || 0) * 100) / 100, z: Math.round(p.z * 100) / 100, by: p.name, at: Math.floor(t) }); if (this.traces.length > 400) this.traces.shift(); this.keep(p); for (const q of players) if (q.sector === p.sector) this.tell(q, this.view(q));
  }
}
