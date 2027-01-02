// SOMA gait: one stride clock drives both feet. No looping walk clip: the planner turns the body's own velocity into footfalls, and the legs are solved to them.
//   - one phase per stride, the feet half a cycle apart, so steps are evenly spaced at every speed (two independent triggers used to fire in pairs: that was the hop)
//   - cadence and duty (how long a foot stays down) follow speed like a person's: a walk always has a foot down, a jog spends a short time in the air, a sprint more
//   - a planted foot is LOCKED in the world. When the hip travels past it the heel peels off, only as far as the leg needs, so the leg never over-stretches or drags
//   - the landing point is re-aimed every frame from velocity, turn rate and balance, so a cut or a stop changes the step that is already in the air
//   - the pelvis is a spring: highest over the standing leg in a walk, lowest in a run (the leg loads and gives), blended through the change of gait, never a snap
//   - standing still, turning on the spot and catching a push are single steps, taken by whichever foot is worst placed
// The planner works in world metres. A rig supplies its leg geometry ({L1, L2, ankle, hipX, hipY} in root units; the block figure and every imported model have their own) and takes
// back ankle targets (footAnkle), foot yaw/pitch and a pelvis height. The block figure is solved here (solveBlock); an imported skeleton is solved in rigimport.js with the same targets.
import * as THREE from 'three';

const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const minjerk = u => { u = clamp(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); };
const wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

// the block figure's legs in block units: thigh and shin lengths, sole-to-ankle height, hip half width, rest hip-joint height above the sole line
export const BLOCK_LEG = { L1: 0.47, L2: 0.46, ankle: 0.0425, hipX: 0.09, hipY: 0.9725 };

/** Two-bone IK: knee position for a hip, a (clamped) target and a pole direction. Returns the reachable ankle in `ank`. */
const tbD = new V();
export function twoBone(hip, target, L1, L2, pole, knee, ank) {
  const d = tbD.copy(target).sub(hip); let len = d.length(); if (len < 1e-6) { d.set(0, -1, 0); len = 1; }
  const maxL = L1 + L2 - 1e-4, minL = Math.abs(L1 - L2) + 1e-3, dl = clamp(len, minL, maxL); d.multiplyScalar(1 / len);
  const along = (L1 * L1 + dl * dl - L2 * L2) / (2 * dl), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
  const bend = knee.copy(pole).addScaledVector(d, -pole.dot(d)); if (bend.lengthSq() < 1e-8) bend.set(0, 0, 1); bend.normalize();
  ank.copy(hip).addScaledVector(d, dl); knee.multiplyScalar(h).addScaledVector(d, along).add(hip);
  return len <= maxL;
}

/** Ankle height above the contact line for a sole pitched by p (toe down +): the ball of the foot (1.6 ankle heights ahead) or the heel (0.8 behind) is the pivot. */
export const ankleLift = (p, a) => a * Math.cos(p) + (p > 0 ? a * 1.6 : a * 0.8) * Math.sin(Math.abs(p));
/** World ankle position of a planned foot. The sole pivots on the ball (heel up) or the heel (toe up), so the ankle travels forward as the heel peels. */
export function footAnkle(f, a, out) {
  if(f.q)return out.set(0,a,0).applyQuaternion(f.q).add(f.p);
  const p = f.pitch, x = p > 0 ? 1.6 * a * (1 - Math.cos(p)) + a * Math.sin(p) : -0.8 * a * (1 - Math.cos(p)) + a * Math.sin(p);
  return out.set(f.p.x + Math.sin(f.yaw) * x, f.p.y + ankleLift(p, a), f.p.z + Math.cos(f.yaw) * x);
}

