// n0ise modeling kit, layer 1: vector maths and the indexed triangle mesh every other module shares.
// Pure data (typed arrays), no three.js, so it runs in node tests and in the page alike.
//
//   mesh = { pos: Float64Array (x,y,z per vertex), idx: Uint32Array (3 per triangle, counter-clockwise seen from outside), mat: Uint16Array (one material index per triangle) }
//
// cleanSoup() is the one place that turns a pile of triangles into a tidy mesh: it welds close vertices, repairs T-junctions that cutting leaves behind and
// drops degenerate or doubled triangles. analyze() then answers "is it watertight" without any guessing.

export const EPS = 1e-8;
const TT = 1.5;   // how far off an edge a vertex may sit and still count as lying on it, in welding tolerances
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a); return l > 1e-300 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; };
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const rad = d => d * Math.PI / 180;

// ---- 4x4 column-major matrices (same layout as three.js) ----
export const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function matMul(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
export const matTranslate = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const matScale = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export function matRotate(axis, deg) {
  const a = rad(deg), c = Math.cos(a), s = Math.sin(a);
  if (axis === 'x') return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  if (axis === 'y') return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}
export function matRotateAround(k, deg) {   // rotation about an arbitrary unit axis (Rodrigues)
  const [x, y, z] = norm(k), a = rad(deg), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
}
export const xform = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const matDet3 = m => m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);

// ---- mesh basics ----
export const emptyMesh = () => ({ pos: new Float64Array(0), idx: new Uint32Array(0), mat: new Uint16Array(0) });
export const vtx = (m, i) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
export const triCount = m => m.idx.length / 3;
export function bbox(m) {
  if (!m.pos.length) return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0], center: [0, 0, 0] };
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { const v = m.pos[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
  return { min: mn, max: mx, size: sub(mx, mn), center: mul(add(mn, mx), 0.5) };
}
export function transformMesh(m, mat) {
  const pos = new Float64Array(m.pos.length); for (let i = 0; i < m.pos.length; i += 3) { const p = xform(mat, [m.pos[i], m.pos[i + 1], m.pos[i + 2]]); pos[i] = p[0]; pos[i + 1] = p[1]; pos[i + 2] = p[2]; }
  let idx = m.idx;
  if (matDet3(mat) < 0) { idx = new Uint32Array(m.idx); for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }   // mirrors flip the winding
  return { pos, idx, mat: m.mat, ...(m.normalPolicy ? { normalPolicy:m.normalPolicy } : {}) };
}
export function mergeMeshes(list) {
  let nv = 0, nt = 0; for (const m of list) { nv += m.pos.length; nt += m.idx.length; }
  const pos = new Float64Array(nv), idx = new Uint32Array(nt), mat = new Uint16Array(nt / 3); let vo = 0, io = 0, mo = 0;
  for (const m of list) { pos.set(m.pos, vo); for (let i = 0; i < m.idx.length; i++) idx[io + i] = m.idx[i] + vo / 3; mat.set(m.mat, mo); vo += m.pos.length; io += m.idx.length; mo += m.mat.length; }
  // Preserve an authored shading policy for repeated/grouped copies using
  // the same policy; mixed inputs are a new mesh requiring a final policy.
  const p=list[0]?.normalPolicy,keep=p&&list.every(m=>m.normalPolicy?.weight===p.weight&&m.normalPolicy.crease===p.crease&&m.normalPolicy.materialSeams===p.materialSeams);
  return { pos, idx, mat, ...(keep ? {normalPolicy:p} : {}) };
}
export function flipMesh(m) { const idx = new Uint32Array(m.idx); for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } return { pos: m.pos, idx, mat: m.mat, ...(m.normalPolicy ? {normalPolicy:m.normalPolicy} : {}) }; }
export function setMaterial(m, mi, only) { const mat = new Uint16Array(m.mat.length); for (let i = 0; i < mat.length; i++) mat[i] = (!only || only.has(i)) ? mi : m.mat[i]; return { pos: m.pos, idx: m.idx, mat, ...(m.normalPolicy ? {normalPolicy:m.normalPolicy} : {}) }; }
export function triNormal(m, t, unit = true) { const a = vtx(m, m.idx[t * 3]), b = vtx(m, m.idx[t * 3 + 1]), c = vtx(m, m.idx[t * 3 + 2]); const n = cross(sub(b, a), sub(c, a)); return unit ? norm(n) : n; }
export function area(m) { let s = 0; for (let t = 0; t < triCount(m); t++) s += len(triNormal(m, t, false)) / 2; return s; }
export function volume(m) {   // signed; positive for a closed mesh wound counter-clockwise outside
  let s = 0; for (let t = 0; t < triCount(m); t++) { const a = vtx(m, m.idx[t * 3]), b = vtx(m, m.idx[t * 3 + 1]), c = vtx(m, m.idx[t * 3 + 2]); s += dot(a, cross(b, c)) / 6; } return s;
}

