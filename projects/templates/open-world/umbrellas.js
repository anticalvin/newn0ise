// Umbrellas: whoever carries one carries it all day. It opens when it rains on them, folds when they run, fall, sit or step inside, and hangs from the hand that is drawn, near and far.
import * as THREE from 'three';
export const INK = [0x1b1d20, 0x1b1d20, 0x23324a, 0x7e2320, 0x2f5a44, 0xd9b23c, 0x6b6e72], SEES = 95, MOST = 160;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* The simulation's seed is a moving RNG state, not an appearance identity.
   Hash the persisted pedestrian ID instead, so a route decision cannot change
   ownership or the canopy dye. Seed-only synthetic fixtures keep their old distribution. */
export const identity = a => {
  if (a.id == null) return (a.seed ?? 0) >>> 0;
  let h = 2166136261;
  for (const c of String(a.id) + ':umbrella') h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
export const owns = a => a.kind === 'ped' && identity(a) % 997 / 997 < .6;
export const colorOf = a => INK[identity(a) % INK.length];
/* does this person want it open now? T: the clock of the simulation */
export const wants = (a, rain, T) => rain > .12 && owns(a) && !a.dead && !a.gone && !(a.panic > T) && !(a.down > T) && !(a.inside > T) && !a.injured && !a.still?.beach && /^(stand|talk|wait)$/.test(a.still?.pose ?? (a.trip?.go === 0 ? a.trip.pose : null) ?? 'stand') && !(a.rig && (a.rig.fall || a.rig.state !== 'free' || a.rig.poseOverride || a.rig.carryPose && a.rig.carryPose !== 'brolly'));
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
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), C = new THREE.Color(), finger = new THREE.Vector3();
export class Umbrellas {
  constructor(w) { this.w = w; this.up = new Set(); }
  make() {
    const m = this.mesh = new THREE.InstancedMesh(shape(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .55, vertexColors: true }), MOST);
    m.name = 'umbrellas'; m.frustumCulled = false; m.castShadow = true; m.count = 0;
    // Allocate both streams before the mesh can be warmed or drawn. In-place
    // updates have a consistent shader layout, even when the first count is zero.
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
    this.w.a.scene.add(m);
  }
  /* Publish carry intent before both the full SOMA rig and the proxy draw poses. */
  prepare(dt) {
    const w = this.w, T = w.sim.time, rain = w.a.weather?.rain || 0;
    if (rain <= .12 && !this.up.size) return;
    const f = w.focus();
    if (rain > .12 && this.up.size < MOST) for (const a of w.sim.actors.values()) {
      if (!this.up.has(a) && a.tier !== 'far' && Math.hypot(a.x - f.x, a.z - f.z) < SEES && wants(a, rain, T) && this.up.size < MOST) { a.brolly = 0; this.up.add(a); }
    }
    for (const a of this.up) {
      const ac = a.rig, d = Math.hypot(a.x - f.x, a.z - f.z);
      if (w.sim.actors.get(a.id) !== a || a.tier === 'far' || d > SEES + 12 || a.dead || a.gone || ac?.fall || ac?.poseOverride || ac?.carryPose && ac.carryPose !== 'brolly') { this.drop(a); continue; }
      a.brolly = ease(a.brolly || 0, wants(a, rain, T), dt);
      if (!a.brolly) { this.drop(a); continue; }
      if (ac) ac.carryPose = 'brolly';
    }
  }
  /* Draw from the representation actually visible this frame, after both poses.
     Hidden/culled characters never leave a floating canopy behind. */
  render() {
    const w = this.w;
    if (!this.up.size) { if (this.mesh) { this.mesh.count = 0; this.mesh.visible = false; } return; }
    if (!this.mesh) this.make();
    let n = 0;
    for (const a of this.up) {
      const ac = a.rig, o = a.brolly;
      let yaw = a.yaw;
      if (ac?.character && !ac.plain && ac.root.visible && !ac.fall && ac.carryPose === 'brolly' && !ac.poseOverride) {
        // Real Human uses the rendered skin bone, not the hidden procedural sphere.
        const hand = ac.character.model?.boneOf?.('hand.R');
        if (hand) {
          hand.getWorldPosition(P);
          const mid = hand.children.find(b => /^finger3-1/i.test(b.name));
          if (mid) P.lerp(mid.getWorldPosition(finger), .75);
        } else ac.character.limb('handR', P);
        yaw = ac.ryaw ?? ac.yaw;
      } else if ((!ac || ac.plain) && a.brollyFrame === w.sim.frame && a.brollyHand) {
        P.copy(a.brollyHand);
      } else continue;
      if (!Number.isFinite(P.x + P.y + P.z) || !(o > .02)) continue;
      const k = o * o * (3 - 2 * o);
      E.set(-.06 - (1 - k) * .5, yaw, .1); Q.setFromEuler(E);
      const wide = .09 + .91 * k; S.set(wide, 1.16 - .16 * k, wide); M.compose(P, Q, S);
      this.mesh.setMatrixAt(n, M); this.mesh.setColorAt(n++, C.setHex(colorOf(a)));
    }
    const m = this.mesh; m.count = n; m.visible = n > 0;
    if (n) for (const [at, size] of [[m.instanceMatrix,16],[m.instanceColor,3]]) {
      at.clearUpdateRanges(); at.addUpdateRange(0, n * size); at.needsUpdate = true;
    }
  }
  drop(a) { this.up.delete(a); a.brolly = 0; if (a.rig?.carryPose === 'brolly') a.rig.carryPose = null; }
  leave() { for (const a of [...this.up]) this.drop(a); if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null; } }
}
