// Make 3D from a closed outline: a traced silhouette becomes a watertight solid with depth.
//   mode "extrude": flat front and back, straight walls.   mode "rounded": the edges roll over like a pillow (quarter-circle edge of radius `roundness`).
// The outline lies in the XY plane (X right, Y up) and the thickness runs along Z. Front/back bias moves the thickest point toward one side.
// Fold guides are lines on the surface that press in (negative depth) or push out, with a soft width, so a cloth can have real creases.
// Pure data in, pure data out: the 3D page, Lab and the CLI use the same function. `detail` below 1 gives the lighter preview mesh used while a slider is moving.
import * as G from './geom.js';

const EPS = 1e-9;
export const VOLUME_MODES = ['extrude', 'rounded'];
const num = v => typeof v === 'number' && Number.isFinite(v);

function area2(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; }
function segX(a, b, c, d) {   // proper crossing of segments ab and cd
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
  return ((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) && ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS));
}

// -> {ok, points (cleaned, counter-clockwise, no repeated closing point), width, height, area} or {ok:false, reason, where:[indices], next}
export function validatePath(pts, o = {}) {
  if (!Array.isArray(pts) || pts.length < 3) return { ok: false, reason: 'The outline needs at least three points.', next: 'Draw or trace a shape with at least three corners.' };
  let P = []; for (let i = 0; i < pts.length; i++) { const q = pts[i], x = Array.isArray(q) ? q[0] : q && q.x, y = Array.isArray(q) ? q[1] : q && q.y; if (!num(x) || !num(y)) return { ok: false, reason: `Point ${i + 1} is not a number.`, where: [i], next: 'Remove that point and try again.' }; P.push([x, y]); }
  const scale = Math.max(...P.map(p => Math.abs(p[0])), ...P.map(p => Math.abs(p[1])), 1e-9), tol = scale * 1e-9;
  const D = [P[0]]; for (let i = 1; i < P.length; i++) if (Math.hypot(P[i][0] - D[D.length - 1][0], P[i][1] - D[D.length - 1][1]) > tol) D.push(P[i]);
  const gap = Math.hypot(D[0][0] - D[D.length - 1][0], D[0][1] - D[D.length - 1][1]);
  if (D.length > 1 && gap <= tol) D.pop();
  else if (o.closed === false) return { ok: false, reason: `The outline is open: its last point is ${+gap.toPrecision(3)} from its first.`, where: [0, D.length - 1], next: 'Close the path (end on the first point, or mark it closed) and try again.' };
  P = D; if (P.length < 3) return { ok: false, reason: 'The outline has fewer than three distinct points.', next: 'Add points so it encloses an area.' };
  const n = P.length, ar = area2(P) / 2;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const tch = (p, a, b) => distSeg(p[0], p[1], a, b) <= tol * 10;
    if (tch(P[i], P[j], P[(j + 1) % n]) || tch(P[(i + 1) % n], P[j], P[(j + 1) % n]) || tch(P[j], P[i], P[(i + 1) % n]) || tch(P[(j + 1) % n], P[i], P[(i + 1) % n]) || segX(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return { ok: false, reason: `The outline crosses itself between points ${i + 1}-${(i + 2 > n ? 1 : i + 2)} and ${j + 1}-${(j + 2 > n ? 1 : j + 2)}.`, where: [i, j], next: 'Move or delete a point near the crossing so the line no longer cuts across itself.' };
  }
  if (Math.abs(ar) < scale * scale * 1e-12) return { ok: false, reason: 'The outline encloses no area (all points are in a line).', next: 'Move some points off the line.' };
  if (ar < 0) P.reverse();
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  return { ok: true, points: P, width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), area: Math.abs(ar), min: [Math.min(...xs), Math.min(...ys)], max: [Math.max(...xs), Math.max(...ys)] };
}

function distSeg(px, py, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L)) : 0; return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }

