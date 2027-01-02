import { distantCar } from './vehicle-detail.js';
import { skipSubtree } from './subtreeskip.js';
// Drivable car: a dynamic Rapier chassis with our own per-wheel model (ray-cast suspension, spinning wheels, a slip-based tyre force with a friction circle, load transfer,
// an engine torque curve with an automatic gearbox, ABS-limited brakes, a handbrake that locks the rear wheels, and speed-sensitive Ackermann steering).
// Why not Rapier's built-in vehicle controller: it has no wheel spin state and no slip curve, so it cannot understeer, oversteer, lock up or drift believably. Here every wheel
// finds the ground with a ray, pushes the chassis with a spring and damper along the contact normal, and turns its slip ratio and slip angle into a force that is capped by
// (grip x load). Cornering loads and weight transfer then fall out of the rigid-body simulation by themselves, and so do rolls after a hard hit.
// The same `input {thr, str, brk, hb}` drives the player's car and every AI driver, so there is one vehicle path. Visuals read carmodel.js (named wheel/door/seat anchors) or any
// model built by vrig.js (same shape). Damage (vdamage.js) acts through `wheelState[i]` (lost / flat / grip) and `steerBend`.
// Physics runs at two sub-steps per 60 Hz frame (phys.js) so the stiff parts (tyres, springs) stay stable. Honest limits: no gearbox clutch model, boxes for the chassis shape.
import * as THREE from 'three';
import { clamp } from './util.js';
import { TUNE } from './tune.js';
import { buildCarModel, carMesh, VEHICLES, GROUND } from './carmodel.js';
import { createCrash } from './vcrash.js';
import { stream } from './rng.js';
import { Fuel } from './economy.js';
import { HANDLING } from './handling.js';
const RND = stream('core/vehicle');

export { carMesh, VEHICLES };
const GEARS = [4.1, 2.55, 1.82, 1.38, 1.08, 0.86], FINAL = 3.5, IDLE = 900, REDLINE = 7000, UP = 6200, DOWN = 2400, G = 9.81,
  curve = x => clamp(0.52 + 1.7 * x - 1.55 * x * x, 0.35, 1.0), SREST = 0.34, SFREE = 0.46, SMAX = 0.5, SMIN = 0.04, KP = 0.13, IW = 1.4;
const Q = new THREE.Quaternion(), F = new THREE.Vector3(), L = new THREE.Vector3(), U = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), Vp = new THREE.Vector3(),
  N = new THREE.Vector3(), Fw = new THREE.Vector3(), Lw = new THREE.Vector3(), Fo = new THREE.Vector3(), R3 = new THREE.Vector3(), Tr = new THREE.Vector3(), Fv = new THREE.Vector3();
// query groups: wheel rays ignore debris (membership bit 2) so a flying panel never lifts a car
export const GRP_DEBRIS = 0x0002_0003, RAY_GROUPS = ((0xffff << 16) | 0xfffd) >>> 0;

