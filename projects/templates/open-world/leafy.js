// Bushes with leaves on them. Many of the packed models draw a shrub as a smooth green egg. leafy() finds those eggs in a model and covers each with leaves, over its own shape made smaller and darker,
// so there is depth between them. It runs once a model, when the model is first needed, so nothing more is downloaded. Pure sums over arrays: node can test it.
const NOT = /^(CR\d|TW\d|CITY|BC\d|DUR\d|V\d\d-|AL\d)|bag|refuse|helmet|carousel|fruit|produce|fabric|parasol|bin|bucket|tank|ball|tent/i;
const MOST = 2000;
const rnd = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
/* the smooth green eggs of a model: [{ v: its corners, c: middle, h: half sizes, col }] */
export function eggs(g) {
  const n = g.p.length / 3, green = i => { const r = g.c[i * 3], e = g.c[i * 3 + 1], b = g.c[i * 3 + 2]; return e > r * 1.12 && e > b * 1.12; }; let any = false; for (let i = 0; i < n && !any; i++) any = green(i); if (!any) return [];
  const ids = new Map(), at = new Int32Array(n), up = []; for (let i = 0; i < n; i++) { const k = ((Math.round(g.p[i * 3] * 1000) + 32768) * 65536 + Math.round(g.p[i * 3 + 1] * 1000) + 32768) * 65536 + Math.round(g.p[i * 3 + 2] * 1000) + 32768; let j = ids.get(k); if (j === undefined) { ids.set(k, j = up.length); up.push(j); } at[i] = j; }
  const root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }; for (let t = 0; t < g.i.length; t += 3) { const a = root(at[g.i[t]]); up[root(at[g.i[t + 1]])] = a; up[root(at[g.i[t + 2]])] = a; }
  const parts = new Map(); for (let i = 0; i < n; i++) { const r = root(at[i]); let q = parts.get(r); if (!q) parts.set(r, q = { v: [], t: 0, g: 0 }); q.v.push(i); if (green(i)) q.g++; } for (let t = 0; t < g.i.length; t += 3) parts.get(root(at[g.i[t]])).t++;
  const out = []; for (const q of parts.values()) {
    if (q.t < 48 || q.t > 340 || q.g < q.v.length * .8) continue; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], col = [0, 0, 0]; for (const i of q.v) for (let a = 0; a < 3; a++) { const x = g.p[i * 3 + a]; lo[a] = Math.min(lo[a], x); hi[a] = Math.max(hi[a], x); col[a] += g.c[i * 3 + a] / q.v.length; }
    const h = lo.map((x, a) => (hi[a] - x) / 2), c = lo.map((x, a) => (hi[a] + x) / 2); if (Math.min(...h) < .07) continue; let m = 0, s = 0; const d = q.v.map(i => Math.hypot((g.p[i * 3] - c[0]) / h[0], (g.p[i * 3 + 1] - c[1]) / h[1], (g.p[i * 3 + 2] - c[2]) / h[2])); for (const x of d) m += x / d.length; for (const x of d) s += (x - m) ** 2 / d.length;
    if (m > .955 && m < 1.13 && Math.sqrt(s) < .085) out.push({ v: q.v, c, h, col });
  } return out;
}
export function leafy(g, name = '', budget = null) {
  if (NOT.test(name) || !g?.i?.length) return g; const E = eggs(g); if (!E.length) return g;
  const size = E.map(e => { const [a, b, c] = e.h, p = 1.6; return 4 * Math.PI * (((a * b) ** p + (a * c) ** p + (b * c) ** p) / 3) ** (1 / p); }); let want = size.map(s => Math.max(30, Math.min(420, 44 + s * 90))); const sum = want.reduce((a, b) => a + b, 0); if (sum > MOST) want = want.map(x => x * MOST / sum); want = want.map(Math.round);
  if (budget) { want = want.map(x => Math.min(x, budget.perEgg)); const total = want.reduce((a,b) => a+b,0); if (total > budget.total) want = want.map(x => Math.floor(x * budget.total / total)); if (want.some(x => x < 1)) return g; }
  const N = g.p.length / 3, L = want.reduce((a, b) => a + b, 0), p = new Float32Array((N + L * 4) * 3), n = new Float32Array(p.length), c = new Uint16Array(p.length), I = N + L * 4 > 65535 ? Uint32Array : Uint16Array, ix = new I(g.i.length + L * 6); p.set(g.p); n.set(g.n); c.set(g.c); ix.set(g.i); let v = N, t = g.i.length;
  E.forEach((e, k) => {
    for (const i of e.v) for (let a = 0; a < 3; a++) { p[i * 3 + a] = e.c[a] + (g.p[i * 3 + a] - e.c[a]) * .84; c[i * 3 + a] = g.c[i * 3 + a] * .36; }
    const r = rnd(7919 * (k + 1) + Math.round(e.c[0] * 977 + e.c[2] * 613)), w = want[k], len = 1.95 * Math.sqrt(size[k] / w);
    for (let j = 0; j < w; j++) {
      const y = 1 - 2 * (j + .5) / w, a = j * 2.39996 + r() * .7, f = Math.sqrt(1 - y * y), u = [f * Math.cos(a), y, f * Math.sin(a)], q = [0, 1, 2].map(o => u[o] / e.h[o]), l = Math.hypot(...q), m = q.map(x => x / l), z = [r() - .5, r() - .35, r() - .5], d = m.map((x, o) => x * .62 + z[o] * 1.5), D = Math.hypot(...d); for (let o = 0; o < 3; o++) d[o] /= D;
      const s = [d[1] * m[2] - d[2] * m[1], d[2] * m[0] - d[0] * m[2], d[0] * m[1] - d[1] * m[0]], S = Math.hypot(...s) || 1, G = len * (.75 + r() * .5), W = G * .27, b = [0, 1, 2].map(o => e.c[o] + u[o] * e.h[o] * (.84 + r() * .06)), tone = (.72 + .34 * r()) * (.86 + .24 * u[1]), warm = .88 + r() * .3;
      const pt = [b, [0, 1, 2].map(o => b[o] + d[o] * G * .45 + s[o] / S * W + m[o] * G * .05), [0, 1, 2].map(o => b[o] + d[o] * G * .45 - s[o] / S * W + m[o] * G * .05), [0, 1, 2].map(o => b[o] + d[o] * G)];
      for (const [K, P] of pt.entries()) { const o = (v + K) * 3, T = tone * (K ? 1.08 : .8); for (let A = 0; A < 3; A++) { p[o + A] = P[A]; n[o + A] = m[A]; c[o + A] = Math.min(65535, e.col[A] * T * (A ? 1 : warm)); } } ix.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], t); v += 4; t += 6;
    }
  });
  return { ...g, p, n, c, i: ix };
}

// Narrow, measured packed far fixes only. No blanket heuristic changes.
const PACKED_FAR_LEAVES = new Set(['PN28-street-amenity-planter-seat-edge', 'SC03-street-cafe']);
export const leafyFar = (g,name) => PACKED_FAR_LEAVES.has(name) ? leafy(g,name,{perEgg:30,total:120}) : g;
