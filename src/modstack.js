/* Modifier stack for the 3D page: pure arrays, no three.js, runs in node (tools/modstack-test.mjs).
   A mesh is {P: welded points xyz, T: counter-clockwise triangles, U: six uv numbers per triangle or null, G: material index per triangle or null}.
   A modifier never changes its input. evaluate() runs a list of {t, on, p} over a base mesh, so an object keeps its original shape and every step
   stays editable. Distances are fractions of the shape's own size, so the same numbers work on a ring and on a building. */
import {hull as wrapHull, pointsOf, offsetMesh, remesh as rebuild} from './model/solids.js';
import {boolean} from './model/csg.js';
import {sample as patternAt, PATTERNS, faceAxis, longAxis, uvAt} from './model/surfaces.js';
import {unwrap as flat} from './unwrap.js';
export const MAX_TRIS = 400000;
const F = Float64Array, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), AX = {x: 0, y: 1, z: 2};
export const tris = m => m.T.length / 3;
const mesh = (P, T, U, G) => ({P: P instanceof F ? P : F.from(P), T: T instanceof Uint32Array ? T : Uint32Array.from(T), U: U && U.length ? (U instanceof Float32Array ? U : Float32Array.from(U)) : null, G: G && G.length ? Uint16Array.from(G) : null});
export function bounds(m) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], P = m.P;
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  if (!P.length) return {lo: [0, 0, 0], hi: [0, 0, 0], size: [0, 0, 0], mid: [0, 0, 0], d: 1};
  const size = hi.map((h, k) => h - lo[k]);
  return {lo, hi, size, mid: hi.map((h, k) => (h + lo[k]) / 2), d: Math.hypot(...size) || 1};
}
const guard = n => { if (n > MAX_TRIS) throw new Error('that would make ' + Math.round(n / 1000) + ',000 triangles. Lower the count or detail.'); };

/* ---------- three.js buffers in and out ---------- */
export function fromBuffers(pos, index, uv, groups) {
  const n = pos.length / 3, map = new Uint32Array(n), key = new Map(), P = []; let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n * 3; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  const q = Math.max(1e-7, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1e-5);
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos[i * 3] / q) + ',' + Math.round(pos[i * 3 + 1] / q) + ',' + Math.round(pos[i * 3 + 2] / q);
    let id = key.get(k); if (id == null) { id = P.length / 3; key.set(k, id); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); } map[i] = id;
  }
  const T = [], U = uv ? [] : null, G = groups && groups.length > 1 ? [] : null, c = index ? index.length : n; let gi = 0;
  for (let t = 0; t + 2 < c; t += 3) {
    const i = index ? index[t] : t, j = index ? index[t + 1] : t + 1, k = index ? index[t + 2] : t + 2, a = map[i], b = map[j], d = map[k];
    if (a === b || b === d || a === d) continue;
    T.push(a, b, d); if (U) U.push(uv[i * 2], uv[i * 2 + 1], uv[j * 2], uv[j * 2 + 1], uv[k * 2], uv[k * 2 + 1]);
    if (G) { while (gi < groups.length - 1 && t >= groups[gi].start + groups[gi].count) gi++; G.push(groups[gi].materialIndex || 0); }
  }
  return mesh(P, T, U, G);
}
/* flat arrays with normals that stay smooth across edges gentler than `crease` degrees */
export function toBuffers(m, crease = 32) {
  const {P, T, U, G} = m, nt = tris(m), N = new F(nt * 3), A = new F(nt * 3), head = new Int32Array(P.length / 3).fill(-1), next = new Int32Array(T.length), cs = Math.cos(crease * Math.PI / 180);
  for (let t = 0; t < nt; t++) {
    const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    A[t * 3] = x; A[t * 3 + 1] = y; A[t * 3 + 2] = z; N[t * 3] = x / l; N[t * 3 + 1] = y / l; N[t * 3 + 2] = z / l;
    for (let k = 0; k < 3; k++) { const i = t * 3 + k; next[i] = head[T[i]]; head[T[i]] = i; }
  }
  const order = Array.from({length: nt}, (_, i) => i); if (G) order.sort((a, b) => G[a] - G[b] || a - b);
  const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), uv = U ? new Float32Array(nt * 6) : null, groups = [];
  order.forEach((t, o) => {
    if (G) { if (!o || G[t] !== G[order[o - 1]]) groups.push({start: o * 3, count: 0, materialIndex: G[t]}); groups[groups.length - 1].count += 3; }
    for (let k = 0; k < 3; k++) {
      const i = t * 3 + k, v = T[i]; let x = 0, y = 0, z = 0;
      for (let c = head[v]; c >= 0; c = next[c]) { const u = (c / 3 | 0) * 3; if (N[u] * N[t * 3] + N[u + 1] * N[t * 3 + 1] + N[u + 2] * N[t * 3 + 2] >= cs) { x += A[u]; y += A[u + 1]; z += A[u + 2]; } }
      let l = Math.hypot(x, y, z); if (l < 1e-12) { x = N[t * 3]; y = N[t * 3 + 1]; z = N[t * 3 + 2]; l = 1; }
      const w = o * 9 + k * 3; pos[w] = P[v * 3]; pos[w + 1] = P[v * 3 + 1]; pos[w + 2] = P[v * 3 + 2]; nor[w] = x / l; nor[w + 1] = y / l; nor[w + 2] = z / l;
      if (uv) { uv[o * 6 + k * 2] = U[t * 6 + k * 2]; uv[o * 6 + k * 2 + 1] = U[t * 6 + k * 2 + 1]; }
    }
  });
  return {pos, nor, uv, groups};
}

