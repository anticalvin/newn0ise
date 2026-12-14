// Small triangle BVH (median split on the longest axis). Used by lint for wall thickness rays, closest distance and overlap tests.
import { sub, dot, cross, len, vtx, triCount } from './geom.js';

export function buildBVH(m) {
  const nt = triCount(m), ids = Array.from({ length: nt }, (_, i) => i), bmin = new Float64Array(nt * 3), bmax = new Float64Array(nt * 3), cen = new Float64Array(nt * 3);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const a = m.pos[m.idx[t * 3] * 3 + k], b = m.pos[m.idx[t * 3 + 1] * 3 + k], c = m.pos[m.idx[t * 3 + 2] * 3 + k];
    bmin[t * 3 + k] = Math.min(a, b, c); bmax[t * 3 + k] = Math.max(a, b, c); cen[t * 3 + k] = (a + b + c) / 3;
  }
  const nodes = [];   // {min,max,l,r,tris}
  function build(lo, hi) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = lo; i < hi; i++) { const t = ids[i]; for (let k = 0; k < 3; k++) { if (bmin[t * 3 + k] < mn[k]) mn[k] = bmin[t * 3 + k]; if (bmax[t * 3 + k] > mx[k]) mx[k] = bmax[t * 3 + k]; } }
    const node = { min: mn, max: mx, l: -1, r: -1, tris: null }, me = nodes.length; nodes.push(node);
    if (hi - lo <= 6) { node.tris = ids.slice(lo, hi); return me; }
    const ax = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]].reduce((b, v, i, a) => v > a[b] ? i : b, 0);
    const part = ids.slice(lo, hi).sort((a, b) => cen[a * 3 + ax] - cen[b * 3 + ax]); for (let i = 0; i < part.length; i++) ids[lo + i] = part[i];
    const mid = (lo + hi) >> 1; node.l = build(lo, mid); node.r = build(mid, hi); return me;
  }
  if (nt) build(0, nt);
  return { m, nodes, nt };
}
const boxHitRay = (n, o, d, tmax) => { let t0 = 0, t1 = tmax; for (let k = 0; k < 3; k++) { const inv = 1 / (d[k] || 1e-300); let a = (n.min[k] - o[k]) * inv, b = (n.max[k] - o[k]) * inv; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; } return true; };
// Möller–Trumbore; returns distance or -1
function rayTri(m, t, o, d) {
  const a = vtx(m, m.idx[t * 3]), b = vtx(m, m.idx[t * 3 + 1]), c = vtx(m, m.idx[t * 3 + 2]), e1 = sub(b, a), e2 = sub(c, a), p = cross(d, e2), det = dot(e1, p);
  if (Math.abs(det) < 1e-14) return -1; const inv = 1 / det, s = sub(o, a), u = dot(s, p) * inv; if (u < -1e-9 || u > 1 + 1e-9) return -1;
  const q = cross(s, e1), v = dot(d, q) * inv; if (v < -1e-9 || u + v > 1 + 1e-9) return -1; const tt = dot(e2, q) * inv; return tt > 1e-9 ? tt : -1;
}
export function rayFirst(bvh, o, d, tmax = Infinity, skip = -1) {   // nearest hit {t, tri} or null
  let best = null; if (!bvh.nt) return null; const st = [0];
  while (st.length) { const n = bvh.nodes[st.pop()]; if (!boxHitRay(n, o, d, best ? best.t : tmax)) continue; if (n.tris) { for (const t of n.tris) { if (t === skip) continue; const h = rayTri(bvh.m, t, o, d); if (h > 0 && (!best || h < best.t) && h <= tmax) best = { t: h, tri: t }; } } else st.push(n.l, n.r); }
  return best;
}
export function rayCount(bvh, o, d) {   // crossings along a ray: odd = inside a closed mesh
  let c = 0; if (!bvh.nt) return 0; const st = [0];
  while (st.length) { const n = bvh.nodes[st.pop()]; if (!boxHitRay(n, o, d, Infinity)) continue; if (n.tris) { for (const t of n.tris) if (rayTri(bvh.m, t, o, d) > 0) c++; } else st.push(n.l, n.r); }
  return c;
}
export const insideMesh = (bvh, p) => rayCount(bvh, p, [0.5773502, 0.5773503 * 0.97 + 0.0123, 0.5773502 * 0.91 - 0.0371]) % 2 === 1;

