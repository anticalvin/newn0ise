/* One real object that casts a different picture from each side. Start from the crossing of the pushed-through outlines, then mend what cannot be:
   a row where one picture is empty and the other is not, and pieces that would float. Method read in Shadow Art (Mitra and Pauly, 2009); this is our own simpler version. */
import {field, volume, resize} from './types.js';
import {pieces} from './surface.js';
/* cuts away the empty border and stands the picture on the bottom line, filling the full height */
export function fit(f, w, h, cut = .5) {
  let x0 = f.w, x1 = -1, y0 = f.h, y1 = -1; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.d[y * f.w + x] > cut) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < 0) throw new Error('One of the pictures is empty.');
  const a = x1 - x0 + 1, b = y1 - y0 + 1, k = Math.min(w / a, h / b), nw = Math.max(1, Math.round(a * k)), c = field(a, b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) c.d[y * a + x] = f.d[(y + y0) * f.w + x + x0]; const r = resize(c, nw, h), o = field(w, h), off = (w - nw) >> 1; for (let y = 0; y < h; y++) for (let x = 0; x < nw; x++) o.d[y * w + x + off] = r.d[y * nw + x] > cut ? 1 : 0; return o;
}
export function cast(v, side) { const {w, h, n, d} = v, o = side === 'top' ? field(w, h) : field(side === 'front' ? w : h, n); for (let y = 0, i = 0; y < n; y++) for (let z = 0; z < h; z++) for (let x = 0; x < w; x++, i++) if (d[i] > .5) o.d[side === 'top' ? z * w + x : (n - 1 - y) * o.w + (side === 'front' ? x : z)] = 1; return o; }
export const match = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.d.length; k++) { const p = a.d[k] > .5, q = b.d[k] > .5; if (p && q) i++; if (p || q) u++; } return u ? i / u : 1; };
export function carve(front, side, top = null, {cells = 72, foot = 2, rod = 2} = {}) {
  const N = cells, F = fit(front, N, N), S = fit(side, N, N), U = top && fit(top, N, N), v = volume(N, N, N), row = (p, y) => { const o = []; for (let i = 0; i < N; i++) if (p.d[y * N + i]) o.push(i); return o; };
  const want = {front: F, side: S, ...(U ? {top: U} : {})}; let mended = 0;
  for (let y = 0; y < N; y++) { const r = N - 1 - y; let a = row(F, r), b = row(S, r); if (!a.length && !b.length) a = b = [N >> 1, (N >> 1) - 1]; else if (!a.length || !b.length) { mended++; const s = a.length ? b : a, o = a.length ? S : F; let c = N >> 1; for (let k = 1; k < N; k++) { const q = [r - k, r + k].filter(q => q >= 0 && q < N).map(q => row(o, q)).find(q => q.length); if (q) { c = q[q.length >> 1]; break; } } for (let k = 0; k < rod; k++) s.push(Math.min(N - 1, c + k)); }
    for (const z of b) for (const x of a) if (!U || U.d[z * N + x]) v.d[(y * N + z) * N + x] = 1; }
  if (U) for (const [p, s] of [[F, 'front'], [S, 'side']]) { const c = cast(v, s); for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) if (p.d[r * N + i] && !c.d[r * N + i]) { const q = s === 'front' ? row(S, r) : row(F, r); if (!q.length) continue; const m = q[q.length >> 1]; v.d[((N - 1 - r) * N + (s === 'front' ? m : i)) * N + (s === 'front' ? i : m)] = 1; mended++; } }
  for (let y = 0; y < foot; y++) { let x0 = N, x1 = 0, z0 = N, z1 = 0; for (let y2 = 0; y2 < N; y2++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (v.d[(y2 * N + z) * N + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) v.d[(y * N + z) * N + x] = 1; }
  /* rods hold up whatever floats, dropped where they show least: under the piece's own lowest cell, down to the next solid */
  let rods = 0; for (let go = 0; go < 400; go++) { const {tag, size} = pieces(v), base = tag[0] || tag.find(t => t); if (size.length <= 2) break; const low = new Map(); for (let i = 0; i < tag.length; i++) if (tag[i] && tag[i] !== base && !low.has(tag[i])) low.set(tag[i], i); if (!low.size) break; for (const i of low.values()) { const x = i % N, z = Math.floor(i / N) % N; for (let y = Math.floor(i / N / N) - 1; y >= 0; y--) { const j = (y * N + z) * N + x; if (v.d[j]) break; v.d[j] = 1; if (x + 1 < N) v.d[j + 1] = 1; if (z + 1 < N) v.d[j + N] = 1; } rods++; } }
  const score = Object.fromEntries(Object.entries(want).map(([k, p]) => [k, match(cast(v, k), p)])); return {volume: v, want, score, mended, rods};
}
