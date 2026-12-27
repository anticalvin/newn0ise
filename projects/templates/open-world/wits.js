// What people do about you and about each other, second by second. Point a gun at somebody and their hands go up; a shot close by sends some to the ground with their hands over their heads and the rest away from it, not just anywhere.
// Run down a pavement and people get out of the way; stand beside one and they look at you; two who would walk through each other each give a little.
// away(), yields(), apart(), nerve() and glance() are pure, so node can test them. The bodies follow the record in the simulation (sim.js, rig.js).
export const AIM = 15, SHOT = 13;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), still = /sit|lie|ground|bench/;
/* how somebody takes a gun pointed at them, always the same person the same way: most put their hands up, some run at once */
export const nerve = a => (a.hue * 811) % 1 < .24 ? 'run' : 'hands';
/* what somebody does when a shot goes off d metres away, and after how long: nobody in a street all moves at the same instant, or the same way. 'cower' drops where they are, 'stare' stops and looks before walking on, 'run' goes. */
export function reacts(a, d) { const u = (a.hue * 617) % 1, v = (a.hue * 233) % 1, wait = .12 + v * 1.1 + d / 70; return { how: d < 24 ? (u < .46 ? 'cower' : 'run') : d < 50 ? (u < .3 ? 'cower' : u < .66 ? 'stare' : 'run') : u < .84 ? 'stare' : 'run', wait }; }
/* a shot this near: down on the ground for a moment, or straight off */
export const ducks = (a, d) => d < SHOT && (a.hue * 419) % 1 < .45;
/* of the ways on from here, the one that ends farthest from the trouble, unless it leads straight past it */
export function away(from, here, ends) { let b = -1, bs = -1e9; const d0 = Math.hypot(here.x - from.x, here.z - from.z); ends.forEach((e, i) => { const far = Math.hypot(e.x - from.x, e.z - from.z), ex = e.x - here.x, ez = e.z - here.z, u = Math.max(0, Math.min(1, ((from.x - here.x) * ex + (from.z - here.z) * ez) / (ex * ex + ez * ez || 1))), past = Math.hypot(here.x + ex * u - from.x, here.z + ez * u - from.z), s = Math.min(far, 220) + (past < d0 - 2 ? -200 : 0); if (s > bs) { bs = s; b = i; } }); return b; }
/* somebody coming at a run: which way to step (metres), or null when they will miss. c: { x, z, vx, vz } */
export function yields(c, p, reach = 1.1) { const v = Math.hypot(c.vx, c.vz); if (v < 3.6) return null; const hx = c.vx / v, hz = c.vz / v, dx = p.x - c.x, dz = p.z - c.z, f = dx * hx + dz * hz, l = dx * hz - dz * hx; if (f < .3 || f > v * .75 || Math.abs(l) > .72) return null; const s = l >= 0 ? 1 : -1, m = reach - Math.abs(l); return { x: hz * s * m, z: -hx * s * m }; }
/* two people: how far each gives this frame, or null. Those about to meet step to their own left; those already too close move apart. */
export function apart(a, b, dt) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 2.6) return null;
  if (d < .62) { const k = (.62 - d) * Math.min(1, dt * 5) / 2, u = d > .02 ? [dx / d, dz / d] : [Math.cos(a.yaw), -Math.sin(a.yaw)]; return [-u[0] * k, -u[1] * k, u[0] * k, u[1] * k]; }
  const ax = Math.sin(a.yaw), az = Math.cos(a.yaw), bx = Math.sin(b.yaw), bz = Math.cos(b.yaw); if (ax * bx + az * bz > -.4 || ax * dx + az * dz < 0) return null;
  const l = dx * az - dz * ax; if (Math.abs(l) > .7) return null; const k = Math.min(1, dt * 1.5) * (.75 - Math.abs(l)) * .8; return [az * k, -ax * k, bz * k, -bx * k];
}
/* how far a head turns towards something at (x, z), or 0 when it is behind them */
export function glance(a, x, z, most = 1.05) { const q = wrap(Math.atan2(x - a.x, z - a.z) - a.yaw); return Math.abs(q) > 2 ? 0 : Math.max(-most, Math.min(most, q)); }

