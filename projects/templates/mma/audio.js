// MMA sounds, registered into Core's shared synth palette (src/core/synthaudio.js) so they go through the same mixer, compressor and voice limit as every game.
// Procedural, no files, so no licence to carry. Honest status: stand-ins for recorded Foley; slice 2 adds shoes on canvas, fabric, room tone and cage rattle.
import { SOUNDS } from '../../../src/core/synthaudio.js';
const SR = 44100; let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mk = (len, fn) => { const n = Math.floor(len * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(i / SR, i); return a; };
const lp = (a, k) => { let y = 0; for (let i = 0; i < a.length; i++) { y += (a[i] - y) * k; a[i] = y; } return a; };
const hp = (a, k) => { let y = 0; for (let i = 0; i < a.length; i++) { y += (a[i] - y) * k; a[i] -= y; } return a; };
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) * d));
const norm = (a, p = 0.85) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < a.length; i++) a[i] *= p / m; return a; };
const mix = (a, b, g = 1) => { for (let i = 0; i < b.length && i < a.length; i++) a[i] += b[i] * g; return a; };
Object.assign(SOUNDS, {
  mma_whoosh: () => norm(hp(lp(mk(0.28, t => (rnd() * 2 - 1) * Math.sin(Math.PI * Math.min(1, t / 0.28)) ** 2), 0.28), 0.02), 0.5),               // a miss: air only
  mma_guard: () => norm(mix(lp(mk(0.22, t => (rnd() * 2 - 1) * env(t, 0.001, 40)), 0.12), mk(0.22, t => Math.sin(2 * Math.PI * 95 * t) * env(t, 0.002, 28)), 0.8), 0.7), // forearm: dull and short
  mma_clean: () => norm(mix(lp(mk(0.3, t => (rnd() * 2 - 1) * env(t, 0.0008, 34)), 0.5), mk(0.3, t => Math.sin(2 * Math.PI * (160 - 90 * t) * t) * env(t, 0.001, 20) * 1.1), 1), 0.95), // flesh: bright slap plus body
  mma_clean_heavy: () => norm(mix(lp(mk(0.5, t => (rnd() * 2 - 1) * env(t, 0.001, 22)), 0.4), mk(0.5, t => Math.sin(2 * Math.PI * (110 - 60 * t) * t) * env(t, 0.002, 13) * 1.3), 1), 1),
  mma_bell: () => norm(mk(1.6, t => (Math.sin(2 * Math.PI * 880 * t) * 0.6 + Math.sin(2 * Math.PI * 1320 * t) * 0.35 + Math.sin(2 * Math.PI * 2190 * t) * 0.2) * env(t, 0.002, 2.6)), 0.55),
  mma_step: () => norm(lp(mk(0.1, t => (rnd() * 2 - 1) * env(t, 0.002, 45)), 0.1), 0.35),                                                         // soft shoe on canvas
  mma_grunt: () => norm(lp(mk(0.22, t => (rnd() * 0.6 + Math.sin(2 * Math.PI * (120 - 40 * t) * t)) * env(t, 0.01, 12)), 0.2), 0.5),
  mma_gassed: () => norm(lp(mk(0.3, t => (rnd() * 2 - 1) * env(t, 0.05, 9)), 0.06), 0.35),
});
export const MMA_SOUNDS = ['mma_whoosh', 'mma_guard', 'mma_clean', 'mma_clean_heavy', 'mma_bell', 'mma_step', 'mma_grunt', 'mma_gassed'];
