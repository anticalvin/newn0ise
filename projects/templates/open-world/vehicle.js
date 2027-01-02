// Player on foot and one drivable car. Both are kinematic controllers on the streamed terrain: they sample the tile heightfields, collide with building footprints and
// store colliders, and carry on across tile edges because they live in region metres, not in a tile. (A Rapier raycast vehicle was not benchmarked; see docs/WORLD.md.)
import { parkPose,CAR_BASE,CAR_SIDE } from './stand.js';
import { finishOwnCar } from './carfinish.js';
import { carry } from './style.js';
import * as THREE from 'three';
import { carMesh } from '../../../src/core/vehicle.js';
import { HANDLING } from '../../../src/core/handling.js';
import { VEHICLE_CLASSES } from '../../../src/core/vehclasses.js';
// the same shared handling layers the Rapier car reads (src/core/handling.js)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export { Walker } from './walker.js';

/* a small lump tips the car slowly, a hill or a ramp at once */
const tilt = (now, to, dt) => 1 - Math.exp(-(5 + 9 * Math.min(1, Math.abs(to - now) / .07)) * dt);
export const TOP = 52;
/* a stick pushed a little is a small correction, not a swerve; keys are always all the way over and do not come through here */
export const stickSteer = v => Math.sign(v) * (.35 * Math.abs(v) + .65 * Math.abs(v) ** 2.2);
export class Car {
  constructor({physicsOnly = false} = {}) {
    this.x = 0; this.z = 0; this.y = 0; this.yaw = 0; this.speed = 0; this.lat = 0; this.aLong = 0; this.audioThrottle = 0; this.slip = 0; this.cls = VEHICLE_CLASSES.sedan; this.clsId = 'sedan'; this.steer = 0; this.pitch = 0; this.roll = 0; this.wheelSpin = 0; this.hue = 0.58; this.onRoad = true;
    if (physicsOnly) return;
    // one car model for the whole engine: the same carMesh the level car uses (the old hand-built box car here was a duplicate)
    const g = new THREE.Group(), car = carMesh(this.cls.color, this.cls.model); car.position.y = this.rideY = 0.86; g.add(car); finishOwnCar(car); this.mesh = car; this.bodyMat = car.userData.paint; this.wheels = car.userData.wheels;
    this.root = new THREE.Group(); this.root.add(g); this.model = g; this.root.visible = false;
  }
  // shared handling (profile 'drive.default', object id 'open-world.car'): the same layers as the level car
  /* switch what kind of vehicle this is: body, wheelbase, mass, driven axle and handling profile. The same Car, so every improvement below applies to every class. */
  setClass(id) {
    const C = VEHICLE_CLASSES[id]; if (!C) return false; this.cls = C; this.clsId = id; this.hRev = -1; this.mass = C.mass;
    const g = this.model; g.remove(this.mesh); this.mesh.userData.model?.dashboard?.mats.forEach(m=>m.dispose()); this.mesh.traverse(n => { if (n.geometry) n.geometry.dispose(); });
    const m = carMesh(C.color, C.model); m.scale.set(...C.scale); m.position.y = this.rideY = 0.8 * C.scale[1] + 0.06; g.add(m); finishOwnCar(m); this.mesh = m; this.style = null; this.parts = null; this.harm = null; this.off = false; this.power = 1; this.toe = 0; this.bodyMat = m.userData.paint; this.wheels = m.userData.wheels; this.root.userData.cls = id; return true;
  }
  /* The project's own handling (drive.default plus project and object overrides, so a braking change in mechanics.set still reaches this car) times the class profile's multipliers. */
  handling() { if (this.hRev !== HANDLING.rev) { this.hInfo = HANDLING.forObject('drive.default', 'open-world.car'); const cm = HANDLING.resolve(this.cls.profile).values, b = this.hInfo.values; this.hVals = Object.fromEntries(Object.keys(b).map(k => [k, b[k] * (cm[k] ?? 1)])); this.hRev = HANDLING.rev; } return this.hVals; }
  setHue(h) { this.hue = h; this.bodyMat.color.setHSL(h, 0.55, 0.38); }
  update(dt, throttle, steerIn, brake, w) {
    this.pedSweep=null;
    if (this.off) throttle = 0;   // the engine is not running (theft.js)
    if (this.air) { throttle = 0; brake = false; }   // wheels off the ground: nothing to push against, and nothing to steer with
    // Read-only applied drive demand for audio. Braking/reverse transition,
    // bicycle, failed ignition and airborne cutoffs never fake engine load.
    this.audioThrottle=this.pedal||this.off||brake?0:Math.max(0,Math.min(1,throttle>0?throttle:this.speed<=.5?-throttle:0));
    const ground=(x,z,y,contact)=>this.pedal&&w.cycleGroundAt?w.cycleGroundAt(x,z,y,this.roadWay,contact):w.groundAt(x,z,y,this.roadWay,contact);
    const road = w.venues?.trackAt(this.x, this.z) || w.roadAt(this.x, this.z), onRoad = !!road && road.d < road.edge.cls.w / 2 + 2.5; this.onRoad = onRoad;
    const loose = onRoad && (road.edge.c === 'track' || /^(gravel|unpaved|dirt|ground|sand|fine_gravel)$/.test(road.edge.r?.surface));
    const sand = loose ? road.edge.r?.surface === 'sand' : !onRoad && w.surface?.nameAt(this.x, this.z) === 'beach';
    if ((this.wadeT = (this.wadeT || 0) - dt) <= 0) { this.wadeT = .12; const top = onRoad && !loose ? null : w.freshAt?.(this.x, this.z); this.wade = top == null ? 0 : Math.max(0, Math.min(1.5, top - this.y)); }   // how deep the car stands in a river or dam
    const wade = this.wade > .12 ? this.wade : 0;
    this.terrain = wade ? 'Water' : sand ? 'Sand' : loose ? 'Gravel' : onRoad ? 'Road' : 'Off-road';
    const utility = this.clsId === 'bakkie' || this.clsId === 'dcab', rough = !onRoad || loose;
    const targetGrip = sand ? .56 : loose ? .81 : rough ? .72 : 1;
    const blend = 1 - Math.exp(-6 * dt);
    this.traction = (this.traction ?? 1) + (targetGrip + (rough && utility ? .09 : 0) - (this.traction ?? 1)) * blend;
    const drag = (sand ? .26 : loose ? .064 : rough ? .105 : 0) * (utility ? .75 : 1);
    const hv = this.handling(), bo = (w.boost || 1) * (1 + .38 * (this.push || 0));   /* push: the boost you earn (flair.js) */
    const top = (rough ? (sand ? 18 : loose ? 32 : 26) : TOP) * bo * hv.topSpeed;   /* the car decides how fast it goes, not the kind of street: 187 km/h for an ordinary saloon on tar */
    const topNow = wade ? Math.min(top, Math.max(1.6, 9 * (1 - wade / 1.05))) : top;
    // Longitudinal: throttle, brake, coast, then the handbrake (which also takes the rear grip, below).
    let a;
    if(this.pedal)a=this.air?-Math.sign(this.speed)*Math.min(.25,Math.abs(this.speed)/Math.max(dt,.001)):brake?-Math.sign(this.speed)*Math.min(5.5,Math.abs(this.speed)/Math.max(dt,.001)):(this.pedalAccel||0)-this.speed*wade*1.9;
    else if (throttle > 0) a = 7.5 * (this.power ?? 1) * hv.accel * Math.sqrt(bo) * throttle * (1 - Math.max(0, this.speed) / topNow);
    else if (throttle < 0) a = (this.speed > 0.5 ? -13 * hv.braking : -4.5) * -throttle;
    else a = -Math.sign(this.speed) * Math.min(Math.abs(this.speed) / dt, this.air ? .25 : 2.6);
    if (brake&&!this.pedal) a += -Math.sign(this.speed) * Math.min(Math.abs(this.speed) / dt, 12 * hv.braking * (1 - .72 * Math.min(1, Math.abs(this.strIn || 0) * 1.3) * (this.speed > 7 ? 1 : 0)));   /* turned in, the locked back wheels skate sideways instead of stopping you */
    // Let momentum bleed off across verges and changes of road class.
    if (!this.air&&!this.pedal) {
      const grade = rough ? clamp(-Math.sin(this.pitch), -.55, .55) : 0;
      a -= this.speed * (drag + wade * 1.9) + (throttle || Math.abs(this.speed) > .5 ? grade * 5 : 0);
    }
    this.speed = this.pedal?clamp(this.speed+a*dt,-1.3,wade?Math.max(1.6,9*(1-wade/1.05)):17.5):clamp(this.speed + a * dt, wade ? -2.5 : -7, Math.max(topNow, this.speed - (4 + wade * 16) * dt)); this.aLong += (a - this.aLong) * (1 - Math.exp(-10 * dt));
    // Lateral. Steering sets a yaw rate from the wheelbase (bicycle model); the front tyres can only deliver so much sideways acceleration (grip x surface x friction circle), the
    // rear likewise, minus whatever the driven axle is spending on acceleration (rwd loses rear grip under power, fwd loses front grip), and the handbrake takes most of the rear grip.
    // Velocity keeps its direction while the body turns, then the rear tyres pull it back: where the pull is too weak the car slides. Understeer at the front limit, power oversteer, handbrake drifts.
    const C = this.cls, muG = 9.8 * 1.05 * hv.grip * this.traction * (w.gripMul || 1), load = Math.min(1, Math.abs(this.aLong) / (muG * 1.1)), circ = Math.sqrt(1 - load * load * 0.8);
    const driven = C.drive === 'rwd' ? [1, circ] : C.drive === 'fwd' ? [circ, 1] : [(1 + circ) / 2, (1 + circ) / 2], braking = this.aLong < -2 ? 0.9 : 1;
    const frontCap = muG * driven[0] * braking, rearCap = muG * driven[1] * braking * (brake ? 0.2 : 1);
    // same rule as the level car: full lock asks for what the front tyres can hold at this speed, and keys are ramped so a tap is not a swerve
    if (steerIn && Math.abs(steerIn) < .98) steerIn = stickSteer(steerIn);
    const back = steerIn === 0 || steerIn * (this.strIn || 0) < 0, rate = 4.8 * (back ? 2 : brake || this.sliding > .3 ? 1.4 : 1) / (1 + Math.abs(this.speed) * 0.03); this.strIn = (this.strIn || 0) + clamp(steerIn - (this.strIn || 0), -rate * dt, rate * dt);
    const maxSteer = Math.min(0.46, Math.atan(C.wb * frontCap * 0.82 / Math.max(9, this.speed * this.speed)) + 0.02 + (brake ? 0.1 : 0)) * hv.steering, k = 1 - Math.exp(-(back ? 24 : 18) * dt); this.steer += (this.strIn * maxSteer - this.steer) * k;
    /* held sideways on the throttle the car stays there: the back tyres spin and stop pulling it straight. Lift off, or straighten up, and it grips again. */
    const wants = !this.bike && !this.air && throttle > .25 && this.speed > 7 && Math.abs(this.spin || 0) < .8, sl = Math.abs(this.lat) / Math.max(3, Math.abs(this.speed)); this.sliding = wants && (brake || (this.sliding || 0) > .05 && sl > .12) ? Math.min(1, (this.sliding || 0) + dt * 5) : Math.max(0, (this.sliding || 0) - dt * 3.2); const held = this.sliding * clamp(1.5 - sl * 1.4, .35, 1);
    let yawRate = this.speed / C.wb * Math.tan(this.steer + (this.toe || 0));
    const lim = Math.max(frontCap, muG * .93 * (this.sliding || 0)) * 1.05 / Math.max(Math.abs(this.speed), 2); if (!brake||this.pedal) yawRate = clamp(yawRate, -lim, lim); else { const flick = this.speed > 7 ? this.strIn * 2 : 0; yawRate = clamp(Math.abs(flick) > Math.abs(yawRate) ? flick : yawRate * 1.2, -2.4, 2.4); }   // front tyres saturate: understeer. Handbrake: the tail swings
    if (this.air) yawRate = 0; if (this.spin) { yawRate += this.spin; this.spin -= Math.sign(this.spin) * Math.min(Math.abs(this.spin), (this.air ? .1 : 2.4 + Math.abs(this.spin) * 1.6) * dt); }   // a crash leaves the car turning until the tyres catch it
    const dy = yawRate * dt, cd = Math.cos(dy), sd = Math.sin(dy); this.yaw += dy;
    const f2 = this.speed * cd + this.lat * sd, l2 = this.lat * cd - this.speed * sd; this.speed = f2; this.lat = l2;
    const pull = this.air ? 0 : Math.abs(this.spin || 0) > .8 ? rearCap * .45 * dt : rearCap * (1 - .5 * held) * dt + Math.abs(this.lat) * (1 - Math.exp(-(2.5 - 1.9 * held) * dt)); this.lat -= Math.sign(this.lat) * Math.min(Math.abs(this.lat), pull);
    this.slip = Math.abs(this.lat) / Math.max(3, Math.abs(this.speed));   // 0 = gripping, >0.15 is visibly sideways; read by audio and effects
    const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw), lx = Math.cos(this.yaw), lz = -Math.sin(this.yaw);
    // Move in steps shorter than the car is wide, so nothing thin is ever jumped over between two frames.
    const motionSpeed=this.speed, mx = (hx * this.speed + lx * this.lat) * dt, mz = (hz * this.speed + lz * this.lat) * dt, steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.7)); let nx = this.x, nz = this.z, px = 0, pz = 0, end = 0;
    for (let q = 0; q < steps; q++) {
      nx += mx / steps; nz += mz / steps; let c = false;
      for (const off of this.bike ? [.65,-.65] : [1.5, -1.5]) { const r = w.resolve(nx + hx * off, nz + hz * off, this.bike ? .39 : 1.0, null); if (r.moved) { const ex = r.x - (nx + hx * off), ez = r.z - (nz + hz * off); c = true; end += off; nx += ex; nz += ez; px += ex; pz += ez; } }
      if (c && steps > 1 && Math.abs(px * mx + pz * mz) > .8 * Math.hypot(px, pz) * Math.hypot(mx, mz)) break;   // met it nearly square: this is as far as it goes
    }
    if (ground(nx, nz, this.y) < -0.9) { nx = this.x; nz = this.z; this.speed *= -0.25; this.lat *= 0.4; w.onImpact?.(); }
    else { const n = Math.hypot(px, pz); if (n > 1e-4) this.strike(px / n, pz / n, hx, hz, lx, lz, w, end); }
    if (!this.air && w.car===this && (w.driving||w.carCoasting) && !w.life?.rides?.on && (nx-this.x)*mx+(nz-this.z)*mz>0) {
      this.pedSweep={x:this.x,z:this.z,nx,nz,yaw:this.yaw,speed:motionSpeed};
      const dims=this.mesh?.userData.model?.dims,scale=this.mesh?.scale;
      const hits=!this.bike&&w.sim?.hitRoadSigns?.({x:this.x,z:this.z,nx,nz,y:this.y,yaw:this.yaw,width:dims&&scale?dims.W*scale.x:1.8,length:dims&&scale?dims.L*scale.z:4.2,dt})||0;
      if(hits) {this.speed*=.96;this.lat*=.96;}
    }
    this.x = nx; this.z = nz;
    // suspension: four wheel samples give ride height, pitch and roll, smoothed so kerbs and hills feel like springs
    const half=this.pedal?C.wb/2:CAR_BASE,side=this.pedal?0:CAR_SIDE;
    const fx = hx * half, fz = hz * half, rx = hz * side, rz = -hx * side;
    const E=road?.edge,aligned=E?.a&&E?.b&&Math.abs((E.b.x-E.a.x)*hx+(E.b.z-E.a.z)*hz)/(Math.hypot(E.b.x-E.a.x,E.b.z-E.a.z)||1)>.78;
    const contact={candidate:!this.air&&aligned&&road.d<Math.max(1.2,E.cls.w*.45)?E.r?.id??E.way:null},hc=ground(this.x,this.z,this.y,contact);this.roadWay=contact.way??null;const wheel = (x, z, d) => { const h = ground(this.x + x, this.z + z, this.y); return Math.abs(h - hc) > d * 1.15 ? hc : h; };   // a wheel over the edge of a wall or a high road hangs level: it does not tip the car after it
    const hf = wheel(fx, fz, half), hb = wheel(-fx, -fz, half), hl = this.pedal?hc:wheel(-rx, -rz, side), hr = this.pedal?hc:wheel(rx, rz, side);
    // ride height never sinks into the road: the body follows the highest of the centre and the axle averages at once going up (a stiff spring), and settles
    // down smoothly (no jumping off crests into the ground). The old 5-sample average lagged behind on climbs and dipped below crests, so the car sank through.
    const ty = this.pedal?(hf+hb)/2:Math.max(hc, (hf + hb) / 2, (hl + hr) / 2), sk = 1 - Math.exp(-14 * dt);
    const py = this.y;
    if (this.air) {   // airborne off a lip: ballistic, nose follows the flight path, wheels back on the ground at touchdown
      this.vy -= 14 * dt; this.y += this.vy * dt; this.airT = (this.airT || 0) + dt;
      if (this.y <= ty) { const run = Math.max(2, Math.abs(this.speed) * .12), sg = Math.sign(this.speed) || 1, slope = (ground(this.x + hx * run * sg, this.z + hz * run * sg, ty + .6) - ty) / run * Math.abs(this.speed), hard = Math.max(0, slope - this.vy); this.y = ty;  this.air = false; this.landed = { hard, t: this.airT }; this.rise = Math.max(slope, (ty - ground(this.x - hx * 2 * sg, this.z - hz * 2 * sg, ty)) / 2 * Math.abs(this.speed)); this.susV = (this.susV || 0) - Math.min(3.2, hard * .34); if (hard > 2.5) w.onImpact?.(Math.min(1, hard / 15)); if (hard > 11) this.speed *= .86; this.vy = 0; this.pitch *= 0.5; }
      else this.pitch += (-Math.atan2(this.vy, Math.max(5, Math.abs(this.speed))) * 0.6 - this.pitch) * (1 - Math.exp(-5 * dt));
    } else {
    if(this.pedal)this.y=ty;
    else if (ty > this.y) this.y = Math.max(ty - 0.02, this.y + (ty - this.y) * (1 - Math.exp(-45 * dt))); else this.y += (ty - this.y) * sk;
    // The road ahead against the path the car would fly from here: when the ground drops faster than gravity can follow, the wheels leave it. A crest, a ramp, a hump or a kerb taken too fast.
    const v = Math.abs(this.speed), t = .12, run = v * t * (Math.sign(this.speed) || 1); let up = 0, gone = false;
    if (v > 6) { const sg = Math.sign(this.speed), b = Math.min(2, Math.abs(run)), back = ground(this.x - hx * b * sg, this.z - hz * b * sg, this.y), soon = ground(this.x + hx * run * .35, this.z + hz * run * .35, this.y), next = ground(this.x + hx * run, this.z + hz * run, this.y); up = Math.min((hc - back) / b * v, v * .5); this.susV = (this.susV || 0) + clamp((up - (this.rise || 0)) * .16, -.3, .3); gone = next < hc + up * t - .5 * 14 * t * t - .07 && soon < hc + up * t * .35 - .02 && (up > 1.5 || hc - next > .5) || this.y - ty > .5; }
    if (gone) { this.air = true; this.airT = 0; this.vy = Math.max(0, up, Math.min(this.rise || 0, v * .5)); this.y = Math.max(this.y, ty); } this.rise = up;
    }
    if(!this.air&&this.pedal){this.pitch=Math.atan2(hb-hf,C.wb);this.roll=0;}
    else if (!this.air) {   // squat under power, dive under braking; lean into the bend
      this.pitch += (Math.atan2(hb - hf, 2*CAR_BASE) - this.aLong * 0.0032 * (C.mass / 1500) ** 0.5 - this.pitch) * tilt(this.pitch, Math.atan2(hb - hf, 2*CAR_BASE), dt);
      this.roll += (Math.atan2(hl - hr, 2*CAR_SIDE) - this.roll) * tilt(this.roll, Math.atan2(hl - hr, 2*CAR_SIDE), dt);   // positive: up on the left
    } else this.roll += (0 - this.roll) * (1 - Math.exp(-3 * dt));
    /* the wheels follow every ripple; the body does not. What the road does over a second goes through, what it does in a tenth of one stays in the springs. */
    const climb = (this.y - py) / Math.max(dt, 1e-3); this.trend = this.air ? climb : (this.trend || 0) + (climb - (this.trend || 0)) * (1 - Math.exp(-5 * dt)); this.soft = this.air ? (this.soft || 0) * Math.exp(-6 * dt) : clamp(((this.soft || 0) - (climb - this.trend) * dt) * Math.exp(-6 * dt), -.1, .1);
    this.wheelSpin += this.speed * dt / 0.34;
    if (!this.bike) {   // the body leans on its springs: out of a bend, back when it is let go of, and once past the middle; nose down under the brakes, tail down under power. The wheels stay flat on the road
      const heavy = clamp((C.mass / 1500) ** .5, .8, 1.5), g = this.air ? 0 : clamp(this.speed * yawRate, -9, 9), s = Math.min(dt, .033); this.swayV = ((this.swayV || 0) + (g * .0095 * heavy - (this.sway || 0)) * 95 * s) * Math.exp(-9 * s); this.sway = clamp((this.sway || 0) + this.swayV * s, -.11, .11);
      this.squatV = ((this.squatV || 0) + ((this.air ? 0 : -clamp(this.aLong, -9, 6) * .0052) - (this.squat || 0)) * 110 * s) * Math.exp(-10 * s); this.squat = clamp((this.squat || 0) + this.squatV * s, -.05, .05); } else this.sway = this.squat = 0;
    this.susV = ((this.susV || 0) - (this.sus || 0) * 130 * dt) * Math.exp(-7.5 * dt); this.sus = clamp((this.sus || 0) + this.susV * dt, -.15, .13);   // the body rides on its springs: it sinks on landing and settles
  }
  /* Meet something solid whose face points along (nx, nz). Only the speed INTO it is lost: a square hit stops the car and bounces it a little, a scrape costs some speed and turns the nose along the wall. */
  strike(nx, nz, hx, hz, lx, lz, w, end = 0) {
    let vx = hx * this.speed + lx * this.lat, vz = hz * this.speed + lz * this.lat; const into = -(vx * nx + vz * nz); if (into <= 0) return;
    const v = Math.hypot(vx, vz) || 1, square = into / v; vx += nx * into * 1.22; vz += nz * into * 1.22; const t = Math.hypot(vx, vz) || 1, drag = Math.max(0, 1 - Math.min(.5, into * .2 / t)); vx *= drag; vz *= drag;
    this.speed = vx * hx + vz * hz; this.lat = (vx * lx + vz * lz) * .6;
    if (square < .75 && v > 1.5) { const side = lx * nx + lz * nz, fwd = Math.sign(hx * vx + hz * vz) || 1; this.yaw += Math.sign(side) * fwd * Math.min(.05, square * .08); }
    if (end && into > 5 && !this.bike) { const r = Math.sign(end) * 1.5; this.spin = clamp((this.spin || 0) + r * (hz * nx - hx * nz) * into * .22, -2.6, 2.6); }   // a corner caught at speed throws the tail round
    if (into > 2.2) w.onImpact?.(Math.min(1, into / 14), into, nx, nz);
  }
  /* the body's turn about its own axes, so that it lies along the ground */
  /* set down somewhere: it stands on the ground there at once */
  rest(ground,pose=null) {
    const p=pose??parkPose((x,z)=>ground(x,z,this.y),this.x,this.z,this.yaw);
    this.y=p.y;this.pitch=p.pitch;this.roll=p.roll;
    // This is an explicit stationary placement, not a running suspension
    // reset: a new parked car must not inherit the previous car's momentum
    // or visual spring offset.
    this.sway=this.swayV=this.squat=this.squatV=this.sus=this.susV=this.soft=this.aLong=this.trend=this.rise=0;
    return this;
  }
  lean() { return [this.pitch, 0, -this.roll]; }
  apply(ox, oz, world=null) {
    this.root.position.set(this.x - ox, this.y, this.z - oz); this.root.rotation.set(0, this.yaw, 0);
    this.model.rotation.set(...this.lean(), 'ZXY'); this.mesh.rotation.z = this.sway || 0; this.mesh.rotation.x = this.squat || 0; const hang = (this.sus || 0) + (this.bike ? 0 : (this.soft || 0)); this.mesh.position.y = this.rideY + hang; carry(this);
    this.wheels.forEach(m => { if(hang||m.userData.y0!==undefined){m.userData.y0 ??= m.position.y; m.position.y = m.userData.y0 - hang / (this.mesh.scale.y || 1);} });
    this.mesh.userData.model?.setSteering?.(this.steer);this.mesh.userData.model?.setInstrumentSpeed?.(this.speed);
    this.wheels.forEach((m, i) => { m.children[0].rotation.x = this.wheelSpin; m.children[1].rotation.x = this.wheelSpin; if (i < 2) m.rotation.y = this.steer; });
    // Existing parking pose, acceleration and spring equations stay exactly
    // as authored. The wheel pivots receive individual visual suspension
    // travel on their actual (model-specific) contact patches instead of
    // inheriting body squat/sway and penetrating a curb or cambered road.
    if(world?.wheelGroundAt && !this.air && !this.bike && this.root.visible && this.mesh.userData.model && (!world.walker||Math.hypot(world.walker.x-this.x,world.walker.z-this.z)<120)){
      this.root.updateMatrixWorld(true);
      const ground=(x,z)=>world.wheelGroundAt(x+ox,z+oz,this.y,this.roadWay);
      const dims=this.mesh.userData.model.dims,upY=this.mesh.matrixWorld.elements[5];
      if(upY>.6)for(const m of this.wheels){
        if(!m.visible||m.scale.y<.8)continue;
        m.userData.y0??=m.position.y+hang/(this.mesh.scale.y||1);
        const lift=wheelVisualLift(m,dims.wr,ground,this.y);
        m.position.y+=clamp(lift/upY,-.22,.25);
      }
    }
  }
}

