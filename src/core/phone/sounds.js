// RotOS sounds. Everything is made here, no files: soft felt taps, glass notes and little breaths of air, all from one five-note scale so that any two that overlap still agree.
// Each cue is a list of voices. tone: [Hz, when, length, level, end Hz, wave]; air: [centre Hz, when, length, level, end Hz, width]. They run through the phone's own volume.
const N = { c5: 523.25, d5: 587.33, e5: 659.26, g5: 783.99, a5: 880, c6: 1046.5, d6: 1174.66, e6: 1318.5, g6: 1567.98, a6: 1760, c7: 2093 };
export const CUES = {
  tick: { tone: [[N.c7, 0, 0.03, 0.05, 1500]], air: [[3200, 0, 0.018, 0.10, 1800, 1.4]] },
  move: { tone: [[N.a6, 0, 0.025, 0.028, 1500]], air: [[2600, 0, 0.012, 0.05, 2200, 2]] },
  detent: { air: [[4200, 0, 0.008, 0.055, 3600, 3]] },
  key: { tone: [[420, 0, 0.022, 0.04, 260]], air: [[2900, 0, 0.016, 0.13, 1700, 1.1]] },
  erase: { tone: [[320, 0, 0.03, 0.05, 190]], air: [[1700, 0, 0.022, 0.12, 900, 1.1]] },
  open: { tone: [[N.g5, 0, 0.16, 0.05], [N.d6, 0.045, 0.22, 0.045]], air: [[700, 0, 0.17, 0.05, 2600, 0.8]] },
  back: { tone: [[N.d6, 0, 0.12, 0.035], [N.g5, 0.04, 0.16, 0.04]], air: [[2200, 0, 0.13, 0.04, 700, 0.8]] },
  home: { tone: [[N.c6, 0, 0.12, 0.04], [N.c5, 0.05, 0.26, 0.05]], air: [[1800, 0, 0.16, 0.045, 420, 0.8]] },
  cards: { tone: [[N.e5, 0, 0.12, 0.03], [N.a5, 0.035, 0.12, 0.03], [N.d6, 0.07, 0.18, 0.03]], air: [[900, 0, 0.2, 0.05, 1900, 0.8]] },
  close: { tone: [[N.a5, 0, 0.07, 0.04, 500]], air: [[1500, 0, 0.12, 0.09, 380, 0.9]] },
  raise: { air: [[520, 0, 0.2, 0.12, 1500, 0.7], [2600, 0.12, 0.05, 0.05, 2000, 1.2]], tone: [[N.c5, 0.14, 0.3, 0.035], [N.g5, 0.19, 0.34, 0.035]] },
  lower: { air: [[1400, 0, 0.2, 0.11, 360, 0.7]], tone: [[N.g5, 0, 0.14, 0.03], [N.c5, 0.05, 0.2, 0.035]] },
  unlock: { air: [[3600, 0, 0.014, 0.16, 2400, 2], [900, 0.03, 0.2, 0.06, 2800, 0.8]], tone: [[N.c6, 0.03, 0.2, 0.05], [N.g6, 0.09, 0.42, 0.045]] },
  on: { tone: [[N.g5, 0, 0.06, 0.05], [N.c6, 0.05, 0.16, 0.055]], air: [[2800, 0, 0.012, 0.1, 2000, 1.6]] },
  off: { tone: [[N.c6, 0, 0.06, 0.045], [N.g5, 0.05, 0.16, 0.05]], air: [[2200, 0, 0.012, 0.09, 1500, 1.6]] },
  no: { tone: [[196, 0, 0.09, 0.10, 180, 'triangle'], [174.6, 0.11, 0.16, 0.10, 160, 'triangle']] },
  send: { air: [[600, 0, 0.24, 0.12, 4200, 0.9]], tone: [[N.g5, 0.02, 0.09, 0.05], [N.c6, 0.08, 0.1, 0.05], [N.e6, 0.14, 0.26, 0.045]] },
  receive: { tone: [[N.e6, 0, 0.14, 0.07], [N.a5, 0.09, 0.4, 0.07]] },
  ding: { tone: [[N.a5, 0, 0.6, 0.06], [N.e6, 0.1, 0.7, 0.06], [N.a6, 0.1, 0.5, 0.02]] },
  pay: { air: [[5200, 0, 0.02, 0.09, 4200, 2]], tone: [[N.c6, 0, 0.1, 0.055], [N.e6, 0.07, 0.1, 0.055], [N.g6, 0.14, 0.55, 0.06], [N.c7, 0.14, 0.4, 0.02]] },
  pin: { tone: [[N.g6, 0, 0.05, 0.05, 900], [N.g5, 0.07, 0.3, 0.06]], air: [[1200, 0.065, 0.02, 0.12, 500, 1]] },
  bin: { air: [[1900, 0, 0.09, 0.13, 700, 0.9], [900, 0.08, 0.12, 0.11, 260, 0.9]] },
  shutter: { air: [[2600, 0, 0.022, 0.34, 1500, 1.1], [900, 0.012, 0.03, 0.2, 500, 1], [3100, 0.075, 0.03, 0.3, 1700, 1.1]], tone: [[140, 0.002, 0.03, 0.12, 80], [170, 0.077, 0.035, 0.1, 90]] },
  low: { tone: [[N.e5, 0, 0.16, 0.06], [N.d5, 0.17, 0.16, 0.06], [N.c5 / 2, 0.34, 0.45, 0.08]] },
  dial: { tone: [[400, 0, 0.75, 0.045], [425, 0, 0.75, 0.04]] },
  pickup: { air: [[1500, 0, 0.03, 0.14, 900, 1.2]], tone: [[N.g5, 0.02, 0.1, 0.05], [N.d6, 0.09, 0.3, 0.05]] },
  hangup: { air: [[1100, 0, 0.03, 0.16, 500, 1.2]], tone: [[N.d5, 0.01, 0.12, 0.06], [N.g5 / 2, 0.1, 0.32, 0.07]] },
};
const ROUND = new Set(['ding', 'receive', 'pay', 'unlock', 'open', 'home', 'raise', 'pickup', 'hangup', 'low', 'send', 'cards']);   // these get a short room behind them

