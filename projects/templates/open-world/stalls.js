// Street shops you can walk up to: spaza shops along the residential streets and jewellers in the shopping streets. Placement is a pure function of the tile, so a shop is always in the same
// place. They are designed objects on real streets (jewellers stand at the jewellers OpenStreetMap knows); names and brands are fiction.
import * as THREE from 'three';
import { inShadow } from './ground.js';
import { tagPackage, ensurePackageUV, shelfSlotLabel, packageMaterial } from './native-package-surfaces.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPAZAS } from './quests.js';
import { carriageWidth } from './roads.js';
import { loose } from './armed.js';
import { HALF, NAMES, SOLID, gymMesh } from './gym.js';
import { RFRONT, RHALF, RKEEP, branch, dressShop, resaleMesh, rsolid } from './resale.js';
import { GDOOR, GHALF, GNAMES, GSOLID, garageMesh } from './garage.js';
const big = s => s.kind === 'gym' ? HALF : s.kind === 'garage' ? GHALF : s.kind === 'resale' ? RHALF : null;

export const h1 = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paintOn = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const kit = () => { const parts = []; return { parts, add: (g, c) => { parts.push(paintOn(g, c)); }, box: (x, y, z, w, h, d, c, rx = 0, ry = 0) => { parts.push(paintOn(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z), c)); }, cyl: (x, y, z, r, h, c, rz = 0, n = 10) => { parts.push(paintOn(new THREE.CylinderGeometry(r, r, h, n).rotateZ(rz).translate(x, y, z), c)); }, ball: (x, y, z, r, c) => { parts.push(paintOn(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), c)); }, done: () => mergeGeometries(parts) }; };

