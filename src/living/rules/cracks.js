/* Cracks (after Jared Tarbell's Substrate): a line runs until it meets another, then a new one leaves at a right angle. Old lines close again. */
import {DX, DY, inside, around} from './kit.js';
export const cracks = {
  name: 'Cracks', about: 'Lines run, meet, and slowly close again', params: {tips: [.5, .1, 1, 'Lines at once'], bend: [.15, 0, 1, 'Bend'], heal: [.5, 0, 1, 'Healing']},
  init(L) { const S = L.s, n = 6 + Math.round(L.p.tips * 60); S.x = new Float32Array(n); S.y = new Float32Array(n); S.d = new Float32Array(n); S.b = new Float32Array(n); S.c = new Float32Array(L.N); S.a = new Int32Array(L.N).fill(-1); S.z = new Float32Array(L.N); for (let i = 0; i < n; i++) cracks.start(L, i); },
  start(L, i) { const {x, y, d, b, c, a} = L.s; let j = L.spot(); for (let k = 0; k < 40 && a[j] < 0; k++) j = L.spot(); const h = a[j] < 0 ? Math.floor(L.rand() * 4) * 16 + 5 : a[j] + (L.rand() < .5 ? 16 : 48) + Math.floor(L.rand() * 3) - 1; x[i] = j % L.W + .5; y[i] = Math.floor(j / L.W) + .5; d[i] = h & 63; b[i] = (L.rand() - .5) * L.p.bend * (L.rand() < .4 ? 1.2 : .1); x[i] += DX[h & 63] * 1.6; y[i] += DY[h & 63] * 1.6; for (let r = 0; r < 5; r++) { const X = x[i] + DX[h & 63] * r, Y = y[i] + DY[h & 63] * r; if (!inside(L, X, Y) || a[Math.floor(Y) * L.W + Math.floor(X)] >= 0) { d[i] = -1; return; } } },
  step(L) {
    const {x, y, d, b, c, a, z, world: w} = L.s, n = x.length, v = (.35 + .35 * w[3]) * (1 + w[0] * 2), f = 1 - (.0002 + L.p.heal * .0022);
    for (let i = 0; i < n; i++) { if (d[i] < 0) { if (L.rand() < .25) cracks.start(L, i); continue; } d[i] += b[i]; if (d[i] >= 64) d[i] -= 64; else if (d[i] < 0) d[i] += 64; const k = Math.floor(d[i]) & 63, X = x[i] + DX[k] * v, Y = y[i] + DY[k] * v; if (!inside(L, X, Y)) { cracks.start(L, i); continue; }
      const j = Math.floor(Y) * L.W + Math.floor(X); if (a[j] >= 0) { const e = (a[j] - k) & 63; if (e > 4 && e < 60) { cracks.start(L, i); continue; } } x[i] = X; y[i] = Y; a[j] = k; c[j] = 1;
      const s = (k + 16) & 63; let g = .5; for (let r = 1; r < 14; r++) { const sx = X + DX[s] * r, sy = Y + DY[s] * r; if (!inside(L, sx, sy)) break; const q = Math.floor(sy) * L.W + Math.floor(sx); if (a[q] >= 0) break; z[q] += (1 - z[q]) * .05 * g; g *= .88; } }
    for (const j of L.cells) { c[j] *= f; z[j] *= .9994; if (a[j] >= 0 && c[j] < .18) { a[j] = -1; c[j] = 0; } }
  },
  touch(L, X, Y, cut) { const {c, a, z, x, y, d} = L.s; if (cut) around(L, X, Y, 8, i => { c[i] = 0; a[i] = -1; z[i] = 0; }); else if (inside(L, X, Y)) for (let k = 0; k < 5; k++) { const i = Math.floor(L.rand() * x.length); x[i] = X; y[i] = Y; d[i] = Math.floor(k * 12.8 + L.rand() * 6); } },
  paint(L, o) { const {c, z} = L.s, W = L.W; o.fill(0); for (let i = W + 1, n = L.N - W - 1; i < n; i++) { const j = i * 4; o[j + 2] = L.soft[i]; const v = c[i] * .62 + (c[i - 1] + c[i + 1] + c[i - W] + c[i + W]) * .3 + (c[i - W - 1] + c[i - W + 1] + c[i + W - 1] + c[i + W + 1]) * .1, s = z[i] * .4; if (!L.mask[i]) { o[j] = v > .5 ? .2 : 0; continue; } o[j] = v > s ? v > 1 ? 1 : v : s; o[j + 1] = v > .3 ? .55 + .45 * c[i] : z[i] * .5; } },
};
