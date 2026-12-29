/* 64 directions by turning one step at a time: no sin or cos, whose last digits differ between machines */
export const DX = new Float32Array(64), DY = new Float32Array(64);
{ const c = 0.9951847266721969, s = 0.0980171403295606; let x = 1, y = 0; for (let i = 0; i < 64; i++) { DX[i] = x; DY[i] = y; const n = x * c - y * s; y = x * s + y * c; x = n; } }
/* a wave made of straight lines, 0..1..0 */
export const tri = v => { v -= Math.floor(v); return v < .5 ? v * 2 : 2 - v * 2; };
export const inside = (L, x, y) => x >= 1 && y >= 1 && x < L.W - 1 && y < L.H - 1 && L.mask[Math.floor(y) * L.W + Math.floor(x)] === 1;
export function around(L, x, y, r, fn) { const x0 = Math.max(1, Math.floor(x - r)), x1 = Math.min(L.W - 2, Math.ceil(x + r)), y0 = Math.max(1, Math.floor(y - r)), y1 = Math.min(L.H - 2, Math.ceil(y + r)); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = (i + .5 - x) * (i + .5 - x) + (j + .5 - y) * (j + .5 - y); if (d < r * r) fn(j * L.W + i, 1 - d / (r * r)); } }
/* soft round drop onto the painted picture. Overlaps join; the colour follows whoever covers most */
export function drop(L, out, x, y, r, amount, colour) { around(L, x, y, r, (i, k) => { const v = k * k * amount, o = i * 4, a = out[o]; out[o] = a + v * (1 - a * .5); if (v > 0) out[o + 1] = (out[o + 1] * a + colour * v) / (a + v); }); }
export function clear(L, out) { const {N, soft} = L; for (let i = 0, o = 0; i < N; i++, o += 4) { out[o] = 0; out[o + 1] = 0; out[o + 2] = soft[i]; out[o + 3] = 0; } }
/* who is near: a linked list per square of `size` cells */
export function buckets(L, size, xs, ys, n, store) {
  const bw = Math.ceil(L.W / size), bh = Math.ceil(L.H / size); let b = store.b; if (!b || b.head.length !== bw * bh || b.next.length < n) b = store.b = {bw, bh, size, head: new Int32Array(bw * bh), next: new Int32Array(Math.max(n, 16))};
  b.head.fill(-1); for (let i = n - 1; i >= 0; i--) { const c = Math.floor(ys[i] / size) * bw + Math.floor(xs[i] / size); b.next[i] = b.head[c]; b.head[c] = i; } return b;
}
/* pushes a mover back towards the middle of the body near its rim */
export function hold(L, x, y, k, v) { const i = Math.floor(y) * L.W + Math.floor(x), s = L.soft[i]; if (s < .85) { v[0] += (L.soft[i + 1] - L.soft[i - 1]) * k * (1 - s); v[1] += (L.soft[i + L.W] - L.soft[i - L.W]) * k * (1 - s); } }
