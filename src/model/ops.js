// n0ise modeling kit, layer 5: operations on solids: bevel, shell, solidify, mirror, patterns and placement.
import { analyze, bbox, triCount, vtx, sub, add, mul, dot, cross, norm, len, rad, mergeMeshes, transformMesh, matTranslate, matScale, matRotate, matRotateAround, matMul, cleanSoup, orient, flipMesh, volume } from './geom.js';
import { boolean, CsgError } from './csg.js';
import { faceClusters, selectFaces, selectEdges } from './select.js';
import { buildBVH, insideMesh } from './bvh.js';
import { gridMesh, ShapeError } from './shapes.js';

export class OpError extends Error { constructor(msg, hint) { super(msg); this.code = 'OP'; this.hint = hint || ''; } }

// ---- bevel: runs of selected convex edges become one swept cutter each (flat chamfer, or rounded with segs > 1) and are cut away ----
export function bevel(mesh, w, sel = 'sharp', segs = 1, opts = {}) {
  const one = mesh.mat[0];   // a body in one material is bevelled as one, so the cutters never split its faces by colour, then painted back
  if (one && mesh.mat.every(m => m === one)) { const r = bevel({ ...mesh, mat: new Uint16Array(mesh.mat.length) }, w, sel, segs, opts); return { ...r, mat: r.mat.map(() => one) }; }
  if (!(w > 0)) throw new OpError(`bevel(): the size must be greater than zero (got ${w}).`);
  const edges = selectEdges(mesh, sel).filter(e => e.convex);
  if (!edges.length) throw new OpError(`bevel(): no outside edges matched "${sel}".`, 'Inside corners are left alone. Try a different selector, for example top_rim, vertical or sharp.');
  const bvh = buildBVH(mesh), clusters = faceClusters(mesh); segs = Math.max(1, Math.round(segs));
  for (const e of edges) {
    e.d1 = faceDir(mesh, e, e.t1); e.d2 = faceDir(mesh, e, e.t2);
    const room = Math.min(adjSize(mesh, e, clusters, e.t1), adjSize(mesh, e, clusters, e.t2));
    if (w > room * 0.98) throw new OpError(`bevel(): a size of ${+w.toFixed(4)} is larger than the face next to the edge near (${e.A.map(v => +v.toFixed(2)).join(', ')}).`, 'Use a smaller size, or bevel fewer edges.');
  }
  let cur = mesh;
  for (const ch of chainEdges(edges)) {
    const ext0 = ch.closed ? [0, 0] : [endExtends(bvh, ch.recs[0].A, mul(ch.recs[0].u, -1), ch.recs[0], w), endExtends(bvh, ch.recs[ch.recs.length - 1].B, ch.recs[ch.recs.length - 1].u, ch.recs[ch.recs.length - 1], w)];
    let done = false, lastErr = null;
    for (const f of [1, 1.6, 0.55, 2.3]) {   // the cutter overhangs the open ends of a run; another overhang avoids exact coincidences at corners
      const tool = chainTool(ch, w, segs, ext0.map(x => x * f));
      if (opts.trace) opts.trace(ch, tool, cur);
      try { cur = boolean('cut', cur, tool, { strict: opts.strict, label: 'bevel' }).mesh; done = true; break; } catch (err) { if (!(err instanceof CsgError)) throw err; lastErr = err; }
    }
    if (!done) throw lastErr;
  }
  return cur;
}
function faceDir(m, e, t) {   // direction inside the face, perpendicular to the edge
  const n = t === e.t1 ? e.n1 : e.n2, d = norm(cross(n, e.dir)), c = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const v = vtx(m, m.idx[t * 3 + k]); c[0] += v[0] / 3; c[1] += v[1] / 3; c[2] += v[2] / 3; }
  return dot(d, sub(c, e.A)) >= 0 ? d : mul(d, -1);
}
function adjSize(m, e, clusters, t) {   // how far the face extends from the edge inward
  const f = clusters.faces[clusters.triFace[t]], d = faceDir(m, e, t); let far = 0;
  for (const tt of f.tris) for (let k = 0; k < 3; k++) far = Math.max(far, dot(d, sub(vtx(m, m.idx[tt * 3 + k]), e.A)));
  return far;
}
function endExtends(bvh, end, outDir, rec, w) {   // extend the cutter past the end of a run only when the space beyond it is empty
  const probe = add(add(end, mul(outDir, w * 0.05)), mul(norm(add(rec.dL, rec.dR)), w * 0.3));
  return insideMesh(bvh, probe) ? 0 : w * 0.6;
}
// an edge walked in a direction, with its two faces named left and right as seen from outside
function orientEdge(e, fwd, ei) {
  const A = fwd ? e.A : e.B, B = fwd ? e.B : e.A, a = fwd ? e.a : e.b, b = fwd ? e.b : e.a, u = fwd ? e.dir : mul(e.dir, -1), navg = norm(add(e.n1, e.n2)), s = cross(navg, u), one = dot(e.d1, s) >= 0;
  return { ei, fwd, a, b, A, B, u, nL: one ? e.n1 : e.n2, dL: one ? e.d1 : e.d2, nR: one ? e.n2 : e.n1, dR: one ? e.d2 : e.d1 };
}
function chainEdges(edges) {
  const inc = new Map(); edges.forEach((e, i) => { for (const v of [e.a, e.b]) { if (!inc.has(v)) inc.set(v, []); inc.get(v).push(i); } });
  const used = new Set(), out = [], smooth = (p, q) => dot(p.u, q.u) > 0.55 && dot(p.nL, q.nL) > 0.5 && dot(p.nR, q.nR) > 0.5;
  const grow = recs => {   // append edges at the end of the run while it stays smooth; returns true if it wrapped around
    for (let guard = 0; guard < 100000; guard++) {
      const last = recs[recs.length - 1], l = inc.get(last.b); if (!l || l.length !== 2) return false;
      const j = l.find(i => i !== last.ei); if (j == null || used.has(j)) return j != null && recs[0].a === last.b && false;
      const r = orientEdge(edges[j], edges[j].a === last.b, j); if (!smooth(last, r)) return false;
      used.add(j); recs.push(r); if (r.b === recs[0].a) return true;
    }
    return false;
  };
  const flip = recs => recs.map(r => orientEdge(edges[r.ei], !r.fwd, r.ei)).reverse();
  edges.forEach((e0, i0) => {
    if (used.has(i0)) return; used.add(i0); let recs = [orientEdge(e0, true, i0)];
    const closed = grow(recs);
    if (!closed) { recs = flip(recs); grow(recs); recs = flip(recs); }
    out.push({ recs, closed });
  });
  return out;
}
function mergeStraight(ch) {   // vertices in the middle of a straight run add nothing; drop them so the cutter has fewer, fatter pieces
  const R = ch.recs, out = [R[0]]; for (let i = 1; i < R.length; i++) { const p = out[out.length - 1], q = R[i]; if (dot(p.u, q.u) > 1 - 1e-9 && dot(p.nL, q.nL) > 1 - 1e-9 && dot(p.nR, q.nR) > 1 - 1e-9) out[out.length - 1] = { ...p, B: q.B, b: q.b }; else out.push(q); }
  if (ch.closed && out.length > 2) { const p = out[out.length - 1], q = out[0]; if (dot(p.u, q.u) > 1 - 1e-9 && dot(p.nL, q.nL) > 1 - 1e-9 && dot(p.nR, q.nR) > 1 - 1e-9) { out[0] = { ...p, B: q.B, b: q.b }; out.pop(); } }
  return { ...ch, recs: out };
}
function chainTool(ch0, w, segs, ext) {
  const ch = mergeStraight(ch0), R = ch.recs, m = R.length, o = Math.max(w * 0.5, 1e-3), rings = [], nV = ch.closed ? m : m + 1;
  for (let k = 0; k < nV; k++) {
    const pa = ch.closed ? R[(k + m - 1) % m] : (k === 0 ? null : R[k - 1]), pb = ch.closed ? R[k] : (k === m ? null : R[k]), V = (pb || pa)[pb ? 'A' : 'B'];
    const mix = (key) => { const l = [pa, pb].filter(Boolean).map(r => r[key]); return norm(l.reduce((s2, x) => add(s2, x), [0, 0, 0])); };
    const spread = (key) => { const l = [pa, pb].filter(Boolean).map(r => r[key]), d = norm(l.reduce((s2, x) => add(s2, x), [0, 0, 0])), c = Math.max(0.35, dot(d, l[0])); return mul(d, w / c); };
    const nL = mix('nL'), nR = mix('nR'), TL = add(V, spread('dL')), TR = add(V, spread('dR'));
    const sec = [add(TL, mul(nL, o)), add(V, mul(add(nL, nR), o)), add(TR, mul(nR, o)), TR];
    for (let i = 1; i < segs; i++) { const t = i / segs, u = 1 - t; sec.push([TR[0] * u * u + V[0] * 2 * u * t + TL[0] * t * t, TR[1] * u * u + V[1] * 2 * u * t + TL[1] * t * t, TR[2] * u * u + V[2] * 2 * u * t + TL[2] * t * t]); }
    sec.push(TL);
    let shift = [0, 0, 0]; if (!ch.closed && k === 0) shift = mul(R[0].u, -ext[0]); if (!ch.closed && k === m) shift = mul(R[m - 1].u, ext[1]);
    rings.push(sec.map(p => add(p, shift)));
  }
  return gridMesh(rings, { closedI: ch.closed, capStart: !ch.closed, capEnd: !ch.closed });
}

