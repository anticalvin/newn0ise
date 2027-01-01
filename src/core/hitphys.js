// Hit physics: what a blow does to a body. Every hit (fist, boot, bullet, thrown prop) arrives as a contact POINT, a direction and an impulse in N·s. From that:
//   light  (< 1.1 m/s of velocity change)  flinch: the balance layer jolts at the point that was hit
//   medium (< 2.6)                          stagger: the capsule is shoved, the actor stumbles for a moment, the hit bruises the skin
//   strong (>= 2.6, any KO, or armour broken)  knockdown: the capsule is swapped for the articulated body (soma/fall.js), the impulse is applied to the body part nearest the
//                                              contact point, and the body keeps simulating against the world and props. A KO stays down as a body until it respawns.
// Marks: bruises (fist, boot, prop) and blood (bullets) are small decals attached to the bone that was hit, so they follow the skin. They are capped per actor and in total.
import * as THREE from 'three';
import { startPhysicalFall, pushRagdoll } from './soma/fall.js';
import { TUNE } from './tune.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
const MAX_MARKS = 8, MAX_TOTAL = 96;
export const HIT = { flinch: 1.1, stagger: 2.6, mass: 70 };

// zone -> block-figure node and (for an imported builder character) humanoid role
const ZONES = {
  head: [c => c.headG, 'head'], chest: [c => c.chest, 'chest'], belly: [c => c.spine, 'spine'], hips: [c => c.hips, 'hips'],
  armL: [c => c.armL.up, 'upArm.L'], armR: [c => c.armR.up, 'upArm.R'], forearmL: [c => c.armL.lo, 'lowArm.L'], forearmR: [c => c.armR.lo, 'lowArm.R'],
  legL: [c => c.legL.up, 'upLeg.L'], legR: [c => c.legR.up, 'upLeg.R'], shinL: [c => c.legL.lo, 'lowLeg.L'], shinR: [c => c.legR.lo, 'lowLeg.R'],
};
export function zoneOf(y01, side = 0) {   // y01: 0 at the feet .. 1 at the head
  if (y01 > 0.86) return 'head'; if (y01 > 0.62) return side > 0.55 ? 'armL' : side < -0.55 ? 'armR' : 'chest'; if (y01 > 0.5) return 'belly'; if (y01 > 0.42) return 'hips';
  if (y01 > 0.22) return side >= 0 ? 'legL' : 'legR'; return side >= 0 ? 'shinL' : 'shinR';
}