// Bowyer-Watson Delaunay on 2D points. Returns triangles as index triples (counter-clockwise).
function delaunay(pts) {
  const n = pts.length; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const d = Math.max(x1 - x0, y1 - y0) * 20 + 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, V = pts.concat([[cx - d, cy - d], [cx + d, cy - d], [cx, cy + d]]);
  const circ = (a, b, c) => { const ax = V[a][0], ay = V[a][1], bx = V[b][0], by = V[b][1], cx2 = V[c][0], cy2 = V[c][1], D = 2 * (ax * (by - cy2) + bx * (cy2 - ay) + cx2 * (ay - by)); if (!D) return { x: 0, y: 0, r2: Infinity }; const ux = ((ax * ax + ay * ay) * (by - cy2) + (bx * bx + by * by) * (cy2 - ay) + (cx2 * cx2 + cy2 * cy2) * (ay - by)) / D, uy = ((ax * ax + ay * ay) * (cx2 - bx) + (bx * bx + by * by) * (ax - cx2) + (cx2 * cx2 + cy2 * cy2) * (bx - ax)) / D; return { x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 }; };
  let T = [{ a: n, b: n + 1, c: n + 2, ...circ(n, n + 1, n + 2) }];
  // insert in a sweep order so the "bad triangle" scan stays short
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => pts[i][0] - pts[j][0] || pts[i][1] - pts[j][1]);
  for (const i of order) {
    const px = V[i][0], py = V[i][1], bad = [], keep = [];
    for (const t of T) ((px - t.x) ** 2 + (py - t.y) ** 2 < t.r2 * (1 - 1e-12) ? bad : keep).push(t);
    const edges = new Map(); for (const t of bad) for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = u < v ? u + '_' + v : v + '_' + u; edges.set(k, edges.has(k) ? null : [u, v]); }
    for (const e of edges.values()) if (e) { const t = { a: e[0], b: e[1], c: i, ...circ(e[0], e[1], i) }; keep.push(t); }
    T = keep;
  }
  const out = []; for (const t of T) { if (t.a >= n || t.b >= n || t.c >= n) continue; const A = pts[t.a], B = pts[t.b], C = pts[t.c]; const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); out.push(cr >= 0 ? [t.a, t.b, t.c] : [t.a, t.c, t.b]); }
  return out;
}

