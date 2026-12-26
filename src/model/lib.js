// n0ise modeling kit, layer 5b: detail tools. Pure mesh functions (no DOM, no globals) that the language wires up in eval.js.
//   subdivide / refine   smooth organic surfaces (Loop) and even out long triangles
//   displace             noise along the surface normal: rock, skin, bark
//   twist taper bend     deformers (use refine() first so there are vertices to move)
//   extrude_face inset   face-level modelling: panels, recesses, bosses
//   spline               smooth curve through points, for revolve profiles and paths
//   scatter grid along   many cheap copies (joined, not merged)
//   fromPayload          meshes made elsewhere (a p5 sketch, an OBJ) become solids
import { triCount, vtx, sub, add, mul, dot, cross, norm, len, bbox, cleanSoup, orient, mergeMeshes, transformMesh, matTranslate, matRotate, matMul, matScale, analyze, rad } from './geom.js';
import { selectFaces, faceClusters } from './select.js';

export class LibError extends Error { constructor(msg, hint) { super(msg); this.code = 'OP'; this.hint = hint || ''; } }

// ---- deterministic randomness ----
export function rng(seed) { let a = (seed | 0) ^ 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash3 = (x, y, z, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fade = t => t * t * (3 - 2 * t);
export function noise3(x, y, z, seed = 0) {   // smooth value noise, 0..1
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = fade(x - xi), fy = fade(y - yi), fz = fade(z - zi), h = (a, b, c) => hash3(xi + a, yi + b, zi + c, seed);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}

// ---- topology helpers ----
const ekey = (a, b, nv) => a < b ? a * nv + b : b * nv + a;
function vertexNormals(m) {
  const nv = m.pos.length / 3, N = new Float64Array(nv * 3);
  for (let t = 0; t < triCount(m); t++) { const a = m.idx[t * 3], b = m.idx[t * 3 + 1], c = m.idx[t * 3 + 2], n = cross(sub(vtx(m, b), vtx(m, a)), sub(vtx(m, c), vtx(m, a))); for (const v of [a, b, c]) { N[v * 3] += n[0]; N[v * 3 + 1] += n[1]; N[v * 3 + 2] += n[2]; } }
  for (let v = 0; v < nv; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; N[v * 3] /= l; N[v * 3 + 1] /= l; N[v * 3 + 2] /= l; }
  return N;
}
const guardTris = (n, max, label) => { if (n > max) throw new LibError(`${label}: that would make ${n.toLocaleString()} triangles (limit ${max.toLocaleString()}).`, 'Use fewer levels, or start from a simpler shape.'); };

// 1 -> 4 midpoint split of every triangle; no smoothing. Positions can then be re-weighted by the caller.
function split4(m) {
  const nv = m.pos.length / 3, mid = new Map(), pos = Array.from(m.pos), edgeOf = [];
  const get = (a, b) => { const k = ekey(a, b, nv); let i = mid.get(k); if (i == null) { i = pos.length / 3; pos.push((m.pos[a * 3] + m.pos[b * 3]) / 2, (m.pos[a * 3 + 1] + m.pos[b * 3 + 1]) / 2, (m.pos[a * 3 + 2] + m.pos[b * 3 + 2]) / 2); mid.set(k, i); edgeOf[i] = [a, b]; } return i; };
  const idx = [], mat = [];
  for (let t = 0; t < triCount(m); t++) { const a = m.idx[t * 3], b = m.idx[t * 3 + 1], c = m.idx[t * 3 + 2], ab = get(a, b), bc = get(b, c), ca = get(c, a), mt = m.mat[t]; idx.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); mat.push(mt, mt, mt, mt); }
  return { pos: Float64Array.from(pos), idx: Uint32Array.from(idx), mat: Uint16Array.from(mat), edgeOf, nv };
}
// split only the edges that are too long. An edge is cut the same way from both sides, so a closed shape stays closed
export function refineLong(m, maxEdge, maxTris = 400000) {
  if (!(maxEdge > 0)) throw new LibError('refine(): the edge length must be above zero.');
  let pos = Array.from(m.pos), idx = Array.from(m.idx), mat = Array.from(m.mat); const M2 = maxEdge * maxEdge, d2 = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
  for (let pass = 0; pass < 12; pass++) {
    const mid = new Map(), I = [], T = []; let any = false;
    const half = (a, b) => { const k = a < b ? a * 4294967296 + b : b * 4294967296 + a; let v = mid.get(k); if (v === undefined) { v = pos.length / 3; pos.push((pos[a * 3] + pos[b * 3]) / 2, (pos[a * 3 + 1] + pos[b * 3 + 1]) / 2, (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2); mid.set(k, v); } return v; };
    for (let t = 0; t < mat.length; t++) {
      const v = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], l = [0, 1, 2].map(k => d2(v[k], v[(k + 1) % 3]) > M2), n = l.filter(Boolean).length, put = (a, b, c) => { I.push(a, b, c); T.push(mat[t]); };
      if (!n) { put(...v); continue; } any = true;
      if (n === 3) { const a = half(v[0], v[1]), b = half(v[1], v[2]), c = half(v[2], v[0]); put(v[0], a, c); put(a, v[1], b); put(c, b, v[2]); put(a, b, c); }
      else if (n === 1) { const k = l.indexOf(true), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], h = half(a, b); put(a, h, c); put(h, b, c); }
      else { const k = l.indexOf(false), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], p = half(b, c), q = half(c, a); if (d2(a, p) <= d2(b, q)) { put(a, b, p); put(a, p, q); } else { put(a, b, q); put(b, p, q); } put(q, p, c); }
    }
    idx = I; mat = T; guardTris(mat.length, maxTris, 'refine()'); if (!any) break;
  }
  return { pos: Float64Array.from(pos), idx: Uint32Array.from(idx), mat: Uint16Array.from(mat) };
}
export function refine(m, maxEdge, maxTris = 400000) {
  if (!(maxEdge > 0)) throw new LibError('refine(): the edge length must be above zero.');
  let cur = m;
  for (let k = 0; k < 7; k++) {
    let longest = 0; for (let t = 0; t < triCount(cur); t++) for (let e = 0; e < 3; e++) longest = Math.max(longest, len(sub(vtx(cur, cur.idx[t * 3 + e]), vtx(cur, cur.idx[t * 3 + (e + 1) % 3]))));
    if (longest <= maxEdge) break; guardTris(triCount(cur) * 4, maxTris, 'refine()');
    const s = split4(cur); cur = { pos: s.pos, idx: s.idx, mat: s.mat };
  }
  return cur;
}
// Loop subdivision on a welded triangle mesh. Closed surfaces shrink a little and round off; open boundaries stay put.
export function subdivide(m, levels = 1, maxTris = 400000) {
  let cur = m;
  for (let L = 0; L < levels; L++) {
    guardTris(triCount(cur) * 4, maxTris, 'subdivide()');
    const nv = cur.pos.length / 3, nt = triCount(cur), edges = new Map();
    for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const a = cur.idx[t * 3 + e], b = cur.idx[t * 3 + (e + 1) % 3], k = ekey(a, b, nv), r = edges.get(k); const o = cur.idx[t * 3 + (e + 2) % 3]; if (r) r.push(o); else edges.set(k, [o]); }
    const s = split4(cur), pos = s.pos, out = new Float64Array(pos.length);
    const nb = Array.from({ length: nv }, () => new Set()), bnd = Array.from({ length: nv }, () => []);
    for (const [k, opp] of edges) { const a = Math.floor(k / nv), b = k - a * nv; nb[a].add(b); nb[b].add(a); if (opp.length === 1) { bnd[a].push(b); bnd[b].push(a); } }
    for (let v = 0; v < nv; v++) {
      const p = vtx(cur, v), B = bnd[v];
      if (B.length >= 2) { const q = add(add(mul(p, 0.75), mul(vtx(cur, B[0]), 0.125)), mul(vtx(cur, B[1]), 0.125)); out.set(q, v * 3); continue; }
      const n = nb[v].size; if (!n) { out.set(p, v * 3); continue; }
      const beta = n === 3 ? 3 / 16 : 3 / (8 * n); let sx = 0, sy = 0, sz = 0; for (const u of nb[v]) { sx += cur.pos[u * 3]; sy += cur.pos[u * 3 + 1]; sz += cur.pos[u * 3 + 2]; }
      out[v * 3] = (1 - n * beta) * p[0] + beta * sx; out[v * 3 + 1] = (1 - n * beta) * p[1] + beta * sy; out[v * 3 + 2] = (1 - n * beta) * p[2] + beta * sz;
    }
    for (let i = nv; i < pos.length / 3; i++) {
      const [a, b] = s.edgeOf[i], opp = edges.get(ekey(a, b, nv));
      if (opp.length === 2) { for (let k = 0; k < 3; k++) out[i * 3 + k] = 0.375 * (cur.pos[a * 3 + k] + cur.pos[b * 3 + k]) + 0.125 * (cur.pos[opp[0] * 3 + k] + cur.pos[opp[1] * 3 + k]); }
      else for (let k = 0; k < 3; k++) out[i * 3 + k] = pos[i * 3 + k];
    }
    cur = { pos: out, idx: s.idx, mat: s.mat };
  }
  return cur;
}
export function displace(m, amp, freq = 1, seed = 0) {
  const N = vertexNormals(m), pos = new Float64Array(m.pos.length);
  for (let v = 0; v < pos.length / 3; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2], d = (noise3(x * freq, y * freq, z * freq, seed) - 0.5) * 2 * amp; pos[v * 3] = x + N[v * 3] * d; pos[v * 3 + 1] = y + N[v * 3 + 1] * d; pos[v * 3 + 2] = z + N[v * 3 + 2] * d; }
  return { pos, idx: m.idx, mat: m.mat };
}

