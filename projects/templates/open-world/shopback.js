// The outside of a shop you can walk into. Its room is built by Core with a glass front and three plain walls; from the side street those were blank slabs. This puts on them what shops have there:
// a plinth, a band in the colours of the shop, a back door under a small roof, high windows with bars, an aircon, a gas cage, a downpipe and a light. Local frame: the front looks along +z.
import * as THREE from 'three';
import { h1, kit } from './stalls.js';
const shade = (c, k) => { const o = new THREE.Color(c).multiplyScalar(k); return o.getHex(); };
export function dressShop({ w, d, h = 3, col = 0x1d4f91, seed = 1 }) {
  const k = kit(), steel = 0x9aa1a4, dark = 0x23282b, pale = 0xe6e2d8, r = n => h1(seed, n, 961);
  /* one wall: u along it, out from it. s: which wall, L: how long */
  for (const [s, L, off] of [['back', w, d / 2], ['left', d, w / 2], ['right', d, w / 2]]) {
    const at = (u, out) => s === 'back' ? [u, -off - out] : s === 'left' ? [-off - out, u] : [off + out, u], box = (u, y, out, a, b, c, tone) => { const [x, z] = at(u, out); k.box(x, y, z, s === 'back' ? a : c, b, s === 'back' ? c : a, tone); }, n = s === 'back' ? 1 : s === 'left' ? 2 : 3;
    box(0, .2, .16, L + .3, .5, .12, 0x77736b); box(0, h - .3, .16, L + .3, .42, .12, col); box(0, h - .54, .155, L + .3, .05, .13, 0xf2efe7); box(0, h - .03, .2, L + .5, .1, .3, shade(col, .55));
    for (const e of [-1, 1]) { box(e * (L / 2 - .25), h / 2, .24, .09, h - .2, .09, 0xb9b5aa); box(e * (L / 2 - .25), .12, .3, .1, .1, .22, 0xb9b5aa); }
    const door = s === 'back' ? (r(1) - .5) * (L - 5) : 99, bays = Math.max(1, Math.floor((L - 1.6) / 3.1)); if (s === 'back') { box(door, 1.05, .17, 1.12, 2.16, .1, dark); box(door, 1.03, .2, .94, 2.02, .1, [0x7a2f28, 0x2e5a50, 0x3a4c66][Math.floor(r(2) * 3)]); box(door + .34, 1.02, .27, .05, .16, .06, steel); box(door, 2.32, .5, 1.5, .07, .8, 0x8a8d8c); box(door, .06, .5, 1.3, .14, .8, 0x9a968c); box(door + .95, 2.1, .22, .2, .12, .16, 0xf4e6b8); }
    for (let i = 0; i < bays; i++) { const u = (i + .5) / bays * (L - 1.2) - (L - 1.2) / 2; if (Math.abs(u - door) < 1.5) continue; const q = r(10 * n + i);
      if (q < .5) { box(u, 1.82, .15, 1.36, .74, .1, 0x4c5154); box(u, 1.82, .18, 1.22, .6, .07, 0x2a3b45); for (let b = -2; b < 3; b++) box(u + b * .23, 1.82, .23, .025, .62, .025, steel); box(u, 1.41, .22, 1.5, .07, .2, pale); }
      else if (q < .72) { box(u, 1.75, .32, .86, .6, .36, pale); box(u, 1.75, .505, .7, .46, .02, 0x4a5053); for (let b = -2; b < 3; b++) box(u, 1.75 + b * .085, .52, .68, .02, .02, 0xc4c8c6); box(u - .3, 1.2, .16, .05, .7, .05, 0xc9c5ba); }
      else if (q < .86 && s !== 'back') { box(u, .72, .5, 1.05, 1.3, .06, 0x5a6064); for (const e of [-.26, .26]) { const [x, z] = at(u + e, .42); k.cyl(x, .72, z, .17, 1.15, e > 0 ? 0xc9ccc9 : 0xb8463a); } for (const e of [-.5, 0, .5]) box(u + e, .75, .66, .035, 1.4, .035, steel); box(u, 1.45, .42, 1.1, .05, .52, steel); }
      else { box(u, 1.5, .2, .46, .62, .16, 0x8f9695); box(u, 1.5, .29, .36, .5, .02, 0xa8aeac); box(u, .62, .17, .06, 1.2, .06, 0x8f9695); } }
  }
  return k.done();
}