// Bottom of the rolling tire plane, with curved shoulder width of the
// shared period-wheel profile. Fixed small sample budget; retain existing
// deck/ground height and reject cliff supports outside suspension reach.
const wheelPoint=new THREE.Vector3(),wheelHub=new THREE.Vector3(),wheelAxis=new THREE.Vector3(),wheelDown=new THREE.Vector3(),wheelTangent=new THREE.Vector3();
export function wheelVisualLift(pivot,radius,ground,base){
  wheelHub.setFromMatrixPosition(pivot.matrixWorld);
  wheelAxis.set(1,0,0).transformDirection(pivot.matrixWorld);
  wheelDown.set(0,-1,0).addScaledVector(wheelAxis,wheelAxis.y).normalize();
  wheelTangent.crossVectors(wheelAxis,wheelDown);
  let lift=-Infinity;
  const sample=(a,side,r)=>{
    wheelPoint.copy(wheelHub).addScaledVector(wheelDown,r*Math.cos(a)).addScaledVector(wheelTangent,r*Math.sin(a)).addScaledVector(wheelAxis,side);
    const y=ground(wheelPoint.x,wheelPoint.z);
    if(Number.isFinite(y)&&Math.abs(y-base)<.9){lift=Math.max(lift,y-wheelPoint.y);return y;}
    return null;
  };
  for(const [side,r] of [[-.068,radius],[0,radius],[.068,radius],[-.103,.94*radius],[.103,.94*radius]]){
    let prevA=null,prev=null;
    for(const a of [-.95,-.65,-.35,0,.35,.65,.95]){
      const y=sample(a,side,r);
      // Sharp curb transitions need the approach arc; smooth slopes keep a
      // fixed sample count. Locate the edge without lifting from a distant
      // kerb just beyond the tire.
      if(prev!=null&&y!=null&&Math.abs(y-prev)>.025){
        let lo=prevA,hi=a,ly=prev,hy=y;
        for(let j=0;j<3;j++){const mid=(lo+hi)/2,my=sample(mid,side,r);if(my==null)break;if(Math.abs(my-ly)<Math.abs(my-hy)){lo=mid;ly=my;}else{hi=mid;hy=my;}}
      }
      prevA=a;prev=y;
    }
  }
  return Number.isFinite(lift)?lift+.006:0;
}
