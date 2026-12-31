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
      for (let k = 0; k < 3; k++) { const o = edge.get(tr[(k + 1) % 3] + '_' + tr[k]); if (o != null && id[o] < 0 && !m.E?.has(tr[k] < tr[(k + 1) % 3] ? tr[k] + '_' + tr[(k + 1) % 3] : tr[(k + 1) % 3] + '_' + tr[k]) && m.M[o] === m.M[t] && dot(N[o], N[t]) >= cs) { id[o] = count; st.push(o); } }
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
const clone = m => ({ P: m.P.map(p => p.slice()), T: m.T.map(t => t.slice()), M: m.M.slice(), E: m.E });   // E: edges kept as face borders on flat surfaces (loop cuts), 'a_b' with a < b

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

/* ---- points, cuts and joins ---- */
const cap = (m, loop, mat, out) => { /* one hole, closed with triangles that do not cross: ear clipping in the loop's own plane */
  let n = [0, 0, 0]; loop.forEach((v, i) => { const a = m.P[v], b = m.P[loop[(i + 1) % loop.length]]; n = add(n, cross(a, b)); }); n = norm(n); if (!len(n)) n = [0, 1, 0];
  const u = norm(cross(Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], n)), w = cross(n, u), Q = new Map(loop.map(v => [v, [dot(m.P[v], u), dot(m.P[v], w)]])), area = (a, b, c) => (Q.get(b)[0] - Q.get(a)[0]) * (Q.get(c)[1] - Q.get(a)[1]) - (Q.get(b)[1] - Q.get(a)[1]) * (Q.get(c)[0] - Q.get(a)[0]);
  const r = loop.slice(); let guard = r.length * r.length + 8;
  while (r.length > 3 && guard-- > 0) { let cut = -1, soft = -1; for (let i = 0; i < r.length; i++) { const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length], s = area(a, b, c); if (s < -1e-14) continue; if (r.some(v => v !== a && v !== b && v !== c && area(a, b, v) > 0 && area(b, c, v) > 0 && area(c, a, v) > 0)) continue; if (s > 1e-14) { cut = i; break; } if (soft < 0) soft = i; } if (cut < 0) cut = soft < 0 ? 0 : soft; const l = r.length; m.T.push([r[(cut + l - 1) % l], r[cut], r[(cut + 1) % l]]); m.M.push(mat); out?.add(m.T.length - 1); r.splice(cut, 1); }
  m.T.push(r); m.M.push(mat); out?.add(m.T.length - 1);
};
/* open rims as ordered loops of points, running the way a filling face has to run */
export function holes(m) {
  const dir = new Set(), next = new Map(); m.T.forEach(t => { for (let k = 0; k < 3; k++) dir.add(t[k] + '_' + t[(k + 1) % 3]); });
  m.T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (!dir.has(b + '_' + a)) { const l = next.get(b) || []; l.push([a, m.M[i]]); next.set(b, l); } } });
  const out = []; for (const s of [...next.keys()]) while (next.get(s)?.length) { const loop = [], mat = next.get(s)[0][1]; let v = s; while (next.get(v)?.length) { loop.push(v); v = next.get(v).shift()[0]; if (v === s) break; } if (v === s && loop.length > 2) out.push({ loop, mat }); } return out;
}
/* Fill: close every open rim (or only those that touch the selection). */
export function fill(m0, sel) { const m = clone(m0), S = new Set(), near = sel?.size ? new Set([...sel].flatMap(t => m.T[t])) : null; let n = 0; for (const h of holes(m)) if (!near || h.loop.some(v => near.has(v))) { cap(m, h.loop, h.mat, S); n++; } if (!n) throw Error('there is no open edge to close here'); return { mesh: m, sel: S }; }
/* Slice: a flat cut all the way round. New points sit on the plane and the surface stays joined. keep 1 or -1 drops one side and closes it. Only the selection is cut when there is one. */
export function slice(m0, at, dir, { keep = 0, sel } = {}) {
  const m = clone(m0), n = norm(dir), D = m.P.map(p => dot(sub(p, at), n)), span = D.reduce((a, d) => Math.max(a, Math.abs(d)), 0), eps = span * 1e-6 + 1e-9, cut = new Map(), T = [], M = [], S = new Set(), key = (a, b) => a < b ? a + '_' + b : b + '_' + a;
  for (let i = 0; i < D.length; i++) if (Math.abs(D[i]) < eps) D[i] = 0;
  const only = sel?.size ? sel : null, wants = new Set(); m.T.forEach((t, i) => { if (!only || only.has(i)) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (D[a] * D[b] < 0) wants.add(key(a, b)); } });
  if (!wants.size && !keep) throw Error('the cut misses the shape');
  const mid = (a, b) => { const k = key(a, b); if (!cut.has(k)) { cut.set(k, m.P.length); m.P.push(add(m.P[a], mul(sub(m.P[b], m.P[a]), D[a] / (D[a] - D[b])))); D.push(0); } return cut.get(k); };
  m.T.forEach((t, i) => { const h = [0, 1, 2].map(k => wants.has(key(t[k], t[(k + 1) % 3])) ? mid(t[k], t[(k + 1) % 3]) : null), n2 = h.filter(v => v != null).length, out = (...l) => { for (const x of l) { if (!only || only.has(i)) S.add(T.length); T.push(x); M.push(m.M[i]); } };
    if (!n2) return out(t.slice()); if (n2 === 1) { const k = h.findIndex(v => v != null), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3]; return out([a, h[k], c], [h[k], b, c]); }
    const k = h.findIndex(v => v == null), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], x = h[(k + 1) % 3], y = h[(k + 2) % 3]; out([a, b, x], [a, x, y], [y, x, c]); });
  if (!keep) { const side = new Set([...S].filter(i => T[i].reduce((a, v) => a + D[v], 0) > 0)); return { mesh: { P: m.P, T, M }, sel: side }; }
  const T2 = [], M2 = []; T.forEach((t, i) => { const s = t.reduce((a, v) => a + D[v], 0); if (s * keep > 0) { T2.push(t); M2.push(M[i]); } }); const q = { P: m.P, T: T2, M: M2 }; if (!T2.length) throw Error('nothing is left on that side'); const top = new Set(); for (const h of holes(q)) if (h.loop.every(v => D[v] === 0)) cap(q, h.loop, h.mat, top); return { mesh: q, sel: top };
}
const ring = (m, sel) => { const nx = new Map(boundary(m, sel).map(([a, b]) => [a, b])); const s = nx.keys().next().value, l = []; let v = s; while (nx.has(v)) { l.push(v); const w = nx.get(v); nx.delete(v); v = w; } return v === s && !nx.size ? l : null; };
/* Everything joined to the selection. */
export function linked(m, sel) { const at = new Map(); m.T.forEach((t, i) => { for (const v of t) { const l = at.get(v); l ? l.push(i) : at.set(v, [i]); } }); const out = new Set(sel), st = [...sel]; while (st.length) for (const v of m.T[st.pop()]) for (const u of at.get(v)) if (!out.has(u)) { out.add(u); st.push(u); } return out; }
function islands(m, sel) { const left = new Set(sel), out = [], at = new Map(); for (const t of sel) for (const v of m.T[t]) { const l = at.get(v); l ? l.push(t) : at.set(v, [t]); } while (left.size) { const s = left.values().next().value, isle = new Set([s]), st = [s]; left.delete(s); while (st.length) for (const v of m.T[st.pop()]) for (const u of at.get(v)) if (left.has(u)) { left.delete(u); isle.add(u); st.push(u); } out.push(isle); } return out; }
/* Bridge: two selected faces are opened and joined by a tunnel. Rims may have different numbers of points. */
export function bridge(m0, sel) {
  const isles = islands(m0, sel); if (isles.length !== 2) throw Error('select two faces that do not touch'); const A = ring(m0, isles[0]), B0 = ring(m0, isles[1]); if (!A || !B0) throw Error('each side needs one plain rim');
  const m = clone(m0), mat = m.M[[...sel][0]], B = B0.slice().reverse(), mid = l => mul(l.reduce((a, v) => add(a, m.P[v]), [0, 0, 0]), 1 / l.length), ca = mid(A), cb = mid(B), d = l => { const s = [0]; l.forEach((v, i) => s.push(s[i] + len(sub(m.P[l[(i + 1) % l.length]], m.P[v])))); return s.map(x => x / s[l.length]); };
  let best = 0, score = Infinity; for (let o = 0; o < B.length; o++) { let s = 0; for (let i = 0; i < A.length; i++) s += len(sub(sub(m.P[A[i]], ca), sub(m.P[B[(o + Math.round(i * B.length / A.length)) % B.length]], cb))); if (s < score) { score = s; best = o; } }
  const C = [...B.slice(best), ...B.slice(0, best)], da = d(A), dc = d(C), T = [], S = new Set(); let i = 0, j = 0; while (i < A.length || j < C.length) { const a = A[i % A.length], c = C[j % C.length]; if (j >= C.length || i < A.length && da[i + 1] <= dc[j + 1]) { T.push([a, A[(i + 1) % A.length], c]); i++; } else { T.push([a, C[(j + 1) % C.length], c]); j++; } }
  const r = remove(m, sel).mesh; for (const t of T) { S.add(r.T.length); r.T.push(t); r.M.push(mat); } return { mesh: r, sel: S };
}
/* Points: move, turn or scale any set of points with a 4x4 matrix (column order, as three.js keeps it). */
export function movePoints(m0, points, e) { const m = clone(m0); for (const v of points) { const [x, y, z] = m.P[v]; m.P[v] = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; } return { mesh: m, sel: new Set() }; }
/* Join points: all into their middle, or (with a distance) only those that are close together. */
export function weld(m0, points, dist = Infinity) {
  const m = clone(m0), l = [...points], to = new Map(); if (dist === Infinity) { const c = mul(l.reduce((a, v) => add(a, m.P[v]), [0, 0, 0]), 1 / l.length); for (const v of l) to.set(v, l[0]); m.P[l[0]] = c; }
  else { const grid = new Map(), cell = p => p.map(x => Math.floor(x / dist)); for (const v of l) { const c = cell(m.P[v]); let hit = -1; for (let x = -1; x < 2 && hit < 0; x++) for (let y = -1; y < 2 && hit < 0; y++) for (let z = -1; z < 2 && hit < 0; z++) for (const u of grid.get([c[0] + x, c[1] + y, c[2] + z].join()) || []) if (len(sub(m.P[u], m.P[v])) <= dist) { hit = u; break; } if (hit >= 0) to.set(v, hit); else { const k = c.join(), g = grid.get(k); g ? g.push(v) : grid.set(k, [v]); } } }
  const T = [], M = []; m.T.forEach((t, i) => { const q = t.map(v => to.get(v) ?? v); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) { T.push(q); M.push(m.M[i]); } }); return { mesh: { P: m.P, T, M }, sel: new Set(), points: new Set(l.map(v => to.get(v) ?? v)), joined: [...to].filter(([a, b]) => a !== b).length };
}
/* Turn faces inside out. */
export function flip(m0, sel) { const m = clone(m0); for (const t of sel) m.T[t].reverse(); return { mesh: m, sel: new Set(sel) }; }
/* Smooth: selected points move toward the middle of their neighbours. */
export function relax(m0, points, k = .5) { const m = clone(m0), near = new Map([...points].map(v => [v, new Set()])); for (const t of m.T) for (const v of t) if (near.has(v)) for (const u of t) if (u !== v) near.get(v).add(u); for (const [v, l] of near) if (l.size) { const c = mul([...l].reduce((a, u) => add(a, m0.P[u]), [0, 0, 0]), 1 / l.size); m.P[v] = add(mul(m0.P[v], 1 - k), mul(c, k)); } return { mesh: m, sel: new Set() }; }

