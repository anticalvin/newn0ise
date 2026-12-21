// Procedural gait (Euphoria-style): nothing here is a looping walk clip. Every frame the planner decides, from the body's own velocity and balance, whether a foot should
// stay planted or swing, which foot goes next, and where it lands:
//   - a planted foot is LOCKED in the world (it cannot slide); the legs are solved by two-bone IK from the hip to that fixed point, so stand, walk and turn all keep contact
//   - a foot lifts when it is far enough behind the hips (travel), over-reaches the leg, drifts from its comfortable spot (standing), or the balance layer (motion.js) is losing the
//     capture point; only the foot with the highest urgency goes, and only while the other one carries the weight (running allows both in the air)
//   - the landing point is the hip's predicted position at touch-down plus half a stride, so the step length follows speed (Raibert-style), a catch step follows the capture offset
//   - the pelvis height is whatever the planted legs can reach, so the knees bend and the bob comes from geometry, not from a sine wave
//   - the swing foot follows a minimum-jerk path with a clearance arc, toe-up at heel strike, heel-off at push-off, and its height follows the ground under it (stairs, slopes)
// The planner works in world metres. A rig supplies its leg geometry ({L1, L2, ankle, hipX, hipY} in root units; the block figure and every imported model have their own) and takes
// back ankle targets, foot yaw/pitch and a pelvis height. The block figure is solved here (solveBlock); an imported skeleton is solved in rigimport.js with the same targets.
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
const mkFoot = () => ({ p: new V(), p0: new V(), p1: new V(), mode: 0, t: 0, T: 0.4, planted: 9, yaw: 0, pitch: 0, ank: new V(), gy: 0, id: 0, urg: 0 });

