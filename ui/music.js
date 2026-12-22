/* n0ise menu score: one slow original piece in D, synthesised live (no audio files), and the start-up sound that resolves into it.
   Sixteen bars repeat with changing layers: pad, bass, electric piano, a high answering line. Everything is scheduled on the audio clock a little ahead of time.
   schedule(until) is separate from the timer, so an OfflineAudioContext can render the same piece for a level check (tools/music-test.mjs). */
export const BPM = 66, BEAT = 60 / BPM, BAR = BEAT * 4;
const hz = m => 440 * 2 ** ((m - 69) / 12);
/* [bass, four pad voices]. Neighbouring chords share notes and move by step, so the pad never jumps. */
export const CHORDS = [
  [38, 57, 61, 64, 66], [35, 57, 61, 62, 66], [31, 57, 59, 62, 66], [33, 57, 59, 62, 64],
  [30, 57, 59, 61, 64], [31, 55, 59, 61, 66], [40, 55, 59, 62, 66], [33, 55, 59, 62, 66]
];
/* the tune: [bar, beat, midi, beats, velocity] over eight two-bar chords */
export const TUNE = [
  [0, 1, 78, 1.5, .8], [0, 2.5, 76, 1, .6], [1, 0, 73, 3, .7], [2, 1, 78, 1.5, .8], [2, 2.5, 81, 1, .7], [3, 0, 78, 3, .65],
  [4, 1, 74, 1.5, .8], [4, 2.5, 78, 1, .65], [5, 0, 81, 2, .8], [5, 2, 78, 2, .6], [6, 1, 76, 3, .75], [7, 1, 71, 2.5, .55],
  [8, 1, 73, 1.5, .75], [8, 2.5, 76, 1, .65], [9, 0, 81, 3, .8], [10, 1, 83, 1.5, .75], [10, 2.5, 81, 1, .6], [11, 0, 78, 3, .7],
  [12, 1, 74, 1.5, .75], [12, 2.5, 76, 1, .6], [13, 0, 78, 3, .7], [14, 1, 76, 2, .6], [15, 0, 69, 3, .5]
];
const PATTERN = [1, 3, 2, 4, 3, 2, 4, 2];                       /* which chord voice each eighth note plays */
const noise = (n, s) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

