/* Mesh building for n0 film: plain numbers in, triangles out. No three.js, no DOM, so it runs in Node, workers and pages.
   Metres, Y up, counter-clockwise faces. Every call is placed by the current frame (see `at`), and coloured by the current material (see `use`). */
const {sin, cos, PI, hypot, max, min, abs, floor} = Math;
export const TAU = PI * 2;
export const rng = seed => { let a = (seed * 2654435761) >>> 0 || 1; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => floor(a + (b - a + 1) * f()); f.pick = l => l[floor(f() * l.length)]; f.chance = p => f() < p; return f; };
export const hash = (...v) => { let h = 2166136261; for (const x of v) for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const hs = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise2 = (x, y, s = 0) => { const xi = floor(x), yi = floor(y), a = x - xi, b = y - yi, u = a * a * a * (a * (a * 6 - 15) + 10), w = b * b * b * (b * (b * 6 - 15) + 10);
  const p = hs(xi, yi, s), q = hs(xi + 1, yi, s), r = hs(xi, yi + 1, s), t = hs(xi + 1, yi + 1, s); return p + (q - p) * u + (r - p) * w + (p - q - r + t) * u * w; };
export const fbm = (x, y, oct = 5, s = 0) => { let a = .5, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * noise2(x, y, s + i); n += a; a *= .5; const q = 1.6 * x + 1.2 * y + 3.1; y = -1.2 * x + 1.6 * y + 7.7; x = q; } return t / n; };
export const ridged = (x, y, oct = 6, s = 0) => { let a = .5, t = 0, n = 0, w = 1; for (let i = 0; i < oct; i++) { let v = 1 - abs(2 * noise2(x, y, s + i) - 1); v *= v; t += a * v * w; n += a; w = min(1, v * 1.6); a *= .5; const q = 1.6 * x + 1.2 * y + 5.3; y = -1.2 * x + 1.6 * y + 1.9; x = q; } return t / n; };
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, k) => a + (b - a) * k;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* frames are 12 numbers: x axis, y axis, z axis, position (the same order the renderer takes) */
export const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export const mul = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0)); return o; };
export const apply = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]];
export const turnDir = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
/* turn is degrees: a number turns about Y, a list is [x, y, z] applied z, then x, then y */
export const frame = ({at = [0, 0, 0], turn = 0, scale = 1} = {}) => {
  const [rx, ry, rz] = (Array.isArray(turn) ? turn : [0, turn, 0]).map(d => d * PI / 180), [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale];
  const cx = cos(rx), qx = sin(rx), cy = cos(ry), qy = sin(ry), cz = cos(rz), qz = sin(rz);
  return [(cy * cz + qy * qx * qz) * sx, cx * qz * sx, (-qy * cz + cy * qx * qz) * sx, (-cy * qz + qy * qx * cz) * sy, cx * cz * sy, (qy * qz + cy * qx * cz) * sy, qy * cx * sz, -qx * sz, cy * cx * sz, at[0], at[1], at[2]];
};
const normalMat = m => { const a = [m[0], m[1], m[2]], b = [m[3], m[4], m[5]], c = [m[6], m[7], m[8]], d = dot(a, cross(b, c)) || 1, s = d < 0 ? -1 : 1; return [cross(b, c), cross(c, a), cross(a, b)].map(v => v.map(x => x * s)).flat(); };

/* a flat outline into triangles (ear clipping); returns index triples, counter-clockwise */
export function earcut(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = []; let ar = 0; for (let i = 0, j = n - 1; i < n; j = i++) ar += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  if (ar < 0) idx.reverse(); const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = n * n; while (idx.length > 3 && guard-- > 0) { let cut = false;
    for (let i = 0; i < idx.length; i++) { const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = pts[ia], b = pts[ib], c = pts[ic]; if (cr(a, b, c) <= 1e-12) continue;
      let ok = true; for (const k of idx) { if (k === ia || k === ib || k === ic) continue; const p = pts[k]; if (cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0) { ok = false; break; } }
      if (ok) { out.push([ia, ib, ic]); idx.splice(i, 1); cut = true; break; } }
    if (!cut) idx.splice(0, 1); }
  if (idx.length === 3) out.push(idx.slice()); return out;
}
/* a smooth line through points */
export function curve(pts, k = 6, closed = false) { const n = pts.length, g = i => closed ? pts[(i + n) % n] : pts[min(n - 1, max(0, i))], out = []; if (n < 3) return pts.slice();
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let s = 0; s < k; s++) { const t = s / k, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  if (!closed) out.push(pts[n - 1]); return out; }

