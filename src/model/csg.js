// n0ise modeling kit, layer 2: solid booleans on closed meshes (union, cut, intersect).
// Method: binary space partition of convex polygons (the classic constructive solid geometry recipe), written here from the algorithm description.
// Every result goes through cleanSoup() so it is welded and T-junction free, then checked: a boolean that is not watertight is an error unless the caller asks otherwise.
import { simplifyPlanar } from './simplify.js';
import { healOpen, cleanSoup, analyze, bbox, triCount, vtx, sub, dot, cross, norm, len, add, mul, mergeMeshes } from './geom.js';

const E = 5e-8, FRONT = 1, BACK = 2, SPAN = 3;
export class CsgError extends Error { constructor(code, msg, hint) { super(msg); this.code = code; this.hint = hint || ''; } }

function polyOf(vs, m) {
  let nx = 0, ny = 0, nz = 0;   // Newell's method, steadier than the first three points for long thin polygons
  for (let i = 0; i < vs.length; i++) { const a = vs[i], b = vs[(i + 1) % vs.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
  const n = norm([nx, ny, nz]);
  return { v: vs, n, w: dot(n, vs[0]), m };
}
function meshPolys(mesh) {
  // A long thin triangle has a noisy normal, and a noisy plane makes the partition cut in the wrong place. So a sliver borrows the plane of a well-shaped
  // neighbour when all of its corners lie on that plane (they do: slivers are what splitting a flat face leaves behind).
  const nt = triCount(mesh), nv = mesh.pos.length / 3, N = new Array(nt), good = new Uint8Array(nt), P = t => [vtx(mesh, mesh.idx[t * 3]), vtx(mesh, mesh.idx[t * 3 + 1]), vtx(mesh, mesh.idx[t * 3 + 2])];
  for (let t = 0; t < nt; t++) { const [a, b, c] = P(t), cr = cross(sub(b, a), sub(c, a)), l = len(cr), lm = Math.max(len(sub(b, a)), len(sub(c, b)), len(sub(a, c))); N[t] = l > 0 ? mul(cr, 1 / l) : [0, 0, 0]; good[t] = l / (lm * lm) > 0.05 ? 1 : 0; }
  const em = new Map(); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = mesh.idx[t * 3 + k], b = mesh.idx[t * 3 + (k + 1) % 3], key = a < b ? a * nv + b : b * nv + a, l = em.get(key); if (l) l.push(t); else em.set(key, [t]); }
  const nbr = t => { const o = []; for (let k = 0; k < 3; k++) { const a = mesh.idx[t * 3 + k], b = mesh.idx[t * 3 + (k + 1) % 3], l = em.get(a < b ? a * nv + b : b * nv + a); if (l) for (const u of l) if (u !== t) o.push(u); } return o; };
  const out = [];
  for (let t = 0; t < nt; t++) {
    const vs = P(t); if (len(cross(sub(vs[1], vs[0]), sub(vs[2], vs[0]))) < 1e-16) continue;
    let n = N[t];
    if (!good[t]) {   // breadth-first search through neighbours for a plane that fits
      const seen = new Set([t]); let q = [t], found = null;
      for (let depth = 0; depth < 8 && !found && q.length; depth++) { const nx = []; for (const u of q) for (const w of nbr(u)) { if (seen.has(w)) continue; seen.add(w); nx.push(w); if (good[w] && vs.every(v => Math.abs(dot(N[w], sub(v, vtx(mesh, mesh.idx[w * 3])))) < 1e-6)) { found = w; break; } } q = nx; }
      if (found != null) n = N[found]; if (found != null && dot(n, N[t]) < 0) n = mul(n, -1);
    }
    out.push({ v: vs, n, w: dot(n, vs[0]), m: mesh.mat[t] });
  }
  return out;
}
const flipPoly = p => { p.v.reverse(); p.n = mul(p.n, -1); p.w = -p.w; };
const clonePoly = p => ({ v: p.v.map(x => x.slice()), n: p.n.slice(), w: p.w, m: p.m });

function splitPoly(pl, poly, cf, cb, f, b) {
  let type = 0; const types = [];
  for (const v of poly.v) { const t = dot(pl.n, v) - pl.w, ty = t < -E ? BACK : t > E ? FRONT : 0; type |= ty; types.push(ty); }
  if (type === 0) { (dot(pl.n, poly.n) > 0 ? cf : cb).push(poly); }
  else if (type === FRONT) f.push(poly); else if (type === BACK) b.push(poly);
  else {
    const fv = [], bv = [];
    for (let i = 0; i < poly.v.length; i++) {
      const j = (i + 1) % poly.v.length, ti = types[i], tj = types[j], vi = poly.v[i], vj = poly.v[j];
      if (ti !== BACK) fv.push(vi);
      if (ti !== FRONT) bv.push(ti !== BACK ? vi.slice() : vi);
      if ((ti | tj) === SPAN) { const t = (pl.w - dot(pl.n, vi)) / dot(pl.n, sub(vj, vi)), v = [vi[0] + (vj[0] - vi[0]) * t, vi[1] + (vj[1] - vi[1]) * t, vi[2] + (vj[2] - vi[2]) * t]; fv.push(v); bv.push(v.slice()); }
    }
    if (fv.length >= 3) f.push({ v: fv, n: poly.n, w: poly.w, m: poly.m });
    if (bv.length >= 3) b.push({ v: bv, n: poly.n, w: poly.w, m: poly.m });
  }
}

class Node {
  constructor(polys) { this.n = null; this.w = 0; this.front = null; this.back = null; this.polys = []; if (polys && polys.length) this.build(polys); }
  build(polys) {
    const stack = [[this, polys]];
    while (stack.length) {
      const [node, list] = stack.pop(); if (!list.length) continue;
      if (!node.n) {   // pick a splitter that cuts few polygons and balances the tree (best of a few samples)
        let best = list[0], bs = Infinity; const tries = Math.min(list.length, 6);
        for (let k = 0; k < tries; k++) {
          const c = list[Math.floor((k + 0.5) * list.length / tries)]; let sp = 0, fr = 0, bk = 0;
          for (const p of list) { let ty = 0; for (const v of p.v) { const t = dot(c.n, v) - c.w; ty |= t < -E ? BACK : t > E ? FRONT : 0; } if (ty === SPAN) sp++; else if (ty === FRONT) fr++; else if (ty === BACK) bk++; }
          const score = sp * 6 + Math.abs(fr - bk); if (score < bs) { bs = score; best = c; }
        }
        node.n = best.n; node.w = best.w;
      }
      const f = [], b = [];
      for (const p of list) splitPoly(node, p, node.polys, node.polys, f, b);
      if (f.length) { if (!node.front) node.front = new Node(); stack.push([node.front, f]); }
      if (b.length) { if (!node.back) node.back = new Node(); stack.push([node.back, b]); }
    }
  }
  invert() {
    const st = [this];
    while (st.length) { const n = st.pop(); for (const p of n.polys) flipPoly(p); if (n.n) { n.n = mul(n.n, -1); n.w = -n.w; } const t = n.front; n.front = n.back; n.back = t; if (n.front) st.push(n.front); if (n.back) st.push(n.back); }
  }
  clip(polys) {
    if (!this.n) return polys.slice();
    let f = [], b = [];
    for (const p of polys) splitPoly(this, p, f, b, f, b);
    f = this.front ? this.front.clip(f) : f; b = this.back ? this.back.clip(b) : [];
    return f.concat(b);
  }
  clipTo(bsp) { const st = [this]; while (st.length) { const n = st.pop(); n.polys = bsp.clip(n.polys); if (n.front) st.push(n.front); if (n.back) st.push(n.back); } }
  all() { const out = [], st = [this]; while (st.length) { const n = st.pop(); for (const p of n.polys) out.push(p); if (n.front) st.push(n.front); if (n.back) st.push(n.back); } return out; }
}

function toMesh(polys, tol) {
  const p = [], m = [];
  for (const poly of polys) for (let i = 1; i < poly.v.length - 1; i++) { const a = poly.v[0], b = poly.v[i], c = poly.v[i + 1]; p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); m.push(poly.m); }
  return cleanSoup({ p, m }, tol);
}
const opPolys = (op, A, B) => {
  const a = new Node(A), b = new Node(B);
  if (op === 'union') { a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.all()); }
  else if (op === 'cut') { a.invert(); a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.all()); a.invert(); }
  else { a.invert(); b.clipTo(a); b.invert(); a.clipTo(b); b.clipTo(a); a.build(b.all()); a.invert(); }
  return a.all();
};
const boxesApart = (a, b, pad = 1e-9) => { for (let k = 0; k < 3; k++) if (a.max[k] < b.min[k] - pad || b.max[k] < a.min[k] - pad) return true; return false; };
const nudges = [[1, 0.37, 0.61], [-0.43, 1, 0.29], [0.31, -0.57, 1]];

