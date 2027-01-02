// What there is to hold on the outside of a building. The windows are drawn by a shader (finish.js), so the wall itself is flat: here the same rules say where every sill and lintel is, and those are the holds.
// Where a wall has no window for more than an arm's stretch there is a course of stone or a joint instead, so nearly every building has a way up. Plain maths: tools/holds-test.mjs.
import { facadeStyle } from './buildings.js';
import { BAY, idHash } from './glass.js';
import { openingSpec } from './architecture-detail.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const STRETCH = 2.05, HANG = 1.92;   // the furthest between two holds one above the other; the feet below the hands

/* the holds on one wall L metres long: [{ a, b, y }], a..b along the wall, y above the building's own floor */
export function wallHolds(b, area, L, street = true, face=null) {
  const h = face?.h ?? b.h ?? 0; if (h < 2.4 || L < .5) return []; const st = face?.style ?? facadeStyle(b, h, area), sd = face?.sd ?? idHash(b.id * 31 + 7), rows = st === 8 ? 1 : Math.max(1, Math.floor(h / 3.25 + .5)), H = h / rows, bays = L < 1.7 ? 0 : Math.max(1, Math.round(L / BAY)), bw = bays ? L / bays : 0, by = new Map();
  const put = (a, e, y) => { if (y < .6 || y > h - .25 || e - a < .35) return; const k = Math.round(y * 100), l = by.get(k) || by.set(k, []).get(k), q = l.at(-1); if (q && a - q.b < .12) q.b = Math.max(q.b, e); else l.push({ a, b: e, y }); };
  for (let r = 0; r < rows; r++) for (let i = 0; i < bays; i++) { const {hw,lo,hi,open,entry}=openingSpec(st,i,r,bays,h,sd,!!face?.door,face?face.quiet:!street), w = Math.min(.5, hw / BAY) * bw; if (!open||entry) continue; const c = (i + .5) * bw, a = Math.max(.1, c - w), e = Math.min(L - .1, c + w); put(a, e, r * H + lo); put(a, e, r * H + Math.min(hi, H)); }
  const ys = [...by.keys()].map(k => k / 100).sort((p, q) => p - q), all = [...by.values()].flat(); let was = 1.1;
  for (const y of [...ys, h]) { const n = Math.ceil((y - was) / STRETCH); for (let k = 1; k < n; k++) all.push({ a: .1, b: L - .1, y: was + (y - was) * k / n, course: true }); was = y; }
  all.push({ a: .1, b: L - .1, y: h, course: true });   /* the edge of the roof */
  return all.sort((p, q) => p.y - q.y);
}

/* all the walls of one building. pts: its outline in region metres; street(i): does that wall look out on a street */
export class Holds {
  constructor(b, pts, area, base, street = () => true) {
    Object.assign(this, { b, area, base, street }); const n = pts.length / 2; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += pts[i * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[i * 2 + 1]; } const s = A > 0 ? 1 : -1; this.e = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = pts[j * 2] - pts[i * 2], dz = pts[j * 2 + 1] - pts[i * 2 + 1], L = Math.hypot(dx, dz); if (L > .05) this.e.push({ x: pts[i * 2], z: pts[i * 2 + 1], tx: dx / L, tz: dz / L, nx: s * dz / L, nz: -s * dx / L, L }); }
  }
  on(i) { const e = this.e[i]; return e.l ||= wallHolds(this.b, this.area, e.L, this.street(e),e.face).map(q => ({ ...q, y: q.y + (e.face?.base ?? this.base), i })); }
  /* the wall a point belongs to: { i, u }. n: only one that faces this way */
  find(x, z, nx, nz) { let best = null, bd = 1.6; this.e.forEach((e, i) => { if (e.nx * nx + e.nz * nz < .6) return; const X = x - e.x, Z = z - e.z, u = clamp(X * e.tx + Z * e.tz, 0, e.L), d = Math.hypot(X - e.tx * u, Z - e.tz * u); if (d < bd) { bd = d; best = { i, u }; } }); return best; }
  at(i, u) { const e = this.e[i]; return { x: e.x + e.tx * u, z: e.z + e.tz * u, nx: e.nx, nz: e.nz }; }
  /* which way along wall i is your right when you face it */
  hand(i) { const e = this.e[i]; return Math.sign(e.tx * e.nz - e.tz * e.nx) || 1; }
  /* every hold worth reaching for from hand point (i, u, y): dx to the right, dy up, both -1..1 along the push. Best first. far: how long the leap may be */
  reach(i, u, y, dx, dy, far) {
    const out = [], m = Math.hypot(dx, dy) || 1, X = dx / m, Y = dy / m, s = this.hand(i), n = this.e.length;
    const look = (k, off, flip) => { for (const q of this.on(k)) { const v = q.y - y; if (Math.abs(v) > far) continue; let U, r; if (k === i) { const want = u + s * X * Math.min(far, 1.5); U = clamp(clamp(want, q.a + .16, q.b - .16), 0, this.e[i].L); if (q.b - q.a < .34) U = (q.a + q.b) / 2; r = (U - u) * s; } else { U = flip ? q.b - .16 : q.a + .16; r = Math.sign(X) * (off + (flip ? this.e[k].L - U : U)); } const d = Math.hypot(r, v); if (d < .3 || d > far) continue; const c = (r * X + v * Y) / d; if (c < .62) continue; out.push({ i: k, u: U, y: q.y, a: q.a, b: q.b, d, score: d * .35 + (1 - c) * 3 + (q.course ? .25 : 0) }); } };
    look(i, 0); if (Math.abs(X) > .35) { const w = Math.sign(X) * s; let k = i, off = w > 0 ? this.e[i].L - u : u; for (let c = 0; c < 3 && off < far; c++) { k = (k + w + n) % n; if (k === i) break; look(k, off, w < 0); off += this.e[k].L; } }
    return out.sort((p, q) => p.score - q.score);
  }
}
