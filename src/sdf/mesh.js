/* Surface nets mesher for SDF fields. Pure JS, no dependencies, deterministic (no random, no time).
   mesh(field, bounds, opts) -> {positions, indices, normals, uvs, mats, groups, stats}
   `field(x,y,z)` returns a signed distance (negative inside); `opts.matAt(x,y,z)` optionally returns a material index.
   bakeRecipe(recipe) compiles an SDF recipe and meshes it with the recipe's own resolution, bounds and crease angle. */
import { normalize, compile, boundsOf, gradient, lipschitz, LIMITS, SdfError } from './eval.js';

export class LimitError extends SdfError { constructor(limit, max, msg) { super(msg); this.limit = limit; this.max = max; } }

/* FNV-1a over the bytes of the output, so "same recipe -> same mesh" is a one-line check */
export function hashMesh(m) {
  let h = 2166136261;
  for (const a of [m.positions, m.indices]) { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/* corner -> cell edge table for naive surface nets */
const CORNER = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

export function mesh(field, bounds, opts = {}) {
  const res = Math.max(LIMITS.minRes, Math.min(LIMITS.res, Math.floor(opts.res || 48)));
  const maxVerts = opts.maxVertices || LIMITS.vertices;
  const crease = opts.crease == null ? 40 : opts.crease, matAt = opts.matAt || null, refine = opts.refine == null ? 1 : opts.refine;
  const pad = 2;
  const ext = [bounds[3] - bounds[0], bounds[4] - bounds[1], bounds[5] - bounds[2]], longest = Math.max(ext[0], ext[1], ext[2]);
  const h = longest / res;
  const n = ext.map(e => Math.max(1, Math.ceil(e / h)) + 2 * pad);
  const o = [bounds[0] - pad * h, bounds[1] - pad * h, bounds[2] - pad * h];
  const cd = [n[0] + 1, n[1] + 1, n[2] + 1], samples = cd[0] * cd[1] * cd[2];
  if (samples > LIMITS.samples) throw new LimitError('samples', LIMITS.samples, `This resolution needs ${samples.toLocaleString()} samples (limit ${LIMITS.samples.toLocaleString()}). Lower the resolution or the size.`);
  const D = new Float32Array(samples), exact = new Uint8Array(samples), Lp = Math.max(1, opts.lipschitz || 1), B = 4;
  /* sample in blocks: where the field at a block's centre is further from the surface than the block is big, the whole block has one sign
     and costs one evaluation. Only blocks near the surface are sampled for real, and corners that matter are made exact below. */
  for (let bz = 0; bz < cd[2]; bz += B) for (let by = 0; by < cd[1]; by += B) for (let bx = 0; bx < cd[0]; bx += B) {
    const ex = Math.min(bx + B, cd[0]), ey = Math.min(by + B, cd[1]), ez = Math.min(bz + B, cd[2]);
    const dc = field(o[0] + (bx + ex - 1) / 2 * h, o[1] + (by + ey - 1) / 2 * h, o[2] + (bz + ez - 1) / 2 * h), half = 0.5 * h * Math.hypot(ex - bx - 1, ey - by - 1, ez - bz - 1);
    const far = Math.abs(dc) > Lp * half + 1e-9;
    for (let z = bz; z < ez; z++) for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
      const i = x + cd[0] * (y + cd[1] * z);
      if (far) D[i] = dc; else { D[i] = field(o[0] + x * h, o[1] + y * h, o[2] + z * h); exact[i] = 1; }
    }
  }
  const sidx = (x, y, z) => x + cd[0] * (y + cd[1] * z);
  const cell = new Int32Array(n[0] * n[1] * n[2]).fill(-1), cidx = (x, y, z) => x + n[0] * (y + n[1] * z);
  const pos = [], cellOf = [];
  const c8 = new Float32Array(8);
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { const v = D[sidx(x + CORNER[c][0], y + CORNER[c][1], z + CORNER[c][2])]; c8[c] = v; if (v < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    for (let c = 0; c < 8; c++) { const X = x + CORNER[c][0], Y = y + CORNER[c][1], Z = z + CORNER[c][2], i = sidx(X, Y, Z); if (!exact[i]) { D[i] = field(o[0] + X * h, o[1] + Y * h, o[2] + Z * h); exact[i] = 1; c8[c] = D[i]; } }
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [a, b] of EDGES) {
      const va = c8[a], vb = c8[b]; if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb), A = CORNER[a], B = CORNER[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; cnt++;
    }
    cell[cidx(x, y, z)] = pos.length / 3; cellOf.push(x, y, z);
    pos.push(o[0] + (x + sx / cnt) * h, o[1] + (y + sy / cnt) * h, o[2] + (z + sz / cnt) * h);
    if (pos.length / 3 > maxVerts) throw new LimitError('vertices', maxVerts, `The model has more than ${maxVerts.toLocaleString()} vertices. Lower the resolution.`);
  }
  /* refine: one Newton step toward the true surface sharpens corners that averaging rounds off */
  const P = Float32Array.from(pos);
  for (let step = 0; step < refine; step++) for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2], d = field(x, y, z), g = gradient(field, x, y, z, h * 0.25);
    const m = Math.min(Math.abs(d), h * 0.75) * Math.sign(d), c = (i / 3) * 3, e = h * 0.02; // keep the vertex inside its own cell so neighbours never merge
    const mv = (a, g1, lo) => Math.min(lo + (cellOf[c + a] + 1) * h - e, Math.max(lo + cellOf[c + a] * h + e, g1));
    P[i] = mv(0, x - g[0] * m, o[0]); P[i + 1] = mv(1, y - g[1] * m, o[1]); P[i + 2] = mv(2, z - g[2] * m, o[2]);
  }
  /* quads: one per grid edge that crosses the surface, from the four cells that share the edge */
  const tris = [];
  for (let z = 0; z <= n[2]; z++) for (let y = 0; y <= n[1]; y++) for (let x = 0; x <= n[0]; x++) {
    const here = D[sidx(x, y, z)] < 0, p = [x, y, z];
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, v = (a + 2) % 3;
      if (p[a] >= n[a] || p[u] < 1 || p[v] < 1 || p[u] >= n[u] || p[v] >= n[v]) continue;
      const q = [x, y, z]; q[a]++;
      if (here === (D[sidx(q[0], q[1], q[2])] < 0)) continue;
      const c = [p.slice(), p.slice(), p.slice(), p.slice()];
      c[0][u]--; c[0][v]--; c[1][v]--; c[3][u]--; // (u-1,v-1) (u,v-1) (u,v) (u-1,v)
      const id = c.map(cc => cell[cidx(cc[0], cc[1], cc[2])]);
      if (id[0] < 0 || id[1] < 0 || id[2] < 0 || id[3] < 0) continue;
      const flip = here ? 0 : 1, w = flip ? [id[0], id[3], id[2], id[1]] : id;
      // the shorter diagonal gives fewer slivers
      const d = (i, j) => { const A = w[i] * 3, B = w[j] * 3; return (P[A] - P[B]) ** 2 + (P[A + 1] - P[B + 1]) ** 2 + (P[A + 2] - P[B + 2]) ** 2; };
      if (d(0, 2) <= d(1, 3)) tris.push(w[0], w[1], w[2], w[0], w[2], w[3]); else tris.push(w[0], w[1], w[3], w[1], w[2], w[3]);
    }
  }
  const nv = P.length / 3;
  if (!nv || !tris.length) return { positions: new Float32Array(0), indices: new Uint32Array(0), normals: new Float32Array(0), uvs: new Float32Array(0), mats: new Uint8Array(0), groups: [], stats: { vertices: 0, triangles: 0, samples, cell: h, res, hash: '00000000' } };
  /* face normals (area weighted) */
  const fn = new Float32Array(tris.length);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    fn[t] = uy * vz - uz * vy; fn[t + 1] = uz * vx - ux * vz; fn[t + 2] = ux * vy - uy * vx;
  }
  /* creased vertices: faces around a vertex fall into groups whose normals are within the crease angle; each group becomes a vertex */
  const cosC = Math.cos(crease * Math.PI / 180), inc = new Array(nv); for (let i = 0; i < nv; i++) inc[i] = [];
  for (let t = 0; t < tris.length; t += 3) for (let c = 0; c < 3; c++) inc[tris[t + c]].push(t);
  const outPos = [], outNrm = [], outIdx = new Uint32Array(tris.length), remap = new Map();
  const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  for (let v = 0; v < nv; v++) {
    const faces = inc[v], groups = [];
    if (crease >= 180) groups.push({ faces, s: [0, 0, 0] });
    else for (const f of faces) {
      const nf = unit(fn[f], fn[f + 1], fn[f + 2]); let g = groups.find(q => q.r[0] * nf[0] + q.r[1] * nf[1] + q.r[2] * nf[2] >= cosC);
      if (!g) { g = { faces: [], s: [0, 0, 0], r: nf }; groups.push(g); } g.faces.push(f);
    }
    for (const g of groups) {
      const id = outPos.length / 3; outPos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
      let nx, ny, nz;
      if (crease >= 180) [nx, ny, nz] = gradient(field, P[v * 3], P[v * 3 + 1], P[v * 3 + 2], h * 0.25);
      else { nx = ny = nz = 0; for (const f of g.faces) { nx += fn[f]; ny += fn[f + 1]; nz += fn[f + 2]; } [nx, ny, nz] = unit(nx, ny, nz); }
      outNrm.push(nx, ny, nz);
      for (const f of g.faces) { const c = tris[f] === v ? 0 : tris[f + 1] === v ? 1 : 2; remap.set(f + c, id); }
    }
  }
  for (let i = 0; i < tris.length; i++) outIdx[i] = remap.get(i);
  const positions = Float32Array.from(outPos), normals = Float32Array.from(outNrm), count = positions.length / 3;
  if (count > maxVerts) throw new LimitError('vertices', maxVerts, `The model has more than ${maxVerts.toLocaleString()} vertices after creasing. Lower the resolution or raise the crease angle.`);
  /* material per vertex, then triangles sorted into one group per material */
  const mats = new Uint8Array(count);
  if (matAt) for (let i = 0; i < count; i++) mats[i] = matAt(positions[i * 3] - normals[i * 3] * h * 0.5, positions[i * 3 + 1] - normals[i * 3 + 1] * h * 0.5, positions[i * 3 + 2] - normals[i * 3 + 2] * h * 0.5);
  const triMat = i => mats[outIdx[i * 3]], nt = outIdx.length / 3, order = Array.from({ length: nt }, (_, i) => i).sort((a, b) => triMat(a) - triMat(b) || a - b);
  const sorted = new Uint32Array(outIdx.length), groups = [];
  order.forEach((t, i) => { sorted[i * 3] = outIdx[t * 3]; sorted[i * 3 + 1] = outIdx[t * 3 + 1]; sorted[i * 3 + 2] = outIdx[t * 3 + 2]; const m = triMat(t); const g = groups[groups.length - 1]; if (g && g.mat === m) g.count += 3; else groups.push({ mat: m, start: i * 3, count: 3 }); });
  /* triplanar fallback UVs: project along the dominant axis of the vertex normal (metres, so textures keep their scale) */
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const ax = Math.abs(normals[i * 3]), ay = Math.abs(normals[i * 3 + 1]), az = Math.abs(normals[i * 3 + 2]), x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
    if (ax >= ay && ax >= az) { uvs[i * 2] = z; uvs[i * 2 + 1] = y; } else if (ay >= az) { uvs[i * 2] = x; uvs[i * 2 + 1] = z; } else { uvs[i * 2] = x; uvs[i * 2 + 1] = y; }
  }
  const out = { positions, indices: sorted, normals, uvs, mats, groups, stats: { vertices: count, triangles: nt, samples, cell: h, res } };
  out.stats.hash = hashMesh(out);
  return out;
}

