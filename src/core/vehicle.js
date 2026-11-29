// Drivable car on Rapier's ray-cast vehicle controller: dynamic chassis, four spring/damper wheels with friction, and a drivetrain model on top.
// Physical model (honest summary): torque curve over rpm, a six-speed automatic with shift cut, rear/front/all-wheel drive, speed-sensitive steering with rate limits,
// separate foot brake and handbrake (the handbrake locks the rear wheels AND lets the tail slide), wetness lowering grip, a small stability assist against spins,
// aerodynamic drag and downforce, and impact detection. It is still a ray-cast vehicle (no tyre slip curves, no differential model); see docs/AFTER_HOURS.md.
// The same `input {thr, str, brk, hb}` drives the player's car and every AI driver, so there is one vehicle path. Visuals read carmodel.js (named wheel/door/seat anchors).
import * as THREE from 'three';
import { clamp } from './util.js';
import { TUNE } from './tune.js';
import { buildCarModel, carMesh, VEHICLES, GROUND } from './carmodel.js';

export { carMesh, VEHICLES };
const GEARS = [4.1, 2.55, 1.82, 1.38, 1.08, 0.86], FINAL = 3.5, IDLE = 900, REDLINE = 7000, UP = 6000, DOWN = 2500,   // shift points: 1st ends near 45 km/h, 2nd near 70, 3rd near 100 (rev-matched, with a short shift cut)
   curve = x => clamp(0.52 + 1.7 * x - 1.55 * x * x, 0.35, 1.0);