const WALLS = [0xd8a54a, 0x4f8f86, 0xc5614a, 0x5d7fae, 0xe4ddc8, 0x8a9a52], GOODS = [0xb8342c, 0xe0b23a, 0x2f6d9c, 0x3f7d4a, 0xe8e2d2, 0xd2762e, 0x7a4a86];
/* A spaza you can walk into, 4.4 x 3.2 m, front facing +z: a barred hatch on the left, a doorway on the right, a counter down the middle with the keeper behind it, shelves along the back, a tin roof on poles. */
const INSIDE = 0xe9e2cc, DOOR = [1.05, 1.95];
/* what is solid, in the shop's own metres: [middle x, middle z, half width, half depth, half height, middle height] */
export const SPAZA = [[0, -1.6, 2.28, .08, 1.35, 1.35], [-2.2, 0, .08, 1.6, 1.35, 1.35], [2.2, 0, .08, 1.6, 1.35, 1.35], [-.615, 1.6, 1.665, .1, 1.35, 1.35], [2.115, 1.6, .165, .1, 1.35, 1.35], [.35, .33, .2, 1.18, .5, .5], [0, -1.28, 2.1, .2, 1.2, 1.2], [-2.7, 1.1, .35, .33, .9, .95], [2.74, -.5, .2, .75, .5, .5]];
export const KEEPER = [-.75, .35];
export function spaza(v) {
  const k = kit(), w = WALLS[v], W = 2.2, D = 1.6, [d0, d1] = DOOR;
  k.box(0, -0.47, 0.3, 5, 1, 4.6, 0x8e8a82); k.box(0, 0.035, 0, 4.3, 0.012, 3.1, 0x9a5b42); for (let i = 0; i < 9; i++) k.box(-2 + i * .5, 0.0425, 0, 0.012, 0.004, 3.1, 0x6f4030);   // the slab goes down into sloping ground; a red polished floor
  k.box(0, 1.37, -D, W * 2 + .16, 2.7, 0.12, w); k.box(0, 1.37, -D + .075, W * 2 - .1, 2.6, 0.03, INSIDE); for (const s of [-1, 1]) { k.box(s * W, 1.37, 0, 0.12, 2.7, D * 2, w); k.box(s * (W - .075), 1.37, 0, 0.03, 2.6, D * 2 - .1, INSIDE); }
  for (const [a, b, y, h] of [[-W, -1.7, 1.37, 2.7], [-1.7, .55, .57, 1.1], [.55, d0, 1.37, 2.7], [d1, W, 1.37, 2.7], [-1.7, .55, 2.45, .54], [d0, d1, 2.45, .54]]) { k.box((a + b) / 2, y, D, b - a, h, 0.12, w); k.box((a + b) / 2, y, D - .075, b - a, h, 0.03, INSIDE); }
  k.box(-.56, 0.4, D + 0.07, 3.2, 0.6, 0.02, 0x35302b); for (const x of [d0, d1]) k.box(x, 1.1, D, .05, 2.2, .17, 0x5b4430); k.box((d0 + d1) / 2, 2.2, D, .95, .05, .17, 0x5b4430); k.box(d1 + .02, 1.1, D + .48, .04, 2.1, .86, 0x6f5238);   // the door stands open against the wall
  k.box(-.57, 1.14, D + 0.12, 2.4, 0.07, 0.46, 0x9a7a52); for (let i = -5; i <= 5; i++) k.box(-.57 + i * 0.2, 1.66, D + 0.03, 0.022, 1.04, 0.022, 0xd9d6cc); for (const y of [1.45, 1.92]) k.box(-.57, y, D + 0.03, 2.25, 0.022, 0.022, 0xd9d6cc);
  for (let r = 0; r < 5; r++) { k.box(0, 0.42 + r * 0.42, -D + 0.3, 4.1, 0.035, 0.36, 0x7d6748); for (let i = 0; i < 26; i++) { const q = h1(i, r, v), z = -D + 0.36 + (h1(i, r, v + 9) - .5) * .06, h = 0.16 + q * 0.13, c = GOODS[Math.floor(q * 97) % 7], x = -1.94 + i * 0.155; if (q > .93) continue; const round=Math.floor(i / 4 + r) % 3 === 0, id=shelfSlotLabel(i,r,v,h1,round), frame={kind:round?'round':'front',x,y:.44+r*.42+h/2,z,w:.1+q*.04,h}; if (round) { k.cyl(x, 0.44 + r * 0.42 + h / 2, z, .045 + q * .015, h, c, 0, 9); tagPackage(k.parts.at(-1),id,frame); k.cyl(x, 0.44 + r * 0.42 + h / 2, z, .047 + q * .015, h * .4, 0xf4f0e4, 0, 9); tagPackage(k.parts.at(-1),id,frame); } else { k.box(x, 0.44 + r * 0.42 + h / 2, z, 0.1 + q * 0.04, h, 0.12, c); tagPackage(k.parts.at(-1),id,frame); k.box(x, 0.44 + r * 0.42 + h * .55, z + .061, 0.07, h * .3, 0.004, 0xf4f0e4); tagPackage(k.parts.at(-1),id,frame); } } }
  k.box(.35, .48, .33, .4, .92, 2.36, 0x8a6a48); k.box(.35, .97, .33, .5, .05, 2.42, 0xc9b48c); k.box(.36, 1.1, 1.1, .3, .2, .3, 0x2c2f33); k.box(.3, 1.24, 1.1, .16, .1, .26, 0x3f7d4a, 0, 0); for (let i = 0; i < 4; i++) { k.cyl(.36, 1.17, .1 + i * .19, .06, .06, 0xdfe8ea, 0, 12); k.cyl(.36, 1.07, .1 + i * .19, .065, .15, GOODS[(i * 2 + v) % 6], 0, 12); k.cyl(.36, 1.215, .1 + i * .19, .068, .03, 0xb8342c, 0, 12); } for (let i = 0; i < 3; i++) { k.box(.36, 1.03 + i * .001, -.35 - i * .2, .3, .09, .17, 0xd8a55c); tagPackage(k.parts.at(-1),'breadbetter',{kind:'top',x:.36,z:-.35-i*.2,w:.3,d:.17}); }   // the till, sweets in jars, bread
  k.box(2.0, 1.3, -.2, .16, .03, 1.7, 0x7d6748); k.box(2.0, 1.75, -.2, .16, .03, 1.7, 0x7d6748); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { k.box(2.0, 1.4 + r * .45, -.92 + i * .18, .1, .17, .12, GOODS[(i + r * 3 + v) % 7]); tagPackage(k.parts.at(-1),shelfSlotLabel(i,r+1,v,h1,false),{kind:'side',y:1.4+r*.45,z:-.92+i*.18,h:.17,d:.12}); } for (let i = 0; i < 7; i++) k.box(-1.4 + i * .3, 2.42, -.75, .16, .24, .03, GOODS[(i * 3 + v) % 7]); k.box(-.5, 2.56, -.75, 2.2, .015, .015, 0x555555);
  for (let i = 0; i < 13; i++) k.box(-2.7 + i * 0.45, 2.86 + (i % 2) * 0.025, 0.55, 0.46, 0.05, 5, i % 2 ? 0x8f9391 : 0x7c807e, 0.07); for (const s of [-1, 1]) k.cyl(s * 2.45, 1.35, 2.85, 0.045, 2.7, 0x6d5a42);
  k.box(-2.7, 0.95, 1.1, 0.7, 1.75, 0.66, 0xe9ecec); k.box(-2.7, 1.05, 1.44, 0.56, 1.35, 0.02, 0x3e6070);   // the fridge
  for (let i = 0; i < 3; i++) { k.cyl(2.72, 0.42, -0.9 + i * 0.42, 0.17, 0.66, i % 2 ? 0x4b7fa8 : 0xc7cac6); } k.box(2.92, 0.5, -0.5, 0.03, 0.9, 1.5, 0x5a5d5a);
  for (const [x, y, z, c] of [[.72, 0.18, 1.98, 0xb23a2e], [.72, 0.48, 1.98, 0x2f6d9c], [.26, 0.18, 2.0, 0xe0b23a]]) k.box(x, y, z, 0.42, 0.28, 0.32, c);
  k.box(-1.9, 0.48, 2.5, 0.46, 0.05, 0.46, 0xeeeeea); k.box(-1.9, 0.78, 2.28, 0.46, 0.55, 0.04, 0xeeeeea); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) k.box(-1.9 + a, 0.26, 2.5 + b, 0.04, 0.44, 0.04, 0xeeeeea);
  k.parts.forEach(ensurePackageUV); return k.done();
}
/* A gun shop in the same footprint as a spaza: dark shutters, a steel counter, a pegboard wall with Core's own guns on it (added when you are close). */
function gunshop() {
  const k = kit(), w = 0x3b4043, in_ = 0xc9c4b4, W = 2.2, D = 1.6, [d0, d1] = DOOR, br = 0xb08a55;
  k.box(0, -0.47, 0.3, 5, 1, 4.6, 0x77746e); k.box(0, 0.035, 0, 4.3, 0.012, 3.1, 0x5a5854); k.box(0, 1.42, -D, W * 2 + .16, 2.8, 0.12, w); for (const s of [-1, 1]) { k.box(s * W, 1.42, 0, 0.12, 2.8, D * 2, w); k.box(s * (W - .075), 1.42, 0, 0.03, 2.7, D * 2 - .1, in_); }
  for (const [a, b, y, h] of [[-W, -1.7, 1.42, 2.8], [-1.7, .55, .5, .96], [.55, d0, 1.42, 2.8], [d1, W, 1.42, 2.8], [-1.7, .55, 2.5, .64], [d0, d1, 2.5, .64]]) { k.box((a + b) / 2, y, D, b - a, h, 0.12, w); k.box((a + b) / 2, y, D - .075, b - a, h, 0.03, in_); }
  k.box(0, 1.42, -D + .075, W * 2 - .1, 2.7, .03, in_); k.box(0, 1.5, -D + .11, 4.0, 1.7, .03, 0xa88c62); for (let r = 0; r < 7; r++) for (let i = 0; i < 19; i++) k.box(-1.88 + i * .209, .78 + r * .24, -D + .127, .012, .012, .004, 0x2c2620); for (const y of [.63, 2.37]) k.box(0, y, -D + .12, 4.04, .05, .05, br);
  for (let i = -7; i <= 7; i++) k.box(-.575 + i * .15, 1.58, D + .02, .02, 1.2, .02, 0x23262a); for (const y of [1.0, 1.58, 2.16]) k.box(-.575, y, D + .02, 2.25, .03, .03, 0x23262a); for (const x of [d0, d1]) k.box(x, 1.1, D, .05, 2.2, .17, 0x23262a); k.box((d0 + d1) / 2, 2.2, D, .95, .05, .17, 0x23262a); k.box(d1 + .02, 1.1, D + .48, .04, 2.1, .86, 0x50555b); k.box(d1 - .005, 1.15, D + .8, .05, .3, .05, br);
  k.box(.35, .46, .33, .4, .88, 2.36, 0x2c2f33); k.box(.35, .93, .33, .5, .06, 2.42, br); k.box(.36, .97, .1, .34, .02, 1.1, 0x23412f); k.box(.36, 1.06, 1.2, .3, .2, .3, 0x202326); for (let i = 0; i < 3; i++) k.box(.36, 1.0, -.2 + i * .25, .1, .05, .16, [0x8a2f28, 0x2f4a6d, 0x4c5a3a][i]);
  for (let r = 0; r < 4; r++) { k.box(2.0, .5 + r * .45, -.2, .2, .03, 1.9, 0x2c2f33); for (let i = 0; i < 9; i++) { const q = h1(i, r, 31); if (q < .15) continue; k.box(2.0, .58 + r * .45, -1.05 + i * .21, .14, .12, .16, [0x8a2f28, 0xb08a55, 0x2f4a6d, 0x4c5a3a, 0xd9d2c0][Math.floor(q * 50) % 5]); k.box(1.925, .58 + r * .45, -1.05 + i * .21, .004, .05, .1, 0xe8e2d2); } }
  for (const x of [-1.6, -1.3]) k.box(x, .16, -1.2, .26, .24, .34, 0x4c5a3a); k.box(0, 2.88, .1, 4.9, .1, 3.9, 0x2a2d30); k.box(0, 2.5, D + .14, 4.5, .62, .1, 0x202326); for (const y of [2.17, 2.83]) k.box(0, y, D + .2, 4.5, .03, .03, br);
  return k.done();
}
const RACK = [['rifle', -1.35, 2.1], ['smg', -.35, 2.1], ['rifle', .55, 2.1], ['smg', 1.5, 2.1], ['shotgun', -1.35, 1.68], ['pistol', -.4, 1.68], ['revolver', .05, 1.68], ['shotgun', .95, 1.68], ['revolver', -1.5, 1.3], ['pistol', -1.05, 1.3], ['shotgun', -.2, 1.3], ['pistol', .65, 1.3], ['revolver', 1.1, 1.3], ['pistol', 1.55, 1.3]], ARMS = ['Klipspringer Arms', 'Drie Riviere Gunsmith', 'Ironwood Outfitters', 'Kudu Ridge Arms', 'Blesbok & Sons', 'Dassie Point Firearms', 'Rooikat Tactical'];
const walkIn = s => s.kind === 'spaza' || s.kind === 'guns';
/* A jeweller's front, 6.4 m wide, facing +z: dark stone, two barred windows with lit trays, a steel door. */
function jeweller() {
  const k = kit(), st = 0x23262a, br = 0xc9a45c; k.box(0, 0.06, 1.2, 6.8, 0.12, 3.6, 0x6d6a66); k.box(0, 1.85, -0.5, 6.4, 3.6, 0.5, st); k.box(0, 3.4, 0.2, 6.7, 0.75, 1.0, st); k.box(0, 3.02, 0.72, 6.7, 0.05, 0.04, br); k.box(0, 3.76, 0.72, 6.7, 0.05, 0.04, br);
  for (const s of [-1, 1]) { k.box(s * 3.1, 1.6, 0.1, 0.26, 3.1, 0.8, st); k.box(s * 1.92, 0.55, 0.22, 2.1, 0.95, 0.9, 0x34383d); k.box(s * 1.92, 1.05, 0.2, 2.0, 0.05, 0.8, 0xf0e9d8); k.box(s * 1.92, 1.9, -0.2, 2.1, 1.7, 0.04, 0x4c3f30);
    for (let i = 0; i < 4; i++) { const x = s * 1.92 - 0.72 + i * 0.48; k.box(x, 1.16, 0.2, 0.3, 0.16, 0.34, 0x5a1f2a, 0.3); k.cyl(x, 1.31, 0.24, 0.055, 0.03, 0xf3cf74, 0, 8); k.box(x, 1.42, 0.14, 0.05, 0.05, 0.05, 0xcfeef5, 0.7, 0.7); }
    for (let i = 0; i < 9; i++) k.box(s * 1.92 - 0.92 + i * 0.23, 1.9, 0.62, 0.02, 1.62, 0.02, br); }
  k.box(0, 1.32, 0, 1.3, 2.5, 0.12, 0x50555b); k.box(0, 1.32, 0.08, 0.05, 2.4, 0.03, 0x23262a); k.box(0.42, 1.2, 0.1, 0.05, 0.36, 0.06, br); return k.done();
}
export const sign = (text, bg, fg, w = 512, h = 96, font = '700 58px') => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font + ' "Helvetica Neue", Arial, sans-serif'; x.fillText(text, w / 2, h / 2 + 3, w - 28); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export class Stalls {
  constructor(world) {
    this.w = world; this.tiles = new Map(); this.group = new THREE.Group(); this.group.name = 'stalls'; this.geo = []; this.signs = new Map(); this.boards = new Set();
    this.mat = inShadow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })); this.night = { value: 0 }; this.signG = { spaza: new THREE.PlaneGeometry(4.1, 0.46), jeweller: new THREE.PlaneGeometry(4.6, 0.56) };
  }
  meshFor(s) {
    if (s.kind === 'resale') return resaleMesh(s, this.mat); if (big(s)) { const m = s.kind === 'gym' ? gymMesh(s, this.mat) : garageMesh(s, this.mat); m.rotation.y = s.yaw; this.boards.add(s.board.material); return m; }
    const g = new THREE.Group(), gun = s.kind === 'guns', key = s.kind === 'jeweller' ? 9 : gun ? 10 : s.variant, geo = this.geo[key] ||= key === 9 ? jeweller() : gun ? gunshop() : spaza(s.variant), body = new THREE.Mesh(geo, s.kind==='spaza' ? (this.pantryMat ||= inShadow(packageMaterial(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82})))) : this.mat); body.castShadow = body.receiveShadow = true;
    const sk = s.name; let m = this.signs.get(sk); if (!m) { const map = gun ? sign(s.name.toUpperCase(), '#202326', '#e0c48f', 512, 58, '600 34px') : s.kind === 'jeweller' ? sign(s.name.toUpperCase(), '#1b1d20', '#e5c98d', 512, 64, '500 34px') : sign(s.name, ['#f3efe2', '#1f3d36', '#7e2420', '#23355a'][s.variant % 4], ['#7e2420', '#f3e7b8', '#f7ecd0', '#f3efe2'][s.variant % 4]); m = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12, roughness: 0.7 }); this.signs.set(sk, m); }
    const board = new THREE.Mesh(this.signG[gun ? 'spaza' : s.kind], m); if (s.kind === 'jeweller') board.position.set(0, 3.4, 0.715); else { board.position.set(0, 2.5, gun ? 1.795 : 1.7); const lamp = new THREE.Mesh(this.tube ||= new THREE.BoxGeometry(.06, .05, 1.2), this.tubeM ||= new THREE.MeshBasicMaterial({ color: 0xfff1d2 })); lamp.position.set(.9, 2.6, 0); g.add(lamp); } g.add(body, board); g.rotation.y = s.yaw; return g;
  }
  /* the shops of one tile, found once when it is near. Well inside its own ground: a building of the next square can reach over the edge, and that square may not have arrived yet */
  plan(t) {
    const w = this.w, out = [], home = (x, z) => x > t.ox + 26 && z > t.oz + 26 && x < t.ox + w.T - 26 && z < t.oz + w.T - 26, ok = (x, z, r) => home(x, z) && w.surface.vegetationOk(x, z, r) && !w.bi.inside(x, z) && w.heightAt(x, z) > 1, flat = (x, z) => { const h = w.heightAt(x, z); return [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => Math.abs(w.heightAt(x + a, z + b) - h) < 0.55); };
    /* a shop you walk into stands level with the ground at its door: its whole floor, and the bit of street in front of it, within a step of each other. fx, fz: the way it faces */
    const step = (x, z, fx, fz, tol) => { let lo = 1e9, hi = -1e9; for (const a of [-2.5, 0, 2.5]) for (const b of [-2, 0, 2, 3.6]) { const h = w.pavement(x + fz * a + fx * b, z - fx * a + fz * b, w.heightAt(x + fz * a + fx * b, z - fx * a + fz * b)); lo = Math.min(lo, h); hi = Math.max(hi, h); if (hi - lo > tol) return null; } return hi; };
    const edges = (w.graph.byTile.get(t.key) || []).filter(e => /^(residential|living_street|unclassified|tertiary)$/.test(e.c) && e.len > 26), n = Math.min(9, Math.ceil(edges.length / 12));
    const order = edges.map(e => [h1(Math.round(e.a.x * 3), Math.round(e.a.z * 3), Math.round(e.b.x)), e]).sort((a, b) => a[0] - b[0]);
    // first the big ones, which need a level plot beside a street: a fight gym in about three of five squares, a drive-in mechanic in about four of five. The small shops fit in round them
    const plot = (salt, share, off0, xs, zs, r, tol, make) => {
      if (h1(Math.round(t.ox / w.T), Math.round(t.oz / w.T), salt) >= share) return; const lvl = xs.flatMap(a => zs.map(b => [a, b])), edge = Math.max(...xs) + 2; for (const [, e] of order) { const dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len; for (const side of [1, -1]) for (const f of [.5, .25, .75, .38, .62]) { const off = carriageWidth(e.r) / 2 + off0, x = e.a.x + (e.b.x - e.a.x) * f - dz * off * side, z = e.a.z + (e.b.z - e.a.z) * f + dx * off * side, yaw = Math.atan2(dz * side, -dx * side), c = Math.cos(yaw), q = Math.sin(yaw); if (x < t.ox + edge || z < t.oz + edge || x > t.ox + w.T - edge || z > t.oz + w.T - edge || out.some(o => Math.hypot(o.x - x, o.z - z) < 11 + r)) continue; let lo = 1e9, hi = -1e9;
        if (lvl.some(([a, b]) => { const X = x + c * a + q * b, Z = z - q * a + c * b; if (!ok(X, Z, 1.3)) return true; const h = w.heightAt(X, Z); lo = Math.min(lo, h); hi = Math.max(hi, h); return hi - lo > tol; })) continue; const seed = h1(Math.round(x), Math.round(z), 12); out.push({ x, z, y: hi + .04, yaw, seed, r, variant: 0, road: e.r.name || '', ...make(Math.round(x) + '_' + Math.round(z), Math.floor(seed * 997)) }); return; } } };
    plot(91, .62, 8.4, [-7, -3.5, 0, 3.5, 7], [-5, -1.6, 1.8, 5.2], 6, .5, (id, n) => ({ id: 'f' + id, kind: 'gym', name: NAMES[n % NAMES.length], stand: [1.0, 3.3] }));
    plot(57, .82, 9.4, [-4.2, -1.4, 1.4, 4.2], [-5.6, -2.4, 1.2, 4.6], 5, .5, (id, n) => ({ id: 'c' + id, kind: 'garage', name: GNAMES[n % GNAMES.length] }));
    plot(58, .45, 9.4, [-4.2, -1.4, 1.4, 4.2], [-5.6, -2.4, 1.2, 4.6], 5, .5, (id, n) => ({ id: 'c' + id, kind: 'garage', name: GNAMES[n % GNAMES.length] }));
    for (const q of t.stations || []) { const g = this.bay(t, q, out); if (g) out.push(g); }
    const bigs = out.length;
    for (const [r, e] of order) {
      if (out.length - bigs >= n) break; const dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len;
      let Y = null; spot: for (const tol of [.16, .28]) for (const f of [.35 + r * .3, .2, .8, .5]) for (const side of r > 0.5 ? [1, -1] : [-1, 1]) { const off = carriageWidth(e.r) / 2 + 5.1, x = e.a.x + (e.b.x - e.a.x) * f - dz * off * side, z = e.a.z + (e.b.z - e.a.z) * f + dx * off * side; if (!ok(x, z, 2.7) || out.some(o => Math.hypot(o.x - x, o.z - z) < (o.r ? 11 + o.r : 78)) || (Y = step(x, z, dz * side, -dx * side, tol)) === null) continue;
        const seed = h1(Math.round(x), Math.round(z), 5); out.push({ id: 's' + Math.round(x) + '_' + Math.round(z), kind: 'spaza', x, z, y: Y + .02, yaw: Math.atan2(dz * side, -dx * side), seed, variant: Math.floor(seed * 6), name: SPAZAS[Math.floor(seed * 997) % SPAZAS.length], road: e.r.name || '' }); break spot; }
    }
    // nearly every square with houses has a gun shop on the first good spot no spaza took, and one in three has a second well away from it
    if (out.length > bigs) for (const [salt, share] of [[77, .9], [78, .34]]) if (h1(Math.round(t.ox / w.T), Math.round(t.oz / w.T), salt) < share) { let Y = null; seekGun: for (const tol of [.16, .3]) for (const [r, e] of order) { const dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len; for (const f of [.3 + r * .4, .2, .8]) for (const side of [1, -1]) { const off = carriageWidth(e.r) / 2 + 5.1, x = e.a.x + (e.b.x - e.a.x) * f - dz * off * side, z = e.a.z + (e.b.z - e.a.z) * f + dx * off * side; if (!ok(x, z, 2.7) || out.some(o => Math.hypot(o.x - x, o.z - z) < (o.kind === 'guns' ? 260 : 24 + (o.r || 0))) || (Y = step(x, z, dz * side, -dx * side, tol)) === null) continue;
      const seed = h1(Math.round(x), Math.round(z), 6); out.push({ id: 'g' + Math.round(x) + '_' + Math.round(z), kind: 'guns', x, z, y: Y + .02, yaw: Math.atan2(dz * side, -dx * side), seed, variant: 0, name: ARMS[Math.floor(seed * 997) % ARMS.length], road: e.r.name || '' }); break seekGun; } } }
    // jewellers: at the real ones, on the pavement side of the nearest street
    let j = 0; for (const p of t.data.pois || []) {
      if (p.k !== 'shop:jewelry' || j >= 3) continue; const px = t.ox + p.x / 10, pz = t.oz + p.z / 10, r = w.graph.nearest(px, pz, 90, true); if (!r) continue; const e = r.edge, dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len;
      seek: for (const along of [0, 9, -9, 18, -18, 30, -30, 45, -45]) for (const side of [1, -1]) for (const back of [4.6, 6.5, 9]) { const off = carriageWidth(e.r) / 2 + back, x = r.x + dx * along - dz * off * side, z = r.z + dz * along + dx * off * side; if (!home(x, z) || w.bi.inside(x, z) || !w.graph.clearOfRoads(x, z, 1.6) || w.heightAt(x, z) < 1 || !flat(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 22)) continue; if ([[2.9, 0], [-2.9, 0]].some(([a]) => w.bi.inside(x + dx * a, z + dz * a))) continue;
        out.push({ id: 'j' + Math.round(x) + '_' + Math.round(z), kind: 'jeweller', x, z, y: w.heightAt(x, z), yaw: Math.atan2(dz * side, -dx * side), seed: h1(Math.round(x), Math.round(z), 8), variant: 0, name: 'Blackwater Jewellers', road: e.r.name || '' }); j++; break seek; }
    }
    /* Cash Confusers, in a little over half of the squares, on ground nothing above wanted */
    plot(63, .62, 7.6, [-2.9, 0, 2.9], [-3, 0, 3.2, 4.4], 3.2, .75, (id, n) => { const seed = h1(n, 3, 61), q = w.regionKey; return { id: 'r' + id, kind: 'resale', name: branch(seed), stand: RKEEP, front: q === 'durban' ? 1 : q === 'capetown' ? n % 3 === 1 ? 2 : 0 : n % 3 === 1 ? 0 : 2, fit: n % 2 }; });
    return out;
  }
  /* a drive-in mechanic beside a petrol station: on level open ground round the canopy, with its roller door towards the forecourt or the road so that a car can get to it */
  bay(t, q, out) {
    const w = this.w, box = (s, x, z, p) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = x - t.ox - s.x, b = z - t.oz - s.z; return Math.abs(a * c - b * n) < s.hx + p && Math.abs(a * n + b * c) < s.hz + p; }, free = (x, z) => !w.bi.inside(x, z) && w.graph.clearOfRoads(x, z, 1) && !box(q, x, z, 1.4) && !(q.shop && box(q.shop, x, z, 1.6)) && w.heightAt(x, z) > 1;
    for (const gap of [7, 10, 14, 19, 25]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const slide of [0, 6, -6, 12, -12, 20, -20]) {
      const [lx, lz] = dx ? [dx * (q.hx + gap), slide] : [slide, dz * (q.hz + gap)], c0 = Math.cos(q.yaw), n0 = Math.sin(q.yaw), x = t.ox + q.x + lx * c0 + lz * n0, z = t.oz + q.z - lx * n0 + lz * c0; if (x < t.ox + 12 || z < t.oz + 12 || x > t.ox + w.T - 12 || z > t.oz + w.T - 12 || out.some(o => Math.hypot(o.x - x, o.z - z) < 9 + (o.r || 5))) continue;
      for (const turn of dx ? [-dx * Math.PI / 2, 0, Math.PI] : [dz > 0 ? Math.PI : 0, Math.PI / 2, -Math.PI / 2]) { const yaw = q.yaw + turn, c = Math.cos(yaw), n = Math.sin(yaw), P = (a, b) => [x + c * a + n * b, z - n * a + c * b]; let lo = 1e9, hi = -1e9;
        if ([-4.4, 0, 4.4].some(a => [-6, -3, 0, 3, 6].some(b => { const p = P(a, b); if (!free(...p)) return true; const h = w.heightAt(...p); lo = Math.min(lo, h); hi = Math.max(hi, h); return hi - lo > .7; }))) continue;
        let way = false; for (let b = 7; b <= 16 && !way; b += 1.5) { if ([-2, 0, 2].some(a => w.bi.inside(...P(a, b)))) break; const p = P(0, b); if (Math.abs(w.heightAt(...p) - hi) > 1.1) break; way = b > 8 && (box(q, ...p, 4) || !w.graph.clearOfRoads(...p, 0)); } if (!way) continue;
        const seed = h1(Math.round(x), Math.round(z), 14); return { id: 'c' + Math.round(x) + '_' + Math.round(z), kind: 'garage', x, z, y: hi + .04, yaw, seed, r: 5, variant: 0, road: q.name, name: GNAMES[Math.floor(seed * 997) % GNAMES.length], station: q.id }; } }
    return null;
  }
  /* the shops of a square, chosen the first time anybody asks: whatever else stands in its streets has to ask first */
  of(t) { let l = this.tiles.get(t); if (!l) this.tiles.set(t, l = this.plan(t)); return l; }
  /* the ground a shop and its door need, in region metres; the same strip weed() keeps free of plants */
  door(x, z, pad = 0) { if (this.w.hospitals?.claims(x, z, pad)) return true; for (const s of this.all()) { const dx = x - s.x, dz = z - s.z, G = big(s); if (dx * dx + dz * dz > (G ? 220 : 64)) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = Math.abs(dx * c - dz * q) - pad, b = dx * q + dz * c; if (G ? a < G[0] + 1.6 && b > -G[1] - 1.6 - pad && b < 9.6 + pad : a < 4.2 && b > -3 - pad && b < 5.5 + pad) return true; } return false; }
  update(x, z) {
    const w = this.w;
    for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.data || this.tiles.has(t)) continue; if (Math.hypot(Math.max(t.ox - x, 0, x - t.ox - w.T), Math.max(t.oz - z, 0, z - t.oz - w.T)) > 420) continue; const l = this.of(t); if (l.some(s => Math.hypot(s.x - x, s.z - z) < 80)) for (const f of [w.grass, w.blades]) if (f) f.key = ''; break; }   // one tile per pass
    for (const [t, list] of this.tiles) { const gone = w.tiles.get(t.key) !== t; if (!gone && list.length && (t.flora !== list.flora || t.props !== list.props || t.props?.children.length !== list.parts)) { list.flora = t.flora; list.props = t.props; list.parts = t.props?.children.length; this.weed(t, list); } for (const s of [...list]) { if (!gone && !s.mesh && !s.r && w.bi.inside(s.x, s.z)) { list.splice(list.indexOf(s), 1); continue; }   /* a building of the next square reaches over the edge */ const near = !gone && Math.hypot(s.x - x, s.z - z) < 380; if (near && !s.mesh) { s.mesh = this.meshFor(s); this.group.add(s.mesh); } else if (!near && s.mesh) { s.mesh.removeFromParent(); s.mesh = null; } if (s.kind === 'guns') this.stock(s, x, z); if (s.kind === 'resale' && s.mesh) dressShop(s, w.stage?.resale, Math.hypot(s.x - x, s.z - z), w.a.env.day); if (s.mesh) s.mesh.position.set(s.x - w.origin.x, s.y - 0.02, s.z - w.origin.z); } if (gone) this.tiles.delete(t); }
    const n = 0.12 + 0.85 * (1 - w.a.env.day); for (const m of this.signs.values()) m.emissiveIntensity = n; for (const m of this.boards) m.emissiveIntensity = n;
  }
  /* no tree or bush grows through a shop or across its door. Run again whenever the square's plants were rebuilt. */
  weed(t, list) {
    const M = new THREE.Matrix4(), e = M.elements; let cut = 0; for (const root of [t.flora, t.props]) root?.traverse(m => { if (!m.isInstancedMesh || (root === t.props && !m.userData.species)) return; let hit = false;
      for (let i = 0; i < m.instanceMatrix.count; i++) { m.getMatrixAt(i, M); const x = e[12] + t.ox, z = e[14] + t.oz; for (const s of list) { const dx = x - s.x, dz = z - s.z, G = big(s); if (dx * dx + dz * dz > (G ? 180 : 49)) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = Math.abs(dx * c - dz * q), b = dx * q + dz * c; if (G ? a < G[0] + 1.6 && b > -G[1] - 1.6 && b < 9.6 : a < 4.2 && b > -3 && b < 5.5) { e.fill(0, 0, 12); m.setMatrixAt(i, M); hit = true; cut++; break; } } } if (hit) m.instanceMatrix.needsUpdate = true; });
    if (cut) this.w.flora.at = null; return cut;
  }
  /* the guns on the wall are Core's models, hung only while you are near enough to see them */
  stock(s, x, z) {
    const on = s.mesh && Math.hypot(s.x - x, s.z - z) < 45; if (on && !s.rack) { s.rack = new THREE.Group(); for (const [id, a, b] of RACK) { const m = loose(id); m.position.set(a, b, -1.42); m.rotation.y = Math.PI / 2; s.rack.add(m); } s.mesh.add(s.rack); }
    else if (!on && s.rack) { for (const m of s.rack.children) { m.userData.gone = true; m.traverse(o => o.geometry?.dispose()); } s.rack.removeFromParent(); s.rack = null; }
  }
  *all() { for (const l of this.tiles.values()) yield* l; for (const c of this.w.wilds.chunks.values()) if (c.town) yield* c.town.stalls; }   // town shops stand in the generated country (dorp.js)
  near(x, z, r, kind) { let best = null; for (const s of this.all()) { if (kind && s.kind !== kind) continue; const d = Math.max(0, Math.hypot(s.x - x, s.z - z) - (s.r || 0)); if (d < r) { r = d; best = s; } } return best; }
  /* where the customer stands */
  front(s, d = s.kind === 'jeweller' ? 1.7 : s.kind === 'resale' ? RFRONT : 2.7) { return { x: s.x + Math.sin(s.yaw) * d, z: s.z + Math.cos(s.yaw) * d }; }
  /* the spaza whose floor this point is on: its slab, or with `room` only between its walls */
  inside(x, z, room = false) { for (const l of this.tiles.values()) for (const s of l) { const H = big(s); if (H && s.mesh && (!room || s.kind === 'resale') && Math.abs(x - s.x) < 10 && Math.abs(z - s.z) < 10) { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = (x - s.x) * c - (z - s.z) * q, b = (x - s.x) * q + (z - s.z) * c; if (room ? Math.abs(a) < 2.88 && Math.abs(b) < 2.92 : Math.abs(a) < H[0] && b > -H[1] && b < H[1] + (s.kind === 'gym' ? .5 : s.kind === 'resale' ? .2 : 1.6)) return s; } if (!s.mesh || !walkIn(s)) continue; const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 12) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = dx * c - dz * q, b = dx * q + dz * c; if (room ? Math.abs(a) < 2.14 && Math.abs(b) < 1.62 : Math.abs(a) < 2.5 && b > -2 && b < 2.6) return s; } return null; }
  /* solid boxes near a point, for the walker and the car */
  boxes(x, z) { const out = []; for (const c of this.w.wilds.chunks.values()) if (c.town) for (const b of c.town.solids) if (Math.abs(b.c[0] - x) < 28 && Math.abs(b.c[2] - z) < 28) out.push(b);
    for (const s of this.all()) if (!s.built && Math.abs(s.x - x) < 9 + (s.r || 0) && Math.abs(s.z - z) < 9 + (s.r || 0)) if (walkIn(s) || big(s)) { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), Q = [0, Math.sin(s.yaw / 2), 0, Math.cos(s.yaw / 2)]; for (const [a, b, hw, hd, hh, y] of s.kind === 'gym' ? SOLID : s.kind === 'resale' ? rsolid(s) : s.kind === 'garage' ? s.up > .8 ? GSOLID : [...GSOLID, GDOOR] : s.kind === 'guns' ? SPAZA.slice(0, 7) : SPAZA) out.push({ c: [s.x + c * a + q * b, s.y + y, s.z - q * a + c * b], h: [hw, hh, hd], q: Q }); } else out.push({ c: [s.x, s.y + 1.4, s.z], h: [3.2, 1.9, 0.75], q: [0, Math.sin(s.yaw / 2), 0, Math.cos(s.yaw / 2)] }); return out; }
  clear() { for (const l of this.tiles.values()) for (const s of l) s.mesh?.removeFromParent(); this.tiles.clear(); }
}
