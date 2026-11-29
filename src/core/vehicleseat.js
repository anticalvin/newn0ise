// Seat contract: one way for ANY actor to get into and out of ANY car (or other seat provider), used by the player and by AI drivers.
// A car publishes named anchors (carmodel.js): doors, exit points, seat. This module walks the actor to the door, swings the door, moves the actor into the seat with a
// sit pose, closes the door, then hands the car over (player: app.driving + vehicle input context). Leaving checks speed and finds clear ground with real Rapier queries:
// driver side first, then passenger side, then behind; if none is clear the exit is refused with a reason. Events: vehicle.entering, vehicle.entered, vehicle.exiting, vehicle.exited.
// Honest limit: the character slides to the door in a walk pose and the sit pose is held (no get-in animation clip); the door/seat motion is authored here, not captured.
import * as THREE from 'three';

const ease = t => t * t * (3 - 2 * t), V = new THREE.Vector3();
export const MAX_EXIT_SPEED = 3.5;

export class Seats {
  constructor(app) { this.a = app; this.s = null; this.cars = new Set(); }
  busy() { return !!this.s; }
  // the car this actor is driving, if any
  carOf(actor) { for (const c of this.a.lv.rt ? this.a.lv.rt.cars : []) if (c.driver === actor) return c; return null; }
  hold(actor) { actor.frozen = true; if (actor.col && !actor._seatHold) { actor._seatHold = { groups: actor.col.collisionGroups() }; actor.col.setSensor(true); actor.col.setCollisionGroups(0); } }
  release(actor) { actor.frozen = false; if (actor.col && actor._seatHold) { actor.col.setSensor(false); actor.col.setCollisionGroups(actor._seatHold.groups); actor._seatHold = null; } actor.poseOverride = null; actor.speed = 0; }

