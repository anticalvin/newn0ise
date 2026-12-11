// On-foot fighting in the streamed world (South Africa): fists and a pistol, built on Core's shared pieces instead of a second combat system.
// Punches use the character's own jab / cross / hook action overlays (src/core/character.js ACTIONS) and the same timings as the Core brawler (ATTACKS);
// the pistol uses the shared weapon table (weapondata.js) and the one Arsenal state machine (magazine, reserve, reload). Targets are the living-world
// pedestrians and cars (sim.js): a hit pedestrian falls and gets up, people near a fight or a shot panic and run, a shot car stops, then speeds off.
// Controls (on foot): 1 fists, 2 pistol, J or a left click to punch / fire, hold the right mouse button to aim (pistol), R to reload.
import * as THREE from 'three';
import { Arsenal } from '../../../src/core/arsenal.js';
import { ALL_WEAPON_STATS } from '../../../src/core/weapondata.js';
import { ATTACKS } from '../../../src/core/actor.js';
import { poseWeapon } from '../../../src/core/weaponpose.js';

const COMBO = ['jab', 'cross', 'hook'];
const def = id => { const w = ALL_WEAPON_STATS[id]; return w ? { ...w, cooldown: 1 / w.rps } : null; };

export class Brawl {
  constructor(world) {
    this.w = world; this.weapon = 'fists'; this.act = null; this.actT = 0; this.combo = 0; this.comboT = 0; this.hitDone = false; this.aiming = false; this.recoil = 0; this.stance = 0;
    this.arsenal = new Arsenal(def, (t, d) => this.w.a?.events?.emit?.(t, d)); this.arsenal.give('pistol');
    this.stats = { punches: 0, shots: 0, hits: 0, knockdowns: 0 };
    // effects: tracers and impact sparks in one pool each, flash as a short point light
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 8), 3)); this.tracerGeo = tg;
    this.tracers = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.9 })); this.tracers.frustumCulled = false; this.tracerLife = new Float32Array(8); this.tn = 0;
    this.sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 96), 3)), new THREE.PointsMaterial({ color: 0xffc070, size: 0.12, transparent: true })); this.sparks.frustumCulled = false;
    this.sv = new Float32Array(3 * 96); this.sl = new Float32Array(96); this.sn = 0;
    this.flash = new THREE.PointLight(0xffc27a, 0, 9, 2); this.fx = new THREE.Group(); this.fx.name = 'brawl-fx'; this.fx.add(this.tracers, this.sparks, this.flash);
    this.cam = new THREE.Vector3(); this.dir = new THREE.Vector3();
  }
  attach(scene) { scene.add(this.fx); this.bindInput(); }
  bindInput() {
    if (this.bound) return; this.bound = true; let down = null;
    const ok = () => this.w.active && this.w.ready && !this.w.driving && !this.w.god && !this.w.ui_blocked && this.w.mode !== 'edit';
    addEventListener('keydown', e => {
      if (!ok() || e.repeat || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; const k = e.key.toLowerCase();
      const hit = k === '1' || k === '2' || k === 'j' || (k === 'r' && this.weapon === 'pistol'); if (!hit) return; e.preventDefault(); e.stopImmediatePropagation();   // 1/2 would otherwise pick an editor tool
      if (k === '1') this.equip('fists'); else if (k === '2') this.equip('pistol'); else if (k === 'j') this.trigger(); else this.arsenal.reload();
    }, true);
    addEventListener('pointerdown', e => { if (!ok() || e.target.tagName !== 'CANVAS') return; if (e.button === 2) { this.aiming = this.weapon === 'pistol'; return; } if (e.button === 0) down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    addEventListener('pointerup', e => { if (e.button === 2) this.aiming = false; if (e.button !== 0 || !down) return; const d = down; down = null; if (!ok()) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7 && performance.now() - d.t < 320) this.trigger(); });   // a click, not a camera drag
    addEventListener('contextmenu', e => { if (this.w.active && e.target.tagName === 'CANVAS') e.preventDefault(); });
  }
  equip(id) {
    if (id === this.weapon) return; this.weapon = id; this.act = null;
    const ch = this.w.a?.character; if (ch && ch.setGun) ch.setGun(id === 'pistol' ? 'pistol' : null);
    if (id === 'pistol') this.arsenal.equip('pistol'); else this.arsenal.equip(null);
    this.w.say(id === 'pistol' ? 'Pistol · click or J to fire · hold right mouse to aim · R reload · 1 for fists' : 'Fists · click or J to punch (jab, cross, hook) · 2 for the pistol', 3200);
  }
  trigger() { if (this.weapon === 'pistol') this.fire(); else this.punch(); }
  /* nearest pedestrian (sim actor) within r metres, inside a cone of `cos` around yaw */
  target(r, cos, yaw) {
    const p = this.w.walker, fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = 1e9;
    for (const a of this.w.sim.actors.values()) { if (a.kind !== 'ped' || a.tier !== 'near' || a.down > this.w.sim.time) continue; const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz); if (d > r || d < 1e-3) continue; if ((dx * fx + dz * fz) / d < cos) continue; if (d < bd) { bd = d; best = a; } }
    return best;
  }
  camYaw() { const c = this.w.a.camera; c.getWorldDirection(this.dir); return Math.atan2(this.dir.x, this.dir.z); }
  punch() {
    if (this.act && this.actT < ATTACKS[this.act].cancel) return;               // too early to chain
    this.combo = this.comboT > 0 ? (this.combo + 1) % COMBO.length : 0; this.act = COMBO[this.combo]; this.actT = 0; this.hitDone = false; this.comboT = 0.75; this.stance = 2.5;
    const tg = this.target(3.2, 0.2, this.camYaw()) || this.target(2.2, -0.5, this.w.walker.yaw), p = this.w.walker;
    p.yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : this.camYaw(); this.lock = tg; this.stats.punches++;
  }
  fire() {
    const r = this.arsenal.fire(); if (r === 'empty') { this.w.say(this.arsenal.state && this.arsenal.state.reserve > 0 ? 'Reloading…' : 'Out of ammo', 1200); return; } if (r !== 'fired') return;
    const W = this.w, cam = W.a.camera, p = W.walker; cam.getWorldDirection(this.dir); const d = this.dir.clone(), sp = def('pistol').spread * (this.aiming ? 0.4 : 1.6);
    d.x += (Math.random() - 0.5) * sp * 2; d.y += (Math.random() - 0.5) * sp * 2; d.normalize();
    p.yaw = Math.atan2(d.x, d.z); this.stance = 2; this.recoil = 1; this.stats.shots++;
    // trace from the camera (so you hit what the reticle covers), in region metres; start past the player
    const ox = W.origin.x, oz = W.origin.z, o = new THREE.Vector3(cam.position.x + ox, cam.position.y, cam.position.z + oz), start = Math.max(1, cam.position.distanceTo(new THREE.Vector3(p.x - ox, p.y + 1.4, p.z - oz)) - 0.5);
    let hit = null, hp = null;
    for (let s = start; s < def('pistol').range; s += 0.5) {
      const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s;
      for (const a of W.sim.actors.values()) { if (a.tier !== 'near' || a.dead) continue; const g = W.heightAt(a.x, a.z), rr = a.kind === 'car' ? 2.0 : 0.42, top = a.kind === 'car' ? 1.5 : (a.down > W.sim.time ? 0.45 : 1.8); if (y < g || y > g + top) continue; if (Math.hypot(x - a.x, z - a.z) < rr) { hit = a; break; } }
      if (hit) { hp = [x, y, z]; break; }
      if (y <= W.heightAt(x, z)) { hp = [x, W.heightAt(x, z) + 0.05, z]; break; }
      const b = W.bi && W.bi.inside(x, z); if (b && y < W.heightAt(x, z) + (b.b.h || 10)) { hp = [x, y, z]; break; }
    }
    const end = hp || [o.x + d.x * 120, o.y + d.y * 120, o.z + d.z * 120], ch = W.a.character, mz = new THREE.Vector3();
    if (ch && ch.gun && ch.muzzleWorld) ch.muzzleWorld(mz); else mz.set(p.x - ox, p.y + 1.4, p.z - oz);
    this.tracer(mz, new THREE.Vector3(end[0] - ox, end[1], end[2] - oz)); this.flash.position.copy(mz); this.flash.intensity = 6;
    if (hp) this.spark(hp[0] - ox, hp[1], hp[2] - oz, hit && hit.kind === 'ped' ? 0xb0322a : 0xffc070);
    if (hit) { this.stats.hits++; if (hit.kind === 'ped') this.shotPed(hit, hp[1] - W.heightAt(hit.x, hit.z), Math.atan2(d.x, d.z)); else { hit.stopT = W.sim.time + 2.5; hit.panic = W.sim.time + 14; } }
    this.panic(p.x, p.z, 45);
    W.a.camera.userData.shake = (W.a.camera.userData.shake || 0) + 0.15;
  }
  /* Hit points, knock-back and knock-downs for pedestrians. Everyone starts with 100. Every hit shoves the person back along the line of the blow (a.vx / a.vz, applied and decayed in sim.js);
     a critical spot (head, or the legs below the knee) usually drops them, a body hit rarely does, and a person who is already hurt drops more easily. A person with life left gets up after a few
     seconds (sim.js eases the get-up over the last 0.6 s); at 0 they stay down. */
  hurt(a, o) {
    const S = this.w.sim, T = S.time; if (a.dead) return; a.hp = (a.hp ?? 100) - o.dmg;
    const nx = Math.sin(o.yaw), nz = Math.cos(o.yaw); a.vx = (a.vx || 0) + nx * o.push; a.vz = (a.vz || 0) + nz * o.push; a.hitAt = T;
    a.panic = Math.max(a.panic || 0, T + 12 + Math.random() * 6);
    if (a.hp <= 0) { a.hp = 0; a.dead = true; this.fall(a, o.yaw, 1e9); this.stats.kills = (this.stats.kills || 0) + 1; if (o.crit) this.w.say('Down for good', 1500); return; }
    const weak = a.hp < 30 ? 0.35 : 0;                                    // badly hurt people go down easier
    if (a.down > T) { a.down = Math.max(a.down, T + 2.5 + Math.random() * 2); return; }   // already on the ground: the blow keeps them there a little longer
    if (Math.random() < Math.min(1, o.fell + weak)) { this.fall(a, o.yaw, 3.5 + Math.random() * 3 + (o.crit ? 1.5 : 0)); if (o.crit) this.w.say('Critical hit', 1000); }
    else { a.stopT = T + 0.6; a.yaw = Math.atan2(-nx, -nz); }                 // staggers, turns to face you
  }
  fall(a, fromYaw, secs) { const T = this.w.sim.time; a.downAt = T; a.down = T + secs; a.fallDir = Math.cos(fromYaw - a.yaw) > 0 ? -1 : 1; this.stats.knockdowns++; }
  /* a bullet at height h (metres above the ground): head and knees are the critical spots */
  shotPed(a, h, yaw) {
    const head = h >= 1.48, leg = h < 0.5, crit = head || leg;
    this.hurt(a, { dmg: head ? 65 : leg ? 16 : 26, push: head ? 9 : 6, fell: head ? 0.9 : leg ? 0.75 : 0.12, crit, yaw });
  }
  /* fists: jab, cross, hook. The hook is the heavy one. */
  punched(a, combo, yaw) {
    const k = [{ dmg: 8, push: 4.2, fell: 0.05 }, { dmg: 12, push: 7, fell: 0.15 }, { dmg: 18, push: 11, fell: 0.4, crit: true }][combo];
    this.hurt(a, { ...k, crit: !!k.crit, yaw });
  }
  panic(x, z, r) { const T = this.w.sim.time; for (const a of this.w.sim.actors.values()) { if (a.tier !== 'near' && a.tier !== 'medium') continue; if (Math.hypot(a.x - x, a.z - z) < r) { a.panic = Math.max(a.panic || 0, T + 10 + Math.random() * 6); if (a.kind === 'ped' && Math.random() < 0.5) a.dir = -a.dir; } } }
  tracer(a, b) { const i = this.tn++ % 8, P = this.tracerGeo.attributes.position; P.setXYZ(i * 2, a.x, a.y, a.z); P.setXYZ(i * 2 + 1, b.x, b.y, b.z); P.needsUpdate = true; this.tracerLife[i] = 0.06; }
  spark(x, y, z, col) { this.sparks.material.color.setHex(col); for (let k = 0; k < 10; k++) { const i = this.sn++ % 96; this.sv.set([(Math.random() - 0.5) * 5, Math.random() * 4, (Math.random() - 0.5) * 5], i * 3); this.sparks.geometry.attributes.position.setXYZ(i, x, y, z); this.sl[i] = 0.35; } }
  /* per frame, after the walker moved */
  update(dt) {
    const W = this.w; this.arsenal.step(dt); this.comboT = Math.max(0, this.comboT - dt); this.stance = Math.max(0, this.stance - dt); this.recoil = Math.max(0, this.recoil - dt * 6);
    if (this.flash.intensity > 0) this.flash.intensity = Math.max(0, this.flash.intensity - dt * 90);
    if (this.act) {
      const A = ATTACKS[this.act]; this.actT += dt;
      if (this.lock && this.actT < 0.12) { const p = W.walker, dx = this.lock.x - p.x, dz = this.lock.z - p.z, d = Math.hypot(dx, dz); if (d > A.reach * 0.8) { const step = Math.min(d - A.reach * 0.7, A.lunge * dt); p.x += dx / d * step; p.z += dz / d * step; } }
      if (!this.hitDone && this.actT >= A.hit[0]) { this.hitDone = true; const p = W.walker, tg = this.target(A.reach + 0.6, 0.35, p.yaw);
        if (tg) { this.stats.hits++; this.punched(tg, this.combo, p.yaw);
          const ox = W.origin.x, oz = W.origin.z; this.spark(tg.x - ox, W.heightAt(tg.x, tg.z) + 1.5, tg.z - oz, 0xfff0d0); W.a.camera.userData.shake = (W.a.camera.userData.shake || 0) + A.trauma; this.panic(p.x, p.z, 20); } }
      if (this.actT >= A.dur) this.act = null;
    }
    for (let i = 0; i < 8; i++) if (this.tracerLife[i] > 0) { this.tracerLife[i] -= dt; if (this.tracerLife[i] <= 0) { const P = this.tracerGeo.attributes.position; P.setXYZ(i * 2, 0, -9999, 0); P.setXYZ(i * 2 + 1, 0, -9999, 0); P.needsUpdate = true; } }
    const SP = this.sparks.geometry.attributes.position; let live = false;
    for (let i = 0; i < 96; i++) if (this.sl[i] > 0) { live = true; this.sl[i] -= dt; this.sv[i * 3 + 1] -= 14 * dt; SP.setXYZ(i, SP.getX(i) + this.sv[i * 3] * dt, SP.getY(i) + this.sv[i * 3 + 1] * dt, SP.getZ(i) + this.sv[i * 3 + 2] * dt); if (this.sl[i] <= 0) SP.setXYZ(i, 0, -9999, 0); }
    if (live) SP.needsUpdate = true;
    const sh = W.a.camera.userData.shake || 0; if (sh > 0.001) { const c = W.a.camera; c.position.x += (Math.random() - 0.5) * sh * 0.4; c.position.y += (Math.random() - 0.5) * sh * 0.4; c.userData.shake = sh * Math.exp(-9 * dt); }
  }
  /* the character state: a plain speed number when idle (the old call), otherwise the action / stance / aim state */
  charState(w) {
    if (!this.act && !this.stance && this.weapon === 'fists') return w.speed;
    return { speed: w.speed, vf: w.speed, vs: 0, onGround: w.onGround, vy: w.vy || 0, depth: 0, leanF: 0, leanR: 0, stance: this.weapon === 'fists' && this.stance > 0 ? 1 : 0, act: this.act, actT: this.actT, actHold: false, blocking: false, landT: 0,
      weaponPose: this.weapon === 'pistol' && (this.aiming || this.stance > 0) ? { mode: this.recoil > 0.2 ? 'fire' : this.arsenal.reloading ? 'reload' : 'aim', direction: this.w.a.camera.getWorldDirection(new THREE.Vector3()), recoil: this.recoil, reload: this.arsenal.reloading ? 1 : 0 } : null };
  }
  poseAfter(dt, st) { const ch = this.w.a.character; if (ch && ch.gun && typeof st === 'object') poseWeapon(ch, dt, st); }
  hud() { if (this.weapon !== 'pistol') return 'Fists'; const s = this.arsenal.state; return s ? `Pistol ${s.mag}/${s.reserve}${this.arsenal.reloading ? ' · reloading' : ''}` : 'Pistol'; }
  holster() { if (this.weapon !== 'fists') { this.weapon = 'fists'; this.arsenal.equip(null); const ch = this.w.a?.character; if (ch && ch.setGun) ch.setGun(null); } this.act = null; this.aiming = false; }
}
