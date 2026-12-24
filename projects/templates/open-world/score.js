// The music of the pause screen, and the small sounds of the interface. All of it is original and made here, note by note; nothing is recorded or downloaded.
// bar() is pure: bar n is always the same notes, so node can check it. A slow desert film score: held strings, a tremolo guitar far away, a whistle, one low drum and a bell.
import { h1 } from './stalls.js';
const hz = m => 440 * 2 ** ((m - 69) / 12), BAR = 5.6, ROOT = 38;
const CH = [[0, 7, 12, 15, 19], [-4, 3, 8, 12, 15], [3, 10, 15, 19, 22], [-2, 5, 10, 14, 17], [0, 7, 12, 15, 19], [5, 12, 17, 20, 24], [-4, 8, 12, 15, 20], [7, 14, 19, 23, 26]];
const TUNE = [[[0, 24, 3], [3.2, 27, 1.6]], [[0, 24, 4.6]], [[.4, 22, 1.4], [2, 19, 3.4]], [], [[0, 31, 2.6], [2.8, 27, 1], [4, 26, 1.4]], [[0, 24, 4.8]], [], [[1.4, 23, 1.6], [3.4, 26, 2]]];
export const barSeconds = BAR;
/* the notes of bar n: [seconds into the bar, voice, midi, loudness, seconds long] */
export function bar(n) {
  const c = CH[n % 8], part = Math.floor(n / 8) % 4, out = [], put = (t, v, m, g, l) => out.push([t, v, m, g, l]), r = k => h1(n, k, 41); for (const k of [0, 1, 3]) put(0, 'string', ROOT + 12 + c[k], [.5, .34, .26][Math.min(2, k)], BAR + 1.6); put(0, 'low', ROOT + c[0] - (c[0] > 3 ? 12 : 0), .5, BAR);
  if (n > 0) { const walk = [0, 2, 1, 3, 4, 2][Symbol.iterator](); let t = r(1) < .5 ? 0 : BAR / 8; for (const k of walk) { if (r(k + 10) > .22) put(t, 'guitar', ROOT + 12 + c[k], .5 - t * .04, 3.4); t += BAR / 8 * (r(k + 20) > .7 ? 2 : 1); if (t > BAR - .6) break; } }
  if (part % 2 && TUNE[n % 8]) for (const [t, m, l] of TUNE[n % 8]) put(t, part === 1 ? 'whistle' : 'bow', ROOT + 12 + m, part === 1 ? .2 : .28, l); if (n % 4 === 0) { put(0, 'drum', 0, .5, 2); put(.42, 'drum', 0, .26, 2); } if (n % 8 === 6) put(BAR / 2, 'bell', ROOT + 36 + c[1], .13, 6); return out;
}
/* interface sounds: [type, from Hz, to Hz, seconds, loudness, delay] */
export const CUES = {
  move: [['sine', 620, 560, .05, .07, 0]], hover: [['sine', 520, 500, .035, .028, 0]], select: [['triangle', 392, 392, .09, .12, 0], ['sine', 587, 587, .16, .1, .05]], back: [['triangle', 440, 330, .12, .1, 0]], open: [['sine', 196, 294, .32, .14, 0], ['triangle', 587, 587, .3, .05, .09]], close: [['sine', 294, 196, .26, .12, 0]],
  on: [['sine', 440, 660, .11, .1, 0]], off: [['sine', 660, 440, .11, .1, 0]], no: [['triangle', 170, 150, .12, .14, 0], ['triangle', 170, 140, .14, .13, .11]], cash: [['sine', 1175, 1175, .22, .07, 0], ['sine', 1568, 1568, .4, .07, .07]], spend: [['sine', 1175, 1175, .16, .06, 0], ['sine', 880, 880, .28, .06, .07]],
  star: [['sawtooth', 220, 207, .35, .07, 0], ['sawtooth', 233, 220, .4, .06, .02]], clear: [['sine', 392, 392, .3, .08, 0], ['sine', 494, 494, .3, .08, .12], ['sine', 587, 587, .6, .08, .24]], turn: [['sine', 784, 784, .1, .06, 0], ['sine', 988, 988, .16, .06, .1]], ride: [['triangle', 262, 262, .2, .08, 0], ['triangle', 392, 392, .34, .07, .08]]
};
export const VOLUME = { master: .9, music: .7, ui: .8, radio: 1 };

