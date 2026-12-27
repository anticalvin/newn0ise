// The dog-leg stairs of a two-storey shop or cafe (src/core/districtgen.js genEnterable, front = 1), as a floor to walk on: the same numbers it is built from. Pure (tools/flight-test.mjs).
export function flight(w, h, d) { const T = .3, floors = Math.max(2, Math.round(h / 3.3)), fh = h / floors, per = Math.max(2, Math.round(fh / .17 / 2)), xa = -w / 2 + T + .7, land = 1.2; return { fh, floors, xa, xb: xa + 1.25, land, run: per * .55, back: -d / 2 + T, w, d }; }
/* how high the floor is at (x, z) of the building for feet at y: every storey, both flights and the landing between them */
export function upstairs(F, x, z, y) {
  const { fh, floors, xa, xb, land, run } = F, u = z - F.back, top = y + .62; let best = 0; const see = v => { if (v <= top && v > best) best = v; };
  const A = Math.abs(x - xa) < .625, B = Math.abs(x - xb) < .63, hole = x > xa - .6 && x < xb + .6 && u < land + run;
  for (let f = 0; f < floors; f++) { const b = f * fh; if (u < land && x > xa - .65 && x < xb + .65) see(b + fh / 2); else if (u < land + run) { const k = (u - land) / run; if (A) see(b + fh / 2 * (1 - k)); else if (B) see(b + fh / 2 * (1 + k)); } if (f && !hole) see(b); }
  if (!hole) see(floors * fh); return best;
}