/* ---------- shared helpers ---------- */
export function pointNormals(m) {
  const {P, T} = m, N = new F(P.length);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
const move = (m, f) => { const P = new F(m.P.length), o = [0, 0, 0]; for (let i = 0; i < P.length; i += 3) { o[0] = m.P[i]; o[1] = m.P[i + 1]; o[2] = m.P[i + 2]; f(o, i); P[i] = o[0]; P[i + 1] = o[1]; P[i + 2] = o[2]; } return {...m, P}; };
export function merge(list) {
  let np = 0, nt = 0; for (const m of list) { np += m.P.length; nt += m.T.length; } guard(nt / 3);
  const P = new F(np), T = new Uint32Array(nt), U = list.every(m => m.U) ? new Float32Array(nt * 2) : null, G = list.some(m => m.G) ? new Uint16Array(nt / 3) : null; let a = 0, b = 0;
  for (const m of list) { P.set(m.P, a); for (let i = 0; i < m.T.length; i++) T[b + i] = m.T[i] + a / 3; if (U) U.set(m.U, b * 2); if (G && m.G) G.set(m.G, b / 3); a += m.P.length; b += m.T.length; }
  return {P, T, U, G};
}
/* rebuild triangles through a function that may split each one; edges are split once, so neighbours stay joined */
function resplit(m, f) {
  const P = Array.from(m.P), T = [], U = m.U ? [] : null, G = m.G ? [] : null, cache = new Map();
  const cut = (a, b, s) => { const k = a < b ? a * 67108864 + b : b * 67108864 + a; let v = cache.get(k); if (v == null) { v = P.length / 3; cache.set(k, v); const r = a < b ? s : 1 - s, i = Math.min(a, b) * 3, j = Math.max(a, b) * 3; for (let q = 0; q < 3; q++) P.push(P[i + q] + (P[j + q] - P[i + q]) * r); } return v; };
  for (let t = 0; t < tris(m); t++) {
    const uv = m.U ? [0, 1, 2].map(k => [m.U[t * 6 + k * 2], m.U[t * 6 + k * 2 + 1]]) : [0, 0, 0], v = [m.T[t * 3], m.T[t * 3 + 1], m.T[t * 3 + 2]];
    const mix = (a, b, s) => U ? [uv[a][0] + (uv[b][0] - uv[a][0]) * s, uv[a][1] + (uv[b][1] - uv[a][1]) * s] : 0;
    f(v, (a, b, s) => ({v: cut(v[a], v[b], s), u: mix(a, b, s)}), k => ({v: v[k], u: uv[k]}), (...c) => { for (let i = 1; i + 1 < c.length; i++) { T.push(c[0].v, c[i].v, c[i + 1].v); if (U) U.push(...c[0].u, ...c[i].u, ...c[i + 1].u); if (G) G.push(m.G[t]); } }, P);
    if (T.length > MAX_TRIS * 3) guard(T.length / 3);
  }
  return mesh(P, T, U, G);
}
function planeCut(m, ax, at) {
  const e = bounds(m).d * 1e-6, side = v => { const d = m.P[v * 3 + ax] - at; return Math.abs(d) < e ? 0 : Math.sign(d); };
  return resplit(m, (v, cut, old, out) => {
    const s = v.map(side), x = k => { const a = m.P[v[k] * 3 + ax], b = m.P[v[(k + 1) % 3] * 3 + ax]; return (at - a) / (b - a); };
    if (!(s.includes(1) && s.includes(-1))) return out(old(0), old(1), old(2));
    const ring = []; for (let k = 0; k < 3; k++) { ring.push([old(k), s[k]]); if (s[k] * s[(k + 1) % 3] < 0) ring.push([cut(k, (k + 1) % 3, x(k)), 0]); }
    for (const d of [1, -1]) { const c = ring.filter(r => r[1] !== -d).map(r => r[0]); if (c.length > 2) out(...c); }
  });
}
/* cut along an axis so a plain box has enough points to bend */
function slices(m, ax, n) {
  const b = bounds(m), step = b.size[ax] / n; if (step <= 0) return m; let worst = 0;
  for (let i = 0; i < m.T.length; i++) { const j = i % 3 === 2 ? i - 2 : i + 1; worst = Math.max(worst, Math.abs(m.P[m.T[i] * 3 + ax] - m.P[m.T[j] * 3 + ax])); }
  if (worst <= step * 1.6) return m;
  for (let i = 1; i < n; i++) m = planeCut(m, ax, b.lo[ax] + step * i);
  return m;
}
/* split long edges until none is longer than `max` */
export function tessellate(m, max) {
  for (let pass = 0; pass < 9; pass++) {
    let any = false; const L = (a, b, P) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) > max;
    const r = resplit(m, (v, cut, o, out) => {
      const l = [L(v[0], v[1], m.P), L(v[1], v[2], m.P), L(v[2], v[0], m.P)], n = l.filter(Boolean).length; if (!n) return out(o(0), o(1), o(2)); any = true;
      const h = k => cut(k, (k + 1) % 3, .5);
      if (n === 3) { const a = h(0), b = h(1), c = h(2); out(o(0), a, c); out(a, o(1), b); out(c, b, o(2)); out(a, b, c); return; }
      if (n === 1) { const k = l.indexOf(true), a = h(k); out(o(k), a, o((k + 2) % 3)); out(a, o((k + 1) % 3), o((k + 2) % 3)); return; }
      const k = l.indexOf(false), a = h((k + 1) % 3), b = h((k + 2) % 3); out(o(k), o((k + 1) % 3), a); out(o(k), a, b); out(b, a, o((k + 2) % 3));
    });
    if (!any) return m; m = r;
  }
  return m;
}
const refine = (m, detail) => detail > 0 ? tessellate(m, bounds(m).d / detail) : m;

/* smooth value noise, seeded */
function hash(x, y, z, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s + 1, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 2246822519); return ((h ^ h >>> 16) >>> 0) / 4294967295 * 2 - 1; }
export function noise(x, y, z, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, t) => a + (b - a) * t;
  const p = (i, j) => l(hash(X, Y + i, Z + j, s), hash(X + 1, Y + i, Z + j, s), u);
  return l(l(p(0, 0), p(1, 0), v), l(p(0, 1), p(1, 1), v), w);
}
export const fbm = (x, y, z, s, o = 4) => { let a = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * noise(x, y, z, s + i * 17); n += a; a *= .5; x *= 2.03; y *= 2.03; z *= 2.03; } return t / n; };
export const rng = seed => { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* ---------- polygons: triangle pairs that were one quad become one again, so subdivision and lattices follow the real grid ---------- */
export function polygons(m) {
  const {P, T, U} = m, nt = tris(m), E = new Map(), n = [], used = new Uint8Array(nt), out = [], K = 67108864;
  const len = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  for (let t = 0; t < nt; t++) {
    const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3, u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1;
    n.push([x / l, y / l, z / l]); for (let k = 0; k < 3; k++) E.set(T[t * 3 + k] * K + T[t * 3 + (k + 1) % 3], t * 3 + k);
  }
  const corner = i => ({v: T[i], u: U ? [U[i * 2], U[i * 2 + 1]] : 0});
  const longest = t => { let b = 0, L = [0, 1, 2].map(k => len(T[t * 3 + k], T[t * 3 + (k + 1) % 3])); for (let k = 1; k < 3; k++) if (L[k] > L[b]) b = k; const s = [...L].sort((p, q) => q - p); return s[0] > s[1] * 1.02 ? b : -1; };
  for (let t = 0; t < nt; t++) {
    if (used[t]) continue; used[t] = 1; const k = longest(t), g = m.G ? m.G[t] : 0; let q = null;
    if (k >= 0) { const i = t * 3 + k, j = E.get(T[t * 3 + (k + 1) % 3] * K + T[i]); if (j != null) { const o = j / 3 | 0; if (!used[o] && o !== t && (!m.G || m.G[o] === g) && longest(o) === j % 3 && n[o][0] * n[t][0] + n[o][1] * n[t][1] + n[o][2] * n[t][2] > .8) { used[o] = 1; q = [corner(i), corner(o * 3 + (j + 2) % 3), corner(t * 3 + (k + 1) % 3), corner(t * 3 + (k + 2) % 3)]; } } }
    out.push({c: q || [corner(t * 3), corner(t * 3 + 1), corner(t * 3 + 2)], g});
  }
  return out;
}
function fromPolygons(P, polys, uv, mats) {
  const T = [], U = uv ? [] : null, G = mats ? [] : null, d = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2;
  for (const {c, g} of polys) { const r = c.length === 4 && d(c[1].v, c[3].v) < d(c[0].v, c[2].v) * .999 ? [c[1], c[2], c[3], c[0]] : c; for (let i = 1; i + 1 < r.length; i++) { T.push(r[0].v, r[i].v, r[i + 1].v); if (U) U.push(...r[0].u, ...r[i].u, ...r[i + 1].u); if (G) G.push(g); } }
  return mesh(P, T, U, G);
}
/* Catmull-Clark. `crease` 0..1 keeps edges sharper than 30 degrees crisp. */
function catmull(m, levels, crease) {
  let P = Array.from(m.P), polys = polygons(m), sharp = null; const K = 67108864, key = (a, b) => a < b ? a * K + b : b * K + a;
  guard(polys.reduce((s, p) => s + p.c.length, 0) * 4 ** (levels - 1) * 2);
  for (let L = 0; L < levels; L++) {
    const E = new Map(), fp = [], fn = [];
    polys.forEach((p, f) => {
      let x = 0, y = 0, z = 0; for (const {v} of p.c) { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; } const n = p.c.length; fp.push([x / n, y / n, z / n]);
      const [a, b, c] = p.c.map(q => q.v * 3), u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], w = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N) || 1; fn.push(N.map(q => q / l));
      p.c.forEach((q, i) => { const o = p.c[(i + 1) % n].v, k = key(q.v, o); let e = E.get(k); if (!e) E.set(k, e = {a: q.v, b: o, f: [], id: 0}); e.f.push(f); });
    });
    const first = !sharp; if (first) sharp = new Set();
    const nv = P.length / 3, Q = new F(nv * 3), R = new F(nv * 3), S = new F(nv * 3), nf = new Uint32Array(nv), ne = new Uint32Array(nv), ns = new Uint32Array(nv), hard = new Uint8Array(nv), O = P.slice(), child = new Set();
    polys.forEach((p, f) => { for (const {v} of p.c) { nf[v]++; for (let q = 0; q < 3; q++) Q[v * 3 + q] += fp[f][q]; } });
    const at = O.length / 3; fp.forEach(p => O.push(...p));
    for (const [k, e] of E) {
      const open = e.f.length !== 2; if (first && crease > 0 && !open && fn[e.f[0]][0] * fn[e.f[1]][0] + fn[e.f[0]][1] * fn[e.f[1]][1] + fn[e.f[0]][2] * fn[e.f[1]][2] < .866) sharp.add(k);
      const s = open ? 1 : sharp.has(k) ? crease : 0, mid = [0, 1, 2].map(q => (P[e.a * 3 + q] + P[e.b * 3 + q]) / 2); e.id = O.length / 3;
      for (let q = 0; q < 3; q++) { const sm = open ? mid[q] : (mid[q] * 2 + fp[e.f[0]][q] + fp[e.f[1]][q]) / 4; O.push(sm + (mid[q] - sm) * s); }
      for (const [v, o] of [[e.a, e.b], [e.b, e.a]]) { ne[v]++; for (let q = 0; q < 3; q++) R[v * 3 + q] += mid[q]; if (s) { ns[v]++; hard[v] |= open ? 2 : 1; for (let q = 0; q < 3; q++) S[v * 3 + q] += P[o * 3 + q]; } if (sharp.has(k)) child.add(key(v, e.id)); }
    }
    for (let v = 0; v < nv; v++) {
      const n = ne[v]; if (!n || !nf[v]) continue;
      for (let q = 0; q < 3; q++) { const i = v * 3 + q, V = P[i], sm = (Q[i] / nf[v] + 2 * R[i] / n + (n - 3) * V) / n, sh = ns[v] === 2 ? (S[i] + 6 * V) / 8 : V, k = hard[v] & 2 ? 1 : hard[v] && ns[v] > 1 ? crease : 0; O[i] = sm + (sh - sm) * k; }
    }
    const out = [], mixu = (...u) => u[0] ? [u.reduce((s, x) => s + x[0], 0) / u.length, u.reduce((s, x) => s + x[1], 0) / u.length] : 0;
    polys.forEach((p, f) => { const n = p.c.length, cu = mixu(...p.c.map(c => c.u)); p.c.forEach((c, i) => { const nx = p.c[(i + 1) % n], pv = p.c[(i + n - 1) % n]; out.push({g: p.g, c: [c, {v: E.get(key(c.v, nx.v)).id, u: mixu(c.u, nx.u)}, {v: at + f, u: cu}, {v: E.get(key(pv.v, c.v)).id, u: mixu(pv.u, c.u)}]}); }); });
    P = O; polys = out; sharp = child;
  }
  return fromPolygons(P, polys, m.U, m.G);
}

