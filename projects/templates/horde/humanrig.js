// Hero rig: the repo's MakeHuman character (src/human.js, CC0 base mesh, 163-bone skeleton, 34k vertices) driven by the same pose struct as the instanced crowd.
// Too heavy to make 30 of, so Horde keeps a small pool (the player in third person, and the zombies nearest the camera on medium and high) and falls back to the
// instanced figures everywhere else and while these load. Loading is async and never blocks play; if it fails the crowd figures simply stay.
import * as THREE from 'three';
import { createHuman, DEFAULT } from '../../../src/human.js';

const LOOKS = [
  { skin: '#7d8a6a', suit: ['male_casualsuit01', '#3b3328'], hair: ['short01', '#16120e'], base: 'male', stature: 180, tex: 'young_caucasian_male' },
  { skin: '#6b7660', suit: ['male_casualsuit02', '#2c3438'], hair: ['short02', '#2b241c'], base: 'male', stature: 172, tex: 'old_caucasian_male' },
  { skin: '#7a7d6c', suit: ['female_casualsuit01', '#4a2a26'], hair: ['bob01', '#211a12'], base: 'female', stature: 165, tex: 'young_caucasian_female' },
  { skin: '#59644f', suit: ['male_casualsuit03', '#343b2c'], hair: ['afro01', '#0d0d0d'], base: 'male', stature: 186, tex: 'young_african_male' },
];
export const PLAYER_LOOK = { skin: '#c4936f', suit: ['male_casualsuit01', '#3d4438'], hair: ['short01', '#1c1612'], base: 'male', stature: 178, tex: 'young_caucasian_male' };

export class HeroRig {
  constructor(h, look) { this.h = h; this.look = look; this.root = new THREE.Group(); this.root.add(h.root); this.bones = Object.fromEntries(h.bones.map(b => [b.name, b])); this.neutral = h.root.position.y; this.cur = {}; this.id = -1; this.root.visible = false; }
  static async create(look, base = 'assets/human/') {
    const h = await createHuman({ THREE, base, onTex: () => {} });
    const S = { ...structuredClone(DEFAULT), base: look.base, gender: look.base === 'female' ? 0 : 1, stature: look.stature, statureUser: true, age: 0.55, skinTex: look.tex || 'auto', tone: 0.9, suit: { style: look.suit[0], color: look.suit[1] }, hair: { style: look.hair[0], color: look.hair[1] }, shoes: { style: 'shoes06', color: '#1c1b1a' }, brows: { style: 'eyebrow001', color: look.hair[1] }, top: { style: 'none', color: '#555' }, bottom: { style: 'none', color: '#444' } };
    try { h.load(S); await h.apply(); await h.outfit(); } catch (e) { h.load({ ...structuredClone(DEFAULT), base: look.base, stature: look.stature, statureUser: true }); await h.apply(); }
    h.pose('Relaxed'); return new HeroRig(h, look);
  }
  tint(color) { const c = new THREE.Color(color); this.h.root.traverse(o => { if (o.isMesh && o.material && o.material.color && o.name && /body|skin/i.test(o.name)) o.material.color.lerp(c, 0.5); }); }
  // place and pose from the crowd's pose struct. P: neutralPose(); scale s multiplies nothing (the mesh is true size).
  set(x, y, z, yaw, P, dt = 1 / 60) {
    const r = this.root, B = this.bones, h = this.h, k = (id, ex, ey, ez) => { const b = B[id]; if (!b) return; const c = this.cur[id] || (this.cur[id] = { x: 0, y: 0, z: 0 }); const a = 1 - Math.exp(-22 * dt); c.x += (ex - c.x) * a; c.y += (ey - c.y) * a; c.z += (ez - c.z) * a; h.setBoneEuler(b, c.x, c.y, c.z); };
    r.visible = true; r.position.set(x, y + P.lift, z); r.rotation.set(P.roll, yaw, P.rollZ, 'YXZ'); h.root.position.y = this.neutral + P.hipY * 0.9 - P.crouch * 0.28;
    // axes measured on this rig (tools/horde-probe.mjs): x is negative for a forward swing, knee bend is +x, the arms rest in an A-pose so an arm hangs at z = -/+0.9, a straight elbow is x = +0.55
    k('spine03', -(P.lean * 0.5 + P.crouch * 0.15), P.twist * 0.7, P.tilt * -0.4); k('spine02', -P.lean * 0.3, P.twist * 0.3, 0); k('neck01', -P.headX * 0.6, P.headY * 0.6, 0); k('head', -P.headX * 0.4, P.headY * 0.4, 0);
    for (const [s, sd] of [['L', 1], ['R', -1]]) {
      const sw = s === 'L' ? P.aL : P.aR, ab = s === 'L' ? P.abL : P.abR, el = s === 'L' ? P.eL : P.eR, th = s === 'L' ? P.tL : P.tR, kn = s === 'L' ? P.kL : P.kR, bend = P.crouch;
      k('upperarm01.' + s, -sw, 0, -sd * (0.9 - ab)); k('lowerarm01.' + s, 0.55 - el, 0, 0);
      k('upperleg01.' + s, -(th + bend * 0.9), 0, 0); k('lowerleg01.' + s, kn + bend * 1.5, 0, 0); k('foot.' + s, -(kn * 0.3) - bend * 0.5, 0, 0);
    }
    return this;
  }
  hide() { this.root.visible = false; }
  dispose() { this.root.parent && this.root.parent.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
export const HERO_LOOKS = LOOKS;