// ---- cleaning: soup -> mesh ----
// soup = { p: number[] (9 per triangle), m: number[] (material per triangle) }
export function cleanSoup(soup, tol = EPS) {
  const nT = soup.m.length, cell = tol * 8, grid = new Map(), pos = [];
  const hk = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) | 0;
  function vid(x, y, z) {
    const ci = Math.floor(x / cell), cj = Math.floor(y / cell), ck = Math.floor(z / cell);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) {
      const l = grid.get(hk(ci + di, cj + dj, ck + dk)); if (!l) continue;
      for (const id of l) if (Math.abs(pos[id * 3] - x) <= tol && Math.abs(pos[id * 3 + 1] - y) <= tol && Math.abs(pos[id * 3 + 2] - z) <= tol) return id;
    }
    const id = pos.length / 3; pos.push(x, y, z); const k = hk(ci, cj, ck); const l = grid.get(k); if (l) l.push(id); else grid.set(k, [id]); return id;
  }
  let tris = []; // [a,b,c,mat]
  for (let t = 0; t < nT; t++) { const p = soup.p, o = t * 9; const a = vid(p[o], p[o + 1], p[o + 2]), b = vid(p[o + 3], p[o + 4], p[o + 5]), c = vid(p[o + 6], p[o + 7], p[o + 8]); if (a !== b && b !== c && a !== c) tris.push([a, b, c, soup.m[t]]); }
  for (let pass = 0; pass < 6; pass++) {
    const n0 = tris.length, before = JSON.stringify([tris.length, pos.length]);
    tris = dropDegenerate(tris, pos, tol);
    tris = fixTJunctions(tris, pos, tol);
    tris = dropDegenerate(tris, pos, tol);
    tris = dropDoubles(tris);
    if (JSON.stringify([tris.length, pos.length]) === before && tris.length === n0) break;
  }
  // compact: only vertices still in use
  const remap = new Int32Array(pos.length / 3).fill(-1), P = []; let n = 0;
  const idx = new Uint32Array(tris.length * 3), mat = new Uint16Array(tris.length);
  tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = t[k]; if (remap[v] < 0) { remap[v] = n++; P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } idx[i * 3 + k] = remap[v]; } mat[i] = t[3]; });
  return { pos: Float64Array.from(P), idx, mat };
}
function dropDegenerate(tris, pos, tol) {
  return tris.filter(([a, b, c]) => {
    if (a === b || b === c || a === c) return false;
    const A = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], B = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]], C = [pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]];
    const n = len(cross(sub(B, A), sub(C, A))), lmax = Math.max(dist(A, B), dist(B, C), dist(C, A));
    return lmax > 0 && n / lmax > tol * 1.5;     // smallest altitude must exceed the weld tolerance, otherwise it is a sliver on a line
  });
}
function dropDoubles(tris) {
  const seen = new Map(), out = [];
  for (const t of tris) {
    const s = [t[0], t[1], t[2]].sort((a, b) => a - b), key = s[0] + ',' + s[1] + ',' + s[2];
    // orientation: parity of the permutation that sorts it
    const flip = ((t[0] === s[0] && t[1] === s[1]) || (t[1] === s[0] && t[2] === s[1]) || (t[2] === s[0] && t[0] === s[1])) ? 1 : -1;
    const e = seen.get(key);
    if (!e) { seen.set(key, { flip, i: out.length }); out.push(t); }
    else if (e.flip === flip) { /* exact duplicate: keep one */ }
    else { out[e.i] = null; seen.set(key, { flip: 0, i: -1 }); }   // a sheet facing both ways is interior: drop both
  }
  return out.filter(Boolean);
}
function fixTJunctions(tris, pos, tol) {
  const nv = pos.length / 3; if (!nv) return tris;
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { if (pos[i + k] < mn[k]) mn[k] = pos[i + k]; if (pos[i + k] > mx[k]) mx[k] = pos[i + k]; }
  const sx = mx[0] - mn[0], sy = mx[1] - mn[1], sz = mx[2] - mn[2], surf = Math.max(2 * (sx * sy + sy * sz + sx * sz), 1e-12), h = Math.max(Math.sqrt(surf / nv) * 1.5, Math.max(sx, sy, sz) / 256, 1e-6);
  const grid = new Map(), key = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) | 0;
  for (let v = 0; v < nv; v++) { const k = key(Math.floor(pos[v * 3] / h), Math.floor(pos[v * 3 + 1] / h), Math.floor(pos[v * 3 + 2] / h)); const l = grid.get(k); if (l) l.push(v); else grid.set(k, [v]); }
  const ttol = tol * TT, tol2 = tol * tol;
  function findOn(a, b) {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2], bx = pos[b * 3], by = pos[b * 3 + 1], bz = pos[b * 3 + 2], dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz; if (L2 < 1e-24) return -1;
    const lx = Math.min(ax, bx) - ttol, ly = Math.min(ay, by) - ttol, lz = Math.min(az, bz) - ttol, hx = Math.max(ax, bx) + ttol, hy = Math.max(ay, by) + ttol, hz = Math.max(az, bz) + ttol;
    const i0 = Math.floor(lx / h), i1 = Math.floor(hx / h), j0 = Math.floor(ly / h), j1 = Math.floor(hy / h), k0 = Math.floor(lz / h), k1 = Math.floor(hz / h);
    const cells = (i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1); let best = -1, bt = 0;
    const test = v => {
      if (v === a || v === b) return; const px = pos[v * 3], py = pos[v * 3 + 1], pz = pos[v * 3 + 2];
      if (px < lx || px > hx || py < ly || py > hy || pz < lz || pz > hz) return;
      const t = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / L2; if (t <= 0 || t >= 1) return;
      const qx = ax + dx * t - px, qy = ay + dy * t - py, qz = az + dz * t - pz; if (qx * qx + qy * qy + qz * qz > ttol * ttol) return;
      const ea = (px - ax) ** 2 + (py - ay) ** 2 + (pz - az) ** 2, eb = (px - bx) ** 2 + (py - by) ** 2 + (pz - bz) ** 2; if (ea <= tol2 || eb <= tol2) return;
      if (best < 0 || Math.abs(t - 0.5) < Math.abs(bt - 0.5)) { best = v; bt = t; }
    };
    if (cells > 64) {   // a long edge: visit only the cells it passes through (grid walk), plus a neighbour when it runs along a cell wall
      let i = Math.floor(ax / h), j = Math.floor(ay / h), k = Math.floor(az / h); const ei = Math.floor(bx / h), ej = Math.floor(by / h), ek = Math.floor(bz / h);
      const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, sk = dz > 0 ? 1 : -1;
      const nxt = (c, s2, o, d) => d === 0 ? Infinity : ((s2 > 0 ? (c + 1) * h : c * h) - o) / d;
      let tx = nxt(i, si, ax, dx), ty = nxt(j, sj, ay, dy), tz = nxt(k, sk, az, dz); const ddx = dx === 0 ? Infinity : Math.abs(h / dx), ddy = dy === 0 ? Infinity : Math.abs(h / dy), ddz = dz === 0 ? Infinity : Math.abs(h / dz);
      for (let step = 0; step < 100000; step++) {
        for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) for (let c2 = -1; c2 <= 1; c2++) { const l = grid.get(key(i + a2, j + b2, k + c2)); if (l) for (let q = 0; q < l.length; q++) test(l[q]); }
        if (i === ei && j === ej && k === ek) break;
        if (tx <= ty && tx <= tz) { i += si; tx += ddx; } else if (ty <= tz) { j += sj; ty += ddy; } else { k += sk; tz += ddz; }
      }
      return best;
    }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const l = grid.get(key(i, j, k)); if (l) for (let q = 0; q < l.length; q++) test(l[q]); }
    return best;
  }
  const out = [], stack = tris.slice().reverse(), maxIter = tris.length * 12 + 2000; let guard = 0;
  while (stack.length) {
    const t = stack.pop(), [a, b, c, m] = t; if (++guard > maxIter) { out.push(t); continue; }
    let m1 = findOn(a, b);
    if (m1 >= 0) { stack.push([m1, b, c, m], [a, m1, c, m]); continue; }
    m1 = findOn(b, c); if (m1 >= 0) { stack.push([a, m1, c, m], [a, b, m1, m]); continue; }
    m1 = findOn(c, a); if (m1 >= 0) { stack.push([a, b, m1, m], [m1, b, c, m]); continue; }
    out.push(t);
  }
  return out;
}