/* ---------- round or chamfer every edge sharper than `angle` ---------- */
function bevelEdges(m, width, segs, angle) {
  const {P, T} = m, nt = tris(m), K = 67108864, E = new Map(), N = [], cs = Math.cos(angle * Math.PI / 180), id = new Int32Array(nt).fill(-1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], pt = v => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  for (let t = 0; t < nt; t++) { const [a, b, c] = [0, 1, 2].map(k => pt(T[t * 3 + k])); N.push(unit(cross(sub(b, a), sub(c, a)))); for (let k = 0; k < 3; k++) E.set(T[t * 3 + k] * K + T[t * 3 + (k + 1) % 3], t); }
  let ng = 0; for (let s = 0; s < nt; s++) { if (id[s] >= 0) continue; id[s] = ng; const st = [s]; while (st.length) { const t = st.pop(); for (let k = 0; k < 3; k++) { const o = E.get(T[t * 3 + (k + 1) % 3] * K + T[t * 3 + k]); if (o != null && id[o] < 0 && dot(N[o], N[t]) >= cs) { id[o] = ng; st.push(o); } } } ng++; }
  const rim = [], into = new Map(); let min = Infinity;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], o = E.get(b * K + a); if (o == null || id[o] === id[t]) continue;
    const e = sub(pt(b), pt(a)); min = Math.min(min, Math.hypot(...e)); const i = unit(cross(N[t], unit(e)));
    rim.push([a, b, id[t], id[o], m.G ? m.G[t] : 0]); for (const v of [a, b]) { const q = v * K + id[t], l = into.get(q); l ? l.push(i) : into.set(q, [i]); }
  }
  if (!rim.length) return m; guard(nt + rim.length * segs * 2 + into.size * segs * 2);
  const w = Math.min(width, min * .46), O = Array.from(P), nw = new Map(), T2 = [], G2 = m.G ? [] : null, add = p => { O.push(p[0], p[1], p[2]); return O.length / 3 - 1; };
  for (const [q, l] of into) { let d = l[0]; if (l.length > 1) { const s = [l[0][0] + l[1][0], l[0][1] + l[1][1], l[0][2] + l[1][2]], c = Math.max(.3, 1 + dot(l[0], l[1])); d = s.map(x => x / c); } const v = Math.floor(q / K), p = pt(v); nw.set(q, add([p[0] + d[0] * w, p[1] + d[1] * w, p[2] + d[2] * w])); }
  const at = (v, g) => nw.get(v * K + g) ?? v;
  for (let t = 0; t < nt; t++) { T2.push(at(T[t * 3], id[t]), at(T[t * 3 + 1], id[t]), at(T[t * 3 + 2], id[t])); if (G2) G2.push(m.G[t]); }
  /* the arc across an edge at one of its ends, shared by everything that touches it */
  const arcs = new Map(), arc = (v, g, h) => { const lo = Math.min(g, h), hi = Math.max(g, h), k = v + ':' + lo + ':' + hi; let r = arcs.get(k); if (!r) { const a = at(v, lo), b = at(v, hi), c = pt(v); r = [a]; for (let i = 1; i < segs; i++) { const s = i / segs, x = (1 - s) * (1 - s), y = 2 * s * (1 - s), z = s * s; r.push(add([0, 1, 2].map(q => O[a * 3 + q] * x + c[q] * y + O[b * 3 + q] * z))); } r.push(b); arcs.set(k, r); } return g === lo ? r : [...r].reverse(); };
  const link = new Map();
  for (const [a, b, g, h, mt] of rim) {
    if (g < h) { const A = arc(a, g, h), B = arc(b, g, h); for (let i = 0; i < segs; i++) { T2.push(B[i], A[i], A[i + 1], B[i], A[i + 1], B[i + 1]); if (G2) G2.push(mt, mt); } }
    /* at the start of the edge the corner is walked from the neighbour to this face, at its end the other way */
    let l = link.get(a); if (!l) link.set(a, l = new Map()); l.set(h, [g, mt]);
  }
  for (const [v, l] of link) {
    if (l.size < 3) continue; const left = new Set(l.keys());
    while (left.size) {
      const s = left.values().next().value, ring = []; let g = s, n = 0, mt = 0, ok = true;
      do { left.delete(g); const x = l.get(g); if (!x) { ok = false; break; } ring.push(...arc(v, g, x[0]).slice(0, -1)); g = x[0]; mt = x[1]; } while (g !== s && ++n < 64);
      if (!ok || ring.length < 3) continue;
      if (segs === 1 && ring.length === 3) { T2.push(ring[0], ring[1], ring[2]); if (G2) G2.push(mt); continue; }
      const c = [0, 0, 0]; for (const r of ring) for (let q = 0; q < 3; q++) c[q] += O[r * 3 + q] / ring.length; const p = pt(v), k = segs > 1 ? .16 : 0, o = add([0, 1, 2].map(q => c[q] + (p[q] - c[q]) * k));
      for (let i = 0; i < ring.length; i++) { T2.push(o, ring[i], ring[(i + 1) % ring.length]); if (G2) G2.push(mt); }
    }
  }
  return compact(mesh(O, T2, null, G2));
}
export function compact(m) {
  const map = new Int32Array(m.P.length / 3).fill(-1), P = [], T = new Uint32Array(m.T.length);
  for (let i = 0; i < T.length; i++) { const v = m.T[i]; if (map[v] < 0) { map[v] = P.length / 3; P.push(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]); } T[i] = map[v]; }
  return {...m, P: F.from(P), T};
}

