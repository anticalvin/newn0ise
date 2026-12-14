// n0ise modeling kit, layer 3: semantic selection. Scripts say "top", "sides" or "top_rim"; nobody counts vertex numbers.
// Faces are flat regions (triangles that lie in one plane and touch). Edges are the sharp ones between two faces.
import { triCount, vtx, sub, cross, dot, norm, len, bbox, triNormal } from './geom.js';

export class SelectError extends Error { constructor(msg, hint) { super(msg); this.code = 'SELECTOR'; this.hint = hint || ''; } }
export const FACE_SELECTORS = ['all', 'top', 'bottom', 'up', 'down', 'sides', 'front', 'back', 'left', 'right'];
export const EDGE_SELECTORS = ['sharp', 'vertical', 'horizontal', 'top_rim', 'bottom_rim', 'rim'];

export function faceClusters(m) {
  const nt = triCount(m), nv = m.pos.length / 3, N = [], D = [], bb = bbox(m), scale = Math.max(...bb.size, 1e-6);
  for (let t = 0; t < nt; t++) { const n = triNormal(m, t); N.push(n); D.push(dot(n, vtx(m, m.idx[t * 3]))); }
  const parent = Int32Array.from({ length: nt }, (_, i) => i), find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const em = new Map(), key = (a, b) => a < b ? a * nv + b : b * nv + a;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const kk = key(m.idx[t * 3 + k], m.idx[t * 3 + (k + 1) % 3]), o = em.get(kk); if (o == null) em.set(kk, t); else if (dot(N[o], N[t]) > 1 - 1e-7 && Math.abs(D[o] - D[t]) < 1e-6 * scale + 1e-9) parent[find(o)] = find(t); }
  const groups = new Map(); for (let t = 0; t < nt; t++) { const r = find(t); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(t); }
  const faces = [], triFace = new Int32Array(nt);
  for (const tris of groups.values()) {
    const f = { id: faces.length, tris, n: N[tris[0]], d: D[tris[0]], area: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const t of tris) { f.area += len(cross(sub(vtx(m, m.idx[t * 3 + 1]), vtx(m, m.idx[t * 3])), sub(vtx(m, m.idx[t * 3 + 2]), vtx(m, m.idx[t * 3])))) / 2; triFace[t] = f.id; for (let k = 0; k < 3; k++) { const v = vtx(m, m.idx[t * 3 + k]); for (let c = 0; c < 3; c++) { if (v[c] < f.min[c]) f.min[c] = v[c]; if (v[c] > f.max[c]) f.max[c] = v[c]; } } }
    faces.push(f);
  }
  return { faces, triFace };
}
const parts = s => String(s).split('+').map(x => x.trim()).filter(Boolean);
function extremeFaces(F, test, axis, sign, tol) {
  const c = F.filter(test); if (!c.length) return [];
  const best = c.reduce((b, f) => Math.max(b, sign > 0 ? f.max[axis] : -f.min[axis]), -Infinity);
  return c.filter(f => (sign > 0 ? f.max[axis] : -f.min[axis]) >= best - tol);
}
// returns a Set of triangle indices
export function selectFaces(m, sel) {
  const { faces } = faceClusters(m), bb = bbox(m), tol = Math.max(...bb.size, 1e-6) * 1e-5, out = new Set();
  for (const name of parts(sel)) {
    let pick;
    if (name === 'all') pick = faces;
    else if (name === 'up') pick = faces.filter(f => f.n[1] > 0.7);
    else if (name === 'down') pick = faces.filter(f => f.n[1] < -0.7);
    else if (name === 'sides') pick = faces.filter(f => Math.abs(f.n[1]) < 0.3);
    else if (name === 'top') pick = extremeFaces(faces, f => f.n[1] > 0.7, 1, 1, tol);
    else if (name === 'bottom') pick = extremeFaces(faces, f => f.n[1] < -0.7, 1, -1, tol);
    else if (name === 'front') pick = extremeFaces(faces, f => f.n[2] > 0.7, 2, 1, tol);
    else if (name === 'back') pick = extremeFaces(faces, f => f.n[2] < -0.7, 2, -1, tol);
    else if (name === 'right') pick = extremeFaces(faces, f => f.n[0] > 0.7, 0, 1, tol);
    else if (name === 'left') pick = extremeFaces(faces, f => f.n[0] < -0.7, 0, -1, tol);
    else throw new SelectError(`"${name}" is not a face selector.`, 'Use one of: ' + FACE_SELECTORS.join(', ') + '. Join with + (for example top+bottom).');
    for (const f of pick) for (const t of f.tris) out.add(t);
  }
  return out;
}
// sharp edges between two faces: [{a, b, t1, t2, convex, dir, len}]
export function sharpEdges(m, angle = 25) {
  const nt = triCount(m), nv = m.pos.length / 3, em = new Map(), cs = Math.cos(angle * Math.PI / 180), out = [];
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = m.idx[t * 3 + k], b = m.idx[t * 3 + (k + 1) % 3], kk = a < b ? a * nv + b : b * nv + a, l = em.get(kk); if (l) l.push([t, a, b]); else em.set(kk, [[t, a, b]]); }
  for (const l of em.values()) {
    if (l.length !== 2) continue; const [t1, a, b] = l[0], t2 = l[1][0], n1 = triNormal(m, t1), n2 = triNormal(m, t2);
    if (dot(n1, n2) > cs) continue;
    const A = vtx(m, a), B = vtx(m, b), e = sub(B, A), L = len(e); if (L < 1e-12) continue;
    // third vertex of t2: behind the plane of t1 means the edge is convex
    let c2 = -1; for (let k = 0; k < 3; k++) { const v = m.idx[t2 * 3 + k]; if (v !== a && v !== b) c2 = v; }
    out.push({ a, b, t1, t2, n1, n2, convex: dot(n1, sub(vtx(m, c2), A)) < 0, dir: [e[0] / L, e[1] / L, e[2] / L], len: L, A, B });
  }
  return out;
}
export function selectEdges(m, sel) {
  const E = sharpEdges(m), top = selectFaces(m, 'top'), bot = selectFaces(m, 'bottom'), out = new Map();
  for (const name of parts(sel)) {
    let pick;
    if (name === 'sharp' || name === 'all') pick = E;
    else if (name === 'vertical') pick = E.filter(e => Math.abs(e.dir[1]) > 0.95);
    else if (name === 'horizontal') pick = E.filter(e => Math.abs(e.dir[1]) < 0.05);
    else if (name === 'top_rim') pick = E.filter(e => top.has(e.t1) || top.has(e.t2));
    else if (name === 'bottom_rim') pick = E.filter(e => bot.has(e.t1) || bot.has(e.t2));
    else if (name === 'rim') pick = E.filter(e => top.has(e.t1) || top.has(e.t2) || bot.has(e.t1) || bot.has(e.t2));
    else throw new SelectError(`"${name}" is not an edge selector.`, 'Use one of: ' + EDGE_SELECTORS.join(', ') + '. Join with + (for example top_rim+vertical).');
    for (const e of pick) out.set(e.a + ':' + e.b, e);
  }
  return [...out.values()];
}
