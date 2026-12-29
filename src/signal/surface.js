/* A volume becomes a closed surface (naive surface nets). Volume axes: w across, h away from you, n layers upwards.
   keep: 'all' | 'most' (only the biggest piece) | 'floor' (only what stands on the lowest layer). size: metres on the longest side. */
export function pieces(v, iso = .5) {
  const {w, h, n, d} = v, tag = new Int32Array(d.length), size = [0], q = [], A = w * h;
  for (let s = 0; s < d.length; s++) { if (tag[s] || d[s] <= iso) continue; const id = size.length; let c = 0; tag[s] = id; q.push(s);
    while (q.length) { const i = q.pop(), x = i % w, y = Math.floor(i / A), z = Math.floor(i % A / w); c++; const go = j => { if (!tag[j] && d[j] > iso) { tag[j] = id; q.push(j); } }; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (z) go(i - w); if (z < h - 1) go(i + w); if (y) go(i - A); if (y < n - 1) go(i + A); } size.push(c); }
  return {tag, size};
}
export function surface(v, {iso = .5, keep = 'all', size = .12} = {}) {
  let d = v.d; const {w, h, n} = v;
  if (keep !== 'all') { const p = pieces(v, iso), ok = new Set(); if (keep === 'most') { let b = 1; for (let i = 1; i < p.size.length; i++) if (p.size[i] > p.size[b]) b = i; ok.add(b); } else for (let i = 0; i < w * h; i++) if (p.tag[i]) ok.add(p.tag[i]); d = d.map((x, i) => p.tag[i] && !ok.has(p.tag[i]) ? 0 : x); }
  const X = w + 2, Z = h + 2, Y = n + 2, V = new Float32Array(X * Y * Z), S = X * Z; for (let y = 0, i = 0; y < n; y++) for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) V[(y + 1) * S + (z + 1) * X + x + 1] = d[i++];
  const id = new Int32Array(V.length).fill(-1), P = [], T = [], o = [0, 1, X, X + 1, S, S + 1, S + X, S + X + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let y = 0; y < Y - 1; y++) for (let z = 0; z < Z - 1; z++) for (let x = 0; x < X - 1; x++) { const i = y * S + z * X + x; let m = 0; for (let k = 0; k < 8; k++) if (V[i + o[k]] > iso) m |= 1 << k; if (!m || m === 255) continue; let a = 0, b = 0, c = 0, q = 0;
    for (const [p, r] of E) { if ((m >> p & 1) === (m >> r & 1)) continue; const t = (iso - V[i + o[p]]) / (V[i + o[r]] - V[i + o[p]]); a += (p & 1) + ((r & 1) - (p & 1)) * t; b += (p >> 1 & 1) + ((r >> 1 & 1) - (p >> 1 & 1)) * t; c += (p >> 2) + ((r >> 2) - (p >> 2)) * t; q++; } id[i] = P.length / 3; P.push(x + a / q, y + c / q, z + b / q); }
  if (!P.length) throw new Error('There is nothing solid in this. Raise the amount or use a stronger picture.');
  const quad = (a, b, c, e, f) => f ? T.push(a, c, b, a, e, c) : T.push(a, b, c, a, c, e);
  for (let y = 0; y < Y - 1; y++) for (let z = 0; z < Z - 1; z++) for (let x = 0; x < X - 1; x++) { const i = y * S + z * X + x, s = V[i] > iso; if (y && z && s !== V[i + 1] > iso) quad(id[i], id[i - X], id[i - X - S], id[i - S], s); if (x && y && s !== V[i + X] > iso) quad(id[i], id[i - S], id[i - S - 1], id[i - 1], s); if (x && z && s !== V[i + S] > iso) quad(id[i], id[i - 1], id[i - 1 - X], id[i - X], s); }
  return finish(P, T, size);
}
/* centres it, stands it on the ground, and works out normals and height (age, 0..1) */
export function finish(P, T, size = .12) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; } const k = size / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-9);
  const pos = new Float32Array(P.length), nor = new Float32Array(P.length), age = new Float32Array(P.length / 3), idx = Uint32Array.from(T); for (let i = 0; i < P.length; i += 3) { pos[i] = (P[i] - (lo[0] + hi[0]) / 2) * k; pos[i + 1] = (P[i + 1] - lo[1]) * k; pos[i + 2] = (P[i + 2] - (lo[2] + hi[2]) / 2) * k; age[i / 3] = (P[i + 1] - lo[1]) / ((hi[1] - lo[1]) || 1); }
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const p of [a, b, c]) { nor[p] += nx; nor[p + 1] += ny; nor[p + 2] += nz; } }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } return {t: 'mesh', pos, nor, idx, age};
}
export function bulk(m) { let v = 0; const p = m.pos; for (let i = 0; i < m.idx.length; i += 3) { const a = m.idx[i] * 3, b = m.idx[i + 1] * 3, c = m.idx[i + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return v / 6; }