/* somebody with a place of their own (behind a till, at a stall, in a scene): they stay there and take fright where they stand, and get back to it afterwards. Not somebody asleep on the ground. */
export const rooted = a => !!a.still && (!!a.still.role || !!a.still.stay && !/lie|ground/.test(a.still.pose || ''));
const SAY = { hands: ['Take it easy. Take it easy.', 'Please. I have not seen anything.', 'Okay, okay. My hands are up.', 'Not today, please.', 'Whatever you want. Just calm down.'], push: ['Watch it!', 'Slow down!', 'Yoh, where is the fire?', 'Excuse you.'] };
export class Wits {
  constructor(w) { this.w = w; if (w.sim) w.sim.scared = (a, ev) => this.one(a, ev.e.x, ev.e.z, ev.d); this.t = 0; this.held = new Set(); this.said = -99; this.lx = this.lz = null; this.stats = { hands: 0, ducked: 0, stepped: 0 }; }
  say(k, a, gap = 9) { const T = this.w.sim.time; if (T - this.said < gap) return; this.said = T; const l = SAY[k]; this.w.say('“' + l[Math.abs(a.seed || 1) % l.length] + '”', 2400); }
  free(a, T) { return a.kind === 'ped' && a.tier === 'near' && !a.gone && !a.dead && !a.injured && !(a.down > T) && !(a.inside > T) && !a.rig?.foe && !a.thief && (!a.still?.stay || rooted(a)); }
  /* hold a pose on the spot, facing something. A seat or a chat is given up for it. */
  freeze(a, pose, x, z, stay) {
    const w = this.w, T = w.sim.time; if (rooted(a) || a.still?.was) { const s = a.still; s.was ??= [s.pose, s.yaw]; s.pose = pose; s.yaw = Math.atan2(x - a.x, z - a.z); a.panic = 0; a.calm = T + stay; this.held.add(a); return true; } if (a.still) { w.sim.leave(a); if (a.still) return false; } if (a.trip?.with) a.trip.with.trip = null; a.buddy = null; a.panic = 0; a.gawk = 0;
    const X = a.x - (a.ox || 0), Z = a.z - (a.oz || 0), yaw = Math.atan2(x - a.x, z - a.z); a.trip = { kind: 'fear', pose, x: X, z: Z, hx: X, hz: Z, tx: X, tz: Z, yaw, look: yaw, go: 0, stay, until: T + stay, t0: T }; a.busyTill = T + 60; this.held.add(a); return true;
  }
  run(a, x, z, s = 11) { const T = this.w.sim.time; if (rooted(a)) return void this.freeze(a, 'cower', x, z, 4 + a.hue * 4); if (a.still) this.w.sim.leave(a); a.trip = null; a.leg = null; a.dread = { x, z }; a.panic = Math.max(a.panic || 0, T + s + a.hue * 5); this.w.sim.flee?.(a); }
  /* the person under the sight, near enough to matter and not behind a wall */
  target() {
    const w = this.w, B = w.brawl; if (w.driving || w.home || !B.aiming || B.weapon === 'fists' || B.weapon === 'ball' || !B.def(B.weapon)?.range) return null; const me = w.walker, D = w.a.camera.getWorldDirection(this.dir ||= w.a.camera.position.clone()), n = Math.hypot(D.x, D.z) || 1, T = w.sim.time; let b = null, bs = .16;
    for (const a of w.sim.actors.values()) { if (!this.free(a, T)) continue; const dx = a.x - me.x, dz = a.z - me.z, d = Math.hypot(dx, dz); if (d > AIM || d < .4) continue; const f = (dx * D.x + dz * D.z) / n, l = Math.abs(dx * D.z - dz * D.x) / n; if (f > 0 && l / f < bs + .5 / d && Math.abs(w.actorFloor(a.x, a.z, a) - me.y) < 3) { bs = l / f; b = a; } }
    return b && !w.lives?.blocked(me.x, me.z, b.x, b.z) ? b : null;
  }
  sheltered(a, x, z) {
    const w = this.w;
    if (!w.cover || w.home || a.leg || !w.groundAt) return false;
    const hit = w.cover.between({ x: a.x, y: w.groundAt(a.x, a.z) + .8, z: a.z },
      { x, y: w.groundAt(x, z) + 1.4, z });
    return hit && hit.t < 2.4;
  }
  shot(x, z) {
    const w = this.w, T = w.sim.time; for (const a of w.sim.actors.values()) { if (!this.free(a, T)) continue; const d = Math.hypot(a.x - x, a.z - z); if (d > 45) continue; a.dread = { x, z }; if (a.trip?.kind === 'fear' && a.trip.pose === 'cower') { a.trip.until = Math.max(a.trip.until, T + 2.5); a.panic = 0; continue; } if (rooted(a)) { this.freeze(a, d < 24 || a.hue > .3 ? 'cower' : 'hands', x, z, 4 + a.hue * 5); this.stats.ducked++; continue; } if ((ducks(a, d) || d > 4 && d < 26 && this.sheltered(a, x, z)) && this.freeze(a, 'cower', x, z, 3 + a.hue * 4)) { if (a.trip) a.trip.yaw = a.trip.look += Math.PI; this.stats.ducked++; } else if (a.panic > T) w.sim.flee?.(a); }
  }
  one(a, x, z, d) { const T = this.w.sim.time; if (a.trip?.kind === 'fear') return; a.dread = { x, z }; if (a.shy) return; const q = reacts(a, d); a.shy = { ...q, at: T + q.wait }; (this.shy ||= new Set()).add(a); }
  /* everybody within earshot: each in their own time and their own way. Cars simply go. */
  scare(x, z, r) {
    const S = this.w.sim, T = S.time; for (const a of S.actors.values()) { if (a.tier !== 'near' && a.tier !== 'medium') continue; const d = Math.hypot(a.x - x, a.z - z); if (d >= r) continue; if (a.kind !== 'ped') { a.panic = Math.max(a.panic || 0, T + 10 + a.hue * 6); continue; }
      if (a.trip?.kind === 'fear') continue; a.dread = { x, z }; if (a.panic > T) { a.panic = Math.max(a.panic, T + 6 + a.hue * 5); continue; } if (a.shy) continue; const q = reacts(a, d); a.shy = { ...q, at: T + q.wait }; (this.shy ||= new Set()).add(a); }
  }
  settle(T) { for (const a of this.shy || []) { const q = a.shy; if (!q || a.gone || a.dead) { a.shy = null; this.shy.delete(a); continue; } if (T < q.at) continue; if (q.done) { if (T > q.done) { a.shy = null; this.shy.delete(a); } continue; } q.done = T + 5; const D = a.dread; if (a.down > T || a.inside > T || a.trip?.kind === 'fear') continue; if (q.how === 'cower' && this.free(a, T) && this.freeze(a, 'cower', D.x, D.z, 4 + a.hue * 6)) { if (a.trip) a.trip.yaw = a.trip.look += Math.PI; this.stats.ducked++; } else if (q.how === 'stare') { a.gawk = T + 1.2 + a.hue * 2.6; a.face = Math.atan2(D.x - a.x, D.z - a.z); } else { a.panic = Math.max(a.panic || 0, T + 7 + a.hue * 8); this.w.sim.flee?.(a); } } }
  update(dt) {
    this.settle(this.w.sim.time); const w = this.w, T = w.sim.time, me = w.walker, foot = !w.driving && !w.home; const vx = this.lx == null ? 0 : (me.x - this.lx) / Math.max(dt, .001), vz = this.lx == null ? 0 : (me.z - this.lz) / Math.max(dt, .001); this.lx = me.x; this.lz = me.z; const C = { x: me.x, z: me.z, vx: Math.abs(vx) < 12 ? vx : 0, vz: Math.abs(vz) < 12 ? vz : 0 };
    for (const a of this.held) { if (a.still?.was) { a.panic = 0; if (T > a.calm || a.gone || a.down > T) { this.held.delete(a); [a.still.pose, a.still.yaw] = a.still.was; a.still.was = null; a.aimT = 0; } continue; } const q = a.trip; if (q?.kind !== 'fear' || a.gone || a.down > T) { this.held.delete(a); if (q?.kind === 'fear') a.trip = null; else if (!q && !a.gone && !a.dead && !a.still && !(a.down > T) && !(a.panic > T)) { const d = a.dread || me; this.run(a, d.x, d.z); } } else if (T > q.until || a.panic > T) { this.held.delete(a); a.trip = null; const d = a.dread || me; this.run(a, d.x, d.z); } }
    if ((this.t -= dt) <= 0) { this.t = .15; const a = this.target(); if (a) { a.dread = { x: me.x, z: me.z }; if (rooted(a)) { if (!a.still.was) { this.stats.hands++; this.say('hands', a); } this.freeze(a, 'hands', me.x, me.z, 2.4); a.aimT = (a.aimT || 0) + .15; a.still.role && w.shopfolk?.held(a, a.aimT); } else if (a.trip?.kind === 'fear') { a.trip.until = Math.max(a.trip.until, T + 1.8); a.trip.yaw = a.trip.look = Math.atan2(me.x - a.x, me.z - a.z); } else if (!(a.panic > T)) { if (nerve(a) === 'run') this.run(a, me.x, me.z); else if (this.freeze(a, 'hands', me.x, me.z, 2.2)) { this.stats.hands++; this.say('hands', a); } } } }
    /* the ones close to you, and close to each other */
    const l = this.list ||= []; l.length = 0; for (const a of w.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.gone && !a.dead && !(a.down > T) && !(a.inside > T) && Math.abs(a.x - me.x) < 55 && Math.abs(a.z - me.z) < 55) l.push(a); l.sort((p, q) => p.x - q.x);
    for (let i = 0; i < l.length; i++) {
      const a = l[i], d = Math.hypot(a.x - me.x, a.z - me.z); if (a.rig) a.rig.character && (a.rig.character.glance = foot && d < 6.5 && !(a.panic > T) && a.trip?.pose !== 'cower' ? glance(a, me.x, me.z) : 0);
      if (foot && d < 6 && !(a.stepT > T) && !a.leg && !(a.still && (a.still.stay || still.test(a.still.pose))) && a.trip?.kind !== 'fear') { const s = yields(C, a); if (s && !w.resolve(a.x + s.x, a.z + s.z, .3, null).moved) { a.vx = (a.vx || 0) + s.x * 6; a.vz = (a.vz || 0) + s.z * 6; a.stepT = T + 1.4; this.stats.stepped++; if (d < 2.6) this.say('push', a, 16); } }
      for (let j = i + 1; j < l.length && l[j].x - a.x < 2.6; j++) { const b = l[j]; if (Math.abs(b.z - a.z) > 2.6 || a.trip?.with === b) continue; const m = apart(a, b, dt); if (!m) continue; const fa = this.gives(a), fb = this.gives(b); if (fa) { a.ox = (a.ox || 0) + m[0] * (fb ? 1 : 2); a.oz = (a.oz || 0) + m[1] * (fb ? 1 : 2); } if (fb) { b.ox = (b.ox || 0) + m[2] * (fa ? 1 : 2); b.oz = (b.oz || 0) + m[3] * (fa ? 1 : 2); } }
    }
  }
  gives(a) { return !a.still && !a.trip && Math.hypot(a.ox || 0, a.oz || 0) < 1.1; }
}