// ---- shell: hollow a solid with walls of thickness t; open="top" removes that face so it becomes a tray, cup or box ----
export function shell(mesh, t, open = null, opts = {}) {
  if (!(t > 0)) throw new OpError(`shell(): the wall thickness must be greater than zero (got ${t}).`);
  const bb = bbox(mesh); if (t * 2 >= Math.min(...bb.size) * 0.999) throw new OpError(`shell(): walls of ${t} leave no room inside a shape that is ${bb.size.map(v => +v.toFixed(3)).join(' × ')}.`, 'Use thinner walls.');
  const { faces, triFace } = faceClusters(mesh), nv = mesh.pos.length / 3, per = Array.from({ length: nv }, () => new Map());
  for (let tt = 0; tt < triCount(mesh); tt++) { const f = triFace[tt]; for (let k = 0; k < 3; k++) per[mesh.idx[tt * 3 + k]].set(f, true); }
  const inner = new Float64Array(mesh.pos.length), openTris = open ? selectFaces(mesh, open) : null, openVerts = new Set();
  if (openTris) for (const tt of openTris) for (let k = 0; k < 3; k++) openVerts.add(mesh.idx[tt * 3 + k]);
  for (let v = 0; v < nv; v++) {
    const P = vtx(mesh, v), fs = [...per[v].keys()].map(i => faces[i]);
    let avg = [0, 0, 0]; for (const f of fs) avg = add(avg, f.n); avg = norm(avg);
    const p0 = sub(P, mul(avg, t)), lam = 1e-3; let A = [[lam, 0, 0], [0, lam, 0], [0, 0, lam]], B = mul(p0, lam);
    for (const f of fs) { const dd = f.d - t; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] += f.n[i] * f.n[j]; B[i] += f.n[i] * dd; } }
    const q = solve3(A, B) || p0; inner.set(q, v * 3);
  }
  const innerMesh = { pos: inner, idx: mesh.idx, mat: mesh.mat };
  if (!open) return mergeMeshes([mesh, flipMesh(innerMesh)]);
  // opened faces: push the inner skin out through them, then cut it away
  const push = new Map(); for (const tt of openTris) { const n = faceNormalOf(mesh, tt); for (let k = 0; k < 3; k++) { const v = mesh.idx[tt * 3 + k]; if (!push.has(v)) push.set(v, [0, 0, 0]); push.set(v, add(push.get(v), n)); } }
  const pos2 = new Float64Array(inner); for (const [v, nn] of push) { const d = mul(norm(nn), t + Math.max(...bb.size) * 0.05); for (let k = 0; k < 3; k++) pos2[v * 3 + k] += d[k]; }
  const tool = { pos: pos2, idx: mesh.idx, mat: mesh.mat };
  const a = analyze(tool); if (!a.watertight) throw new OpError('shell(): could not build the inside of this shape.', 'Shell works best on boxes, cylinders and other simple solids. Cut the cavity with cut() instead.');
  return boolean('cut', mesh, orient(tool), { strict: opts.strict, label: 'shell' }).mesh;
}
const faceNormalOf = (m, t) => norm(cross(sub(vtx(m, m.idx[t * 3 + 1]), vtx(m, m.idx[t * 3])), sub(vtx(m, m.idx[t * 3 + 2]), vtx(m, m.idx[t * 3]))));
function solve3(A, B) {
  const [a, b, c] = A, det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); if (Math.abs(det) < 1e-14) return null;
  const X = (i) => { const M = A.map(r => r.slice()); for (let r = 0; r < 3; r++) M[r][i] = B[r]; return (M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])) / det; };
  return [X(0), X(1), X(2)];
}

