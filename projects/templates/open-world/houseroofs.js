// Roofs with the shape of the house under them. A mapped outline is cut into its wings (the largest rectangles that fill it), and every wing gets a roof of its own, hipped or gabled, with a ridge as high as the wing is wide.
// Where two wings cross, the roofs run into each other the way they are built. Eaves stand clear of the wall with a board along the edge and a soffit under it.
const ringArea = (xs, zs) => { let A = 0; for (let i = 0; i < xs.length; i++) { const j = (i + 1) % xs.length; A += xs[i] * zs[j] - xs[j] * zs[i]; } return A / 2; };
/* { ax, az, list: [[u0, u1, v0, v1]], covered } in axes along the longest wall, or null for an outline that is not made of square corners */
export function wingsOf(xs, zs, most = 4) {
  const n = xs.length; if (n < 4 || n > 24) return null; let ax = 1, az = 0, best = 0, round = 0, off = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(xs[j] - xs[i], zs[j] - zs[i]); round += L; if (L > best) { best = L; ax = (xs[j] - xs[i]) / L; az = (zs[j] - zs[i]) / L; } }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], L = Math.hypot(dx, dz); if (L > .05 && Math.min(Math.abs(dx * ax + dz * az), Math.abs(dz * ax - dx * az)) / L > .2) off += L; } if (off > .12 * round) return null;
  const U = xs.map((x, i) => x * ax + zs[i] * az), V = xs.map((x, i) => zs[i] * ax - x * az), lines = a => { const s = [...a].sort((p, q) => p - q), o = [[s[0]]]; for (const v of s.slice(1)) v - o.at(-1)[0] < .7 ? o.at(-1).push(v) : o.push([v]); return o.map((g, i) => i === 0 ? g[0] : i === o.length - 1 ? g.at(-1) : g.reduce((p, q) => p + q, 0) / g.length); };
  const us = lines(U), vs = lines(V), a = us.length - 1, b = vs.length - 1; if (a < 1 || b < 1 || a > 11 || b > 11) return null;
  const inside = (u, v) => { let q = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((V[i] > v) !== (V[j] > v) && u < (U[j] - U[i]) * (v - V[i]) / (V[j] - V[i]) + U[i]) q = !q; return q; }, full = [], done = [], size = [];
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * b + j; full[k] = inside((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2); size[k] = (us[i + 1] - us[i]) * (vs[j + 1] - vs[j]); done[k] = false; }
  const list = [], all = Math.abs(ringArea(xs, zs)); let covered = 0;
  while (list.length < most) {
    let top = null, gain = 2.5; for (let i0 = 0; i0 < a; i0++) for (let j0 = 0; j0 < b; j0++) { let reach = b; for (let i1 = i0; i1 < a && reach > j0; i1++) { let j = j0; while (j < reach && full[i1 * b + j]) j++; reach = j; if (reach === j0) break; for (let j1 = j0 + 1; j1 <= reach; j1++) { if (us[i1 + 1] - us[i0] < 2.2 || vs[j1] - vs[j0] < 2.2) continue; let g = 0, A = 0; for (let p = i0; p <= i1; p++) for (let q = j0; q < j1; q++) { A += size[p * b + q]; if (!done[p * b + q]) g += size[p * b + q]; } g += A * .02; if (g > gain) { gain = g; top = [i0, i1, j0, j1]; } } } }
    if (!top) break; const [i0, i1, j0, j1] = top; for (let p = i0; p <= i1; p++) for (let q = j0; q < j1; q++) { const k = p * b + q; if (!done[k]) { done[k] = true; covered += size[k]; } } list.push([us[i0], us[i1 + 1], vs[j0], vs[j1]]); if (covered > .97 * all) break;
  }
  return list.length && covered > .8 * all && covered < 1.12 * all ? { ax, az, list, covered } : null;
}
/* adds a roof to S. o: { top, pitch, eave, gable (0..1, how likely an end is a gable), seed, most, roof, wall, board: colours with r g b, gmin, marks: {wall, board} }. Returns the highest ridge above `top` */
export function wingRoof(S, W, o) {
  const { ax, az } = W, P = (u, y, v) => [u * ax - v * az, y, u * az + v * ax], pad = () => { while (S.facade.length < S.base.length * 4) S.facade.push(0, 0, 0, 0); }; let high = 0;
  const poly = (pts, c, mark, down = false) => { pad(); const [a, b, d] = pts, x = [0, 1, 2].map(i => b[i] - a[i]), y = [0, 1, 2].map(i => d[i] - a[i]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n); if (l < 1e-5) return; n = n.map(v => v / l); const out = pts.out, flip = out ? n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 : down ? n[1] > 0 : n[1] < 0; if (flip) n = n.map(v => -v);
    const q = S.pos.length / 3; for (const p of pts) { S.pos.push(...p); S.nor.push(...n); S.col.push(c.r, c.g, c.b); S.base.push(o.gmin); S.facade.push(0, 0, 0, mark); } for (let i = 1; i < pts.length - 1; i++) flip ? S.idx.push(q, q + i + 1, q + i) : S.idx.push(q, q + i, q + i + 1); };
  const dir = (u, v) => [u * ax - v * az, 0, u * az + v * ax];
  W.list.forEach((R, k) => {
    const turn = R[1] - R[0] < R[3] - R[2], [l0, l1, w0, w1] = turn ? [R[2], R[3], R[0], R[1]] : R, at = (l, y, w) => turn ? P(w, y, l) : P(l, y, w), face = (l, w) => turn ? dir(w, l) : dir(l, w);
    const half = (w1 - w0) / 2, mid = (w0 + w1) / 2, rise = Math.min(o.rise ?? 9, half * o.pitch, 4.2), slope = rise / half, e = o.eave, edge = o.top - e * slope, ridge = o.top + rise, gable = ((o.seed * 7.13 + k * .37) % 1) < o.gable; high = Math.max(high, rise);
    const E0 = l0 - (gable ? e * .7 : e), E1 = l1 + (gable ? e * .7 : e), r0 = gable ? E0 : Math.min((l0 + l1) / 2, l0 + half), r1 = gable ? E1 : Math.max((l0 + l1) / 2, l1 - half), A = w0 - e, B = w1 + e, T = .15;
    poly([at(E0, edge, A), at(E1, edge, A), at(r1, ridge, mid), at(r0, ridge, mid)], o.roof, 0); poly([at(E0, edge, B), at(E1, edge, B), at(r1, ridge, mid), at(r0, ridge, mid)], o.roof, 0);
    for (const [E, r, l, s] of [[E0, r0, l0, -1], [E1, r1, l1, 1]]) {
      if (!gable) poly([at(E, edge, A), at(E, edge, B), at(r, ridge, mid)], o.roof, 0);
      else { const p = [at(l, o.top, w0), at(l, o.top, w1), at(l, ridge, mid)]; p.out = face(s, 0); poly(p, o.wall, o.marks.wall); for (const [w, y] of [[A, edge], [B, edge]]) { const q = [at(E, y - T, w), at(E, y + .02, w), at(E, ridge + .02, mid), at(E, ridge - T, mid)]; q.out = face(s, 0); poly(q, o.board, o.marks.board); } }
      if (!gable) { const q = [at(E, edge - T, A), at(E, edge - T, B), at(E, edge, B), at(E, edge, A)]; q.out = face(s, 0); poly(q, o.board, o.marks.board); }
    }
    for (const [w, s] of [[A, -1], [B, 1]]) { const q = [at(E0, edge - T, w), at(E1, edge - T, w), at(E1, edge, w), at(E0, edge, w)]; q.out = face(0, s); poly(q, o.board, o.marks.board); }
    if (e > .12) { for (const [a, b] of [[A, w0 + .05], [w1 - .05, B]]) poly([at(E0, edge - T, a), at(E1, edge - T, a), at(E1, edge - T, b), at(E0, edge - T, b)], o.board, o.marks.board, true); for (const [a, b] of [[E0, l0 + .05], [l1 - .05, E1]]) poly([at(a, edge - T, w0), at(b, edge - T, w0), at(b, edge - T, w1), at(a, edge - T, w1)], o.board, o.marks.board, true); }
  }); pad(); return high;
}
