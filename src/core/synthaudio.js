import { stream } from './rng.js';
const RND = stream('core/synthaudio');
// Synthesised game audio with spatial falloff. Every sound is generated into an AudioBuffer once (noise bursts, resonators, partials): nothing is downloaded,
// so there is no asset licence to carry. Positional sounds go through a PannerNode (inverse distance), the listener follows the camera.
// Honest status: a procedural palette, not recorded Foley. It is good for guns, clicks, steps and groans, and plain for everything else.
const SR = 44100;
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) * d));
function mk(len, fn) { const n = Math.floor(len * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(i / SR, i, n); return a; }
function lowpass(a, k) { let y = 0; for (let i = 0; i < a.length; i++) { y += (a[i] - y) * k; a[i] = y; } return a; }
function resonator(a, f, q, mix = 1) { const w = 2 * Math.PI * f / SR, r = 1 - w / (2 * q), c = 2 * r * Math.cos(w); let y1 = 0, y2 = 0; const k = (1 - r) * 2; for (let i = 0; i < a.length; i++) { const y = k * a[i] + c * y1 - r * r * y2; y2 = y1; y1 = y; a[i] = a[i] * (1 - mix) + y * mix; } return a; }
function add(a, b, off = 0, g = 1) { for (let i = 0; i < b.length && i + off < a.length; i++) a[i + off] += b[i] * g; return a; }
function norm(a, peak = 0.9) { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); if (m > 0) for (let i = 0; i < a.length; i++) a[i] *= peak / m; return a; }

