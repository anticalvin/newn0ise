/* Slime mould (after Jeff Jones): thousands of walkers follow the trail they leave. */
import {DX, DY, inside, around} from './kit.js';
/* a road too full is no longer worth following, so roads split and cover the body */
const crowd = v => v < 1.1 ? v : 2.2 - v > 0 ? 2.2 - v : 0;
export const slime = {
  name: 'Slime', about: 'Thousands of walkers build and rebuild roads', params: {reach: [4.5, 3, 12, 'Reach'], turn: [7, 2, 14, 'Turning'], hold: [.9, .8, .96, 'Memory']},
  init(L) { const n = Math.min(6000, Math.floor(L.cells.length * .5)), S = L.s; S.x = new Float32Array(n); S.y = new Float32Array(n); S.d = new Int32Array(n); S.t = new Float32Array(L.N); S.age = new Float32Array(L.N); L.t2 = new Float32Array(L.N);
    const nests = [L.spot(), L.spot(), L.spot()]; for (let i = 0; i < n; i++) { const c = nests[i % 3], x = c % L.W + L.rand() * 8 - 4, y = Math.floor(c / L.W) + L.rand() * 8 - 4, ok = inside(L, x, y); S.x[i] = ok ? x : c % L.W + .5; S.y[i] = ok ? y : Math.floor(c / L.W) + .5; S.d[i] = Math.floor(L.rand() * 64); } },
  step(L) {
    const {W, H, mask, p} = L, {x, y, d, t, age, world: w} = L.s, n = x.length, R = p.reach, T = Math.round(p.turn), v = (.55 + .45 * w[3]) * (1 + w[0]), at = (X, Y) => inside(L, X, Y) ? crowd(t[Math.floor(Y) * W + Math.floor(X)]) : -1;
    for (let i = 0; i < n; i++) {
      if (L.rand() < .0025) { const c = L.spot(); x[i] = c % W + .5; y[i] = Math.floor(c / W) + .5; d[i] = Math.floor(L.rand() * 64); }
      const X = x[i], Y = y[i]; let k = d[i]; const l = (k - 8) & 63, r = (k + 8) & 63, a = at(X + DX[k] * R, Y + DY[k] * R), b = at(X + DX[l] * R, Y + DY[l] * R), c = at(X + DX[r] * R, Y + DY[r] * R);
      if (a >= b && a >= c) { if (a < 0) k += 24 + Math.floor(L.rand() * 16); } else if (b > a && c > a) k += L.rand() < .5 ? -T : T; else k += b > c ? -T : T;
      k &= 63; const nx = X + DX[k] * v + w[1] * .25, ny = Y + DY[k] * v + w[2] * .25;
      if (inside(L, nx, ny)) { x[i] = nx; y[i] = ny; const j = Math.floor(ny) * W + Math.floor(nx), q = t[j] + .16; t[j] = q > 4 ? 4 : q; } else k = Math.floor(L.rand() * 64); d[i] = k;
    }
    const o = L.t2, e = p.hold;
    for (let Y = 1; Y < H - 1; Y++) for (let X = 1, i = Y * W + 1; X < W - 1; X++, i++) { if (!mask[i]) { o[i] = 0; continue; } const m = (t[i - 1] + t[i + 1] + t[i - W] + t[i + W] + t[i - W - 1] + t[i - W + 1] + t[i + W - 1] + t[i + W + 1] + t[i]) / 9; o[i] = (t[i] + (m - t[i]) * .45) * e; const q = o[i] > 1 ? 1 : o[i]; age[i] += (q - age[i]) * .006; }
    t.set(o);
  },
  touch(L, x, y, cut) { const {t, x: px, y: py, d} = L.s; if (cut) { around(L, x, y, 9, i => { t[i] = 0; }); for (let i = 0; i < px.length; i++) { const a = px[i] - x, b = py[i] - y; if (a * a + b * b < 81) { const c = L.spot(); px[i] = c % L.W + .5; py[i] = Math.floor(c / L.W) + .5; d[i] = Math.floor(L.rand() * 64); } } } else around(L, x, y, 6, (i, k) => { if (L.mask[i]) t[i] += 3 * k; }); },
  paint(L, o) { const {t, age} = L.s; for (let i = 0, j = 0; i < L.N; i++, j += 4) { const v = t[i] * .62; o[j] = v / (1 + v) * 1.35; o[j + 1] = age[i] > 1 ? 1 : age[i]; o[j + 2] = L.soft[i]; o[j + 3] = 0; } },
};
