// n0ise modeling kit, layer 4: primitives and 2D-profile builders. Everything returns a closed, outward-wound, welded mesh (or an open surface where the name says so).
// Convention: Y is up (same as three.js and glTF). Shapes are centred on the origin; use on(), ground() or move() to place them.
import { cleanSoup, orient, rad, sub, add, mul, dot, cross, norm, len, xform, matRotateAround } from './geom.js';

export class ShapeError extends Error { constructor(msg, hint) { super(msg); this.code = 'SHAPE'; this.hint = hint || ''; } }
const TAU = Math.PI * 2;

// Grid of points rings[i][j] -> triangles. closedJ: j wraps. closedI: i wraps. Caps are triangulated as polygons.
export function gridMesh(rings, o = {}) {
  const p = [], m = [], mat = o.mat || 0, I = rings.length, J = rings[0].length, push = (a, b, c) => { p.push(...a, ...b, ...c); m.push(mat); };
  const iN = o.closedI ? I : I - 1, jN = o.closedJ === false ? J - 1 : J;
  for (let i = 0; i < iN; i++) for (let j = 0; j < jN; j++) {
    const a = rings[i][j], b = rings[i][(j + 1) % J], c = rings[(i + 1) % I][(j + 1) % J], d = rings[(i + 1) % I][j]; push(a, b, c); push(a, c, d);
  }
  const cap = ring => { for (const t of triangulateRing(ring)) push(...t); };
  if (o.capStart) cap(rings[0]); if (o.capEnd) cap(rings[I - 1]);
  const soup = cleanSoup({ p, m });
  return o.open ? soup : orient(soup);
}
// ear clipping for a planar 3D ring (any winding); returns triangles of points
export function triangulateRing(ring) {
  const n = ring.length; if (n < 3) return [];
  let nx = 0, ny = 0, nz = 0; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
  const N = norm([nx, ny, nz]); if (len(N) === 0) return [];
  const ax = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], U = norm(cross(ax, N)), V = cross(N, U);
  const pts2 = ring.map(q => [dot(q, U), dot(q, V)]), tris = ear(pts2);
  return tris.map(t => t.map(i => ring[i]));
}
export function ear(P) {   // P: [[x,y]]; returns index triples, counter-clockwise in P's plane
  const n = P.length; let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const idx = Array.from({ length: n }, (_, i) => i); if (area < 0) idx.reverse();
  const cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  const same = (p, q) => Math.abs(P[p][0] - P[q][0]) < 1e-12 && Math.abs(P[p][1] - P[q][1]) < 1e-12;
  const inside = (a, b, c, p) => { if (same(p, a) || same(p, b) || same(p, c)) return false; const d1 = cr(a, b, p), d2 = cr(b, c, p), d3 = cr(c, a, p); return d1 >= -1e-12 && d2 >= -1e-12 && d3 >= -1e-12; };
  const out = []; let guard = n * n + 10;
  const quality = (a, b, c) => { const A = Math.abs(cr(a, b, c)) / 2, l2 = (p, q) => (P[p][0] - P[q][0]) ** 2 + (P[p][1] - P[q][1]) ** 2; return A / (l2(a, b) + l2(b, c) + l2(c, a) + 1e-300); };
  while (idx.length > 3 && guard-- > 0) {
    let bestK = -1, bq = -1, found = 0;   // among all valid ears take the best shaped one: fat triangles, not slivers
    for (let k = 0; k < idx.length; k++) {
      const a = idx[(k + idx.length - 1) % idx.length], b = idx[k], c = idx[(k + 1) % idx.length];
      if (cr(a, b, c) <= 1e-14) continue;
      let ok = true; for (const q of idx) { if (q === a || q === b || q === c) continue; if (inside(a, b, c, q)) { ok = false; break; } }
      if (!ok) continue; const ql = quality(a, b, c); if (ql > bq) { bq = ql; bestK = k; }
      if (++found >= (8)) break;   // the first few valid ears are plenty to choose from
    }
    if (bestK < 0) { for (let k = 1; k < idx.length - 1; k++) out.push([idx[0], idx[k], idx[k + 1]]); return out; }   // degenerate input: fan it
    const a = idx[(bestK + idx.length - 1) % idx.length], b = idx[bestK], c = idx[(bestK + 1) % idx.length]; out.push([a, b, c]); idx.splice(bestK, 1);
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

const need = (v, name, min = 1e-9) => { if (!(v > min)) throw new ShapeError(`${name} must be greater than zero (got ${v}).`); };
export function box(w, h, d) {
  need(w, 'width'); need(h, 'height'); need(d, 'depth'); const x = w / 2, y = h / 2, z = d / 2;
  const V = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
  const F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]], tris = [];
  for (const f of F) { tris.push([V[f[0]], V[f[1]], V[f[2]]], [V[f[0]], V[f[2]], V[f[3]]]); }
  const p = [], m = []; for (const t of tris) { p.push(...t[0], ...t[1], ...t[2]); m.push(0); }
  return orient(cleanSoup({ p, m }));
}
export function cylinder(r, h, segs = 32, r2 = null) {
  need(r, 'radius'); need(h, 'height'); segs = Math.max(3, Math.round(segs)); const rt = r2 == null ? r : r2, rings = [];
  for (const [y, rr] of [[-h / 2, r], [h / 2, rt]]) rings.push(Array.from({ length: segs }, (_, j) => [Math.cos(j / segs * TAU) * rr, y, Math.sin(j / segs * TAU) * rr]));
  return gridMesh(rings, { capStart: true, capEnd: rt > 1e-9 });
}
export function cone(r, h, segs = 32) { return cylinder(r, h, segs, 0); }
export function sphere(r, segs = 24) {
  need(r, 'radius'); segs = Math.max(4, Math.round(segs)); const rows = Math.max(3, Math.round(segs / 2)), rings = [];
  for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + i / rows * Math.PI, y = Math.sin(a) * r, rr = Math.cos(a) * r; rings.push(Array.from({ length: segs }, (_, j) => [Math.cos(j / segs * TAU) * rr, y, Math.sin(j / segs * TAU) * rr])); }
  return gridMesh(rings);
}
export function torus(R, r, segs = 32, tsegs = 16) {
  need(R, 'major radius'); need(r, 'minor radius'); if (r >= R) throw new ShapeError('torus(): the tube radius must be smaller than the ring radius.', 'Try torus(1, 0.25).');
  segs = Math.max(3, Math.round(segs)); tsegs = Math.max(3, Math.round(tsegs)); const rings = [];
  for (let i = 0; i < segs; i++) { const a = i / segs * TAU, ring = []; for (let j = 0; j < tsegs; j++) { const b = j / tsegs * TAU, rr = R + Math.cos(b) * r; ring.push([Math.cos(a) * rr, Math.sin(b) * r, Math.sin(a) * rr]); } rings.push(ring); }
  return gridMesh(rings, { closedI: true });
}
export function plane(w, d, nx = 1, nz = 1) {   // open flat surface facing up; thicken it with solidify()
  need(w, 'width'); need(d, 'depth'); const rings = []; nx = Math.max(1, nx | 0); nz = Math.max(1, nz | 0);
  for (let i = 0; i <= nx; i++) { const r = []; for (let j = 0; j <= nz; j++) r.push([-w / 2 + w * i / nx, 0, d / 2 - d * j / nz]); rings.push(r); }
  const m = gridMesh(rings, { closedJ: false, open: true }); return m;
}

