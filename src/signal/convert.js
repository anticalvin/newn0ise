/* Converters: what happens when a wire joins two different kinds of thing. Each one is a small node a person can open and change. */
import {field, volume, curve, clamp, sample} from './types.js';
import {surface} from './surface.js';
import {soundVolume, spectrum, strike, pictureSound} from './hear.js';
/* outlines filled in, even-odd, four samples a side */
export function fill(c, {w = 128, h = 128} = {}) { const f = field(w, h), K = Math.max(w, h), n = 3; for (let y = 0; y < h; y++) for (let s = 0; s < n; s++) { const Y = (y + (s + .5) / n) / K, xs = []; for (const {p} of c.paths) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const a = p[j + 1], b = p[i + 1]; if (a <= Y !== b <= Y) xs.push((p[j] + (Y - a) / (b - a) * (p[i] - p[j])) * K); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.floor(xs[k])); x < Math.min(w, Math.ceil(xs[k + 1])); x++) f.d[y * w + x] += Math.max(0, Math.min(x + 1, xs[k + 1]) - Math.max(x, xs[k])) / n; } for (let i = 0; i < f.d.length; i++) f.d[i] = clamp(f.d[i]); return f; }
/* lines of equal value, joined end to end */
export function contours(f, level = .5) {
  const {w, h, d} = f, K = Math.max(w, h), next = new Map(), G = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x], put = (a, b) => { const k = a[0].toFixed(3) + ',' + a[1].toFixed(3); if (!next.has(k)) next.set(k, []); next.get(k).push([a, b]); };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) { const a = G(x, y), b = G(x + 1, y), c = G(x + 1, y + 1), e = G(x, y + 1), m = (a > level) | (b > level) << 1 | (c > level) << 2 | (e > level) << 3; if (!m || m === 15) continue; const t = (p, q) => (level - p) / (q - p), N = [x + t(a, b), y], E = [x + 1, y + t(b, c)], S = [x + t(e, c), y + 1], W = [x, y + t(a, e)];
    ({1: () => put(W, N), 2: () => put(N, E), 3: () => put(W, E), 4: () => put(E, S), 5: () => { put(W, N); put(E, S); }, 6: () => put(N, S), 7: () => put(W, S), 8: () => put(S, W), 9: () => put(S, N), 10: () => { put(N, E); put(S, W); }, 11: () => put(S, E), 12: () => put(E, W), 13: () => put(E, N), 14: () => put(N, W)})[m](); }
  const out = []; for (const [k, list] of next) while (list.length) { let [a, b] = list.pop(); const p = [a[0], a[1]]; let closed = false; for (;;) { const q = b[0].toFixed(3) + ',' + b[1].toFixed(3); if (q === k) { closed = true; break; } p.push(b[0], b[1]); const l = next.get(q); if (!l || !l.length) break; b = l.pop()[1]; } if (p.length > 5) out.push({p: Float32Array.from(p, v => (v + .5) / K), closed}); } return curve(out);
}
export function relief(f, {depth = .22, cells = 110, floor = .05} = {}) { const k = cells / Math.max(f.w, f.h), w = Math.max(8, Math.round(f.w * k)), h = Math.max(8, Math.round(f.h * k)), n = Math.max(8, Math.round(cells * (depth + floor))), v = volume(w, h, n); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const top = (floor + sample(f, x / (w - 1), z / (h - 1)) * depth) * cells; for (let y = 0; y < n; y++) v.d[(y * w * h) + z * w + x] = clamp(top - y); } return v; }
/* what kind of life a picture suggests: busy pictures branch, soft ones fold, dark ones creep */
export function ruleOf(f) { let m = 0, e = 0; for (let y = 1; y < f.h; y++) for (let x = 1; x < f.w; x++) { const i = y * f.w + x; m += f.d[i]; e += Math.abs(f.d[i] - f.d[i - 1]) + Math.abs(f.d[i] - f.d[i - f.w]); } const n = (f.w - 1) * (f.h - 1); m /= n; e /= n; return {t: 'rule', rule: e > .16 ? 'cracks' : e > .08 ? 'vines' : m < .3 ? 'slime' : m > .65 ? 'folds' : 'coral', params: {}, bright: m, busy: e}; }
const living = l => { const o = new Float32Array(l.L.N * 4); l.L.rule.paint(l.L, o); const f = field(l.L.W, l.L.H); for (let i = 0; i < f.d.length; i++) f.d[i] = clamp(o[i * 4]); return f; };
const C = (from, to, label, p, run) => [from + '>' + to, {from, to, label, p, run}];
export const CONVERT = Object.fromEntries([
  C('sound', 'volume', 'Sound to body', {cells: 72, layers: 88, core: .24, reach: .72, twist: .15}, soundVolume),
  C('volume', 'mesh', 'Body to solid', {iso: .5, keep: 'most', size: .12}, surface),
  C('mesh', 'sound', 'Strike it', {seconds: 2.6, hard: .6}, strike),
  C('sound', 'field', 'Sound to picture', {across: 192, bands: 96}, spectrum),
  C('field', 'sound', 'Play the picture', {seconds: 4, low: 110, high: 3520}, pictureSound),
  C('curve', 'field', 'Fill the outline', {w: 128, h: 128}, fill),
  C('field', 'curve', 'Trace', {level: .5}, (f, p) => contours(f, p.level)),
  C('field', 'volume', 'Raise', {depth: .22, cells: 110, floor: .05}, relief),
  C('field', 'rule', 'How it grows', {}, ruleOf),
  C('field', 'light', 'When each pixel is', {amount: 1}, (f, p) => ({t: 'light', clock: {map: f, amount: p.amount}})),
  C('life', 'field', 'The living as a picture', {}, living),
  C('life', 'volume', 'Its whole life', {}, l => { if (!l.M || l.M.d.length < 2) throw new Error('It is too young. Let it live a few more seconds.'); const v = volume(l.L.W, l.L.H, l.M.d.length); l.M.d.forEach((d, k) => { for (let i = 0; i < d.length; i++) v.d[k * d.length + i] = d[i] / 255; }); return v; }),
  C('volume', 'field', 'Look through it', {at: .5}, (v, p) => { const k = Math.min(v.n - 1, Math.floor(clamp(p.at) * v.n)) * v.w * v.h; return field(v.w, v.h, v.d.slice(k, k + v.w * v.h)); }),
  C('mesh', 'points', 'Its corners', {}, m => ({t: 'points', p: m.pos})),
  C('field', 'number', 'How bright', {}, f => { let s = 0; for (const v of f.d) s += v; return s / f.d.length; })
]);
/* the shortest chain of converters between two kinds, or null */
export function route(a, b) { if (a === b) return []; const seen = new Set([a]); let line = [[a, []]]; while (line.length) { const next = []; for (const [at, way] of line) for (const [id, c] of Object.entries(CONVERT)) { if (c.from !== at || seen.has(c.to)) continue; const w = [...way, id]; if (c.to === b) return w; seen.add(c.to); next.push([c.to, w]); } line = next; } return null; }
