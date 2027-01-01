// Natural motion: one shared balance layer for every Character (player and NPCs). Pure maths, no three.js.
// The centre of mass is an inverted pendulum on springs. Body-frame acceleration (start, stop, cut, landing) and hit impulses
// push it off balance; the body answers like a person would: torso tips and recovers, head stabilises gaze, arms go out for
// balance, knees soften, and past the limit it stumbles and takes a catch step. Hits also kick individual bones' angular
// velocity, which the animator's critically damped springs turn into a bounded physical whip and recovery.
// Rigs differ by PROFILE, not by copies of this code. A rig without these bones should skip motion (Character falls back to pure keyframes).
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export const MOTION_PROFILES = {
  default: { mass: 1.0, stiff: 38, damp: 7.5, inertia: 0.022, limit: 0.32, tilt: 1.25, flail: 1.0, knees: 0.45, whip: 1.0 },
  player:  { mass: 0.9, stiff: 52, damp: 9.5, inertia: 0.017, limit: 0.36, tilt: 1.0,  flail: 0.7, knees: 0.35, whip: 0.8 },
  heavy:   { mass: 1.6, stiff: 30, damp: 8.0, inertia: 0.016, limit: 0.28, tilt: 0.9,  flail: 0.6, knees: 0.5,  whip: 0.6 },
};

export class NaturalMotion {
  constructor(profile = 'default') { this.p = MOTION_PROFILES[profile] || MOTION_PROFILES.default; this.name = profile; this.cx = 0; this.cz = 0; this.vx = 0; this.vz = 0; this.pf = 0; this.ps = 0; this.af = 0; this.as = 0; this.bal = 0; this.stumble = 0; this.t = 0; this.init = false; this.look = 0; this.lookW = 0; this.pl = 0; }
  profile(name) { if (name !== this.name && MOTION_PROFILES[name]) { this.name = name; this.p = MOTION_PROFILES[name]; } }
  // lx: push toward the character's left(+)/right(-), lz: forward(+)/back(-), str: m/s-ish
  push(lx, lz, str) { const m = this.p.mass; this.vx += lx * str * 0.35 / m; this.vz += lz * str * 0.35 / m; }