// Build the solid. opts: {mode, depth, roundness, bias, folds, detail, unit, flipY, closed}
// -> {ok, mesh:{pos,idx,mat}, triangles, vertices, outline, ms} or {ok:false, reason, next, where}
export function buildVolume(pts, o = {}) {
  const t0 = Date.now(), v = validatePath(pts, { closed: o.closed }); if (!v.ok) return v;
  const mode = o.mode === 'extrude' ? 'extrude' : 'rounded', unit = num(o.unit) ? o.unit : 1, detail = Math.max(0.02, Math.min(1, num(o.detail) ? o.detail : 1));
  const size = Math.max(v.width, v.height), depth = num(o.depth) && o.depth > 0 ? o.depth : size * 0.3, bias = Math.max(-1, Math.min(1, num(o.bias) ? o.bias : 0));
  const aF = depth * (0.5 + 0.5 * bias), aB = depth * (0.5 - 0.5 * bias);
  const inradius = (() => { let best = 0; const P = v.points; for (let k = 0; k < 400; k++) { const x = v.min[0] + (k * 0.6180339887 % 1) * v.width, y = v.min[1] + ((k * 0.7548776662) % 1) * v.height; if (!inPoly(P, x, y)) continue; let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, distSeg(x, y, P[i], P[(i + 1) % P.length])); best = Math.max(best, d); } return best || size * 0.1; })();
  const r = Math.min(num(o.roundness) && o.roundness > 0 ? o.roundness : Math.min(aF, aB, depth / 2) || depth / 2, inradius);   // the edge cannot be rounder than the shape is wide
  const target = num(o.target) ? Math.max(60, Math.round(o.target)) : Math.round(900 + 3600 * detail * detail), hb0 = Math.sqrt(v.area / target) * 1.25, per = (() => { let L = 0; for (let i = 0; i < v.points.length; i++) { const a = v.points[i], b = v.points[(i + 1) % v.points.length]; L += Math.hypot(a[0] - b[0], a[1] - b[1]); } return L; })();
  const hb = Math.max(hb0, per / (target * 0.5));
  // boundary: keep every original point, subdivide long edges
  const B = []; for (let i = 0; i < v.points.length; i++) { const a = v.points[i], b = v.points[(i + 1) % v.points.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / hb)); for (let s = 0; s < k; s++) B.push([a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k]); }
  const nb = B.length, folds = Array.isArray(o.folds) ? o.folds.filter(f => f && [f.x1, f.y1, f.x2, f.y2, f.depth].every(num)) : [];
  const distB = (x, y) => { let d = Infinity; for (let i = 0; i < nb; i++) d = Math.min(d, distSeg(x, y, B[i], B[(i + 1) % nb])); return d; };
  // interior samples: rings that follow the rounded edge, a coarse grid for the rest, and extra points along fold guides
  const extra = [], cell = hb * 0.5, hash = new Map(), key = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell);
  const near = (x, y, rad) => { const k = Math.ceil(rad / cell); const cx = Math.floor(x / cell), cy = Math.floor(y / cell); for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const l = hash.get((cx + i) + ',' + (cy + j)); if (l) for (const p of l) if (Math.hypot(p[0] - x, p[1] - y) < rad) return true; } return false; };
  const add = (x, y, rad) => { if (near(x, y, rad)) return false; const kk = key(x, y); (hash.get(kk) || hash.set(kk, []).get(kk)).push([x, y]); extra.push([x, y]); return true; };
  for (const p of B) { const kk = key(p[0], p[1]); (hash.get(kk) || hash.set(kk, []).get(kk)).push(p); }
  if (mode === 'rounded') {
    let prev = 0;
    for (let s = 1; s <= 5; s++) {
      const th = s / 5 * Math.PI / 2, d = r * (1 - Math.cos(th)), minGap = Math.max(hb * 0.6, (d - prev) * 0.8); prev = d;
      for (let i = 0; i < nb; i++) { const a = B[(i + nb - 1) % nb], b = B[(i + 1) % nb], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L, x = B[i][0] + nx * d, y = B[i][1] + ny * d; if (d < hb * 0.55) continue; if (!inPoly(v.points, x, y)) continue; if (Math.abs(distB(x, y) - d) > 0.2 * d) continue; add(x, y, minGap); }
    }
  }
  const gh = hb * 2.2;
  for (let y = v.min[1] + gh / 2; y < v.max[1]; y += gh) for (let x = v.min[0] + gh / 2; x < v.max[0]; x += gh) { if (!inPoly(v.points, x, y)) continue; const d = distB(x, y); if (d < hb * 0.8) continue; add(x, y, gh * 0.6); }
  for (const f of folds) { const L = Math.hypot(f.x2 - f.x1, f.y2 - f.y1), w = num(f.width) && f.width > 0 ? f.width : size * 0.04, k = Math.max(2, Math.ceil(L / (w * 0.6))); for (let s = 0; s <= k; s++) for (const off of [-1, -0.5, 0, 0.5, 1]) { const t = s / k, nx = -(f.y2 - f.y1) / (L || 1), ny = (f.x2 - f.x1) / (L || 1), x = f.x1 + (f.x2 - f.x1) * t + nx * off * w, y = f.y1 + (f.y2 - f.y1) * t + ny * off * w; if (inPoly(v.points, x, y) && distB(x, y) > hb * 0.8) add(x, y, w * 0.2); } }
  // triangulate; split any outline segment the triangulation lost until it is conforming
  let P = B.concat(extra), tris = null, nbNow = nb, outline = B.map((_, i) => i);
  for (let pass = 0; pass < 14; pass++) {
    tris = delaunay(P);
    const have = new Set(); for (const t of tris) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) have.add(a < b ? a + '_' + b : b + '_' + a);
    const missing = []; for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; if (!have.has(a < b ? a + '_' + b : b + '_' + a)) missing.push(i); }
    if (!missing.length) break;
    if (pass === 13 || P.length > 14000) return { ok: false, reason: 'The outline is too sharp or too thin in places to build a smooth volume.', next: 'Smooth the outline near sharp spikes and narrow necks, or lower the detail, then try again.', where: missing.slice(0, 5) };
    const ins = [], at = new Set(missing); const nextOutline = [];
    for (let i = 0; i < outline.length; i++) { nextOutline.push(outline[i]); if (at.has(i)) { const a = P[outline[i]], b = P[outline[(i + 1) % outline.length]]; P.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); nextOutline.push(P.length - 1); ins.push(P.length - 1); } }
    outline = nextOutline;
  }
  const keep = tris.filter(t => { const cx = (P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3, cy = (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3; return inPoly(v.points, cx, cy); });
  const onB = new Set(outline), dist = P.map((p, i) => onB.has(i) ? 0 : distB(p[0], p[1]));
  const prof = d => mode === 'extrude' ? 1 : (d >= r ? 1 : Math.sqrt(Math.max(0, 1 - ((1 - d / r) ** 2))));
  const fz = (x, y) => { let s = 0; for (const f of folds) { const dx = f.x2 - f.x1, dy = f.y2 - f.y1, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - f.x1) * dx + (y - f.y1) * dy) / L2)), d = Math.hypot(x - f.x1 - t * dx, y - f.y1 - t * dy), w = num(f.width) && f.width > 0 ? f.width : size * 0.04, win = Math.sin(Math.PI * t) ** 0.5; s += f.depth * Math.exp(-((d / w) ** 2)) * win; } return s; };
  const eps = depth * 0.004;   // the rounded edge ends in a hair-thin wall, so a thin neck can never pinch front and back into one edge
  const zF = i => { const p = P[i]; return eps + aF * prof(dist[i]) + (onB.has(i) ? 0 : fz(p[0], p[1])); }, zB = i => { const p = P[i]; return -eps - (aB * prof(dist[i])) - (onB.has(i) ? 0 : (folds.some(f => f.both) ? fz(p[0], p[1]) : 0)); };
  // vertices: front copy of every point, back copy of every inner point (outline points are shared in rounded mode, doubled in extrude mode)
  const pos = [], F = new Map(), Bk = new Map(), vtx = (x, y, z) => { pos.push(x * unit, (o.flipY ? -y : y) * unit, z * unit); return pos.length / 3 - 1; };
  for (let i = 0; i < P.length; i++) { F.set(i, vtx(P[i][0], P[i][1], zF(i))); Bk.set(i, vtx(P[i][0], P[i][1], zB(i))); }
  const idx = [];
  for (const t of keep) { idx.push(F.get(t[0]), F.get(t[1]), F.get(t[2])); idx.push(Bk.get(t[0]), Bk.get(t[2]), Bk.get(t[1])); }
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; idx.push(F.get(a), Bk.get(a), Bk.get(b), F.get(a), Bk.get(b), F.get(b)); }
  let mesh = { pos: Float64Array.from(pos), idx: Uint32Array.from(idx), mat: new Uint16Array(idx.length / 3) };
  mesh = G.orient(mesh);
  const a = G.analyze(mesh);
  return { ok: true, mesh, triangles: idx.length / 3, vertices: pos.length / 3, watertight: a.watertight, openEdges: a.boundaryEdges, outlinePoints: outline.length, radius: r, depth, mode, ms: Date.now() - t0, outline: v };
}