/* ---------- fewer triangles: quadric edge collapse ---------- */
function decimate(m, keep) {
  const {T} = m, P = m.P.slice(), nt = tris(m), nv = P.length / 3, target = Math.max(4, Math.round(nt * keep)); if (target >= nt) return m;
  const Q = new F(nv * 10), tv = T.slice(), dead = new Uint8Array(nt), vt = Array.from({length: nv}, () => []), ver = new Uint32Array(nv), gone = new Uint8Array(nv), E = new Map(), K = 67108864;
  const nrm = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const plane = (v, n, d, w) => { const [a, b, c] = n, i = v * 10; Q[i] += w * a * a; Q[i + 1] += w * a * b; Q[i + 2] += w * a * c; Q[i + 3] += w * a * d; Q[i + 4] += w * b * b; Q[i + 5] += w * b * c; Q[i + 6] += w * b * d; Q[i + 7] += w * c * c; Q[i + 8] += w * c * d; Q[i + 9] += w * d * d; };
  for (let t = 0; t < nt; t++) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], n = nrm(...v), l = Math.hypot(...n) || 1, u = n.map(x => x / l), d = -(u[0] * P[v[0] * 3] + u[1] * P[v[0] * 3 + 1] + u[2] * P[v[0] * 3 + 2]); for (let k = 0; k < 3; k++) { plane(v[k], u, d, l); vt[v[k]].push(t); const a = v[k], b = v[(k + 1) % 3], e = Math.min(a, b) * K + Math.max(a, b), x = E.get(e); E.set(e, x ? {n: x.n + 1} : {n: 1, a, b, u}); } }
  /* open borders hold their outline */
  for (const e of E.values()) if (e.n === 1) { const d = [0, 1, 2].map(q => P[e.b * 3 + q] - P[e.a * 3 + q]), n = [d[1] * e.u[2] - d[2] * e.u[1], d[2] * e.u[0] - d[0] * e.u[2], d[0] * e.u[1] - d[1] * e.u[0]], l = Math.hypot(...n) || 1, u = n.map(x => x / l), D = -(u[0] * P[e.a * 3] + u[1] * P[e.a * 3 + 1] + u[2] * P[e.a * 3 + 2]); plane(e.a, u, D, l * 10); plane(e.b, u, D, l * 10); }
  const cost = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const H = [], up = i => { const x = H[i]; while (i) { const p = i - 1 >> 1; if (H[p].c <= x.c) break; H[i] = H[p]; i = p; } H[i] = x; }, pop = () => { const r = H[0], x = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1].c < H[c].c) c++; if (H[c].c >= x.c) break; H[i] = H[c]; i = c; } H[i] = x; } return r; };
  const q = new F(10), add = (a, b) => {
    for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i];
    let best = null; const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], B = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], c = [A, B, A.map((x, i) => (x + B[i]) / 2)];
    const det = q[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[5] - q[4] * q[2]), sc = (q[0] + q[4] + q[7]) ** 3;
    if (Math.abs(det) > sc * 1e-5) { const x = -(q[3] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[6] * q[7] - q[5] * q[8]) + q[2] * (q[6] * q[5] - q[4] * q[8])) / det, y = -(q[0] * (q[6] * q[7] - q[8] * q[5]) - q[3] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[8] - q[6] * q[2])) / det, z = -(q[0] * (q[4] * q[8] - q[5] * q[6]) - q[1] * (q[1] * q[8] - q[6] * q[2]) + q[3] * (q[1] * q[5] - q[4] * q[2])) / det; c.push([x, y, z]); }
    for (const p of c) { const e = Math.max(0, cost(q, ...p)); if (!best || e < best.c) best = {c: e, p}; }
    H.push({c: best.c + 1e-12 * ((A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2), a, b, va: ver[a], vb: ver[b], p: best.p}); up(H.length - 1);
  };
  for (const k of E.keys()) add(Math.floor(k / K), k % K);
  let live = nt;
  while (live > target && H.length) {
    const {a, b, va, vb, p} = pop(); if (gone[a] || gone[b] || ver[a] !== va || ver[b] !== vb) continue;
    const na = new Set(), nb = new Set(); for (const [v, s] of [[a, na], [b, nb]]) for (const t of vt[v]) if (!dead[t]) for (let k = 0; k < 3; k++) s.add(tv[t * 3 + k]);
    let shared = 0; for (const v of na) if (v !== a && v !== b && nb.has(v)) shared++; let both = 0; for (const t of vt[a]) if (!dead[t] && (tv[t * 3] === b || tv[t * 3 + 1] === b || tv[t * 3 + 2] === b)) both++;
    if (shared !== both) continue;   // would pinch the surface
    let flip = false; for (const [v, o] of [[a, b], [b, a]]) for (const t of vt[v]) { if (dead[t]) continue; const c = [tv[t * 3], tv[t * 3 + 1], tv[t * 3 + 2]]; if (c.includes(o)) continue; const n0 = nrm(...c), s = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; P.set(p, v * 3); const n1 = nrm(...c); P.set(s, v * 3); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] <= .1 * Math.hypot(...n0) * Math.hypot(...n1)) { flip = true; break; } }
    if (flip) continue;
    P.set(p, a * 3); gone[b] = 1; ver[a]++; for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i];
    for (const t of vt[b]) { if (dead[t]) continue; let has = false; for (let k = 0; k < 3; k++) if (tv[t * 3 + k] === a) has = true; if (has) { dead[t] = 1; live--; continue; } for (let k = 0; k < 3; k++) if (tv[t * 3 + k] === b) tv[t * 3 + k] = a; vt[a].push(t); }
    vt[a] = vt[a].filter(t => !dead[t]); vt[b] = [];
    const ring = new Set(); for (const t of vt[a]) for (let k = 0; k < 3; k++) ring.add(tv[t * 3 + k]); ring.delete(a); for (const v of ring) add(a, v);
  }
  const T2 = [], U = m.U ? [] : null, G = m.G ? [] : null; for (let t = 0; t < nt; t++) if (!dead[t]) { T2.push(tv[t * 3], tv[t * 3 + 1], tv[t * 3 + 2]); if (U) for (let k = 0; k < 6; k++) U.push(m.U[t * 6 + k]); if (G) G.push(m.G[t]); }
  return compact(mesh(P, T2, U, G));
}