  // s: Character state; T: target pose (Float32Array, 3 per bone); BI: bone index; vel: animator bone velocities; actW: authored action weight
  apply(dt, s, T, BI, vel, actW) {
    if (dt <= 0) return; const P = this.p; this.t += dt;
    if (!this.init) { this.pf = s.vf; this.ps = s.vs; this.init = true; }
    // body-frame acceleration, smoothed so frame noise doesn't jitter the torso; landings add a vertical-to-forward squash
    const af = clamp((s.vf - this.pf) / dt, -45, 45), as = clamp((s.vs - this.ps) / dt, -45, 45); this.pf = s.vf; this.ps = s.vs;
    const sm = 1 - Math.exp(-dt * 20); this.af += (af - this.af) * sm; this.as += (as - this.as) * sm;
    const g = s.onGround ? 1 : 0.15;
    // pendulum: inertia drives the COM opposite the acceleration; the controller (stiff/damp) pulls it back over the feet
    const ax = -P.stiff * this.cx - P.damp * this.vx - this.as * P.inertia * P.stiff * g;
    const az = -P.stiff * this.cz - P.damp * this.vz - this.af * P.inertia * P.stiff * g;
    this.vx += ax * dt; this.vz += az * dt; this.cx = clamp(this.cx + this.vx * dt, -0.6, 0.6); this.cz = clamp(this.cz + this.vz * dt, -0.6, 0.6);
    // landing carries momentum: a running landing pitches the COM forward (and can stumble), a dead drop just loads the knees
    const lt = s.landT || 0; if (lt > this.pl + 0.08 && s.onGround) { this.vz += lt * (0.6 + Math.abs(s.vf) * 0.22) / P.mass; } this.pl = lt;
    const off = Math.hypot(this.cx, this.cz), bal = clamp(off / P.limit, 0, 2); this.bal += (bal - this.bal) * Math.min(1, dt * 12);
    // stumble: past the limit, hold a short stumble state (bigger knees, wider arms) until recovered
    if (bal > 1 && s.onGround) this.stumble = Math.min(1, this.stumble + dt * 6); else this.stumble = Math.max(0, this.stumble - dt * 2.2);
    const w = (1 - 0.75 * actW) * (s.act === 'down' || s.act === 'getup' ? 0 : 1); if (w <= 0) return;
    const add = (b, x, y, z) => { const i = BI[b] * 3; T[i] += x * w; T[i + 1] += y * w; T[i + 2] += z * w; };
    const cz = this.cz * P.tilt, cx = this.cx * P.tilt, B = this.bal, st = this.stumble;
    // torso follows the COM, hips counter-shift, head counter-rotates to keep the gaze level
    const tz = clamp(cz, -0.16, 0.16);   // the torso answers acceleration with a small tip, never a fold
    add('spine', tz * 0.7, 0, 0); add('chest', tz * 0.35, 0, -cx * 0.4); add('body', 0, 0, -cx * 0.4);
    add('hips', -tz * 0.2, 0, cx * 0.25); add('head', -tz * 0.9, 0, cx * 0.5);
    // look-at: head leads, chest and spine follow, like a person turning to see someone (clamped, eased, fades when nothing is there)
    const lw = s.look == null ? 0 : 1; this.lookW += (lw - this.lookW) * Math.min(1, dt * 4); if (s.look != null) this.look += (clamp(s.look, -1.4, 1.4) - this.look) * Math.min(1, dt * 7);
    const la = this.look * this.lookW * (1 - actW); if (Math.abs(la) > 1e-3) { add('head', 0, la * 0.55, 0); add('chest', 0, la * 0.25, 0); add('spine', 0, la * 0.1, 0); }
    // terrain: lean into hills, feet match the ground, the uphill leg folds and the pelvis drops so both feet stay planted
    const sF = s.slopeF || 0, sR = s.slopeR || 0;
    if (Math.abs(sF) + Math.abs(sR) > 0.01) { add('spine', clamp(sF * 0.3, -0.12, 0.12), 0, 0); add('head', -clamp(sF * 0.3, -0.12, 0.12), 0, 0); add('ftR', -sF * 0.8, 0, 0); add('ftL', -sF * 0.8, 0, 0);
      const up = Math.abs(sR), L = sR > 0 ? 1 : 0, R = 1 - L; add('thL', -up * 1.1 * L, 0, 0); add('shL', up * 1.9 * L, 0, 0); add('thR', -up * 1.1 * R, 0, 0); add('shR', up * 1.9 * R, 0, 0);
      add('ftL', -up * 0.8 * L, 0, sR * 0.6); add('ftR', -up * 0.8 * R, 0, sR * 0.6); add('bpos', 0, -up * 0.16 - Math.abs(sF) * 0.04, 0); add('body', 0, 0, sR * 0.15); }
    // arms: abduct for balance (both sides), reach toward the fall, windmill a little in a stumble
    const fl = P.flail * clamp(B - 0.35, 0, 1.4), wm = st * Math.sin(this.t * 13) * 0.35 * P.flail;
    add('uaR', -wm, 0, -fl * 0.7); add('uaL', wm, 0, fl * 0.7);   // what setting off and stopping do to the arms is in soma/sway.js
    add('laR', -fl * 0.35, 0, 0); add('laL', -fl * 0.35, 0, 0);
    // legs: soften knees and drop the pelvis in proportion to imbalance; in a stumble widen stance toward the fall (catch step)
    const kn = P.knees * clamp(B, 0, 1.3) + st * 0.25;
    add('shR', kn, 0, 0); add('shL', kn, 0, 0); add('thR', -kn * 0.45 - cz * st * 0.8, 0, -cx * st * 0.5); add('thL', -kn * 0.45 + cz * st * 0.3, 0, -cx * st * 0.5);
    add('bpos', 0, -kn * 0.07, 0);
  }

  // bone-level impulse: the animator's springs turn it into a whip and recovery (bounded: added to velocity, never to pose)
  kick(vel, BI, lx, lz, str, part = 'chest') {
    const k = str * this.p.whip / this.p.mass, v = (b, ax, a) => { vel[BI[b] * 3 + ax] += a; };
    v('spine', 0, lz * k * 2.2); v('chest', 0, lz * k * 3.0); v('chest', 2, -lx * k * 2.6); v('head', 0, lz * k * 5.5); v('head', 2, -lx * k * 4.5); v('body', 2, -lx * k * 1.2);
    if (part === 'head') { v('head', 0, lz * k * 6); v('head', 1, lx * k * 4); }
    v('uaR', 2, -k * 3.5); v('uaL', 2, k * 3.5); v('uaR', 0, -lz * k * 2.5); v('uaL', 0, -lz * k * 2.5);
    this.push(lx, lz, str);
  }
}