// ---- deformers ----
const AXI = { x: 0, y: 1, z: 2 };
function perAxis(axis) { const k = AXI[axis]; if (k == null) throw new LibError(`The axis should be "x", "y" or "z", not "${axis}".`); return [k, (k + 1) % 3, (k + 2) % 3]; }
export function twist(m, degPerUnit, axis = 'y') {
  const [k, a, b] = perAxis(axis), pos = new Float64Array(m.pos); for (let v = 0; v < pos.length / 3; v++) { const t = rad(degPerUnit * pos[v * 3 + k]), c = Math.cos(t), s = Math.sin(t), x = pos[v * 3 + a], y = pos[v * 3 + b]; pos[v * 3 + a] = x * c - y * s; pos[v * 3 + b] = x * s + y * c; }
  return { pos, idx: m.idx, mat: m.mat };
}
export function taper(m, top, bottom = 1, axis = 'y') {
  const [k, a, b] = perAxis(axis), bb = bbox(m), lo = bb.min[k], h = bb.size[k] || 1, pos = new Float64Array(m.pos);
  for (let v = 0; v < pos.length / 3; v++) { const t = (pos[v * 3 + k] - lo) / h, s = bottom + (top - bottom) * t; pos[v * 3 + a] *= s; pos[v * 3 + b] *= s; }
  return { pos, idx: m.idx, mat: m.mat };
}
export function bend(m, angle, axis = 'y') {   // bends the length along `axis` toward the positive side of the next axis (y bends toward +x)
  const [k, a] = perAxis(axis), bb = bbox(m), lo = bb.min[k], L = bb.size[k] || 1, th = rad(angle); if (Math.abs(th) < 1e-6) return m;
  const R = L / th, pos = new Float64Array(m.pos);
  for (let v = 0; v < pos.length / 3; v++) { const s = pos[v * 3 + k] - lo, off = pos[v * 3 + a], phi = th * s / L; pos[v * 3 + a] = R - (R - off) * Math.cos(phi); pos[v * 3 + k] = lo + (R - off) * Math.sin(phi); }
  return { pos, idx: m.idx, mat: m.mat };
}