  enter(actor, car) {
    if (this.s) return { ok: false, msg: 'Busy.' }; if (car.driver) return { ok: false, msg: 'Someone is already driving.' };
    this.hold(actor); const p = actor === this.a.player;
    this.s = { phase: 'walk', t: 0, actor, car, p, from: actor.pos.clone(), fromYaw: actor.yaw }; car.model.setDoor(0, true); car.driver = actor; car.input.hb = 1;   // reserved at once so nobody else takes it
    this.a.events.emit('vehicle.entering', { vehicle: car.id, actor: actor.id }); return { ok: true, msg: 'Get in' };
  }
  // find clear ground for a person near the car, trying driver side, passenger side, then behind
  exitPoint(car, actor) {
    const P = this.a.phys, R = P.R, w = P.world, q = car.cq, yaw = car.yaw(), shape = new R.Ball(0.42), rot = { x: 0, y: 0, z: 0, w: 1 };
    const rear = [0, car.model.dims.L / 2 + 1.0, 0];
    for (const [name, off] of [['exitD', car.model.anchors.exitD], ['exitP', car.model.anchors.exitP], ['rear', [rear[0], -0.8, -(car.model.dims.L / 2 + 0.9)]]]) {
      const pos = V.set(...off).applyQuaternion(q).add(car.cp).clone(), ray = w.castRay(new R.Ray({ x: pos.x, y: pos.y + 1.4, z: pos.z }, { x: 0, y: -1, z: 0 }), 3.2, true, undefined, undefined, undefined, actor.body, undefined);
      if (!ray) continue; const gy = pos.y + 1.4 - ray.timeOfImpact; if (Math.abs(gy - pos.y) > 0.9) continue;
      if (w.intersectionWithShape({ x: pos.x, y: gy + 0.9, z: pos.z }, rot, shape, undefined, undefined, undefined, actor.body)) continue;
      return { name, x: pos.x, y: gy, z: pos.z, yaw: yaw + (name === 'exitD' ? Math.PI / 2 : name === 'exitP' ? -Math.PI / 2 : 0) };
    }
    return null;
  }
  exit(actor) {
    const car = this.carOf(actor); if (!car) return { ok: false, msg: 'Not in a car.' }; if (this.s) return { ok: false, msg: 'Busy.' };
    if (car.speed > MAX_EXIT_SPEED) return { ok: false, msg: 'Slow down first.' };
    const pt = this.exitPoint(car, actor); if (!pt) return { ok: false, msg: 'No room to get out here.' };
    car.input.thr = car.input.str = 0; car.input.hb = 1; car.driven = false; if (this.a.driving === car) this.a.driving = null;
    this.s = { phase: 'open', t: 0, actor, car, p: actor === this.a.player, to: pt }; car.model.setDoor(pt.name === 'exitP' ? 1 : 0, true);
    this.a.events.emit('vehicle.exiting', { vehicle: car.id, actor: actor.id }); return { ok: true, msg: 'Get out' };
  }
  seatPose(car, actor) { const s = car.anchor('seat'); actor.pos.copy(s); actor.yaw = actor.prevYaw = car.yaw(); actor.prev.copy(actor.pos); actor.vel.set(0, 0, 0); actor.poseOverride = actor.poseOverride || { act: 'sit', t: 1, hold: true }; actor.poseOverride.t = 1; if (this.a.phys.ready) this.a.phys.teleport(actor); }
  face(actor, x, z) { actor.yaw = Math.atan2(x - actor.pos.x, z - actor.pos.z); actor.prevYaw = actor.yaw; }
  tick(dt) {
    const A = this.a, s = this.s;
    if (!s) { const c = A.driving; if (c && c.driver) this.seatPose(c, c.driver); return; }
    const { actor, car } = s;
    if (s.phase === 'walk') {   // to the point beside the driver's door
      s.t = Math.min(1, s.t + dt / 0.5); const door = car.anchor('exitD'); V.copy(s.from).lerp(door, ease(s.t)); actor.pos.copy(V); actor.prev.copy(V); actor.speed = 2.2 * (1 - s.t); this.face(actor, car.cp.x, car.cp.z); if (A.phys.ready) A.phys.teleport(actor);
      if (s.t >= 1) { s.phase = 'in'; s.t = 0; s.from = actor.pos.clone(); actor.poseOverride = { act: 'sit', t: 0, hold: true }; }
    } else if (s.phase === 'in') {   // over the sill and into the seat
      s.t = Math.min(1, s.t + dt / 0.55); const seat = car.anchor('seat'); V.copy(s.from).lerp(seat, ease(s.t)); V.y += Math.sin(s.t * Math.PI) * 0.18; actor.pos.copy(V); actor.prev.copy(V); actor.poseOverride.t = ease(s.t); actor.yaw = actor.prevYaw = Math.atan2(Math.sin(car.yaw() * s.t + actor.yaw * (1 - s.t)), Math.cos(car.yaw() * s.t + actor.yaw * (1 - s.t))); if (A.phys.ready) A.phys.teleport(actor);
      if (s.t >= 1) { s.phase = 'shut'; s.t = 0; car.model.setDoor(0, false); }
    } else if (s.phase === 'shut') {
      this.seatPose(car, actor); s.t += dt / 0.3;
      if (s.t >= 1) { this.s = null; car.driven = true; car.input.hb = 0; if (s.p) { A.driving = car; A.session.enter('vehicle'); A.rig.tDist = 8.5; A.rig.tPitch = 0.3; A.ui.say('W/S drive · A/D steer · Space handbrake · F exit', 4000); } A.events.emit('vehicle.entered', { vehicle: car.id, actor: actor.id, entity: car.fromEntity }); }
    } else if (s.phase === 'open') {
      this.seatPose(car, actor); s.t += dt / 0.25; if (s.t >= 1) { s.phase = 'out'; s.t = 0; s.from = actor.pos.clone(); }
    } else if (s.phase === 'out') {
      s.t = Math.min(1, s.t + dt / 0.55); V.copy(s.from).lerp(V.set(s.to.x, s.to.y, s.to.z), ease(s.t)); V.y += Math.sin(s.t * Math.PI) * 0.18; actor.pos.copy(V); actor.prev.copy(V); actor.poseOverride.t = 1 - ease(s.t); if (A.phys.ready) A.phys.teleport(actor);
      if (s.t >= 1) { s.phase = 'close'; s.t = 0; car.model.setDoor(s.to.name === 'exitP' ? 1 : 0, false); }
    } else if (s.phase === 'close') {
      s.t += dt / 0.3; if (s.t >= 1) {
        this.s = null; car.driver = null; car.input.hb = 0; if (A.session.is('vehicle')) A.session.leave('vehicle'); this.release(actor); actor.yaw = actor.prevYaw = s.to.yaw; actor.pos.set(s.to.x, s.to.y, s.to.z); actor.prev.copy(actor.pos); actor.vel.set(0, 0, 0); if (A.phys.ready) A.phys.teleport(actor);
        if (s.p) { A.rig.tDist = 5.2; A.rig.tPitch = 0.26; } A.events.emit('vehicle.exited', { vehicle: car.id, actor: actor.id, entity: car.fromEntity });
      }
    }
  }
  dispose() { const s = this.s; if (s) { this.release(s.actor); s.car.driver = null; } const A = this.a, c = A.driving; if (c && c.driver) { this.release(c.driver); c.driver = null; } this.s = null; }
}