export class Car {
  constructor(app, x, y, z, yaw, opts = {}) {
    if (typeof opts === 'string') opts = { color: opts };
    this.a = app; this.id = opts.id || null; this.profile = opts.profile && VEHICLES[opts.profile] ? opts.profile : (opts.def ? 'custom' : 'coupe'); const p = this.p = opts.def || VEHICLES[this.profile];
    if (!app.vcrash) createCrash(app);
    const R = app.phys.R, w = app.phys.world; this.model = opts.model || buildCarModel(this.profile, opts.color || p.color); this.mesh = this.model.root; this.mesh.userData.car = this; app.scene.add(this.mesh);
    this.detailDistance = opts.detailDistance;
    if (this.detailDistance && !opts.model) {
      this.distant = distantCar(p, opts.color);
      this.distant.object.visible = false;
      app.scene.add(this.distant.object);
    }
    const rotQ = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    this.body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + 1.0, z).setRotation(rotQ).setCanSleep(!!opts.canSleep).setLinearDamping(0).setAngularDamping(0.25).setCcdEnabled(true));
    const cy = (p.belt + p.H) / 2 + GROUND, ch = (p.H - p.belt) / 2 + 0.05, low = p.lowY ?? -0.33, cabM = p.cabinMass ?? 0.15;
    this.cols = [w.createCollider(R.ColliderDesc.cuboid(p.W / 2 - 0.04, 0.3, p.L / 2 - 0.08).setTranslation(0, low, 0).setMass(p.mass * (1 - cabM)).setFriction(0.35).setRestitution(0.2).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS | R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(25000), this.body),
      w.createCollider(R.ColliderDesc.cuboid(p.W * 0.38, ch, (p.cabin[1] - p.cabin[0]) / 2 - 0.1).setTranslation(0, cy, (p.cabin[0] + p.cabin[1]) / 2).setMass(p.mass * cabM).setFriction(0.3).setRestitution(0.12).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS | R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(25000), this.body)];
    this.cols.forEach(c => { c.userData = { car: this }; });
    this.wheelDef = this.model.wheels.map(wh => ({ pos: [wh.rest[0], GROUND + p.wr + SREST, wh.rest[2]], front: wh.front, driven: p.drive === 'awd' || (p.drive === 'fwd' ? wh.front : !wh.front) }));
    this.wheelState = this.wheelDef.map(() => ({ normal: new THREE.Vector3(), lost: false, flat: 0, grip: 1, omega: 0, comp: 0, s: SREST, sPrev: SREST, fz: 0, kappa: 0, alpha: 0, sliding: 0 }));
    this.steerBend = 0; this.trim = 1; this.engineHealth = 1;
    // fuel: capacity and efficiency follow the car's mass unless the profile says otherwise; a parked car starts part full, a saved one keeps its level (rec.state.fuel)
    { const cap = p.fuelCap ?? Math.round(30 + p.mass / 50), eco = app.economy; this.fuel = new Fuel({ type: p.fuelType || 'petrol', capacity: cap, l100: p.l100 ?? 5.6 + p.mass / 480, idle: 0.8 + p.mass / 3000, enabled: !eco || eco.cfg.fuel });
      this.fuel.level = opts.fuel != null ? Math.min(cap, Math.max(0, +opts.fuel)) : cap * (0.45 + 0.4 * RND()); this.fuelSave = 0; this.fuelWarn = 0; this.fuelPort = p.fuelPort ?? [-(p.W / 2 + 0.05), GROUND + 0.7, -p.L * 0.32]; }
    this.steer = 0; this.strIn = 0; this.speed = 0; this.fwd = 0; this.lat = 0; this.rpm = IDLE; this.gear = 1; this.shiftT = 0; this.slip = 0; this.driven = false; this.driver = null; this.fromEntity = null; this.odometer = 0; this.headOn = false; this.braking = false; this.reversing = false; this.abs = 0; this.skid = 0;
    this.pos = new THREE.Vector3(x, y + 1, z); this.vel = new THREE.Vector3(); this.pp = this.pos.clone(); this.pq = new THREE.Quaternion(); this.cq = new THREE.Quaternion(); this.cp = this.pos.clone();
    this.wp = this.wheelDef.map(() => ({ s: SREST, r: 0, st: 0, c: false })); this.input = { thr: 0, str: 0, brk: 0, hb: 0 }; this.lastV = new THREE.Vector3(); this.ai = null; this.onGround = 4; this.upDot = 1; this.dragK = 0; this.mass = p.mass;
    this.hook = dt => this.pre(dt); this.hookP = dt => this.post(dt); app.phys.pre.push(this.hook); app.phys.post.push(this.hookP);
    if (app.lightpool) app.lightpool.addCar(this);
    this.wheelBase = Math.abs(Math.max(...this.wheelDef.map(d => d.pos[2])) - Math.min(...this.wheelDef.map(d => d.pos[2]))) || p.wb || 2.6; this.trackW = Math.abs(Math.max(...this.wheelDef.map(d => d.pos[0])) - Math.min(...this.wheelDef.map(d => d.pos[0]))) || p.track || 1.5;
    // engine sized so the car reaches about its profile top speed: peak torque from power, aero drag from the power left at that speed
    this.peakT = 400 * p.power * Math.pow(p.mass / 1480, 0.8); const pmax = this.peakT * 4800 * 2 * Math.PI / 60 * 0.82; this.dragK = pmax * 0.9 / Math.pow(p.top, 3);
  }
  get brake() { return this.input.hb > 0; } set brake(v) { this.input.hb = v ? 1 : 0; }   // old name for the handbrake
  wet() { return this.a.weather ? this.a.weather.wet : 0; }
  // handling layers (engine / shared profile / project / object): re-resolved only when something changed (handling.js)
  handling() { if (this.hRev !== HANDLING.rev) { const r = HANDLING.forObject(this.p.handling || 'drive.default', this.id); this.hVals = r.values; this.hInfo = r; this.hRev = HANDLING.rev; } return this.hVals; }
  pre(dt) {
    const hv = this.handling();
    const A = this.a, W = A.phys, I = this.input, body = this.body, v = body.linvel(), q = body.rotation(), av = body.angvel(), com = body.worldCom(), p = this.p, ws = this.wheelState, wd = this.wheelDef, n = wd.length;
    // a parked car costs nothing: once nobody is driving it, no AI owns it and it has sat still for a second, it is put to sleep and this whole wheel model is skipped until something wakes it (a driver, a controller, or Rapier on contact)
    if (body.isSleeping()) { if (this.driven || this.ai || I.thr || I.str || I.brk || I.hb) { body.wakeUp(); this.idleT = 0; } else { this.speed = 0; return; } }
    Q.set(q.x, q.y, q.z, q.w); F.set(0, 0, 1).applyQuaternion(Q); L.set(1, 0, 0).applyQuaternion(Q); U.set(0, 1, 0).applyQuaternion(Q); this.upDot = U.y;
    this.fwd = v.x * F.x + v.y * F.y + v.z * F.z; this.lat = v.x * L.x + v.y * L.y + v.z * L.z; const sp = Math.hypot(v.x, v.z), spf = Math.abs(this.fwd), wet = this.wet(), hb = clamp(I.hb, 0, 1), m = this.mass, fz0 = m * G / n,
      grip = TUNE.carGrip * hv.grip * p.grip * (1 - 0.3 * wet), kS = (m * G / n / 0.12) * (p.stiff / 22) * TUNE.carStiff, cC = 2 * 0.42 * Math.sqrt(kS * m / n) * TUNE.carDamp, cR = 2 * 0.62 * Math.sqrt(kS * m / n) * TUNE.carDamp;
    body.resetForces(false); body.resetTorques(false); { const t0 = body.translation(); Tr.set(t0.x, t0.y, t0.z); }
    // ---- steering: smaller at speed, eases back to centre faster than it turns in, gentle counter-steer when the tail steps out, damage can bend it ----
    // Full lock is what the front tyres can use, not what the rack allows: the angle that asks for one tyre-limit of cornering (atan(wheelbase * a / v^2)) plus a little slip.
    // A person on keys is ramped (carTurnIn), so a tap is a lane change and a held key is a corner. AI drivers already send a proportional value.
    const cs = TUNE.carSteer * hv.steering, human = this.driven && !this.ai, str = clamp(I.str, -1, 1);
    if (human) { const back = str === 0 || str * this.strIn < 0, r = TUNE.carTurnIn * (back ? 2.4 : 1) / (1 + spf * 0.022); this.strIn += clamp(str - this.strIn, -r * dt, r * dt); } else this.strIn = str;
    // The front wheels help by turning toward where the car is actually going (+lat). This used to be -lat, which steered further INTO a slide: the car snapped round in fast corners.
    const catching = this.strIn * this.lat > 0 && Math.abs(this.lat) > 1.2, lock = p.steer * 0.88 * cs;
    const sGrip = (Math.atan(this.wheelBase * G * Math.min(1.1, grip) * 0.92 / Math.max(9, spf * spf)) + 0.035 + (catching ? 0.22 : 0) + hb * 0.12) * cs, sMax = Math.min(lock, sGrip);
    const asst = TUNE.carAssist, counter = clamp(this.lat / Math.max(7, spf) * 0.9 * asst * 2.4, -0.3, 0.3) * (spf > 6 ? 1 : 0) * (Math.abs(str) < 0.05 ? 1 : 0.35), want = clamp(this.strIn * sMax + counter, -p.steer, p.steer);
    this.steer += (want - this.steer) * Math.min(1, dt * clamp(10 - spf * 0.13, 3.6, 10) * (Math.abs(want) < Math.abs(this.steer) ? 1.5 : 1));
    // ---- drivetrain ----
    let thr = clamp(I.thr, -1, 1); if (this.fuel.empty) thr = 0;   // no fuel, no propulsion: the engine dies and the car coasts
    { const f = this.fuel, spd = Math.hypot(v.x, v.z); f.burn(dt, { speed: spd, throttle: Math.abs(thr), accel: Math.max(0, (this.fwd - (this._pf || 0)) / Math.max(dt, 1e-3)), engineOn: this.driven && !f.empty }); this._pf = this.fwd;
      if (this.driven) { const fr = f.frac; if (f.enabled && !this.fuelWarn && f.low && !f.empty) { this.fuelWarn = 1; A.ui && A.ui.toast('Low fuel. Find a petrol station.'); A.hap && A.hap('warn'); } if (f.empty && this.fuelWarn < 2) { this.fuelWarn = 2; A.ui && A.ui.toast('Out of fuel.'); A.hap && A.hap('fail'); } if (fr > 0.2) this.fuelWarn = 0; }
      if (this.fromEntity && ((this.fuelSave += dt) > 2)) { this.fuelSave = 0; if (A.economy) A.economy.fuelLevels.set(this.fromEntity, +f.level.toFixed(2)); } }
    const throttle = Math.abs(thr), reverse = thr < 0 && this.fwd < 0.45, brakingInput = (thr < 0 && !reverse) || (thr > 0 && this.fwd < -0.45), drivenIdx = []; wd.forEach((d, i) => { if (d.driven && !ws[i].lost) drivenIdx.push(i); });
    const ratioF = GEARS[this.gear - 1] * FINAL, ratio = reverse ? -GEARS[0] * FINAL * 0.85 : ratioF; let wAvg = 0; for (const i of drivenIdx) wAvg += ws[i].omega; wAvg = drivenIdx.length ? wAvg / drivenIdx.length : 0;
    let rpm = Math.max(IDLE, Math.abs(wAvg) * Math.abs(ratio) * 60 / (2 * Math.PI)); if (throttle > 0.05 && this.gear === 1) rpm = Math.max(rpm, 1500 + 1800 * throttle); rpm = Math.min(rpm, REDLINE); this.rpm += (rpm - this.rpm) * Math.min(1, dt * 14); this.shiftT = Math.max(0, this.shiftT - dt);
    if (this.shiftT === 0 && !reverse && thr >= 0) { if (rpm > (thr > 0.6 ? UP : UP - 1400) && this.gear < GEARS.length) { this.gear++; this.shiftT = 0.16; } else if (rpm < DOWN && this.gear > 1) { this.gear--; this.shiftT = 0.1; } }
    let tqWheel = 0; const tq = this.peakT * curve(this.rpm / REDLINE) * TUNE.carPower * hv.accel * this.engineHealth;
    if (reverse) tqWheel = -throttle * tq * Math.abs(ratio) * 0.8 * (1 - clamp(spf / 11, 0, 1));
    else if (throttle > 0 && !brakingInput && !this.shiftT && rpm < REDLINE - 20) tqWheel = throttle * tq * ratioF * 0.88;
    else if (!brakingInput && throttle === 0 && spf > 0.25) tqWheel = -Math.sign(this.fwd) * this.peakT * 0.10 * clamp(this.rpm / 3000, 0.2, 1.4) * ratioF;   // engine braking
    const brkIn = clamp(I.brk, 0, 1), brkPedal = Math.max(brkIn, brakingInput ? Math.max(0.55, throttle) : 0), driveSplit = p.drive === 'awd' ? [0.4, 0.6] : p.drive === 'fwd' ? [1, 0] : [0, 1];
    if (hb < 0.2 && spf > 8 && tqWheel > 0) tqWheel *= 1 - 0.75 * clamp(TUNE.carTc, 0, 1) * clamp((Math.abs(Math.atan2(this.lat, Math.max(4, this.fwd))) - 0.07) / 0.16, 0, 1);   // traction control also eases the power when the tail is already moving sideways
    this.braking = brkPedal > 0.25 && spf > 0.8 || hb > 0.3 && spf > 2; this.reversing = reverse && throttle > 0;
    // ---- per wheel: suspension ray, spring + damper, tyre forces ----
    const R = W.R, wr = p.wr, maxToi = SMAX + wr; let touching = 0, absOn = 0, slideAcc = 0; const comp = [];
    for (let i = 0; i < n; i++) {
      const d = wd[i], s = ws[i], o = this.wp[i], front = d.front; C.set(d.pos[0], d.pos[1], d.pos[2]).applyQuaternion(Q).add(Tr);   // mount point in world space
      s.sPrev = s.s; let hit = null; const rad = wr * (1 - 0.14 * s.flat), mt = SMAX + rad;
      if (!s.lost) hit = W.world.castRayAndGetNormal(new R.Ray({ x: C.x, y: C.y, z: C.z }, { x: -U.x, y: -U.y, z: -U.z }), mt, true, undefined, RAY_GROUPS, undefined, body);
      let fz = 0; s.contact = !!hit && hit.timeOfImpact > 0.0001;
      if (s.contact) {
        let toi = hit.timeOfImpact; s.sand = null;
        // granular sand: the wheel rests on the sim's surface less its own sinkage, not on the 1 m collider
        if (A.sandw && A.sandw.ready && W.hf && hit.collider && hit.collider.handle === W.hf.handle) {
          const k = (toi + 0.0) * 1; const px = C.x - U.x * k, pz = C.z - U.z * k, py = C.y - U.y * k, wst = s.sandSt || (s.sandSt = {}), vx0 = v.x + av.y * (pz - com.z) - av.z * (py - com.y), vz0 = v.z + av.x * (py - com.y) - av.y * (px - com.x);
          const r = A.sandw.wheel(wst, px, pz, vx0, vz0, Math.max(s.fz || 0, m * G / n * 0.6), s.kappa || 0, p.wwidth || 0.24, dt);
          if (r.active) { toi += (py - r.y) / Math.max(0.5, U.y); s.sand = { mu: r.mu, drag: r.drag, nx: r.nx, ny: r.ny, nz: r.nz, px, pz, py: r.y, sink: r.sink }; }
        }
        const ss = clamp(toi - rad, SMIN, SMAX); s.s = ss; if (s.sand) N.set(s.sand.nx, s.sand.ny, s.sand.nz); else N.set(hit.normal.x, hit.normal.y, hit.normal.z); if (N.dot(U) < 0.6) N.copy(U);
        const cs = (s.sPrev - ss) / dt;   // compression speed
        let f = kS * (SFREE - ss) + (cs > 0 ? cC : cR) * cs; if (ss < 0.07) f += kS * 9 * (0.07 - ss); fz = clamp(f, 0, 7 * fz0); s.comp = SFREE - ss; touching++;
      } else { s.s += (SMAX - s.s) * Math.min(1, dt * 9); s.comp = Math.max(0, SFREE - s.s); N.copy(U); }
      s.normal.copy(N); comp[i] = s.comp; s.fz = fz; o.s = s.s; o.c = s.contact; o.lost = s.lost; o.rad = rad;
    }
    // anti-roll bar: shares load between the two wheels of an axle so the car leans but does not fall over on its own
    for (let a = 0; a + 1 < n; a += 2) if (wd[a].front === wd[a + 1].front) { const dk = (comp[a] - comp[a + 1]) * kS * 0.55, w0 = ws[a], w1 = ws[a + 1]; if (w0.contact) w0.fz = Math.max(0, w0.fz + dk); if (w1.contact) w1.fz = Math.max(0, w1.fz - dk); }
    for (let i = 0; i < n; i++) {
      const d = wd[i], s = ws[i], o = this.wp[i], front = d.front, rad = o.rad || wr; let fz = s.fz, drvT = 0;
      C.set(d.pos[0], d.pos[1], d.pos[2]).applyQuaternion(Q).add(Tr);
      // wheel steering angle (inner wheel turns more: Ackermann)
      let st = 0; if (front) { const t = Math.tan(Math.abs(this.steer)), inner = (d.pos[0] > 0) === (this.steer > 0); st = Math.sign(this.steer) * Math.atan2(this.wheelBase * t, this.wheelBase - (inner ? 1 : -1) * this.trackW * 0.5 * t) + this.steerBend * (d.pos[0] > 0 ? 1 : -1) * 0.5 + this.steerBend * 0.5; } o.st = st;
      // torque on this wheel from the engine (equal split across the axle, small limited-slip bias toward the slower wheel)
      if (d.driven && !s.lost && drivenIdx.length) { const share = driveSplit[front ? 0 : 1], axle = drivenIdx.filter(j => wd[j].front === front), pair = axle.length === 2 ? axle[0] === i ? axle[1] : axle[0] : -1, bias = pair >= 0 ? clamp((ws[pair].omega - s.omega) / (Math.abs(wAvg) + 3), -1, 1) * 0.35 : 0; drvT = tqWheel * (p.drive === 'awd' ? share : 1) / (p.drive === 'awd' ? 2 : axle.length) * (1 + bias) * clamp(this.trim, 0, 1) * (1 - TUNE.carTc * clamp((Math.abs(s.kappa) - 0.2) / 0.25, 0, 1) * (hb > 0.05 && !front ? 0 : 1)); }
      let tb = 0; const lock = !front && hb > 0.05; const bias = front ? 0.6 : 0.4;
      if (brkPedal > 0) tb += brkPedal * bias * 2 * m * G * 1.25 / 2 * rad * 0.5 * TUNE.carBrake * hv.braking;
      if (!s.contact) {
        // airborne or lost wheel: spins freely with drive/brake torque, no ground force
        let net = drvT; const sg = Math.sign(s.omega); if (tb > 0 && Math.abs(s.omega) > 0.01) net -= sg * tb * 0.3; if (lock) { s.omega *= Math.max(0, 1 - 12 * dt); } else s.omega += net / IW * dt; s.omega *= 1 - 0.1 * dt; o.r += s.omega * dt; s.kappa = s.alpha = 0; continue;
      }
      N.copy(s.normal);
      // contact patch kinematics
      P.copy(C).addScaledVector(U, -(s.s + rad)); R3.set(P.x - com.x, P.y - com.y, P.z - com.z); Vp.set(v.x + av.y * R3.z - av.z * R3.y, v.y + av.z * R3.x - av.x * R3.z, v.z + av.x * R3.y - av.y * R3.x);
      Fo.set(Math.sin(st), 0, Math.cos(st)).applyQuaternion(Q); Fo.addScaledVector(N, -Fo.dot(N)).normalize(); Lw.crossVectors(N, Fo).normalize(); Fw.copy(Fo);
      // handling.braking also scales the tyre's braking grip: brake torque alone is already above the grip limit, so more torque would change nothing
      const vx = Vp.dot(Fw), vy = Vp.dot(Lw), mu = clamp(grip * s.grip * (1 - 0.1 * (fz / fz0 - 1)) * (front ? 1 : TUNE.carRear), 0.25, 2.2) * (1 - 0.5 * s.flat) * (1 + (hv.braking - 1) * clamp(brkPedal, 0, 1)) * (s.sand ? s.sand.mu / 0.9 : 1), fmax = mu * Math.max(fz, 0);
      const vref = Math.max(Math.abs(vx), 1.0), omega0 = s.omega, kap0 = (omega0 * rad - vx) / vref, kS2 = (front ? 1 : 1.04), pk = KP * kS2, K = fmax * (Math.PI / 2) / pk;
      // longitudinal: implicit update of the wheel spin so a stiff tyre cannot oscillate the wheel
      const sx0 = kap0 / pk, sy = (vy / Math.max(Math.abs(vx), 3)) / (0.15 * kS2), s0 = Math.hypot(sx0, sy) + 1e-6, D0 = s0 < 1 ? Math.sin(Math.PI / 2 * s0) : 0.82 + 0.18 / Math.pow(s0, 1.5), F0 = fmax * D0 * sx0 / s0;
      let net = drvT - F0 * rad; const sg = Math.abs(omega0) > 0.02 ? Math.sign(omega0) : 0; let tbr = tb; if (lock) tbr = Math.max(tbr, 4000);
      const absLimit = hb > 0.05 && !front ? Infinity : (Math.abs(s.kappa) > pk * 1.5 ? 0.45 : 1.02) * fmax * rad * (TUNE.carAbs ? 1 : 4), absB = Math.min(tbr, absLimit); if (tbr > absB + 1) { absOn = 1; tbr = absB; } if (lock) tbr = Math.max(tbr, 4000);
      const denom = IW / dt + rad * rad * K / vref; let on = net, wNew;
      if (tbr > 0) { if (sg !== 0) { on = net - sg * tbr; wNew = omega0 + on / denom; if (Math.sign(wNew) !== sg) wNew = 0; } else { wNew = Math.abs(net) <= tbr ? 0 : omega0 + (net - Math.sign(net) * tbr) / denom; } } else wNew = omega0 + net / denom;
      // Rolling resistance is a torque on the implicitly solved wheel, not an extra explicit
      // velocity kick after the solve. An explicit kick made high-load undriven wheels behave
      // like applied brakes at walking speed (especially the minibus).
      if (tbr === 0 && drvT === 0) wNew -= Math.sign(wNew) * Math.min(Math.abs(wNew), 0.015 * fz * rad / denom);
      s.omega = wNew; o.r += s.omega * dt;
      const kap = (wNew * rad - vx) / vref, sxn = kap / pk, snn = Math.hypot(sxn, sy) + 1e-6, Dn = snn < 1 ? Math.sin(Math.PI / 2 * snn) : 0.82 + 0.18 / Math.pow(snn, 1.5); let fx = fmax * Dn * sxn / snn, fy = -fmax * Dn * sy / snn;
      // a contact patch cannot push harder than it takes to stop the sideways slide in one step
      const lim = m / n * Math.abs(vy) / dt * 0.9; fy = clamp(fy, -lim, lim); s.kappa = kap; s.alpha = Math.atan2(vy, Math.max(Math.abs(vx), 3)); s.sliding = clamp(snn - 1, 0, 2);
      slideAcc += s.sliding * (front ? 0.5 : 1); Fv.copy(Fo).multiplyScalar(fx).addScaledVector(Lw, fy);
      body.addForceAtPoint({ x: Fv.x, y: Fv.y, z: Fv.z }, { x: P.x, y: P.y + 0.12, z: P.z }, true);   // slightly above the ground contact: keeps pitch and roll from over-reacting
      // suspension force along the contact normal, at the axle
      Fv.copy(N).multiplyScalar(s.fz); body.addForceAtPoint({ x: Fv.x, y: Fv.y, z: Fv.z }, { x: C.x, y: C.y - 0.15, z: C.z }, true);
    }
    // wheels with no ground still push nothing; contact wheels already applied above. Suspension of non-contact wheels is zero by construction.
    this.onGround = touching; this.abs = absOn; this.skid = clamp(slideAcc / 3, 0, 1);
    // ---- aero (drag grows with v^2, downforce a little with speed) and a small yaw stabiliser that fades while the player is deliberately sliding ----
    const sp3 = Math.hypot(v.x, v.y, v.z), kd = this.dragK; body.addForce({ x: -v.x * sp3 * kd, y: -v.y * sp3 * kd * 0.5 - sp3 * sp3 * 0.12 * (m / 1480) * (touching ? 1 : 0), z: -v.z * sp3 * kd }, true);
    // soft sand: rolling resistance is the work of compacting the sand under each tyre (Bekker); the sim holds the sinkage, ruts and bow-wave berms
    for (let i = 0; i < n; i++) { const sd = ws[i].sand; if (!sd || !ws[i].contact || sd.drag < 1) continue; const sv = Math.hypot(v.x, v.z); if (sv < 0.05) continue; const k = sd.drag * Math.tanh(sv / 0.8) / sv;
      body.addForceAtPoint({ x: -v.x * k, y: 0, z: -v.z * k }, { x: sd.px, y: sd.py + 0.12, z: sd.pz }, true);
      if (A.sand && ws[i].kappa && Math.abs(ws[i].kappa) > 0.35 && RND() < 0.5) A.sand.burst(sd.px - F.x * 0.4, sd.py, sd.pz - F.z * 0.4, 4, 1.6 + sv * 0.1, 1.6, 0.25); }
    // Stability control. A tyre can only turn the car at about grip*g/v, so anything well past that is a spin starting, and the allowance shrinks with speed (a flat 0.45 rad/s used to be more than the whole cornering limit at 90 km/h).
    // It also straightens a growing slide angle. The handbrake turns all of it off: that is a player asking for a slide.
    if (touching >= 3 && spf > 8 && hb < 0.2 && asst > 0) {
      const wb = this.wheelBase, tgt = this.fwd * Math.tan(this.steer) / wb, yawRate = av.x * U.x + av.y * U.y + av.z * U.z, most = 1.05 * G * Math.min(1.2, grip) / spf, slack = 0.45 * clamp(9 / spf, 0.12, 1);
      const excess = Math.max(0, Math.abs(yawRate) - Math.min(Math.abs(tgt) * 1.25, most) - slack), Iyy = m * (p.L * p.L + p.W * p.W) / 12, beta = Math.atan2(this.lat, Math.max(4, Math.abs(this.fwd))), slide = Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.1) * (this.fwd > 4 ? 1 : 0);
      const tq = clamp(-Math.sign(yawRate) * excess * 16 + slide * 14 - (slide ? yawRate * 3 : 0), -14, 14) * Iyy * asst; if (tq) body.addTorque({ x: U.x * tq, y: U.y * tq, z: U.z * tq }, true);
    }
    // slip angle for effects and the AI, smoothed
    const slipAng = spf > 4 ? Math.abs(Math.atan2(this.lat, spf)) : 0; this.slip += (slipAng - this.slip) * Math.min(1, dt * 8);
    // impact: a sudden loss of speed (collision-driven damage lives in vdamage.js, this stays for the event feed and sound)
    const dv = Math.hypot(v.x - this.lastV.x, v.z - this.lastV.z); if (dv > 6 && this.a.events) { this.a.events.emit('vehicle.impact', { car: this.id, strength: +dv.toFixed(1) }); if (this.a.fx) this.a.fx.play('heavy', clamp(dv / 14, 0.3, 1)); } this.lastV.set(v.x, v.y, v.z);
    this.odometer += sp * dt; this.speed3 = sp3;
    if (!this.driven && !this.ai && !I.thr && !I.str && !I.brk && !I.hb && sp < 0.12 && Math.abs(av.y) < 0.12 && Math.abs(v.y) < 0.3) { this.idleT = (this.idleT || 0) + dt; if (this.idleT > 1.0) { body.sleep(); } } else this.idleT = 0;
  }
  post(dt) {
    const first = !this.a.phys.sub; const t = this.body.translation(), q = this.body.rotation(), v = this.body.linvel();
    if (first) { this.pp.copy(this.cp); this.pq.copy(this.cq); } this.cp.set(t.x, t.y, t.z); this.cq.set(q.x, q.y, q.z, q.w); this.vel.set(v.x, v.y, v.z); this.speed = Math.hypot(v.x, v.z);
  }
  render(alpha, dt = 1 / 60) {
    this.pos.lerpVectors(this.pp, this.cp, alpha); this.mesh.quaternion.slerpQuaternions(this.pq, this.cq, alpha); this.mesh.position.copy(this.pos);
    if (this.distant && this.a.player) {
      const threshold = this.detailDistance + (this.distant.object.visible ? -5 : 5);
      const far = this !== this.a.driving && this.pos.distanceToSquared(this.a.player.pos) > threshold ** 2;
      this.mesh.visible = !far; skipSubtree(this.mesh, far);   // a far car's detailed model (~110 nodes) is hidden: skip it in three's matrix pass until it is near again
      this.distant.object.visible = far;
      if (far) {
        this.distant.object.position.copy(this.pos);
        this.distant.object.quaternion.copy(this.mesh.quaternion);
        return;
      }
    }
    this.model.wheels.forEach((w, i) => { const o = this.wp[i], r = this.wheelDef[i].pos, s = this.wheelState[i]; if (s.lost) return; w.pivot.visible = true; w.pivot.position.set(r[0], r[1] - o.s, r[2]); w.pivot.rotation.set(0, o.st, 0); w.rim.rotation.x = w.tyre.rotation.x = -o.r; const f = 1 - 0.14 * s.flat; w.pivot.scale.set(1, f, f); w.pivot.position.y -= (1 - f) * this.p.wr; });
    const key=this.a.input?.keys?.has('u');
    if(key && !this.panelDown && !this.driver && this.model.togglePanel && this.a.player?.pos){
      const at=this.mesh.worldToLocal(this.a.player.pos.clone());
      if(at.length()<3.4) this.model.togglePanel(at.z < -1.35 ? 2 : at.x < 0 ? 0 : 1);
    }
    this.panelDown=key;
    this.model.setSteering?.(this.steer); this.model.setInstrumentSpeed?.(this.speed); this.model.setLamps(this.headOn || (this.driven && this.a.env?.day < .36), this.braking, this.reversing); this.model.update(dt);
  }
  // put the car back on its wheels at a position and heading (race reset, falling out of the world)
  reset(x, y, z, yaw) { const b = this.body; b.setTranslation({ x, y: y + 1, z }, true); b.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); this.steer = 0; this.gear = 1; this.wheelState.forEach(s => { s.omega = 0; s.s = s.sPrev = SREST; }); this.pp.set(x, y + 1, z); this.cp.copy(this.pp); this.pq.copy(this.cq.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2))); this.cq.copy(this.pq); }
  // world pose of a named model anchor (seat, doors, exit points, lamps)
  anchor(name) { const a = this.model.anchors[name]; return new THREE.Vector3(...a).applyQuaternion(this.cq).add(this.cp); }
  yaw() { const q = this.cq; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z)); }
  dispose() { this.distant?.dispose(); const p = this.a.phys; p.pre = p.pre.filter(f => f !== this.hook); p.post = p.post.filter(f => f !== this.hookP); p.world.removeRigidBody(this.body); if (this.a.lightpool) this.a.lightpool.removeCar(this); this.a.scene.remove(this.mesh); this.model.dispose(); }
}