// ---- face-level modelling ----
// regions: each flat face of the selection is its own region. `shift(vertexPos, ctx) -> new position` places the moved copy of the region's vertices.
function faceRegionOp(m, sel, label, build) {
  const tris = selectFaces(m, sel); if (!tris.size) throw new LibError(`${label}: "${sel}" matched no faces.`, 'Try top, bottom, front, back, left, right, sides or up.');
  const { faces, triFace } = faceClusters(m), regions = new Map();
  for (const t of tris) { const f = triFace[t]; if (!regions.has(f)) regions.set(f, []); regions.get(f).push(t); }
  if (/^\s*(top|bottom|front|back|left|right)\s*$/.test(sel) && regions.size > 1) {   // "top" also catches the slanted faces a bevel leaves touching the top plane; keep the flat one the name means
    let best = null, bestA = -1; for (const f of regions.keys()) if (faces[f].area > bestA) { bestA = faces[f].area; best = faces[f].n; }
    for (const f of [...regions.keys()]) if (dot(faces[f].n, best) < 0.995) regions.delete(f);
  }
  const nv = m.pos.length / 3, P = [], M = [], used = new Set(); for (const l of regions.values()) for (const t of l) used.add(t);
  for (let t = 0; t < triCount(m); t++) if (!used.has(t)) { P.push(...vtx(m, m.idx[t * 3]), ...vtx(m, m.idx[t * 3 + 1]), ...vtx(m, m.idx[t * 3 + 2])); M.push(m.mat[t]); }
  const push = (a, b, c, mt) => { P.push(...a, ...b, ...c); M.push(mt); };
  for (const [fid, list] of regions) {
    const n = faces[fid].n, dir = new Map();
    for (const t of list) for (let e = 0; e < 3; e++) dir.set(m.idx[t * 3 + e] * nv + m.idx[t * 3 + (e + 1) % 3], t);
    const boundary = []; for (const [k] of dir) { const a = Math.floor(k / nv), b = k - a * nv; if (!dir.has(b * nv + a)) boundary.push([a, b]); }
    const inward = new Map();   // boundary vertex -> list of in-plane inward edge normals
    for (const [a, b] of boundary) { const nn = norm(cross(n, sub(vtx(m, b), vtx(m, a)))); for (const v of [a, b]) { if (!inward.has(v)) inward.set(v, []); inward.get(v).push(nn); } }
    const moved = new Map(), at = v => { let q = moved.get(v); if (!q) { q = build.place(vtx(m, v), v, inward.get(v) || null, n); moved.set(v, q); } return q; };
    for (const t of list) push(at(m.idx[t * 3]), at(m.idx[t * 3 + 1]), at(m.idx[t * 3 + 2]), m.mat[t]);
    for (const [a, b] of boundary) {
      const A = vtx(m, a), B = vtx(m, b), A2 = at(a), B2 = at(b), mt = m.mat[dir.get(a * nv + b)];
      if (A2.ring) { push(A, B, B2.ring, mt); push(A, B2.ring, A2.ring, mt); push(A2.ring, B2.ring, B2, mt); push(A2.ring, B2, A2, mt); }   // a border at the original level, then a straight wall to the new level
      else { push(A, B, B2, mt); push(A, B2, A2, mt); }
    }
  }
  const soup = cleanSoup({ p: P, m: M }), closed = analyze(m).watertight, out = closed ? orient(soup) : soup;
  if (closed && !analyze(out).watertight) throw new LibError(`${label}: the result is not a closed solid.`, 'Work on one face at a time (top, front, ...), and keep the depth smaller than the part.');
  return out;
}
export function extrudeFace(m, sel, d) { return faceRegionOp(m, sel, 'extrude_face()', { place: (p, v, inw, n) => add(p, mul(n, d)) }); }
export function insetFace(m, sel, amt, depth = 0) {   // a border of width `amt`, then (if depth is not 0) the inner face pushed straight in or out by depth
  return faceRegionOp(m, sel, 'inset()', { place: (p, v, inw, n) => {
    let q = p; if (inw && inw.length) { const dir = norm(inw.reduce((s, x) => add(s, x), [0, 0, 0])), c = Math.max(0.35, Math.abs(dot(dir, inw[0]))); q = add(p, mul(dir, amt / c)); }
    if (!depth) return q;
    const f = add(q, mul(n, depth)); if (inw && inw.length) f.ring = q; return f; } });
}

