// Walls, floors and ceilings for the places that are made of numbers instead of triangles. A shape says what is solid in the column over a point (spans), and this answers what
// a place has to answer: how a body moves, where the floor is, and what a line of sight hits. It is exact at walls that meet at right angles, which is all of them.
const STEP = 0.46;
export class Solid {
  constructor(shape, axes) { this.shape = shape; this.axes = axes || (() => [1, 0, 0, 1]); this.r = 0.3; this.tall = 1.72; this.grounded = false; }
  size(r, tall) { this.r = Math.min(r, 0.6); this.tall = Math.min(2.15, Math.max(0.5, tall)); }
  /** The highest floor a body with its feet at y could stand on here. */
  under(x, z, y, pad = 0) { let f = -40; this.shape.spans(x, z, pad, (lo, hi) => { if (hi <= y && hi > f) f = hi; }); return f; }
  over(x, z, y, pad = 0) { let c = 1e9; this.shape.spans(x, z, pad, (lo, hi) => { if (hi > y && lo < c) c = lo; }); return c; }
  free(x, z, y, pad) { let ok = true; const top = y + this.tall, low = y + STEP; this.shape.spans(x, z, pad, (lo, hi) => { if (hi > low && lo < top) ok = false; }); return ok; }
  move(p, d, snap) {
    const n = Math.max(1, Math.ceil(Math.hypot(d.x, d.z) / 0.24)), dx = d.x / n, dz = d.z / n, r = this.r; for (let i = 0; i < n; i++) {
      if (this.free(p.x + dx, p.z + dz, p.y, r)) { p.x += dx; p.z += dz; continue; } const [ax, az, bx, bz] = this.axes(p.x, p.z), a = dx * ax + dz * az, b = dx * bx + dz * bz; const first = Math.abs(a) > Math.abs(b) ? [[a, ax, az], [b, bx, bz]] : [[b, bx, bz], [a, ax, az]]; for (const [k, x, z] of first) if (Math.abs(k) > 1e-6 && this.free(p.x + x * k, p.z + z * k, p.y, r)) { p.x += x * k; p.z += z * k; break; } }
    // a wall that has come to stand where the body is lets it out rather than holding it
    const was = p.y; let y = p.y + d.y; const f = this.under(p.x, p.z, was + STEP, r * 0.4); if (d.y > 0) { const c = this.over(p.x, p.z, was + STEP, r * 0.4); if (y + this.tall > c) y = Math.max(was, c - this.tall); p.y = y; return (this.grounded = false); }
    if (y <= f || (snap && was - f < 0.42 && this.grounded)) { p.y = f; return (this.grounded = true); } p.y = y; return (this.grounded = false);
  }
  ray(o, d, max) { const hit = s => { const y = o.y + d.y * s; let h = false; this.shape.spans(o.x + d.x * s, o.z + d.z * s, 0.05, (lo, hi) => { if (y > lo && y < hi) h = true; }); return h; }; const step = max > 12 ? 0.6 : 0.22; for (let s = 0.02; s <= max; s += step) if (hit(s)) { let a = Math.max(0, s - step), b = s; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; hit(m) ? (b = m) : (a = m); } return { d: b }; } return null; }
}