// ---- analysis ----
// Edge bookkeeping shared by lint, selectors and bevel. A closed manifold has every directed edge once, and its reverse once.
export function analyze(m) {
  const nv = m.pos.length / 3, nt = triCount(m), dir = new Map();
  let nonManifold = 0, boundary = 0;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = m.idx[t * 3 + k], b = m.idx[t * 3 + (k + 1) % 3], key = a * nv + b; dir.set(key, (dir.get(key) || 0) + 1); }
  const seenU = new Set(); let edges = 0;
  for (const [key, cnt] of dir) {
    const a = Math.floor(key / nv), b = key - a * nv, rev = dir.get(b * nv + a) || 0;
    if (cnt > 1) nonManifold++;
    if (rev !== cnt) boundary++;
    const u = a < b ? a * nv + b : b * nv + a; if (!seenU.has(u)) { seenU.add(u); edges++; }
  }
  // connected components (through shared vertices of triangles)
  const parent = new Int32Array(nv).map((_, i) => i), find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  for (let t = 0; t < nt; t++) { const a = find(m.idx[t * 3]), b = find(m.idx[t * 3 + 1]), c = find(m.idx[t * 3 + 2]); parent[b] = a; parent[find(c)] = find(a); }
  const roots = new Set(); for (let t = 0; t < nt; t++) roots.add(find(m.idx[t * 3]));
  const used = new Set(m.idx), V = used.size, F = nt, E = edges, comps = roots.size;
  const chi = V - E + F, genus = comps ? Math.round((2 * comps - chi) / 2) : 0;
  const watertight = nt > 0 && nonManifold === 0 && boundary === 0, vol = volume(m);
  return { vertices: V, triangles: nt, edges: E, components: comps, nonManifoldEdges: nonManifold, boundaryEdges: boundary, watertight, genus, volume: vol, inverted: watertight && vol < 0 };
}

