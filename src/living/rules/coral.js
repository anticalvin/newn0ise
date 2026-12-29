/* Reaction and diffusion (Gray and Scott): two liquids, one eats the other. */
import {tri, around, clear} from './kit.js';
/* pairs of feed and kill where the pattern neither dies nor fills up, from drifting spots to dense coral */
const WAY = [[.026, .0545], [.030, .0565], [.034, .0590], [.040, .0605], [.046, .0625], [.055, .0622], [.060, .0618]];
export const coral = {
  name: 'Coral', about: 'Grows like coral and closes its own wounds', params: {kind: [.62, 0, 1, 'Pattern'], drift: [.55, 0, 1, 'Restless'], speed: [8, 2, 12, 'Speed']},
  init(L) { const a = L.s.a = new Float32Array(L.N).fill(1), b = L.s.b = new Float32Array(L.N); L.a2 = new Float32Array(L.N); L.b2 = new Float32Array(L.N); L.lap = L.cells;
    const n = 6 + Math.floor(L.cells.length / 500); for (let k = 0; k < n; k++) { const c = L.spot(); around(L, c % L.W, Math.floor(c / L.W), 3, i => { if (L.mask[i]) { a[i] = .4; b[i] = .45; } }); } },
  step(L) {
    const {W, H, mask, p} = L, w = L.s.world, n = Math.max(1, Math.round(p.speed * (.5 + .5 * w[3]) + w[0] * 4)); let a = L.s.a, b = L.s.b, c = L.a2, d = L.b2;
    const F = new Float32Array(W), K = new Float32Array(W);
    for (let x = 0; x < W; x++) { let k = p.kind + (tri(L.tick / 2600 + x / W * .6) - .5) * p.drift; k = (k < 0 ? 0 : k > 1 ? 1 : k) * (WAY.length - 1.001); const i = Math.floor(k), f = k - i; F[x] = WAY[i][0] + (WAY[i + 1][0] - WAY[i][0]) * f; K[x] = WAY[i][1] + (WAY[i + 1][1] - WAY[i][1]) * f; }
    for (let s = 0; s < n; s++) {
      for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
        const A = a[i], B = b[i], m = mask[i]; if (!m && B < .0005) { c[i] = A + (1 - A) * .05; d[i] = 0; continue; }
        const la = (a[i - 1] + a[i + 1] + a[i - W] + a[i + W]) * .2 + (a[i - W - 1] + a[i - W + 1] + a[i + W - 1] + a[i + W + 1]) * .05 - A, lb = (b[i - 1] + b[i + 1] + b[i - W] + b[i + W]) * .2 + (b[i - W - 1] + b[i - W + 1] + b[i + W - 1] + b[i + W + 1]) * .05 - B, r = A * B * B;
        c[i] = A + la * .5 - r + F[x] * (1 - A); d[i] = B + lb * .25 + r - (K[x] + F[x] + (m ? 0 : .09)) * B;
      }
      let t = a; a = c; c = t; t = b; b = d; d = t;
    }
    if (a !== L.s.a) { L.s.a.set(a); L.s.b.set(b); L.a2 = a; L.b2 = b; }
    if (L.rand() < p.drift * .03) { const i = L.spot(); around(L, i % W, Math.floor(i / W), 3 + L.rand() * 4, j => { L.s.a[j] = 1; L.s.b[j] = 0; }); }   // small wounds of its own keep it busy healing
    if (L.tick % 240 === 0) { let m = 0; for (const i of L.cells) if (L.s.b[i] > m) m = L.s.b[i]; if (m < .1) { const i = L.spot(); coral.touch(L, i % W, Math.floor(i / W), false); } }   // it never quite dies
  },
  touch(L, x, y, cut) { const {a, b} = L.s; around(L, x, y, cut ? 7 : 4, i => { if (cut) { a[i] = 1; b[i] = 0; } else if (L.mask[i]) { a[i] = .4; b[i] = .45; } }); },
  paint(L, o) { const {a, b} = L.s; for (let i = 0, j = 0; i < L.N; i++, j += 4) { const v = b[i] * 2.9; o[j] = v > 1 ? 1 : v; const h = (a[i] - .15) * 1.25; o[j + 1] = h < 0 ? 1 : h > 1 ? 0 : 1 - h; o[j + 2] = L.soft[i]; o[j + 3] = 0; } },
};
