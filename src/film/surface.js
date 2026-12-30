/* Shared by the live view and the GLB writer: how a procedural material is laid out as a repeating picture. */
/* how many metres one baked square covers, a whole number of pattern repeats */
export const side = m => { const k = m[11], s = m[15] || 1, p1 = m[27], p2 = m[28], fit = (step, about) => step * Math.max(1, Math.round(about / step)); return s * (k === 3 ? 1.84 : k === 5 || k === 21 ? fit((p1 || .4), p1 > .3 ? 4 * p1 : 1.2) : k === 2 ? fit((p1 || 1.4) * 1.6 * 5, 11) : k === 4 ? 4 : k === 7 || k === 16 || k === 17 ? 11 : k === 6 ? 3 : k === 8 ? 2.4 : k === 14 ? fit((p1 || 2) * 4, 16) : k === 22 ? fit((p1 || 1.5) * 3, 5) : k === 15 ? 24 : k === 29 ? 2 : k === 9 ? 2.6 : k === 18 || k === 35 ? .5 : 2); };
export const LAND = new Set([7, 16, 17]);
/* cuts a mesh by material, with walls and floors apart because their pictures run in different directions: [{mat, floor, t: triangles, n: face normals}] */
export function faces(q, M) { const by = new Map(), P = q.pos; for (let t = 0; t < q.mat.length; t++) { const o = t * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by1 = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], nx = ay * bz - az * by1, ny = az * bx - ax * bz, nz = ax * by1 - ay * bx, l = Math.hypot(nx, ny, nz); if (!l) continue; const floor = M[q.mat[t] * 32 + 11] && M[q.mat[t] * 32 + 11] !== 9 && Math.abs(ny / l) > .75 ? 1 : 0, k = q.mat[t] * 2 + floor; let a = by.get(k); if (!a) by.set(k, a = {mat: k >> 1, floor, bark: M[(k >> 1) * 32 + 11] === 9, t: [], n: []}); a.t.push(t); a.n.push(nx / l, ny / l, nz / l); } return [...by.values()]; }
/* positions, normals and picture coordinates of one part; tile is the size of the picture in metres, own keeps the mesh's own coordinates */
export function lay(q, a, tile = 1, own = false) { const P = q.pos, n = a.t.length, pos = new Float32Array(n * 9), nrm = new Float32Array(n * 9), uv = new Float32Array(n * 6); a.t.forEach((t, i) => { pos.set(P.subarray(t * 9, t * 9 + 9), i * 9); nrm.set(q.nrm.subarray(t * 9, t * 9 + 9), i * 9); if (own && q.uv.length) { uv.set(q.uv.subarray(t * 6, t * 6 + 6), i * 6); return; } const gx = a.n[i * 3], gy = a.n[i * 3 + 1], gz = a.n[i * 3 + 2], h = Math.hypot(gx, gz) || 1, up = Math.sqrt(Math.max(.05, 1 - gy * gy)); const ax = P[t * 9], az = P[t * 9 + 2]; if (a.bark && Math.hypot(ax, az) < 1.1) { /* once around the trunk, like the renderer reads it */ const a0 = Math.atan2((az + P[t * 9 + 5] + P[t * 9 + 8]) / 3, (ax + P[t * 9 + 3] + P[t * 9 + 6]) / 3) / (2 * Math.PI); for (let c = 0; c < 3; c++) { let u = Math.atan2(P[t * 9 + c * 3 + 2], P[t * 9 + c * 3]) / (2 * Math.PI); u -= Math.round(u - a0); uv[i * 6 + c * 2] = u; uv[i * 6 + c * 2 + 1] = P[t * 9 + c * 3 + 1] / tile; } return; } for (let c = 0; c < 3; c++) { const x = P[t * 9 + c * 3], y = P[t * 9 + c * 3 + 1], z = P[t * 9 + c * 3 + 2]; uv[i * 6 + c * 2] = (a.floor ? x : (-gz * x + gx * z) / h) / tile; uv[i * 6 + c * 2 + 1] = (a.floor ? z : y / up) / tile; } }); return {pos, nrm, uv}; }
/* the hue of land comes from its height (vertex colours); its picture only adds grain */
export function grain(c) { const q = c.length, mean = [0, 0, 0]; for (let j = 0; j < q; j += 4) for (let a = 0; a < 3; a++) mean[a] += c[j + a]; for (let a = 0; a < 3; a++) mean[a] /= q / 4; for (let j = 0; j < q; j += 4) for (let a = 0; a < 3; a++) c[j + a] = Math.min(255, 224 * (.45 + .55 * c[j + a] / Math.max(1, mean[a]))); return c; }

/* Explicit maps all sample the same authored UV coordinates in the path tracer.
 * Geometry-local scaling avoids changing a shared texture's repeat/transform.
 * The fourth slot is emission; ORM-only materials are equally UV-mapped. */
export const authoredUV = m => [18,19,20,21].some(i => m[i]>=0);
export function materialUV(q,a,m,tile=1,own=authoredUV(m)){
  const g=lay(q,a,tile,own), scale=m[22]>0?m[22]:1;
  if(authoredUV(m)&&q.uv.length&&scale!==1) for(let i=0;i<g.uv.length;i++)g.uv[i]*=scale;
  return g;
}