// Make the winding of every connected piece consistent, then make it face outward (positive volume).
// Builders may emit triangles in any consistent-or-not order; this is the single place that fixes orientation.
export function orient(m) {
  const nt = triCount(m), idx = new Uint32Array(m.idx), nv = m.pos.length / 3, edges = new Map();
  const key = (a, b) => a < b ? a * nv + b : b * nv + a;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const kk = key(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]), l = edges.get(kk); if (l) l.push(t); else edges.set(kk, [t]); }
  const seen = new Uint8Array(nt), comp = new Int32Array(nt).fill(-1); let nc = 0;
  const dirOf = (t, a, b) => { for (let k = 0; k < 3; k++) if (idx[t * 3 + k] === a && idx[t * 3 + (k + 1) % 3] === b) return 1; return -1; };
  for (let s = 0; s < nt; s++) {
    if (seen[s]) continue; const q = [s]; seen[s] = 1; comp[s] = nc;
    while (q.length) {
      const t = q.pop();
      for (let k = 0; k < 3; k++) {
        const a = idx[t * 3 + k], b = idx[t * 3 + (k + 1) % 3], l = edges.get(key(a, b)); if (!l || l.length !== 2) continue;
        const o = l[0] === t ? l[1] : l[0]; if (seen[o]) continue; seen[o] = 1; comp[o] = nc;
        if (dirOf(o, a, b) === 1) { const x = idx[o * 3 + 1]; idx[o * 3 + 1] = idx[o * 3 + 2]; idx[o * 3 + 2] = x; }   // same direction on a shared edge means one of them is backwards
        q.push(o);
      }
    }
    nc++;
  }
  const vol = new Float64Array(nc);
  for (let t = 0; t < nt; t++) { const a = vtx(m, idx[t * 3]), b = vtx(m, idx[t * 3 + 1]), c = vtx(m, idx[t * 3 + 2]); vol[comp[t]] += dot(a, cross(b, c)) / 6; }
  for (let t = 0; t < nt; t++) if (vol[comp[t]] < 0) { const x = idx[t * 3 + 1]; idx[t * 3 + 1] = idx[t * 3 + 2]; idx[t * 3 + 2] = x; }
  return { pos: m.pos, idx, mat: m.mat };
}
// Build a mesh from loose triangles given as arrays of three [x,y,z] points, welded and oriented. closed=false keeps open surfaces as they are.
export function meshFromTris(tris, mat = 0, closed = true) {
  const p = [], m = []; for (const t of tris) { p.push(...t[0], ...t[1], ...t[2]); m.push(t.mat != null ? t.mat : mat); }
  const c = cleanSoup({ p, m }); return closed ? orient(c) : c;
}

