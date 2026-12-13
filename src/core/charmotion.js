import { startPhysicalFall } from './soma/fall.js';
// Character Motion service: ONE traversal and contact service for the player and every NPC (actor.js owns one per actor).
//   motion.js (NaturalMotion) is the balance layer: it makes torso, arms and knees answer to acceleration and hits. This file decides what is POSSIBLE and corrects contacts:
//     - mantle: probes the ledge (wall in reach, top height, walkable top, headroom, landing clearance, overhang) and rejects with a reason; plays a low vault or a higher climb with hand placement
//     - roll: follows the ground (the controller keeps the feet on it), respects collision, eases back into locomotion with its velocity kept (no snap)
//     - jump: caps take-off speed under a low ceiling; landing compression already comes from actor.landT (fall speed, slope) and NaturalMotion
//     - contact reactions (props slower than combat.js's damaging 6.2 m/s,; faster props are combat.js's: one owner per contact): a moving prop or vehicle that reaches an actor gives a bounded, directional stagger; one continuous contact fires once; arms loosen then recover (`loose`)
//   Seeded: every actor gets small repeatable variations (timing, impulse) from `seed`, so replaying the same inputs gives the same motion.
//   Unsupported rigs: the service only moves the actor (position, state) and exposes `pose()`; a rig that cannot use it ignores it, and keyframe animation plays alone.
// Profiles (MOTION) are plain JSON; `new CharacterMotion(actor, {profile:{...}})` overrides any field (docs/VIEW_AIM.md, docs/MOTION_SERVICE.md).
export const MOTION = {
  id: 'charmotion.default', version: 1,
  mantle: { vault: 1.05, high: 1.75, reach: 0.8, headroom: 1.9, clear: 0.45, dur: { vault: 0.5, high: 0.85 }, cooldown: 0.5, minLow: 0.45 },
  roll: { dur: 0.72, speed: 6.2, tail: 0.25, hardFall: 9.5, cooldown: 0.5 },
  jump: { ceilingMargin: 0.12, gravity: 20 },
  react: { minClosing: 2.0, impulse: 0.5, maxImpulse: 4.8, lift: 0.9, stagger: 0.5, loose: 0.9, cooldown: 0.35, radius: 0.45 },
};
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const mulberry = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const merge = (a, b) => { const o = { ...a }; for (const k in b || {}) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return o; };
let counter = 0;