const rigs = new WeakMap();
function rig(c) {
  let r = rigs.get(c); if (r) return r; const n = Math.floor(c.sampleRate * 0.5), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let s = 22222; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  const len = Math.floor(c.sampleRate * 0.45), ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; q[i] = (s / 1073741823.5 - 1) * Math.pow(1 - i / len, 3.2) * (i < 200 ? i / 200 : 1); } }
  r = { noise: b, ir, rooms: new WeakMap() }; rigs.set(c, r); return r;
}
function room(c, out) { const r = rig(c); let q = r.rooms.get(out); if (!q) { q = c.createConvolver(); q.buffer = r.ir; const g = c.createGain(); g.gain.value = 0.32; q.connect(g); g.connect(out); r.rooms.set(out, q); } return q; }

/** Play a cue on an audio context into a node. pitch bends the whole cue a little so that repeated taps never sound copied. */
export function sound(c, out, kind, vol = 1, pitch = 1) {
  const spec = CUES[kind]; if (!c || !out || !spec) return false; const t0 = c.currentTime + 0.002, r = rig(c), bus = c.createGain(); bus.gain.value = vol; bus.connect(out); if (ROUND.has(kind)) bus.connect(room(c, out)); let end = 0;
  const shape = (g, t, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + Math.min(0.006, d * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
  for (const [hz, w, d, v, to, wave] of spec.tone || []) {
    const o = c.createOscillator(), g = c.createGain(), t = t0 + w; o.type = wave || 'sine'; o.frequency.setValueAtTime(hz * pitch, t); if (to) o.frequency.exponentialRampToValueAtTime(to * pitch, t + d); shape(g, t, d, v); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.02); end = Math.max(end, w + d);
    if (d > 0.1) { const h = c.createOscillator(), q = c.createGain(); h.frequency.value = hz * pitch * 2.756; shape(q, t, d * 0.3, v * 0.22); h.connect(q); q.connect(bus); h.start(t); h.stop(t + d * 0.3 + 0.02); }   // the glassy edge of a struck bar
  }
  for (const [hz, w, d, v, to, width] of spec.air || []) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = t0 + w; s.buffer = r.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = width || 1; f.frequency.setValueAtTime(hz * pitch, t); f.frequency.exponentialRampToValueAtTime((to || hz) * pitch, t + d); shape(g, t, d, v);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, (hz * 0.00037) % 0.4); s.stop(t + d + 0.02); end = Math.max(end, w + d);
  }
  setTimeout(() => { try { bus.disconnect(); } catch (e) { /* the context has gone */ } }, (end + 0.7) * 1000); return true;
}

// ringtones: each has its own notes, rhythm and touch. [Hz, beat], beats of `b` seconds
export const TONES = {
  Ripple: { b: 0.15, hold: 0.7, n: [[N.c5, 0], [N.e5, 1], [N.g5, 2], [N.c6, 3], [N.g5, 5], [N.e6, 6]] }, Orbit: { b: 0.17, hold: 0.6, n: [[N.a5, 0], [N.e5, 1], [N.a5, 2], [N.c6, 3], [N.a5, 4], [N.e6, 5]] },
  Softly: { b: 0.26, hold: 1.2, n: [[N.g5 / 2, 0], [N.c5, 1], [N.e5, 2], [N.g5, 4]] }, Drip: { b: 0.13, hold: 0.22, drop: 0.7, n: [[N.g6, 0], [N.d6, 1], [N.a5, 3], [N.e6, 4], [N.c6, 6]] },
  Analog: { b: 0.09, hold: 0.09, wave: 'square', level: 0.022, n: [[659, 0], [784, 1], [659, 2], [784, 3], [659, 4], [784, 5], [659, 9], [784, 10], [659, 11], [784, 12], [659, 13], [784, 14]] }, Metro: { b: 0.2, hold: 0.5, n: [[N.d5, 0], [N.g5, 1], [N.d5, 2], [N.a5, 3], [N.g5, 4]] },
  Stoep: { b: 0.14, hold: 0.4, wave: 'triangle', n: [[N.g5, 0], [N.a5, 1], [N.c6, 2], [N.a5, 4], [N.g5, 5], [N.e5, 7], [N.g5, 8]] }, Silent: { b: 1, hold: 0, n: [] },
};
export function ring(c, out, name) {
  const T = TONES[name] || TONES.Ripple; if (!c || !out || !T.n.length) return false; const verb = room(c, out), t0 = c.currentTime + 0.01;
  for (const [hz, at] of T.n) { const t = t0 + at * T.b, o = c.createOscillator(), h = c.createOscillator(), g = c.createGain(), q = c.createGain(), v = T.level || 0.075; o.type = T.wave || 'sine'; o.frequency.setValueAtTime(hz, t); if (T.drop) o.frequency.exponentialRampToValueAtTime(hz * T.drop, t + T.hold); h.frequency.value = hz * 4; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + T.hold); q.gain.value = 0.12; o.connect(g); h.connect(q); q.connect(g); g.connect(out); g.connect(verb); o.start(t); h.start(t); o.stop(t + T.hold + 0.03); h.stop(t + T.hold + 0.03); }
  return true;
}