/* ---------- melt everything into one skin: winding along columns, then surface nets ---------- */
function fuse(m, res, blur) {
  const b = bounds(m), s = Math.max(...b.size) / res || 1, pad = 2 + blur, n = b.size.map(v => Math.ceil(v / s) + pad * 2 + 1), o = b.lo.map(v => v - pad * s + s * .013), [X, Y, Z] = n; if (X * Y * Z > 9e6) throw new Error('lower the detail.');
  const {P, T} = m, hits = Array.from({length: X * Y}, () => []);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3, c = T[t + 1] * 3, d = T[t + 2] * 3, x0 = P[a], y0 = P[a + 1], x1 = P[c], y1 = P[c + 1], x2 = P[d], y2 = P[d + 1], D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(D) < 1e-14) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(x0, x1, x2) - o[0]) / s)), i1 = Math.min(X - 1, Math.floor((Math.max(x0, x1, x2) - o[0]) / s)), j0 = Math.max(0, Math.ceil((Math.min(y0, y1, y2) - o[1]) / s)), j1 = Math.min(Y - 1, Math.floor((Math.max(y0, y1, y2) - o[1]) / s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = o[0] + i * s, y = o[1] + j * s, u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / D, v = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / D; if (u < 0 || v < 0 || u + v > 1) continue; hits[j * X + i].push([P[a + 2] + u * (P[c + 2] - P[a + 2]) + v * (P[d + 2] - P[a + 2]), D > 0 ? 1 : -1]); }
  }
  let f = new Float32Array(X * Y * Z);
  hits.forEach((h, c) => { if (!h.length) return; h.sort((a, b) => a[0] - b[0]); let w = 0, k = 0; for (let z = 0; z < Z; z++) { const at = o[2] + z * s; while (k < h.length && h[k][0] <= at) w += h[k++][1]; if (w) f[z * X * Y + c] = 1; } });
  for (let p = 0; p < blur; p++) for (const st of [1, X, X * Y]) { const g = f.slice(); for (let i = st; i < f.length - st; i++) g[i] = f[i - st] * .25 + f[i] * .5 + f[i + st] * .25; f = g; }
  const id = new Int32Array(f.length).fill(-1), O = [], T2 = [], ix = (x, y, z) => (z * Y + y) * X + x, C = [0, 1, X, X + 1, X * Y, X * Y + 1, X * Y + X, X * Y + X + 1];
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
    const i = ix(x, y, z); let k = 0; for (let c = 0; c < 8; c++) if (f[i + C[c]] > .5) k |= 1 << c; if (!k || k === 255) continue;
    let px = 0, py = 0, pz = 0, q = 0; for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) { if (a & d) continue; const e = a | d, u = f[i + C[a]], v = f[i + C[e]]; if (u > .5 === v > .5) continue; const r = (.5 - u) / (v - u); px += (a & 1) + (d === 1 ? r : 0); py += (a >> 1 & 1) + (d === 2 ? r : 0); pz += (a >> 2) + (d === 4 ? r : 0); q++; }
    id[i] = O.length / 3; O.push(o[0] + (x + px / q) * s, o[1] + (y + py / q) * s, o[2] + (z + pz / q) * s);
  }
  for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
    const i = ix(x, y, z), a = f[i] > .5; for (const [d, u, v] of [[1, X, X * Y], [X, X * Y, 1], [X * Y, 1, X]]) { if (f[i + d] > .5 === a) continue; const p = id[i - u - v], q = id[i - v], r = id[i], w = id[i - u]; if (p < 0 || q < 0 || r < 0 || w < 0) continue; a ? T2.push(p, q, r, p, r, w) : T2.push(p, r, q, p, w, r); }
  }
  if (!T2.length) throw new Error('nothing solid was found. Close the shape or raise the detail.'); guard(T2.length / 3);
  return relax(mesh(O, T2, null, null), 2, .5);
}
function relax(m, times, k) {
  const {T} = m, nv = m.P.length / 3, nb = Array.from({length: nv}, () => new Set()), open = new Map(); let P = m.P.slice();
  for (let t = 0; t < T.length; t += 3) for (let i = 0; i < 3; i++) { const a = T[t + i], b = T[t + (i + 1) % 3]; nb[a].add(b); nb[b].add(a); const e = Math.min(a, b) * 67108864 + Math.max(a, b); open.set(e, (open.get(e) || 0) + 1); }
  const edge = new Uint8Array(nv); for (const [e, n] of open) if (n === 1) { edge[Math.floor(e / 67108864)] = 1; edge[e % 67108864] = 1; }
  const list = nb.map(s => [...s]), pass = s => { const O = P.slice(); for (let v = 0; v < nv; v++) { const l = list[v]; if (!l.length || edge[v]) continue; for (let q = 0; q < 3; q++) { let a = 0; for (const u of l) a += P[u * 3 + q]; O[v * 3 + q] += (a / l.length - P[v * 3 + q]) * s; } } P = O; };
  for (let i = 0; i < times; i++) { pass(k); pass(-k * 1.03); if (k > .01) pass(k * .5); }   // out and most of the way back, so it smooths without shrinking away
  return {...m, P};
}

/* ---------- struts and balls along the real edges ---------- */
function lattice(m, radius, sides) {
  const E = new Map(), used = new Set(); for (const {c} of polygons(m)) c.forEach((q, i) => { const a = q.v, b = c[(i + 1) % c.length].v; E.set(Math.min(a, b) * 67108864 + Math.max(a, b), [a, b]); used.add(a); });
  guard(E.size * sides * 2 + used.size * 20); const P = [], T = [], p = v => [m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]];
  for (const [a, b] of E.values()) {
    const A = p(a), B = p(b), d = B.map((x, i) => x - A[i]), l = Math.hypot(...d) || 1, z = d.map(x => x / l), h = Math.abs(z[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let u = [h[1] * z[2] - h[2] * z[1], h[2] * z[0] - h[0] * z[2], h[0] * z[1] - h[1] * z[0]]; const ul = Math.hypot(...u); u = u.map(x => x / ul); const v = [z[1] * u[2] - z[2] * u[1], z[2] * u[0] - z[0] * u[2], z[0] * u[1] - z[1] * u[0]], o = P.length / 3;
    for (let i = 0; i < sides; i++) { const c = Math.cos(i / sides * Math.PI * 2) * radius, s = Math.sin(i / sides * Math.PI * 2) * radius; for (const e of [A, B]) P.push(...e.map((x, q) => x + u[q] * c + v[q] * s)); }
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, a0 = o + i * 2, b0 = o + j * 2; T.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
    const e = P.length / 3; P.push(...A, ...B); for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; T.push(e, o + j * 2, o + i * 2, e + 1, o + i * 2 + 1, o + j * 2 + 1); }
  }
  const g = (1 + Math.sqrt(5)) / 2, k = radius * 1.12 / Math.hypot(1, g), I = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]], J = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (const v of used) { const o = P.length / 3, c = p(v); for (const q of I) P.push(c[0] + q[0] * k, c[1] + q[1] * k, c[2] + q[2] * k); for (const j of J) T.push(o + j); }
  return mesh(P, T, null, null);
}
function solidify(m, d) {
  const N = pointNormals(m), n = m.P.length / 3, P = new F(n * 6), T = Array.from(m.T), U = m.U ? Array.from(m.U) : null, G = m.G ? Array.from(m.G) : null, E = new Map(), K = 67108864; P.set(m.P);
  for (let i = 0; i < n * 3; i++) P[n * 3 + i] = m.P[i] - N[i] * d;
  for (let t = 0; t < tris(m); t++) { const a = m.T[t * 3], b = m.T[t * 3 + 1], c = m.T[t * 3 + 2]; T.push(a + n, c + n, b + n); if (U) { const u = m.U.subarray(t * 6, t * 6 + 6); U.push(u[0], u[1], u[4], u[5], u[2], u[3]); } if (G) G.push(m.G[t]); [[a, b], [b, c], [c, a]].forEach(([x, y]) => E.set(x * K + y, t)); }
  for (const [k, t] of E) { const a = Math.floor(k / K), b = k % K; if (E.has(b * K + a)) continue; T.push(b, a, a + n, b, a + n, b + n); if (U) U.push(1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1); if (G) G.push(m.G[t], m.G[t]); }
  return mesh(P, T, U, G);
}
const flip = m => { const T = m.T.slice(), U = m.U ? m.U.slice() : null; for (let t = 0; t < T.length; t += 3) { const x = T[t + 1]; T[t + 1] = T[t + 2]; T[t + 2] = x; if (U) for (let q = 0; q < 2; q++) { const i = t * 2 + 2 + q, y = U[i]; U[i] = U[i + 2]; U[i + 2] = y; } } return {...m, T, U}; };
const turn = (o, ax, a, c = [0, 0, 0]) => { const i = (ax + 1) % 3, j = (ax + 2) % 3, x = o[i] - c[i], y = o[j] - c[j], s = Math.sin(a), k = Math.cos(a); o[i] = c[i] + x * k - y * s; o[j] = c[j] + x * s + y * k; };
const weld = m => { const r = fromBuffers(m.P, m.T, null, null); return r.T.length === m.T.length ? {...r, U: m.U, G: m.G} : r; };

