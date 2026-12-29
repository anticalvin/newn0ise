/* Branches that grow towards free space (space colonisation, after Runions and others), flower, wither and grow again. */
import {inside, buckets, drop, clear} from './kit.js';
const MAX = 5200, FOOD = 1500;
export const vines = {
  name: 'Vines', about: 'Branches seek empty space, flower and wither', params: {reach: [11, 6, 18, 'Reach'], wither: [.35, 0, 1, 'Wither'], bloom: [.6, 0, 1, 'Flowers']},
  init(L) { const S = L.s, n = Math.min(FOOD, Math.floor(L.cells.length / 9)); S.x = new Float32Array(MAX); S.y = new Float32Array(MAX); S.up = new Int32Array(MAX); S.w = new Float32Array(MAX); S.old = new Float32Array(MAX); S.n = new Int32Array(1); S.fx = new Float32Array(n); S.fy = new Float32Array(n); S.fo = new Int32Array(n); L.store = {}; L.gx = new Float32Array(MAX); L.gy = new Float32Array(MAX); L.gn = new Int32Array(MAX);
    for (let i = 0; i < n; i++) vines.feed(L, i); for (let i = 0; i < 7; i++) vines.root(L); },
  feed(L, i) { const c = L.spot(), S = L.s; S.fx[i] = c % L.W + L.rand(); S.fy[i] = Math.floor(c / L.W) + L.rand(); S.fo[i] = 1; },
  /* a root starts as low in the body as a few tries can find */
  root(L, lost = -1) { const S = L.s; if (S.n[0] >= MAX) return; let c = L.spot(); if (lost >= 0) c = Math.floor(S.fy[lost]) * L.W + Math.floor(S.fx[lost]); else for (let k = 0; k < 7; k++) { const d = L.spot(); if (d > c) c = d; } const i = S.n[0]++; S.x[i] = c % L.W + .5; S.y[i] = Math.floor(c / L.W) + .5; S.up[i] = -1; S.w[i] = 1; S.old[i] = 0; },
  step(L) {
    const S = L.s, {x, y, up, w, old, fx, fy, fo, world} = S, F = fx.length, every = world[3] > .5 || world[0] > .3 ? 1 : 2;
    for (let i = 0; i < S.n[0]; i++) old[i]++;
    if (L.tick % every) return; let n = S.n[0]; const R = L.p.reach * (1 + world[0] * .5), b = buckets(L, 6, x, y, n, L.store), q = Math.ceil(R / 6), {gx, gy, gn} = L; gn.fill(0, 0, n); gx.fill(0, 0, n); gy.fill(0, 0, n); let lost = -1, idle = true;
    for (let f = 0; f < F; f++) { if (fo[f] <= 0) { if (++fo[f] >= 0) vines.feed(L, f); continue; }
      const X = fx[f], Y = fy[f], bx = Math.floor(X / 6), by = Math.floor(Y / 6); let best = R * R, who = -1;
      for (let j = Math.max(0, by - q); j <= Math.min(b.bh - 1, by + q); j++) for (let k = Math.max(0, bx - q); k <= Math.min(b.bw - 1, bx + q); k++) for (let i = b.head[j * b.bw + k]; i >= 0; i = b.next[i]) { const d = (x[i] - X) * (x[i] - X) + (y[i] - Y) * (y[i] - Y); if (d < best) { best = d; who = i; } }
      if (who < 0) { if (L.rand() < .1) lost = f; continue; } if (best < 4) { fo[f] = -900 - Math.floor(L.rand() * 1500); continue; } const s = 1 / Math.sqrt(best); gx[who] += (X - x[who]) * s; gy[who] += (Y - y[who]) * s; gn[who]++; }
    for (let i = 0, m = n; i < m && n < MAX; i++) if (gn[i]) { const a = gx[i] + (L.rand() - .5) * .5 + world[1], c = gy[i] + (L.rand() - .5) * .5 + world[2], l = Math.sqrt(a * a + c * c); if (l < .05) continue; const X = x[i] + a / l * .9, Y = y[i] + c / l * .9; if (!inside(L, X, Y)) continue; x[n] = X; y[n] = Y; up[n] = i; w[n] = 1; old[n] = 0; n++; idle = false; }
    S.n[0] = n;
    /* thickness: a branch carries all that grows from it. Parents always come before their children */
    for (let i = 0; i < n; i++) w[i] = 1; for (let i = n - 1; i > 0; i--) if (up[i] >= 0) w[up[i]] += w[i];
    if (n > 60 && L.rand() < .012 + L.p.wither * .05) { const i = Math.floor(L.rand() * n); if (old[i] > 500 && w[i] < 90) vines.prune(L, k => k === i); }
    if (L.tick % 24 === 0 && lost >= 0) vines.root(L, lost); else if (idle && L.tick % 40 === 0 && L.rand() < .5) vines.root(L); if (n > MAX - 200) vines.prune(L, k => k === Math.floor(n * .15));
  },
  /* drops the chosen nodes and everything that grows from them */
  prune(L, pick) { const {x, y, up, w, old, n} = L.s, to = new Int32Array(n[0]).fill(-1); let m = 0; for (let i = 0; i < n[0]; i++) { const u = up[i]; if (pick(i) || u >= 0 && to[u] < 0) continue; to[i] = m; x[m] = x[i]; y[m] = y[i]; w[m] = w[i]; old[m] = old[i]; up[m] = u < 0 ? -1 : to[u]; m++; } n[0] = m; if (!m) vines.root(L); },
  touch(L, X, Y, cut) { const {x, y, fx, fy, fo} = L.s; if (cut) vines.prune(L, i => (x[i] - X) * (x[i] - X) + (y[i] - Y) * (y[i] - Y) < 30); for (let i = 0, k = 0; i < fx.length && k < (cut ? 0 : 14); i++) if (fo[i] <= 0) { const a = X + (L.rand() - .5) * 14, b = Y + (L.rand() - .5) * 14; if (inside(L, a, b)) { fx[i] = a; fy[i] = b; fo[i] = 1; } k++; } },
  paint(L, o) { const {x, y, up, w, old, n} = L.s, leaf = L.leaf = L.leaf || new Uint8Array(MAX); clear(L, o); leaf.fill(1, 0, n[0]); for (let i = 0; i < n[0]; i++) if (up[i] >= 0) leaf[up[i]] = 0;
    for (let i = 0; i < n[0]; i++) { const r = .75 + Math.sqrt(w[i]) * .085; drop(L, o, x[i], y[i], r + 1.1 > 4.2 ? 4.2 : r + 1.1, .95, .25); }
    for (let i = 0; i < n[0]; i++) if (leaf[i] && old[i] > 60) { const g = old[i] > 400 ? 1 : old[i] / 400, a = i * 7919 % 100 / 100; if (a < L.p.bloom) drop(L, o, x[i], y[i], 1.2 + g * (1.6 + a * 2), 1.1, 1); } for (let j = 0; j < o.length; j += 4) if (o[j] > 1) o[j] = 1; },
};
