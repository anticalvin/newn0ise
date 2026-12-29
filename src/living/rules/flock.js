/* A flock (after Craig Reynolds): keep apart, keep together, go the same way. It leaves light behind it. */
import {buckets, drop, clear, hold, inside} from './kit.js';
export const flock = {
  name: 'Flock', about: 'Birds caught in the shape, drawing as they fly', params: {birds: [.5, .15, 1, 'Birds'], bond: [.5, 0, 1, 'Togetherness'], trail: [.975, .9, .99, 'Trail']},
  init(L) { const S = L.s, n = Math.min(1400, 60 + Math.floor(L.cells.length * .1 * L.p.birds)); for (const k of ['x', 'y', 'u', 'v']) S[k] = new Float32Array(n); S.t = new Float32Array(L.N); L.store = {}; for (let i = 0; i < n; i++) { const c = L.spot(); S.x[i] = c % L.W + .5; S.y[i] = Math.floor(c / L.W) + .5; S.u[i] = L.rand() - .5; S.v[i] = L.rand() - .5; } },
  step(L) {
    const {x, y, u, v, t, world: w} = L.s, n = x.length, R = 10, b = buckets(L, R, x, y, n, L.store), e = [0, 0], J = L.p.bond, top = (.55 + .35 * w[3]) * (1 + w[0]);
    for (let i = 0; i < n; i++) { const X = x[i], Y = y[i], bx = Math.floor(X / R), by = Math.floor(Y / R); let c = 0, mx = 0, my = 0, au = 0, av = 0, sx = 0, sy = 0;
      for (let j = by > 0 ? by - 1 : 0; j <= by + 1 && j < b.bh; j++) for (let h = bx > 0 ? bx - 1 : 0; h <= bx + 1 && h < b.bw; h++) for (let q = b.head[j * b.bw + h]; q >= 0; q = b.next[q]) { const dx = x[q] - X, dy = y[q] - Y, d = dx * dx + dy * dy; if (d >= R * R || q === i) continue; c++; mx += dx; my += dy; au += u[q]; av += v[q]; if (d < 22) { const s = 1 / (d + .3); sx -= dx * s; sy -= dy * s; } }
      e[0] = sx * .16 + (L.rand() - .5) * .09 + w[1] * .06; e[1] = sy * .16 + (L.rand() - .5) * .09 + w[2] * .06; if (c) { e[0] += mx / c * .003 * J + (au / c - u[i]) * .16 * J; e[1] += my / c * .003 * J + (av / c - v[i]) * .16 * J; }
      hold(L, X, Y, 1.5, e); let U = u[i] + e[0], V = v[i] + e[1]; const s = Math.sqrt(U * U + V * V) + 1e-6, k = s > top ? top / s : s < top * .5 ? top * .5 / s : 1; u[i] = U * k; v[i] = V * k; }
    const h = L.p.trail; for (const i of L.cells) t[i] *= h;
    for (let i = 0; i < n; i++) { const X = x[i] + u[i], Y = y[i] + v[i]; if (inside(L, X, Y)) { x[i] = X; y[i] = Y; const j = Math.floor(Y) * L.W + Math.floor(X); t[j] += (1 - t[j]) * .5; } else { u[i] = -u[i] + (L.rand() - .5) * .4; v[i] = -v[i] + (L.rand() - .5) * .4; } }
  },
  touch(L, X, Y, cut) { const {x, y, u, v, t} = L.s; for (let i = 0; i < x.length; i++) { const a = x[i] - X, b = y[i] - Y, d = a * a + b * b; if (d < 700 && d > .01) { const s = (cut ? 1.2 : -.35) / Math.sqrt(d); u[i] += a * s; v[i] += b * s; } } if (cut) for (let i = 0; i < t.length; i++) { const a = i % L.W - X, b = Math.floor(i / L.W) - Y; if (a * a + b * b < 80) t[i] = 0; } },
  paint(L, o) { const {x, y, t} = L.s; clear(L, o); for (let i = 0, j = 0; i < L.N; i++, j += 4) { o[j] = t[i] * .72; o[j + 1] = t[i] * .55; } for (let i = 0; i < x.length; i++) drop(L, o, x[i], y[i], 1.7, .9, 1); for (let j = 0; j < o.length; j += 4) if (o[j] > 1) o[j] = 1; },
};
