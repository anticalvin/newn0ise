// SOMA rig: a simplified physical skeleton (pelvis, torso, head, thighs, shins, feet) built from a body definition, joined with Rapier impulse joints and driven by torque PD.
// Rapier 0.14 has no spherical-joint motors in JS, so joint control is ours: for each joint, a PD torque toward a WORLD-space target orientation of the child, using the proper
// quaternion error (shortest axis-angle), applied to the child and reversed on the parent (an internal muscle torque, clamped to a per-joint maximum). No outside force holds the body up.
// RAPIER is injected so this runs in node (tests) and in the page. Frame: y up, the body faces +z, x is the body's left.
import * as THREE from 'three';

/* Body definition: height (m) and mass (kg) in, segment sizes and masses out (anthropometric fractions, approximate). Feeds the controller and the rig. */
export function bodyDef({ height = 1.75, mass = 70, arms = false } = {}) {
  const H = height, f = { pelvis: .14, torso: .47, head: .07, thigh: .10, shin: .047, foot: .014, upperArm: .027, forearm: .022 }, tot = f.pelvis + f.torso + f.head + 2 * (f.thigh + f.shin + f.foot + (arms ? f.upperArm + f.forearm : 0)), m = k => mass * f[k] / tot;
  const foot = { hx: .05 * H / 1.75, hy: .035 * H / 1.75, hz: .13 * H / 1.75 }, shin = .246 * H, thigh = .246 * H;
  return { height: H, mass, arms, upperArmL: .18 * H, forearmL: .19 * H, shoulder: .135 * H, foot, shinL: shin, thighL: thigh, thighR: .075 * H / 1.75, shinR: .06 * H / 1.75, hipHalf: .09 * H / 1.75, pelvis: { hx: .16 * H / 1.75, hy: .09 * H / 1.75, hz: .10 * H / 1.75 }, torso: { hx: .17 * H / 1.75, hy: .24 * H / 1.75, hz: .10 * H / 1.75 }, headR: .11 * H / 1.75, m: { pelvis: m('pelvis'), torso: m('torso'), head: m('head'), thigh: m('thigh'), shin: m('shin'), foot: m('foot'), upperArm: m('upperArm'), forearm: m('forearm') } };
}

const V = (x, y, z) => ({ x, y, z });
const GROUND = 1, PART = 2, groups = (PART << 16) | GROUND;   // parts collide with the ground only, never with each other (no leg self-collision while stepping)
export const GAINS = { hip: [1100, 70, 320], knee: [800, 50, 260], ankle: [420, 34, 120], spine: [1000, 60, 260], neck: [60, 6, 40], shoulder: [120, 12, 48], elbow: [90, 8, 27] };   // kp (Nm/rad), kd (Nm s/rad), max torque (Nm)