/* bake a recipe: normalize, compile, mesh. Returns the mesh plus the normalized recipe. */
export function bakeRecipe(recipe, over = {}) {
  const rec = normalize(recipe), b = boundsOf(rec);
  /* a shell thinner than about a cell and a half tears into holes (the grid cannot see it), so thin shells are thickened to that floor and reported */
  const cell = b ? Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / Math.max(LIMITS.minRes, Math.min(LIMITS.res, Math.floor(over.res || rec.res))) : 0, minShell = cell * 1.6;
  const fn = compile(rec, { minShell });
  if (!b) return { ...mesh(() => 1, [-1, -1, -1, 1, 1, 1], { res: LIMITS.minRes }), recipe: rec, empty: true };
  const m = mesh(fn.dist, b, { res: over.res || rec.res, crease: over.crease != null ? over.crease : rec.crease, matAt: rec.tree && hasMaterials(rec.tree) ? fn.matAt : null, lipschitz: lipschitz(rec), maxVertices: over.maxVertices, refine: over.refine });
  m.stats.thickened = thinShells(rec.tree, minShell).map(t => ({ node: t.name, shell: t.shell, to: +minShell.toFixed(4) }));
  return { ...m, recipe: rec, bounds: b };
}
const thinShells = (n, min, path = [], out = []) => { if (n.shell && n.shell < min) out.push({ name: n.name || n.t + ' ' + path.join('.'), shell: n.shell }); (n.children || []).forEach((c, i) => thinShells(c, min, path.concat(i), out)); return out; };
const hasMaterials = n => n.mat != null || (n.children && n.children.some(hasMaterials));