export const SOUNDS = {
  shot_pistol: () => norm(add(lowpass(mk(0.5, t => (rnd() * 2 - 1) * env(t, 0.001, 22)), 0.5), mk(0.5, t => Math.sin(2 * Math.PI * (130 - 80 * t) * t) * env(t, 0.002, 14) * 0.9), 0, 1)),
  shot_revolver: () => norm(add(lowpass(mk(0.8, t => (rnd() * 2 - 1) * env(t, 0.001, 12)), 0.35), mk(0.8, t => Math.sin(2 * Math.PI * (90 - 40 * t) * t) * env(t, 0.003, 9) * 1.2), 0, 1)),
  shot_rifle: () => norm(add(lowpass(mk(0.6, t => (rnd() * 2 - 1) * env(t, 0.001, 16)), 0.42), mk(0.6, t => Math.sin(2 * Math.PI * (110 - 60 * t) * t) * env(t, 0.002, 13) * 1.1), 0, 1)),
  shot_smg: () => norm(add(lowpass(mk(0.35, t => (rnd() * 2 - 1) * env(t, 0.001, 30)), 0.62), mk(0.35, t => Math.sin(2 * Math.PI * (160 - 90 * t) * t) * env(t, 0.002, 22) * 0.7), 0, 1)),
  shot_shotgun: () => norm(add(lowpass(mk(0.9, t => (rnd() * 2 - 1) * env(t, 0.001, 9)), 0.3), mk(0.9, t => Math.sin(2 * Math.PI * (70 - 30 * t) * t) * env(t, 0.003, 7) * 1.4), 0, 1)),
  click: () => norm(resonator(mk(0.05, t => (rnd() * 2 - 1) * env(t, 0.0005, 160)), 2400, 14, 0.9), 0.6),
  magout: () => norm(add(resonator(mk(0.14, t => (rnd() * 2 - 1) * env(t, 0.0005, 70)), 1100, 10, 0.8), mk(0.14, t => Math.sin(2 * Math.PI * 180 * t) * env(t, 0.001, 50)), 0, 0.5), 0.7),
  magin: () => norm(add(resonator(mk(0.18, t => (rnd() * 2 - 1) * env(t, 0.0005, 50)), 1500, 9, 0.8), mk(0.18, t => Math.sin(2 * Math.PI * 140 * t) * env(t, 0.001, 35)), 0, 0.7), 0.85),
  bolt: () => { const a = mk(0.3, () => 0); add(a, resonator(mk(0.08, t => (rnd() * 2 - 1) * env(t, 0.0005, 60)), 900, 8, 0.85), 0, 1); add(a, resonator(mk(0.1, t => (rnd() * 2 - 1) * env(t, 0.0005, 45)), 1700, 8, 0.85), Math.floor(0.16 * SR), 1.2); return norm(a, 0.8); },
  pump: () => { const a = mk(0.4, () => 0); add(a, resonator(mk(0.12, t => (rnd() * 2 - 1) * env(t, 0.001, 36)), 700, 6, 0.8), 0, 1); add(a, resonator(mk(0.14, t => (rnd() * 2 - 1) * env(t, 0.001, 30)), 1100, 6, 0.8), Math.floor(0.2 * SR), 1.1); return norm(a, 0.85); },
  shell: () => norm(mk(0.35, t => (Math.sin(2 * Math.PI * 5200 * t) * 0.6 + Math.sin(2 * Math.PI * 7900 * t) * 0.4) * env(t, 0.0003, 26)), 0.45),
  step: () => norm(lowpass(mk(0.12, t => (rnd() * 2 - 1) * env(t, 0.002, 38)), 0.18), 0.55),
  hit: () => norm(add(lowpass(mk(0.14, t => (rnd() * 2 - 1) * env(t, 0.001, 36)), 0.3), mk(0.14, t => Math.sin(2 * Math.PI * 110 * t) * env(t, 0.001, 30)), 0, 0.8), 0.7),
  headshot: () => norm(add(resonator(mk(0.2, t => (rnd() * 2 - 1) * env(t, 0.0005, 30)), 2200, 8, 0.8), mk(0.2, t => Math.sin(2 * Math.PI * 90 * t) * env(t, 0.001, 25)), 0, 0.9), 0.85),
  thump: () => norm(mk(0.3, t => Math.sin(2 * Math.PI * (70 - 25 * t) * t) * env(t, 0.003, 12)), 0.9),
  hurt: () => norm(add(lowpass(mk(0.4, t => (rnd() * 2 - 1) * env(t, 0.004, 9)), 0.12), mk(0.4, t => Math.sin(2 * Math.PI * 70 * t) * env(t, 0.003, 8)), 0, 1), 0.9),
  board: () => norm(add(resonator(mk(0.3, t => (rnd() * 2 - 1) * env(t, 0.001, 14)), 520, 5, 0.9), lowpass(mk(0.3, t => (rnd() * 2 - 1) * env(t, 0.001, 20)), 0.2), 0, 0.8), 0.9),
  hammer: () => norm(add(resonator(mk(0.14, t => (rnd() * 2 - 1) * env(t, 0.0005, 44)), 900, 7, 0.9), mk(0.14, t => Math.sin(2 * Math.PI * 200 * t) * env(t, 0.001, 40)), 0, 0.6), 0.8),
  swing: () => norm(lowpass(mk(0.25, t => (rnd() * 2 - 1) * Math.sin(Math.min(1, t / 0.25) * Math.PI)), 0.12), 0.35),
  heart: () => norm(add(mk(0.5, t => Math.sin(2 * Math.PI * 55 * t) * env(t, 0.004, 22)), mk(0.5, t => Math.sin(2 * Math.PI * 50 * t) * env(t, 0.004, 22)), Math.floor(0.2 * SR), 0.7), 0.8),
  chime: () => { const a = mk(1.6, () => 0); [0, 0.22, 0.44].forEach((o, i) => add(a, mk(1.2, t => (Math.sin(2 * Math.PI * [392, 523, 659][i] * t) + 0.3 * Math.sin(2 * Math.PI * [392, 523, 659][i] * 2 * t)) * env(t, 0.003, 3.2)), Math.floor(o * SR), 0.5)); return norm(a, 0.5); },
  roundend: () => norm(add(mk(2, t => Math.sin(2 * Math.PI * 98 * t) * env(t, 0.02, 1.8) + 0.4 * Math.sin(2 * Math.PI * 147 * t) * env(t, 0.02, 2.2)), lowpass(mk(2, t => (rnd() * 2 - 1) * env(t, 0.1, 3)), 0.03), 0, 0.6), 0.6),
  cash: () => norm(add(mk(0.5, t => Math.sin(2 * Math.PI * 1760 * t) * env(t, 0.001, 14)), mk(0.5, t => Math.sin(2 * Math.PI * 2349 * t) * env(t, 0.001, 12)), Math.floor(0.06 * SR), 1), 0.4),
  boxjingle: () => { const a = mk(2.4, () => 0); [523, 659, 784, 1047, 784, 659, 523, 784].forEach((f, i) => add(a, mk(0.5, t => Math.sin(2 * Math.PI * f * t) * env(t, 0.002, 6) + 0.2 * Math.sin(2 * Math.PI * f * 3 * t) * env(t, 0.002, 12)), Math.floor(i * 0.26 * SR), 0.45)); return norm(a, 0.5); },
};
function groan(seed, f0, len) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const ph = r() * 6;
  const a = mk(len, (t) => { const vib = 1 + 0.04 * Math.sin(2 * Math.PI * 5.2 * t + ph) + 0.05 * (1 - t / len), f = f0 * vib * (1 + 0.25 * Math.sin(Math.min(1, t / len) * Math.PI) - 0.15 * t / len); let v = 0; for (let h = 1; h <= 14; h++) v += Math.sin(2 * Math.PI * f * h * t + h) / h; return (v * 0.6 + (r() * 2 - 1) * 0.25) * Math.sin(Math.min(1, t / len) * Math.PI) ** 0.7; });
  resonator(a, 520 + r() * 120, 5, 0.7); resonator(a, 1050 + r() * 200, 6, 0.5); lowpass(a, 0.35); return norm(a, 0.9);
}
for (let i = 0; i < 4; i++) SOUNDS['groan' + i] = () => groan(11 + i * 97, 82 + i * 11, 0.9 + i * 0.2);
SOUNDS.moan = () => groan(5, 70, 1.8);

