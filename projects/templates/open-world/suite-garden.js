// The rest of the roof round the penthouse: decking, a plunge pool, planting and the building's own plant behind a screen. Seen from the terrace, not walked on.
import * as THREE from 'three';
const rnd = (k => () => (k = k * 16807 % 2147483647) / 2147483647)(90210);
/* k: { box, pot, add } in suite space (+z is the front). The tower roof is .42 m below the suite floor and runs 21 m along z, 11.3 m along x. */
export function garden({ box, pot, add }) {
  const Y = -.41, G = [0x3f5a34, 0x567043, 0x6d7f4c, 0x7d8a5e, 0x2f4a30], deck = 0x8a6f58, stone = 0xcfc4b0, dark = 0x2b2d2f;
  const bush = (x, z, r, h = 1) => { const n = 3 + (r > .5 ? 2 : 0); for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = r * .45 * (i ? 1 : 0), s = r * (.6 + rnd() * .35), g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const q = 1 + .22 * Math.sin(p.getX(v) * 19 + p.getZ(v) * 23 + p.getY(v) * 17); p.setXYZ(v, p.getX(v) * q, p.getY(v) * q * h, p.getZ(v) * q); } g.computeVertexNormals(); add(g, G[Math.floor(rnd() * 5)], x + Math.cos(a) * d, Y + .5 + s * h * .7, z + Math.sin(a) * d); } };
  const reeds = (x, z, n = 9) => { for (let i = 0; i < n; i++) { const h = .7 + rnd() * .8, g = new THREE.ConeGeometry(.035, h, 4); g.rotateX((rnd() - .5) * .5); g.rotateZ((rnd() - .5) * .5); add(g, i % 3 ? 0x8d9a5b : 0xb7a56c, x + (rnd() - .5) * .5, Y + .45 + h / 2, z + (rnd() - .5) * .5); } };
  const bed = (x, z, w, d) => { box(x, Y, z, w, .5, d, stone); box(x, Y + .44, z, w - .16, .08, d - .16, 0x4a3b2c); const long = Math.max(w, d), n = Math.round(long / .75); for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, px = x + (w > d ? u * (w - .5) : 0), pz = z + (w > d ? 0 : u * (d - .5)); rnd() > .35 ? bush(px, pz, .34 + rnd() * .3, .8 + rnd() * .5) : reeds(px, pz); } };
  // front: boards, then lawn, with the pool between
  for (let i = 0; i < 44; i++) box(-10.75 + i * .5, Y, 14.3, .485, .06, 12, i % 4 ? deck : 0x7b624d);
  box(0, Y + .05, 13.2, 8.6, .12, 4.4, stone); box(0, Y + .13, 13.2, 7.8, .05, 3.6, 0x1f7f8c); box(0, Y + .165, 13.2, 7.7, .02, 3.5, 0x5fb9c2, false, 4);
  for (const x of [-7.4, 7.4]) { box(x, Y + .05, 13.6, 4.6, .07, 6.4, 0x66793f); bed(x, 9.3, 5.4, 1); }
  bed(0, 19.4, 20.4, 1.1); bed(-10.4, 14.2, 1.1, 8.4); bed(10.4, 14.2, 1.1, 8.4);
  for (const x of [-2.9, -1.3, 1.3, 2.9]) { box(x, Y + .32, 16.75, .68, .09, 1.5, 0xe9e2d3); const g = new THREE.BoxGeometry(.68, .09, .75); g.rotateX(-.62); add(g, 0xe9e2d3, x, Y + .56, 17.75); for (const z of [16.2, 17.2]) box(x, Y + .05, z, .6, .28, .06, 0x6b4a32); }
  for (const x of [-2.1, 2.1]) { pot(x, Y + .05, 17.3, .2, .42, stone); pot(x, Y + .05, 17.3, .025, 2.35, 0xb9b2a4); add(new THREE.ConeGeometry(1.35, .5, 10), 0xdac9a4, x, Y + 2.45, 17.3); }
  // two small trees in tubs, and lamps that read at night
  for (const [x, z] of [[-5.2, 17.4], [5.2, 17.4], [-8.4, 16], [8.4, 16]]) { pot(x, Y + .05, z, .55, .62, 0x8c5a3e); pot(x, Y + .6, z, .06, 1.5, 0x5a4634); bush(x, z, .1); for (let i = 0; i < 5; i++) { const g = new THREE.IcosahedronGeometry(.5 + rnd() * .25, 1); add(g, G[i % 5], x + (rnd() - .5) * .8, Y + 2.2 + rnd() * .6, z + (rnd() - .5) * .8); } }
  for (const [x, z] of [[-4.6, 11.2], [4.6, 11.2], [-4.6, 15.2], [4.6, 15.2], [0, 18.6]]) { box(x, Y + .05, z, .12, .42, .12, dark); box(x, Y + .47, z, .13, .1, .13, 0xffd9a0, false, 2); }
  // sides and back: planting along the edge, pale gravel, screened plant
  for (const x of [-10.1, 10.1]) { box(x, Y, 0, 2.3, .05, 16, 0xb9b0a0); bed(x, 0, .9, 14.6); }
  box(0, Y, -14.4, 21.8, .05, 12, 0xaaa294); for (const x of [-7, -3.4, .2, 3.8]) { box(x, Y + .05, -14, 2.2, 1.5, 1.6, 0xa4aaab); pot(x - .5, Y + 1.55, -14, .42, .12, dark); pot(x + .5, Y + 1.55, -14, .42, .12, dark); } bed(0, -9.2, 18, .9);
}