/** How a person moves at a speed (m/s): steps per second, the share of the stride each foot is down, and 0..1 how much of a run it is. Leg length scales the cadence. */
export function gaitAt(sp, leg = 0.81) {
  const run = sstep((sp - 2) / 1.3), walkCad = 1.3 + 0.62 * Math.min(sp, 2.2), runCad = 2.68 + 0.19 * Math.max(0, sp - 3);
  const cad = (walkCad + (runCad - walkCad) * run) * Math.sqrt(0.81 / Math.max(0.2, leg));
  const duty = (0.66 - 0.045 * Math.min(sp, 2.4)) * (1 - run) + (0.27 - 0.026 * clamp(sp - 3, 0, 4)) * run;
  return { cad, duty, run };
}
const mkFoot = () => ({ p: new V(), p0: new V(), p1: new V(), mode: 0, t: 0, T: 0.4, u: 0, planted: 9, yaw: 0, yaw0: 0, pitch: 0, pitch0: 0, gy: 0, clr: 0 });
const damp = (o, x, v, want, st, dt) => { const om = 2 / st, k = om * dt, ex = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k), d = o[x] - want, tp = (o[v] + om * d) * dt; o[v] = (o[v] - om * tp) * ex; o[x] = want + (d + tp) * ex; };

// Setting off, the standing foot starts under the hip instead of well ahead of it, so the first swing is a quick one: at the normal pace the body outruns that foot and sinks.
const FIRST = 1.6;
export class Gait {
  constructor() {
    this.f = [mkFoot(), mkFoot()]; this.onStep = null; this.stepsMade = 0; this.tmp = [new V(), new V(), new V()]; this.reset(); this.live = false;
    this.hipY = this.hipV = this.dropW = 0;
  }
  reset() { this.init = false; this.walking = false; this.phase = 0; this.sn = 0; this.armDrive = 0; this.sway = 0; this.amp = 0; this.sp = 0; this.idleT = 0; this.lastSp = 0; this.vx = this.vz = 0; this.yawRate = 0; this.lastYaw = null; this.run = 0; this.under = 0; this.climb = 0; this.gyLast = null; }
  // the comfortable spot of foot i (0 right, 1 left) when the body is at `hc`
  home(i, hc, yaw, G, stance, out) {
    const sg = i2s(i), w = G.hipX + 0.015 + 0.05 * stance, fw = stance * (i === 1 ? 0.2 : -0.1), c = Math.cos(yaw), s = Math.sin(yaw);
    return out.set(hc.x + c * sg * w + s * fw, 0, hc.z - s * sg * w + c * fw);
  }
  /** Advance the plan. ch: Character, G: leg geometry in world metres, s: update state, ground: (x,z)->y, restHip: hip height of the bind pose, extraDrop: authored crouch or squash in metres. */
  update(ch, dt, s, G, ground, restHip, extraDrop = 0) {
    this.live = true; if (!(dt > 0)) { this.dropW = this.hipY - restHip; return true; }
    const root = ch.root, yaw = root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), hc = this.tmp[0].set(root.position.x, 0, root.position.z);
    // a respawn, teleport or seat change is not a step: forget the old footholds, or the legs stretch back to where the body used to be
    if (this.init && Math.hypot(hc.x - this.lx, hc.z - this.lz) > 0.5 + 14 * dt || this.init && Math.abs(root.position.y - this.ly) > 1.2 + 40 * dt) this.reset();
    this.lx = hc.x; this.lz = hc.z; this.ly = root.position.y;
    if (this.lastYaw == null) this.lastYaw = yaw;
    const rate = clamp(wrap(yaw - this.lastYaw) / dt, -7, 7); this.lastYaw = yaw; this.yawRate += (rate - this.yawRate) * (1 - Math.exp(-14 * dt));
    this.vx = fx * s.vf + fz * s.vs; this.vz = fz * s.vf - fx * s.vs;
    const sp = Math.hypot(this.vx, this.vz), gy0 = ground(hc.x, hc.z), Lc = (G.L1 + G.L2) * 0.992, stance = ch.stW || 0, bal = ch.motion ? ch.motion.bal : 0;
    this.under = gy0;
    if (!this.init) {
      for (let i = 0; i < 2; i++) { const f = this.f[i]; this.home(i, hc, yaw, G, stance, f.p); f.p.y = ground(f.p.x, f.p.z); f.mode = 0; f.planted = 1; f.yaw = yaw; f.pitch = 0; }
      this.gy = gy0; this.gv = 0; this.hipY = gy0 + G.ankle + Lc * 0.985; this.hipV = 0; this.sp = sp; this.init = true;
    }
    this.sp += (sp - this.sp) * (1 - Math.exp(-18 * dt));
    this.idleT = sp < 0.42 && sp <= this.lastSp + 1e-3 ? this.idleT + dt : 0; this.lastSp = sp;
    if (!this.walking && sp > 0.5) this.start(hc, yaw, G); else if (this.walking && (this.idleT > 0.03 || sp < 0.1)) this.stop();
    const k = gaitAt(this.sp, G.L1 + G.L2); this.run = k.run;
    const n = Math.min(6, Math.max(1, Math.ceil(dt / 0.02))), h = dt / n;
    const C = { yaw, G, Lc, stance, bal, sp, k, ground, slope: s.slopeF || 0, fwd: sp > 0.1 ? s.vf / sp : 1, ch };
    for (let i = 0; i < n; i++) if (this.walking) this.stride(hc, h, C); else this.settle(hc, h, C);
    this.pelvis(hc, dt, C, gy0, extraDrop); this.dropW = this.hipY - restHip;
    this.feet(hc, dt, C); this.signals(hc, dt, C); return true;
  }
  // first step: the foot that is further behind leads off
  start(hc, yaw, G) {
    const a = v => (v.p.x - hc.x) * this.vx + (v.p.z - hc.z) * this.vz, up = this.f.findIndex(f => f.mode === 1), first = up >= 0 ? up : a(this.f[0]) <= a(this.f[1]) ? 0 : 1, d = gaitAt(this.sp, G.L1 + G.L2).duty;
    const u = up >= 0 ? this.f[up].u : 0; this.walking = true; this.phase = frac(d + u * (1 - d) - first * 0.5 + 1e-4);
    this.first = FIRST; if (up < 0) this.lift(this.f[first], hc);
  }
  stop() { this.walking = false; for (const f of this.f) if (f.mode === 1) { f.p0.copy(f.p); f.pitch0 = f.pitch; f.yaw0 = f.yaw; f.t = 0; f.u = 0; f.T = 0.2; f.clr = 0.02; f.gy = f.p.y; f.set = true; } }
  // a planted foot stays on its own bit of floor when that floor changes height under it (finer ground streaming in, a lift), instead of holding the pelvis down at the old one
  rest(f, ground, dt) { const y = ground(f.p.x, f.p.z), d = y - f.p.y; if (!(Math.abs(d) > 0.05)) return; f.p.y = Math.abs(d) > 0.6 ? y : f.p.y + d * (1 - Math.exp(-18 * dt)); }
  lift(f, hc) { f.mode = 1; f.u = 0; f.t = 0; f.p0.copy(f.p); if (hc) { f.rx = f.p.x - hc.x; f.rz = f.p.z - hc.z; f.r0 = clamp(f.p.y - this.under, -1, 1); } f.gy = f.p.y; f.pitch0 = f.pitch; f.yaw0 = f.yaw; f.set = false; }
  land(f, i, sp) { f.mode = 0; f.planted = 0; f.u = 0; f.p.x = f.p1.x; f.p.z = f.p1.z; f.p.y = f.p1.y; this.stepsMade++; this.first = 0; if (this.onStep) this.onStep(-i2s(i), sp); }
  // ---- travelling: both feet on the stride clock ----
  stride(hc, dt, C) {
    const { yaw, G, Lc, sp, k, ground } = C, dx = sp > 0.05 ? this.vx / sp : Math.sin(yaw), dz = sp > 0.05 ? this.vz / sp : Math.cos(yaw), hill = 1 + 0.55 * Math.min(1, Math.abs(this.climb) / Math.max(1.5, sp)), f0 = k.cad / 2 * (this.first || 1) * hill, travel = sp * k.duty / (k.cad / 2 * hill);   // quick short steps on a hill
    // a sharp turn or a push can carry the hip away from the standing foot: hurry the clock instead of stretching the leg
    let over = 0; for (let i = 0; i < 2; i++) { const f = this.f[i]; if (f.mode === 0) over = Math.max(over, Math.hypot(f.p.x - hc.x, f.p.z - hc.z) / Lc - 0.72); }
    const inc = Math.min(0.12, f0 * (1 + 3 * Math.max(0, over)) * dt); this.phase = frac(this.phase + inc);
    for (let i = 0; i < 2; i++) {
      const f = this.f[i], sg = i2s(i), ps = frac(this.phase + i * 0.5);
      if (f.mode === 0) { this.rest(f, ground, dt); f.planted += dt; f.ps = ps / k.duty; if ((ps >= k.duty || k.run > 0.5 && this.climb < -1 && this.hipY - f.p.y < Lc * 0.56) && f.planted > 0.05) this.lift(f, hc); else if (f.planted > 0.05 || ps < k.duty) continue; if (f.mode === 0) continue; }
      const wrapped = ps < k.duty && f.u > 0.35, u = wrapped ? 1 : clamp((ps - k.duty) / (1 - k.duty), 0, 1); f.u = Math.max(f.u, u); f.t += dt;
      const left = (1 - f.u) * (1 - k.duty) / f0, turn = clamp(this.yawRate * left, -0.6, 0.6), yw = yaw + turn, ct = Math.cos(turn / 2), st = Math.sin(turn / 2);
      const vx = this.vx * ct + this.vz * st, vz = this.vz * ct - this.vx * st, w = (G.hipX + 0.012) * (1 - 0.42 * k.run) + 0.05 * C.stance, ahead = travel * (0.4 - 0.02 * k.run);
      f.p1.set(hc.x + vx * left + dx * ahead + Math.cos(yw) * sg * w, 0, hc.z + vz * left + dz * ahead - Math.sin(yw) * sg * w);
      const mo = C.ch.motion; if (mo && C.bal > 0.25) { const c = 0.5 * Math.min(1.4, C.bal), cy = Math.cos(yaw), sy = Math.sin(yaw); f.p1.x += (sy * mo.cz + cy * mo.cx) * c; f.p1.z += (cy * mo.cz - sy * mo.cx) * c; }   // step toward the fall
      f.ax = f.p1.x - hc.x - vx * left; f.az = f.p1.z - hc.z - vz * left; f.p1.y = ground(f.p1.x, f.p1.z); f.r1 = clamp(f.p1.y - ground(hc.x + vx * left, hc.z + vz * left), -Lc * 0.6, Lc * 0.5); f.yaw1 = yw + sg * 0.07 * (1 - k.run);
      f.clr = (0.05 + 0.03 * Math.min(1, sp / 1.7)) * (1 - k.run) + (0.15 + 0.05 * clamp(sp - 3, 0, 4)) * k.run;
      this.fly(f, k.run); this.swing(f, hc, (1 - k.duty) / f0, k.run, ground, G); if (wrapped || f.u >= 1) this.land(f, i, sp);
    }
  }
  // Travelling, the foot swings under the hip, not through the world: it leaves with a little of the ground's speed, folds, passes and reaches. A world-space path would trail
  // so far behind a sprinting hip that the knee locks straight.
  // Its height rides with the body too: on a hill the landing place is a metre or two above the hip while the foot is still on its way there.
  swing(f, hc, T, run, ground, G) {
    const u = f.u, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = 3 * u2 - 2 * u3, h11 = u3 - u2, a = T * (0.3 - 0.12 * run), b = T * (0.42 - 0.2 * run);
    f.p.x = hc.x + h00 * f.rx + h01 * f.ax - h10 * this.vx * a - h11 * this.vx * b; f.p.z = hc.z + h00 * f.rz + h01 * f.az - h10 * this.vz * a - h11 * this.vz * b;
    const under = ground(hc.x, hc.z), r0 = f.r0 ?? 0, dy = f.r1 - r0, arc = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.86 - 0.12 * run))), 1.2);
    f.p.y = Math.max(under + r0 + dy * (dy > 0 ? sstep(u * 1.5) : sstep((u - 0.3) / 0.7)) + (f.clr + Math.max(0, dy) * 0.2) * arc, ground(f.p.x, f.p.z) + f.clr * 0.35 * arc); if (this.climb < -1 || f.u > 0.06) f.p.y = Math.min(f.p.y, Math.max(f.p.y - 0.3, this.hipY - (G.L1 + G.L2) * 0.49));
  }
  // the foot in the air: rest to rest in the world, up early over a step, late down off one, heel high behind in a run
  fly(f, run) {
    const u = f.u, m = minjerk(u), dy = f.p1.y - f.gy, rise = dy > 0 ? sstep(u * 1.9) : sstep((u - 0.45) / 0.55), arc = Math.sin(Math.PI * Math.pow(u, 0.86 - 0.12 * run));
    f.p.x = f.p0.x + (f.p1.x - f.p0.x) * m; f.p.z = f.p0.z + (f.p1.z - f.p0.z) * m; f.p.y = f.gy + dy * rise + (f.clr + Math.max(0, dy) * 0.25) * Math.pow(Math.max(0, arc), 1.2);
    f.yaw = f.yaw0 + wrap(f.yaw1 - f.yaw0) * sstep(u * 1.15);
    const heel = f.set ? 0 : (-0.24 * (1 - run) + 0.02 * run) * sstep((u - 0.5) / 0.4), tuck = f.set ? 0 : 0.55 * run * Math.sin(Math.PI * Math.min(1, u * 1.35)); f.pitch = f.pitch0 * (1 - sstep(u / 0.5)) + heel + Math.max(0, tuck);
  }
  // ---- standing: one correcting step at a time ----
  settle(hc, dt, C) {
    const { yaw, G, Lc, stance, bal, ground } = C; let best = -1, bu = 1;
    for (let i = 0; i < 2; i++) {
      const f = this.f[i]; if (f.mode === 1) { f.t += dt; f.u = clamp(f.t / f.T, 0, 1); this.home(i, hc, yaw, G, stance, f.p1); this.catch(f, C); f.p1.y = ground(f.p1.x, f.p1.z); f.yaw1 = yaw + i2s(i) * 0.09; this.fly(f, 0); if (f.u >= 1) this.land(f, i, C.sp); continue; }
      this.rest(f, ground, dt); f.planted += dt; f.ps = 0; const hm = this.home(i, hc, yaw, G, stance, this.tmp[2]), err = Math.hypot(f.p.x - hm.x, f.p.z - hm.z), u = Math.max(err / 0.13, Math.abs(wrap(yaw - f.yaw)) / 0.6, err / (Lc * 0.5), bal > 0.6 ? (bal - 0.2) * 1.4 : 0);
      if (f.planted > (u > 2 ? 0.02 : 0.1) && u > bu) { bu = u; best = i; }
    }
    if (best >= 0 && this.f[1 - best].mode === 0 && this.f[1 - best].planted > (bu > 2 ? 0 : 0.06)) { const f = this.f[best]; this.lift(f); f.set = true; f.T = clamp(0.34 - 0.05 * (bu - 1), 0.22, 0.34); f.clr = 0.04; }
  }
  catch(f, C) { const mo = C.ch.motion; if (!mo || C.bal <= 0.25) return; const c = 0.55 * Math.min(1.4, C.bal), cy = Math.cos(C.yaw), sy = Math.sin(C.yaw); f.p1.x += (sy * mo.cz + cy * mo.cx) * c; f.p1.z += (cy * mo.cz - sy * mo.cx) * c; }
  // ---- pelvis height ----
  pelvis(hc, dt, C, gy0, drop) {
    const { Lc, G, k, sp } = C, moving = this.walking ? 1 : 0, travel = sp * k.duty / (k.cad / 2), fwd = Math.min(Lc * 0.6, travel * (0.4 - 0.02 * k.run));
    // the floor under the body, eased so stairs read as a climb and not as a row of jolts
    // On a hill the floor keeps moving away: without its speed the eased floor trailed almost a metre behind a sprint up a mountain, the hips sank under the feet and the legs whirled round.
    const jump = Math.abs(gy0 - this.gyLast) > 0.35 + 0.02 * sp, climb = this.gyLast == null || jump ? this.climb : clamp((gy0 - this.gyLast) / dt, -9, 9); this.gyLast = gy0; this.climb += (climb - this.climb) * (1 - Math.exp(-9 * dt)); if (sp < 0.3) this.climb = 0;
    if (Math.abs(gy0 - this.gy) > 0.9) { this.hipY += gy0 - this.gy; this.gy = gy0; this.gv = 0; } damp(this, 'gy', 'gv', gy0 + this.climb * 0.17, 0.17, dt); this.gy = clamp(this.gy, gy0 - 0.34, gy0 + 0.34);
    const amp = moving * Math.min(1, sp / 1.4) * (0.016 * (1 - k.run) - 0.018 * k.run), osc = Math.cos(4 * Math.PI * (this.phase - k.duty / 2)); this.amp += (amp - this.amp) * (1 - Math.exp(-9 * dt));
    const tall = Math.min(Lc * 0.985, Math.sqrt(Math.max(0.01, Lc * Lc - fwd * fwd)) + 0.016 - amp * Math.cos(2 * Math.PI * k.duty)) + 0.006 * k.run;   // tall enough that the landing leg just reaches; a runner is up on their legs, not sitting between them
    this.base = (this.base === undefined || this.base === null || !Number.isFinite(this.base) ? tall : this.base) + (tall - (this.base ?? tall)) * (1 - Math.exp(-10 * dt));
    let want = this.gy + G.ankle + this.base + this.amp * osc - drop;
    // the legs that carry weight set the ceiling (a step down, a wide stance) and stairs above the hip's own floor set the floor
    for (let i = 0; i < 2; i++) { const f = this.f[i]; if (f.mode === 1) continue; const sg = i2s(i), dh = Math.hypot(f.p.x - hc.x - Math.cos(C.yaw) * sg * G.hipX, f.p.z - hc.z + Math.sin(C.yaw) * sg * G.hipX), back = (hc.x - f.p.x) * Math.sin(f.yaw) + (hc.z - f.p.z) * Math.cos(f.yaw), q = this.push(f, k, back), eff = Math.max(0, dh - 1.9 * G.ankle * q), reach = f.p.y + G.ankle * (1 + 1.2 * q) + Math.sqrt(Math.max(0.05, Lc * Lc - eff * eff)); want = Math.min(want, reach); }
    want = Math.max(want, this.gy + G.ankle + Lc * 0.45); damp(this, 'hipY', 'hipV', want + this.climb * 0.05, 0.05, dt); if (!Number.isFinite(this.hipY)) { this.hipY = want; this.hipV = 0; }
  }
  // 0..1: how far a planted foot is into its push-off
  push(f, k, back = 0) { return !this.walking ? sstep((back - 0.12) / 0.22) : sstep(((f.ps || 0) - 0.45 - 0.1 * k.run) / 0.5) ; }
  // ---- planted feet: flat after contact, then the heel peels exactly as far as the leg needs ----
  feet(hc, dt, C) {
    const { G, Lc, yaw } = C, an = this.tmp[1];
    for (let i = 0; i < 2; i++) {
      const f = this.f[i]; if (f.mode === 1) continue; const sg = i2s(i), hx = hc.x + Math.cos(yaw) * sg * G.hipX, hz = hc.z - Math.sin(yaw) * sg * G.hipX, flat = -clamp(C.slope * 0.9, -0.5, 0.5);
      const behind = (hc.x - f.p.x) * Math.sin(f.yaw) + (hc.z - f.p.z) * Math.cos(f.yaw) > 0; let want = flat + (this.walking && C.fwd > 0 ? 0.42 * this.push(f, C.k) : 0);
      const cur = f.pitch; if (behind) for (let q = 0; q < 14; q++) { f.pitch = want; footAnkle(f, G.ankle, an); if (Math.hypot(an.x - hx, an.y - this.hipY, an.z - hz) <= Lc || want > 1.1) break; want += 0.08; }
      f.pitch = cur + (want - cur) * (1 - Math.exp(-(want > cur ? 60 : 22) * dt));
      // last resort in a violent change of direction: the foot scuffs rather than the leg tearing
      footAnkle(f, G.ankle, an); const hd = Math.hypot(an.x - hx, an.z - hz), lim = Math.sqrt(Math.max(0.01, (Lc * 1.012) ** 2 - (this.hipY - an.y) ** 2)); if (hd > lim) { const q = (hd - lim) / hd; f.p.x += (hx - an.x) * q; f.p.z += (hz - an.z) * q; }
      const tw = wrap(yaw - f.yaw); if (Math.abs(tw) > 0.75) f.yaw += (tw - Math.sign(tw) * 0.75);
    }
  }
  // ---- what the upper body reads: arm swing, weight shift, and the clip clock ----
  signals(hc, dt, C) {
    const want = this.walking ? Math.cos(2 * Math.PI * (this.phase + 0.5 - C.k.duty * 0.12)) * Math.min(1, C.sp / 1.1) : 0;   // + when the left foot is ahead; read from the clock, so the arms never stutter with a corrected step
    this.sn += (want - this.sn) * (1 - Math.exp(-20 * dt)); this.armDrive = clamp(this.sn + (want - this.sn) * 0.85, -1, 1);
    const side = this.walking ? -Math.cos(2 * Math.PI * (this.phase - C.k.duty / 2)) * (1 - 0.6 * C.k.run) : (this.f[0].mode === 1 ? 1 : 0) - (this.f[1].mode === 1 ? 1 : 0); this.shift = side; this.sway += (side - this.sway) * (1 - Math.exp(-10 * dt));
  }
  /** 0..1 stride phase measured from the LEFT heel strike (the clip library's convention), or null while standing. */
  get clock() { return this.live && this.walking ? frac(this.phase + 0.5) : null; }
}
const i2s = i => (i === 0 ? -1 : 1), frac = x => x - Math.floor(x);

