// The parts of the flat that make it a home: a bathroom behind the bedroom, a made bed, a terrace with a braai, chairs and lights.
// Suite coordinates, metres. `k` comes from penthouse.js: { box, pot, add, solid }; batch 0 matte, 1 glass, 2 glowing, 3 metal, 4 glazed.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const BRAAI = { x: 6.0, z: 6.55 };
const WHITE = 0xf4f2ec, STEEL = 0xb9bdbf, TILE = 0xcfd3cf, SLATE = 0x4d5355, OAK = 0x925a38, LINEN = 0xe9e2d4;

export function rooms(k) {
  const { add, box, solid } = k;
  const soft = (x, y, z, w, h, d, r, col, rz = 0, ry = 0, batch = 0) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05)).rotateX(rz).rotateY(ry), col, x, y + h / 2, z, batch);
  const cyl = (x, y, z, r0, r1, h, col, batch = 3, n = 20) => add(new THREE.CylinderGeometry(r1, r0, h, n), col, x, y + h / 2, z, batch);
  const bowl = (x, y, z, pts, col, sx = 1, sz = 1, batch = 4) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 36).scale(sx, 1, sz), col, x, y, z, batch);

  // ---- bathroom: x 3.5..6.55, z -2.6..0.7. The door is on the passage side. ----
  const X0 = 3.5, X1 = 6.55, Z0 = -2.6, Z1 = .7, H = 3.62;
  box((X0 + X1) / 2, 0, Z0, X1 - X0, H, .1, TILE, true); box((X0 + X1) / 2, 0, Z1, X1 - X0, H, .1, TILE, true);
  box(X0, 0, .075, .1, H, 1.25, TILE, true); box(X0, 0, -2.175, .1, H, .85, TILE, true); box(X0, 2.2, -1.15, .1, H - 2.2, 1.2, TILE);
  for (const z of [-1.76, -.54]) box(X0, 0, z, .16, 2.24, .06, OAK); box(X0, 2.2, -1.15, .16, .06, 1.28, OAK);
  box((X0 + X1) / 2, .002, (Z0 + Z1) / 2, X1 - X0 - .1, .012, Z1 - Z0 - .1, SLATE, false, 4);
  for (let i = 1; i < 5; i++) box(X0 + i * .61, .0145, (Z0 + Z1) / 2, .012, .002, Z1 - Z0 - .1, 0x7d8482); for (let i = 1; i < 6; i++) box((X0 + X1) / 2, .0145, Z0 + i * .55, X1 - X0 - .1, .002, .012, 0x7d8482);
  for (let r = 0; r < 7; r++) for (const z of [Z0 + .054, Z1 - .054]) box((X0 + X1) / 2, .3 + r * .3, z, X1 - X0 - .12, .008, .006, 0xb4b9b5);
  // vanity: two basins on an oak top, a wide mirror with light round it
  const vz = Z1 - .33; box(4.62, .42, vz, 1.9, .38, .5, OAK, true); box(4.62, .8, vz, 1.96, .05, .54, WHITE, false, 4); for (const e of [-.5, .5]) { box(4.62 + e, .46, vz - .256, .9, .3, .012, 0x7f4d30); box(4.62 + e, .7, vz - .27, .5, .018, .02, STEEL, false, 3);
    bowl(4.62 + e, .85, vz, [[0, .02], [.12, .025], [.18, .07], [.2, .125], [.215, .13], [.205, .06], [.13, 0], [0, 0]], WHITE); cyl(4.62 + e, .85, vz + .19, .014, .014, .27, STEEL); add(new THREE.CylinderGeometry(.011, .011, .16, 12).rotateX(Math.PI / 2), STEEL, 4.62 + e, 1.11, vz + .12, 3); }
  box(4.62, 1.18, Z1 - .075, 1.86, 1.06, .03, 0xffe6bd, false, 2); box(4.62, 1.21, Z1 - .092, 1.8, 1, .02, 0xaebfc4, false, 3);
  cyl(4.62, .85, vz - .02, .035, .035, .14, 0x9c6b46, 0); cyl(4.62, .99, vz - .02, .012, .012, .05, 0x222222, 0); soft(5.38, .85, vz, .22, .1, .3, .04, 0xd8cdb8);
  // toilet, against the passage wall end
  const tx = 4.35, tz = Z0 + .36; soft(tx, .4, Z0 + .17, .42, .44, .19, .05, WHITE, 0, 0, 4); bowl(tx, 0, tz + .16, [[0, 0], [.13, 0], [.14, .05], [.115, .18], [.16, .32], [.2, .39], [.2, .41], [.15, .41], [.13, .34], [.05, .24], [0, .23]], WHITE, 1, 1.28);
  add(new THREE.TorusGeometry(.165, .028, 10, 32).rotateX(Math.PI / 2).scale(1, .7, 1.28), 0xfbfaf6, tx, .425, tz + .16, 4); cyl(tx, .845, Z0 + .17, .03, .03, .012, STEEL); solid.push([tx, tz + .05, .56, .72]);
  add(new THREE.CylinderGeometry(.055, .055, .11, 16).rotateZ(Math.PI / 2), WHITE, tx + .42, .72, Z0 + .12, 0);
  // shower in the corner by the window: glass, a rain head, a drain
  const sx = 5.98, sz = Z0 + .62; box(sx, .012, sz, 1.1, .03, 1.1, 0x3a3f41); box(sx - .56, .03, sz, .02, 2.1, 1.12, 0xafcdd7, true, 1); box(sx - .56, 2.13, sz, .035, .035, 1.12, STEEL, false, 3); box(sx + .3, .03, sz + .56, .5, 2.1, .02, 0xafcdd7, true, 1);
  cyl(sx, 1.0, Z0 + .09, .013, .013, 1.3, STEEL); add(new THREE.CylinderGeometry(.013, .013, .42, 12).rotateX(Math.PI / 2), STEEL, sx, 2.3, Z0 + .28, 3); cyl(sx, 2.25, Z0 + .48, .15, .15, .02, STEEL); box(sx, 1.08, Z0 + .09, .2, .06, .06, STEEL, false, 3); cyl(sx, .042, sz, .05, .05, .004, STEEL); box(sx + .4, 1.05, Z0 + .11, .26, .02, .12, WHITE, false, 4); for (let i = 0; i < 3; i++) cyl(sx + .32 + i * .08, 1.07, Z0 + .11, .025, .022, .15, [0x5a6b52, 0xd9cdb6, 0x3b4a52][i], 0, 12);
  // a free-standing bath along the glass, towels, a plant stand
  bowl(5.98, 0, -.42, [[0, .0], [.62, 0], [.68, .05], [.74, .3], [.83, .55], [.86, .58], [.82, .585], [.74, .5], [.66, .2], [.56, .13], [0, .12]], WHITE, .47, 1.0); solid.push([5.98, -.42, .74, 1.2]); cyl(5.45, 0, -.42, .02, .02, .86, STEEL); add(new THREE.CylinderGeometry(.014, .014, .3, 12).rotateZ(Math.PI / 2), STEEL, 5.58, .85, -.42, 3); cyl(5.98, .5, -.42, .3, .3, .004, 0x9fc3c6, 1);
  box(X0 + .09, 1.1, .02, .02, .02, .9, STEEL, false, 3); soft(X0 + .1, .62, -.16, .05, .5, .34, .02, 0xd9d1c0); soft(X0 + .1, .7, .2, .05, .42, .3, .02, 0x6f7f6d); box(5.2, .004, -.75, .8, .02, .55, LINEN);
  box((X0 + X1) / 2, H - .07, (Z0 + Z1) / 2, X1 - X0, .07, Z1 - Z0, 0xe6e1d6); for (const [x, z] of [[4.3, -1.9], [4.3, -.3], [5.7, -1.2]]) { cyl(x, H - .1, z, .055, .055, .03, 0xffe2b0, 2); }

  // ---- the bed, made properly: headboard, mattress, a duvet that hangs over, pillows that give ----
  const bx = 4.88, bz = -5.72; for (let i = 0; i < 6; i++) soft(bx - 1.3 + i * .52, .44, -7.74, .5, .95, .12, .05, 0x6f7a69); soft(bx, .2, bz, 2.9, .2, 3.8, .04, OAK); soft(bx, .4, bz, 2.8, .3, 3.7, .1, WHITE);
  soft(bx, .56, bz + .62, 2.98, .2, 2.56, .09, 0x7d8a78); for (const e of [-1, 1]) soft(bx + e * 1.46, .3, bz + .62, .1, .42, 2.5, .05, 0x7d8a78); soft(bx, .3, bz + 1.88, 2.96, .42, .1, .05, 0x7d8a78); soft(bx, .7, bz + 1.38, 3.02, .07, .8, .03, 0xba6943); soft(bx, .68, bz - .62, 2.96, .1, .42, .045, LINEN);
  for (const e of [-1, 1]) { soft(bx + e * .72, .66, bz - 1.42, 1.18, .24, .56, .11, 0xfffaf0, -.5); soft(bx + e * .7, .7, bz - 1.12, .95, .2, .46, .09, 0xe2d7c3, -.7); } soft(bx, .72, bz - .92, .62, .18, .36, .08, 0xba6943, -.8);
  soft(bx, .004, bz + 1.5, 3.9, .02, 2.2, .01, 0xcbbba2); soft(bx, .02, bz + 2.12, 1.7, .4, .46, .08, 0x8a6b4d); solid.push([bx, bz + 2.0, .85 + .25, .2 + .25]);

  // ---- the terrace: braai, a table to eat at is brought in by suite-props.js, lights strung over it ----
  const { x: gx, z: gz } = BRAAI; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; add(new THREE.CylinderGeometry(.014, .014, .78, 10).rotateZ(.2).rotateY(-a), 0x26282a, gx + Math.cos(a) * .22, .38, gz + Math.sin(a) * .22, 3); }
  bowl(gx, .66, gz, [[0, 0], [.12, .01], [.25, .08], [.33, .2], [.345, .3], [.33, .3], [.31, .21], [.22, .1], [0, .05]], 0x1d1f21, 1, 1, 3); add(new THREE.TorusGeometry(.34, .012, 8, 40).rotateX(Math.PI / 2), STEEL, gx, .955, gz, 3); for (let i = -6; i <= 6; i++) { const l = Math.sqrt(Math.max(0, .1 - (i * .048) ** 2)) * 2; add(new THREE.CylinderGeometry(.004, .004, l, 6).rotateX(Math.PI / 2), 0x8d9294, gx + i * .048, .95, gz, 3); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .2 * Math.sqrt(i / 16); add(new THREE.IcosahedronGeometry(.045, 0), i % 3 ? 0x241d1a : 0xff7a35, gx + Math.cos(a) * r, .83, gz + Math.sin(a) * r, i % 3 ? 0 : 2); } bowl(gx + .52, .5, gz - .12, [[.34, 0], [.335, .06], [.28, .18], [.15, .26], [0, .28]], 0x1d1f21, .9, .34, 3); solid.push([gx + .1, gz, .72, .62]);
  box(gx + 1.15, 0, gz + .1, .8, .82, .62, 0x7b5a42, true); box(gx + 1.15, .82, gz + .1, .9, .05, .72, 0xcfc7b8, false, 4); soft(gx + 1.0, .87, gz + .05, .34, .025, .24, .01, OAK); for (let i = 0; i < 3; i++) add(new THREE.CapsuleGeometry(.016, .15, 4, 10).rotateZ(Math.PI / 2), 0x9a4a33, gx + 1.0, .905, gz - .02 + i * .05, 0); cyl(gx + 1.38, .87, gz + .15, .03, .03, .2, 0x3f6b42, 1); cyl(gx + 1.38, .87, gz - .05, .035, .035, .12, 0xb7322c, 0);
  for (let s = 0; s < 2; s++) for (let i = 0; i < 17; i++) { const u = i / 16, x = -8.3 + u * 16.6, y = 3.1 - Math.sin(u * Math.PI * 4 % Math.PI) * .45, z = s ? 7.8 : 5.0; add(new THREE.SphereGeometry(.035, 8, 6), 0xffd79a, x, y, z, 2); if (i) { const v = (i - .5) / 16; box(-8.3 + v * 16.6, 3.12 - Math.sin(v * Math.PI * 4 % Math.PI) * .45, z, 1.04, .008, .008, 0x1c1d1e); } } for (const x of [-8.3, -.1, 8.3]) cyl(x, 0, 7.8, .025, .025, 3.15, 0x2a2d2f);
  // a built-in bench along the front with cushions, a low fire table
  box(-6.3, 0, 7.35, 3.2, .34, .78, 0x8b6a50, true); for (let i = 0; i < 3; i++) { soft(-7.35 + i * 1.05, .34, 7.33, 1.02, .17, .74, .06, 0xd9d2c3); soft(-7.35 + i * 1.05, .5, 7.62, .98, .42, .2, .08, 0xcbc2b0); } soft(-7.55, .52, 7.42, .4, .36, .16, .07, 0xb25337, .2); soft(-5.0, .52, 7.42, .4, .36, .16, .07, 0x586658, .2);
box(-6.3, 0, 6.24, 1.2, .36, .44, 0xa9a297, true); box(-6.3, .36, 6.24, .8, .02, .22, 0x25211f); for (let i = 0; i < 10; i++) add(new THREE.IcosahedronGeometry(.045, 0), i % 2 ? 0x39302b : 0xff8a3c, -6.62 + (i % 5) * .16, .4, 6.19 + Math.floor(i / 5) * .1, i % 2 ? 0 : 2);
}
