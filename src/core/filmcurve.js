// The film print: the ACES reference curve (Stephen Hill's fit), set so that mid grey stays where the light meter put it. Shadows get a toe, highlights roll off and lose colour the way film does, and no colour clips to a flat patch.
// `k` mixes it with the plain display curve of photographic.js: 0 is that picture exactly.
import { photoRGB } from './photographic.js';
const IN = [[.59719, .35458, .04823], [.07600, .90834, .01566], [.02840, .13383, .83777]], OUT = [[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]];
export const FILM_GAIN = 1.462;   // puts linear .18 back on .18
/* how much the very purest colours give up: dye in a print never gets as loud as a paint pot */
const SOFT = .26;
const mul = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), fit = v => (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081);
export function filmRGB(rgb, k = 1) { const plain = photoRGB(rgb), x = rgb.map(v => Number.isFinite(v) ? Math.max(0, Math.min(64, v)) * FILM_GAIN : 0), y = mul(OUT, mul(IN, x).map(fit)).map(v => Math.max(0, Math.min(1, v))); const hi = Math.max(...y), s = hi > 1e-4 ? (hi - Math.min(...y)) / hi : 0, t = Math.max(0, Math.min(1, (s - .62) / .38)), q = 1 - SOFT * t * t * (3 - 2 * t), l = .2126 * y[0] + .7152 * y[1] + .0722 * y[2]; return y.map((v, i) => plain[i] + (l + (v - l) * q - plain[i]) * k); }
const g3 = M => 'mat3(' + [0, 1, 2].map(c => M.map(r => r[c].toFixed(5)).join(',')).join(',') + ')';
export const FILM_GLSL = `
vec3 n0Film(vec3 x){ x = ${g3(IN)} * (clamp(x, 0., 64.) * ${FILM_GAIN.toFixed(3)}); x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .4329510) + .238081); x = clamp(${g3(OUT)} * x, 0., 1.); float hi = max(x.r, max(x.g, x.b)), s = hi > 1e-4 ? (hi - min(x.r, min(x.g, x.b))) / hi : 0.; return mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, 1. - ${SOFT} * smoothstep(.62, 1., s)); }
`;

/* the colourist's pass over a region's own grade: more depth and colour by day, and when the sun is low, gold in the light and teal in the shade */
export function cinemaGrade(g, { gold = 0, day = 1, interior = false } = {}) {
  if (!g || interior) return g; const k = Math.max(0, Math.min(1, day)), w = Math.max(0, Math.min(1, gold)), by = (v, t) => v.map((x, i) => x * (1 + w * (t[i] - 1))), dry = [1 + .03 * k, 1, 1 - .065 * k];   // shade by day a little less blue: tar is grey, not navy
  return { ...g, gain: by(g.gain, [1.085, .995, .83]), shade: by(g.shade, [.97, .995, 1.05]).map((x, i) => x * dry[i]), sat: g.sat * (1 + .03 * k), contrast: g.contrast * (1 + .06 * k + .03 * w) };
}