// The script an object made from a path is built from. People can read and edit it; the panel's sliders rewrite the numbers.
const r4 = v => +(+v).toFixed(4);
const ident = n => String(n || 'body').replace(/[^A-Za-z0-9_]/g, '_').replace(/^([0-9])/, 'p_$1').replace(/^_+/, '') || 'body';
const str = v => JSON.stringify(String(v));
// An insert that mirrors another one follows it: same shape, mode and size, reflected about the body's axis. Editing the source moves both.
export function effectiveInsert(spec, ins, depth = 0) {
  if (!ins.mirrorOf && ins.parent && ins.parent !== 'cloth' && depth <= 4) {   // a child's position is an offset from its parent, so it moves with it
    const par = (spec.inserts || []).find(x => x.id === ins.parent);
    if (par) { const pe = effectiveInsert(spec, par, depth + 1); return { ...ins, at: [pe.at[0] + ins.at[0] * (pe.flip ? -1 : 1), pe.at[1] + ins.at[1]], rot: (ins.rot || 0), flip: ins.flip };}
  }
  if (!ins.mirrorOf || depth > 4) return ins;
  const src = (spec.inserts || []).find(x => x.id === ins.mirrorOf); if (!src) return ins;
  const e = effectiveInsert(spec, src, depth + 1), axis = spec.axis != null ? spec.axis : (() => { const xs = spec.pts.map(p => p[0]); return (Math.min(...xs) + Math.max(...xs)) / 2; })();
  return { ...e, id: ins.id, name: ins.name, mirrorOf: ins.mirrorOf, parent: ins.parent, at: [2 * axis - e.at[0], e.at[1]], flip: !e.flip, rot: -(e.rot || 0), color: ins.color || e.color };
}
export function suspendedIds(all) {
  const held = new Set(all.filter(i => i.suspended).map(i => i.id));
  for (let ch = true; ch;) { ch = false; for (const i of all) if (!held.has(i.id) && (held.has(i.parent) || held.has(i.mirrorOf))) { held.add(i.id); ch = true; } }
  return held;
}
export function volumeScript(spec, detail = 1) {
  const pts = spec.pts.map(p => [r4(p[0]), r4(p[1])]), f = (spec.folds || []).map(q => [r4(q.x1), r4(q.y1), r4(q.x2), r4(q.y2), r4(q.depth), r4(q.width || 0.06)]);
  const call = `outline_volume(${JSON.stringify(pts)}, depth=${r4(spec.depth)}, roundness=${r4(spec.roundness)}, bias=${r4(spec.bias)}, mode="${spec.mode}", detail=${r4(detail)}${f.length ? ', folds=' + JSON.stringify(f) : ''})`;
  const all = spec.inserts || [], held = suspendedIds(all);   // an insert that no longer fits is held out of the build (and what hangs on it) until the user fixes it
  const ins = all.filter(i => !held.has(i.id)).map(i => effectiveInsert(spec, i));
  if (!ins.length) return `# made from a closed path: ${spec.pts.length} points, ${spec.mode}\n${ident(spec.name)} = ${call}${spec.color ? ` | mat("cloth", ${str(spec.color)})` : ''}\n`;
  const ids = ins.map(i => ident(i.id)), byId = Object.fromEntries(ins.map((i, k) => [i.id, k]));
  const rootOf = i => { let c = i, g = 0; while (c.parent && c.parent !== 'cloth' && byId[c.parent] != null && g++ < 8) c = ins[byId[c.parent]]; return c; };
  const kids = new Map(); for (const i of ins) { const r = rootOf(i); if (r.id !== i.id) (kids.get(r.id) || kids.set(r.id, []).get(r.id)).push(i.id); }
  const pathOf = i => { const r = rootOf(i); return kids.has(r.id) ? `${ident(r.id)}_unit.${ident(i.id)}` : ident(i.id); };
  const L = [`# made from a closed path: ${spec.pts.length} points, ${spec.mode}, ${ins.length} insert${ins.length === 1 ? '' : 's'} placed on its surface`, `assembly ${ident(spec.name)}_body()`, `  cloth = ${call}${spec.color ? ` | mat("cloth", ${str(spec.color)})` : ''}`];
  for (const i of ins) {
    const parent = i.parent && i.parent !== 'cloth' && byId[i.parent] != null ? ident(i.parent) : 'cloth', args = [`${parent}`, str(i.svg ? 'circle' : i.shape || 'circle'), `at=[${r4(i.at[0])}, ${r4(i.at[1])}]`, `size=${r4(i.size)}`, `mode=${str(i.mode || 'conform')}`];
    if (i.aspect && i.aspect !== 1) args.push(`aspect=${r4(i.aspect)}`); if (i.rot) args.push(`rot=${r4(i.rot)}`); if (i.flip) args.push('flip=true'); if (i.mode === 'raise' || i.mode === 'conform') args.push(`height=${r4(i.height || i.size * 0.06)}`); if (i.mode === 'inset') args.push(`depth=${r4(i.depth || i.size * 0.12)}`);
    if (i.svg) args.push(`svg=${str(i.svg)}`); if (i.face === 'back') args.push('face="back"'); args.push(`label=${str(i.name || i.id)}`);
    L.push(`  ${ident(i.id)} = place_on(${args.join(', ')})${i.color ? ` | mat(${str(ident(i.id))}, ${str(i.color)})` : ''}`);
  }
  for (const [r, list] of kids) L.push(`  ${ident(r)}_unit = group(${[r, ...list].map(ident).join(', ')})`);
  for (const i of ins) {
    const parentIns = i.parent && i.parent !== 'cloth' && byId[i.parent] != null ? ins[byId[i.parent]] : null, other = parentIns ? pathOf(parentIns) : 'cloth', me = pathOf(i);
    L.push(`  ${i.mode === 'inset' ? 'inset_in' : i.mode === 'raise' ? 'fixed_to' : 'layered'}(${str(me)}, ${str(other)})`);
  }
  L.push('end', `${ident(spec.name)} = ${ident(spec.name)}_body()`);
  return L.join('\n') + '\n';
}
// A first spec for a path: depth a third of the size, edges a quarter of the depth, no folds.
export function defaultSpec(points, name = 'body') {
  const v = validatePath(points); const size = v.ok ? Math.max(v.width, v.height) : 1;
  return { name, pts: (v.ok ? v.points : points).map(p => [p[0], p[1]]), mode: 'rounded', depth: r4(size * 0.3), roundness: r4(size * 0.1), bias: 0, folds: [] };
}
