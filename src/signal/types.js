/* Signals: the kinds of thing a wire can carry. Pure data, no page, no three.js, runs in Node.
   number  a JS number                          event  {t:'event', at:[tick…], v:[0..1…]}
   field   {t:'field', w, h, d}   0..1 values   volume {t:'volume', w, h, n, d}   0..1 values, n layers
   curve   {t:'curve', paths:[{p:[x,y,…], closed}]}   0..1 across the longer side
   points  {t:'points', p:[x,y,z,…]}            mesh   {t:'mesh', pos, idx}
   sound   {t:'sound', rate, d}   -1..1         rule   {t:'rule', rule, params}
   light   {t:'light', …film fields}            life   {t:'life', L}   a running organism */
export const TYPES = ['number', 'event', 'field', 'volume', 'curve', 'points', 'mesh', 'sound', 'rule', 'light', 'life'];
export const typeOf = v => typeof v === 'number' ? 'number' : v && TYPES.includes(v.t) ? v.t : null;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const field = (w, h, d = new Float32Array(w * h)) => ({t: 'field', w, h, d});
export const volume = (w, h, n, d = new Float32Array(w * h * n)) => ({t: 'volume', w, h, n, d});
export const curve = paths => ({t: 'curve', paths});
export const mesh = (pos, idx) => ({t: 'mesh', pos, idx});
export const sound = (rate, d) => ({t: 'sound', rate, d});
/* smooth reading between cells; u and v are 0..1 */
export function sample(f, u, v) {
  const x = clamp(u) * (f.w - 1), y = clamp(v) * (f.h - 1), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, r = Math.min(i + 1, f.w - 1), s = Math.min(j + 1, f.h - 1) * f.w, o = j * f.w;
  return (f.d[o + i] * (1 - a) + f.d[o + r] * a) * (1 - b) + (f.d[s + i] * (1 - a) + f.d[s + r] * a) * b;
}
export function resize(f, w, h) { if (f.w === w && f.h === h) return f; const o = field(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++) o.d[i++] = sample(f, w > 1 ? x / (w - 1) : 0, h > 1 ? y / (h - 1) : 0); return o; }