export class Mesh {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = null; this.mat = []; this.names = []; this.cur = 0; this.m = ID; this.nm = null; this.lamps = []; this.marks = {}; }
  get tris() { return this.mat.length; }
  use(name) { const k = typeof name === 'string' ? name : JSON.stringify(name); let i = this.names.indexOf(k); if (i < 0) { this.names.push(k); i = this.names.length - 1; } this.cur = i; return this; }
  /* draw `fn` inside a frame */
  at(o, fn) { const m = this.m, n = this.nm; this.m = mul(m, Array.isArray(o) ? frame({at: o}) : frame(o)); this.nm = null; fn(this); this.m = m; this.nm = n; return this; }
  /* a named point others can aim at or stand on, and a lamp that travels with the object */
  mark(name, p) { this.marks[name] = apply(this.m, p); return this; }
  lamp(p, color, power, o = {}) { this.lamps.push({at: apply(this.m, p), color, power, size: o.size ?? .08, aim: o.aim ? norm(turnDir(this.m, o.aim)) : null, cone: o.cone, night: o.night ?? true}); return this; }
  vert(p, n, u, v) { const q = this.m; if (q === ID) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(n[0], n[1], n[2]); } else {
      this.pos.push(q[0] * p[0] + q[3] * p[1] + q[6] * p[2] + q[9], q[1] * p[0] + q[4] * p[1] + q[7] * p[2] + q[10], q[2] * p[0] + q[5] * p[1] + q[8] * p[2] + q[11]);
      const m = this.nm ??= normalMat(q), x = m[0] * n[0] + m[3] * n[1] + m[6] * n[2], y = m[1] * n[0] + m[4] * n[1] + m[7] * n[2], z = m[2] * n[0] + m[5] * n[1] + m[8] * n[2], l = hypot(x, y, z) || 1; this.nrm.push(x / l, y / l, z / l); }
    this.uv.push(u, v); if (this.col) this.col.push(...(this.tint || [1, 1, 1])); }
  /* colour the next faces with a tint on top of the material */
  tinted(rgb) { if (rgb && !this.col) this.col = new Array(this.pos.length).fill(1); this.tint = rgb; return this; }
  tri(a, b, c, na, nb, nc, ua = [0, 0], ub = [1, 0], uc = [1, 1]) { if (!na) na = nb = nc = norm(cross(sub(b, a), sub(c, a))); this.vert(a, na, ua[0], ua[1]); this.vert(b, nb, ub[0], ub[1]); this.vert(c, nc, uc[0], uc[1]); this.mat.push(this.cur); return this; }
  /* corners counter-clockwise from the bottom left; pictures sit the right way up */
  quad(a, b, c, d, n) { const f = n || norm(cross(sub(c, a), sub(d, b))); this.tri(a, b, c, f, f, f, [0, 1], [1, 1], [1, 0]); return this.tri(a, c, d, f, f, f, [0, 1], [1, 0], [0, 0]); }
  /* four corners with their own normals */
  patch(a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) { this.tri(a, b, c, na, nb, nc, ua, ub, uc); return this.tri(a, c, d, na, nc, nd, ua, uc, ud); }

  /* a box standing on y = 0, centred in x and z. bevel rounds every edge; skip leaves out faces, as in 'bottom top' */
  box(w, h, d, {at = [0, 0, 0], bevel = 0, skip = '', turn = 0} = {}) {
    if (at[0] || at[1] || at[2] || turn) return this.at({at, turn}, () => this.box(w, h, d, {bevel, skip}));
    const X = w / 2, Z = d / 2, b = min(bevel, w * .49, h * .49, d * .49), F = [['right', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['left', [-1, 0, 0], [0, 0, 1], [0, 1, 0]], ['top', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['bottom', [0, -1, 0], [1, 0, 0], [0, 0, 1]], ['front', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['back', [0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    const H = [X, h / 2, Z], P = (n, s, t, i) => [0, 1, 2].map(k => (n[k] + s[k] + t[k]) * (H[k] - (n[k] ? 0 : i)) + (k === 1 ? h / 2 : 0));
    const neg = a => a.map(x => -x || 0);
    for (const [name, n, s, t] of F) { if (skip.includes(name)) continue; this.quad(P(n, neg(s), neg(t), b), P(n, s, neg(t), b), P(n, s, t, b), P(n, neg(s), t, b), n); }
    if (b > 0) { const ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], pt = (n, o) => [0, 1, 2].map(k => o[k] * (H[k] - (n[k] ? 0 : b)) + (k === 1 ? h / 2 : 0));
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const k = 3 - i - j; for (const si of [-1, 1]) for (const sj of [-1, 1]) { const ni = ax[i].map(x => x * si), nj = ax[j].map(x => x * sj); if (h < 1e9 && skip && (skip.includes('bottom') && ((i === 1 && si < 0) || (j === 1 && sj < 0)))) continue;
        const o = s => { const v = [0, 0, 0]; v[i] = si; v[j] = sj; v[k] = s; return v; }, A = pt(ni, o(-1)), B = pt(ni, o(1)), C = pt(nj, o(1)), D = pt(nj, o(-1)), g = cross(sub(B, A), sub(D, A)), up = dot(g, add(ni, nj)) > 0;
        up ? this.patch(A, B, C, D, ni, ni, nj, nj, [0, 0], [1, 0], [1, 1], [0, 1]) : this.patch(D, C, B, A, nj, nj, ni, ni, [0, 0], [1, 0], [1, 1], [0, 1]); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { if (y < 0 && skip.includes('bottom')) continue; const o = [x, y, z], a = [x, 0, 0], c = [0, y, 0], e = [0, 0, z], A = pt(a, o), B = pt(c, o), C = pt(e, o); x * y * z > 0 ? this.tri(A, B, C, a, c, e) : this.tri(A, C, B, a, e, c); } }
    return this;
  }
  /* turn a profile [[radius, y], …] about Y. Runs bottom to top with the outside facing out; crease keeps hard corners */
  lathe(prof, {seg = 24, crease = 35, arc = TAU, start = 0} = {}) {
    const N = prof.length, T = []; for (let i = 0; i < N - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = hypot(dr, dy) || 1; T.push([dy / l, -dr / l]); }
    const c = cos(crease * PI / 180), nr = (i, side) => { const a = T[max(0, i - 1)], b = T[min(N - 2, i)], me = side ? b : a, o = side ? a : b; if (a[0] * b[0] + a[1] * b[1] < c) return me; const x = me[0] + o[0], y = me[1] + o[1], l = hypot(x, y) || 1; return [x / l, y / l]; };
    let v = 0; for (let i = 0; i < N - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], n0 = nr(i, 1), n1 = nr(i + 1, 0), dv = hypot(r1 - r0, y1 - y0);
      for (let s = 0; s < seg; s++) { const a = start + arc * s / seg, b = start + arc * (s + 1) / seg, ca = cos(a), sa = -sin(a), cb = cos(b), sb = -sin(b), A = [r0 * ca, y0, r0 * sa], B = [r0 * cb, y0, r0 * sb], C = [r1 * cb, y1, r1 * sb], D = [r1 * ca, y1, r1 * sa];
        const na = [n0[0] * ca, n0[1], n0[0] * sa], nb = [n0[0] * cb, n0[1], n0[0] * sb], nc = [n1[0] * cb, n1[1], n1[0] * sb], nd = [n1[0] * ca, n1[1], n1[0] * sa], u0 = s / seg, u1 = (s + 1) / seg;
        if (r0 > 1e-6) this.tri(A, B, C, na, nb, nc, [u0, v], [u1, v], [u1, v + dv]); if (r1 > 1e-6) this.tri(A, C, D, na, nc, nd, [u0, v], [u1, v + dv], [u0, v + dv]); } v += dv; }
    return this;
  }
  cyl(r, h, {top = r, seg = 20, at = [0, 0, 0], bevel = 0, caps = true, turn = 0} = {}) {
    if (at[0] || at[1] || at[2] || turn) return this.at({at, turn}, () => this.cyl(r, h, {top, seg, bevel, caps}));
    const b = min(bevel, r * .5, h * .4), p = [...(caps ? [[0, 0]] : []), ...(b ? [[r - b, 0], [r, b]] : [[r, 0]]), ...(b ? [[top, h - b], [max(0, top - b), h]] : [[top, h]]), ...(caps && top > 0 ? [[0, h]] : [])]; return this.lathe(p, {seg}); }
  sphere(r, {seg = 24, at = [0, 0, 0], squash = 1, half = false} = {}) { const p = [], k = floor(seg / 2); for (let i = half ? floor(k / 2) : 0; i <= k; i++) { const a = -PI / 2 + PI * i / k; p.push([max(0, cos(a) * r), sin(a) * r * squash]); } return this.at(at, () => this.lathe(p, {seg, crease: 80})); }
  /* a pipe along points; radius is a number or a function of 0..1 */
  tube(pts, radius, {seg = 8, caps = true, closed = false} = {}) {
    const n = pts.length, R = typeof radius === 'function' ? radius : () => radius; if (n < 2) return this;
    const dir = i => norm(closed ? sub(pts[(i + 1) % n], pts[(i + n - 1) % n]) : sub(pts[min(n - 1, i + 1)], pts[max(0, i - 1)])); let t = dir(0), u = norm(cross(abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], t)); const rings = [], N = closed ? n + 1 : n; let L = 0;
    for (let q = 0; q < N; q++) { const i = q % n; t = dir(i); u = norm(sub(u, t.map(x => x * dot(u, t)))); const w = cross(t, u), r = R(n > 1 ? q / (N - 1) : 0), ring = []; if (q) L += len(sub(pts[i], pts[(q - 1) % n])); for (let s = 0; s <= seg; s++) { const a = TAU * s / seg, d = [0, 1, 2].map(k => u[k] * cos(a) + w[k] * sin(a)); ring.push([add(pts[i], d, r), d, [s / seg, L]]); } rings.push(ring); }
    for (let i = 0; i < N - 1; i++) for (let s = 0; s < seg; s++) { const [a, b, c, d] = [rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s]]; this.patch(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]); }
    if (caps && !closed) for (const [i, f] of [[0, -1], [n - 1, 1]]) { const t = dir(i).map(x => x * f), ring = rings[i]; if (R(i ? 1 : 0) < .002) continue; for (let s = 0; s < seg; s++) f > 0 ? this.tri(pts[i], ring[s][0], ring[s + 1][0], t, t, t) : this.tri(pts[i], ring[s + 1][0], ring[s][0], t, t, t); }
    return this;
  }
  /* an outline [[x, z] …] pulled up from y0 to y1 */
  prism(pts, y0, y1, {sides = true, bottom = false, crease = 30} = {}) {
    let ar = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) ar += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; const P = ar > 0 ? pts.slice().reverse() : pts, n = P.length;
    for (const [a, b, c] of earcut(P.map(p => [p[0], -p[1]]))) { const q = i => [P[i][0], y1, P[i][1]], u = i => [P[i][0], P[i][1]], N = [0, 1, 0]; this.tri(q(a), q(b), q(c), N, N, N, u(a), u(b), u(c)); if (bottom) { const z = i => [P[i][0], y0, P[i][1]]; this.tri(z(a), z(c), z(b), [0, -1, 0], [0, -1, 0], [0, -1, 0]); } }
    if (sides) { const E = i => { const a = P[i % n], b = P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, cc = cos(crease * PI / 180); let L = 0;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], e = E(i), p = E(i + n - 1), q = E(i + 1), j = (m, o) => m[0] * o[0] + m[1] * o[1] > cc ? norm([m[0] + o[0], 0, m[1] + o[1]]) : [m[0], 0, m[1]], na = j(e, p), nb = j(e, q), d = hypot(b[0] - a[0], b[1] - a[1]); this.patch([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], na, nb, nb, na, [L, 1], [L + d, 1], [L + d, 0], [L, 0]); L += d; } }
    return this;
  }
  /* a height field: y = f(x, z) over w by d, with smooth normals */
  field(w, d, nx, nz, f, {x0 = -w / 2, z0 = -d / 2, warp} = {}) {
    const P = [], N = [], W = nx + 1; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = x0 + w * i / nx, z = z0 + d * j / nz; if (warp) [x, z] = warp(i / nx, j / nz); P.push([x, f(x, z), z]); }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = P[j * W + min(nx, i + 1)], b = P[j * W + max(0, i - 1)], c = P[min(nz, j + 1) * W + i], e = P[max(0, j - 1) * W + i]; const n = norm(cross(sub(c, e), sub(a, b))); N.push(n[1] < 0 ? n.map(v => -v) : n); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [j * W + i, (j + 1) * W + i, (j + 1) * W + i + 1, j * W + i + 1], u = k => [P[k][0], P[k][2]]; this.patch(...q.map(k => P[k]), ...q.map(k => N[k]), ...q.map(u)); }
    return this;
  }
  /* a lump: a sphere pushed about by f(direction) -> radius */
  blob(f, {detail = 3, flat = false} = {}) {
    const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let k = 0; k < detail; k++) { const c = new Map(), md = (a, b) => { const q = a < b ? a * 1e6 + b : b * 1e6 + a; let i = c.get(q); if (i === undefined) { i = V.length; V.push(norm(add(V[a], V[b]))); c.set(q, i); } return i; }; F = F.flatMap(([a, b, d]) => { const x = md(a, b), y = md(b, d), z = md(d, a); return [[a, x, z], [b, y, x], [d, z, y], [x, y, z]]; }); }
    const P = V.map(v => { const r = f(v); return Array.isArray(r) ? r : v.map(x => x * r); }); if (flat) { for (const [a, b, c] of F) this.tri(P[a], P[b], P[c]); return this; }
    const N = V.map(() => [0, 0, 0]); for (const [a, b, c] of F) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) N[i] = add(N[i], n); } for (let i = 0; i < N.length; i++) N[i] = norm(N[i]);
    for (const [a, b, c] of F) this.tri(P[a], P[b], P[c], N[a], N[b], N[c]); return this;
  }
  /* copy another mesh in, through the current frame */
  add(o) { const map = o.names.map(n => { const c = this.cur; this.use(n); const i = this.cur; this.cur = c; return i; }), base = this.pos.length; if (o.col && !this.col) this.col = new Array(base).fill(1); const p = o.pos, n = o.nrm, u = o.uv, t = this.tint;
    for (let i = 0, k = p.length / 3; i < k; i++) { this.tint = o.col ? [o.col[i * 3], o.col[i * 3 + 1], o.col[i * 3 + 2]] : t; this.vert([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]], u[i * 2], u[i * 2 + 1]); } this.tint = t; for (const m of o.mat) this.mat.push(map[m]);
    for (const l of o.lamps) this.lamps.push({...l, at: apply(this.m, l.at), aim: l.aim && norm(turnDir(this.m, l.aim))}); return this; }
  bounds() { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], p = this.pos; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { if (p[i + k] < lo[k]) lo[k] = p[i + k]; if (p[i + k] > hi[k]) hi[k] = p[i + k]; } return {lo, hi, size: sub(hi, lo), mid: lo.map((v, k) => (v + hi[k]) / 2)}; }
}
