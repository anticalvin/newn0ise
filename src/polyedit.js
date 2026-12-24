/* Polygon edit core for the 3D page's Edit mode: pure arrays, no three.js, runs in node (tools/polyedit-test.mjs).
   A mesh is {P: [[x,y,z]...] welded points, T: [[a,b,c]...] counter-clockwise triangles, M: [material index per triangle]}.
   A "face" is a run of connected, coplanar triangles (a box side is two triangles, one face). Operations take a Set of triangle indices. */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a); return l > 1e-20 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; };

export function fromBuffers(pos, index, triMat) {
  const n = pos.length / 3, P = [], map = new Int32Array(n), key = new Map();
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pos[i * 3 + k]); hi[k] = Math.max(hi[k], pos[i * 3 + k]); }
  const q = Math.max(1e-7, len(sub(hi, lo)) * 1e-5);
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos[i * 3] / q) + ',' + Math.round(pos[i * 3 + 1] / q) + ',' + Math.round(pos[i * 3 + 2] / q);
    let id = key.get(k); if (id == null) { id = P.length; key.set(k, id); P.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]); } map[i] = id;
  }
  const T = [], M = [], src = [], nt = (index ? index.length : n) / 3;
  for (let t = 0; t < nt; t++) {
    const a = map[index ? index[t * 3] : t * 3], b = map[index ? index[t * 3 + 1] : t * 3 + 1], c = map[index ? index[t * 3 + 2] : t * 3 + 2];
    if (a === b || b === c || a === c) continue;
    T.push([a, b, c]); M.push(triMat ? triMat(t) : 0); src.push(t);
  }
  return { P, T, M, src, nSrc: nt };
}

export const triNormal = (m, t) => { const [a, b, c] = m.T[t]; return norm(cross(sub(m.P[b], m.P[a]), sub(m.P[c], m.P[a]))); };

/* faces: id per triangle, joined across shared edges when the normals agree within `deg` */
export function faceGroups(m, deg = 1.5) {
  const nt = m.T.length, id = new Int32Array(nt).fill(-1), cs = Math.cos(deg * Math.PI / 180), N = m.T.map((_, t) => triNormal(m, t)), edge = new Map();
  m.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) { const a = tr[k], b = tr[(k + 1) % 3]; edge.set(a + '_' + b, t); } });
  let count = 0;
  for (let s = 0; s < nt; s++) {
    if (id[s] >= 0) continue; id[s] = count; const st = [s];
    while (st.length) {
      const t = st.pop(), tr = m.T[t];
      for (let k = 0; k < 3; k++) { const o = edge.get(tr[(k + 1) % 3] + '_' + tr[k]); if (o != null && id[o] < 0 && m.M[o] === m.M[t] && dot(N[o], N[t]) >= cs) { id[o] = count; st.push(o); } }
    }
    count++;
  }
  return { id, count, N };
}

function boundary(m, sel) {
  const dir = new Set(); for (const t of sel) { const tr = m.T[t]; for (let k = 0; k < 3; k++) dir.add(tr[k] + '_' + tr[(k + 1) % 3]); }
  const out = []; for (const t of sel) { const tr = m.T[t]; for (let k = 0; k < 3; k++) { const a = tr[k], b = tr[(k + 1) % 3]; if (!dir.has(b + '_' + a)) out.push([a, b, t]); } }
  return out;
}
const clone = m => ({ P: m.P.map(p => p.slice()), T: m.T.map(t => t.slice()), M: m.M.slice() });

/* average normal of the selected triangles at each vertex they touch */
function vertexNormals(m, sel) {
  const acc = new Map();
  for (const t of sel) { const [a, b, c] = m.T[t], n = cross(sub(m.P[b], m.P[a]), sub(m.P[c], m.P[a])); for (const v of m.T[t]) acc.set(v, add(acc.get(v) || [0, 0, 0], n)); }
  const out = new Map(); for (const [v, n] of acc) out.set(v, norm(n)); return out;
}

/* in-plane miter direction pointing into the selection, per boundary vertex (length chosen so the offset edges sit `w` away) */
function insetDirs(m, sel, bd, vn) {
  const into = new Map();
  for (const [a, b, t] of bd) {
    const n = triNormal(m, t), e = norm(sub(m.P[b], m.P[a])), inn = norm(cross(n, e));
    for (const v of [a, b]) { const l = into.get(v) || []; l.push(inn); into.set(v, l); }
  }
  const out = new Map();
  for (const [v, l] of into) {
    let s = [0, 0, 0]; for (const d of l) s = add(s, d); const dn = norm(s), c = Math.max(0.35, dot(dn, l[0]));
    out.set(v, mul(dn, 1 / c));
  }
  return out;
}

