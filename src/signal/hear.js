/* Sound turned into shape and shape turned into sound. */
import {volume, field, sound, clamp} from './types.js';
export function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += l) { const j = i + h, r = re[j] * c - im[j] * s, q = re[j] * s + im[j] * c; re[j] = re[i] - r; im[j] = im[i] - q; re[i] += r; im[i] += q; } } } }
/* time across, low notes at the bottom row, spaced the way ears hear them */
export function spectrum(s, {across = 96, bands = 48, low = 60, high = 9000} = {}) {
  const N = 2048, f = field(across, bands), re = new Float32Array(N), im = new Float32Array(N), top = Math.min(high, s.rate * .48); let most = 1e-9;
  for (let x = 0; x < across; x++) { const at = Math.floor((s.d.length - N) * x / Math.max(1, across - 1)); im.fill(0); for (let i = 0; i < N; i++) re[i] = (s.d[at + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); fft(re, im);
    for (let b = 0; b < bands; b++) { const a = low * Math.pow(top / low, b / bands), z = low * Math.pow(top / low, (b + 1) / bands), i0 = Math.max(1, Math.floor(a * N / s.rate)), i1 = Math.max(i0 + 1, Math.ceil(z * N / s.rate)); let m = 0; for (let i = i0; i < i1 && i < N / 2; i++) m = Math.max(m, re[i] * re[i] + im[i] * im[i]); m = Math.sqrt(m) * Math.sqrt(1 + b / bands * 6); f.d[(bands - 1 - b) * across + x] = m; if (m > most) most = m; } }
  for (let i = 0; i < f.d.length; i++) f.d[i] = clamp(1 + Math.log10(f.d[i] / most + 1e-6) / 2.2); return f;
}
/* a sound as a thing: time climbs, low notes face you, high notes face away, loudness pushes the wall out */
export function soundVolume(s, {cells = 72, layers = 88, core = .24, reach = .72, twist = .15} = {}) {
  const bands = 40, f = spectrum(s, {across: layers, bands}), v = volume(cells, cells, layers), c = (cells - 1) / 2; for (let p = 0; p < 2; p++) { const o = f.d.slice(); for (let y = 0; y < bands; y++) for (let x = 0; x < layers; x++) { const g = (a, b) => o[clamp(b, 0, bands - 1) * layers + clamp(a, 0, layers - 1)]; f.d[y * layers + x] = g(x, y) * .4 + (g(x - 1, y) + g(x + 1, y) + g(x, y - 1) + g(x, y + 1)) * .15; } }
  for (let l = 0; l < layers; l++) for (let z = 0; z < cells; z++) for (let x = 0; x < cells; x++) { const a = x - c, b = z - c, r = Math.sqrt(a * a + b * b) / c, an = Math.atan2(a, b) + l / layers * twist * Math.PI * 2, k = Math.abs(((an / Math.PI) % 2 + 3) % 2 - 1) * (bands - 1), i = Math.floor(k), t = k - i, y0 = bands - 1 - i, y1 = Math.max(0, y0 - 1), e = f.d[y0 * layers + l] * (1 - t) + f.d[y1 * layers + l] * t; v.d[(l * cells + z) * cells + x] = clamp(.5 + (core + e * (reach - core) - r) * c * .5); }
  return v;
}
/* the notes of a solid: a net of springs through its skin, and how that net can shake. Bend or stretch it and the notes move */
export function notesOf(m, {points = 44, count = 12} = {}) {
  const n = m.pos.length / 3, pick = [0], far = new Float32Array(n).fill(1e9), d2 = (a, b) => { const x = m.pos[a * 3] - m.pos[b * 3], y = m.pos[a * 3 + 1] - m.pos[b * 3 + 1], z = m.pos[a * 3 + 2] - m.pos[b * 3 + 2]; return x * x + y * y + z * z; };
  while (pick.length < Math.min(points, n)) { const l = pick[pick.length - 1]; let b = 0, bd = -1; for (let i = 0; i < n; i++) { const q = d2(i, l); if (q < far[i]) far[i] = q; if (far[i] > bd) { bd = far[i]; b = i; } } if (bd <= 0) break; pick.push(b); }
  const N = pick.length, A = Array.from({length: N}, () => new Float64Array(N)); let mean = 0; for (let i = 0; i < N; i++) { const near = pick.map((p, j) => [d2(pick[i], p), j]).filter(q => q[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, 6); for (const [q, j] of near) { const k = 1 / Math.max(q, 1e-12); mean += Math.sqrt(q); if (!A[i][j]) { A[i][j] = A[j][i] = -k; A[i][i] += k; A[j][j] += k; } } }
  for (let sweep = 0; sweep < 30; sweep++) { let off = 0; for (let p = 0; p < N; p++) for (let q = p + 1; q < N; q++) { const a = A[p][q]; off += a * a; if (Math.abs(a) < 1e-9) continue; const th = (A[q][q] - A[p][p]) / (2 * a), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < N; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; } for (let k = 0; k < N; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y; } } if (off < 1e-6) break; }
  const top = A.map((r, i) => r[i]).filter(v => v > 1e-3).sort((a, b) => a - b).map(v => Math.sqrt(v)); return top.slice(0, count).map(v => v * 3.2);   // a 12 cm piece lands in the middle of a piano
}
export function strike(m, {rate = 44100, seconds = 2.6, hard = .6} = {}) {
  const f = notesOf(m), d = new Float32Array(Math.floor(rate * seconds)); f.forEach((hz, i) => { if (hz > rate * .45) return; const g = Math.pow(.5 + hard * .5, i) / (1 + i * .35), k = 2.2 + hz / 420, w = 2 * Math.PI * hz / rate; for (let j = 0; j < d.length; j++) d[j] += Math.sin(w * j) * g * Math.exp(-k * j / rate); });
  let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); if (p) for (let i = 0; i < d.length; i++) d[i] = d[i] / p * .9 * Math.min(1, i / 40); return sound(rate, d);
}
/* a picture played from left to right, up is high */
export function pictureSound(f, {rate = 22050, seconds = 4, low = 110, high = 3520} = {}) {
  const V = Math.min(36, f.h), d = new Float32Array(rate * seconds); for (let v = 0; v < V; v++) { const hz = low * Math.pow(high / low, 1 - v / (V - 1 || 1)), w = 2 * Math.PI * hz / rate, y = Math.floor(v / (V - 1 || 1) * (f.h - 1)); for (let i = 0; i < d.length; i++) { const x = i / d.length * (f.w - 1), j = Math.floor(x), a = f.d[y * f.w + j], b = f.d[y * f.w + Math.min(f.w - 1, j + 1)], g = a + (b - a) * (x - j); if (g > .02) d[i] += Math.sin(w * i + v * 1.7) * g * g; } }
  let p = 1e-9; for (const v of d) p = Math.max(p, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= .9 / p; return sound(rate, d);
}