// ---- solidify: give an open surface (plane(), a half revolve) a thickness, making a closed solid ----
export function solidify(mesh, t) {
  if (!(t > 0)) throw new OpError(`solidify(): the thickness must be greater than zero (got ${t}).`);
  const st = analyze(mesh); if (st.watertight) throw new OpError('solidify(): this shape is already a closed solid.', 'solidify() thickens an open surface such as plane(). Use shell() to hollow a solid.');
  const nv = mesh.pos.length / 3, nrm = new Float64Array(nv * 3);
  for (let tt = 0; tt < triCount(mesh); tt++) { const n = cross(sub(vtx(mesh, mesh.idx[tt * 3 + 1]), vtx(mesh, mesh.idx[tt * 3])), sub(vtx(mesh, mesh.idx[tt * 3 + 2]), vtx(mesh, mesh.idx[tt * 3]))); for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) nrm[mesh.idx[tt * 3 + k] * 3 + c] += n[c]; }
  const top = new Float64Array(mesh.pos), bot = new Float64Array(mesh.pos);
  for (let v = 0; v < nv; v++) { const n = norm([nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]]); for (let c = 0; c < 3; c++) { top[v * 3 + c] += n[c] * t / 2; bot[v * 3 + c] -= n[c] * t / 2; } }
  const A = { pos: top, idx: mesh.idx, mat: mesh.mat }, B = flipMesh({ pos: bot, idx: mesh.idx, mat: mesh.mat }), p = [], m = [];
  const emit = (mm) => { for (let tt = 0; tt < triCount(mm); tt++) { for (let k = 0; k < 3; k++) p.push(...vtx(mm, mm.idx[tt * 3 + k])); m.push(mm.mat[tt]); } };
  emit(A); emit(B);
  // boundary edges join the two skins
  const dir = new Map(), key = (a, b) => a * nv + b; for (let tt = 0; tt < triCount(mesh); tt++) for (let k = 0; k < 3; k++) dir.set(key(mesh.idx[tt * 3 + k], mesh.idx[tt * 3 + (k + 1) % 3]), true);
  for (const kk of dir.keys()) { const a = Math.floor(kk / nv), b = kk - a * nv; if (dir.has(key(b, a))) continue; const ta = vtx(A, a), tb = vtx(A, b), ba = vtx(B, a), bb2 = vtx(B, b); p.push(...tb, ...ta, ...ba); m.push(0); p.push(...tb, ...ba, ...bb2); m.push(0); }
  return orient(cleanSoup({ p, m }));
}

