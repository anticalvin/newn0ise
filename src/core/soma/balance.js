// SOMA balance: intention (stand here, facing there) -> perception (centre of mass, velocity, capture point, foot contact) -> motion plan (ankle strategy, then a recovery step) -> motor control
// (joint targets for rig.drive, plus a clamped ankle torque). Linear inverted pendulum for the plan: capture point xi = com + v * sqrt(h / g); a step is taken when xi leaves the support.
import * as THREE from 'three';

const SGN = -1;   // torque on the shin; the foot takes the reverse
const toLocalV = (v, inv) => new THREE.Vector3(v.x, 0, v.z).applyQuaternion(inv);
const UP = new THREE.Vector3(0, 1, 0), G = 9.81;
const yawQ = y => new THREE.Quaternion().setFromAxisAngle(UP, y);
const arc = (a, b) => new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());

export class Balance {
  constructor(rig, opt = {}) {
    this.rig = rig; this.on = true; this.heading = rig.yaw; this.cfg = { ankleGain: 1.0, assist: 0, stepMargin: 0.03, stepTime: 0.2, reach: 0.65, ...opt };
    this.swing = null;   // {n:'L'|'R', t, from, to}
    this.stats = { steps: 0, ankleSat: 0, fell: false, strategy: 'stand' };
    this.home = { L: null, R: null };
  }
  /* support rectangle in world xz: both feet footprints joined (axis aligned to the heading) */
  support() {
    const r = this.rig, f = r.def.foot, q = yawQ(this.heading), inv = q.clone().invert(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const n of ['L', 'R']) { if (this.swing && this.swing.n === n) continue; const c = r.p('foot' + n), fq = r.q('foot' + n);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = new THREE.Vector3(sx * f.hx, 0, sz * f.hz).applyQuaternion(fq).add(c).applyQuaternion(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } }
    return { x0, x1, z0, z1, inv, q };
  }
  step(dt) {
    const r = this.rig, c = r.com(), h = Math.max(.3, c.p.y), xi = c.p.clone().addScaledVector(new THREE.Vector3(c.v.x, 0, c.v.z), Math.sqrt(h / G));
    const hq = yawQ(this.heading), S = this.support(), loc = xi.clone().applyQuaternion(S.inv);
    // distance of the capture point outside the support rectangle (heading frame; 0 inside)
    const ox = Math.max(S.x0 - loc.x, 0, loc.x - S.x1), oz = Math.max(S.z0 - loc.z, 0, loc.z - S.z1), out = Math.hypot(ox, oz);
    this.last = { out, xi: xi.toArray().map(v => +v.toFixed(3)), loc: [+loc.x.toFixed(3), +loc.z.toFixed(3)], sup: [S.x0, S.x1, S.z0, S.z1].map(v => +v.toFixed(3)), swing: this.swing && this.swing.n };
    // ---- default targets: upright, legs straight, feet flat, head up ----
    const T = r.target, fl = hq, bend = 0.0;
    T.thighL = hq.clone(); T.thighR = hq.clone(); T.shinL = hq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), bend)); T.shinR = T.shinL.clone();
    T.footL = fl.clone(); T.footR = fl.clone(); T.torso = hq.clone(); T.head = hq.clone();
    if (!this.on) return;
    // ---- start a recovery step when the capture point is beyond the support ----
    if (!this.swing && out > this.cfg.stepMargin) {
      const rel = new THREE.Vector3(xi.x, 0, xi.z).sub(new THREE.Vector3(c.p.x, 0, c.p.z));
      const lc = r.p('footL').applyQuaternion(S.inv), rc = r.p('footR').applyQuaternion(S.inv), pick = (loc.x - (lc.x + rc.x) / 2) > 0 ? 'L' : 'R';
      // swing the foot on the side the capture point is leaning toward (lateral), else the one that is already further along
      const toward = loc.x > (lc.x + rc.x) / 2 ? 'L' : 'R', n = Math.abs(loc.x - (lc.x + rc.x) / 2) > Math.abs(loc.z - (lc.z + rc.z) / 2) ? toward : (lc.z > rc.z ? 'R' : 'L'); void pick; void rel;
      const stance = n === 'L' ? 'R' : 'L', from = r.anklePos(n), hip = r.hipWorld(n === 'L' ? 1 : -1);
      let to = xi.clone(); to.y = r.geo.ankleY; const d = to.clone().sub(hip).setY(0); if (d.length() > this.cfg.reach) to = hip.clone().addScaledVector(d.normalize(), this.cfg.reach).setY(r.geo.ankleY);
      // never plant the swing foot across the stance foot
      const sp = r.anklePos(stance); if (to.distanceTo(sp.setY(to.y)) < r.def.foot.hx * 2.4) to.addScaledVector(to.clone().sub(sp).setY(0).normalize(), r.def.foot.hx * 2.4);
      this.swing = { n, t: 0, from, to }; this.stats.steps++; this.stats.strategy = 'step';
    }
    if (this.swing) {
      const s = this.swing, n = s.n; s.t += dt; const u = Math.min(1, s.t / this.cfg.stepTime), e = u * u * (3 - 2 * u);
      const tgt = s.from.clone().lerp(s.to, e); tgt.y = r.geo.ankleY + Math.sin(Math.PI * u) * 0.09 * r.def.height / 1.75;
      const hip = r.hipWorld(n === 'L' ? 1 : -1), a = r.def.thighL, b = r.def.shinL, dv = tgt.clone().sub(hip), L = Math.min(dv.length(), a + b - 1e-3), uh = dv.clone().normalize();
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(hq), w = fwd.clone().addScaledVector(uh, -fwd.dot(uh)); if (w.lengthSq() < 1e-6) w.set(0, 0, 1).applyQuaternion(hq); w.normalize();
      const al = Math.acos(Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L)))), dT = uh.clone().multiplyScalar(Math.cos(al)).addScaledVector(w, Math.sin(al)).normalize();
      const interior = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - L * L) / (2 * a * b)))), theta = Math.max(0, Math.min(2.3, Math.PI - interior));
      const yL = dT.clone().negate(), zL = w.clone().addScaledVector(dT, -w.dot(dT)).normalize(), xL = new THREE.Vector3().crossVectors(yL, zL).normalize();
      const m = new THREE.Matrix4().makeBasis(xL, yL, zL), qT = new THREE.Quaternion().setFromRotationMatrix(m);
      T['thigh' + n] = qT; T['shin' + n] = qT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), theta));
      this.last.tgt = tgt.toArray().map(v => +v.toFixed(2)); this.last.act = r.anklePos(n).toArray().map(v => +v.toFixed(2)); this.last.hipy = +hip.y.toFixed(2);
      if (u >= 1) { this.swing = null; this.stats.strategy = 'stand'; }
    }
    // ---- optional bounded assist (NOT physical muscle: an outside horizontal force on the pelvis and torso, like the virtual-force helpers in game ragdolls). Off by default. It pulls the capture point
    // back toward the middle of the support, capped at cfg.assist * body weight. Reported separately in the tests so it never passes for the unassisted result. ----
    if (this.cfg.assist > 0) {
      const mx = (S.x0 + S.x1) / 2, mz = (S.z0 + S.z1) / 2, e = new THREE.Vector3(loc.x - mx, 0, loc.z - mz), cv = toLocalV(c.v, S.inv);
      const f = new THREE.Vector3(-(e.x * 9 + cv.x * 1.5), 0, -(e.z * 9 + cv.z * 1.5)).multiplyScalar(c.mass); const cap = this.cfg.assist * c.mass * G; if (f.length() > cap) f.setLength(cap);
      const w = f.applyQuaternion(S.q); r.parts.torso.applyImpulse({ x: w.x * dt * .6, y: 0, z: w.z * dt * .6 }, true); r.parts.pelvis.applyImpulse({ x: w.x * dt * .4, y: 0, z: w.z * dt * .4 }, true);
    }
    // ---- ankle strategy: each stance foot places its centre of pressure (CoP) inside its own sole. Desired total CoP P = ankle midpoint + k1 (com - mid) + velocity term (LIPM with k1 > 1 pushes the
    // CoP past the com so the com is brought back). The load splits between the feet by where P lies between them; each foot's CoP is clamped to its sole; the torque is load * M g * (CoP offset),
    // applied to the shin and reversed on the foot (a muscle torque, nothing external). Clamping is the real limit of an ankle strategy: past it the plan steps instead.
    const feet = ['L', 'R'].filter(n => !(this.swing && this.swing.n === n)); if (!feet.length) return;
    const hinv = yawQ(-this.heading), toH = v => v.clone().applyQuaternion(hinv), fromH = v => v.clone().applyQuaternion(yawQ(this.heading));
    const A = {}; for (const n of feet) A[n] = toH(r.anklePos(n)); const mid = new THREE.Vector3(); feet.forEach(n => mid.add(A[n])); mid.divideScalar(feet.length);
    const cH = toH(c.p), vH = toH(new THREE.Vector3(c.v.x, 0, c.v.z)), k1 = 3, kv = Math.sqrt(h / G) * 3.5;
    const P = new THREE.Vector3(mid.x + k1 * (cH.x - mid.x) + kv * vH.x, 0, mid.z + k1 * (cH.z - mid.z) + kv * vH.z), f = r.def.foot, mg = c.mass * G * this.cfg.ankleGain;
    let load = { L: 1, R: 1 }; if (feet.length > 1) { const t = Math.max(0, Math.min(1, (P.x - A.R.x) / (A.L.x - A.R.x || 1))); load = { L: t, R: 1 - t }; }
    let sat = false;
    for (const n of feet) {
      const sx = Math.max(-f.hx * .6, Math.min(f.hx * .6, P.x - A[n].x)), sz = Math.max(-f.hz * .6 * .6, Math.min(f.hz * 1.4 * .6, P.z - A[n].z)); if (sx !== P.x - A[n].x || sz !== P.z - A[n].z) sat = true;
      const sw = fromH(new THREE.Vector3(sx, 0, sz)), tau = new THREE.Vector3().crossVectors(UP, sw).multiplyScalar(SGN * mg * load[n]);
      r.torque('shin' + n, tau, 'foot' + n, dt);
    }
    if (sat) this.stats.ankleSat++;
  }
}
