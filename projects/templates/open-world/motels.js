// Roadside motels: a long low block of rooms with a covered walkway, a door, a window and an air conditioner each, numbered parking in front and an office at one end. The bulb sign is marquee.js. Invented, like the names.
import * as THREE from 'three';
import { kit } from './stalls.js';

/* walls, trim, doors */
export const MOTELS = [[0xe9d3a6, 0x2f6d75, 0xc8552f], [0xcfe0da, 0xb5452f, 0x2b4a5c], [0xe8b9a2, 0xf4ecd8, 0x2f5a50]];
/* half width and half depth of the plot; the front faces +z */
export const LOT = [15.4, 10.6];
const N = 7, BAY = 3.6, X0 = -11.6, B = -6.2, D = 3;
/* solid boxes in the plot: x, z, half width, half height, half depth */
export const WALLS = [[.4, B, 14.2, 1.6, D], [-8.2, 8.9, .5, .5, .34], ...[-13.6, -6.4, .8, 8, 14.4].map(x => [x, B + D + 1.95, .08, 1.4, .08])];
/* where the sign stands: x, z, which boards of marquee.js say motel or rooms */
export const SIGN = [12.4, 8.6, [0, 1, 5]];
const room = i => X0 + i * BAY;
/* the motel's own floor at a point of its plot: the walkway is a step up, the tar slopes off at its edges. Null outside */
export function floorOf([x, y, z, yaw], X, Z) {
  const dx = X - x, dz = Z - z, c = Math.cos(yaw), s = Math.sin(yaw), u = dx * c - dz * s, v = dx * s + dz * c, out = Math.max(Math.abs(u) - 15.4, Math.abs(v) - 10.6, 0); if (out > 1.5) return null; return v > B + D - .15 && v < B + D + 2.15 && Math.abs(u - .4) < 14.5 ? y + .2 : y + .03 - out * .7;
}
/* the seven rooms of a motel standing at [x, y, z, yaw], as places indoors.js can let you into: the same shape as a small house with its door off to one side */
export function rooms([x, y, z, yaw], key = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c }), f = B + D, w = 3.4, d = 5.6;
  return Array.from({ length: N }, (_, i) => { const seed = Math.abs(Math.round(x * 7.3) * 31 + Math.round(z * 5.9) * 17 + key + i * 7919) % 1000003, m = at(room(i), f - .1 - d / 2), p = at(room(i) - .95, f); return { id: -(1e6 + seed), room: i + 1, number: i + 1, kind: 'house', seed, h: 3.2, floors: 1, y: y + .22, f: { ...p, nx: s, nz: c, yaw, i: 0, len: w }, F: { ...m, yaw, w, d, door: -.95, motel: true } }; });
}

