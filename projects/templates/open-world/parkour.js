// What you can get over: the solid things of a street (parked cars, benches, bins, tables, low walls) are boxes with a height, so a ray along your path says how high the next one is,
// how deep it is and whether there is floor behind it. Pure maths on plain boxes {c, h, q}; the walker (walker.js) plays the move.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const LIMITS = { step: .38, vault: 1.12, high: 2.3, deep: 2.6 };
const spin = b => { const [qx, qy, qz, qw] = b.q; return Math.atan2(2 * (qw * qy + qx * qz), 1 - 2 * (qy * qy + qx * qx)); };
const parked = b => b.h[0] === .86 && b.h[1] === .75;   // clutter.js: a car at the kerb. Its roof is higher than its bonnet and its boot
/* height of the top of box b above a point given in the box's own frame */
const topOf = (b, lz) => b.c[1] + b.h[1] - (parked(b) ? (Math.abs(lz) < b.h[2] * .52 ? .08 : .56) : 0);
const local = (b, x, z) => { const a = spin(b), c = Math.cos(a), s = Math.sin(a), dx = x - b.c[0], dz = z - b.c[2]; return [dx * c - dz * s, dx * s + dz * c, c, s]; };

/* the highest top you could be standing on at x, z when your feet are at y; -Infinity for none */
export function topAt(boxes, x, z, y) {
  let best = -Infinity; for (const b of boxes) { const [lx, lz] = local(b, x, z); if (Math.abs(lx) > b.h[0] + .12 || Math.abs(lz) > b.h[2] + .12) continue; const t = topOf(b, lz); if (t <= y + .4 && t > best) best = t; } return best;
}
/* the first box within reach along the unit direction dx, dz: where the ray goes in and out (metres) and how high its top is. Boxes whose underside is above the chest are not in the way. */
export function ahead(boxes, x, z, y, dx, dz, reach) {
  let best = null; for (const b of boxes) {
    if (b.c[1] - b.h[1] > y + 1.1) continue; const [lx, lz, c, s] = local(b, x, z), vx = dx * c - dz * s, vz = dx * s + dz * c; let a = -1e9, e = 1e9;
    for (const [p, v, h] of [[lx, vx, b.h[0]], [lz, vz, b.h[2]]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p) > h) { a = 1; e = 0; } continue; } const t1 = (-h - p) / v, t2 = (h - p) / v; a = Math.max(a, Math.min(t1, t2)); e = Math.min(e, Math.max(t1, t2)); }
    if (a > e || e < 0 || a > reach) continue; const mid = clamp((Math.max(0, a) + e) / 2, 0, e), top = topOf(b, lz + vz * mid); if (top - y < LIMITS.step) continue; if (!best || a < best.near) best = { box: b, near: Math.max(0, a), far: e, top };
  } return best;
}
/* w: { near(x, z) boxes, groundAt(x, z, y), clear(x, z) nobody and nothing solid there }. Returns the move, or null. */
export function traverse(w, x, z, y, dx, dz, reach = .9) {
  const boxes = w.near(x, z), f = ahead(boxes, x, z, y, dx, dz, reach); if (!f) return null;
  // something else stands on it or right behind it: the whole stack is the obstacle
  let { near, far, top } = f; for (const b of boxes) { if (b === f.box) continue; const g = ahead([b], x, z, y, dx, dz, far + .5); if (g && g.near < far + .5) { far = Math.max(far, g.far); top = Math.max(top, g.top); } }
  const height = top - y; if (height > LIMITS.high) return null; const deep = far - near, edge = { x: x + dx * near, y: top, z: z + dz * near };
  const over = far + .5, ox = x + dx * over, oz = z + dz * over, oy = w.groundAt(ox, oz, y);
  if (deep < LIMITS.deep && Math.abs(oy - y) < 1.8 && oy > -1 && w.clear(ox, oz)) return { type: height <= LIMITS.vault ? 'over' : 'climbover', height, edge, to: { x: ox, y: oy, z: oz } };
  if (deep > .55) return { type: height <= LIMITS.vault ? 'vault' : 'high', height, edge, to: { x: x + dx * (near + .4), y: top, z: z + dz * (near + .4) } };
  return null;
}