export function shortestEdge(m, sel) {
  let best = Infinity; for (const [a, b] of boundary(m, sel)) best = Math.min(best, len(sub(m.P[a], m.P[b]))); return best;
}

/* Extrude: the selected faces move `d` along their normals and walls are built from the old rim. */
export function extrude(m0, sel, d) {
  const m = clone(m0), bd = boundary(m, sel), vn = vertexNormals(m, sel), dup = new Map();
  for (const t of sel) for (const v of m.T[t]) if (!dup.has(v)) {
    const n = vn.get(v); let k = 1;
    for (const u of sel) if (m.T[u].includes(v)) { k = Math.max(0.35, dot(n, triNormal(m, u))); break; }
    dup.set(v, m.P.length); m.P.push(add(m.P[v], mul(n, d / k)));
  }
  for (const t of sel) m.T[t] = m.T[t].map(v => dup.get(v));
  for (const [a, b, t] of bd) {
    const a2 = dup.get(a), b2 = dup.get(b), mt = m.M[t];
    m.T.push([a, b, b2], [a, b2, a2]); m.M.push(mt, mt);
  }
  return { mesh: m, sel: new Set(sel) };
}

/* Inset: the faces shrink toward their middle; a ring of new faces fills the gap. */
export function inset(m0, sel, w) {
  const m = clone(m0), bd = boundary(m, sel), vn = vertexNormals(m, sel), dirs = insetDirs(m, sel, bd, vn), dup = new Map();
  for (const t of sel) for (const v of m.T[t]) if (!dup.has(v)) { const dir = dirs.get(v); dup.set(v, m.P.length); m.P.push(dir ? add(m.P[v], mul(dir, w)) : m.P[v].slice()); }
  for (const t of sel) m.T[t] = m.T[t].map(v => dup.get(v));
  for (const [a, b, t] of bd) { const a2 = dup.get(a), b2 = dup.get(b), mt = m.M[t]; m.T.push([a, b, b2], [a, b2, a2]); m.M.push(mt, mt); }
  return { mesh: m, sel: new Set(sel) };
}

/* Bevel: cut the rim of the selected faces. The face shrinks in its own plane and the neighbours give up `w` along the normal; a chamfer joins them. Exact on right angles. */
export function bevel(m0, sel, w) {
  const m = clone(m0), bd = boundary(m, sel), vn = vertexNormals(m, sel), dirs = insetDirs(m, sel, bd, vn), cap = new Map(), side = new Map();
  const rim = new Set(); for (const [a, b] of bd) { rim.add(a); rim.add(b); }
  for (const v of rim) {
    cap.set(v, m.P.length); m.P.push(add(m.P[v], mul(dirs.get(v), w)));
    side.set(v, m.P.length); m.P.push(sub(m.P[v], mul(vn.get(v), w)));
  }
  const inSel = new Set(sel);
  for (let t = 0; t < m.T.length; t++) {
    const tr = m.T[t];
    if (inSel.has(t)) m.T[t] = tr.map(v => (cap.has(v) ? cap.get(v) : v));
    else m.T[t] = tr.map(v => (side.has(v) ? side.get(v) : v));
  }
  for (const [a, b, t] of bd) { const as = side.get(a), bs = side.get(b), ac = cap.get(a), bc = cap.get(b), mt = m.M[t]; m.T.push([as, bs, bc], [as, bc, ac]); m.M.push(mt, mt); }
  return { mesh: m, sel: new Set(sel) };
}

/* Push / pull: move the selected points along their normal without adding faces. */
export function push(m0, sel, d) {
  const m = clone(m0), vn = vertexNormals(m, sel);
  for (const [v, n] of vn) m.P[v] = add(m.P[v], mul(n, d));
  return { mesh: m, sel: new Set(sel) };
}

export function remove(m0, sel) {
  const m = clone(m0), keep = m.T.map((_, i) => !sel.has(i));
  m.T = m.T.filter((_, i) => keep[i]); m.M = m.M.filter((_, i) => keep[i]);
  return { mesh: m, sel: new Set() };
}

