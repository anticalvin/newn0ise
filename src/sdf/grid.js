/* Sampled SDF grids: turn any triangle mesh (watertight or not) into a signed-distance field, so it can take part in smooth booleans.
   gridFromMesh(positions, indices, opts) -> {min, cell, dims:[nx,ny,nz], data:Float32Array, open}
   - watertight meshes get a signed distance (sign from the normal of the closest triangle).
   - meshes with gaps are treated as a thin shell: distance to the surface minus `shell` (metres), so they still cut and fill sensibly.
   opts.closest(x,y,z) -> {d (unsigned distance), s (+1 outside / -1 inside)} lets a caller supply a faster query, e.g. a three-mesh-bvh
   tree (src/bvh.js). Without it a built-in spatial hash is used. */
import { isWatertight } from './mesh.js';
import { LIMITS } from './eval.js';

/* closest point on triangle (Ericson, Real-Time Collision Detection) -> squared distance and the point */
function closestOnTri(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz, out) {
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  let qx, qy, qz;
  if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; }
  else {
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; }
    else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qy = ay + aby * v; qz = az + abz * v; }
      else {
        const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
        if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; }
        else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qy = ay + acy * w; qz = az + acz * w; }
          else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + (cx - bx) * w; qy = by + (cy - by) * w; qz = bz + (cz - bz) * w; }
            else { const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; }
          }
        }
      }
    }
  }
  out[0] = qx; out[1] = qy; out[2] = qz;
  return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
}

/* a built-in closest-surface query over a triangle soup, using a uniform spatial hash */
export function makeClosest(positions, indices, bins = 24) {
  const nt = indices.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], positions[i + a]); hi[a] = Math.max(hi[a], positions[i + a]); }
  const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], cs = Math.max(ext[0], ext[1], ext[2], 1e-6) / bins, dim = ext.map(e => Math.max(1, Math.ceil(e / cs)));
  const cells = new Map(), key = (x, y, z) => x + dim[0] * (y + dim[1] * z);
  for (let t = 0; t < nt; t++) {
    const v = [indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]].map(i => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]);
    const a0 = [0, 1, 2].map(a => Math.max(0, Math.min(dim[a] - 1, Math.floor((Math.min(v[0][a], v[1][a], v[2][a]) - lo[a]) / cs)))), a1 = [0, 1, 2].map(a => Math.max(0, Math.min(dim[a] - 1, Math.floor((Math.max(v[0][a], v[1][a], v[2][a]) - lo[a]) / cs))));
    for (let z = a0[2]; z <= a1[2]; z++) for (let y = a0[1]; y <= a1[1]; y++) for (let x = a0[0]; x <= a1[0]; x++) { const k = key(x, y, z); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(t); }
  }
  const q = [0, 0, 0], best = [0, 0, 0], maxR = Math.max(dim[0], dim[1], dim[2]) + 2;
  return (x, y, z) => {
    const cx = Math.floor((x - lo[0]) / cs), cy = Math.floor((y - lo[1]) / cs), cz = Math.floor((z - lo[2]) / cs);
    let bd = Infinity, bt = -1;
    for (let r = 0; r <= maxR; r++) {
      if (bt >= 0 && (r - 1) * cs > Math.sqrt(bd)) break;
      for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== r) continue;
        const gx = cx + dx, gy = cy + dy, gz = cz + dz; if (gx < 0 || gy < 0 || gz < 0 || gx >= dim[0] || gy >= dim[1] || gz >= dim[2]) continue;
        const l = cells.get(key(gx, gy, gz)); if (!l) continue;
        for (const t of l) { const a = indices[t * 3] * 3, b = indices[t * 3 + 1] * 3, c = indices[t * 3 + 2] * 3;
          const d = closestOnTri(x, y, z, positions[a], positions[a + 1], positions[a + 2], positions[b], positions[b + 1], positions[b + 2], positions[c], positions[c + 1], positions[c + 2], q);
          if (d < bd) { bd = d; bt = t; best[0] = q[0]; best[1] = q[1]; best[2] = q[2]; } }
      }
    }
    if (bt < 0) return { d: 1e6, s: 1 };
    const a = indices[bt * 3] * 3, b = indices[bt * 3 + 1] * 3, c = indices[bt * 3 + 2] * 3;
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2], vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    return { d: Math.sqrt(bd), s: ((x - best[0]) * nx + (y - best[1]) * ny + (z - best[2]) * nz) < 0 ? -1 : 1 };
  };
}