/* Loop cut: a new ring of edges across every four-sided face reached from edge a-b, `u` of the way along it. The two triangles of a four-sided face are found
   through the longest side they share; where the run meets a lone triangle it ends there cleanly, with no gap left in the surface. */
export function loopCut(m0, a0, b0, u = .5) {
  const m = clone(m0), dir = new Map(); m.T.forEach((t, i) => { for (let k = 0; k < 3; k++) dir.set(t[k] + '_' + t[(k + 1) % 3], i); });
  const L = (a, b) => len(sub(m.P[a], m.P[b])), used = new Set(), cut = new Map(), out = [], strip = [], E = m.E = new Set(m.E || []), line = (p, r) => E.add(p < r ? p + '_' + r : r + '_' + p);
  const mid = (a, b, k) => { const key = a < b ? a + '_' + b : b + '_' + a; if (!cut.has(key)) { cut.set(key, m.P.length); m.P.push(add(m.P[a], mul(sub(m.P[b], m.P[a]), k))); } return cut.get(key); };
  const quad = (a, b) => { const t = dir.get(a + '_' + b); if (t == null || used.has(t)) return null; const c = m.T[t].find(v => v !== a && v !== b), sides = [[b, c], [c, a]].sort((p, q) => L(...q) - L(...p)); for (const [x, y] of sides) { const o = dir.get(y + '_' + x); if (o == null || used.has(o) || o === t || m.M[o] !== m.M[t] || dot(triNormal(m, t), triNormal(m, o)) < .5) continue; const d = m.T[o].find(v => v !== x && v !== y); if (d === a || d === b) continue; if (L(x, y) < Math.max(L(a, b), L(a === y ? b : a, c)) * .98) continue; return x === b ? {t, o, a, b, c: d, d: c} : {t, o, a, b, c, d}; } return {t, a, b, c, tri: true}; };
  for (const [s, e, k0] of [[a0, b0, u], [b0, a0, 1 - u]]) { let a = s, b = e, n = 0; while (n++ < 20000) { const q = quad(a, b); if (!q) break; used.add(q.t); if (q.o != null) used.add(q.o); strip.push([q, k0]); if (q.tri) break; a = q.d; b = q.c; } }
  if (!strip.length) throw new Error('Pick an edge on the shape first.');
  const add4 = (list, mt) => { for (const t of list) { out.push(m.T.length); m.T.push(t); m.M.push(mt); } };
  for (const [q, k] of strip) { const mt = m.M[q.t], p = mid(q.a, q.b, k); if (q.tri) add4([[q.a, p, q.c], [p, q.b, q.c]], mt); else { const r = mid(q.d, q.c, k); line(p, r); for (const [x, y] of [[q.a, q.b], [q.d, q.c]]) if (E.has(x < y ? x + '_' + y : y + '_' + x)) { const c = cut.get(x < y ? x + '_' + y : y + '_' + x); line(x, c); line(c, y); } add4([[q.a, p, r], [q.a, r, q.d], [p, q.b, q.c], [p, q.c, r]], mt); } }
  m.T = m.T.filter((_, i) => !used.has(i)); m.M = m.M.filter((_, i) => !used.has(i));
  return { mesh: m, sel: new Set(), points: new Set(cut.values()), ring: strip.length };
}