/* volume of an indexed mesh (positive when the triangles face outward); used by tests and the watertight check */
export function volumeOf(m) {
  let v = 0; const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; v += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6; }
  return v;
}
/* watertight: every undirected edge (by welded position) is shared by exactly two triangles, once in each direction */
export function isWatertight(m) {
  const key = i => { const p = m.positions; return Math.round(p[i * 3] * 1e4) + ',' + Math.round(p[i * 3 + 1] * 1e4) + ',' + Math.round(p[i * 3 + 2] * 1e4); };
  const ids = new Map(), id = i => { const k = key(i); let v = ids.get(k); if (v == null) { v = ids.size; ids.set(k, v); } return v; };
  const e = new Map(); let bad = 0;
  for (let t = 0; t < m.indices.length; t += 3) for (let c = 0; c < 3; c++) {
    const a = id(m.indices[t + c]), b = id(m.indices[t + (c + 1) % 3]); if (a === b) continue;
    const k = a < b ? a + '_' + b : b + '_' + a, dir = a < b ? 1 : -1, cur = e.get(k) || [0, 0]; cur[dir === 1 ? 0 : 1]++; e.set(k, cur);
  }
  for (const [, [f, r]] of e) if (f !== 1 || r !== 1) bad++;
  return { watertight: bad === 0, badEdges: bad, edges: e.size };
}
