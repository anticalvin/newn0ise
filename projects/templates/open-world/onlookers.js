// People notice you. Climb a building and a few stop to film; hold a drift or land a jump and they cheer; drive at them and they jump clear, then have something to say.
// show(), clear() and call() are pure, so node can test them. The bodies follow the record in the simulation (sim.js, rig.js).
import { set } from './habits.js';
export const REACH = { climb: 42, drift: 34, air: 45 }, MOST = 9;
const LINES = {
  climb: ['Hey! There are stairs, you know!', 'Is that the window cleaner?', 'Somebody phone somebody.', 'My cousin tried that. Once.', 'Hold on, I am still filming!'], drift: ['Yoh! Do it again!', 'Those tyres are finished.', 'Sho, look at that!', 'Now that is parking.'], air: ['Did you see that?', 'It flew. I promise you, it flew.', 'Again! I missed it!'],
  dive: ['Are you mad?', 'That was my foot!', 'The road is that side!', 'Where did you get that licence?', 'I saw my whole life. It was short.'],
};
export const line = (kind, n) => LINES[kind][Math.abs(n) % LINES[kind].length];
/* what you are doing that is worth stopping for, or null. s: { up: metres off the ground on a wall, drift: seconds, air: seconds } */
export const show = s => s.up > 4.5 ? 'climb' : s.air > .55 ? 'air' : s.drift > .9 ? 'drift' : null;
/* does this person stop for it: a bit over half of them do, always the same ones */
export const curious = (a, kind) => (a.hue * 613 + (kind === 'climb' ? .2 : 0)) % 1 < .58;
export const pose = (a, kind) => kind === 'climb' ? (a.hue * 71 % 1 < .5 ? 'film' : 'point') : a.hue * 71 % 1 < .3 ? 'film' : a.hue * 71 % 1 < .65 ? 'cheer' : 'clap';
/* a car coming at somebody: which way to jump (metres a second, sideways), or null when it will miss them or is too far off. c: { x, z, vx, vz } */
export function clear(c, p, half = 1.1) {
  const v = Math.hypot(c.vx, c.vz); if (v < 4.5) return null; const hx = c.vx / v, hz = c.vz / v, dx = p.x - c.x, dz = p.z - c.z, f = dx * hx + dz * hz, l = dx * hz - dz * hx; if (f < .5 || f > v * 1.15 + 2.5 || Math.abs(l) > half + .55) return null;
  const s = l >= 0 ? 1 : -1; return { x: hz * s, z: -hx * s, t: Math.max(.25, Math.min(.75, (half + 1.1 - Math.abs(l)) / 3.9)) };
}
export class Onlookers {
  constructor(w) { this.w = w; this.t = 0; this.folk = new Set(); this.jump = new Map(); this.said = -99; this.stats = { watched: 0, dived: 0 }; }
  /* how high up a wall you are, over the street */
  up() { const w = this.w, m = w.walker; return w.driving || w.home || w.tour.mode || !m.c ? 0 : m.y - w.heightAt(m.x, m.z); }
  say(kind, a, gap = 14) { const T = this.w.sim.time; if (T - this.said < gap) return; this.said = T; this.w.say('“' + line(kind, a.seed || 1) + '”', 2800); }
  update(dt) {
    const w = this.w, T = w.sim.time; this.leap(dt); if ((this.t -= dt) > 0) return; this.t = .3;
    const F = w.flair?.run, kind = show({ up: this.up(), drift: F?.drift || 0, air: w.driving && F?.air || 0 }), me = w.driving ? w.car : w.walker;
    if (kind) { this.kind = kind; this.until = T + (kind === 'climb' ? 1.6 : 3.2); }
    for (const a of this.folk) { const q = a.trip; if (!q || q.kind !== 'watch' || a.panic > T || a.gone) { this.folk.delete(a); if (q?.kind === 'watch') a.trip = null; continue; } q.look = Math.atan2(me.x - q.x, me.z - q.z); if (!q.go) q.yaw = q.look; if (T < this.until) q.until = T + .8 + a.hue * 2.4; }
    if (!kind || w.police?.stars > 1) return; const R = REACH[kind], before = this.folk.size;
    for (const a of w.sim.actors.values()) {
      if (a.still && a.tier === 'near' && !/sit|lie|ground|bench/.test(a.still.pose) && a.still.kind !== 'keeper' && Math.hypot(a.x - me.x, a.z - me.z) < R * .7) { a.greet = T + 1.4; a.still.face = Math.atan2(me.x - a.x, me.z - a.z); continue; }   /* those already standing about just turn and look */
      if (this.folk.size >= MOST) break; if (a.kind !== 'ped' || a.tier !== 'near' || a.gone || a.dead || a.trip || a.still || a.leg || a.buddy || a.injured || a.panic > T || a.down > T || a.gawk > T || a.inside > T || a.rig?.foe || !curious(a, kind)) continue;
      const d = Math.hypot(a.x - me.x, a.z - me.z); if (d > R || d < 3.5) continue; set(a, 'watch', a.x, a.z, T, 3, Math.atan2(me.x - a.x, me.z - a.z)); a.trip.pose = pose(a, kind); a.busyTill = T + 40; this.folk.add(a); this.stats.watched++;
    }
    if (this.folk.size > before) { const a = [...this.folk].at(-1); if (Math.hypot(a.x - me.x, a.z - me.z) < 26) this.say(kind, a); if (w.driving && F && this.folk.size >= 3 && T - (this.paid || -99) > 12) { this.paid = T; F.add(30 + this.folk.size * 12, 'Crowd of ' + this.folk.size); } }
  }
  /* out of the way */
  leap(dt) {
    const w = this.w, T = w.sim.time, c = w.driving && !w.car.air ? w.car : w.tour.mode === 'bike' ? w.tour.physics : null;
    for (const [a, j] of this.jump) { if ((j.t -= dt) <= 0 || a.down > T || a.gone) { this.jump.delete(a); if (!(a.down > T) && !a.gone && !a.still) { a.gawk = T + 1.6; a.face = Math.atan2((c || w.walker).x - a.x, (c || w.walker).z - a.z); } continue; } a.vx = j.x * 4.2; a.vz = j.z * 4.2; }
    if (!c) return; const v = Math.abs(c.speed); if (v < 4.5) return; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), C = { x: c.x, z: c.z, vx: s * c.speed + k * (c.lat || 0), vz: k * c.speed - s * (c.lat || 0) };
    for (const a of w.sim.actors.values()) {
      if (a.kind !== 'ped' || a.tier !== 'near' || a.gone || a.dead || a.injured || a.down > T || a.jumped > T || this.jump.has(a) || Math.abs(a.x - c.x) > 30 || Math.abs(a.z - c.z) > 30 || a.still && /sit|lie|ground|bench/.test(a.still.pose)) continue;
      const j = clear(C, a, w.bike ? .5 : 1.1); if (!j) continue; a.jumped = T + 5; if (a.hue * 337 % 1 > .86) continue;   /* looking at a phone */
      if (w.resolve(a.x + j.x * 2, a.z + j.z * 2, .3, null).moved) { j.x = -j.x; j.z = -j.z; j.t = Math.min(.85, j.t + .3); } if (a.still) w.sim.leave(a); if (a.trip) a.trip = null; this.jump.set(a, j); this.stats.dived++; this.say('dive', a, 7);
    }
  }
}