export class Score {
  constructor(app) { this.a = app; this.vol = { ...VOLUME }; this.on = false; this.n = 0; this.last = 0; }
  get ctx() { const fx = this.a.fx; return fx?.sound && fx.audio?.state === 'running' ? fx.audio : null; }
  wire(c) {
    if (this.mus) return; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.connect(c.destination); this.ui = c.createGain(); this.ui.gain.value = this.vol.ui * this.vol.master; this.ui.connect(lim); this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(lim);
    const n = c.sampleRate * 4.5 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) * (1 - i / n) ** 2.6 - l) * (.55 - .4 * i / n); d[i] = l; } } this.hall = c.createConvolver(); this.hall.buffer = b; const g = c.createGain(); g.gain.value = .85; this.hall.connect(g); g.connect(this.mus);
  }
  level() { if (!this.mus) return; const t = this.mus.context.currentTime; this.ui.gain.setTargetAtTime(this.vol.ui * this.vol.master, t, .05); this.mus.gain.setTargetAtTime(this.on ? this.vol.music * this.vol.master * .75 : 0, t, this.on ? .9 : .35); }
  /* start or stop; the world outside goes quiet while the score plays */
  play(on) { if (this.on === on) return; this.on = on; const fx = this.a.fx; if (on) { this.next = 0; this.tick(); this.timer = setInterval(() => this.tick(), 400); } else clearInterval(this.timer); this.level(); if (fx?.out) fx.out.gain.setTargetAtTime((fx.vol ?? .9) * (on ? .1 : 1), fx.audio.currentTime, .4); }
  tick() { const c = this.ctx; if (!c || !this.on) return; this.wire(c); if (!this.next) { this.next = c.currentTime + .1; this.level(); } while (this.next < c.currentTime + 1.4) { for (const q of bar(this.n)) this.voice(c, this.next + q[0], q); this.n++; this.next += BAR; } }
  voice(c, t, [, v, m, g, len]) {
    const f = hz(m), dry = c.createGain(), wet = c.createGain(), out = c.createGain(); out.gain.setValueAtTime(0, t); out.connect(dry); out.connect(wet); dry.connect(this.mus); wet.connect(this.hall); let end = t + len; const osc = (type, freq, k, det = 0, node = out) => { const o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = det; e.gain.value = k; o.connect(e); e.connect(node); o.start(t); o.stop(end + .2); return o; }, lfo = (rate, depth, to) => { const l = c.createOscillator(), e = c.createGain(); l.frequency.value = rate; e.gain.value = depth; l.connect(e); e.connect(to); l.start(t); l.stop(end + .2); }, low = freq => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = freq; b.connect(out); return b; };
    if (v === 'string') { out.gain.linearRampToValueAtTime(g * .2, t + 2); out.gain.setValueAtTime(g * .2, t + len - 2.2); out.gain.linearRampToValueAtTime(0, t + len); const b = low(720); for (const d of [-9, 3, 8]) osc('sawtooth', f, .33, d, b); dry.gain.value = .5; wet.gain.value = .6; }
    else if (v === 'low') { out.gain.linearRampToValueAtTime(g * .5, t + .5); out.gain.linearRampToValueAtTime(0, t + len); osc('sine', f, .8); osc('triangle', f, .16); dry.gain.value = .8; wet.gain.value = .1; }
    else if (v === 'guitar') { out.gain.linearRampToValueAtTime(g * .3, t + .006); out.gain.exponentialRampToValueAtTime(.0008, t + len); const b = low(1900), trem = c.createGain(); trem.gain.value = .68; trem.connect(b); lfo(5.4, .32, trem.gain); osc('triangle', f, .8, 0, trem); osc('sawtooth', f, .13, 5, trem); dry.gain.value = .5; wet.gain.value = .75; }
    else if (v === 'whistle' || v === 'bow') { out.gain.linearRampToValueAtTime(g * .5, t + (v === 'bow' ? .7 : .18)); out.gain.setValueAtTime(g * .5, t + len * .7); out.gain.linearRampToValueAtTime(0, t + len); const o = v === 'bow' ? osc('sawtooth', f, .5, 0, low(1100)) : osc('sine', f * 2, .7); o.frequency.setValueAtTime(o.frequency.value * .97, t); o.frequency.exponentialRampToValueAtTime(v === 'bow' ? f : f * 2, t + .16); lfo(5, f * (v === 'bow' ? .005 : .014), o.frequency); dry.gain.value = .25; wet.gain.value = .8; }
    else if (v === 'drum') { out.gain.linearRampToValueAtTime(g * .7, t + .01); out.gain.exponentialRampToValueAtTime(.0008, t + 1.2); const o = osc('sine', 62, 1); o.frequency.exponentialRampToValueAtTime(38, t + .3); dry.gain.value = .6; wet.gain.value = .5; }
    else { out.gain.linearRampToValueAtTime(g * .4, t + .004); out.gain.exponentialRampToValueAtTime(.0005, t + len); osc('sine', f, .7); osc('sine', f * 2.76, .2); osc('sine', f * 5.4, .06); dry.gain.value = .3; wet.gain.value = .9; }
  }
  cue(k) { const c = this.ctx, Q = CUES[k]; if (!c || !Q) return; const now = performance.now(); if ((k === 'hover' || k === 'move') && now - this.last < 45) return; this.last = now; this.wire(c); for (const [type, a, b, d, g, wait] of Q) { const t = c.currentTime + wait, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .006); e.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(e); e.connect(this.ui); o.start(t); o.stop(t + d + .03); } }
  set(k, v) { this.vol[k] = Math.max(0, Math.min(1, v)); const fx = this.a.fx; if (k === 'master' && fx) { fx.vol = .9 * this.vol.master / VOLUME.master; if (fx.out) fx.out.gain.setTargetAtTime(fx.vol * (this.on ? .1 : 1), fx.audio.currentTime, .05); } this.level(); }
  /* every button in these panels sounds the same way for a mouse, a keyboard or a controller */
  listen(el) {
    const btn = e => e.target.closest?.('button,[role=button],input[type=range]'); let by = 0;
    el.addEventListener('pointerover', e => { const b = btn(e); if (b && b !== this.over && e.pointerType === 'mouse' && !b.disabled) this.cue('hover'); this.over = b; }); el.addEventListener('pointerdown', () => { by = performance.now(); }, true);
    el.addEventListener('focusin', e => { if (btn(e) && performance.now() - by > 250) this.cue('move'); }); el.addEventListener('click', e => { const b = btn(e); if (b) this.cue(b.dataset.cue || (/^(close|resume)$/.test(b.dataset.z || b.dataset.do || '') ? 'back' : 'select')); }, true);
  }
}