// ---- 2D profiles: {pts:[[u,v]...]} a simple closed polygon. u maps to world X, v to world Z. ----
export const profile = pts => ({ kind: 'profile', pts });
export function rect(w, h) { need(w, 'width'); need(h, 'height'); return profile([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]); }
export function circle(r, segs = 32) { need(r, 'radius'); segs = Math.max(3, Math.round(segs)); return profile(Array.from({ length: segs }, (_, j) => [Math.cos(j / segs * TAU) * r, Math.sin(j / segs * TAU) * r])); }
export function ellipse(a, b, segs = 32) { segs = Math.max(3, Math.round(segs)); return profile(Array.from({ length: segs }, (_, j) => [Math.cos(j / segs * TAU) * a, Math.sin(j / segs * TAU) * b])); }
export function ngon(r, n) { n = Math.max(3, Math.round(n)); return profile(Array.from({ length: n }, (_, j) => [Math.cos(j / n * TAU) * r, Math.sin(j / n * TAU) * r])); }
export function star(ro, ri, n) { n = Math.max(3, Math.round(n)); return profile(Array.from({ length: n * 2 }, (_, j) => { const r = j % 2 ? ri : ro, a = j / (n * 2) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; })); }
export function rrect(w, h, r, segs = 6) {
  r = Math.min(r, w / 2 - 1e-6, h / 2 - 1e-6); if (!(r > 0)) return rect(w, h); const pts = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]]) for (let k = 0; k <= segs; k++) { const a = rad(a0 + 90 * k / segs); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return profile(pts);
}
export function gearProfile(teeth, radius, depth, segsPerTooth = 4) {   // flat-topped teeth around a pitch radius
  teeth = Math.max(5, Math.round(teeth)); const ro = radius + depth / 2, ri = radius - depth / 2, pts = [], step = TAU / teeth;
  for (let i = 0; i < teeth; i++) { const a = i * step; for (const [f, r] of [[0.0, ri], [0.22, ro], [0.5, ro], [0.72, ri]]) pts.push([Math.cos(a + f * step) * r, Math.sin(a + f * step) * r]); }
  return profile(pts);
}
// resample a closed polygon to n points evenly by perimeter, starting at its first point
function resample(pts, n) {
  const L = [0]; for (let i = 0; i < pts.length; i++) L.push(L[i] + Math.hypot(pts[(i + 1) % pts.length][0] - pts[i][0], pts[(i + 1) % pts.length][1] - pts[i][1]));
  const tot = L[pts.length], out = []; let s = 0;
  for (let k = 0; k < n; k++) { const t = tot * k / n; while (s < pts.length - 1 && L[s + 1] < t) s++; const a = pts[s], b = pts[(s + 1) % pts.length], f = (t - L[s]) / ((L[s + 1] - L[s]) || 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  return out;
}
const rot2 = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
export function extrude(prof, h, o = {}) {
  need(h, 'height'); const scale = o.scale == null ? 1 : o.scale, twist = rad(o.twist || 0), segs = twist ? Math.max(1, Math.round(Math.abs(o.twist) / 10)) : 1, rings = [];
  for (let i = 0; i <= segs; i++) { const f = i / segs, s = 1 + (scale - 1) * f; rings.push(prof.pts.map(q => { const r = rot2(q, twist * f); return [r[0] * s, -h / 2 + h * f, r[1] * s]; })); }
  return gridMesh(rings, { capStart: true, capEnd: scale > 1e-9 });
}
export function loft(h, profs) {
  if (profs.length < 2) throw new ShapeError('loft() needs at least two profiles to blend between.', 'Try loft(2, circle(1), rect(0.5, 0.5)).'); need(h, 'height');
  const n = Math.max(...profs.map(p => p.pts.length), 16), rs = profs.map(p => resample(p.pts, n)), rings = [];
  // line the start points up: rotate each profile so its first point is nearest the first profile's first point angle
  const ang = q => Math.atan2(q[1], q[0]), base = ang(rs[0][0]);
  const fixed = rs.map(r => { let bj = 0, bd = Infinity; r.forEach((q, j) => { let d = Math.abs(((ang(q) - base + Math.PI * 3) % TAU) - Math.PI); d = Math.PI - d; if (d < bd) { bd = d; bj = j; } }); return r.slice(bj).concat(r.slice(0, bj)); });
  fixed.forEach((r, i) => rings.push(r.map(q => [q[0], -h / 2 + h * i / (fixed.length - 1), q[1]])));
  return gridMesh(rings, { capStart: true, capEnd: true });
}
export function revolve(pts, segs = 32, angle = 360, ring = false) {   // pts: [[radius, y], ...] polyline; closes onto the axis at both ends
  if (pts.length < 2) throw new ShapeError('revolve() needs at least two points, each [radius, height].', 'Try revolve([[0.5, 0], [0.5, 1], [0.2, 1.4]]).');
  if (pts.some(q => !(q[0] >= 0))) throw new ShapeError('revolve(): a radius cannot be negative.', 'Use [radius, height] pairs with radius >= 0.');
  segs = Math.max(3, Math.round(segs)); const P = pts.map(q => q.slice()), full = Math.abs(angle) >= 359.999;
  if (ring) { if (pts.some(q => q[0] <= 1e-9)) throw new ShapeError('revolve(ring=true): every point needs a radius greater than zero.', 'Keep the outline away from the axis, or leave ring off for a solid that closes on the axis.'); if (!full) throw new ShapeError('revolve(ring=true) turns a full circle; leave angle at 360.'); const rings = []; for (let j = 0; j < segs; j++) { const a = rad(angle) * j / segs; rings.push(P.map(q => [Math.cos(a) * q[0], q[1], Math.sin(a) * q[0]])); } return gridMesh(rings, { closedI: true, closedJ: true }); }
  if (P[0][0] > 1e-9) P.unshift([0, P[0][1]]); if (P[P.length - 1][0] > 1e-9) P.push([0, P[P.length - 1][1]]);
  const steps = full ? segs : Math.max(1, Math.round(segs * Math.abs(angle) / 360)), rings = [];
  for (let j = 0; j < (full ? steps : steps + 1); j++) { const a = rad(angle) * j / steps; rings.push(P.map(q => [Math.cos(a) * q[0], q[1], Math.sin(a) * q[0]])); }
  if (!full) { const g = gridMesh(rings, { closedJ: false, open: true }); return orientCapped(g, rings); }
  return gridMesh(rings, { closedI: true, closedJ: false });
}
function orientCapped(g) { return orient(g); }   // partial revolves stay open; the caller may solidify
export function sweep(prof, path, o = {}) {
  const P = path.pts; if (P.length < 2) throw new ShapeError('sweep() needs a path with at least two points.', 'Try path([0,0,0],[0,2,0],[1,3,0]).');
  const T = []; for (let i = 0; i < P.length - 1; i++) { const d = sub(P[i + 1], P[i]); if (len(d) < 1e-9) throw new ShapeError('sweep(): two path points are in the same place.', 'Remove the duplicate point.'); T.push(norm(d)); }
  const up = Math.abs(T[0][1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], N0 = norm(cross(T[0], up)), frames = [[N0, cross(T[0], N0)]];
  for (let k = 1; k < T.length; k++) {   // parallel transport: rotate the previous frame by the smallest rotation taking T[k-1] to T[k]
    const ax = cross(T[k - 1], T[k]), s = len(ax), c = dot(T[k - 1], T[k]), [N, B] = frames[k - 1];
    if (s < 1e-9) { frames.push([N, B]); continue; } const R = matRotateAround(ax, Math.atan2(s, c) * 180 / Math.PI);
    frames.push([norm(xform([...R.slice(0, 12), 0, 0, 0, 1], N)), norm(xform([...R.slice(0, 12), 0, 0, 0, 1], B))]);
  }
  const tw = rad(o.twist || 0), rings = [];
  for (let i = 0; i < P.length; i++) {
    const k = Math.min(i, T.length - 1), seg = i === 0 ? 0 : i - 1, [N, B] = frames[i === P.length - 1 ? T.length - 1 : seg];
    const Tin = T[i === 0 ? 0 : seg], Tout = i === P.length - 1 ? T[T.length - 1] : T[i], M = norm(add(Tin, Tout)), cs = dot(Tin, M);
    const ring = prof.pts.map(q => { const r = rot2(q, tw * i / (P.length - 1)), off = add(mul(N, r[0]), mul(B, r[1])), s = cs > 1e-6 ? -dot(off, M) / cs : 0; return add(add(P[i], off), mul(Tin, s)); });
    rings.push(ring);
  }
  return gridMesh(rings, { capStart: true, capEnd: true });
}
// a polyline with optional rounded corners (radius `bend`), as a path value
export function makePath(points, bend = 0, segs = 6) {
  let P = points.map(q => q.slice()); if (!(bend > 0) || P.length < 3) return { kind: 'path', pts: P };
  const out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1], d1 = norm(sub(a, b)), d2 = norm(sub(c, b)), r = Math.min(bend, len(sub(a, b)) / 2, len(sub(c, b)) / 2), p1 = add(b, mul(d1, r)), p2 = add(b, mul(d2, r));
    for (let k = 0; k <= segs; k++) { const t = k / segs, u = 1 - t; out.push(add(add(mul(p1, u * u), mul(b, 2 * u * t)), mul(p2, t * t))); }
  }
  out.push(P[P.length - 1]); return { kind: 'path', pts: out };
}
