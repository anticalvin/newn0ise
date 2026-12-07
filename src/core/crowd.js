// Instanced humanoid crowd: many articulated figures drawn with one InstancedMesh per body part (14 draw calls for the whole crowd, however many figures).
// Each figure is a small skeleton driven by a pose struct (angles in radians, positive = forward or away from the body), composed on the CPU every frame.
// Per-figure colours (shirt, trousers, skin, shoes), body proportions, hidden limbs (damage) and a handle for hand and head positions (to attach a gun).
// Honest status: this is rigid-part articulation, not vertex skinning. Real skinned meshes (src/human.js) can be driven by the same pose struct, see horde/humanrig.js.
import * as THREE from 'three';

export const PARTS = ['pelvis', 'torso', 'head', 'uarmL', 'farmL', 'uarmR', 'farmR', 'thighL', 'shinL', 'thighR', 'shinR', 'footL', 'footR', 'hair'];
export function neutralPose(o = {}) {
  return Object.assign(o, { hipY: 0, lean: 0, twist: 0, tilt: 0, headX: 0, headY: 0, aL: 0, abL: 0.06, eL: 0.1, aR: 0, abR: 0.06, eR: 0.1, tL: 0, kL: 0, tR: 0, kR: 0, crouch: 0, roll: 0, rollZ: 0, lift: 0, stride: 0 });
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _id = new THREE.Quaternion();
const M = { root: new THREE.Matrix4(), pel: new THREE.Matrix4(), tor: new THREE.Matrix4(), j: new THREE.Matrix4(), j2: new THREE.Matrix4(), p: new THREE.Matrix4(), out: new THREE.Matrix4(), t: new THREE.Matrix4(), h: new THREE.Matrix4() };
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function joint(out, parent, x, y, z, rx, ry, rz) { _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); M.t.compose(_v.set(x, y, z), _q, _one); return out.multiplyMatrices(parent, M.t); }
function part(out, jointM, ox, oy, oz, sx, sy, sz) { M.p.compose(_v.set(ox, oy, oz), _id, _s.set(sx, sy, sz)); return out.multiplyMatrices(jointM, M.p); }

