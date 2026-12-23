// People who shoot back, and the gun in anybody's hand. The models are Core's own (src/core/gunmodels.js); until one has loaded the simple stand-in is shown.
import * as THREE from 'three';
import { loadGun, makeGun } from '../../../src/core/gunmodels.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* put a real gun in a character's hand; dress(rig) may repaint it or add parts */
export function hold(ch, kind, dress) {
  if (!ch) return; ch.setGun(kind || null); if (!kind) return; const at = ch.gun;
  loadGun(kind).then(() => { if (ch.gun !== at || ch.gunKind !== kind) return; const rig = makeGun(kind); if (rig) { dress?.(rig); ch.setGunRig(rig); ch.keepGunHandVisible(); } });
}
/* a loose copy for the ground or a shop: barrel along +z */
export function loose(kind, dress) { const g = new THREE.Group(); loadGun(kind).then(() => { const rig = makeGun(kind); if (!rig || g.userData.gone) return; dress?.(rig); rig.group.rotation.y = Math.PI; rig.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(rig.group); }); return g; }

/* how likely one shot is to land: nearer is worse for you, moving across the line of fire is better, a roll is best. Pure, so it can be tested. */
export function hitChance(d, across, rolling, skill = .5) { if (rolling || d > 40) return 0; return clamp((.62 + skill * .3) * (1 - d / 46) * (1 - clamp(across / 7, 0, .72)), .04, .85); }

/* The brain of somebody with a pistol: keep a distance, bring it up where you can see it, then shoot in short strings. Close in they fight with their hands. */
export class Shooter {
  constructor(world, ac, kind = 'pistol') { Object.assign(this, { w: world, ac, kind, t: 1.1 + Math.random() * .6, left: 0, side: Math.random() < .5 ? 1 : -1, sideT: 2, kick: 0, dir: new THREE.Vector3() }); hold(ac.character, kind); ac.sentry = (dt, P) => this.think(dt, P); }
  /* nothing solid between two people */
  sees(a, b) { const w = this.w, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.ceil(d / .8); for (let i = 1; i < n; i++) if (w.bi.inside(a.x + w.origin.x + dx * i / n, a.z + w.origin.z + dz * i / n)) return false; return true; }
  think(dt, P) {
    const e = this.ac, w = this.w, B = e.brain, it = e.intent; if (e.hp <= 0 || !e.character.gun) { it.mx = it.mz = 0; e.weaponPose = null; e.faceTarget = false; return; }   // beaten people can stay on their feet for a moment this.kick = Math.max(0, this.kick - dt * 6); e.weaponPose = null; if (!e.alive || e.fall || e.state !== 'free') { this.t = Math.max(this.t, .7); if (e.alive && !e.fall && e.state === 'attack') B.update(dt, P); return; }
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; if (!B.aggro || d > 44 || w.driving || !P.alive) { it.mx = it.mz = 0; e.weaponPose = { mode: 'ready' }; e.faceTarget = false; if (!B.aggro && d < 11) B.aggro = true; return; }
    if (d < 2.6 || B.combo.length) { B.update(dt, P); this.t = Math.max(this.t, .8); return; }   // too close for a gun
    e.target = P; e.faceTarget = true; e.combatT = 2; e.wantBlock = false; it.run = false; it.analog = true; it.walk = true; e.yaw += wrap(Math.atan2(nx, nz) - e.yaw) * Math.min(1, dt * 8);
    const see = this.sees(e.pos, P.pos); if ((this.sideT -= dt) < 0) { this.side = -this.side; this.sideT = 1.4 + Math.random() * 2; } const near = d < 7 ? -.7 : d > 17 || !see ? .9 : 0, across = this.left > 0 ? 0 : .5; it.mx = nx * near - nz * this.side * across; it.mz = nz * near + nx * this.side * across;
    if (!see) { e.weaponPose = { mode: 'ready' }; this.t = Math.max(this.t, .75); return; }
    this.dir.set(dx, P.pos.y + 1.2 - e.pos.y - 1.4, dz).normalize(); e.weaponPose = { mode: this.kick > .2 ? 'fire' : 'aim', direction: this.dir, recoil: this.kick, reload: 0 }; if ((this.t -= dt) > 0) return;
    if (this.left <= 0) this.left = 1 + Math.floor(Math.random() * 3); this.shoot(P, d, nx, nz); this.t = --this.left > 0 ? .34 + Math.random() * .16 : 1.3 + Math.random() * 1.1;
  }
  shoot(P, d, nx, nz) {
    const w = this.w, e = this.ac, p = w.walker, m = e.character.muzzleWorld(new THREE.Vector3()), across = Math.abs(p.vx * nz - p.vz * nx), hit = Math.random() < hitChance(d, across, !!w.brawl.roll, e.brain?.skill); this.kick = 1;
    const at = P.pos.clone(); at.y += 1.2; if (!hit) { const s = (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .7); at.x += -nz * s + nx * 8; at.z += nx * s + nz * 8; at.y += Math.random() * .5; }
    w.a.fx?.play?.('pistol', clamp(1 - d / 60, .2, .8), e.pos); w.brawl.tracer(m, at); w.brawl.spark(m.x, m.y, m.z, 0xffc070); w.brawl.report('shot', e.pos.x + w.origin.x, e.pos.z + w.origin.z, .7, 50, 8); this.shots = (this.shots || 0) + 1;
    if (hit) P.receiveHit(e, { dmg: 9, kb: .8, stun: .14, hs: .02, trauma: .12, zone: 'chest' }, { x: nx, z: nz }, { kind: 'bullet', unblockable: true, impulse: 40, point: at, zone: 'chest' });
  }
}
