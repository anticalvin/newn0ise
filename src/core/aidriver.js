import { stream } from './rng.js';
const RND = stream('core/aidriver');
// AI driver: issues the SAME intent a player does ({thr, str, brk, hb}) to the SAME physics Car, so there is one vehicle model for everybody. Pure pursuit toward the
// next gate, a speed target from how sharply the route turns after it, braking before the corner, and a short reverse-and-retry when stuck. `skill` scales pace.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class AiDriver {
  constructor(car, { skill = 0.85, wobble = 0.04 } = {}) { this.car = car; this.skill = skill; this.stuck = 0; this.rev = 0; this.ph = RND() * 6.28; this.wobble = wobble; }
  // gates: [{x,z,fx,fz}] route; next: index of the gate to reach; returns nothing, writes car.input
  drive(gates, next, dt) {
    const c = this.car, I = c.input, g = gates[next % gates.length], g2 = gates[(next + 1) % gates.length], p = c.cp, yaw = c.yaw(), sp = c.speed;
    this.ph += dt; this.sinceStuck = (this.sinceStuck ?? 99) + dt; const dx = g.x - p.x, dz = g.z - p.z, dist = Math.hypot(dx, dz), look = Math.min(dist, 6 + sp * 0.35);
    // aim a little past the gate centre toward the following gate so corners are cut smoothly, not squared off
    const aim = clamp(1 - dist / 22, 0, 0.65), tx = g.x + (g2.x - g.x) * aim * 0.35, tz = g.z + (g2.z - g.z) * aim * 0.35, ax = tx - p.x, az = tz - p.z;
    let err = Math.atan2(ax, az) - yaw; err = Math.atan2(Math.sin(err), Math.cos(err));
    // turn sharpness after this gate sets the speed we may carry through it
    const d1 = Math.atan2(g.fx, g.fz), d2 = Math.atan2(g2.x - g.x, g2.z - g.z); let turn = d2 - d1; turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    const vCorner = (30 - 20 * clamp(turn / 1.2, 0, 1)) * this.skill, off = Math.abs(err),
      // The gate has to lie outside the car's turning circle, or it orbits the gate for ever: the widest arc that still reaches it sets a second limit.
      vReach = off < 0.12 ? 99 : Math.max(5, Math.sqrt(7.5 * dist / (2 * Math.sin(Math.min(off, Math.PI / 2)))) * (off > Math.PI / 2 ? 0.6 : 1)), vTarget = Math.min(vCorner + dist * 0.55, 38 * this.skill, vReach), brakeDist = Math.max(0, (sp * sp - vCorner * vCorner) / 16);
    let thr = clamp((vTarget - sp) / 5, -1, 1), brk = dist < brakeDist + 4 && sp > vCorner + 2 ? clamp((sp - vCorner) / 14, 0.15, 1) : 0; if (sp > vReach + 1.5) brk = Math.max(brk, clamp((sp - vReach) / 10, 0.15, 0.9)); if (brk > 0) thr = 0;
    I.str = clamp(err * 1.6 + Math.sin(this.ph * 1.7) * this.wobble, -1, 1); I.thr = thr; I.brk = brk; I.hb = 0;
    // stuck: pinned for 1.6 s while asking for throttle -> reverse a moment with the wheel turned the other way
    if (this.rev > 0) { this.rev -= dt; I.thr = -0.8; I.str = -I.str; I.brk = 0; return; }
    if (sp < 1.0 && thr > 0.3) { this.stuck += dt; if (this.stuck > 1.6) { this.tries = this.sinceStuck < 6 ? Math.min(3, (this.tries || 0) + 1) : 0; this.sinceStuck = 0; this.rev = 1.2 + this.tries * 0.6; this.stuck = 0; } } else this.stuck = Math.max(0, this.stuck - dt);
  }
}