export class SynthAudio {
  constructor(opt = {}) {
    this.q = opt.quality || 'high'; this.ctx = null; this.buf = {}; this.voices = 0; this.max = opt.maxVoices || 20; this.log = []; this.played = 0; this.muted = !!opt.muted; this.vol = 0.8; this.ref = 3; this.roll = 1.35; this.maxD = 70; this.last = {};
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.vol; const comp = this.ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(this.ctx.destination); } } catch (e) { this.ctx = null; }
    this.unlock = () => { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); };
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, this.unlock, { passive: true });
  }
  // gain a positional sound has at `d` metres: the same inverse-distance law as the PannerNode, exposed so tests can assert falloff
  gainAt(d) { d = Math.min(this.maxD, Math.max(this.ref, d)); return this.ref / (this.ref + this.roll * (d - this.ref)); }
  get(name) {
    if (!this.ctx) return null; let b = this.buf[name]; if (b) return b; const gen = SOUNDS[name]; if (!gen) return null;
    const a = gen(); b = this.ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); return this.buf[name] = b;
  }
  prewarm(names) { for (const n of names) this.get(n); }
  listener(pos, fwd) {
    if (!this.ctx) return; const L = this.ctx.listener, t = this.ctx.currentTime;
    if (L.positionX) { L.positionX.setTargetAtTime(pos.x, t, 0.02); L.positionY.setTargetAtTime(pos.y, t, 0.02); L.positionZ.setTargetAtTime(pos.z, t, 0.02); L.forwardX.setTargetAtTime(fwd.x, t, 0.02); L.forwardY.setTargetAtTime(fwd.y, t, 0.02); L.forwardZ.setTargetAtTime(fwd.z, t, 0.02); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else if (L.setPosition) { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
    this.lp = pos;
  }
  // play(name, {pos:{x,y,z}, vol, rate}) ; returns the distance gain used (1 for non-positional)
  play(name, o = {}) {
    let g = o.vol ?? 1, gain = 1; this.played++;
    if (o.pos && this.lp) { const d = Math.hypot(o.pos.x - this.lp.x, o.pos.y - this.lp.y, o.pos.z - this.lp.z); gain = this.gainAt(d); }
    this.log.push({ name, gain, t: Date.now() }); if (this.log.length > 40) this.log.shift();
    if (!this.ctx || this.muted || this.ctx.state !== 'running' || this.voices >= this.max || gain < 0.02) return gain;
    const b = this.get(name); if (!b) return gain;
    const src = this.ctx.createBufferSource(), vg = this.ctx.createGain(); src.buffer = b; src.playbackRate.value = (o.rate || 1) * (1 + (RND() - 0.5) * (o.jitter ?? 0.06)); vg.gain.value = g;
    let tail = vg; src.connect(vg);
    if (o.pos) { const p = this.ctx.createPanner(); p.panningModel = this.q === 'low' ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = this.ref; p.rolloffFactor = this.roll; p.maxDistance = this.maxD; if (p.positionX) { p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z; } else p.setPosition(o.pos.x, o.pos.y, o.pos.z); vg.connect(p); tail = p; }
    tail.connect(this.master); this.voices++; src.onended = () => { this.voices--; try { src.disconnect(); tail.disconnect(); if (tail !== vg) vg.disconnect(); } catch (e) { /* already gone */ } }; src.start();
    return gain;
  }
  ambient(on) {
    if (!this.ctx) return; if (!on) { if (this.amb) { try { this.amb.stop(); } catch (e) { /* stopped */ } this.amb = null; } return; } if (this.amb) return;
    const a = mk(4, () => 0); let y = 0; for (let i = 0; i < a.length; i++) { y += ((rnd() * 2 - 1) - y) * 0.004; a[i] = y * 9; } const fade = Math.floor(SR * 0.3); for (let i = 0; i < fade; i++) { const k = i / fade; a[i] *= k; a[a.length - 1 - i] *= k; }
    const b = this.ctx.createBuffer(1, a.length, SR); b.copyToChannel(norm(a, 0.5), 0); const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0.22; s.connect(g); g.connect(this.master); s.start(); this.amb = s;
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  dispose() { this.ambient(false); for (const ev of ['pointerdown', 'keydown', 'touchstart']) removeEventListener(ev, this.unlock); if (this.ctx) this.ctx.close().catch(() => {}); }
}
