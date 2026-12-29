/* Turing patterns at many sizes at once (after Jonathan McCabe): each cell follows the size that differs least around it. */
import {blur} from '../core.js'; import {around} from './kit.js';
export const folds = {
  name: 'Folds', about: 'Skin that keeps folding, large inside small', params: {size: [1, .5, 1.6, 'Size'], speed: [.5, .15, 1, 'Speed'], fine: [.5, 0, 1, 'Fine detail']},
  init(L) { const v = L.s.v = new Float32Array(L.N), c = L.s.c = new Float32Array(L.N); for (const i of L.cells) { v[i] = L.rand() * 2 - 1; c[i] = .5; } L.B = [0, 1, 2, 3, 4].map(() => new Float32Array(L.N)); L.t2 = new Float32Array(L.N); },
  step(L) {
    const {W, H, p, B, cells} = L, {v, c, world: w} = L.s, R = [1, 2, 4, 9, 18].map(r => Math.max(1, Math.round(r * p.size)));
    for (let k = 0; k < 5; k++) { blur(k ? B[k - 1] : v, B[k], L.tmp, W, H, R[k]); blur(B[k], B[k], L.tmp, W, H, R[k]); }
    const g = p.speed * (.4 + .6 * w[3]) * (1 + w[0] * 2), S = [.03 * p.fine, .035, .04, .05]; let lo = 9, hi = -9;
    for (let q = 0; q < cells.length; q++) { const i = cells[q]; let best = 9, up = 0, col = 0; for (let k = 0; k < 4; k++) { const d = B[k][i] - B[k + 1][i], e = d < 0 ? -d : d; if (e < best) { best = e; up = d > 0 ? S[k] : -S[k]; col = k / 3; } } const n = v[i] + up * g; v[i] = n; c[i] += (col - c[i]) * .06; if (n < lo) lo = n; if (n > hi) hi = n; }
    const s = 2 / Math.max(1e-6, hi - lo); for (let q = 0; q < cells.length; q++) { const i = cells[q]; v[i] = (v[i] - lo) * s - 1; }
  },
  touch(L, x, y, cut) { const {v} = L.s; around(L, x, y, cut ? 9 : 6, (i, k) => { if (L.mask[i]) v[i] = cut ? L.rand() * 2 - 1 : v[i] + (1 - v[i]) * k; }); },
  paint(L, o) { const {v, c} = L.s; for (let i = 0, j = 0; i < L.N; i++, j += 4) { const m = L.mask[i], h = .5 + v[i] * .62; o[j] = m ? h < 0 ? 0 : h > 1 ? 1 : h : 0; o[j + 1] = c[i]; o[j + 2] = L.soft[i]; o[j + 3] = 0; } },
};