// Close hairline gaps left by a boolean: only the vertices that sit on open edges are considered, so nothing healthy is touched.
// Pass 1 welds open-edge vertices that are closer than tol; pass 2 splits an open edge where another open-edge vertex lies on it.
export function healOpen(m, tol) {
  const nv = m.pos.length / 3, nt = triCount(m), dir = new Set();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) dir.add(m.idx[t * 3 + k] * nv + m.idx[t * 3 + (k + 1) % 3]);
  const open = []; for (const key of dir) { const a = Math.floor(key / nv), b = key - a * nv; if (!dir.has(b * nv + a)) open.push([a, b]); }
  if (!open.length) return m;
  const B = new Set(); for (const [a, b] of open) { B.add(a); B.add(b); }
  const P = v => [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]], ids = [...B], parent = new Map(ids.map(v => [v, v])), find = v => { while (parent.get(v) !== v) { parent.set(v, parent.get(parent.get(v))); v = parent.get(v); } return v; };
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (dist(P(ids[i]), P(ids[j])) <= tol) parent.set(find(ids[j]), find(ids[i]));
  const map = v => (B.has(v) ? find(v) : v), tris = [];
  for (let t = 0; t < nt; t++) { const a = map(m.idx[t * 3]), b = map(m.idx[t * 3 + 1]), c = map(m.idx[t * 3 + 2]); if (a !== b && b !== c && a !== c) tris.push([a, b, c, m.mat[t]]); }
  // split open edges at boundary vertices that lie on them
  const out = []; const cand = [...new Set(ids.map(map))];
  const dir2 = new Set(); for (const t of tris) for (let k = 0; k < 3; k++) dir2.add(t[k] * nv + t[(k + 1) % 3]);
  const isOpen = (a, b) => !dir2.has(b * nv + a);
  const maxSplits = tris.length + 4 * open.length + 50, stack = tris.slice().reverse(); let guard = 0;
  while (stack.length) {
    const t = stack.pop(); let split = false;
    if (guard < maxSplits) for (let k = 0; k < 3 && !split; k++) {
      const a = t[k], b = t[(k + 1) % 3]; if (!isOpen(a, b)) continue;
      const A = P(a), Bp = P(b), ab = sub(Bp, A), L2 = dot(ab, ab); if (L2 < 1e-24) continue;
      let best = -1, bt = 0;
      for (const v of cand) { if (v === a || v === b) continue; const p = P(v), tt = dot(sub(p, A), ab) / L2; if (tt <= 0 || tt >= 1) continue; const q = add(A, mul(ab, tt)); if (dist(p, q) > tol) continue; if (best < 0 || Math.abs(tt - 0.5) < Math.abs(bt - 0.5)) { best = v; bt = tt; } }
      if (best >= 0) { const c = t[(k + 2) % 3], mm = t[3]; stack.push([a, best, c, mm], [best, b, c, mm]); split = true; guard++; }
    }
    if (!split) out.push(t);
  }
  const p = [], mats = []; for (const t of out) { for (let k = 0; k < 3; k++) p.push(m.pos[t[k] * 3], m.pos[t[k] * 3 + 1], m.pos[t[k] * 3 + 2]); mats.push(t[3]); }
  return cleanSoup({ p, m: mats });
}