export class Gait {
  constructor() { this.f = [mkFoot(), mkFoot()]; this.init = false; this.live = false; this.w = 0; this.hipY = 0; this.hipV = 0; this.dropW = 0; this.sn = 0; this.steps = 0; this.last = null; this.onStep = null; this.cool = 0; this.tmp = [new V(), new V(), new V()]; this.stepsMade = 0; }
  // world position of the foot of side i (0 right, 1 left) when the body is at hip centre `hc`: its comfortable spot
  home(i, hc, yaw, G, stance, out) {
    const sg = i === 0 ? -1 : 1, w = G.hipX + 0.015 + 0.05 * stance, fw = stance * (i === 1 ? 0.2 : -0.1), c = Math.cos(yaw), s = Math.sin(yaw);
    return out.set(hc.x + c * sg * w + s * fw, 0, hc.z - s * sg * w + c * fw);
  }
  reset() { this.init = false; this.armDrive = this.sn = 0; }
  /** Advance the plan. ch: Character, G: geometry in world metres {L1, L2, ankle, hipX, hipY}, s: update state, ground: (x,z)->y. Returns false when the planner is idle (feet follow the pose). */
  update(ch, dt, s, G, ground, restHip, extraDrop = 0) {
    const n = Math.min(8, Math.max(1, Math.ceil(dt / 0.017))), h = dt / n; for (let i = 0; i < n; i++) this.step(ch, h, s, G, ground, restHip, extraDrop); this.live = true; return true;
  }
  step(ch, dt, s, G, ground, restHip, extraDrop) {
    const root = ch.root, yaw = root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
    const hc = this.tmp[0].set(root.position.x, 0, root.position.z); { const hp = ch.hips.getWorldPosition(this.tmp[1]); hc.x = hp.x; hc.z = hp.z; }
    const gy0 = ground(hc.x, hc.z), vx = fx * s.vf + lx * s.vs, vz = fz * s.vf + lz * s.vs, sp = Math.hypot(vx, vz), moving = sp > 0.25;
    const dx = moving ? vx / sp : fx, dz = moving ? vz / sp : fz, run = sp > 2.8;
    const stance = ch.stW || 0, bal = ch.motion ? ch.motion.bal : 0, mo = ch.motion;
    const cad = clamp(1.45 + 0.42 * sp, 1.6, 3.8), ts = 1 / cad, sl = sp * ts, rr = 0.44 - 0.14 * sstep((sp - 1.2) / 3);   // cadence (steps/s), step length, and how far ahead of the hip the foot lands (fraction of a step)   // seconds per step (either foot) and step length
    const Lc = (G.L1 + G.L2) * 0.985;
    if (!this.init) {
      for (let i = 0; i < 2; i++) { const f = this.f[i]; this.home(i, hc, yaw, G, stance, f.p); f.p.y = ground(f.p.x, f.p.z); f.mode = 0; f.planted = 1; f.yaw = yaw; f.pitch = 0; f.t = 0; }
      this.hipY = gy0 + G.ankle + Lc; this.hipV = 0; this.init = true;
    }
    this.cool = Math.max(0, this.cool - dt);
    const A = this.f[0], B = this.f[1];
    // ---- decide: which foot goes next ----
    let best = -1, bu = 1;
    for (let i = 0; i < 2; i++) {
      const f = this.f[i]; if (f.mode === 1) continue; f.planted += dt;
      const hx = hc.x + lx * (i === 0 ? -1 : 1) * G.hipX, hz = hc.z + lz * (i === 0 ? -1 : 1) * G.hipX, rx = f.p.x - hx, rz = f.p.z - hz, along = rx * dx + rz * dz, reach = Math.hypot(rx, rz);
      const hm = this.home(i, hc, yaw, G, stance, this.tmp[2]), err = Math.hypot(f.p.x - hm.x, f.p.z - hm.z), yawErr = Math.abs(wrap(yaw - f.yaw));
      let u = Math.max(reach / (Lc * 0.9), moving ? -along / Math.max(0.1, rr * sl) : err / 0.2, yawErr / 0.75, bal > 0.6 ? (bal - 0.2) * 1.4 : 0);
      if (!moving && err < 0.05 && yawErr < 0.1) u = Math.min(u, 0.5);
      f.urg = u; if (f.planted < (run ? 0.03 : 0.1)) continue; if (u > bu) { bu = u; best = i; }
    }
    const other = best >= 0 ? this.f[1 - best] : null;
    // At walking pace preserve a support foot even during a sharp turn.
    const support = !s.streetWalk || run || (other && other.mode === 0);
    if (best >= 0 && support && (run || bu > 1.12 || other.mode === 0 && other.planted > 0.12 * (moving ? 1 : 2.5)) && (this.cool <= 0 || bu > 1.12)) {
      const f = this.f[best]; f.mode = 1; f.t = 0; f.p0.copy(f.p); f.gy = f.p.y;
      const Tsw = moving ? clamp(ts * (0.86 - 0.12 * Math.min(1, sp / 4)), 0.16, 0.6) : 0.34 + 0.12 * Math.min(1, Math.hypot(f.p.x - hc.x, f.p.z - hc.z));
      f.T = Tsw;
      const hl = this.tmp[1].set(hc.x + vx * Tsw, 0, hc.z + vz * Tsw), hm = this.home(best, hl, yaw, G, stance, this.tmp[2]), wm = sstep(sp / 0.9);
      f.p1.set(hm.x + (dx * rr * sl) * wm, 0, hm.z + (dz * rr * sl) * wm);
      if (mo && bal > 0.25) { const k = 0.45 * Math.min(1.4, bal); const c = Math.cos(yaw), si = Math.sin(yaw); f.p1.x += (si * mo.cz + c * mo.cx) * k * 1.2; f.p1.z += (c * mo.cz - si * mo.cx) * k * 1.2; }   // catch step toward the capture point
      f.p1.y = ground(f.p1.x, f.p1.z); f.yaw1 = wrap(yaw + (i2s(best)) * 0.08); f.clr = 0.045 + 0.05 * Math.min(1, sp / 2.5) + Math.max(0, f.p1.y - f.gy) * 0.7;
      this.cool = 0.04;
    }
    // ---- move the swing foot / hold the planted one ----
    for (let i = 0; i < 2; i++) {
      const f = this.f[i];
      if (f.mode === 1) {
        f.t += dt; const u = clamp(f.t / f.T, 0, 1), k = minjerk(u), gy = f.gy + (f.p1.y - f.gy) * sstep(u * 1.25);
        f.p.x = f.p0.x + (f.p1.x - f.p0.x) * k; f.p.z = f.p0.z + (f.p1.z - f.p0.z) * k; f.p.y = gy + f.clr * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 1.15);
        f.yaw += wrap(f.yaw1 - f.yaw) * Math.min(1, dt * 12);
        // toe-down while pushing off, level in mid swing, toe-up for heel strike
        f.pitch = 0.5 * (1 - sstep(u / 0.28)) * Math.min(1, 0.4 + sp * 0.3) - 0.22 * sstep((u - 0.55) / 0.4);
        if (u >= 1) { f.mode = 0; f.planted = 0; f.p.copy(f.p1); f.pitch = -0.12; this.stepsMade++; if (this.onStep) this.onStep(i === 0 ? 1 : -1, sp); }
      } else {
        f.pitch += (-clamp((s.slopeF || 0) * 0.9, -0.5, 0.5) - f.pitch) * Math.min(1, dt * 14);
        // heel comes off as the hip passes over and beyond the foot (push-off)
        if (moving) { const hx = hc.x + lx * (i === 0 ? -1 : 1) * G.hipX, hz = hc.z + lz * (i === 0 ? -1 : 1) * G.hipX, along = (f.p.x - hx) * dx + (f.p.z - hz) * dz; f.pitch = Math.max(f.pitch, 0.55 * sstep((-along - 0.2 * sl) / Math.max(0.1, 0.4 * sl))); }
      }
    }
    // ---- pelvis: as high as the planted legs allow, then a little lower (soft knees); bob falls out of the geometry ----
    let reachY = gy0 + G.ankle + Lc, n = 0;
    for (let i = 0; i < 2; i++) {
      const f = this.f[i], sg = i === 0 ? -1 : 1, hx = hc.x + lx * sg * G.hipX, hz = hc.z + lz * sg * G.hipX, dh = Math.min(Lc * 0.9, Math.hypot(f.p.x - hx, f.p.z - hz)), land = f.mode === 1 ? sstep((f.t / f.T - 0.75) / 0.25) : 1;
      if (land < 0.01) continue; const ay = f.p.y + ankleLift(f.pitch, G.ankle), y = ay + Math.sqrt(Math.max(0.01, Lc * Lc - dh * dh));
      reachY = Math.min(reachY, y + (1 - land) * 0.3); n++;
    }
    // vertical drop the pose asked for on top (crouch, landing squash): absolute, in metres
    const floor = s.streetWalk && moving ? gy0 + G.ankle + Lc - (run ? .115 : .065) - extraDrop : -Infinity;
    const want = Math.max(floor, gy0 + G.ankle + Lc * 0.55, reachY - extraDrop), k = s.streetWalk ? .09 : .05, om = 2 / k, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch0 = this.hipY - want, tp = (this.hipV + om * ch0) * dt;
    this.hipV = (this.hipV - om * tp) * ex; this.hipY = want + (ch0 + tp) * ex; if (!Number.isFinite(this.hipY)) { this.hipY = want; this.hipV = 0; }
    this.dropW = this.hipY - restHip;
    // arm / torso swing signal from where the feet really are: + when the left foot is ahead of the right
    const za = (this.f[1].p.x - this.f[0].p.x) * fx + (this.f[1].p.z - this.f[0].p.z) * fz, sg = clamp(za / Math.max(0.3, sl * 1.3 + 0.12), -1, 1);
    // Lead the shoulder slightly to compensate for elbow and pose damping.
    const lag = sg - this.sn;
    this.sn += lag * (1 - Math.exp(-18 * dt));
    this.armDrive = clamp(this.sn + lag * .85, -1, 1);
    // which side carries the weight (for the lateral shift): -1 right, +1 left
    this.shift = (A.mode === 1 ? 1 : 0) - (B.mode === 1 ? 1 : 0);
    this.live = true;
  }
}
const i2s = i => (i === 0 ? -1 : 1);

