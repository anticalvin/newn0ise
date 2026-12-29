/* Particle life (after Jeffrey Ventrella's Clusters): a few kinds, each drawn to or afraid of the others. No two seeds feel the same. */
import {buckets, drop, clear, hold, inside} from './kit.js';
export const swarm = {
  name: 'Swarm', about: 'Tiny creatures that chase, flee and huddle', params: {kinds: [4, 2, 6, 'Kinds'], crowd: [.5, .2, 1, 'Crowd'], heat: [.5, .1, 1, 'Energy']},
  init(L) { const S = L.s, n = Math.min(2400, Math.floor(L.cells.length * .2 * (.5 + L.p.crowd))), K = Math.round(L.p.kinds); for (const k of ['x', 'y', 'u', 'v']) S[k] = new Float32Array(n); S.k = new Int32Array(n); S.m = new Float32Array(K * K); L.store = {}; for (let i = 0; i < K * K; i++) S.m[i] = L.rand() * 2 - 1; for (let i = 0; i < K; i++) S.m[i * K + i] = L.rand() * .7 - .35;
    for (let i = 0; i < n; i++) { const c = L.spot(); S.x[i] = c % L.W + .5; S.y[i] = Math.floor(c / L.W) + .5; S.k[i] = i % K; } },
  step(L) {
    const {x, y, u, v, k, m, world: w} = L.s, n = x.length, K = Math.round(L.p.kinds), R = 8, b = buckets(L, R, x, y, n, L.store), f = L.p.heat * .11 * (.5 + .5 * w[3]) * (1 + w[0] * 2.5), e = [0, 0];
    for (let i = 0; i < n; i++) { const X = x[i], Y = y[i], bx = Math.floor(X / R), by = Math.floor(Y / R); let fx = 0, fy = 0;
      for (let j = by > 0 ? by - 1 : 0; j <= by + 1 && j < b.bh; j++) for (let h = bx > 0 ? bx - 1 : 0; h <= bx + 1 && h < b.bw; h++) for (let q = b.head[j * b.bw + h]; q >= 0; q = b.next[q]) { const dx = x[q] - X, dy = y[q] - Y, d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 < 1e-6) continue; const d = Math.sqrt(d2), r = d / R, a = r < .4 ? (r / .4 - 1) * 3 : m[k[i] * K + k[q]] * (1 - (r < .7 ? .7 - r : r - .7) / .3); fx += dx / d * a; fy += dy / d * a; }
      e[0] = fx * f + w[1] * .05; e[1] = fy * f + w[2] * .05; hold(L, X, Y, 1.6, e); u[i] = (u[i] + e[0]) * .84; v[i] = (v[i] + e[1]) * .84; const s = Math.sqrt(u[i] * u[i] + v[i] * v[i]); if (s > 1.4) { u[i] *= 1.4 / s; v[i] *= 1.4 / s; } }
    for (let i = 0; i < n; i++) { const X = x[i] + u[i], Y = y[i] + v[i]; if (inside(L, X, Y)) { x[i] = X; y[i] = Y; } else { u[i] *= -.6; v[i] *= -.6; } }
  },
  touch(L, X, Y, cut) { const {x, y, u, v} = L.s; for (let i = 0; i < x.length; i++) { const a = x[i] - X, b = y[i] - Y, d = a * a + b * b; if (d < (cut ? 150 : 500) && d > .01) { const s = (cut ? 2.4 : -.5) / Math.sqrt(d); u[i] += a * s; v[i] += b * s; } } },
  paint(L, o) { const {x, y, k} = L.s, K = Math.round(L.p.kinds); clear(L, o); for (let i = 0; i < x.length; i++) drop(L, o, x[i], y[i], 2.2, .95, k[i] / (K - 1)); for (let j = 0; j < o.length; j += 4) if (o[j] > 1) o[j] = 1; },
};
