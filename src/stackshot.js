/* Photos made of many frames. night: up to 20 frames are lined up and averaged, so noise falls and the picture can be lifted. trails: the brightest thing that was
   ever at each point stays, over a soft average. vanish: the middle value of nine moments, so anything that moves through disappears.
   The maths takes plain arrays and runs in node (tools/stackshot-test.mjs); capture() feeds it from a video. */
export const KINDS = {night: {label: 'Night', frames: 16, every: 70, side: 1920}, trails: {label: 'Trails', frames: 90, every: 45, side: 1920}, vanish: {label: 'Vanish', frames: 9, every: 520, side: 1440}};
export function luma(rgba, w, h, k) {   // k x k block means
  const W = Math.floor(w / k), H = Math.floor(h / k), o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = 0; j < k; j += k > 4 ? 2 : 1) for (let i = 0; i < k; i += k > 4 ? 2 : 1) { const p = ((y * k + j) * w + x * k + i) * 4; s += rgba[p] * .3 + rgba[p + 1] * .59 + rgba[p + 2] * .11; } const n = Math.ceil(k / (k > 4 ? 2 : 1)); o[y * W + x] = s / (n * n); } return {o, W, H};
}
/* how far b has moved against a, in pixels of these arrays, to a fraction of one. Exposure changes are ignored: means are taken out */
export function shift(a, b, W, H, reach, start = [0, 0]) {
  const step = Math.max(1, Math.round(Math.sqrt(W * H / 9000))), cost = (dx, dy) => { let s = 0, n = 0, m = 0; const m0 = Math.max(2, Math.abs(dx) + 1), n0 = Math.max(2, Math.abs(dy) + 1); const D = []; for (let y = n0; y < H - n0; y += step) for (let x = m0; x < W - m0; x += step) { const d = b[(y + dy) * W + x + dx] - a[y * W + x]; D.push(d); m += d; n++; } m /= n || 1; for (const d of D) s += Math.min(30, Math.abs(d - m)); return s / (n || 1); };
  let best = start.map(Math.round), c = cost(...best); const seen = new Map([[best.join(), c]]), at = (x, y) => { const k = x + ',' + y; if (!seen.has(k)) seen.set(k, cost(x, y)); return seen.get(k); };
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) { const v = at(best0(start[0]) + dx, best0(start[1]) + dy); if (v < c) { c = v; best = [best0(start[0]) + dx, best0(start[1]) + dy]; } }
  const sub = (l, m, r) => { const d = l - 2 * m + r; return d > 1e-6 ? Math.max(-.5, Math.min(.5, (l - r) / (2 * d))) : 0; }; return [best[0] + sub(at(best[0] - 1, best[1]), c, at(best[0] + 1, best[1])), best[1] + sub(at(best[0], best[1] - 1), c, at(best[0], best[1] + 1)), c];
}
const best0 = Math.round;
export function createStack(kind, w, h) {
  const N = w * h, k1 = Math.max(2, Math.round(Math.max(w, h) / 120)), k2 = Math.max(1, Math.round(Math.max(w, h) / 480)); let n = 0, ref = null, r1, r2, sum, wt, max, held = []; const moves = [];
  function add(px) {
    if (kind === 'vanish') { held.push(px); n++; return; }
    if (!n) { ref = px; sum = new Float32Array(N * 3); if (kind === 'night') wt = new Float32Array(N); else max = new Uint8ClampedArray(N * 3); r1 = luma(px, w, h, k1); r2 = luma(px, w, h, k2); }
    let dx = 0, dy = 0; if (kind === 'night' && n) { const c = luma(px, w, h, k1), a = shift(r1.o, c.o, r1.W, r1.H, 6), f = luma(px, w, h, k2), b = shift(r2.o, f.o, r2.W, r2.H, 3, [a[0] * k1 / k2, a[1] * k1 / k2]); dx = b[0] * k2; dy = b[1] * k2; } moves.push([dx, dy]);
    if (kind === 'trails') { for (let i = 0, p = 0, q = 0; i < N; i++, p += 4, q += 3) for (let c = 0; c < 3; c++) { const v = px[p + c]; sum[q + c] += v; if (v > max[q + c]) max[q + c] = v; } n++; return; }
    const ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy, a00 = (1 - fx) * (1 - fy), a10 = fx * (1 - fy), a01 = (1 - fx) * fy, a11 = fx * fy;
    for (let y = 0; y < h; y++) { const sy = y + iy; if (sy < 0 || sy >= h - 1) { if (n) continue; } for (let x = 0; x < w; x++) { const i = y * w + x, sx = x + ix; if (!n) { sum[i * 3] = px[i * 4]; sum[i * 3 + 1] = px[i * 4 + 1]; sum[i * 3 + 2] = px[i * 4 + 2]; wt[i] = 1; continue; } if (sx < 0 || sx >= w - 1) continue; const p = (sy * w + sx) * 4, q = p + w * 4, R = px[p] * a00 + px[p + 4] * a10 + px[q] * a01 + px[q + 4] * a11, G = px[p + 1] * a00 + px[p + 5] * a10 + px[q + 1] * a01 + px[q + 5] * a11, B = px[p + 2] * a00 + px[p + 6] * a10 + px[q + 2] * a01 + px[q + 6] * a11;
      /* what differs from the picture so far by more than noise was moving: it is left out, so it cannot leave a ghost */
      const m = 1 / wt[i], d = Math.abs(R - sum[i * 3] * m) + Math.abs(G - sum[i * 3 + 1] * m) + Math.abs(B - sum[i * 3 + 2] * m), k = d < 40 ? 1 : d > 110 ? 0 : (110 - d) / 70; if (k) { sum[i * 3] += R * k; sum[i * 3 + 1] += G * k; sum[i * 3 + 2] += B * k; wt[i] += k; } } } n++;
  }
  function finish() {
    const o = new Uint8ClampedArray(N * 4); if (kind === 'vanish') { const m = held.length, v = new Uint8Array(m); for (let p = 0; p < N * 4; p++) { if ((p & 3) === 3) { o[p] = 255; continue; } for (let k = 0; k < m; k++) { const x = held[k][p]; let j = k; while (j && v[j - 1] > x) { v[j] = v[j - 1]; j--; } v[j] = x; } o[p] = m & 1 ? v[m >> 1] : (v[(m >> 1) - 1] + v[m >> 1]) / 2; } held = []; return o; }
    if (kind === 'trails') { for (let i = 0; i < N; i++) { const q = i * 3, a = sum[q] / n * .3 + sum[q + 1] / n * .59 + sum[q + 2] / n * .11, b = max[q] * .3 + max[q + 1] * .59 + max[q + 2] * .11, t = Math.min(1, Math.max(0, (b - a - 10) / 60)); for (let c = 0; c < 3; c++) o[i * 4 + c] = sum[q + c] / n * (1 - t) + max[q + c] * t; o[i * 4 + 3] = 255; } return o; }
    const hist = new Uint32Array(256); for (let i = 0; i < N; i += 7) hist[Math.min(255, (sum[i * 3] * .3 + sum[i * 3 + 1] * .59 + sum[i * 3 + 2] * .11) / wt[i] | 0)]++; let c = 0, lo = 0, mid = 0; const T = Math.ceil(N / 7); for (let v = 0; v < 256; v++) { c += hist[v]; if (c < T * .004) lo = v; if (c < T * .5) mid = v; } lo = Math.min(lo, 14);
    const lift = Math.min(3.2, Math.max(1, 78 / Math.max(8, mid))) ** .8, curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = Math.max(0, (i / 1024 * 255 - lo) / (255 - lo)); curve[i] = 1 - Math.pow(1 - x, lift); }   // lifts the dark end and cannot clip the bright one
    for (let i = 0; i < N; i++) { const m = 1 / wt[i], R = sum[i * 3] * m, G = sum[i * 3 + 1] * m, B = sum[i * 3 + 2] * m, L = Math.max(1, R * .3 + G * .59 + B * .11), k = curve[Math.min(1024, L / 255 * 1024 | 0)] * 255 / L, s = .92; o[i * 4] = L * k + (R - L) * k * s; o[i * 4 + 1] = L * k + (G - L) * k * s; o[i * 4 + 2] = L * k + (B - L) * k * s; o[i * 4 + 3] = 255; }
    return o;
  }
  return {add, finish, get n() { return n; }, moves};
}
/* reads frames from a playing video. progress(0..1, seconds left); a stop() that returns true ends early with what there is */
export async function capture(kind, video, {progress = () => {}, stop = () => false} = {}) {
  const K = KINDS[kind], vw = video.videoWidth, vh = video.videoHeight; if (!vw) throw new Error('The camera is not ready yet.'); const k = Math.min(1, K.side / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', {willReadFrequently: true}), S = createStack(kind, w, h), total = K.frames * K.every, t0 = performance.now();
  for (let i = 0; i < K.frames; i++) { g.drawImage(video, 0, 0, w, h); S.add(g.getImageData(0, 0, w, h).data); const spent = performance.now() - t0; progress(Math.min(1, Math.max((i + 1) / K.frames, spent / total)), Math.max(0, (total - spent) / 1000)); if ((stop() && i >= 2) || (i >= 3 && spent > total * 1.6)) break; await new Promise(r => setTimeout(r, Math.max(4, (i + 1) * K.every - (performance.now() - t0)))); }
  g.putImageData(new ImageData(S.finish(), w, h), 0, 0); return {canvas: cv, frames: S.n};
}
