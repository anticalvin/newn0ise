// Umbrellas: whoever carries one carries it all day. It opens when it rains on them, folds when they run, fall, sit or step inside, and hangs from the hand that is drawn, near and far.
import * as THREE from 'three';
export const INK = [0x1b1d20, 0x1b1d20, 0x23324a, 0x7e2320, 0x2f5a44, 0xd9b23c, 0x6b6e72], SEES = 95, MOST = 160;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* about six people in ten own one, always the same ones */
export const owns = a => a.kind === 'ped' && ((a.seed ?? 0) % 997) / 997 < .6;
/* does this person want it open now? T: the clock of the simulation */
export const wants = (a, rain, T) => rain > .12 && owns(a) && !a.dead && !a.gone && !(a.panic > T) && !(a.down > T) && !(a.inside > T) && !a.injured && !a.still?.beach && (!a.still || /^(stand|phone|talk|wait)$/.test(a.still.pose || 'stand')) && !(a.rig && (a.rig.fall || a.rig.state !== 'free' || a.rig.poseOverride));
/* open 0 to 1: a moment to put up, quicker to take down */
export const ease = (v, on, dt) => clamp(v + (on ? dt / .55 : -dt / .3), 0, 1);
/* the canopy hangs in shallow scallops between eight ribs; the shaft goes down to a small crook. The hand is at the origin */
function shape() {
  const n = 8, p = [], c = [], ix = [], R = .58, top = .6, ring = [[.34, .19], [.7, .12], [1, 0]]; p.push(0, top + .22, 0);
  for (const [r, y] of ring) for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, mid = i % 2; p.push(Math.sin(a) * R * r * (mid ? .945 : 1), top + y + (mid ? .012 * r : 0), Math.cos(a) * R * r * (mid ? .945 : 1)); }
  const m = n * 2; for (let i = 0; i < m; i++) { const j = (i + 1) % m; ix.push(0, 1 + i, 1 + j); for (let k = 0; k < 2; k++) { const a = 1 + k * m, b = a + m; ix.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
  const cloth = p.length / 3, rod = (x, y0, y1, r) => { const b = p.length / 3; for (const y of [y0, y1]) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.push(x + Math.sin(a) * r, y, Math.cos(a) * r); } for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; ix.push(b + i, b + j, b + 5 + j, b + i, b + 5 + j, b + 5 + i); } };
  rod(0, -.1, top + .27, .008); rod(0, -.13, .05, .015); for (let i = 0; i < p.length / 3; i++) { const v = i < cloth ? 1 : .22; c.push(v, v, v); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g0.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g0.setIndex(ix); const g = g0.toNonIndexed(); g.computeVertexNormals(); return g;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), C = new THREE.Color();
export class Umbrellas {
  constructor(w) { this.w = w; this.up = new Set(); }
  make() { const m = this.mesh = new THREE.InstancedMesh(shape(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .55, vertexColors: true }), MOST); m.name = 'umbrellas'; m.frustumCulled = false; m.castShadow = true; m.count = 0; this.w.a.scene.add(m); }
  /* after the people have been placed for this frame, so that it is never a frame behind the hand */
  update(dt) {
    const w = this.w, T = w.sim.time, rain = w.a.weather?.rain || 0; if (rain <= .12 && !this.up.size) { if (this.mesh) this.mesh.visible = false; return; } if (!this.mesh) this.make();
    const f = w.focus(); if (rain > .12 && this.up.size < MOST) for (const a of w.sim.actors.values()) if (a.kind === 'ped' && !this.up.has(a) && a.tier !== 'far' && owns(a) && Math.hypot(a.x - f.x, a.z - f.z) < SEES && wants(a, rain, T) && this.up.size < MOST) { a.brolly = a.tier === 'near' && a.met ? .01 : 1; this.up.add(a); }
    let n = 0; const ox = w.origin.x, oz = w.origin.z;
    for (const a of this.up) {
      const live = w.sim.actors.get(a.id) === a, d = Math.hypot(a.x - f.x, a.z - f.z); if (!live || a.tier === 'far' || d > SEES + 12) { this.drop(a); continue; }
      a.brolly = ease(a.brolly || 0, wants(a, rain, T), dt); const o = a.brolly, ac = a.rig; if (!o) { this.drop(a); continue; }
      if (ac) { const held = o > .02 ? 'brolly' : null; if (ac.carryPose !== held && (!ac.carryPose || ac.carryPose === 'brolly')) ac.carryPose = held; }
      if (ac?.character && !ac.fall) { ac.character.limb('handR', P); if (Math.hypot(P.x - ac.pos.x, P.z - ac.pos.z) > 1.2) continue; }
      else if (a.drawn === w.sim.frame) P.set(a.dx - ox + Math.cos(a.yaw) * -.2 + Math.sin(a.yaw) * .3, a.dy + 1.2, a.dz - oz + Math.sin(a.yaw) * .2 + Math.cos(a.yaw) * .3); else continue;
      const yaw = ac ? ac.yaw : a.yaw, k = o * o * (3 - 2 * o); E.set(-.06 - (1 - k) * .5, yaw, .1); Q.setFromEuler(E); const wide = .09 + .91 * k; S.set(wide, 1.16 - .16 * k, wide); M.compose(P, Q, S); this.mesh.setMatrixAt(n, M); this.mesh.setColorAt(n++, C.setHex(INK[(a.seed ?? 0) % 7]));
    }
    const m = this.mesh; m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  drop(a) { this.up.delete(a); a.brolly = 0; if (a.rig?.carryPose === 'brolly') a.rig.carryPose = null; }
  leave() { for (const a of [...this.up]) this.drop(a); if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null; } }
}