// ---- curves ----
export function spline(pts, per = 8, closed = false) {   // Catmull-Rom through the points (every input point is kept)
  const n = pts.length; if (n < 3) return pts.map(p => p.slice()); const out = [], dim = pts[0].length, P = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) for (let s = 0; s < per; s++) {
    const t = s / per, t2 = t * t, t3 = t2 * t, p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), q = [];
    for (let k = 0; k < dim; k++) q.push(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
    out.push(q);
  }
  if (!closed) out.push(pts[n - 1].slice()); return out;
}

// ---- many copies, joined (cheap: no booleans) ----
const place = (m, x, y, z, ry = 0, s = 1) => transformMesh(m, matMul(matTranslate(x, y, z), matMul(matRotate('y', ry), matScale(s, s, s))));
export function scatter(m, n, w, d, seed = 0, scaleRange = [1, 1], spin = true, y = 0) {
  if (n < 1 || n > 2000) throw new LibError('scatter(): n should be between 1 and 2000.'); const r = rng(seed), list = [];
  for (let i = 0; i < n; i++) { const s = scaleRange[0] + (scaleRange[1] - scaleRange[0]) * r(); list.push(place(m, (r() - 0.5) * w, y, (r() - 0.5) * d, spin ? r() * 360 : 0, s)); }
  return mergeMeshes(list);
}
export function grid(m, nx, nz, dx, dz) {
  if (nx < 1 || nz < 1 || nx * nz > 4000) throw new LibError('grid(): nx * nz should be between 1 and 4000.'); const list = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) list.push(place(m, (i - (nx - 1) / 2) * dx, 0, (j - (nz - 1) / 2) * dz));
  return mergeMeshes(list);
}
export function along(m, pts, n, upright = true) {   // n copies spaced evenly along a polyline; turned to face along it unless upright=false
  if (n < 1 || n > 2000) throw new LibError('along(): n should be between 1 and 2000.'); if (pts.length < 2) throw new LibError('along(): the path needs at least two points.');
  const seg = [], total = pts.slice(1).reduce((s, p, i) => { const l = len(sub(p, pts[i])); seg.push(l); return s + l; }, 0), list = [];
  for (let i = 0; i < n; i++) {
    let d = n === 1 ? total / 2 : total * i / (n - 1), k = 0; while (k < seg.length - 1 && d > seg[k]) { d -= seg[k]; k++; }
    const t = seg[k] ? Math.min(1, d / seg[k]) : 0, a = pts[k], b = pts[k + 1], p = add(a, mul(sub(b, a), t)), ry = upright ? -Math.atan2(b[2] - a[2], b[0] - a[0]) * 180 / Math.PI : 0;
    list.push(place(m, p[0], p[1], p[2], ry));
  }
  return mergeMeshes(list);
}

