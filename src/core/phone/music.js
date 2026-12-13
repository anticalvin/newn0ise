// Phone audio: three generated tracks (WebAudio, no files) that double as the radio's stations, a volume that lives in the game save, ringtones and the little UI ticks.
// Sound needs a user gesture to unlock; the first Play or tap does it.
import { stream } from '../rng.js';
const RND = stream('core/phone');
export const TRACKS = [{ name: 'Harbour lights', bpm: 92, root: 45, chord: [[0, 7, 12, 16], [5, 9, 12, 17], [3, 7, 10, 15], [7, 11, 14, 19]] }, { name: 'Wet asphalt', bpm: 110, root: 40, chord: [[0, 3, 7, 12], [8, 12, 15, 20], [5, 8, 12, 17], [10, 14, 17, 22]] }, { name: 'After hours', bpm: 78, root: 48, chord: [[0, 4, 7, 11], [2, 5, 9, 12], [7, 11, 14, 17], [4, 7, 11, 16]] }];
export const STATIONS = [{ mhz: 89.2, name: 'Harbour FM', track: 0 }, { mhz: 94.7, name: 'Wet Asphalt Radio', track: 1 }, { mhz: 101.3, name: 'After Hours', track: 2 }];

export class Music {
  constructor(app) { this.a = app; this.on = false; this.i = app.save.get('phone.music') || 0; this.step = 0; this.timer = null; this.next0 = 0; this.out = null; this.t0 = 0; this.mode = 'music'; }
  ctx() { const fx = this.a.fx; if (fx && !fx.audio) fx.unlock && fx.unlock(); const c = fx && fx.audio; if (!c || c.state !== 'running') return null; if (!this.out) { this.out = c.createGain(); this.out.gain.value = this.a.save.get('phone.volume') ?? 0.6; this.out.connect(fx.out || c.destination); } return c; }
  vol(v) { v = Math.min(1, Math.max(0, v)); this.a.save.set('phone.volume', +v.toFixed(2)); if (this.out) this.out.gain.setTargetAtTime(v * 0.9, this.out.context.currentTime, 0.05); }
  play(i) { const c = this.ctx(); if (!c) { this.on = false; return false; } if (i != null) { this.i = (i + TRACKS.length) % TRACKS.length; this.a.save.set('phone.music', this.i); } this.on = true; this.step = 0; this.t0 = performance.now(); this.next0 = c.currentTime + 0.05; clearInterval(this.timer); this.timer = setInterval(() => this.sched(), 60); this.a.events.emit('music.play', { track: TRACKS[this.i].name }); return true; }
  pause() { this.on = false; clearInterval(this.timer); this.a.events.emit('music.pause', {}); }
  note(c, f, t, d, type, g) { const o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.015); e.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(e); e.connect(this.out); o.start(t); o.stop(t + d + 0.05); }
  sched() { const c = this.a.fx && this.a.fx.audio; if (!c || !this.on || !this.out) return; const T = TRACKS[this.i], dur = 60 / T.bpm / 2, hz = m => 440 * Math.pow(2, (m - 69) / 12); while (this.next0 < c.currentTime + 0.25) { const s = this.step, bar = Math.floor(s / 8) % T.chord.length, ch = T.chord[bar], t = this.next0; this.note(c, hz(T.root + 12 + ch[s % 4]), t, dur * 2.2, 'triangle', 0.12); if (s % 8 === 0) this.note(c, hz(T.root - 12 + ch[0]), t, dur * 7, 'sine', 0.22); if (s % 2 === 1) { const n = c.createBufferSource(), b = c.createBuffer(1, 2205, c.sampleRate), d = b.getChannelData(0), e = c.createGain(); for (let k = 0; k < d.length; k++) d[k] = (RND() * 2 - 1) * (1 - k / d.length); n.buffer = b; e.gain.value = 0.05; n.connect(e); e.connect(this.out); n.start(t); } this.next0 += dur; this.step++; } }
  ready() { const c = this.a.fx && this.a.fx.audio; return !!c && c.state === 'running'; }
  get elapsed() { return this.on ? (performance.now() - this.t0) / 1000 : 0; }
  get name() { return TRACKS[this.i].name; }
}

export const TONES = { Ripple: [523, 659, 784, 659], Orbit: [880, 660, 440], Softly: [392, 523, 659], Drip: [740, 580, 460, 340], Analog: [330, 330, 495, 660], Silent: [] };
// short synthesized cues routed through the music bus so the phone volume governs them
export function cue(music, kind, vol = 1) {
  const c = music.ctx(); if (!c || !music.out) return false; const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  const spec = { tick: [1900, 0.012, 0.018, 'sine'], back: [900, 0.014, 0.03, 'sine'], send: [1250, 0.05, 0.09, 'triangle'], shutter: [200, 0.12, 0.12, 'square'], ding: [1568, 0.08, 0.28, 'sine'] }[kind] || [1200, 0.02, 0.03, 'sine'];
  o.type = spec[3]; o.frequency.value = spec[0]; g.gain.setValueAtTime(spec[1] * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + spec[2]); o.connect(g); g.connect(music.out); o.start(t); o.stop(t + spec[2] + 0.02); return true;
}
export function ringtone(music, name) {
  const notes = TONES[name] || TONES.Ripple; const c = music.ctx(); if (!c || !notes.length) return false;
  notes.forEach((hz, i) => { const t = c.currentTime + i * 0.15, o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); o.connect(g); g.connect(music.out); o.start(t); o.stop(t + 0.34); });
  return true;
}