export function gridFromMesh(positions, indices, opts = {}) {
  const res = Math.max(LIMITS.minRes, Math.min(opts.res || 48, 128)), pad = opts.pad == null ? 3 : opts.pad;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], positions[i + a]); hi[a] = Math.max(hi[a], positions[i + a]); }
  const b = opts.bounds || [...lo, ...hi], ext = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], cell = Math.max(...ext, 1e-6) / res;
  const dims = ext.map(e => Math.max(1, Math.ceil(e / cell)) + 2 * pad), min = [b[0] - pad * cell, b[1] - pad * cell, b[2] - pad * cell];
  const total = dims[0] * dims[1] * dims[2]; if (total > LIMITS.samples) throw new Error('That mesh needs a grid of ' + total.toLocaleString() + ' samples; lower the resolution.');
  const wt = opts.watertight != null ? opts.watertight : isWatertight({ positions, indices }).watertight, shell = opts.shell != null ? opts.shell : cell * 1.5;
  if (opts.rustGrid && !opts.closest) { const d = opts.rustGrid(positions, indices, { min, cell, dims, watertight: wt, shell }); if (d) return { min, cell, dims, data: d, open: !wt }; }   // Rust BVH kernel (src/core/rustcore.js); null means use the JS query below
  const closest = opts.closest || makeClosest(positions, indices), data = new Float32Array(total);
  for (let z = 0, i = 0; z < dims[2]; z++) for (let y = 0; y < dims[1]; y++) for (let x = 0; x < dims[0]; x++, i++) {
    const r = closest(min[0] + x * cell, min[1] + y * cell, min[2] + z * cell); data[i] = wt ? r.d * r.s : r.d - shell;
  }
  return { min, cell, dims, data, open: !wt };
}

/* trilinear field from a grid; outside the grid the distance grows with the distance to the box */
export function fieldFromGrid(g) {
  const [nx, ny, nz] = g.dims, D = g.data, c = g.cell, [ox, oy, oz] = g.min;
  return (x, y, z) => {
    let fx = (x - ox) / c, fy = (y - oy) / c, fz = (z - oz) / c, out = 0;
    const cl = (v, n) => { if (v < 0) { out += (-v * c) ** 2; return 0; } if (v > n - 1) { out += ((v - (n - 1)) * c) ** 2; return n - 1; } return v; };
    fx = cl(fx, nx); fy = cl(fy, ny); fz = cl(fz, nz);
    const ix = Math.min(nx - 2, Math.floor(fx)), iy = Math.min(ny - 2, Math.floor(fy)), iz = Math.min(nz - 2, Math.floor(fz)), tx = fx - ix, ty = fy - iy, tz = fz - iz, s = (i, j, k) => D[(ix + i) + nx * ((iy + j) + ny * (iz + k))];
    const L = (a, b, t) => a + (b - a) * t;
    const v = L(L(L(s(0, 0, 0), s(1, 0, 0), tx), L(s(0, 1, 0), s(1, 1, 0), tx), ty), L(L(s(0, 0, 1), s(1, 0, 1), tx), L(s(0, 1, 1), s(1, 1, 1), tx), ty), tz);
    return out ? v + Math.sqrt(out) : v;
  };
}

/* combine two fields with a smooth boolean */
export function combineFields(op, a, b, k = 0) {
  const smin = (p, q) => { if (k <= 0) return Math.min(p, q); const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * 0.25; };
  const smax = (p, q) => { if (k <= 0) return Math.max(p, q); const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.max(p, q) + h * h * k * 0.25; };
  return op === 'union' ? (x, y, z) => smin(a(x, y, z), b(x, y, z)) : op === 'subtract' ? (x, y, z) => smax(a(x, y, z), -b(x, y, z)) : (x, y, z) => smax(a(x, y, z), b(x, y, z));
}