export function createMusic(ctx, dest) {
  const out = ctx.createGain(); out.gain.value = 0; out.connect(dest);
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 9000; tone.connect(out);
  /* a long, dark hall: decaying stereo noise that loses its top as it fades */
  const len = Math.floor(ctx.sampleRate * 3.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .47 * t); d[i] = lp * (1 - t) ** 2.6 * Math.min(1, i / 900); } }
  const hall = ctx.createConvolver(); hall.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .8; hall.connect(wet); wet.connect(tone);
  /* dotted-eighth echo for the keys */
  const echo = ctx.createDelay(2), fb = ctx.createGain(), damp = ctx.createBiquadFilter(); echo.delayTime.value = BEAT * .75; fb.gain.value = .36; damp.type = 'lowpass'; damp.frequency.value = 2200;
  echo.connect(damp); damp.connect(fb); fb.connect(echo); damp.connect(hall); { const g = ctx.createGain(); g.gain.value = .3; damp.connect(g); g.connect(tone); }
  const bus = (dry, send, delay = 0) => { const g = ctx.createGain(), a = ctx.createGain(), b = ctx.createGain(); a.gain.value = dry; b.gain.value = send; g.connect(a); a.connect(tone); g.connect(b); b.connect(hall); if (delay) { const e = ctx.createGain(); e.gain.value = delay; g.connect(e); e.connect(echo); } return g; };
  const padBus = bus(.5, .5), keyBus = bus(.55, .3, .34), leadBus = bus(.34, .6, .4), bassBus = bus(.9, .05);
  const M = { ctx, out, playing: false, next: 0, bar: 0 };

  function voice(type, f, t, dur, vol, a, r, to, detune = 0, pan = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, Math.max(t + a, t + dur)); g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + dur) + r);
    o.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to);
    o.start(t); o.stop(Math.max(t + a, t + dur) + r + .05); return o;
  }
  /* pad: detuned saws behind a filter that opens and closes once per chord */
  function pad(notes, t, dur, bright, vol = 1) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(bright, t + dur * .45); f.frequency.linearRampToValueAtTime(300, t + dur + 2.4); f.connect(padBus);
    notes.forEach((n, i) => { for (const s of [-1, 1]) voice('sawtooth', hz(n), t, dur, .03 * vol, 2.2, 2.6, f, s * (5 + i), s * (.25 + i * .14)); voice('sine', hz(n - 12), t, dur, .022 * vol, 2.4, 2.6, f); });
  }
  /* electric piano: a sine carrier, a soft 1:1 modulator for body and a short 7:1 one for the tine */
  function key(n, t, vel, to = keyBus, pan = 0, ring = 2.6) {
    const f = hz(n), c = ctx.createOscillator(), g = ctx.createGain(); c.frequency.value = f;
    for (const [ratio, depth, decay] of [[1, 1.1, 1.1], [7, .32, .16]]) { const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = f * ratio; mg.gain.setValueAtTime(f * depth * vel, t); mg.gain.exponentialRampToValueAtTime(.01, t + decay); m.connect(mg); mg.connect(c.frequency); m.start(t); m.stop(t + decay + .05); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085 * vel, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + ring);
    c.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to); c.start(t); c.stop(t + ring + .05);
  }
  function bass(n, t, dur, vel) { voice('sine', hz(n < 33 ? n + 12 : n), t, dur, .13 * vel, .03, .5, bassBus); voice('triangle', hz(n + 12), t, dur * .6, .018 * vel, .02, .4, bassBus); }

  /* one bar. The first pass brings the layers in; after that the arrangement changes every eight bars. */
  function playBar(b, t) {
    const at = b % 16, ch = CHORDS[at >> 1], first = !(at & 1), section = Math.floor(b / 8) % 4, notes = ch.slice(1);
    if (first) pad(notes, t, BAR * 2 - .2, section === 3 ? 1500 : 950 + section * 160);
    if (b >= 2) { bass(ch[0], t, BEAT * 2.6, .9); if (!first) bass(ch[0], t + BEAT * 3.5, BEAT * .4, .55); }
    if (section !== 2) for (let i = 0; i < 8; i++) {
      if (b < 2 && i % 2) continue; if (noise(b * 8 + i, 1) < (section === 0 ? .42 : .2)) continue;
      const v = PATTERN[(i + (first ? 0 : 3)) % 8]; key(ch[v] + 12, t + i * BEAT / 2 + noise(b * 8 + i, 2) * .012, .34 + .24 * noise(b * 8 + i, 3) + (i % 4 ? 0 : .14), keyBus, (v - 2.5) * .3);
    }
    if (section === 1 || section === 2) for (const [bar, beat, n, , vel] of TUNE) if (bar === at) key(n, t + beat * BEAT, vel * .85, leadBus, .12, 3.6);
    if (section === 3 && first) { key(ch[4] + 24, t + BEAT * 2, .3, leadBus, -.4, 4); key(ch[2] + 24, t + BEAT * 5, .24, leadBus, .4, 4); }
  }
  M.schedule = until => { while (M.next < until) { playBar(M.bar++, M.next); M.next += BAR; } };
  let timer = 0; const pump = () => { if (!M.playing) return; if (M.next < ctx.currentTime) M.next = ctx.currentTime + .1; M.schedule(ctx.currentTime + 2.5); timer = setTimeout(pump, 500); };
  const fade = (v, s) => { const g = out.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, Math.max(.02, s / 3)); };
  M.level = 1;
  M.start = (delay = 0) => { if (M.playing) return; M.playing = true; M.bar = 0; M.next = ctx.currentTime + .1 + delay; fade(M.level, 1.2); pump(); };
  M.stop = (s = 1.6) => { if (!M.playing) return; M.playing = false; clearTimeout(timer); fade(0, s); };
  M.setLevel = v => { M.level = v; if (M.playing) fade(v, .2); };

  /* start-up: strings slide from a cluster onto an open D chord, a low swell under them, bells where they land. About four seconds, then the score enters on the same chord. */
  M.startup = () => {
    const t = ctx.currentTime + .05, land = t + 1.55; fade(M.level, .1);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .8; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(3400, land); f.frequency.exponentialRampToValueAtTime(420, t + 5.5); f.connect(padBus);
    [38, 45, 50, 57, 62, 64, 66, 69, 73].forEach((n, i) => { for (const s of [-1, 1]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; o.type = 'sawtooth'; o.detune.value = s * 7;
      o.frequency.setValueAtTime(hz(57 + (i - 4) * 1.35 + s * 2.2), t); o.frequency.exponentialRampToValueAtTime(hz(n), land);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.034, land); g.gain.setTargetAtTime(0, land + .5, 1.1); o.connect(g); if (p) { p.pan.value = s * (.2 + i * .08); g.connect(p); p.connect(f); } else g.connect(f); o.start(t); o.stop(t + 7.5); } });
    voice('sine', hz(26), t, 2.4, .16, 1.5, 2.4, bassBus);
    [[74, 0], [81, .11], [85, .22], [90, .36], [93, .54]].forEach(([n, d], i) => key(n, land + d, .75 - i * .09, leadBus, (i % 2 ? .5 : -.5), 4.5));
    return land - ctx.currentTime;
  };
  M.dispose = () => { M.playing = false; clearTimeout(timer); try { out.disconnect(); } catch (_) { /* closed */ } };
  return M;
}
