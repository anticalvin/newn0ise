// Player on foot and one drivable car. Both are kinematic controllers on the streamed terrain: they sample the tile heightfields, collide with building footprints and
// store colliders, and carry on across tile edges because they live in region metres, not in a tile. (A Rapier raycast vehicle was not benchmarked; see docs/WORLD.md.)
import { finishOwnCar } from './carfinish.js';
import * as THREE from 'three';
import { carMesh } from '../../../src/core/vehicle.js';
import { HANDLING } from '../../../src/core/handling.js';
import { VEHICLE_CLASSES } from '../../../src/core/vehclasses.js';
// the same shared handling layers the Rapier car reads (src/core/handling.js)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export { Walker } from './walker.js';

export class Car {
  constructor({physicsOnly = false} = {}) {
    this.x = 0; this.z = 0; this.y = 0; this.yaw = 0; this.speed = 0; this.lat = 0; this.aLong = 0; this.slip = 0; this.cls = VEHICLE_CLASSES.sedan; this.clsId = 'sedan'; this.steer = 0; this.pitch = 0; this.roll = 0; this.wheelSpin = 0; this.hue = 0.58; this.onRoad = true;
    if (physicsOnly) return;
    // one car model for the whole engine: the same carMesh the level car uses (the old hand-built box car here was a duplicate)
    const g = new THREE.Group(), car = carMesh(this.cls.color, this.cls.model); car.position.y = 0.86; g.add(car); finishOwnCar(car); this.mesh = car; this.bodyMat = car.userData.paint; this.wheels = car.userData.wheels;
    this.root = new THREE.Group(); this.root.add(g); this.model = g; this.root.visible = false;
  }
  // shared handling (profile 'drive.default', object id 'open-world.car'): the same layers as the level car
  /* switch what kind of vehicle this is: body, wheelbase, mass, driven axle and handling profile. The same Car, so every improvement below applies to every class. */
  setClass(id) {
    const C = VEHICLE_CLASSES[id]; if (!C) return false; this.cls = C; this.clsId = id; this.hRev = -1; this.mass = C.mass;
    const g = this.model; g.remove(this.mesh); this.mesh.traverse(n => { if (n.geometry) n.geometry.dispose(); });
    const m = carMesh(C.color, C.model); m.scale.set(...C.scale); m.position.y = 0.8 * C.scale[1] + 0.06; g.add(m); finishOwnCar(m); this.mesh = m; this.bodyMat = m.userData.paint; this.wheels = m.userData.wheels; this.root.userData.cls = id; return true;
  }
  /* The project's own handling (drive.default plus project and object overrides, so a braking change in mechanics.set still reaches this car) times the class profile's multipliers. */
  handling() { if (this.hRev !== HANDLING.rev) { this.hInfo = HANDLING.forObject('drive.default', 'open-world.car'); const cm = HANDLING.resolve(this.cls.profile).values, b = this.hInfo.values; this.hVals = Object.fromEntries(Object.keys(b).map(k => [k, b[k] * (cm[k] ?? 1)])); this.hRev = HANDLING.rev; } return this.hVals; }
  setHue(h) { this.hue = h; this.bodyMat.color.setHSL(h, 0.55, 0.38); }
  update(dt, throttle, steerIn, brake, w) {
    const road = w.venues?.trackAt(this.x, this.z) || w.roadAt(this.x, this.z), onRoad = !!road && road.d < road.edge.cls.w / 2 + 2.5; this.onRoad = onRoad;
    const loose = onRoad && (road.edge.c === 'track' || /^(gravel|unpaved|dirt|ground|sand|fine_gravel)$/.test(road.edge.r?.surface));
    const sand = loose ? road.edge.r?.surface === 'sand' : !onRoad && w.surface?.nameAt(this.x, this.z) === 'beach';
    if ((this.wadeT = (this.wadeT || 0) - dt) <= 0) { this.wadeT = .12; const top = onRoad && !loose ? null : w.wilds?.freshAt(this.x, this.z); this.wade = top == null ? 0 : Math.max(0, Math.min(1.5, top - this.y)); }   // how deep the car stands in a river or dam
    const wade = this.wade > .12 ? this.wade : 0;
    this.terrain = wade ? 'Water' : sand ? 'Sand' : loose ? 'Gravel' : onRoad ? 'Road' : 'Off-road';
    const utility = this.clsId === 'bakkie', rough = !onRoad || loose;
    const targetGrip = sand ? .56 : loose ? .81 : rough ? .72 : 1;
    const blend = 1 - Math.exp(-6 * dt);
    this.traction = (this.traction ?? 1) + (targetGrip + (rough && utility ? .09 : 0) - (this.traction ?? 1)) * blend;
    const drag = (sand ? .26 : loose ? .064 : rough ? .105 : 0) * (utility ? .75 : 1);
    const hv = this.handling(), bo = w.boost || 1;
    const top = (rough ? (sand ? 15 : loose ? 24 : 20) : Math.min(40, Math.max(14, road.edge.cls.speed * 1.5))) * bo * hv.topSpeed;
    const topNow = wade ? Math.min(top, Math.max(1.6, 9 * (1 - wade / 1.05))) : top;
    // Longitudinal: throttle, brake, coast, then the handbrake (which also takes the rear grip, below).
    let a;
    if (throttle > 0) a = 7.5 * hv.accel * Math.sqrt(bo) * throttle * (1 - Math.max(0, this.speed) / topNow);
    else if (throttle < 0) a = (this.speed > 0.5 ? -13 * hv.braking : -4.5) * -throttle;
    else a = -Math.sign(this.speed) * Math.min(Math.abs(this.speed) / dt, 2.6);
    if (brake) a += -Math.sign(this.speed) * Math.min(Math.abs(this.speed) / dt, 12 * hv.braking);
    // Let momentum bleed off across verges and changes of road class.
    if (!this.air) {
      const grade = rough ? clamp(-Math.sin(this.pitch), -.55, .55) : 0;
      a -= this.speed * (drag + wade * 1.9) + (throttle || Math.abs(this.speed) > .5 ? grade * 5 : 0);
    }
    this.speed = clamp(this.speed + a * dt, wade ? -2.5 : -7, Math.max(topNow, this.speed - (4 + wade * 16) * dt)); this.aLong += (a - this.aLong) * (1 - Math.exp(-10 * dt));
    // Lateral. Steering sets a yaw rate from the wheelbase (bicycle model); the front tyres can only deliver so much sideways acceleration (grip x surface x friction circle), the
    // rear likewise, minus whatever the driven axle is spending on acceleration (rwd loses rear grip under power, fwd loses front grip), and the handbrake takes most of the rear grip.
    // Velocity keeps its direction while the body turns, then the rear tyres pull it back: where the pull is too weak the car slides. Understeer at the front limit, power oversteer, handbrake drifts.
    const C = this.cls, muG = 9.8 * 1.05 * hv.grip * this.traction * (w.gripMul || 1), load = Math.min(1, Math.abs(this.aLong) / (muG * 1.1)), circ = Math.sqrt(1 - load * load * 0.8);
    const driven = C.drive === 'rwd' ? [1, circ] : C.drive === 'fwd' ? [circ, 1] : [(1 + circ) / 2, (1 + circ) / 2], braking = this.aLong < -2 ? 0.9 : 1;
    const frontCap = muG * driven[0] * braking, rearCap = muG * driven[1] * braking * (brake ? 0.28 : 1);
    // same rule as the level car: full lock asks for what the front tyres can hold at this speed, and keys are ramped so a tap is not a swerve
    const back = steerIn === 0 || steerIn * (this.strIn || 0) < 0, rate = 2.3 * (back ? 2.4 : 1) / (1 + Math.abs(this.speed) * 0.022); this.strIn = (this.strIn || 0) + clamp(steerIn - (this.strIn || 0), -rate * dt, rate * dt);
    const maxSteer = Math.min(0.46, Math.atan(C.wb * frontCap * 0.92 / Math.max(9, this.speed * this.speed)) + 0.02 + (brake ? 0.1 : 0)) * hv.steering, k = 1 - Math.exp(-7 * dt); this.steer += (this.strIn * maxSteer - this.steer) * k;
    let yawRate = this.speed / C.wb * Math.tan(this.steer);
    const lim = frontCap * 1.05 / Math.max(Math.abs(this.speed), 2); if (!brake) yawRate = clamp(yawRate, -lim, lim); else yawRate *= 1.2;   // front tyres saturate: understeer. Handbrake: the tail swings
    const dy = yawRate * dt, cd = Math.cos(dy), sd = Math.sin(dy); this.yaw += dy;
    const f2 = this.speed * cd + this.lat * sd, l2 = this.lat * cd - this.speed * sd; this.speed = f2; this.lat = l2;
    const pull = rearCap * dt + Math.abs(this.lat) * (1 - Math.exp(-2.5 * dt)); this.lat -= Math.sign(this.lat) * Math.min(Math.abs(this.lat), pull);
    this.slip = Math.abs(this.lat) / Math.max(3, Math.abs(this.speed));   // 0 = gripping, >0.15 is visibly sideways; read by audio and effects
    const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw), lx = Math.cos(this.yaw), lz = -Math.sin(this.yaw);
    // Move in steps shorter than the car is wide, so nothing thin is ever jumped over between two frames.
    const mx = (hx * this.speed + lx * this.lat) * dt, mz = (hz * this.speed + lz * this.lat) * dt, steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.7)); let nx = this.x, nz = this.z, px = 0, pz = 0;
    for (let q = 0; q < steps; q++) {
      nx += mx / steps; nz += mz / steps; let c = false;
      for (const off of this.bike ? [.65,-.65] : [1.5, -1.5]) { const r = w.resolve(nx + hx * off, nz + hz * off, this.bike ? .39 : 1.0, null); if (r.moved) { const ex = r.x - (nx + hx * off), ez = r.z - (nz + hz * off); c = true; nx += ex; nz += ez; px += ex; pz += ez; } }
      if (c && steps > 1 && Math.abs(px * mx + pz * mz) > .8 * Math.hypot(px, pz) * Math.hypot(mx, mz)) break;   // met it nearly square: this is as far as it goes
    }
    if (w.groundAt(nx, nz, this.y) < -0.9) { nx = this.x; nz = this.z; this.speed *= -0.25; this.lat *= 0.4; w.onImpact?.(); }
    else { const n = Math.hypot(px, pz); if (n > 1e-4) this.strike(px / n, pz / n, hx, hz, lx, lz, w); }
    this.x = nx; this.z = nz;
    // suspension: four wheel samples give ride height, pitch and roll, smoothed so kerbs and hills feel like springs
    const fx = hx * 1.35, fz = hz * 1.35, rx = hz * 0.95, rz = -hx * 0.95;
    const hf = (w.groundAt(this.x + fx, this.z + fz, this.y) + 0), hb = w.groundAt(this.x - fx, this.z - fz, this.y), hl = w.groundAt(this.x - rx, this.z - rz, this.y), hr = w.groundAt(this.x + rx, this.z + rz, this.y), hc = w.groundAt(this.x, this.z, this.y);
    // ride height never sinks into the road: the body follows the highest of the centre and the axle averages at once going up (a stiff spring), and settles
    // down smoothly (no jumping off crests into the ground). The old 5-sample average lagged behind on climbs and dipped below crests, so the car sank through.
    const ty = Math.max(hc, (hf + hb) / 2, (hl + hr) / 2), sk = 1 - Math.exp(-14 * dt);
    const py = this.y;
    if (this.air) {   // airborne off a lip: ballistic, nose follows the flight path, wheels back on the ground at touchdown
      this.vy -= 18 * dt; this.y += this.vy * dt; this.airT = (this.airT || 0) + dt;
      if (this.y <= ty) { this.y = ty; this.air = false; w.onImpact?.(Math.min(1, -this.vy / 14)); this.vy = 0; this.pitch *= 0.3; }
      else this.pitch += (-Math.atan2(this.vy, Math.max(5, Math.abs(this.speed))) * 0.6 - this.pitch) * (1 - Math.exp(-5 * dt));
    } else {
    if (ty > this.y) this.y = Math.max(ty - 0.02, this.y + (ty - this.y) * (1 - Math.exp(-45 * dt))); else this.y += (ty - this.y) * sk;
    this.rise = this.rise == null ? 0 : this.rise + (((this.y - py) / Math.max(dt, 1e-3)) - this.rise) * (1 - Math.exp(-12 * dt));
    if (this.y - ty > 0.5 && Math.abs(this.speed) > 6 && this.rise > -1) { this.air = true; this.airT = 0; this.vy = Math.max(-2, Math.min(14, this.rise, Math.abs(this.speed) * .3)); }   // the ground fell away under a moving car: it flies
    }
    if (!this.air) {   // squat under power, dive under braking; lean into the bend
      this.pitch += (Math.atan2(hb - hf, 2.7) - this.aLong * 0.0032 * (C.mass / 1500) ** 0.5 - this.pitch) * sk;
      this.roll += (Math.atan2(hr - hl, 1.9) - this.roll) * sk;
    } else this.roll += (0 - this.roll) * (1 - Math.exp(-3 * dt));
    this.wheelSpin += this.speed * dt / 0.34;
  }
  /* Meet something solid whose face points along (nx, nz). Only the speed INTO it is lost: a square hit stops the car and bounces it a little, a scrape costs some speed and turns the nose along the wall. */
  strike(nx, nz, hx, hz, lx, lz, w) {
    let vx = hx * this.speed + lx * this.lat, vz = hz * this.speed + lz * this.lat; const into = -(vx * nx + vz * nz); if (into <= 0) return;
    const v = Math.hypot(vx, vz) || 1, square = into / v; vx += nx * into * 1.22; vz += nz * into * 1.22; const t = Math.hypot(vx, vz) || 1, drag = Math.max(0, 1 - Math.min(.5, into * .2 / t)); vx *= drag; vz *= drag;
    this.speed = vx * hx + vz * hz; this.lat = (vx * lx + vz * lz) * .6;
    if (square < .75 && v > 1.5) { const side = lx * nx + lz * nz, fwd = Math.sign(hx * vx + hz * vz) || 1; this.yaw += Math.sign(side) * fwd * Math.min(.05, square * .08); }
    if (into > 2.2) w.onImpact?.(Math.min(1, into / 14));
  }
  apply(ox, oz) {
    this.root.position.set(this.x - ox, this.y, this.z - oz); this.root.rotation.set(0, this.yaw, 0);
    this.model.rotation.set(this.pitch, 0, -this.roll, 'ZXY');
    this.wheels.forEach((m, i) => { m.children[0].rotation.x = this.wheelSpin; m.children[1].rotation.x = this.wheelSpin; if (i < 2) m.rotation.y = this.steer; });
  }
}
