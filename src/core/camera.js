import {cameraFirst} from './perspective.js';
import {playerMovement} from './movement-profile.js';
// Camera rig: critically damped follow with look-ahead, smoothed look input, soft lock-on framing, terrain-aware boom, speed FOV, and trauma shake.
import * as THREE from 'three';
import { TUNE } from './tune.js';
import { clamp } from './util.js';

const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function damp(cur, vel, tgt, st, dt) { const om = 2 / st, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = cur - tgt, tp = (vel.v + om * ch) * dt; vel.v = (vel.v - om * tp) * ex; return tgt + (ch + tp) * ex; }

export class CamRig {
  // The rig works ON the shared app.cam object ({yaw, pitch, dist, target}) that the editor, shooter, geo world and tests also read and write.
  // yaw/pitch/dist hold the smoothed values; tYaw/tPitch/tDist are the targets. If anything else writes yaw/pitch/dist directly, the rig adopts the write as both.
  constructor(app) {
    this.a = app; this.c = app.cam; this.tYaw = this.c.yaw; this.tPitch = this.c.pitch; this.tDist = this.c.dist; this.f = new THREE.Vector3(); this.f.copy(this.c.target); this.vx = { v: 0 }; this.vy = { v: 0 }; this.vz = { v: 0 };
    this.shoulderOffset = 0; this.dip = 0; this.dipV = 0; this.pull = 0; this.boom = new THREE.Vector3();
    this.trauma = 0; this.kp = 0; this.kv = 0; this.t = 0; this.fov = TUNE.fov; this.eff = this.c.dist; this.lookIdle = 9; this.ahead = new THREE.Vector3(); this.w = { yaw: this.c.yaw, pitch: this.c.pitch, dist: this.c.dist };
  }
  get yaw() { return this.c.yaw; } set yaw(v) { this.c.yaw = v; } get pitch() { return this.c.pitch; } set pitch(v) { this.c.pitch = v; } get dist() { return this.c.dist; } set dist(v) { this.c.dist = v; } get target() { return this.c.target; }
  adopt() { const c = this.c, w = this.w; if (c.yaw !== w.yaw) { this.tYaw = c.yaw; } if (c.pitch !== w.pitch) { this.tPitch = c.pitch; } if (c.dist !== w.dist) { this.tDist = c.dist; this.eff = Math.min(this.eff, c.dist); } }
  commit() { const c = this.c; this.w.yaw = c.yaw; this.w.pitch = c.pitch; this.w.dist = c.dist; }
  pLo() { if(cameraFirst(this.a))return -1.45;const v = this.a.aimv; return v && v.armed() && v.owner() && v.view === 'tp' ? -0.55 : 0.03; }   // armed third person may look above the horizon (the boom sits below the focus)
  orbit(dx, dy) { this.tYaw -= dx * 0.005; this.tPitch = clamp(this.tPitch + dy * 0.005, this.pLo(), 1.45); this.lookIdle = 0; }
  look(dyaw, dpitch) { this.tYaw -= dyaw; this.tPitch = clamp(this.tPitch + dpitch, this.pLo(), 1.45); this.lookIdle = 0; }
  zoom(f, lo, hi) { this.tDist = clamp(this.tDist * f, lo, hi); }
  // gun kick: a small pitch impulse on a critically damped spring (about 1 degree for a shotgun, then it settles in ~0.25 s): the view answers a shot without shaking or rolling
  kickView(rad) { this.kv += Math.min(0.03, rad) * 49; }
  // a landing pushes the view down and lets it rise again (a spring, so two quick landings add up instead of restarting)
  land(v) { this.dipV -= clamp((v - 3) * 0.16, 0, 1.7) * playerMovement(this.a.player).shake; }
  addTrauma(v) { this.trauma = Math.min(1, this.trauma + v); }
  setView(yaw, pitch, dist) { this.yaw = this.tYaw = yaw; this.tPitch = this.pitch = pitch; this.tDist = this.dist = this.eff = dist; this.commit(); }
  snap() { this.f.copy(this.target); this.vx.v = this.vy.v = this.vz.v = 0; }
  update(dt, c) {
    const A = this.a, cam = A.camera, move=c.explore?playerMovement(A.player):TUNE; this.t += dt; this.lookIdle += dt; this.adopt();
    // targets
    if (c.explore && !c.viewLock) {
      if (c.lock) { const dx = c.lock.x - c.player.x, dz = c.lock.z - c.player.z, d = Math.hypot(dx, dz) || 1; const want = Math.atan2(-dx, -dz); this.tYaw += wrap(want - this.tYaw) * (1 - Math.exp(-3.5 * dt)); this.tPitch += (0.3 + Math.min(0.15, d * 0.01) - this.tPitch) * (1 - Math.exp(-2 * dt)); this.tDist += (clamp(5.6 + d * 0.28, 5.2, 9) - this.tDist) * (1 - Math.exp(-2 * dt)); }
      else if (this.lookIdle > 1.1 && c.speed > 2.2 && !c.combat) { const want = Math.atan2(-c.vel.x, -c.vel.z), diff = wrap(want - this.tYaw), w = sstep((Math.cos(diff) + 0.1) / 0.6) * sstep((this.lookIdle - 1.1) / 0.8); this.tYaw += diff * w * Math.min(1, dt * (0.7 + 0.14 * Math.min(6, c.speed))); }   // eases in, so the view never snatches when the mouse rests
    }
    if (this.tPitch < 0.03 && this.pLo() > 0) this.tPitch += (0.03 - this.tPitch) * (1 - Math.exp(-6 * dt));   // holstered: ease back above the horizon
    this.yaw += wrap(this.tYaw - this.yaw) * (1 - Math.exp(-move.camRot * dt)); this.pitch += (this.tPitch - this.pitch) * (1 - Math.exp(-move.camRot * dt)); this.dist += (this.tDist - this.dist) * (1 - Math.exp(-move.camZoom * dt));
    // focus: critically damped, vertical slower so stairs and hops don't jolt the view
    const la = c.explore ? 0.14 : 0; this.ahead.set(clamp(c.vel.x * la, -1.2, 1.2), 0, clamp(c.vel.z * la, -1.2, 1.2));
    const fx = this.target.x + this.ahead.x, fy = this.target.y, fz = this.target.z + this.ahead.z, st = c.explore ? move.camFollow : 0.06;
    this.f.x = damp(this.f.x, this.vx, fx, st, dt); this.f.z = damp(this.f.z, this.vz, fz, st, dt); this.f.y = damp(this.f.y, this.vy, fy, c.explore ? move.camFollowY : 0.08, dt);
    { const h = Math.min(dt, 0.05); this.dipV += (-170 * this.dip - 19 * this.dipV) * h; this.dip = clamp(this.dip + this.dipV * h, -0.22, 0.08); if (!c.explore) this.dip = this.dipV = 0; }
    this.pull += ((c.explore && !c.lock ? 0.7 * sstep((c.speed - 4.2) / 2) : 0) - this.pull) * (1 - Math.exp(-2.6 * dt));   // a sprint opens the frame a little
    // boom with terrain check (shrinks instantly, grows back slowly)
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), dx = Math.sin(this.yaw) * cp, dz = Math.cos(this.yaw) * cp; const aw = c.explore && A.aimv ? A.aimv.sh : 0, full = this.dist + this.pull, dd = full + (Math.min(full, 2.4) - full) * aw; let allow = dd;   // over-the-shoulder pulls the boom in
    for (let i = 1; i <= 8; i++) { const t = i / 8 * dd, x = this.f.x + dx * t, z = this.f.z + dz * t, y = this.f.y + sp * t, floor = Math.max(A.terrain.hAt(x, z), c.explore ? A.water.level : -99) + 0.4; if (y < floor) { allow = Math.max(1.2, t - dd / 8); break; } }
    const aim = A.aimv;
    const armed = c.explore && aim?.view === 'tp' && aim.armed() && aim.owner();
    const portrait = Math.min(1, cam.aspect / .8);
    const side = armed ? aim.shoulder * (.31 * (1 - aw) + .225 * aw) * portrait : 0;   // while aiming, near the middle of the frame but with the shoulder just clear of the centred ray
    this.shoulderOffset += (side - this.shoulderOffset) * (1 - Math.exp(-12 * dt));
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const sx = rx * this.shoulderOffset, sz = rz * this.shoulderOffset, sy = .22 * aw;
    this.boom.set(dx * dd + sx, sp * dd + sy, dz * dd + sz);
    if (c.explore && A.phys?.ready && dd > 0) allow = Math.min(allow, dd * A.phys.cameraClearance(this.f, this.boom));
    this.eff = allow < this.eff ? allow : this.eff + (allow - this.eff) * (1 - Math.exp(-5 * dt));
    const clear = dd > 0 ? this.eff / dd : 0;
    cam.position.copy(this.f).addScaledVector(this.boom, clear);
    const floor = Math.max(A.terrain.hAt(cam.position.x, cam.position.z), c.explore ? A.water.level : -99) + .45;
    cam.position.y = Math.max(cam.position.y + this.dip, floor);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const s = this.trauma * this.trauma * move.shake, t = this.t;
    if (s > .0005) {
      cam.position.x += Math.sin(t * 53) * s * .14;
      cam.position.y += Math.sin(t * 61 + 1) * s * .12;
      cam.position.z += Math.sin(t * 47 + 2) * s * .14;
    }
    cam.up.set(0, 1, 0);
    cam.lookAt(this.f.x + sx * clear - dx * .15, this.f.y + this.dip * .75 + sy * clear - sp * .15, this.f.z + sz * clear - dz * .15);
    if (s > .0005) cam.rotateZ(Math.sin(t * 39) * s * .04);
    { const w = 18, h = Math.min(dt, 0.05); this.kv += (-w * w * this.kp - 2 * w * this.kv) * h; this.kp = clamp(this.kp + this.kv * h, -0.06, 0.06); if (Math.abs(this.kp) + Math.abs(this.kv) < 1e-5) this.kp = this.kv = 0; if (this.kp) cam.rotateX(this.kp); }
    // FOV: wider when fast / dodging, tighter on heavy impacts
    const tf = move.fov + 6 * sstep((c.speed - 3) / 3) + (c.dodge ? 5 : 0) - this.trauma * 2.5 - 7 * aw; this.fov += (tf - this.fov) * (1 - Math.exp(-6 * dt)); if (!(A.shooter && A.shooter.active) && !(A.worldModes && A.worldModes.photo.on) && Math.abs(cam.fov - this.fov) > 0.02) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    this.commit();
  }
}
