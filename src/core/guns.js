import { magazine } from './combat-readout.js';
import { shotOffset, cone } from './shot-pattern.js';
// Hitscan weapons for the third-person player: pistol, rifle, shotgun. Shots are traced from the camera through the cursor/reticle (so you hit what you aim at),
// tested against fighters (stacked spheres) and the Rapier world (blocks, props, cars). Fighters take real hit reactions; dynamic bodies get an impulse.
import * as THREE from 'three';
import { clamp } from './util.js';
import { WEAPON_STATS, ALL_WEAPON_STATS } from './weapondata.js';
import { Arsenal } from './arsenal.js';
import { stream } from './rng.js';
const RND = stream('core/guns');

// view-specific tuning only (camera kick, physics impulse); the shared stats come from weapondata.js
const VIEW = { pistol: { kick: 0.1, imp: 14 }, rifle: { kick: 0.07, imp: 10 }, shotgun: { kick: 0.35, imp: 8 }, machete: { kick: 0.05, imp: 18 } };
export const GUNS = Object.fromEntries(Object.entries(WEAPON_STATS).map(([k, w]) => [k, { ...w, ...VIEW[k], rate: 1 / w.rps }]));
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

import { buildGun } from '../../projects/templates/horde/gunmodel.js';
import { loadGun, makeGun, preloadGuns, SPECS, MODEL_OF } from './gunmodels.js';
import { sample as reloadSample } from './weaponanim.js';
const HORDE_MODEL = { repeater: 'rifle' };
export class Guns {
  constructor(app) {
    this.a = app; this.arsenal = new Arsenal(k => GUNS[k] ? { mag: GUNS[k].mag, reserve: GUNS[k].reserve, reload: GUNS[k].reload, cooldown: GUNS[k].rate, auto: GUNS[k].auto, name: GUNS[k].name, perShell: !!(ALL_WEAPON_STATS[k] && ALL_WEAPON_STATS[k].perShell), melee: !!(ALL_WEAPON_STATS[k] && ALL_WEAPON_STATS[k].melee), shellFrom: k === 'revolver' ? 0.36 : undefined, shellTo: k === 'revolver' ? 0.76 : undefined } : null, (t, d) => app.events && app.events.emit(t, d)); this.firing = false; this.fireEdge = false; this.tracers = []; this.recoil = 0;
    const el = this.el = document.createElement('div'); el.id = 'ammo'; el.innerHTML = '<b></b><span></span><i></i>'; document.getElementById('ui').appendChild(el);
    const ch = this.cross = document.createElement('div'); ch.id = 'cross'; document.getElementById('ui').appendChild(ch);
    for (let i = 0; i < 10; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, depthWrite: false, fog: false })); l.frustumCulled = false; l.visible = false; app.scene.add(l); this.tracers.push({ l, t: 0 }); }
    this.hud(); preloadGuns();   // seven small glTFs (about 0.5 MB); Horde and the pickups read the same cache
  }
  // the weapon state lives in the Arsenal; these keep the old names for callers
  get state() { return this.arsenal.state; }
  get inv() { return this.arsenal.ammo; } set inv(v) { this.arsenal.ammo = v; }
  get cur() { return this.arsenal.cur; } set cur(v) { this.arsenal.cur = v; }
  get cd() { return this.arsenal.cd; } set cd(v) { this.arsenal.cd = v; }
  get reloadT() { return this.arsenal.reloadT; } set reloadT(v) { this.arsenal.reloadT = v; }
  reset() { this.arsenal.reset(); this.firing = false; this.fireEdge = false; this.want = 0; this.recoil = 0; this.sync(); }
  give(kind) { const fresh = this.arsenal.give(kind); this.sync(); this.hud(); return fresh; }
  addAmmo(n) { this.arsenal.addAmmo(n); this.hud(); }
  equip(kind) { if (kind && !this.inv[kind]) return; if (kind === this.cur) kind = null; this.arsenal.equip(kind); this.sync(); this.hud(); this.a.fx.play('click', 0.8); }
  sync() {
    this.bloom = 0;
    const P = this.a.player; if (P) { P.character.setGun(this.cur); if (!this.cur) P.aim = false; }
    // the held weapon is a real model (gunmodels.js, CC0 glTF), the same one the first-person view holds; the procedural Horde model is the fallback if it cannot load
    const kind = this.cur; if (!P || !kind) return; const gun = P.character.gun; if (!gun) return; if (gun.userData.model === kind) return; gun.userData.model = kind;
    loadGun(kind).then(() => { if (this.cur !== kind || !P.character.gun || P.character.gun !== gun) return; const rig = makeGun(kind); if (rig) { P.character.setGunRig(rig); return; }
      try { const id = HORDE_MODEL[kind] || kind, m = buildGun(id); P.character.setGunModel(m.group, Math.max(0.26, (m.len || 0.3) * 1.1), -1); } catch (e) { /* the stand-in stays */ } });
  }
  reload() { if (this.arsenal.reload()) { this._rp = 0; this.hud(); } }
  // style of the held weapon's reload choreography (weaponanim.js) and the support-hand sample for the pose
  reloadStyle() { const s = SPECS[MODEL_OF[this.cur] || this.cur]; return s ? s.style : 'mag'; }
  reloadSample() { const s = this.state, d = this.cur && GUNS[this.cur]; if (!s || !d) return null; const need = Math.min(d.mag - s.mag, s.reserve); return reloadSample(this.reloadStyle(), this.arsenal.reloadProgress, { need: need || 4 }); }
  hud() { const s = this.cur && this.inv[this.cur]; this.el.style.opacity = this.cur ? 1 : 0; if (s) {
    magazine(this.el, s, GUNS[this.cur].mag, this.arsenal);
    this.el.children[0].textContent = s.mag + this.arsenal.shellsIn(); this.el.children[1].textContent = '/ ' + (s.reserve - this.arsenal.shellsIn()); this.el.children[2].textContent = this.reloadT > 0 ? 'Reloading' : !s.mag && !s.reserve ? 'Empty' : GUNS[this.cur].name; } }
  fire() {
    const A = this.a, P = A.player, s = this.cur && this.inv[this.cur], g = this.cur && GUNS[this.cur]; if (this.reloadT > 0 && s && ALL_WEAPON_STATS[this.cur] && ALL_WEAPON_STATS[this.cur].perShell && this.arsenal.shellsIn() > 0) { this.arsenal.cancelReload(); this._rp = 0; this.hud(); }   // the trigger interrupts a part-loaded per-shell reload and keeps the shells already in
    if (!A.phys.ready || !s || this.cd > 0 || this.reloadT > 0 || !P.alive || P.state !== 'free' || (A.aimv && A.aimv.blocked)) return;   // a wall in front of the item: refuse and show it (aimview.js)
    const r = this.arsenal.fire(); if (r === 'empty') { this.want = 0; A.fx.play('empty', 1); this.hud(); return; } if (r !== 'fired') return; this.want = 0;
    A.fx.play(this.cur, 1, P.pos); if (A.aimv) A.aimv.spread = Math.min(12, A.aimv.spread + 5); this.hud();
    const spread = cone(g.spread, g.spread * (this.bloom || 0), P.aim ? 1 : 0, P.onGround, P.speed, P.crouching);
    this.bloom = Math.min(1.4, (this.bloom || 0) + .52);
    this.recoil = 1; this.up = 0.9;   // the arms stay up a moment after a shot: no drop and re-raise between shots
    const { o, d: d0 } = A.aimv.solve(g.range, true);
    const muzzle = P.character.muzzleWorld(new THREE.Vector3());
    A.fx.spark(muzzle.x, muzzle.y, muzzle.z, Math.sin(P.ryaw), Math.cos(P.ryaw), 6, [1, 0.85, 0.45], 5);
    const phase = RND() * Math.PI * 2;
    const right = new THREE.Vector3().setFromMatrixColumn(A.camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(A.camera.matrixWorld, 1);
    for (let i = 0; i < g.pellets; i++) {
      const [x, y] = shotOffset(i, g.pellets, phase, RND);
      const d = d0.clone().addScaledVector(right, x * spread).addScaledVector(up, y * spread).normalize();
      this.shoot(o, d, g, muzzle, P);
    }
    A.rig.kickView(g.kick * 0.05);   // after the rays: the shot leaves exactly along the reticle, then the view answers it
  }
  shoot(o, d, g, muzzle, P) {
    const A = this.a, ph = A.phys; let tw = g.range, kind = null, who = null, n = null, zn = 0.95;
    const hit = ph.world.castRayAndGetNormal(new ph.R.Ray({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z }), g.range, true, ph.R.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, P.col);
    if (hit) { tw = hit.timeOfImpact; kind = 'world'; n = hit.normal; }
    for (const t of A.combat.actors) { if (t === P || !t.alive || t.hidden) continue; for (const [hy, r] of [[0.4, 0.34], [0.95, 0.38], [1.5, 0.3]]) { v1.set(t.rpos.x, t.rpos.y + hy * t.scale, t.rpos.z).sub(o); const b = v1.dot(d), c = v1.lengthSq() - (r * t.scale) ** 2, disc = b * b - c; if (disc < 0 || b < 0) continue; const tt = b - Math.sqrt(disc); if (tt > 0 && tt < tw) { tw = tt; zn = hy; kind = 'actor'; who = t; } } }
    if (A.glass) A.glass.shoot(o, d, tw, g.pellets > 1 ? 0.12 : 0.22);   // only real panes in front of whatever the bullet reaches first break (glass.js)
    const p = v2.copy(o).addScaledVector(d, tw).clone(); let end = p;
    if (kind === 'actor') { const dx = who.pos.x - P.pos.x, dz = who.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1; const head = zn > 1.2, legs = zn < 0.6; const res = who.receiveHit(P, { dmg: g.dmg * (head ? 2.5 : legs ? 0.7 : 1), kb: head ? 3 : 2.2, stun: 0.26, hs: 0.03, trauma: 0.1 }, { x: dx / l, z: dz / l }, { unblockable: true, kind: 'bullet', point: p, dir3: d, zone: head ? 'head' : legs ? (zn < 0.3 ? 'shinL' : 'legL') : 'chest', impulse: 8 + g.dmg * 2.2 });
      // location-aware reaction through the shared motion layer: head snaps back, torso jolts, a leg hit takes the footing away
      if (res==='hit' || res==='knock' || res==='armor') A.aimv?.confirmContact?.(res==='knock');
      if (res === 'dodge' || res === 'ignore') return;
      if (who.character) { const fy = Math.sin(who.yaw), fx = Math.cos(who.yaw), lx = d.x * fx - d.z * fy, lz = d.x * fy + d.z * fx; who.character.push(lx, lz, head ? 1.4 : legs ? 0.5 : 0.9, head ? 'head' : 'chest'); if (legs && who.character.motion) { who.character.motion.vx += lx * 1.6; who.character.motion.vz += lz * 1.6; } }
      if (res !== 'ignore') { A.fx.spark(p.x, p.y, p.z, d.x, d.z, 10, [1, 0.35, 0.3], 6); P.comboN = (P.comboN || 0) + 1; if (A.combat.combo) { A.combat.combo.n = P.comboN; A.combat.combo.t = 1.6; } } }
    else if (kind === 'world') { const car = hit.collider.userData && hit.collider.userData.car; if (car && A.glass && car.model && car.model.glassMeshes) { const gm = car.model.glassMeshes[0]; if (gm) { gm.updateWorldMatrix(true, false); gm.geometry.boundingBox || gm.geometry.computeBoundingBox(); if (gm.geometry.boundingBox.clone().applyMatrix4(gm.matrixWorld).expandByScalar(0.12).containsPoint(p)) A.glass.car(car, p, d, 0.6); } }
      this.surfaceFx(hit.collider.userData && hit.collider.userData.material, p, n);
      const body = hit.collider.parent(); if (body && body.isDynamic()) body.applyImpulseAtPoint({ x: d.x * g.imp, y: d.y * g.imp, z: d.z * g.imp }, { x: p.x, y: p.y, z: p.z }, true); }
    this.trace(muzzle,end);
  }
  trace(muzzle,end) {
    const tr = this.tracers.find(x => x.t <= 0) || this.tracers[0]; tr.t = 0.07; const pos = tr.l.geometry.attributes.position; pos.setXYZ(0, muzzle.x, muzzle.y, muzzle.z); pos.setXYZ(1, end.x, end.y, end.z); pos.needsUpdate = true; tr.l.visible = true; tr.l.material.opacity = 0.9;
  }
  /** Hit effect by surface material: glass only ever shatters through glass.js; everything else gets its own chips, sparks or dust. */
  surfaceFx(mat, p, n) {
    const fx = this.a.fx;
    switch (mat) {
      case 'steel': fx.spark(p.x, p.y, p.z, n.x, n.z, 12, [1, 0.85, 0.5], 6); break;
      case 'wood': fx.spark(p.x, p.y, p.z, n.x, n.z, 5, [0.75, 0.55, 0.32], 3); fx.dustPuff(p.x, p.y, p.z, 2, 0.25, [0.6, 0.45, 0.3], 0.5); break;
      case 'concrete': fx.spark(p.x, p.y, p.z, n.x, n.z, 4, [0.85, 0.85, 0.8], 3); fx.dustPuff(p.x, p.y, p.z, 3, 0.4, [0.72, 0.72, 0.7], 0.8); break;
      case 'glass': fx.spark(p.x, p.y, p.z, n.x, n.z, 3, [0.8, 0.95, 1], 3); break;
      case 'rubber': case 'fabric': case 'cardboard': fx.dustPuff(p.x, p.y, p.z, 2, 0.3, [0.55, 0.52, 0.48], 0.5); break;
      default: fx.spark(p.x, p.y, p.z, n.x, n.z, 5, [1, 0.8, 0.5], 4); fx.dustPuff(p.x, p.y, p.z, 1, 0.3, [0.7, 0.7, 0.7], 0.6);
    }
  }
  step(dt) {
    const A = this.a, P = A.player; if (this.arsenal.step(dt)) this.hud();
    // reload cues: one sound per beat of the choreography (mag out, grab, mag in, slap, rack / shell, pump), played from the player
    if (this.reloadT > 0) { const rl = this.arsenal.reloadProgress, s = this.state, d = GUNS[this.cur], need = s && d ? Math.min(d.mag - s.mag, s.reserve) : 4; const rs = reloadSample(this.reloadStyle(), rl, { prev: this._rp || 0, need: need || 4 }); for (const ev of rs.events) A.fx.play(ev, 0.8, P.pos); this._rp = rl; } else this._rp = 0;
    this.bloom = Math.max(0, (this.bloom || 0) - dt * 3.4);
    this.recoil = Math.max(0, this.recoil - dt * 8); this.up = Math.max(0, (this.up || 0) - dt);
    if (this.cur && P && P.alive && !A.driving) { const g = GUNS[this.cur]; if (this.fireEdge) { this.want = 0.2; this.wantFor = this.cur; } if ((this.firing && g.auto) || (this.want > 0 && this.wantFor === this.cur)) this.fire(); }   // a click made while the gun is still being drawn or cycling is remembered for 0.2 s, so quick taps are never lost
    this.want = Math.max(0, (this.want || 0) - dt);
    this.fireEdge = false;
  }
  render(dt) { for (const t of this.tracers) { if (t.t > 0) { t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.07) * 0.9; if (t.t <= 0) t.l.visible = false; } } this.cross.style.opacity = !this.a.aimv && this.cur && !this.a.driving && this.a.mode === 'explore' ? 1 : 0; const n = this.a.input.cursorNdc(new THREE.Vector2()); this.cross.style.transform = `translate(${(n.x * 0.5 + 0.5) * innerWidth}px,${(-n.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`; if (this.reloadT > 0) this.hud(); }
  // keep the player facing where the gun points while armed
  faceAim(dt) { const A = this.a, P = A.player; if (!this.cur || !P.aim || !P.alive || A.driving || P.state !== 'free') return; const yaw = Math.atan2(-Math.sin(A.cam.yaw), -Math.cos(A.cam.yaw)), w = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)); P.yaw += w(yaw - P.yaw) * (1 - Math.exp(-16 * dt)); }
}
void clamp;
