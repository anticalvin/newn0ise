// Being arrested, shown: hands up on your knees, an officer walks round behind you, the cuffs go on, you are stood up and walked to the car, and the back door shuts. Only then does the screen go dark (custody.js).
// Nothing is decided here: money, record and car belong to custody.js, and every step has a time limit, so a blocked street can never hold you.
// Nobody slides or sits down in the road: when the two of you cannot meet, or the car cannot be reached, it goes dark there. An officer who is no longer there arrests nobody.
import { kneel } from './guards.js';
export const STEP = { reach: 4, cuff: 1.5, rise: .7, walk: 9, seat: 1.1 }, PACE = 1.25;
const ORDER = ['reach', 'cuff', 'rise', 'walk', 'seat'], ease = t => t * t * (3 - 2 * t), clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, e) => a + (b - a) * e;
/* which step comes next, or null when it is over */
export const after = (at, t, done) => done || t >= STEP[at] ? ORDER[ORDER.indexOf(at) + 1] || null : at;
/* the back door of a car: [x, z, yaw facing the car] on the side nearer to you */
export function door(u, x, z, half = 1.05) { const s = Math.sin(u.yaw), c = Math.cos(u.yaw), side = (x - u.x) * c - (z - u.z) * s >= 0 ? 1 : -1, o = half + .42; return { x: u.x + c * side * o - s * .7, z: u.z - s * side * o - c * .7, yaw: Math.atan2(-c * side, s * side) }; }
/* legs that walk by the metre, hands behind the back (held 1) or out in front of you on somebody else's arm (held 0) */
export function led(c, m, go, held, duck = 0) {
  const p = m * 4.3, set = (o, x, y, z) => o.rotation.set(x, y, z), a = .42 * go; c.body.rotation.set(0, 0, 0); c.body.position.set(0, .96 - duck * .34 - Math.abs(Math.cos(p)) * .02 * go, 0); c.hips.rotation.set(0, 0, 0); c.spine.rotation.set((held ? .16 : .04) + duck * .5, 0, 0); c.headG.rotation.set(held ? .22 : 0, 0, 0);
  for (const [g, s] of [[c.legL, 1], [c.legR, -1]]) { const k = Math.sin(p) * s; set(g.up, -k * a - duck * .9, 0, .04 * s); set(g.lo, .06 + Math.max(0, Math.cos(p) * s) * .75 * go + duck * 1.6, 0, 0); set(g.end, -duck * .5, 0, 0); }
  for (const [g, s] of [[c.armL, 1], [c.armR, -1]]) held ? (set(g.up, .62, 0, .1 * s), set(g.lo, -.5, 0, -.75 * s)) : (set(g.up, s < 0 ? -1.05 : -.55, 0, .08 * s), set(g.lo, s < 0 ? -.45 : -.95, 0, 0));
}