function house([wall, trim, door]) {
  const k = kit(), tin = 0x8f9a9c, tar = 0x55524e, W = 14.2;
  k.box(0, -.62, 0, 30.8, 1.3, 21.2, tar); k.box(.4, .1, B + D + 1, 29, .2, 2.3, 0xa59f93); k.box(.4, 1.6, B, W * 2, 3.2, D * 2, wall); k.box(.4, .32, B, W * 2 + .06, .6, D * 2 + .06, trim);
  k.box(.4, 3.32, B + .6, W * 2 + .9, .14, D * 2 + 3.6, tin, .035); k.box(.4, 3.3, B + D + 2.38, W * 2 + .94, .42, .1, trim); for (let i = 0; i <= 40; i++) k.box(.4 - W - .3 + i * (W * 2 + .6) / 40, 3.42, B + .6, .04, .05, D * 2 + 3.5, 0xa9b3b4, .035);
  for (const x of [-13.6, -6.4, .8, 8, 14.4]) k.box(x, 1.6, B + D + 1.95, .12, 3, .12, trim); const f = B + D;
  for (let i = 0; i < N; i++) { const x = room(i); k.box(x - .95, 1.25, f + .03, .92, 2.1, .08, door); k.box(x - .62, 1.2, f + .09, .06, .06, .06, 0xd8c48a); k.box(x - .95, 2.36, f + .03, 1.06, .1, .1, trim); k.box(x + .75, 1.65, f + .02, 1.7, 1.2, .06, 0x26323a); for (const s of [-1, 1]) k.box(x + .75 + s * .88, 1.65, f + .05, .08, 1.32, .1, trim); k.box(x + .75, 2.3, f + .05, 1.84, .08, .1, trim); k.box(x + .75, 1, f + .07, 1.84, .08, .16, trim); k.box(x + .75, .68, f + .16, .72, .42, .34, 0xd9d6cc); for (let j = 0; j < 4; j++) k.box(x + .75, .55 + j * .08, f + .335, .64, .025, .01, 0x8a8a84);
    if (i % 2) { k.box(x + .75, .5, f + .95, .46, .05, .46, 0xeeeeea); k.box(x + .75, .78, f + .74, .46, .52, .04, 0xeeeeea); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) k.box(x + .75 + a, .34, f + .95 + b, .04, .3, .04, 0xeeeeea); }
    k.box(x - 1.8, .025, 1.9, .1, .02, 4.6, 0xe9e6da); k.box(x, .09, -.2, 1.7, .13, .18, 0xbdb8ab); }
  k.box(room(N - 1) + 1.8, .025, 1.9, .1, .02, 4.6, 0xe9e6da);
  // the office at the right end: a wide window, a door, two vending machines
  k.box(13.1, 1.5, f + .03, 2.2, 1.6, .08, 0x26323a); k.box(13.1, 2.36, f + .06, 2.4, .1, .12, trim); k.box(13.1, .66, f + .06, 2.4, .1, .12, trim); for (const [x, c] of [[-13.2, 0xb8342c], [-14.05, 0x2f6d9c]]) { k.box(x + .2, 1.1, f + .45, .76, 1.8, .7, c); k.box(x + .1, 1.3, f + .81, .46, 1.1, .02, 0xdfe8ea); }
  k.box(-8.2, .46, 8.9, 1, .9, .68, 0xb9b2a2); k.ball(-8.2, 1.15, 8.9, .5, 0x6f8a4c); k.ball(-7.95, 1.4, 8.9, .32, 0x7f9a55);   // a planter at the way in
  return k.done();
}
/* what is lit after dark: some of the rooms, a lamp over every door, the office */
function lamps(which) { const k = kit(), f = B + D; for (let i = 0; i < N; i++) { k.box(room(i) - .95, 2.62, f + .14, .22, .14, .18, 0xffffff); if ((i * 5 + which * 3) % 7 < 3) k.box(room(i) + .75, 1.65, f + .06, 1.62, 1.14, .02, 0xffffff); } k.box(13.1, 1.5, f + .08, 2.1, 1.5, .02, 0xffffff); return k.done(); }
let S = null; const shared = () => S ||= { houses: MOTELS.map(house), lamps: MOTELS.map((_, i) => lamps(i)), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), glow: new THREE.MeshStandardMaterial({ color: 0x8b8878, emissive: 0xffbe6e, emissiveIntensity: 0, roughness: .4 }) };
/* k: 0 by day, 1 in the dark */
export const lightMotels = k => { if (S) S.glow.emissiveIntensity = k * 2.2; };
/* list: [x, y, z, yaw, which] in tile metres */
export function motels(list) {
  const s = shared(), g = new THREE.Group(), M = new THREE.Matrix4(); g.name = 'motels'; MOTELS.forEach((_, i) => { const l = list.filter(q => q[4] === i); if (l.length) for (const [geo, mat, sh] of [[s.houses[i], s.paint, true], [s.lamps[i], s.glow, false]]) { const m = new THREE.InstancedMesh(geo, mat, l.length); m.userData.shared = true; l.forEach((q, n) => m.setMatrixAt(n, M.makeRotationY(q[3]).setPosition(q[0], q[1], q[2]))); m.castShadow = m.receiveShadow = sh; m.computeBoundingSphere(); g.add(m); } }); return g;
}