export class HitPhysics {
  constructor(app) {
    this.a = app; this.marks = []; this.stats = { hits: 0, flinch: 0, stagger: 0, knock: 0, ragdolls: 0, marks: 0, last: null };
    this.mats = {
      bruise: new THREE.MeshBasicMaterial({ color: 0x5a2c52, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      blood: new THREE.MeshBasicMaterial({ color: 0x6d0f0f, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    };
    this.geo = new THREE.CircleGeometry(1, 10);
  }
  node(actor, zone) {
    const c = actor.character, z = ZONES[zone] || ZONES.chest;
    if (c.model && c.model.boneOf) { const b = c.model.boneOf(z[1]); if (b) return b; }
    return z[0](c);
  }
  /** Contact point on an actor for a hit: from the stated point, else the attacking limb, else the chest. */
  pointFor(actor, o) {
    if (o.point) return V.copy(o.point);
    const from = o.from; if (from && from.character && o.limb) { from.character.limb(o.limb, V); const mid = W.set(actor.pos.x, V.y, actor.pos.z); return V.lerp(mid, 0.5); }
    return V.set(actor.pos.x, actor.pos.y + 1.15 * actor.scale, actor.pos.z);
  }
  /** The one entry point. o: { from, dir:{x,z}|Vector3, impulse (N·s), point?, zone?, kind: 'fist'|'kick'|'bullet'|'prop', lethal?, armored? }. Returns 'flinch'|'stagger'|'knock'. */
  hit(actor, o) {
    const A = this.a, s = this.stats; s.hits++;
    const dir = V.set(o.dir.x, o.dir.y || 0, o.dir.z).normalize().clone(), pt = this.pointFor(actor, o).clone();
    const mass = actor.isPlayer && actor.soma?.profile?.mass || HIT.mass;
    const dv = o.impulse / (mass * actor.scale ** 3), y01 = Math.max(0, Math.min(1, (pt.y - actor.pos.y) / (1.75 * actor.scale)));
    const side = Math.sin(actor.yaw) * (pt.z - actor.pos.z) - Math.cos(actor.yaw) * (pt.x - actor.pos.x), zone = o.zone || zoneOf(y01, side);
    let level = dv < HIT.flinch ? 'flinch' : dv < HIT.stagger ? 'stagger' : 'knock'; if (o.lethal || o.knock) level = 'knock'; else if (o.soft || o.armored) level = level === 'knock' ? 'stagger' : level;
    // the body reacts where it was hit: the balance layer jolts at that part
    const c = actor.character, lx = dir.x * Math.cos(actor.yaw) - dir.z * Math.sin(actor.yaw), lz = dir.x * Math.sin(actor.yaw) + dir.z * Math.cos(actor.yaw);
    if (!o.soft && c.push) c.push(lx, lz, Math.min(1.8, 0.25 + dv * 0.5), zone === 'head' ? 'head' : 'chest');
    if (level !== 'flinch' && !o.noMark && o.kind !== 'bullet') this.mark(actor, zone, pt, dir, o.kind === 'bullet' ? 'blood' : 'bruise', Math.min(0.14, 0.04 + dv * 0.02));
    if (o.kind === 'bullet' && !o.noMark) this.mark(actor, zone, pt, dir, 'blood', 0.025);
    if (actor.fall) { pushRagdoll(actor, pt, dir, o.impulse); s.knock++; s.last = { level: 'knock', zone, dv: +dv.toFixed(2), kind: o.kind, again: true }; return 'knock'; }   // already a body: the blow moves it
    // Retain the direction of the disturbance through hit stun. The existing
    // capsule receives the shove, the balance planner requests the catch step.
    if (actor.soma && !o.armored && level !== 'knock') {
      const drift = Math.min(1.4, dv * .65);
      actor.soma.slip.x += dir.x * drift;
      actor.soma.slip.z += dir.z * drift;
      if (!o.soft && level === 'flinch') { actor.vel.x += dir.x * dv * .42; actor.vel.z += dir.z * dv * .42; }
    }
    if (level === 'stagger') {
      // Actor.receiveHit owns the velocity for a soft contact. A soft stagger
      // must never fall through into articulated knockdown.
      if (!o.soft) { actor.vel.x += dir.x * dv * .55; actor.vel.z += dir.z * dv * .55; }
      s.stagger++;
    }
    else if (level === 'flinch') s.flinch++;
    else {
      s.knock++; const speed = o.kind === 'bullet' ? 0.35 + Math.min(1.6, dv * 0.35) : Math.max(1.6, Math.min(9, dv * 0.9)), ok = startPhysicalFall(actor, { x: dir.x, z: dir.z }, speed, { point: pt, dir, impulse: o.kind === 'bullet' ? Math.min(75, o.impulse * .42) : o.impulse, dead: !!o.lethal });
      if (ok) { s.ragdolls++; level = 'knock'; } else level = 'knock-scripted';
    }
    s.last = { level, zone, dv: +dv.toFixed(2), kind: o.kind }; return level;
  }
  /** A landing at `speed` m/s (downward). Short falls are free, long ones hurt and tumble, very long ones kill. Thresholds follow the world's gravity: 4 m, 8 m and 20 m drops. */
  land(actor, speed) {
    const g = TUNE.gDown || 30, vSafe = Math.sqrt(2 * g * 4), vTumble = Math.sqrt(2 * g * 8), vKill = Math.min(33, Math.sqrt(2 * g * 20)); if (!(speed > vSafe)) return null;
    const A = this.a, dmg = Math.min(260, (speed - vSafe) * 7.5) * (actor.isPlayer && TUNE.god ? 0 : 1), hv = Math.hypot(actor.vel.x, actor.vel.z) || 0, dir = hv > 0.5 ? { x: actor.vel.x / hv, z: actor.vel.z / hv } : { x: Math.sin(actor.yaw), z: Math.cos(actor.yaw) };
    actor.hp = Math.max(0, actor.hp - dmg); actor.hurtT = 2.5; actor.flash = 0.7; const dead = actor.hp <= 0 && !actor.dummy; this.stats.falls = (this.stats.falls || 0) + 1;
    A.fx.play('land', 1, actor.pos); A.fx.play('thud', 0.9, actor.pos); A.fx.dustPuff(actor.pos.x, actor.pos.y, actor.pos.z, 8, 1.2, [0.7, 0.7, 0.68], 2); if (actor.isPlayer) { A.rig.addTrauma(Math.min(0.8, 0.3 + dmg / 120)); A.fx.play('hurt', 0.9); }
    this.mark(actor, 'shinL', V.set(actor.pos.x, actor.pos.y + 0.3 * actor.scale, actor.pos.z), { x: 0, y: 1, z: 0 }, 'bruise', 0.06);
    if (speed > vTumble || dead) {
      const ok = startPhysicalFall(actor, dir, Math.min(7, 2 + (speed - vTumble) * 0.25), { dead });
      if (ok) { if (dead) { A.combat.onKO(actor); A.slowmo(0.3, 0.5); } this.stats.last = { level: 'landing-ragdoll', speed: +speed.toFixed(1), dmg: +dmg.toFixed(0) }; return 'ragdoll'; }
      if (dead) actor.startDown(dir, 4, true); else actor.startDown(dir, 3, false); return 'down';
    }
    if (actor.state !== 'roll') actor.stun && actor.stun(0.55);   // a roll carries the landing, it is not cut short this.stats.last = { level: 'landing-hurt', speed: +speed.toFixed(1), dmg: +dmg.toFixed(0) }; void vKill; return 'hurt';
  }
  /** Where a shot meets the skin. The game decides hits against a cylinder round a person, which is wider than they are: a mark left on it hangs in the air. So the mark goes to the nearest point of the body as it stands (or lies) now. Returns { p, n, bone }. */
  skin(actor, point, dir) {
    const c = actor.character, group = c.model?.group, D = dir, best = { s: 1e9 }; if (!group) return null; const cache = this.skins ||= new WeakMap(), v = new THREE.Vector3();
    group.updateMatrixWorld(true); group.traverse(m => {
      if (!m.isSkinnedMesh || !m.visible || !m.geometry.attributes.skinIndex || /cornea|lash|teeth|tongue|brow|eye|hair/i.test(m.name + (m.material?.name || ''))) return; const g = m.geometry, n = g.attributes.position.count; let list = cache.get(g); if (!list) { const step = Math.max(1, Math.floor(n / 900)); list = []; for (let i = 0; i < n; i += step) list.push(i); cache.set(g, list); }
      for (const i of list) { v.fromBufferAttribute(g.attributes.position, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); const x = v.x - point.x, y = v.y - point.y, z = v.z - point.z, t = x * D.x + y * D.y + z * D.z, off = Math.hypot(x - D.x * t, y - D.y * t, z - D.z * t), s = Math.max(0, off - .035) * 4 + t * .35; if (s < best.s) { best.s = s; best.m = m; best.i = i; best.off = off; (best.p ||= new THREE.Vector3()).copy(v); } }
    });
    if (!best.p) return null; const { m, i } = best, g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; let k = 0; for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > sw.getComponent(i, k)) k = q; const bone = m.skeleton.bones[si.getComponent(i, k)], n = new THREE.Vector3(0, 0, 0);
    if (g.attributes.normal) { n.fromBufferAttribute(g.attributes.normal, i).multiplyScalar(.01).add(v.fromBufferAttribute(g.attributes.position, i)); m.applyBoneTransform(i, n); n.applyMatrix4(m.matrixWorld).sub(best.p); } if (n.lengthSq() < 1e-12) n.set(-D.x, -D.y, -D.z); n.normalize(); return bone ? { p: best.p, n, bone } : null;
  }
  /** Decal on the bone that was hit (world point and direction in; the decal faces back along the blow). */
  mark(actor, zone, point, dir, kind, r) {
    let node = this.node(actor, zone); if (!node) return null; const on = kind === 'blood' && actor.character.model ? this.skin(actor, point, dir) : null; if (actor.character.model && kind === 'blood' && !on) return null; if (on) node = on.bone;
    if (actor.character.model) { if (kind === 'bruise') return null; r = Math.min(r, .03); }   // a flat disc is wider than a modelled body is round: a bruise is under the clothes there, and blood stays a spot
    const m = new THREE.Mesh(this.geo, this.mats[kind]); m.scale.setScalar(r * (0.8 + Math.random() * 0.5) * (kind === 'blood' ? 1 : 1.3)); m.renderOrder = 3; m.frustumCulled = false; m.name = 'mark:' + kind;
    if (on) { m.position.copy(on.p).addScaledVector(on.n, .004); Q.setFromUnitVectors(Z, on.n); } else { m.position.copy(point).addScaledVector(dir, -0.02); Q.setFromUnitVectors(Z, W.copy(dir).negate()); } m.quaternion.copy(Q);
    this.a.scene.add(m); m.updateMatrixWorld(true); node.attach(m); m.userData.born = performance.now(); m.userData.actor = actor;
    const mine = this.marks.filter(x => x.userData.actor === actor); if (mine.length >= MAX_MARKS) this.drop(mine[0]);
    this.marks.push(m); while (this.marks.length > MAX_TOTAL) this.drop(this.marks[0]); this.stats.marks = this.marks.length; return m;
  }
  drop(m) { m.removeFromParent(); const i = this.marks.indexOf(m); if (i >= 0) this.marks.splice(i, 1); this.stats.marks = this.marks.length; }
  clearMarks(actor) { for (const m of this.marks.filter(x => !actor || x.userData.actor === actor)) this.drop(m); }
  // bruises fade out over ~90 s (the decal shrinks; no per-frame material work)
  step() { const now = performance.now(); for (const m of this.marks.slice()) { const age = (now - m.userData.born) / 1000; if (age > 90) this.drop(m); } }
  state() { return { ...this.stats, bodies: this.a.phys ? this.a.phys.falls.size : 0 }; }
}