/* scatter copies of one mesh over the surface of another */
export function scatter(on, item, {count = 60, seed = 1, scale = .15, vary = .4, align = true, sink = 0} = {}) {
  /* many copies are seen small: a heavy item is thinned so the whole set stays light */
  const most = Math.max(40, Math.floor(240000 / count)); if (tris(item) > most) item = decimate(item, most / tris(item)); guard(tris(item) * count); const {P, T} = on, nt = tris(on), sum = new F(nt), r = rng(seed), N = []; let total = 0;
  for (let t = 0; t < nt; t++) { const [a, b, c] = [T[t * 3] * 3, T[t * 3 + 1] * 3, T[t * 3 + 2] * 3], u = [0, 1, 2].map(q => P[b + q] - P[a + q]), v = [0, 1, 2].map(q => P[c + q] - P[a + q]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); N.push(n.map(x => x / (l || 1))); total += l; sum[t] = total; }
  const ib = bounds(item), k0 = bounds(on).d * scale / ib.d, out = [];
  for (let i = 0; i < count; i++) {
    const want = r() * total; let lo = 0, hi = nt - 1; while (lo < hi) { const c = lo + hi >> 1; sum[c] < want ? lo = c + 1 : hi = c; }
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const [a, b, c] = [T[lo * 3] * 3, T[lo * 3 + 1] * 3, T[lo * 3 + 2] * 3], at = [0, 1, 2].map(q => P[a + q] + u * (P[b + q] - P[a + q]) + v * (P[c + q] - P[a + q]));
    const y = align ? N[lo] : [0, 1, 0], h = Math.abs(y[1]) < .95 ? [0, 1, 0] : [1, 0, 0]; let x = [h[1] * y[2] - h[2] * y[1], h[2] * y[0] - h[0] * y[2], h[0] * y[1] - h[1] * y[0]]; const xl = Math.hypot(...x); x = x.map(q => q / xl); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], s = k0 * (1 - vary * r()), g = r() * Math.PI * 2, cg = Math.cos(g), sg = Math.sin(g);
    out.push(move(item, o => { const px = (o[0] - ib.mid[0]) * s, py = (o[1] - ib.lo[1]) * s - sink * ib.size[1] * s, pz = (o[2] - ib.mid[2]) * s, rx = px * cg - pz * sg, rz = px * sg + pz * cg; for (let q = 0; q < 3; q++) o[q] = at[q] + x[q] * rx + y[q] * py + z[q] * rz; }));
  }
  return merge(out);
}

/* ---------- the solid kit (src/model) as modifiers ---------- */
const kit = m => ({pos: Float64Array.from(m.P), idx: Uint32Array.from(m.T), mat: m.G ? Uint16Array.from(m.G) : new Uint16Array(tris(m))});
const closed = m => { const e = new Map(); for (let t = 0; t < m.T.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.T[t + k], b = m.T[t + (k + 1) % 3], i = a < b ? a * 4294967 + b : b * 4294967 + a; e.set(i, (e.get(i) || 0) + (a < b ? 1 : -1)); } for (const v of e.values()) if (v) return false; return true; };
const needSolid = (m, what) => { if (!closed(m)) throw new Error(what + ' needs a closed solid. Add Thickness or Fuse before it.'); };
/* new skin has no texture coordinates of its own: project them from the side each face points to, one repeat across the longest side */
function fromKit(r, multi) {
  const m = mesh(r.pos, r.idx, null, multi ? r.mat : null), b = bounds(m), big = Math.max(...b.size) || 1, long = longAxis(b.size), U = new Float32Array(m.T.length * 2);
  for (let t = 0; t < tris(m); t++) { const q = [0, 1, 2].map(k => { const i = m.T[t * 3 + k] * 3; return [m.P[i], m.P[i + 1], m.P[i + 2]]; }), u = q[1].map((v, k) => v - q[0][k]), w = q[2].map((v, k) => v - q[0][k]), ax = faceAxis([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]);
    q.forEach((v, k) => { const c = uvAt(v.map(n => n / big), ax, long); U[t * 6 + k * 2] = c[0]; U[t * 6 + k * 2 + 1] = c[1]; }); }
  return mesh(m.P, m.T, U, m.G);
}