/* Split the selected triangles in four. Neighbours are split just enough to stay joined. */
export function subdivide(m0, sel) {
  const m = clone(m0), mid = new Map(), key = (a, b) => a < b ? a + '_' + b : b + '_' + a, T = [], M = [], S = new Set();
  for (const t of sel) for (let k = 0; k < 3; k++) { const a = m.T[t][k], b = m.T[t][(k + 1) % 3], e = key(a, b); if (!mid.has(e)) { mid.set(e, m.P.length); m.P.push(mul(add(m.P[a], m.P[b]), .5)); } }
  m.T.forEach((tr, t) => {
    const h = [0, 1, 2].map(k => mid.get(key(tr[k], tr[(k + 1) % 3]))), n = h.filter(v => v != null).length, out = (...l) => { for (const x of l) { if (sel.has(t)) S.add(T.length); T.push(x); M.push(m.M[t]); } };
    if (!n) return out(tr); if (n === 3) return out([tr[0], h[0], h[2]], [h[0], tr[1], h[1]], [h[2], h[1], tr[2]], [h[0], h[1], h[2]]);
    if (n === 1) { const k = h.findIndex(v => v != null), a = tr[k], b = tr[(k + 1) % 3], c = tr[(k + 2) % 3]; return out([a, h[k], c], [h[k], b, c]); }
    const k = h.findIndex(v => v == null), a = tr[k], b = tr[(k + 1) % 3], c = tr[(k + 2) % 3], x = h[(k + 1) % 3], y = h[(k + 2) % 3]; out([a, b, x], [a, x, y], [y, x, c]);
  });
  return { mesh: { P: m.P, T, M }, sel: S };
}
/* Press the selected points onto one plane: the average of the faces they belong to. */
export function flatten(m0, sel) {
  const m = clone(m0), vs = new Set(); let n = [0, 0, 0], c = [0, 0, 0];
  for (const t of sel) { const [a, b, d] = m.T[t]; n = add(n, cross(sub(m.P[b], m.P[a]), sub(m.P[d], m.P[a]))); for (const v of m.T[t]) vs.add(v); }
  n = norm(n); for (const v of vs) c = add(c, m.P[v]); c = mul(c, 1 / vs.size); for (const v of vs) m.P[v] = sub(m.P[v], mul(n, dot(sub(m.P[v], c), n)));
  return { mesh: m, sel: new Set(sel) };
}
/* Every triangle that touches the selection joins it. */
export function grow(m, sel) { const vs = new Set(), out = new Set(sel); for (const t of sel) for (const v of m.T[t]) vs.add(v); m.T.forEach((tr, t) => { if (tr.some(v => vs.has(v))) out.add(t); }); return out; }
/* Triangles facing a direction, within `deg`. */
export function facing(m, dir, deg = 30) { const d = norm(dir), cs = Math.cos(deg * Math.PI / 180), out = new Set(); m.T.forEach((_, t) => { if (dot(triNormal(m, t), d) >= cs) out.add(t); }); return out; }

/* Flat or smooth normals from the mesh: smooth across gentle edges only. Returns non-indexed arrays grouped by material. */
export function toBuffers(m, crease = 32) {
  const cs = Math.cos(crease * Math.PI / 180), N = [], A = [], around = m.P.map(() => []);
  m.T.forEach((tr, t) => { const c = cross(sub(m.P[tr[1]], m.P[tr[0]]), sub(m.P[tr[2]], m.P[tr[0]])), l = len(c); A.push(l); N.push(l > 0 ? mul(c, 1 / l) : [0, 1, 0]); tr.forEach(v => around[v].push(t)); });
  const order = m.T.map((_, i) => i).sort((a, b) => m.M[a] - m.M[b] || a - b), pos = new Float32Array(order.length * 9), nor = new Float32Array(order.length * 9), groups = [];
  order.forEach((t, i) => {
    if (!i || m.M[t] !== m.M[order[i - 1]]) groups.push({ start: i * 3, count: 0, materialIndex: m.M[t] });
    groups[groups.length - 1].count += 3;
    m.T[t].forEach((v, k) => {
      let s = [0, 0, 0]; for (const u of around[v]) if (dot(N[u], N[t]) >= cs) s = add(s, mul(N[u], A[u]));
      const n = norm(s), o = i * 9 + k * 3; pos.set(m.P[v], o); nor.set(len(n) ? n : N[t], o);
    });
  });
  return { pos, nor, groups, order };
}