export class Crowd {
  constructor(cap = 32) {
    this.cap = cap; this.group = new THREE.Group(); this.group.name = 'crowd'; this.free = []; this.used = new Uint8Array(cap); this.hi = 0; this.fig = [];
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
    // grime: object-space value noise darkens and mottles every part, and the lowest part of each limb collects dirt (per instance colour does the rest)
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;float gh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat m=gn(vOP*5.+vec3(vColor.r*9.))*.6+gn(vOP*17.)*.4;diffuseColor.rgb*=.55+.7*m;diffuseColor.rgb*=1.-.35*smoothstep(.2,-.6,vOP.y);');
    };
    const cap1 = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8), box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(1, 1);
    const geo = { pelvis: box, torso: cap1(0.5, 1), head: ball, uarmL: cap1(0.5, 1), farmL: cap1(0.5, 1), uarmR: cap1(0.5, 1), farmR: cap1(0.5, 1), thighL: cap1(0.5, 1), shinL: cap1(0.5, 1), thighR: cap1(0.5, 1), shinR: cap1(0.5, 1), footL: box, footR: box, hair: ball };
    this.meshes = {}; this.col = {};
    for (const n of PARTS) { const im = new THREE.InstancedMesh(geo[n], mat, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.count = 0; for (let i = 0; i < cap; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, new THREE.Color(1, 1, 1)); } this.meshes[n] = im; this.group.add(im); }
    for (let i = cap - 1; i >= 0; i--) this.free.push(i);
    for (let i = 0; i < cap; i++) this.fig.push({ hand: [new THREE.Vector3(), new THREE.Vector3()], head: new THREE.Vector3(), root: new THREE.Matrix4(), c: {} });
  }
  alloc() { const i = this.free.pop(); if (i === undefined) return -1; this.used[i] = 1; this.hi = Math.max(this.hi, i + 1); return i; }
  release(i) { if (i < 0 || !this.used[i]) return; this.used[i] = 0; this.free.push(i); for (const n of PARTS) this.meshes[n].setMatrixAt(i, ZERO); while (this.hi > 0 && !this.used[this.hi - 1]) this.hi--; this.dirty = true; }
  // look: {shirt, pants, skin, shoe, hair} CSS colours or numbers; blood 0..1 darkens and reddens the torso and sleeves
  setLook(i, look) {
    const f = this.fig[i], c = f.c; for (const k of ['shirt', 'pants', 'skin', 'shoe', 'hair']) { (c[k] || (c[k] = new THREE.Color())).set(look[k] ?? '#777'); }
    f.blood = look.blood || 0; f.build = look.build || [1, 1, 1]; f.hairOn = look.hairOn !== false; this.paint(i);
  }
  paint(i) {
    const f = this.fig[i], c = f.c, b = f.blood || 0, tmp = new THREE.Color(), red = new THREE.Color(0.32, 0.02, 0.02), set = (n, col) => this.meshes[n].setColorAt(i, col);
    tmp.copy(c.shirt).lerp(red, b * 0.55); set('torso', tmp); set('uarmL', tmp); set('uarmR', tmp);
    tmp.copy(c.skin).lerp(red, b * 0.45); set('head', tmp); set('farmL', tmp); set('farmR', tmp);
    tmp.copy(c.pants).lerp(red, b * 0.4); set('pelvis', tmp); for (const n of ['thighL', 'shinL', 'thighR', 'shinR']) set(n, tmp);
    set('footL', c.shoe); set('footR', c.shoe); set('hair', c.hair);
    for (const n of PARTS) if (this.meshes[n].instanceColor) this.meshes[n].instanceColor.needsUpdate = true;
  }
  // hide a figure without freeing its handle (a hero rig draws it instead)
  blank(i) { for (const n of PARTS) this.meshes[n].setMatrixAt(i, ZERO); this.dirty = true; }
  // place figure i. hide: {head, armL, armR, legL, legR} booleans (limbs that are gone). sc = overall height scale.
  set(i, x, y, z, yaw, sc, P, hide = null) {
    const f = this.fig[i], [bw, bh, bd] = f.build, S = sc, m = this.meshes;
    _e.set(P.roll, yaw, P.rollZ, 'YXZ'); _q.setFromEuler(_e);
    M.root.compose(_v.set(x, y + P.lift, z), _q, _one); f.root.copy(M.root);
    const crouch = P.crouch, hipH = (0.93 - crouch * 0.27) * S + P.hipY * S;
    joint(M.pel, M.root, 0, hipH, 0, 0, 0, P.tilt);
    part(M.out, M.pel, 0, 0.02 * S, 0, 0.30 * S * bw, 0.17 * S, 0.19 * S * bd); m.pelvis.setMatrixAt(i, M.out);
    // torso: lean and twist about the waist
    joint(M.tor, M.pel, 0, 0.06 * S, 0, P.lean + crouch * 0.18, P.twist, -P.tilt * 0.5);
    part(M.out, M.tor, 0, 0.25 * S, 0, 0.30 * S * bw, 0.36 * S * bh, 0.2 * S * bd); m.torso.setMatrixAt(i, M.out);
    // head
    joint(M.j, M.tor, 0, 0.56 * S, 0.01 * S, P.headX, P.headY, 0);
    if (hide && hide.head) m.head.setMatrixAt(i, ZERO); else { part(M.out, M.j, 0, 0.13 * S, 0.01 * S, 0.105 * S * bw, 0.125 * S, 0.115 * S); m.head.setMatrixAt(i, M.out); }
    if (hide && hide.head || !f.hairOn) m.hair.setMatrixAt(i, ZERO); else { part(M.out, M.j, 0, 0.17 * S, -0.012 * S, 0.112 * S * bw, 0.1 * S, 0.12 * S); m.hair.setMatrixAt(i, M.out); }
    f.head.setFromMatrixPosition(M.j); f.head.y += 0.1 * S * Math.cos(P.roll);
    // arms
    for (let s = 0; s < 2; s++) {
      const L = s === 0, side = L ? 1 : -1, sw = L ? P.aL : P.aR, ab = L ? P.abL : P.abR, el = L ? P.eL : P.eR, nm = L ? 'L' : 'R', gone = hide && (L ? hide.armL : hide.armR);
      joint(M.j, M.tor, side * 0.215 * S * bw, 0.5 * S, 0, -sw, 0, side * ab);
      part(M.out, M.j, 0, -0.14 * S, 0, 0.085 * S * bw, 0.30 * S, 0.085 * S * bd); m['uarm' + nm].setMatrixAt(i, gone ? ZERO : M.out);
      joint(M.j2, M.j, 0, -0.29 * S, 0, -el, 0, 0);
      part(M.out, M.j2, 0, -0.13 * S, 0, 0.072 * S, 0.28 * S, 0.072 * S); m['farm' + nm].setMatrixAt(i, gone ? ZERO : M.out);
      M.h.multiplyMatrices(M.j2, M.t.makeTranslation(0, -0.29 * S, 0)); f.hand[s].setFromMatrixPosition(M.h);
    }
    // legs
    for (let s = 0; s < 2; s++) {
      const L = s === 0, side = L ? 1 : -1, th = L ? P.tL : P.tR, kn = L ? P.kL : P.kR, nm = L ? 'L' : 'R', gone = hide && (L ? hide.legL : hide.legR);
      const bend = crouch * 1.05;
      joint(M.j, M.pel, side * 0.095 * S * bw, -0.02 * S, 0, -(th + bend), 0, side * 0.03);
      part(M.out, M.j, 0, -0.22 * S, 0, 0.115 * S * bw, 0.46 * S, 0.12 * S * bd); m['thigh' + nm].setMatrixAt(i, gone ? ZERO : M.out);
      joint(M.j2, M.j, 0, -0.45 * S, 0, kn + bend * 1.7, 0, 0);
      part(M.out, M.j2, 0, -0.21 * S, 0, 0.085 * S, 0.44 * S, 0.09 * S); m['shin' + nm].setMatrixAt(i, gone ? ZERO : M.out);
      joint(M.j, M.j2, 0, -0.44 * S, 0.03 * S, 0, 0, 0);
      part(M.out, M.j, 0, -0.025 * S, 0.04 * S, 0.095 * S, 0.06 * S, 0.24 * S); m['foot' + nm].setMatrixAt(i, gone ? ZERO : M.out);
    }
    this.dirty = true;
  }
  flush() {
    const n = this.hi; for (const k of PARTS) { const im = this.meshes[k]; im.count = n; im.instanceMatrix.needsUpdate = true; }
    this.dirty = false;
  }
  // world-space hand and head positions from the last set(); used to attach a gun or aim at a head
  handWorld(i, side, out) { return out.copy(this.fig[i].hand[side]); }
  headWorld(i, out) { return out.copy(this.fig[i].head); }
  dispose() { for (const n of PARTS) { this.meshes[n].geometry.dispose(); this.meshes[n].dispose(); } this.meshes.torso.material.dispose(); }
}