// closest point distance from p to the mesh
function ptTri(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(bp);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return len(sub(ap, [ab[0] * v, ab[1] * v, ab[2] * v])); }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(cp);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return len(sub(ap, [ac[0] * w, ac[1] * w, ac[2] * w])); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return len(sub(bp, [(c[0] - b[0]) * w, (c[1] - b[1]) * w, (c[2] - b[2]) * w])); }
  const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; return len(sub(ap, [ab[0] * v + ac[0] * w, ab[1] * v + ac[1] * w, ab[2] * v + ac[2] * w]));
}
export function closestDist(bvh, p, limit = Infinity) {
  let best = limit; if (!bvh.nt) return best; const st = [0];
  while (st.length) {
    const n = bvh.nodes[st.pop()]; let d2 = 0; for (let k = 0; k < 3; k++) { const v = p[k] < n.min[k] ? n.min[k] - p[k] : p[k] > n.max[k] ? p[k] - n.max[k] : 0; d2 += v * v; }
    if (Math.sqrt(d2) >= best) continue;
    if (n.tris) { for (const t of n.tris) { const d = ptTri(p, vtx(bvh.m, bvh.m.idx[t * 3]), vtx(bvh.m, bvh.m.idx[t * 3 + 1]), vtx(bvh.m, bvh.m.idx[t * 3 + 2])); if (d < best) best = d; } } else st.push(n.l, n.r);
  }
  return best;
}
// Do any two triangles of the two meshes cross? (touching along a shared plane or edge does not count)
export function meshesCross(A, B) {
  const st = [[0, 0]]; if (!A.nt || !B.nt) return false;
  const ov = (x, y) => { for (let k = 0; k < 3; k++) if (x.max[k] < y.min[k] - 1e-9 || y.max[k] < x.min[k] - 1e-9) return false; return true; };
  while (st.length) {
    const [i, j] = st.pop(), a = A.nodes[i], b = B.nodes[j]; if (!ov(a, b)) continue;
    if (a.tris && b.tris) { for (const s of a.tris) for (const t of b.tris) if (triTriCross(A.m, s, B.m, t)) return true; continue; }
    if (a.tris) { st.push([i, b.l], [i, b.r]); } else if (b.tris) { st.push([a.l, j], [a.r, j]); } else { st.push([a.l, b.l], [a.l, b.r], [a.r, b.l], [a.r, b.r]); }
  }
  return false;
}
function triTriCross(M1, s, M2, t) {
  const V = (m, q) => [vtx(m, m.idx[q * 3]), vtx(m, m.idx[q * 3 + 1]), vtx(m, m.idx[q * 3 + 2])], T1 = V(M1, s), T2 = V(M2, t);
  const strict = (T, U) => {   // does any edge of T pierce the interior of triangle U?
    const n = cross(sub(U[1], U[0]), sub(U[2], U[0])), nl = len(n); if (nl < 1e-14) return false;
    const e = 1e-7 * Math.max(1, nl);
    for (let k = 0; k < 3; k++) {
      const p = T[k], q = T[(k + 1) % 3], dp = dot(n, sub(p, U[0])) / nl, dq = dot(n, sub(q, U[0])) / nl;
      if (!((dp > 1e-7 && dq < -1e-7) || (dp < -1e-7 && dq > 1e-7))) continue;
      const tt = dp / (dp - dq), x = [p[0] + (q[0] - p[0]) * tt, p[1] + (q[1] - p[1]) * tt, p[2] + (q[2] - p[2]) * tt];
      let inside = true; for (let i = 0; i < 3; i++) { const a = U[i], b = U[(i + 1) % 3], c = cross(sub(b, a), sub(x, a)); if (dot(c, n) / nl < e * 1e-3) { inside = false; break; } }
      if (inside) return true;
    }
    return false;
  };
  return strict(T1, T2) || strict(T2, T1);
}
