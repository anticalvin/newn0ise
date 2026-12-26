/* The outside of a hall nobody looks at from the front: a garage had three blank walls. Pillars, a painted skirting, high steel windows with sills, downpipes, and round the back a door, an extractor and what gets left there.
   k: a kit (stalls.js). W, D: half width and half depth of the outside. H: height of the wall. trade: 1 leaves tyres and a drum at the back, 0 leaves crates */
export function hallWalls(k, W, D, H, { wall, band, trade = 0 }) {
  const steel = 0x4b5256, glass = 0x2f4048, sill = 0xb9b4a8, pipe = 0x8d9497, lift = .06, base = -.02;
  const side = (put, L, from, to) => {   // put(u, y, out, w, h, d, colour): u along the wall, out from its face
    put(0, base + .5, lift * .5, L, 1, lift, band); put(0, base + 1.03, lift * .7, L, .06, lift * 1.4, sill);
    const n = Math.max(2, Math.round(L / 2.7)); for (let i = 0; i <= n; i++) put(-L / 2 + .16 + i * (L - .32) / n, H / 2, .07, .3, H, .14, wall);
    for (let i = 0; i < n; i++) { const u = -L / 2 + .16 + (i + .5) * (L - .32) / n; if (u > from && u < to) continue; const w = Math.min(1.7, (L - .32) / n - .7); put(u, H - 1.25, .03, w, .82, .06, glass); for (const e of [-1, 1]) { put(u, H - 1.25 + e * .43, .05, w + .1, .06, .1, steel); put(u + e * (w / 2 + .02), H - 1.25, .05, .06, .92, .1, steel); } for (const e of [-1, 0, 1]) put(u + e * w / 4, H - 1.25, .05, .035, .82, .08, steel); put(u, H - 1.25, .05, w, .035, .08, steel); put(u, H - 1.74, .08, w + .24, .07, .18, sill); }
  };
  for (const s of [-1, 1]) { const put = (u, y, out, w, h, d, c) => k.box(s * (W + out), y, u, d, h, w, c); side(put, D * 2, 1e9, -1e9); put(-D + .5, H / 2, .2, .09, H, .09, pipe); for (const y of [.5, H / 2, H - .5]) put(-D + .5, y, .15, .17, .05, .14, pipe); put(-D + .5, .12, .3, .1, .1, .3, pipe); }
  const put = (u, y, out, w, h, d, c) => k.box(u, y, -(D + out), w, h, d, c); side(put, W * 2, -.9, .9);
  put(0, 1.06, .05, 1.06, 2.16, .1, steel); put(0, 1.04, .08, .9, 2.04, .1, trade ? 0x6d3a2c : 0x35505a); put(.33, 1.02, .15, .05, .2, .05, 0xc8ccce); put(0, 2.3, .28, 1.4, .06, .56, sill); put(0, .05, .4, 1.5, .1, .8, 0x8e8a82); put(0, 2.62, .1, .26, .16, .16, 0xf3ecd2);
  const ex = W * .62; put(ex, 2.05, .13, .7, .7, .22, steel); for (let i = 0; i < 5; i++) put(ex, 1.8 + i * .125, .25, .6, .05, .04, pipe); put(-W * .4, 1.5, .1, .42, .6, .18, 0x9aa19b); put(-W * .4, H / 2 + .9, .06, .05, H - 1.9, .05, pipe);
  if (trade) { for (let i = 0; i < 4; i++) k.cyl(ex, .12 + i * .23, -(D + .6), .32, .21, i % 2 ? 0x1c1d1f : 0x26282a, 0, 14); k.cyl(ex - .85, .45, -(D + .5), .29, .9, 0x2f6d9c, 0, 14); k.cyl(ex - .85, .6, -(D + .5), .3, .05, 0xd9d6cc, 0, 14); }
  else for (const [u, y, c] of [[ex, .16, 0xb23a2e], [ex, .46, 0x2f6d9c], [ex + .5, .16, 0xe0b23a]]) k.box(u, y, -(D + .45), .44, .28, .34, c);
}