export class Cuffing {
  constructor(law, officer, car, done) {
    Object.assign(this, { law, w: law.w, o: officer, car, done, at: 'reach', t: 0, m: 0, over: false }); const w = this.w, me = w.walker; this.ch = w.a.character; this.ch.kneelT = 0; me.vx = me.vz = me.vy = 0; w.a.cam.pitch = Math.max(w.a.cam.pitch, .12);
    this.pose = (c, dt = 1 / 60) => this.mine(c, dt); this.ch.poser = this.pose; const ac = officer.ac; ac.character.setGun?.(null); officer.gun = null; officer.kind = null; ac.weaponPose = null; this.hands = c => this.theirs(c);
    /* everybody else lowers what they hold and watches */
    for (const q of w.police.officers) { q.held = true; if (q.ac.brain) q.ac.brain.aggro = false; q.ac.sentry = () => { const I = q.ac.intent, a = q.ac; I.mx = I.mz = 0; if (q !== officer) a.yaw = Math.atan2(me.x - w.origin.x - a.pos.x, me.z - w.origin.z - a.pos.z); else this.lead(); }; }
    w.a.fx?.play?.('click', .5);
  }
  /* where the officer stands: right behind you, a little to the side */
  post() { const m = this.w.walker, s = Math.sin(m.yaw), c = Math.cos(m.yaw), side = this.at === 'walk' || this.at === 'seat' ? .34 : 0; return { x: m.x - s * .56 - c * side, z: m.z - c * .56 + s * side }; }
  lead() {
    const w = this.w, a = this.o.ac, I = a.intent, q = this.post(), x = a.pos.x + w.origin.x, z = a.pos.z + w.origin.z, m = w.walker; let dx = q.x - x, dz = q.z - z; const d = Math.hypot(dx, dz); this.far = d;
    if (this.at === 'reach') { const r = Math.hypot(x - m.x, z - m.z), front = (x - m.x) * Math.sin(m.yaw) + (z - m.z) * Math.cos(m.yaw) > -.2; if (front && r < 1.8) { const side = (x - m.x) * Math.cos(m.yaw) - (z - m.z) * Math.sin(m.yaw) >= 0 ? 1 : -1; dx = Math.cos(m.yaw) * side * .95 - Math.sin(m.yaw) * .6 + m.x - x; dz = -Math.sin(m.yaw) * side * .95 - Math.cos(m.yaw) * .6 + m.z - z; } const k = Math.hypot(dx, dz) || 1; I.run = d > 4; I.walk = !I.run; I.mx = d > .22 ? dx / k : 0; I.mz = d > .22 ? dz / k : 0; a.yaw = d > 1.4 ? Math.atan2(dx, dz) : Math.atan2(m.x - x, m.z - z); return; }
    I.mx = I.mz = 0; const y = w.groundAt(q.x, q.z, m.y); a.pos.x = q.x - w.origin.x; a.pos.z = q.z - w.origin.z; if (Math.abs(a.pos.y - y) < 1) a.pos.y = y; a.vel?.set?.(0, 0, 0); a.yaw = m.yaw; if (!a.character.poser) a.character.poser = this.hands;
  }
  mine(c, dt) { const at = this.at, k = clamp(this.t / STEP[at]); if (at === 'reach') return kneel(c, dt); if (at === 'cuff') { kneel(c, dt); const e = ease(clamp(k * 1.6)); for (const [g, s] of [[c.armL, 1], [c.armR, -1]]) { g.up.rotation.set(mix(-2.35, .62, e), 0, mix(.62, .1, e) * s); g.lo.rotation.set(mix(-2.05, -.5, e), 0, mix(0, -.75, e) * s); } return; }
    if (at === 'rise') { const e = 1 - ease(k), t = c.kneelT; c.kneelT = e; kneel(c, 0); c.kneelT = t; for (const [g, s] of [[c.armL, 1], [c.armR, -1]]) { g.up.rotation.set(.62, 0, .1 * s); g.lo.rotation.set(-.5, 0, -.75 * s); } return; } led(c, this.m, at === 'walk' ? 1 : .3, 1, at === 'seat' ? ease(k) : 0); }
  theirs(c) { led(c, this.m, this.at === 'walk' ? 1 : 0, 0); if (this.at === 'cuff') { c.spine.rotation.x = .5; } }
  step(dt) {
    if (this.over) return; const w = this.w, me = w.walker; this.t += dt; if (this.law.out || !this.o.ac.alive || this.o.ac.hp <= 0 || !w.police.officers.includes(this.o)) return this.end(true); me.vx = me.vz = 0; me.speed = 0; w.life.holding = w.brawl.held = w.brawl.aiming = false; let ok = false;
    if (this.at === 'reach') ok = this.far !== undefined && this.far < .32; else if (this.at === 'walk') { const D = this.D ||= this.car ? door(this.car, me.x, me.z) : null; if (!D) ok = this.t > 2.4; const tx = D ? D.x : me.x + Math.sin(me.yaw) * 5, tz = D ? D.z : me.z + Math.cos(me.yaw) * 5, dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz);
      if (D && d < .15) ok = true; else { const g = Math.min(d, PACE * dt), q = w.resolve(me.x + dx / (d || 1) * g, me.z + dz / (d || 1) * g, .3, null), n = Math.hypot(q.x - me.x, q.z - me.z); me.x = q.x; me.z = q.z; me.y = w.groundAt(q.x, q.z, me.y); this.m += n; const y = Math.atan2(dx, dz), e = Math.atan2(Math.sin(y - me.yaw), Math.cos(y - me.yaw)); me.yaw += Math.max(-3 * dt, Math.min(3 * dt, e)); this.stuck = n < g * .3 ? (this.stuck || 0) + dt : 0; if (this.stuck > 1.2) ok = true; } }
    if (this.at === 'seat' && this.D) { const e = Math.atan2(Math.sin(this.D.yaw - me.yaw), Math.cos(this.D.yaw - me.yaw)); me.yaw += Math.max(-4 * dt, Math.min(4 * dt, e)); }
    const n = after(this.at, this.t, ok); if (n === this.at) return; if (this.at === 'reach' && !(this.far < 1.3)) return this.end(false); if (this.at === 'walk' && this.D && Math.hypot(this.D.x - me.x, this.D.z - me.z) > 1.3) return this.end(false); this.t = 0; if (!n) { w.a.fx?.play?.('thud', .7); return this.end(false); } this.at = n; if (n === 'cuff') { w.a.fx?.play?.('crate', .35); w.a.hap?.(); w.say('“Hands behind your back.”', 1700); } if (n === 'walk') w.say(this.car ? '“To the car. Mind your head.”' : '“Walk.”', 2200);
  }
  end(broken) { if (this.over) return; this.over = true; const c = this.o.ac.character; if (c.poser === this.hands) c.poser = null; if (this.ch.poser === this.pose && broken) this.ch.poser = null; for (const q of this.w.police.officers) { q.held = false; if (broken) { q.ac.sentry = null; q.kind = null; q.gun = null; if (q.ac.brain) q.ac.brain.aggro = true; } } this.done(broken); }
  /* a press of the skip key: straight to the end */
  skip() { if (this.t > .3 || this.at !== 'reach') this.end(false); }
}