// op: 'union' | 'cut' | 'intersect'. a and b are closed meshes. opts: {strict, label}
// returns {mesh, approximate}: approximate is true when the tool had to be moved a hair to get a clean result (only allowed when strict is false)
export function boolean(op, a, b, opts = {}) {
  const label = opts.label || op, strict = opts.strict !== false;
  for (const [m, who] of [[a, 'the shape'], [b, 'the tool']]) {
    const s = analyze(m);
    if (!s.watertight) throw new CsgError('NOT_SOLID', `${label}(): ${who} is not a closed solid (${s.boundaryEdges} open edge${s.boundaryEdges === 1 ? '' : 's'}${s.nonManifoldEdges ? ', ' + s.nonManifoldEdges + ' shared by more than two faces' : ''}), so it cannot be combined.`, 'Boolean operations need closed shapes. Close the shape first (for example solidify() a flat surface, or fix the profile).');
  }
  const ba = bbox(a), bb = bbox(b);
  if (boxesApart(ba, bb)) {   // nothing touches: no need to run the partition
    if (op === 'union') return { mesh: mergeMeshes([a, b]), approximate: false };
    if (op === 'cut') return { mesh: a, approximate: false };
    throw new CsgError('EMPTY', `${label}(): the two shapes do not overlap, so nothing is left.`, 'Move the shapes so they overlap, or use union() to keep both.');
  }
  const size = Math.max(...ba.size, ...bb.size, 1e-6), PA = meshPolys(a), rounds = 1 + (strict ? 0 : nudges.length);
  let last = null;
  for (let k = 0; k < rounds; k++) {
    const off = k ? mul(nudges[k - 1], size * 3e-5) : null;
    const PB = meshPolys(b); if (off) for (const p of PB) { p.v = p.v.map(v => add(v, off)); p.w = dot(p.n, p.v[0]); }
    // Only the faces of A that come near B can change. The rest are kept (or dropped, for intersect) as they are, which keeps big flat faces from being chopped up for no reason.
    const lo = bb.min.map(v => v - size * 1e-6 - (off ? 1e-3 * size : 0)), hi = bb.max.map(v => v + size * 1e-6 + (off ? 1e-3 * size : 0));
    const isNear = p => { for (let q = 0; q < 3; q++) { let mn = Infinity, mx = -Infinity; for (const v of p.v) { if (v[q] < mn) mn = v[q]; if (v[q] > mx) mx = v[q]; } if (mx < lo[q] || mn > hi[q]) return false; } return true; };
    const near = [], far = []; for (const p of PA) (isNear(p) ? near : far).push(p);
    let polys; try { polys = near.length ? opPolys(op, near.map(clonePoly), PB) : opPolys(op, PA.map(clonePoly), PB); if (near.length && op !== 'intersect') polys = polys.concat(far.map(clonePoly)); } catch (e) { if (e instanceof RangeError) throw new CsgError('TOO_COMPLEX', `${label}(): the shapes are too detailed to combine in one step.`, 'Lower the segment counts or combine fewer pieces at a time.'); throw e; }
    let mesh = null, st = null;
    for (const [tol, glob] of [[0, 0], [size * 1e-7, 0], [size * 1e-6, 0], [size * 1e-5, 0], [0, size * 2e-6], [0, size * 2e-5]]) {   // if the cut left hairline gaps, close them (only at the gaps), a little coarser each time
      mesh = glob ? toMesh(polys, glob) : toMesh(polys); if (tol) mesh = healOpen(mesh, tol); st = analyze(mesh);
      if (st.watertight && st.volume > 0) { try { mesh = simplifyPlanar(mesh); } catch (e) { /* keep the unsimplified mesh */ } return { mesh, approximate: k > 0 }; }
    }
    last = { mesh, st };
  }
  const st = last.st;
  if (opts.debug) return { mesh: last.mesh, approximate: false, open: true };
  if (!last.mesh.idx.length) throw new CsgError('EMPTY', op === 'cut' ? `${label}(): the tool removed the whole shape.` : `${label}(): the two shapes do not overlap, so nothing is left.`, op === 'cut' ? 'Make the tool smaller than the shape.' : 'Move the shapes so they overlap.');
  throw new CsgError('NOT_WATERTIGHT', `${label}(): the result has ${st.boundaryEdges} open edge${st.boundaryEdges === 1 ? '' : 's'}${st.nonManifoldEdges ? ' and ' + st.nonManifoldEdges + ' overloaded edge' + (st.nonManifoldEdges === 1 ? '' : 's') : ''}, so it is not a clean solid.`,
    op === 'cut' ? 'This usually means the tool shares a face with the shape. Make the tool longer than the shape so it passes through, or move it a little.' : 'The shapes probably share a face or edge exactly. Overlap them slightly, or move one a little.');
}
