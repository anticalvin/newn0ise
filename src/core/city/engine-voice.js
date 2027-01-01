// The player's engine, built from firings instead of a held note: every cylinder's bang is its own short ringing pulse, a little stronger or weaker than its neighbour, laid out over
// whole engine cycles so the loop has no seam. Three loops (idle, middle, high) are cross-faded and re-pitched by revs, under load they open up and gain grit, off load they burble.
// firing() and blend() are pure, so node can test them.
export const REVS = [900, 2400, 4800], IDLE = 850, RED = 6300;
/* one loop at `rpm`: `cycles` two-turn cycles of a `cyl` cylinder four-stroke at sample rate `rate` */
export function firing(rate, rpm, cyl = 4, cycles = 24, seed = 1) {
  const per = 120 / rpm, n = Math.round(per * cycles * rate), out = new Float32Array(n), r = (k => () => (k = k * 16807 % 2147483647) / 2147483647)(seed * 7919 + rpm), amp = Array.from({ length: cyl }, () => .84 + r() * .32), off = Array.from({ length: cyl }, () => (r() - .5) * .05);
  const len = Math.min(n, Math.round(rate * Math.min(.09, per * .75))), F = [[62, 26, 1], [118, 34, .75], [233, 60, .42], [455, 120, .22], [910, 240, .1]];
  for (let c = 0; c < cycles; c++) for (let k = 0; k < cyl; k++) { const at = Math.round((c + (k + off[k]) / cyl) * per * rate), a = amp[k] * (.93 + r() * .14), h = .35 + r() * .3; let lp = 0; for (let i = 0; i < len; i++) { const t = i / rate; let v = 0; for (const [f, d, g] of F) v += Math.sin(6.2832 * f * t) * Math.exp(-d * t) * g; lp += ((r() * 2 - 1) - lp) * .3; v += lp * Math.exp(-150 * t) * h; const e = Math.min(1, i / 12) * Math.min(1, (len - i) / 60); out[((at + i) % n + n) % n] += v * a * e; } }
  let m = 0, top = 0; for (const v of out) m += v; m /= n; for (let i = 0; i < n; i++) { out[i] -= m; top = Math.max(top, Math.abs(out[i])); } for (let i = 0; i < n; i++) out[i] /= top || 1; return out;
}
/* how loud each loop is and how fast it plays at these revs; the gains hold a steady power */
export function blend(rpm) { const L = Math.log, x = L(Math.max(500, rpm)), out = REVS.map((v, i) => { const a = i ? L(REVS[i - 1]) : -1e9, b = L(v), c = i < 2 ? L(REVS[i + 1]) : 1e9, u = x < b ? (i ? (x - a) / (b - a) : 1) : i < 2 ? 1 - (x - b) / (c - b) : 1; return { rate: rpm / v, gain: Math.sin(Math.max(0, Math.min(1, u)) * Math.PI / 2) }; }); return out; }
export const revs = x => IDLE + (RED - IDLE) * Math.max(0, Math.min(1, x));

export class EngineVoice {
  constructor() { this.c = null; this.on = false; this.load = 0; this.x = 0; }
  build(c, out, cyl) {
    this.drop(); this.c = c; this.cyl = cyl; this.g = c.createGain(); this.g.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 700; this.lp.Q.value = .8; const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 145; body.gain.value = 5; body.Q.value = 1.1; const sh = c.createWaveShaper(), k = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; k[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } sh.curve = k;
    this.drive = c.createGain(); this.drive.gain.value = .5; this.drive.connect(sh).connect(body).connect(this.lp).connect(this.g).connect(out); this.src = REVS.map((v, i) => { const d = firing(c.sampleRate, v, cyl, [10, 20, 36][i], cyl), b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.drive); s.start(); return { s, g }; });
    // air going in: quiet, and only when the throttle is open
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = this.airF = c.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .7; this.air = c.createGain(); this.air.gain.value = 0; s.connect(f).connect(this.air).connect(out); s.start(); this.src.push({ s, g: this.air });
  }
  /* x: revs 0..1, load 0..1, pitch: the vehicle's own size, vol: the mix */
  set(c, out, x, load, pitch = 1, vol = 1, cyl = 4) {
    if (this.c !== c || this.cyl !== cyl) this.build(c, out, cyl); const t = c.currentTime; this.on = true; this.load += (load - this.load) * .16; this.x += (x - this.x) * (x > this.x ? .22 : .12); const rpm = revs(this.x) * (1 + (this.x < .03 ? Math.sin(t * 5.1) * .012 : 0)), B = blend(rpm); B.forEach((b, i) => { this.src[i].s.playbackRate.setTargetAtTime(Math.max(.3, b.rate * pitch), t, .03); this.src[i].g.gain.setTargetAtTime(b.gain, t, .04); });
    const L = this.load; this.drive.gain.setTargetAtTime(.42 + L * .75, t, .05); this.lp.frequency.setTargetAtTime(520 + 1500 * this.x + 2600 * L * (.3 + this.x), t, .06); this.g.gain.setTargetAtTime(vol * (.1 + .07 * this.x + .1 * L), t, .06); this.air.gain.setTargetAtTime(vol * L * (.006 + .02 * this.x), t, .08); this.airF.frequency.setTargetAtTime(500 + 1500 * this.x, t, .08);
  }
  off() { if (!this.c || !this.on) return; this.on = false; const t = this.c.currentTime; this.g.gain.setTargetAtTime(0, t, .12); this.air.gain.setTargetAtTime(0, t, .1); }
  drop() { for (const { s } of this.src || []) { try { s.stop(); s.disconnect(); } catch { /* already stopped */ } } this.g?.disconnect(); this.air?.disconnect(); this.src = null; this.c=null; this.on=false; }
}
