// Airfields are level. The survey saw every one of them as rolling ground (Cape Town International had a runway with a fourteen percent ramp in it), so tools/world/airfields.mjs fits one smooth, gentle
// surface to each field and this lays the land on it: full inside the outline of the runways, taxiways and aprons, eased back into the country over EASE metres outside it. No three.js, so node can test it.
export const FULL = 12, EASE = 190;
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
/* metres outside a convex outline [u0,v0,u1,v1...] (counter-clockwise or not), 0 inside */
export function outside(P, u, v) {
  let ins = true, d = 1e18, s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ex = P[i] - P[j], ey = P[i + 1] - P[j + 1], c = ex * (v - P[j + 1]) - ey * (u - P[j]); if (c) { if (!s) s = Math.sign(c); else if (Math.sign(c) !== s) ins = false; }
    const t = Math.max(0, Math.min(1, ((u - P[j]) * ex + (v - P[j + 1]) * ey) / (ex * ex + ey * ey || 1))), a = u - P[j] - ex * t, b = v - P[j + 1] - ey * t; d = Math.min(d, a * a + b * b);
  } return ins ? 0 : Math.sqrt(d);
}
/* the fitted surface: f.c = [k, u, v, uu, uv, vv] with u and v in units of the field's radius */
export const level = (f, u, v) => { const a = u / f.r, b = v / f.r, c = f.c; return c[0] + c[1] * a + c[2] * b + c[3] * a * a + c[4] * a * b + c[5] * b * b; };
export const graded = (f, u, v, h) => { const d = outside(f.p, u, v); if (d >= FULL + EASE) return h; const y = level(f, u, v); return y + (h - y) * sm((d - FULL) / EASE); };

export class Airfields {
  constructor(list = []) { this.list = list; this.frame = null; this.near = []; }
  /* metres of this region to metres of the field, exact enough over a few kilometres: worked out once per frame */
  use(frame) {
    if (this.frame === frame) return; this.frame = frame; this.near = []; if (!frame) return;
    for (const f of this.list) { const o = frame.toLocal(f.a[0], f.a[1]); if (Math.abs(o.x) > 1.2e5 || Math.abs(o.z) > 1.2e5) continue; const k = Math.cos(f.a[0] * Math.PI / 180), e = frame.toLocal(f.a[0], f.a[1] + 1000 / (111320 * k)), s = frame.toLocal(f.a[0] - 1000 / 110900, f.a[1]), a = (e.x - o.x) / 1000, b = (s.x - o.x) / 1000, c = (e.z - o.z) / 1000, d = (s.z - o.z) / 1000, D = a * d - b * c; this.near.push({ f, x: o.x, z: o.z, R: f.r + FULL + EASE + 5, m: [d / D, -b / D, -c / D, a / D] }); }
  }
  touching(x0, z0, x1, z1) { return this.near.filter(q => q.x + q.R > x0 && q.x - q.R < x1 && q.z + q.R > z0 && q.z - q.R < z1); }
  at(x, z, h, l = this.near) { for (const q of l) { const a = x - q.x, b = z - q.z; if (a > q.R || a < -q.R || b > q.R || b < -q.R) continue; h = graded(q.f, a * q.m[0] + b * q.m[1], a * q.m[2] + b * q.m[3], h); } return h; }
  /* a grid of heights over one square, in place: v is (n+1)^2 values, ox oz its corner, size its side */
  grade(v, n, ox, oz, size, frame) { this.use(frame); const l = this.touching(ox, oz, ox + size, oz + size); if (!l.length) return false; for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) v[k] = this.at(ox + i * size / n, oz + j * size / n, v[k], l); return true; }
}