// ---- placement and arrangement ----
export const moved = (m, x, y, z) => transformMesh(m, matTranslate(x, y, z));
export const scaled = (m, x, y, z) => transformMesh(m, matScale(x, y, z));
export function rotated(m, x, y, z) { let M = matMul(matRotate('z', z), matMul(matRotate('y', y), matRotate('x', x))); return transformMesh(m, M); }
export const rotatedAround = (m, axis, deg, pivot = [0, 0, 0]) => transformMesh(m, matMul(matTranslate(...pivot), matMul(matRotateAround(axis, deg), matTranslate(-pivot[0], -pivot[1], -pivot[2]))));
export function mirrored(m, axis) { const s = [1, 1, 1]; s['xyz'.indexOf(axis)] = -1; return transformMesh(m, matScale(...s)); }
const AX = { x: 0, y: 1, z: 2 };
export function alignTo(m, axis, mode, target) {
  const bb = bbox(m), k = AX[axis], cur = mode === 'min' ? bb.min[k] : mode === 'max' ? bb.max[k] : bb.center[k], d = [0, 0, 0]; d[k] = target - cur; return moved(m, ...d);
}
// put `m` against `base`: on top of it by default, or against another face. The two are centred on the other axes.
export function placeOn(m, base, face = 'top', o = {}) {
  const a = bbox(m), b = bbox(base), gap = o.gap || 0; let d = [b.center[0] - a.center[0], 0, b.center[2] - a.center[2]];
  const F = { top: [1, 'max', 'min', 1], bottom: [1, 'min', 'max', -1], right: [0, 'max', 'min', 1], left: [0, 'min', 'max', -1], front: [2, 'max', 'min', 1], back: [2, 'min', 'max', -1] }[face];
  if (!F) throw new OpError(`on(): "${face}" is not a face of the base.`, 'Use top, bottom, left, right, front or back.');
  const [k, bs, ms, sg] = F; d = k === 1 ? d : [k === 0 ? 0 : b.center[0] - a.center[0], b.center[1] - a.center[1], k === 2 ? 0 : b.center[2] - a.center[2]]; if (k === 1) d[1] = 0;
  d[k] = b[bs === 'max' ? 'max' : 'min'][k] - a[ms === 'min' ? 'min' : 'max'][k] + sg * gap;
  d[0] += o.dx || 0; d[1] += o.dy || 0; d[2] += o.dz || 0; return moved(m, ...d);
}
export function patternLinear(m, n, step, opts) { const l = []; for (let i = 0; i < n; i++) l.push(moved(m, step[0] * i, step[1] * i, step[2] * i)); return combine(l, opts); }
export function patternRadial(m, n, axis = 'y', angle = 360, center = [0, 0, 0], opts) {
  const l = [], full = Math.abs(angle) >= 359.999, step = angle / (full ? n : Math.max(1, n - 1)), ax = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis];
  for (let i = 0; i < n; i++) l.push(rotatedAround(m, ax, step * i, center)); return combine(l, opts);
}
export function combine(list, opts = {}) { let acc = list[0]; for (let i = 1; i < list.length; i++) acc = boolean('union', acc, list[i], { strict: opts.strict, label: opts.label || 'pattern' }).mesh; return acc; }
export function mirrorKeep(m, axis, opts) { return boolean('union', m, mirrored(m, axis), { strict: opts && opts.strict, label: 'mirror' }).mesh; }
