// The street has a life of its own. A car that will not start, two drivers arguing over a dent, a police stop, an ambulance helping somebody: each begins where you are not looking, runs for a minute or two and
// ends by itself, whether you walk past, watch or help. One at a time, never on top of you, and none of it ever adds to what the police think of you.
// What happens and for how long is pure (tools/happens-test.mjs); the people and cars are the same ones a shift uses (callouts.js).
import * as THREE from 'three';
import { Callouts } from './callouts.js';
import { ambulance } from './rescue.js';
import { kerbAt, kerbOf } from './lives.js';
import { direction } from './roads.js';
import { kneel } from './guards.js';

/* share of the time each comes up by day and by night, seconds it lasts, how many cars it needs */
export const KINDS = { stuck: { day: 34, night: 22, last: [80, 140], cars: 1 }, bump: { day: 30, night: 26, last: [55, 100], cars: 2 }, stop: { day: 20, night: 34, last: [50, 85], cars: 2 }, hurt: { day: 16, night: 18, last: [45, 75], cars: 1 } };
export const NEAR = 44, FAR = 105;
export function choose(r, hour, last = null) { const night = hour >= 19 || hour < 5, l = Object.entries(KINDS).filter(([k]) => k !== last), sum = l.reduce((n, [, k]) => n + (night ? k.night : k.day), 0); let x = r * sum; for (const [id, k] of l) if ((x -= night ? k.night : k.day) < 0) return id; return l.at(-1)[0]; }
export const lasts = (kind, r) => KINDS[kind].last[0] + (KINDS[kind].last[1] - KINDS[kind].last[0]) * r;
/* until the next one: quieter in the small hours */
export const rest = (r, hour) => (hour >= 23 || hour < 5 ? 100 : 45) + r * 75;
export const reward = r => 60 + Math.round(r * 10) * 10;
const LINES = { stuck: ['“Do you know anything about cars?”', '“It was fine this morning.”', '“Please start. Please start. Please.”'], bump: ['“You reversed INTO me.”', '“It is a scratch! It was there!”', '“Do you even have a licence?”', '“My cousin can fix that for two hundred.”'], stop: ['“Licence, please. And whose car is this?”', '“That light has been out for a while, hey.”', '“Pop the boot for me.”'], hurt: ['“Can you tell me your name?”', '“Give us some space, please.”', '“You are going to be fine.”'] };
const say = (l, r) => l[Math.floor(r * l.length) % l.length];
/* hands that do the talking, and hands on hips while the other one does */
const argue = (me, seed) => c => { const t = performance.now() / 1000 + seed, turn = Math.sin(t * .42) > 0 === me, k = turn ? 1 : 0; c.armR.up.rotation.set(-.35 - k * (.75 + .4 * Math.sin(t * 5.2)), 0, -.2); c.armR.lo.rotation.set(-.6 - k * .5, 0, 0); c.armL.up.rotation.set(-.3 - k * (.3 + .5 * Math.sin(t * 3.7 + 1)), 0, .3); c.armL.lo.rotation.set(-1.1, 0, 0); c.spine.rotation.x = k * .08; };
const note = c => { c.armL.up.rotation.set(-.75, 0, .12); c.armL.lo.rotation.set(-1.15, 0, 0); c.armR.up.rotation.set(-.7 + .05 * Math.sin(performance.now() / 160), 0, -.18); c.armR.lo.rotation.set(-1.2, 0, 0); c.headG.rotation.x = .22; };