// ---------- block figure: pose the legs from the planner ----------
const qP = new Q(), q1 = new Q(), q2 = new Q(), qd = new Q(), qS = new Q(), v1 = new V(), v2 = new V(), v3 = new V(), eu = new E(0, 0, 0, 'XYZ'), pole = new V(), hip = new V(), knee = new V(), ank = new V(), tg = new V();
const limbAngles = (dir, out) => { out.x = Math.atan2(-dir.z, -dir.y); out.z = Math.asin(clamp(dir.x, -1, 1)); return out; };
export function solveBlock(ch, gait, G, w) {
  const rs = ch.root.scale.x; ch.root.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) {
    const leg = i === 0 ? ch.legR : ch.legL, f = gait.f[i], sg = i === 0 ? -1 : 1, L1 = BLOCK_LEG.L1 * rs, L2 = BLOCK_LEG.L2 * rs;
    leg.up.parent.getWorldQuaternion(qP); leg.up.getWorldPosition(hip);
    // the block's ankle sits at the same sole point as the target: shift by the difference in ankle height (the pelvis is already at the right height)
    tg.copy(f.p); tg.y += ankleLift(f.pitch, BLOCK_LEG.ankle * rs);
    pole.set(Math.sin(ch.root.rotation.y) + Math.cos(ch.root.rotation.y) * sg * 0.12, 0, Math.cos(ch.root.rotation.y) - Math.sin(ch.root.rotation.y) * sg * 0.12);
    twoBone(hip, tg, L1, L2, pole, knee, ank);
    // thigh
    v1.copy(knee).sub(hip).normalize().applyQuaternion(qd.copy(qP).invert()); limbAngles(v1, v3); eu.set(v3.x, 0, v3.z); q1.setFromEuler(eu);
    const t0 = leg.up.rotation; t0.set(lerpA(t0.x, v3.x, w), lerpA(t0.y, 0, w), lerpA(t0.z, v3.z, w)); q1.setFromEuler(t0);
    const qT = qS.copy(qP).multiply(q1);
    // shin, relative to the thigh
    v2.copy(ank).sub(knee).normalize().applyQuaternion(qd.copy(qT).invert()); limbAngles(v2, v3); const s0 = leg.lo.rotation; s0.set(lerpA(s0.x, v3.x, w), lerpA(s0.y, 0, w), lerpA(s0.z, v3.z, w)); q2.setFromEuler(s0);
    qT.multiply(q2);
    // foot: flat to the ground with the planner's yaw and pitch
    eu.set(f.pitch, f.yaw, 0, 'YXZ'); const des = qd.setFromEuler(eu); eu.order = 'XYZ';
    const loc = q1.copy(qT).invert().multiply(des); eu.setFromQuaternion(loc, 'XYZ'); const e0 = leg.end.rotation; e0.set(lerpA(e0.x, eu.x, w), lerpA(e0.y, eu.y, w), lerpA(e0.z, eu.z, w));
    leg.up.updateMatrixWorld(true);
  }
}
const lerpA = (a, b, t) => a + wrap(b - a) * t;

/** Block-figure pelvis: set the body height so the hip joint sits at `hipY` (world). */
export function setBlockPelvis(ch, hipY) {
  const rs = ch.root.scale.x; ch.body.position.y = (hipY - ch.root.position.y) / rs + 0.01;
}