// ---- meshes from elsewhere ----
export const MAX_IMPORT = { verts: 120000, tris: 200000 };
// Accepts {positions:[x,y,z,...], indices:[a,b,c,...]} (flat arrays, typed or plain). Returns a welded, outward-wound mesh. Throws a plain-language error for anything else.
export function fromPayload(p, label = 'mesh') {
  if (!p || typeof p !== 'object') throw new LibError(`${label}: there is no mesh data.`);
  const pos = p.positions, idx = p.indices;
  if (!pos || !idx || typeof pos.length !== 'number' || typeof idx.length !== 'number') throw new LibError(`${label}: a mesh needs "positions" and "indices" lists.`);
  if (pos.length % 3 || idx.length % 3 || !pos.length || !idx.length) throw new LibError(`${label}: positions and indices must come in threes, and not be empty.`);
  if (pos.length / 3 > MAX_IMPORT.verts || idx.length / 3 > MAX_IMPORT.tris) throw new LibError(`${label}: the mesh is too big (${pos.length / 3} points, ${idx.length / 3} triangles).`, `Limit is ${MAX_IMPORT.verts.toLocaleString()} points and ${MAX_IMPORT.tris.toLocaleString()} triangles. Lower the detail in the sketch.`);
  const nv = pos.length / 3, P = [], M = [];
  for (let i = 0; i < pos.length; i++) if (typeof pos[i] !== 'number' || !Number.isFinite(pos[i])) throw new LibError(`${label}: positions must be finite numbers.`);
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t] | 0, b = idx[t + 1] | 0, c = idx[t + 2] | 0; if (a < 0 || b < 0 || c < 0 || a >= nv || b >= nv || c >= nv) throw new LibError(`${label}: a triangle points at a vertex that does not exist.`); P.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2], pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]); M.push(0); }
  const soup = cleanSoup({ p: P, m: M }), a = analyze(soup);
  return a.watertight ? orient(soup) : soup;
}