export class Happens {
  constructor(life) { this.l = life; this.w = life.w; this.c = new Callouts({ l: life, w: life.w, on: { seed: 'h' } }); this.on = null; this.next = 22; this.last = null; this.stats = { begun: 0, ended: 0, helped: 0 }; }
  get quiet() { const w = this.w; return !!this.l.incidents?.on || !w.inTown || !w.lives || w.home || w.god || w.tour.mode || !w.graph || w.knocked || w.play.panel || (w.police?.stars || 0) > 1 || w.driving && Math.abs(w.car.speed) > 15; }
  /* something is going on close to you already: no second thing on top of it */
  near(r = 70) { const o = this.on, m = this.w.walker; return !!o && Math.hypot(o.x - m.x, o.z - m.z) < r; }
  /* a stretch of kerb with room for it, out of sight */
  spot(cars) {
    const w = this.w, f = w.focus(), S = w.sim, free = (x, z) => !w.bi.inside(x, z) && w.lives.unseen(x, z) && ![...S.actors.values()].some(a => a.kind === 'car' && a.kerb && Math.hypot(a.x - x, a.z - z) < 5.6) && !(w.clutter?.boxes(x, z, 5) || []).some(b => Math.hypot(b.c[0] - x, b.c[2] - z) < 1.4 + Math.min(b.h[0], b.h[2], 2)) && Math.hypot(w.car.x - x, w.car.z - z) > 7;
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.283, d = NEAR + Math.random() * (FAR - NEAR - 15), n = w.graph.nearest(f.x + Math.cos(a) * d, f.z + Math.sin(a) * d, 26, true), e = n?.edge; if (!e || !/^(residential|tertiary|unclassified|secondary|primary)$/.test(e.c) || e.r.deck || e.r.bridge || e.r.tunnel || kerbOf(e.r) == null || e.len < 30 || w.tilePending(n.x, n.z)) continue;
      const dir = direction(e.r) || (Math.random() < .5 ? 1 : -1), t = Math.max(15 / e.len, Math.min(1 - 15 / e.len, n.t)), at = [0, 1].slice(0, cars).map(k => ({ t: t - dir * k * 6.3 / e.len })).map(q => ({ ...q, ...kerbAt(e, q.t, dir) })); if (Math.hypot(at[0].x - f.x, at[0].z - f.z) < NEAR || !at.every(q => free(q.x, q.z))) continue;
      const side = (q, f2, r) => ({ x: q.x + q.hx * f2 + q.hz * r, z: q.z + q.hz * f2 - q.hx * r }), p = side(at[0], .4, 2.1); if (w.bi.inside(p.x, p.z) || !w.lives.unseen(p.x, p.z)) continue; return { e, dir, at, side };
    } return null;
  }
  begin(kind) {
    const P = this.spot(KINDS[kind].cars); if (!P) return false; const C = this.c, r = Math.random(), q = P.at[0], b = P.at[1], out = Math.atan2(-q.hz, q.hx), O = this.on = { kind, r, t: 0, end: lasts(kind, Math.random()), men: [], cars: [], x: q.x, z: q.z, state: 'on' }; this.last = kind; this.stats.begun++;
    const car = (vc, k, o) => { const c = C.car(vc, P.e, P.at[k].t, { dir: P.dir, ...o }); O.cars.push(c); return c; }, man = (f, s, yaw, o = {}) => { const p = P.side(q, f, s), m = C.man(p.x, p.z, yaw, 'stand', null, o.tag); m.fixed = o.pose ? yaw : undefined; if (o.pose) m.ac.character.poser = m.pose = o.pose; O.men.push(m); return m; }, along = Math.atan2(q.hx, q.hz);
    if (kind === 'stuck') { car(null, 0, { haz: true }); O.men.push(C.man(P.side(q, .6, 2).x, P.side(q, .6, 2).z, out, 'broken')); O.help = true; }
    else if (kind === 'bump') { car(null, 0, { haz: true }); car(null, 1, { haz: true }); man(-2.4, 2.1, along + Math.PI, { pose: argue(true, r * 9) }); man(-3.7, 2.1, along, { pose: argue(false, r * 9) }); }
    else if (kind === 'stop') { car(null, 0, {}); car('policevan', 1, { lamps: true }); man(.7, 2, along + Math.PI, {}); man(-.6, 2, along, { pose: note, tag: 'law' }); }
    else { const v = car('courier', 0, { hue: 0 }), A = ambulance(); C.kit(v, A.g, A.lamps); const p = P.side(q, -1.2, 2.2), m = C.man(p.x, p.z, along, 'hurt'); O.men.push(m); man(-1.3, 3.05, out + Math.PI, { pose: c => kneel(c, 1), tag: 'medic' }); }
    return true;
  }
  /* everybody goes back to what they were doing: their own car first, and the cars pull away one after the other */
  finish() {
    const O = this.on; if (O.state !== 'on') return; O.state = 'over'; O.t = 0; this.stats.ended++; O.men.forEach((m, i) => { if (m.done || m.ac.hp <= 0) return; m.ac.character.poser = null; m.pose = null; m.t = -i * 1.1; const c = O.cars[Math.min(i, O.cars.length - 1)]; m.to = 'car'; m.car = c; c.wait = (c.wait || 0) + 1; }); O.cars.forEach((c, i) => { c.leaves = true; c.go = -i * 2.6; if (!c.wait) c.done = true; });
  }
  aim() { const O = this.on, w = this.w, me = w.walker, m = O?.men[0]; if (!O?.help || O.state !== 'on' || w.driving || w.home || !m || m.ac.hp <= 0) return null; return Math.hypot(m.ac.pos.x + w.origin.x - me.x, m.ac.pos.z + w.origin.z - me.z) < 2.6 ? { kind: 'happen', text: 'Help get it going' } : null; }
  use() { const O = this.on, w = this.w; if (!O?.help || O.state !== 'on') return; O.help = false; const n = reward(O.r); this.l.pay(n); this.l.mood?.did('win'); this.l.data.me.kind = (this.l.data.me.kind || 0) + 1; this.stats.helped++; w.a.fx?.play?.('crate', .6); w.a.hap?.(); this.l.event = 'street:helped'; w.say('“You are a lifesaver. Take this for a cold drink.” · R ' + n, 4200); this.finish(); this.l.save(); }
  update(dt) {
    const w = this.w, O = this.on, hour = w.a.env.p.time; this.c.update(dt, true); if (!O) { if (this.quiet || (this.next -= dt) > 0) return; this.next = this.begin(choose(Math.random(), hour, this.last)) ? 0 : 3.5; return; }
    O.t += dt; const me = w.driving ? w.car : w.walker, d = Math.hypot(O.x - me.x, O.z - me.z), C = this.c;
    if (O.state === 'on') {
      if (O.men.some(m => m.ac.hp <= 0 || m.ac.fall) || O.cars.some(c => c.a.gone)) { O.help = false; O.state = 'over'; O.t = 0; for (const m of O.men) { m.done = true; if (!m.ac.fall) m.ac.character.poser = null; } for (const c of O.cars) c.done = true; }   /* you made it about you: they stay out of it */
      else if (O.t > O.end || d > 190) this.finish(); else if (d < 11 && !O.said && !w.driving) { O.said = true; w.say(say(LINES[O.kind], O.r), 3000); }
      if ((O.look = (O.look || 0) - dt) < 0 && d < 90 && O.kind !== 'stuck') { O.look = 1; let n = 0; for (const a of w.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.still && !a.dead && !a.trip && Math.hypot(a.x - O.x, a.z - O.z) < 11 && a.hue < .5 && !(a.panic > w.sim.time)) { a.gawk = Math.max(a.gawk || 0, w.sim.time + 1.6); a.face = Math.atan2(O.x - a.x, O.z - a.z); if (++n > 3) break; } }
    } else if (!C.men.length && C.cars.every(c => c.done && c.a.x && !c.a.kerb) || O.t > 200)   /* on the road again: what they do at the next robot is their own business */ { this.on = null; this.next = rest(Math.random(), hour); }
  }
  clear() { this.c.clear(); this.on = null; this.next = 18; }
}