export class SomaRig {
  constructor(R, world, def = bodyDef(), at = [0, 0, 0], yaw = 0, opts = {}) {
    this.R = R; this.w = world; this.def = def; this.parts = {}; this.joints = []; this.yaw = yaw;
    const d = def, collision = opts.collisionGroups ?? groups, fy = d.foot.hy * 2, ankleY = fy, kneeY = ankleY + d.shinL, hipY = kneeY + d.thighL;
    const pelvisY = hipY + d.pelvis.hy * .35, torsoY = pelvisY + d.pelvis.hy + d.torso.hy, neckY = torsoY + d.torso.hy, headY = neckY + d.headR * .9;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), place = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return V(at[0] + v.x, at[1] + v.y, at[2] + v.z); };
    const add = (name, c, desc, mass) => {
      const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setLinearDamping(.05).setAngularDamping(opts.damping ?? 4).setCanSleep(!!opts.sleep));
      world.createCollider(desc.setMass(mass).setFriction(1.1).setRestitution(0).setCollisionGroups(collision), b); this.parts[name] = b; return b;
    };
    for (const s of [-1, 1]) {
      const n = s < 0 ? 'R' : 'L', hx = s * d.hipHalf;
      add('thigh' + n, place(hx, hipY - d.thighL / 2, 0), R.ColliderDesc.capsule(d.thighL / 2 - d.thighR, d.thighR), d.m.thigh);
      add('shin' + n, place(hx, kneeY - d.shinL / 2, 0), R.ColliderDesc.capsule(d.shinL / 2 - d.shinR, d.shinR), d.m.shin);
      add('foot' + n, place(hx, fy / 2, d.foot.hz * .4), R.ColliderDesc.cuboid(d.foot.hx, d.foot.hy, d.foot.hz), d.m.foot);
    }
    add('pelvis', place(0, pelvisY, 0), R.ColliderDesc.cuboid(d.pelvis.hx, d.pelvis.hy, d.pelvis.hz), d.m.pelvis);
    add('torso', place(0, torsoY, 0), R.ColliderDesc.cuboid(d.torso.hx, d.torso.hy, d.torso.hz), d.m.torso);
    add('head', place(0, headY, 0), R.ColliderDesc.ball(d.headR), d.m.head);
    const shoulderY = torsoY + d.torso.hy * .72;
    if (d.arms) for (const side of [-1, 1]) {
      const n = side < 0 ? 'R' : 'L', x = side * d.shoulder;
      const u = d.upperArmL, f = d.forearmL, r = .028 * d.height;
      add('upperArm' + n, place(x, shoulderY - u / 2, 0), R.ColliderDesc.capsule(u / 2 - r, r), d.m.upperArm);
      add('forearm' + n, place(x, shoulderY - u - f / 2, 0), R.ColliderDesc.capsule(f / 2 - r, r), d.m.forearm);
    }
    this.geo = { hipY, kneeY, ankleY, pelvisY, torsoY, neckY, headY };
    const local = (name, p) => { const b = this.parts[name], t = b.translation(), r = b.rotation(), inv = new THREE.Quaternion(r.x, r.y, r.z, r.w).invert(), v = new THREE.Vector3(p.x - t.x, p.y - t.y, p.z - t.z).applyQuaternion(inv); return V(v.x, v.y, v.z); };
    const link = (a, b, p, kind, key) => {
      const jd = kind === 'hinge' ? R.JointData.revolute(local(a, p), local(b, p), V(1, 0, 0)) : R.JointData.spherical(local(a, p), local(b, p));
      const j = world.createImpulseJoint(jd, this.parts[a], this.parts[b], true); if (opts.solid) j.setContactsEnabled?.(false); if (kind === 'hinge') j.setLimits(key === 'elbow' ? -2.45 : 0, key === 'elbow' ? .12 : 2.4);
      /* a ball joint only turns as far as a real one (limp.js): the three angular axes are 3, 4 and 5 in Rapier's own joint */
      const reach = opts.reach?.[b]; if (reach && kind === 'ball') reach.forEach(([lo, hi], i) => j.rawSet.jointSetLimits(j.handle, 3 + i, lo, hi));
      this.joints.push({ a, b, key, kind, j, la: local(a, p), lb: local(b, p) });
    };
    for (const s of [-1, 1]) {
      const n = s < 0 ? 'R' : 'L', hx = s * d.hipHalf;
      link('pelvis', 'thigh' + n, place(hx, hipY, 0), 'ball', 'hip'); link('thigh' + n, 'shin' + n, place(hx, kneeY, 0), 'hinge', 'knee'); link('shin' + n, 'foot' + n, place(hx, ankleY, 0), 'ball', 'ankle');
    }
    link('pelvis', 'torso', place(0, pelvisY + d.pelvis.hy, 0), 'ball', 'spine'); link('torso', 'head', place(0, neckY, 0), 'ball', 'neck');
    if (d.arms) for (const side of [-1, 1]) {
      const n = side < 0 ? 'R' : 'L', x = side * d.shoulder;
      link('torso', 'upperArm' + n, place(x, shoulderY, 0), 'ball', 'shoulder');
      link('upperArm' + n, 'forearm' + n, place(x, shoulderY - d.upperArmL, 0), 'hinge', 'elbow');
    }
    // Virtual inertia floor: real feet and shins have tiny rotational inertia, which makes torque control unstable at a usable stiffness. Every part gets at least `floor` kg m^2 per axis
    // (extra inertia only, no extra mass). A deliberate stabiliser, stated here and in docs; it makes distal limbs a little more sluggish than real ones.
    const floor = 0.25 * (d.mass / 70) * (d.height / 1.75) ** 2;
    for (const b of Object.values(this.parts)) { const pi = b.principalInertia(); b.setAdditionalMassProperties(0, V(0, 0, 0), V(Math.max(0, floor - pi.x), Math.max(0, floor - pi.y), Math.max(0, floor - pi.z)), { x: 0, y: 0, z: 0, w: 1 }, true); }
    this.target = {};   // joint child name -> THREE.Quaternion (world); filled each step by the controller
    this.mass = Object.values(this.parts).reduce((s, b) => s + b.mass(), 0);
  }
  /* Put the whole body in a pose at once: the pelvis where it is (p, q), and every part hung from its joint at the angle asked for (turns[child]: world quaternion), inside the reach of a real one.
     Without this a fall began with everybody snapping upright for a frame. */
  pose(p, q, turns, reach = {}) {
    const Q = new THREE.Quaternion(), rel = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), put = (b, v, r) => { b.setTranslation({ x: v.x, y: v.y, z: v.z }, true); b.setRotation({ x: r.x, y: r.y, z: r.z, w: r.w }, true); }; put(this.parts.pelvis, p, q);
    for (const { a, b, kind, la, lb } of this.joints) {
      const qa = this.q(a), R = reach[b]; rel.copy(qa).invert().multiply(turns[b] || this.q(b)); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
      if (kind === 'hinge') { const t = 2 * Math.atan2(rel.x, rel.w), [lo, hi] = R ? R[0] : [-2.4, 2.4]; rel.setFromAxisAngle(A.set(1, 0, 0), Math.max(lo, Math.min(hi, t))); }
      else if (R) { const v = [rel.x, rel.y, rel.z].map((n, i) => Math.sin(Math.max(R[i][0] + .02, Math.min(R[i][1] - .02, 2 * Math.asin(Math.max(-1, Math.min(1, n))))) / 2)), l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; if (l < 1) rel.set(v[0], v[1], v[2], Math.sqrt(1 - l)); }
      Q.copy(qa).multiply(rel).normalize(); A.set(la.x, la.y, la.z).applyQuaternion(qa).add(this.p(a)).sub(B.set(lb.x, lb.y, lb.z).applyQuaternion(Q)); put(this.parts[b], A, Q);
    }
  }
  q(name) { const r = this.parts[name].rotation(); return new THREE.Quaternion(r.x, r.y, r.z, r.w); }
  p(name) { const t = this.parts[name].translation(); return new THREE.Vector3(t.x, t.y, t.z); }
  w3(name) { const a = this.parts[name].angvel(); return new THREE.Vector3(a.x, a.y, a.z); }
  com() { const c = new THREE.Vector3(), v = new THREE.Vector3(); let M = 0; for (const b of Object.values(this.parts)) { const m = b.mass(), t = b.translation(), l = b.linvel(); c.x += t.x * m; c.y += t.y * m; c.z += t.z * m; v.x += l.x * m; v.y += l.y * m; v.z += l.z * m; M += m; } return { p: c.divideScalar(M), v: v.divideScalar(M), mass: M }; }
  hipWorld(side) { return this.p('pelvis').add(new THREE.Vector3(side * this.def.hipHalf, this.geo.hipY - this.geo.pelvisY, 0).applyQuaternion(this.q('pelvis'))); }
  anklePos(n) { return this.p('foot' + n).add(new THREE.Vector3(0, this.def.foot.hy, -this.def.foot.hz * .4).applyQuaternion(this.q('foot' + n))); }
  inertia(a, b) { const f = n => { if (!this._I) this._I = {}; if (!this._I[n]) { const i = this.parts[n].principalInertia(); this._I[n] = (i.x + i.y + i.z) / 3; } return this._I[n]; }; const ia = f(a), ib = f(b); return ia * ib / (ia + ib); }
  /* torque PD on every joint toward this.target[child]; torque = kp * rotationError - kd * (w_child - w_parent), clamped */
  drive(dt, part) {   // part(child) 0..1: how much of its strength each muscle has left
    for (const { a, b, key } of this.joints) {
      const tq = this.target[b], left = part ? part(b) : 1; if (!tq || left <= 0) continue; const g0 = GAINS[key], qc = this.q(b), I = this.inertia(a, b);
      // explicit torque control is only stable while kd*dt/I < ~1 and kp*dt^2/I < ~0.25, so gains are capped by the joint's effective inertia
      const g = [Math.min(g0[0], 0.2 * I / (dt * dt)), Math.min(g0[1], 0.6 * I / dt), g0[2]];
      const e = tq.clone().multiply(qc.clone().invert()); if (e.w < 0) { e.x = -e.x; e.y = -e.y; e.z = -e.z; e.w = -e.w; }
      const ang = 2 * Math.acos(Math.min(1, e.w)), s = Math.sqrt(Math.max(1e-12, 1 - e.w * e.w)), ax = new THREE.Vector3(e.x / s, e.y / s, e.z / s);
      const t = ax.multiplyScalar(g[0] * (ang > Math.PI ? ang - 2 * Math.PI : ang)).addScaledVector(this.w3(b).sub(this.w3(a)), -g[1]);
      if (t.length() > g[2]) t.setLength(g[2]); if (left < 1) t.multiplyScalar(left);
      this.parts[b].applyTorqueImpulse({ x: t.x * dt, y: t.y * dt, z: t.z * dt }, true); this.parts[a].applyTorqueImpulse({ x: -t.x * dt, y: -t.y * dt, z: -t.z * dt }, true);
    }
  }
  torque(name, t, reactOn, dt) { this.parts[name].applyTorqueImpulse({ x: t.x * dt, y: t.y * dt, z: t.z * dt }, true); if (reactOn) this.parts[reactOn].applyTorqueImpulse({ x: -t.x * dt, y: -t.y * dt, z: -t.z * dt }, true); }
  push(j) { this.parts.torso.applyImpulse({ x: j[0], y: j[1], z: j[2] }, true); }
  upright() { return new THREE.Vector3(0, 1, 0).applyQuaternion(this.q('torso')).y; }
  dispose() { for (const { j } of this.joints) this.w.removeImpulseJoint(j, true); for (const b of Object.values(this.parts)) this.w.removeRigidBody(b); }
}