export class CharacterMotion {
  constructor(actor, opts = {}) {
    this.a = actor; this.P = merge(MOTION, opts.profile); this.seed = opts.seed != null ? opts.seed : (0x9e3779b9 ^ Math.imul(++counter, 2654435761)) >>> 0; const r = mulberry(this.seed);
    this.v = { dur: 0.93 + r() * 0.14, impulse: 0.88 + r() * 0.24, roll: 0.95 + r() * 0.1, sway: r() * 6.28 };
    this.cool = 0; this.rollCool = 0; this.m = null; this.rl = null; this.contacts = new Map(); this.reactCool = 0; this.last = { mantle: null, react: null };
    this.loose = 0; this.tumble = 0; this.arms = 0; this.events = [];
  }
  get busy() { return !!(this.m || this.rl); }
  emit(type, data) { this.events.push({ type, ...data }); if (this.events.length > 24) this.events.shift(); const A = this.a.app; if (A.events && A.events.emit) A.events.emit('motion.' + type, { actor: this.a.name, ...data }); }
  // ray against level geometry (fixed bodies only; the actor's own collider is excluded)
  cast(o, d, max) {
    const ph = this.a.app.phys; if (!ph || !ph.ready) return null; const R = ph.R, F = R.QueryFilterFlags;
    const h = ph.world.castRayAndGetNormal(new R.Ray({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z }), max, true, F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC, undefined, this.a.col);
    return h ? { t: h.timeOfImpact, n: h.normal, p: { x: o.x + d.x * h.timeOfImpact, y: o.y + d.y * h.timeOfImpact, z: o.z + d.z * h.timeOfImpact } } : null;
  }
  // Can this actor mantle in `dir` ({x,z} unit)? Returns {ok, reason, type, top, stand, hand, height}
  probeLedge(dir) {
    const a = this.a, P = this.P.mantle, y0 = a.pos.y, o = { x: a.pos.x, y: y0 + 0.5, z: a.pos.z }, d = { x: dir.x, y: 0, z: dir.z };
    const wall = this.cast(o, d, P.reach + 0.3); if (!wall || Math.abs(wall.n.y) > 0.5) return { ok: false, reason: 'no_wall' };
    const wx = wall.p.x, wz = wall.p.z, px = wx + d.x * 0.3, pz = wz + d.z * 0.3;
    const top = this.cast({ x: px, y: y0 + P.high + 0.5, z: pz }, { x: 0, y: -1, z: 0 }, P.high + 0.7);
    if (!top) return { ok: false, reason: 'no_top' };
    const height = top.p.y - y0; if (height > P.high) return { ok: false, reason: 'too_high', height }; if (height < P.minLow) return { ok: false, reason: 'too_low', height };
    if (top.n.y < 0.7) return { ok: false, reason: 'blocked_top', height };
    const ty = top.p.y;
    if (this.cast({ x: px, y: ty + 0.06, z: pz }, { x: 0, y: 1, z: 0 }, P.headroom)) return { ok: false, reason: 'no_headroom', height };
    if (this.cast({ x: a.pos.x, y: ty + 0.9, z: a.pos.z }, d, P.reach + 0.3 + P.clear)) return { ok: false, reason: 'blocked_top', height };
    if (this.cast({ x: wx - d.x * 0.1, y: ty + 0.5, z: wz - d.z * 0.1 }, d, P.clear + 0.1)) return { ok: false, reason: 'no_landing', height };
    return { ok: true, type: height <= P.vault ? 'vault' : 'high', top: ty, stand: { x: wx + d.x * P.clear, y: ty, z: wz + d.z * P.clear }, hand: { x: wx, y: ty, z: wz }, height };
  }
  tryMantle(dir) {
    const a = this.a; if (this.cool > 0 || this.busy || !a.alive || a.state !== 'free') return false;
    const r = this.last.mantle = this.probeLedge(dir); if (!r.ok) { this.emit('mantle.reject', { reason: r.reason }); return false; }
    this.m = { ...r, t: 0, dur: this.P.mantle.dur[r.type] * this.v.dur, from: { x: a.pos.x, y: a.pos.y, z: a.pos.z }, dir: { x: dir.x, z: dir.z } };
    if (a.soma) {
      const approach = Math.max(0,a.vel.x*dir.x+a.vel.z*dir.z);
      this.m.dur *= clamp(1 + .12*(r.height-1) - .025*approach, .82, 1.16);
    }
    a.state = 'mantle'; a.stateT = 0; a.vel.set(0, 0, 0); a.blocking = false; a.yaw = Math.atan2(dir.x, dir.z); a.jumpBuf = 0;
    this.emit('mantle.start', { type: r.type, height: +r.height.toFixed(2) }); return true;
  }
  stepMantle(dt) {
    const a = this.a, m = this.m; m.t += dt; const k = clamp(m.t / m.dur, 0, 1), vault = m.type === 'vault';
    const rise = vault ? sstep(k / 0.7) : sstep(k / 0.55), fw = vault ? sstep(k) : sstep((k - 0.4) / 0.6);
    a.pos.set(m.from.x + (m.stand.x - m.from.x) * fw, m.from.y + (m.top - m.from.y) * rise + (vault ? Math.sin(k * Math.PI) * 0.12 : 0), m.from.z + (m.stand.z - m.from.z) * fw);
    a.vel.set(0, 0, 0); a.onGround = false; this.arms = Math.sin(clamp(k * 1.1, 0, 1) * Math.PI) ** 0.7; a.app.phys.teleport(a);
    if (k >= 1) { this.m = null; a.state = 'free'; a.stateT = 0; a.pos.y = m.top; a.vel.set(m.dir.x * 1.6, -1, m.dir.z * 1.6); this.cool = this.P.mantle.cooldown; this.emit('mantle.end', { type: m.type }); }
  }
  tryRoll(dir) {
    const a = this.a; if (this.rollCool > 0 || this.busy || !a.alive || a.state !== 'free') return false;
    const d = Math.hypot(dir.x, dir.z) || 1; this.rl = { t: 0, dur: this.P.roll.dur * this.v.dur, dir: { x: dir.x / d, z: dir.z / d }, sp: this.P.roll.speed * this.v.roll };
    a.state = 'roll'; a.stateT = 0; a.blocking = false; a.inv = Math.max(a.inv, 0.3); a.yaw = Math.atan2(dir.x, dir.z); this.emit('roll.start', {}); return true;
  }
  stepRoll(dt) {
    const a = this.a, r = this.rl, P = this.P.roll; r.t += dt; const k = clamp(r.t / r.dur, 0, 1), tail = 1 - P.tail;
    const sp = r.sp * (1 - 0.3 * Math.min(k, tail)) * (k < tail ? 1 : 1 - 0.4 * sstep((k - tail) / P.tail));
    a.vel.x = r.dir.x * sp; a.vel.z = r.dir.z * sp; this.tumble = Math.PI * 2 * sstep(k / 0.9); this.arms = Math.sin(k * Math.PI) * 0.5;
    if (r.t >= r.dur) { this.rl = null; a.state = 'free'; a.stateT = 0; this.tumble = 0; this.rollCool = P.cooldown; this.emit('roll.end', {}); }
  }
  // take-off speed under a ceiling: the head stops below it instead of slamming into it
  jumpSpeed(base) {
    const a = this.a, J = this.P.jump, c = this.cast({ x: a.pos.x, y: a.pos.y + 1.7, z: a.pos.z }, { x: 0, y: 1, z: 0 }, 2.6); if (!c) return base;
    const room = Math.max(0, c.t - J.ceilingMargin); return room >= base * base / (2 * J.gravity) ? base : Math.sqrt(2 * J.gravity * room);
  }
  // low-speed prop reactions for the controller
  sources() {
    const A = this.a.app, out = [];
    for (const b of (A.boulders && A.boulders.items) || []) if ((b.cp || b.p) && b.v && !b.held) out.push({ id: b, p: b.cp || b.p, v: b.v, r: Math.min(b.r || 0.4, 1.4), mass: b.mass || 1, kind: 'prop' });
    return out;
  }
  checkContacts(dt) {
    const a = this.a, R = this.P.react; this.reactCool = Math.max(0, this.reactCool - dt);
    if (!a.alive || a.frozen || a.state === 'down' || a.state === 'dead' || a.state === 'mantle' || a.state === 'roll') return;
    const cx = a.pos.x, cy = a.pos.y + 0.9, cz = a.pos.z;
    for (const s of this.sources()) {
      const dx = cx - s.p.x, dy = cy - s.p.y, dz = cz - s.p.z, dist = Math.hypot(dx, dy, dz) || 1e-3, near = dist < s.r + R.radius, sp = Math.hypot(s.v.x, s.v.y, s.v.z);
      const closing = (s.v.x * dx + s.v.y * dy + s.v.z * dz) / dist - (a.vel.x * dx + a.vel.z * dz) / dist, latched = this.contacts.has(s.id);
      if (!near) { if (latched && dist > s.r + R.radius + 0.8) this.contacts.delete(s.id); continue; }   // released only once clearly apart: one continuous contact fires once
      if (latched) continue;
      if (this.reactCool > 0 || a.state === 'hit' || closing < R.minClosing || sp < R.minClosing) { if (closing < 0.3) this.contacts.set(s.id, 1); continue; }
      this.contacts.set(s.id, 1); this.reactCool = R.cooldown;
      const hl = Math.hypot(s.v.x, s.v.z) || 1, dirx = s.v.x / hl, dirz = s.v.z / hl, mf = clamp(Math.sqrt(s.mass) / 2, 0.5, 2.2), imp = clamp(closing * R.impulse * mf * this.v.impulse, 0.8, R.maxImpulse);
      a.vel.x += dirx * imp; a.vel.z += dirz * imp; if (a.onGround) a.vel.y = Math.max(a.vel.y, R.lift * clamp(imp / R.maxImpulse, 0.3, 1));
      a.stun(R.stagger * (0.8 + 0.4 * clamp(imp / R.maxImpulse, 0, 1))); a.freeze = 0; this.loose = R.loose;
      const nm = a.character && a.character.motion; if (nm && nm.push) nm.push(dirx * Math.cos(a.yaw) - dirz * Math.sin(a.yaw), dirx * Math.sin(a.yaw) + dirz * Math.cos(a.yaw), imp * 1.4);   // balance layer: tips and recovers
      this.last.react = { source: s.kind, impulse: imp, closing, dir: [dirx, dirz] }; this.emit('react', { source: s.kind, impulse: +imp.toFixed(2) });
    }
  }
  contactVehicle(car, impulse, direction) {
    const a = this.a;
    if (!a.alive || a.frozen || this.reactCool > 0 || !['free', 'hit', 'attack'].includes(a.state)) return false;
    const h = Math.hypot(direction.x, direction.z);
    const strength = impulse * h / (70 * a.scale ** 3);
    if (h < .2 || strength < 1.6) return false;
    const x = direction.x / h, z = direction.z / h;
    const speed = clamp(strength * .55, 1.2, 8);
    this.reactCool = .65;
    this.loose = 1;
    if (strength > 5) { if (!startPhysicalFall(a, { x, z }, speed)) a.startDown({ x, z }, speed, false); }
    else {
      a.stun(.32);
      a.vel.x += x * speed;
      a.vel.z += z * speed;
    }
    a.freeze = 0;
    a.character.push(x * Math.cos(a.yaw) - z * Math.sin(a.yaw), x * Math.sin(a.yaw) + z * Math.cos(a.yaw), Math.min(1.5, speed * .28), 'chest');
    this.last.react = { source: 'vehicle', impulse: speed, closing: strength, dir: [x, z] };
    this.emit('react', { source: 'vehicle', impulse: +speed.toFixed(2), vehicle: car.id });
    return true;
  }
  // fixed step; true when the service owns the actor's motion this step (mantle)
  step(dt) {
    const a = this.a; this.cool = Math.max(0, this.cool - dt); this.rollCool = Math.max(0, this.rollCool - dt); this.loose = Math.max(0, this.loose - dt * 0.9);
    if (this.m) { if (a.state !== 'mantle') this.m = null; else { this.stepMantle(dt); return true; } }
    if (this.rl) { if (a.state !== 'roll') { this.rl = null; this.tumble = 0; } else this.stepRoll(dt); }
    if (!this.m && !this.rl) { this.tumble = 0; this.arms *= Math.exp(-8 * dt); }
    this.checkContacts(dt); return false;
  }
  reset() { this.m = null; this.rl = null; this.contacts.clear(); this.loose = this.tumble = this.arms = 0; this.cool = this.rollCool = 0; }
  // what the rig overlay reads: arms hang loose and sway (balance loss), rise for a mantle; tumble is a pitch about the hips
  pose(t) { return { loose: clamp(this.loose, 0, 1), arms: this.arms, tumble: this.tumble, sway: Math.sin(t * 9 + this.v.sway) }; }
}