export class Car {
  constructor(app, x, y, z, yaw, opts = {}) {
    if (typeof opts === 'string') opts = { color: opts };
    this.a = app; this.id = opts.id || null; this.profile = opts.profile && VEHICLES[opts.profile] ? opts.profile : 'coupe'; const p = this.p = VEHICLES[this.profile];
    const R = app.phys.R, w = app.phys.world; this.model = buildCarModel(this.profile, opts.color || p.color); this.mesh = this.model.root; this.mesh.userData.car = this; app.scene.add(this.mesh);
    this.body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + 1.0, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setCanSleep(false).setLinearDamping(0.04).setAngularDamping(1.4).setCcdEnabled(true));
    const cy = (p.belt + p.H) / 2 + GROUND, ch = (p.H - p.belt) / 2 + 0.05;
    this.cols = [w.createCollider(R.ColliderDesc.cuboid(p.W / 2 - 0.04, 0.3, p.L / 2 - 0.08).setTranslation(0, -0.3, 0).setMass(p.mass * 0.96).setFriction(0.3).setRestitution(0.05), this.body),
      w.createCollider(R.ColliderDesc.cuboid(p.W * 0.38, ch, (p.cabin[1] - p.cabin[0]) / 2 - 0.1).setTranslation(0, cy, (p.cabin[0] + p.cabin[1]) / 2).setMass(p.mass * 0.04).setFriction(0.3), this.body)];
    this.ctrl = w.createVehicleController(this.body);
    this.wheelDef = this.model.wheels.map(wh => ({ pos: wh.rest, front: wh.front, driven: p.drive === 'awd' || (p.drive === 'fwd' ? wh.front : !wh.front) }));
    this.wheelDef.forEach((d, i) => { this.ctrl.addWheel({ x: d.pos[0], y: d.pos[1], z: d.pos[2] }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, 0.5, p.wr); this.ctrl.setWheelMaxSuspensionTravel(i, 0.45); this.ctrl.setWheelMaxSuspensionForce(i, 60000 * p.mass / 1200); });
    this.tune(0, 0);
    this.steer = 0; this.speed = 0; this.fwd = 0; this.lat = 0; this.rpm = IDLE; this.gear = 1; this.shiftT = 0; this.slip = 0; this.driven = false; this.driver = null; this.fromEntity = null; this.odometer = 0; this.headOn = false; this.braking = false; this.reversing = false;
    this.pos = new THREE.Vector3(x, y + 1, z); this.vel = new THREE.Vector3(); this.pp = this.pos.clone(); this.pq = new THREE.Quaternion(); this.cq = new THREE.Quaternion(); this.cp = this.pos.clone();
    this.wp = this.wheelDef.map(() => ({ s: 0.3, r: 0, st: 0, c: false })); this.cd = new Map(); this.input = { thr: 0, str: 0, brk: 0, hb: 0 }; this.lastV = new THREE.Vector3(); this.ai = null; this.onGround = 4;
    this.hook = dt => this.pre(dt); this.hookP = dt => this.post(dt); app.phys.pre.push(this.hook); app.phys.post.push(this.hookP);
    if (app.lightpool) app.lightpool.addCar(this);
  }
  get brake() { return this.input.hb > 0; } set brake(v) { this.input.hb = v ? 1 : 0; }   // old name for the handbrake
  wet() { return this.a.weather ? this.a.weather.wet : 0; }
  // suspension and grip, re-applied each step so the Tune panel and the weather act on a live car
  tune(hb, wet) {
    const p = this.p, c = this.ctrl, k = 1 - 0.3 * wet, g = p.grip;
    this.wheelDef.forEach((d, i) => { c.setWheelSuspensionStiffness(i, TUNE.carStiff * p.stiff / 22); c.setWheelSuspensionCompression(i, TUNE.carDamp * p.damp / 1.8); c.setWheelSuspensionRelaxation(i, TUNE.carRelax * p.damp / 1.8);
      const rear = !d.front, slip = (rear ? TUNE.carSlipR : TUNE.carSlipF) * g * k * (rear ? 1 - 0.55 * hb : 1), side = TUNE.carSide * (rear ? 1 - 0.8 * hb : 1) * (0.7 + 0.3 * k); c.setWheelFrictionSlip(i, slip); c.setWheelSideFrictionStiffness(i, side); });
  }
  pre(dt) {
    const I = this.input, v = this.body.linvel(), q = this.body.rotation(), av = this.body.angvel(), p = this.p, fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y);
    this.fwd = v.x * fx + v.z * fz; this.lat = v.x * fz - v.z * fx; const sp = Math.abs(this.fwd), hb = clamp(I.hb, 0, 1), wet = this.wet(); this.tune(hb, wet);
    // steering: smaller at speed (so a flick at 150 does not spin the car), faster to centre than to turn in, and a gentle counter-steer when the tail steps out
    const maxSt = p.steer / (1 + Math.pow(sp / 15, 2) * 0.9), counter = clamp(-this.lat / Math.max(6, sp) * 0.9, -0.28, 0.28) * (sp > 5 ? 1 : 0) * (I.str === 0 ? 1 : 0.4), want = clamp(I.str * maxSt + counter, -p.steer, p.steer), rate = clamp(11 - sp * 0.16, 3.2, 11);
    this.steer += (want - this.steer) * Math.min(1, dt * rate * (Math.abs(want) < Math.abs(this.steer) ? 1.5 : 1));
    // drivetrain: wheel speed -> rpm -> torque curve -> force on the driven wheels (shift cut for 0.25 s on each change)
    const wr = p.wr, ratio = GEARS[this.gear - 1] * FINAL, wheelRpm = sp / (2 * Math.PI * wr) * 60; let rpm = Math.max(IDLE, wheelRpm * ratio); this.shiftT = Math.max(0, this.shiftT - dt);
    if (this.shiftT === 0 && I.thr >= 0) { if (rpm > (I.thr > 0.6 ? UP : UP - 900) && this.gear < GEARS.length) { this.gear++; this.shiftT = 0.18; } else if (rpm < DOWN && this.gear > 1) { this.gear--; this.shiftT = 0.12; } }
    const throttle = Math.abs(I.thr), reverse = I.thr < 0 && this.fwd < 0.8, brakingInput = I.thr * this.fwd < -1.0, drivenN = this.wheelDef.filter(d => d.driven).length;
    rpm = Math.min(rpm, REDLINE); this.rpm += (rpm - this.rpm) * Math.min(1, dt * 14);
    let eng = 0, brk = clamp(I.brk, 0, 1) * 1800;
    if (reverse) eng = -throttle * TUNE.carReverse * p.power * (4 / drivenN) * (1 - clamp(sp / 12, 0, 1));
    else if (throttle > 0 && !brakingInput && !this.shiftT) { const T = 250 * p.power * curve(this.rpm / REDLINE), cap = p.mass * 9.81 * 0.78 / drivenN; eng = Math.min(cap, I.thr * T * ratio * 0.88 / wr / drivenN) * (1 - Math.pow(clamp(sp / p.top, 0, 1), 4)) * (wheelSpeedSlipLimit(this.slip)); }
    else if (brakingInput) brk = Math.max(brk, TUNE.carBrake * 1.1 * throttle);
    if (throttle === 0 && !I.brk && !hb) brk = Math.max(brk, 50 + (sp > 1 ? 40 : 160));   // engine braking, and a firm hold when stopped so it does not creep on a slope
    this.braking = brk > 700 || hb > 0.3 && sp > 2; this.reversing = reverse && throttle > 0;
    this.wheelDef.forEach((d, i) => { this.ctrl.setWheelSteering(i, d.front ? this.steer : 0); this.ctrl.setWheelEngineForce(i, d.driven ? eng : 0); this.ctrl.setWheelBrake(i, d.front ? brk * 0.62 : (brk * 0.38 + hb * 2600)); });
    if (!this.driven && !this.ai) for (let i = 0; i < 4; i++) { this.ctrl.setWheelEngineForce(i, 0); this.ctrl.setWheelBrake(i, 60); }
    this.ctrl.updateVehicle(dt, this.a.phys.R.QueryFilterFlags.EXCLUDE_KINEMATIC);
    // aerodynamics, plus a small yaw-rate stabiliser that fades when the player is deliberately sliding (handbrake)
    const k = 0.5 * 0.9 * 0.32 * 1.2; /* forces persist across Rapier steps: clear last step's drag first, or it accumulates into a brake */ this.body.resetForces(true); this.body.addForce({ x: -v.x * sp * k * 0.6, y: -sp * sp * 0.22 * (p.mass / 1480), z: -v.z * sp * k * 0.6 }, true);
    const slipAng = sp > 4 ? Math.abs(Math.atan2(this.lat, sp)) : 0; this.slip += (slipAng - this.slip) * Math.min(1, dt * 8);
    if (sp > 9 && hb < 0.2) { const excess = Math.abs(av.y) - 1.6; if (excess > 0) this.body.applyTorqueImpulse({ x: 0, y: -Math.sign(av.y) * excess * p.mass * 1.6 * 2 * dt, z: 0 }, true); }
    // impact: a sudden loss of speed
    const dv = Math.hypot(v.x - this.lastV.x, v.z - this.lastV.z); if (dv > 6 && this.a.events) { this.a.events.emit('vehicle.impact', { car: this.id, strength: +dv.toFixed(1) }); if (this.a.fx) this.a.fx.play('heavy', clamp(dv / 14, 0.3, 1)); } this.lastV.set(v.x, v.y, v.z);
    this.odometer += sp * dt;
  }
  post() {
    const t = this.body.translation(), q = this.body.rotation(), v = this.body.linvel();
    this.pp.copy(this.cp); this.pq.copy(this.cq); this.cp.set(t.x, t.y, t.z); this.cq.set(q.x, q.y, q.z, q.w); this.vel.set(v.x, v.y, v.z); this.speed = Math.hypot(v.x, v.z);
    let touching = 0; this.wp.forEach((o, i) => { o.s = this.ctrl.wheelSuspensionLength(i) ?? 0.4; o.r = this.ctrl.wheelRotation(i) ?? 0; o.st = this.ctrl.wheelSteering(i) ?? 0; o.c = (this.ctrl.wheelIsInContact && this.ctrl.wheelIsInContact(i)) ?? o.s < 0.49; if (o.c) touching++; }); this.onGround = touching;
    this.a.combat && this.runOver(t, v);
  }
  runOver(t, v) {
    if (this.speed > 5.5) for (const t2 of this.a.combat.actors) { if (!t2.alive || t2.hidden || t2 === this.driver) continue; const dx = t2.pos.x - t.x, dz = t2.pos.z - t.z; if (Math.hypot(dx, dz) > 2.4 || t2.pos.y > t.y + 1.2 || t2.pos.y < t.y - 2) continue; const cd = this.cd.get(t2) || 0; if (this.a.combat.t < cd) continue; this.cd.set(t2, this.a.combat.t + 0.9);
      const d = Math.hypot(v.x, v.z) || 1; const res = t2.receiveHit(null, { dmg: clamp(this.speed * 2.4, 8, 60), kb: clamp(this.speed * 0.9, 3, 14), stun: 0.8, hs: 0.08, knock: true }, { x: v.x / d, z: v.z / d }, { unblockable: true }); if (res !== 'ignore') { this.a.fx.play('heavy', 1); this.a.fx.spark(t2.pos.x, t2.pos.y + 1, t2.pos.z, v.x / d, v.z / d, 18, [1, 0.6, 0.3], 8); this.a.rig.addTrauma(0.3); } }
  }
  render(alpha, dt = 1 / 60) {
    this.pos.lerpVectors(this.pp, this.cp, alpha); this.mesh.quaternion.slerpQuaternions(this.pq, this.cq, alpha); this.mesh.position.copy(this.pos);
    this.model.wheels.forEach((w, i) => { const o = this.wp[i], r = this.wheelDef[i].pos; w.pivot.position.set(r[0], r[1] - o.s, r[2]); w.pivot.rotation.set(0, o.st, 0); w.rim.rotation.x = w.tyre.rotation.x = -o.r; });
    this.model.setLamps(this.headOn, this.braking, this.reversing); this.model.update(dt);
  }
  // put the car back on its wheels at a position and heading (race reset, falling out of the world)
  reset(x, y, z, yaw) { const b = this.body; b.setTranslation({ x, y: y + 1, z }, true); b.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); this.steer = 0; this.gear = 1; this.pp.set(x, y + 1, z); this.cp.copy(this.pp); this.pq.copy(this.cq.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2))); this.cq.copy(this.pq); }
  // world pose of a named model anchor (seat, doors, exit points, lamps)
  anchor(name) { const a = this.model.anchors[name]; return new THREE.Vector3(...a).applyQuaternion(this.cq).add(this.cp); }
  yaw() { const q = this.cq; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z)); }
  dispose() { const p = this.a.phys; p.pre = p.pre.filter(f => f !== this.hook); p.post = p.post.filter(f => f !== this.hookP); p.world.removeRigidBody(this.body); if (this.a.lightpool) this.a.lightpool.removeCar(this); this.a.scene.remove(this.mesh); this.model.dispose(); }
}
// when the rear is already sliding, cut drive a little so it does not spin up further
const wheelSpeedSlipLimit = slip => 1 - clamp((slip - 0.35) * 1.4, 0, 0.5);