/* ---------- the modifiers ---------- */
const N_ = (k, label, min, max, step, def) => ({k, label, type: 'num', min, max, step, def}), A_ = (def, label = 'Axis') => ({k: 'axis', label, type: 'axis', def}), B_ = (k, label, def) => ({k, label, type: 'bool', def}), K_ = (k, label, options, def) => ({k, label, type: 'pick', options, def}), rad = Math.PI / 180;
export const MODS = {
  array: {label: 'Array', group: 'Repeat', hint: 'Copies in a row', params: [N_('count', 'Copies', 1, 60, 1, 4), N_('x', 'Step X', -3, 3, .01, 1.1), N_('y', 'Step Y', -3, 3, .01, 0), N_('z', 'Step Z', -3, 3, .01, 0), N_('turn', 'Turn each', -180, 180, 1, 0), N_('scale', 'Size each', .5, 1.5, .01, 1)],
    run(m, p) { const b = bounds(m), out = []; guard(tris(m) * p.count); for (let i = 0; i < p.count; i++) { const s = p.scale ** i; out.push(move(m, o => { for (let q = 0; q < 3; q++) o[q] = b.mid[q] + (o[q] - b.mid[q]) * s; turn(o, 1, p.turn * i * rad, b.mid); o[0] += p.x * b.size[0] * i; o[1] += p.y * b.size[1] * i; o[2] += p.z * b.size[2] * i; })); } return merge(out); }},
  radial: {label: 'Radial', group: 'Repeat', hint: 'Copies around a circle', params: [N_('count', 'Copies', 2, 80, 1, 8), N_('radius', 'Radius', 0, 5, .01, 1.5), N_('arc', 'Arc', 10, 360, 1, 360), N_('rise', 'Rise', -3, 3, .01, 0), A_('y')],
    run(m, p) { const ax = AX[p.axis], b = bounds(m), i1 = (ax + 1) % 3, r = p.radius * Math.max(...b.size), out = [], full = p.arc >= 360; guard(tris(m) * p.count); for (let i = 0; i < p.count; i++) { const a = p.arc * rad * i / (full ? p.count : Math.max(1, p.count - 1)); out.push(move(m, o => { o[i1] += r; turn(o, ax, a, b.mid); o[ax] += p.rise * b.size[ax] * i / p.count; })); } return merge(out); }},
  mirror: {label: 'Mirror', group: 'Repeat', hint: 'One half, twice', params: [A_('x'), N_('offset', 'Mirror line', -1, 1, .01, 0), B_('cut', 'Join in the middle', true)],
    run(m, p) { const ax = AX[p.axis], b = bounds(m), at = b.mid[ax] + p.offset * b.size[ax] / 2, e = b.d * 1e-6; let h = m; if (p.cut) { h = planeCut(m, ax, at); const T = [], U = h.U ? [] : null, G = h.G ? [] : null; for (let t = 0; t < tris(h); t++) { const s = [0, 1, 2].map(k => h.P[h.T[t * 3 + k] * 3 + ax] - at); if (Math.max(...s) <= e) continue; T.push(h.T[t * 3], h.T[t * 3 + 1], h.T[t * 3 + 2]); if (U) for (let k = 0; k < 6; k++) U.push(h.U[t * 6 + k]); if (G) G.push(h.G[t]); } h = compact(mesh(h.P, T, U, G)); } return weld(merge([h, flip(move(h, o => { o[ax] = 2 * at - o[ax]; }))])); }},
  subdivide: {label: 'Smooth surface', group: 'Shape', hint: 'Subdivide into curves', params: [N_('levels', 'Levels', 1, 5, 1, 2), N_('crease', 'Keep edges', 0, 1, .01, 0)], run: (m, p) => catmull(m, p.levels, p.crease)},
  bevel: {label: 'Round edges', group: 'Shape', hint: 'Bevel every sharp edge', params: [N_('width', 'Width', 0, .3, .002, .05), N_('segments', 'Roundness', 1, 8, 1, 4), N_('angle', 'Edges sharper than', 5, 90, 1, 30)], run: (m, p) => p.width > 0 ? bevelEdges(m, p.width * bounds(m).d, p.segments, p.angle) : m},
  relax: {label: 'Relax', group: 'Shape', hint: 'Iron out bumps', params: [N_('times', 'Passes', 1, 40, 1, 6), N_('strength', 'Strength', 0, 1, .01, .5)], run: (m, p) => relax(m, p.times, p.strength)},
  bend: {label: 'Bend', group: 'Deform', hint: 'Curl along its length', params: [N_('angle', 'Angle', -360, 360, 1, 90), A_('y', 'Along'), B_('side', 'Bend sideways', false)],
    run(m, p) { if (!p.angle) return m; const ax = AX[p.axis], d = (ax + (p.side ? 2 : 1)) % 3, b = bounds(m), k = p.angle * rad / (b.size[ax] || 1); return move(slices(m, ax, Math.max(6, Math.ceil(Math.abs(p.angle) / 8))), o => { const t = (o[ax] - b.mid[ax]) * k, r = 1 / k - (o[d] - b.mid[d]); o[ax] = b.mid[ax] + Math.sin(t) * r; o[d] = b.mid[d] + 1 / k - Math.cos(t) * r; }); }},
  twist: {label: 'Twist', group: 'Deform', hint: 'Wring around an axis', params: [N_('angle', 'Angle', -720, 720, 1, 120), A_('y')], run(m, p) { const ax = AX[p.axis], b = bounds(m); return move(slices(m, ax, Math.max(6, Math.ceil(Math.abs(p.angle) / 6))), o => turn(o, ax, p.angle * rad * ((o[ax] - b.lo[ax]) / (b.size[ax] || 1) - .5), b.mid)); }},
  taper: {label: 'Taper', group: 'Deform', hint: 'Narrow or flare one end', params: [N_('amount', 'Amount', -1, 2, .01, -.5), N_('curve', 'Bulge', -1, 1, .01, 0), A_('y')], run(m, p) { const ax = AX[p.axis], b = bounds(m); return move(slices(m, ax, p.curve ? 24 : 1), o => { const t = (o[ax] - b.lo[ax]) / (b.size[ax] || 1), s = Math.max(.001, 1 + p.amount * t + p.curve * 4 * t * (1 - t)); for (const q of [(ax + 1) % 3, (ax + 2) % 3]) o[q] = b.mid[q] + (o[q] - b.mid[q]) * s; }); }},
  stretch: {label: 'Stretch', group: 'Deform', hint: 'Longer and thinner', params: [N_('amount', 'Amount', -.9, 3, .01, .5), A_('y')], run(m, p) { const ax = AX[p.axis], b = bounds(m), s = 1 + p.amount; return move(slices(m, ax, 24), o => { const t = (o[ax] - b.mid[ax]) / (b.size[ax] || 1) * 2, k = 1 + (1 / Math.sqrt(s) - 1) * (1 - t * t); o[ax] = b.mid[ax] + (o[ax] - b.mid[ax]) * s; for (const q of [(ax + 1) % 3, (ax + 2) % 3]) o[q] = b.mid[q] + (o[q] - b.mid[q]) * k; }); }},
  spherify: {label: 'Spherify', group: 'Deform', hint: 'Pull toward a ball', params: [N_('amount', 'Amount', 0, 1, .01, .6), N_('detail', 'Detail', 0, 40, 1, 16)], run(m, p) { const b = bounds(m), r = (b.size[0] + b.size[1] + b.size[2]) / 6; return move(refine(m, p.detail), o => { const d = [0, 1, 2].map(q => o[q] - b.mid[q]), l = Math.hypot(...d) || 1; for (let q = 0; q < 3; q++) o[q] = b.mid[q] + d[q] * (1 + (r / l - 1) * p.amount); }); }},
  inflate: {label: 'Inflate', group: 'Deform', hint: 'Puff out or shrink in', params: [N_('amount', 'Amount', -.3, .5, .002, .06)], run(m, p) { const N = pointNormals(m), d = p.amount * bounds(m).d; return move(m, (o, i) => { for (let q = 0; q < 3; q++) o[q] += N[i + q] * d; }); }},
  noise: {label: 'Noise', group: 'Surface', hint: 'Rock, clay and terrain', params: [N_('amount', 'Height', 0, .5, .002, .08), N_('scale', 'Scale', .2, 12, .05, 2.5), N_('octaves', 'Roughness', 1, 6, 1, 4), N_('detail', 'Detail', 0, 90, 1, 36), N_('seed', 'Seed', 0, 99, 1, 1), B_('ridge', 'Ridges', false)],
    run(m, p) { const b = bounds(m); m = refine(m, p.detail); const N = pointNormals(m), s = p.scale / b.d * 2, d = p.amount * b.d; return move(m, (o, i) => { let v = fbm((o[0] - b.mid[0]) * s, (o[1] - b.mid[1]) * s, (o[2] - b.mid[2]) * s, p.seed, p.octaves); if (p.ridge) v = (1 - Math.abs(v) * 2.4) * .8; else v *= 1.7; for (let q = 0; q < 3; q++) o[q] += N[i + q] * v * d; }); }},
  ripple: {label: 'Ripple', group: 'Surface', hint: 'Waves from the middle', params: [N_('amount', 'Height', 0, .3, .002, .04), N_('waves', 'Waves', .5, 20, .1, 5), N_('phase', 'Phase', 0, 360, 1, 0), N_('detail', 'Detail', 0, 90, 1, 48), A_('y')], run(m, p) { const ax = AX[p.axis], b = bounds(m); m = refine(m, p.detail); const N = pointNormals(m), i1 = (ax + 1) % 3, i2 = (ax + 2) % 3, R = Math.max(b.size[i1], b.size[i2]) / 2 || 1; return move(m, (o, i) => { const v = Math.sin(Math.hypot(o[i1] - b.mid[i1], o[i2] - b.mid[i2]) / R * p.waves * Math.PI * 2 - p.phase * rad) * p.amount * b.d; for (let q = 0; q < 3; q++) o[q] += N[i + q] * v; }); }},
  solidify: {label: 'Thickness', group: 'Build', hint: 'Give a sheet or shell depth', params: [N_('thickness', 'Thickness', .001, .3, .001, .03)], run: (m, p) => solidify(m, p.thickness * bounds(m).d)},
  lattice: {label: 'Lattice', group: 'Build', hint: 'Edges become struts', params: [N_('radius', 'Strut', .002, .06, .001, .012), N_('sides', 'Sides', 3, 12, 1, 6)], run: (m, p) => lattice(m, p.radius * bounds(m).d, p.sides)},
  explode: {label: 'Explode', group: 'Build', hint: 'Break into flying faces', params: [N_('amount', 'Distance', 0, 1, .005, .12), N_('shrink', 'Shrink', 0, .95, .01, .1), N_('spin', 'Tumble', 0, 180, 1, 20), N_('seed', 'Seed', 0, 99, 1, 1)],
    run(m, p) { const P = [], T = [], G = m.G ? [] : null, U = m.U ? [] : null, r = rng(p.seed + 1), d = bounds(m).d * p.amount; for (const {c, g} of polygons(m)) { const v = c.map(q => [m.P[q.v * 3], m.P[q.v * 3 + 1], m.P[q.v * 3 + 2]]), mid = [0, 1, 2].map(q => v.reduce((s, x) => s + x[q], 0) / v.length), a = v[1].map((x, i) => x - v[0][i]), b = v[2].map((x, i) => x - v[0][i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1, k = d * (.5 + r()), ax = Math.floor(r() * 3), an = (r() * 2 - 1) * p.spin * rad, o = P.length / 3; for (const x of v) { const y = x.map((e, q) => mid[q] + (e - mid[q]) * (1 - p.shrink)); turn(y, ax, an, mid); P.push(...y.map((e, q) => e + n[q] / l * k)); } for (let i = 1; i + 1 < v.length; i++) { T.push(o, o + i, o + i + 1); if (U) U.push(...c[0].u, ...c[i].u, ...c[i + 1].u); if (G) G.push(g); } } return solidify(mesh(P, T, U, G), bounds(m).d * .004); }},
  fuse: {label: 'Fuse', group: 'Mesh', hint: 'Melt parts into one clean skin', params: [N_('detail', 'Detail', 12, 110, 1, 48), N_('melt', 'Melt', 0, 6, 1, 1)], run: (m, p) => fuse(m, p.detail, p.melt)},
  decimate: {label: 'Simplify', group: 'Mesh', hint: 'Fewer triangles, same shape', params: [N_('keep', 'Keep', .01, 1, .01, .4)], run: (m, p) => decimate(m, p.keep)},
  shear: {label: 'Slant', group: 'Deform', hint: 'Lean like italics', params: [N_('amount', 'Lean', -1.5, 1.5, .01, .35), A_('x', 'Towards'), B_('side', 'Lean the other way up', false)], run(m, p) { const a = AX[p.axis], u = a === 1 ? (p.side ? 2 : 0) : p.side ? (a === 0 ? 2 : 0) : 1, b = bounds(m); return move(m, o => { o[a] += (o[u] - b.mid[u]) * p.amount; }); }},
  wave: {label: 'Wave', group: 'Deform', hint: 'Flags, water and ribbons', params: [N_('amount', 'Height', 0, .5, .002, .08), N_('waves', 'Waves', .25, 12, .05, 2), N_('phase', 'Phase', 0, 1, .01, 0), A_('x', 'Along'), {k: 'up', label: 'Rises along', type: 'axis', def: 'y'}], run(m, p) { const a = AX[p.axis], u = AX[p.up] === a ? (a + 1) % 3 : AX[p.up], b = bounds(m), t = tessellate(m, Math.max(b.size[a] / Math.max(24, p.waves * 14), b.d / 160)); return move(t, o => { o[u] += Math.sin(((o[a] - b.lo[a]) / (b.size[a] || 1) * p.waves + p.phase) * 2 * Math.PI) * p.amount * b.d / 2; }); }},
  relief: {label: 'Relief', group: 'Surface', hint: 'Bricks, weave, scales, for real', params: [K_('pattern', 'Pattern', Object.keys(PATTERNS).filter(k => k !== 'none'), 'brick'), N_('depth', 'Depth', -.1, .1, .001, .015), N_('repeat', 'Repeats', .5, 12, .25, 2), N_('detail', 'Detail', 20, 150, 5, 70)],
    run(m, p) { const b = bounds(m), big = Math.max(...b.size) || 1, t = tessellate(m, big / p.detail), N = pointNormals(t), long = longAxis(b.size); let i = 0; return move(t, o => { const k = i++ * 3, n = [N[k], N[k + 1], N[k + 2]], q = uvAt(o.map(v => v / big * p.repeat), faceAxis(n), long), h = patternAt(p.pattern, q[0], q[1]).h * p.depth * big; o[0] += n[0] * h; o[1] += n[1] * h; o[2] += n[2] * h; }); }},
  slice: {label: 'Slice', group: 'Build', hint: 'Cut it open, cleanly capped', params: [A_('x', 'Across'), N_('at', 'Where', -1, 1, .01, 0), B_('other', 'Keep the other side', false)],
    run(m, p) { needSolid(m, 'Slice'); const b = bounds(m), a = AX[p.axis], c = b.mid[a] + p.at * b.size[a] / 2, g = b.d, lo = b.mid.map(v => v - g), hi = b.mid.map(v => v + g); if (p.other) hi[a] = c + b.d * 1.37e-6; else lo[a] = c + b.d * 1.37e-6;
      const P = [], T = [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5]; for (let i = 0; i < 8; i++) P.push(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]);
      const r = boolean('cut', kit(m), {pos: Float64Array.from(P), idx: Uint32Array.from(T), mat: new Uint16Array(12)}, {strict: false}).mesh; if (!r.idx.length) throw new Error('nothing is left on that side.'); return fromKit(r, !!m.G); }},
  grow: {label: 'Offset', group: 'Build', hint: 'Thicker or thinner, rounded', params: [N_('amount', 'Amount', -.2, .2, .002, .03), N_('detail', 'Detail', 12, 60, 1, 26)], run(m, p) { needSolid(m, 'Offset'); const b = bounds(m), r = offsetMesh(kit(m), p.amount * b.d, Math.max(...b.size) / p.detail); if (!r.idx.length) throw new Error('that shrinks it away completely.'); return fromKit(r); }},
  wrap: {label: 'Wrap', group: 'Build', hint: 'Shrink-wrap it tight', params: [], run: m => fromKit(wrapHull(pointsOf(kit(m))))},
  rebuild: {label: 'Rebuild', group: 'Mesh', hint: 'Even mesh, ready to sculpt', params: [N_('detail', 'Detail', 12, 80, 1, 32)], run(m, p) { needSolid(m, 'Rebuild'); return fromKit(rebuild(kit(m), Math.max(...bounds(m).size) / p.detail)); }},
  unwrap: {label: 'Unwrap', group: 'Mesh', hint: 'Lay the surface out flat for textures', params: [N_('angle', 'Cut edges over', 5, 89, 1, 40), N_('spread', 'Piece size', 20, 85, 1, 62), N_('gap', 'Gap', 0, .04, .001, .006)], run(m, p) { if (tris(m) > 60000) throw new Error('unwrapping needs under 60,000 triangles. Add Simplify before it.'); const r = flat(m, {angle: p.angle, spread: p.spread, margin: p.gap}).mesh; return mesh(m.P, m.T, r.U, m.G); }}
};
export const defaults = t => Object.fromEntries(MODS[t].params.map(p => [p.k, p.def]));
/* a stack from a file, a link or an agent: unknown steps are dropped, numbers are kept in range */
export function cleanStack(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(s => s && Object.hasOwn(MODS, s.t)).slice(0, 24).map(s => {
    const p = {}; for (const d of MODS[s.t].params) { const v = s.p && s.p[d.k]; p[d.k] = d.type === 'num' ? (Number.isFinite(+v) && v !== null && v !== '' && v !== undefined ? clamp(d.step >= 1 ? Math.round(+v) : +v, d.min, d.max) : d.def) : d.type === 'axis' ? (Object.hasOwn(AX, v) ? v : d.def) : d.type === 'pick' ? (d.options.includes(v) ? v : d.def) : typeof v === 'boolean' ? v : d.def; }
    return {t: s.t, on: s.on !== false, p};
  });
}
/* the same settings, but wrong ones are explained instead of repaired: for recipes written by people and agents */
export function strict(defs, given = {}, where = '') {
  const out = {}, say = t => { throw new Error((where ? where + ': ' : '') + t); }; for (const k of Object.keys(given)) if (!defs.some(d => d.k === k)) say(`there is no setting "${k}". It has ${defs.map(d => d.k).join(', ')}.`);
  for (const d of defs) { const v = given[d.k]; if (v === undefined) { out[d.k] = d.def; continue; }
    if (d.type === 'num') { if (typeof v !== 'number' || !Number.isFinite(v) || v < d.min || v > d.max) say(`${d.k} must be a number from ${d.min} to ${d.max}.`); out[d.k] = d.step >= 1 ? Math.round(v) : v; }
    else if (d.type === 'axis') { if (!Object.hasOwn(AX, v)) say(`${d.k} must be x, y or z.`); out[d.k] = v; }
    else if (d.type === 'pick') { if (!d.options.includes(v)) say(`${d.k} must be ${d.options.join(', ')}.`); out[d.k] = v; }
    else if (d.type === 'text') { if (typeof v !== 'string' || !v.trim() || v.length > d.max) say(`${d.k} must be 1 to ${d.max} characters.`); out[d.k] = v; }
    else { if (typeof v !== 'boolean') say(`${d.k} must be true or false.`); out[d.k] = v; } }
  return out;
}
/* cache: pass the same array again and only the steps from the first change on are redone */
export function evaluate(base, list, cache = []) {
  let m = base, key = ''; const errors = []; let n = 0;
  for (const s of list) {
    if (s.on === false) continue; key += s.t + JSON.stringify(s.p); let c = cache[n];
    if (!c || c.key !== key) { c = cache[n] = {key, m, error: null}; cache.length = n + 1; try { const r = MODS[s.t].run(m, s.p); for (let i = 0; i < r.P.length; i++) if (!Number.isFinite(r.P[i])) throw new Error('that setting tears the shape.'); guard(tris(r)); c.m = r; } catch (e) { c.error = MODS[s.t].label + ': ' + (e.message || e); } }
    if (c.error) errors.push(c.error); m = c.m; n++;
  }
  cache.length = n; return {mesh: m, errors};
}