// ---------- block figure: pose the legs from the planner ----------
const qP = new Q(), q1 = new Q(), q2 = new Q(), qd = new Q(), qS = new Q(), v1 = new V(), v2 = new V(), v3 = new V(), eu = new E(0, 0, 0, 'XYZ'), pole = new V(), hip = new V(), knee = new V(), ank = new V(), tg = new V();
const limbAngles = (dir, out) => { out.x = Math.atan2(-dir.z, -dir.y); out.z = Math.asin(clamp(dir.x, -1, 1)); return out; };
export function solveBlock(ch, gait, G, w) {
  const rs = ch.root.scale.x; ch.root.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) {
    const leg = i === 0 ? ch.legR : ch.legL, f = gait.f[i], sg = i === 0 ? -1 : 1, L1 = BLOCK_LEG.L1 * rs, L2 = BLOCK_LEG.L2 * rs;
    leg.up.parent.getWorldQuaternion(qP); leg.up.getWorldPosition(hip);
    // the block's ankle sits at the same sole point as the target: shift by the difference in ankle height (the pelvis is already at the right height)
    footAnkle(f, BLOCK_LEG.ankle * rs, tg);
    pole.set(Math.sin(ch.root.rotation.y) + Math.cos(ch.root.rotation.y) * sg * 0.12, 0.35, Math.cos(ch.root.rotation.y) - Math.sin(ch.root.rotation.y) * sg * 0.12);
    twoBone(hip, tg, L1, L2, pole, knee, ank);
    // thigh
    v1.copy(knee).sub(hip).normalize().applyQuaternion(qd.copy(qP).invert()); limbAngles(v1, v3); eu.set(v3.x, 0, v3.z); q1.setFromEuler(eu);
    const t0 = leg.up.rotation; t0.set(lerpA(t0.x, v3.x, w), lerpA(t0.y, 0, w), lerpA(t0.z, v3.z, w)); q1.setFromEuler(t0);
    const qT = qS.copy(qP).multiply(q1);
    // shin, relative to the thigh
    v2.copy(ank).sub(knee).normalize().applyQuaternion(qd.copy(qT).invert()); limbAngles(v2, v3); const s0 = leg.lo.rotation; s0.set(lerpA(s0.x, v3.x, w), lerpA(s0.y, 0, w), lerpA(s0.z, v3.z, w)); q2.setFromEuler(s0);
    qT.multiply(q2);
    // foot: flat to the ground with the planner's yaw and pitch
    eu.set(f.pitch||0, f.yaw||0, 0, 'YXZ'); const des = f.q ? qd.copy(f.q) : qd.setFromEuler(eu); eu.order = 'XYZ';
    const loc = q1.copy(qT).invert().multiply(des); eu.setFromQuaternion(loc, 'XYZ'); const e0 = leg.end.rotation; e0.set(lerpA(e0.x, eu.x, w), lerpA(e0.y, eu.y, w), lerpA(e0.z, eu.z, w));
    leg.up.updateMatrixWorld(true);
  }
}
const lerpA = (a, b, t) => a + wrap(b - a) * t;

/** Block-figure pelvis: set the body height so the hip joint sits at `hipY` (world). */
export function setBlockPelvis(ch, hipY) {
  const rs = ch.root.scale.x; ch.body.position.y = (hipY - ch.root.position.y) / rs + 0.01;
}
