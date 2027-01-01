// Keeps the game smooth on whatever it runs on, without guessing wrong about why it is slow.
// Pure: it is fed frame times and answers with a rung. main.js turns a rung into render sizes and passes.
// The picture on screen always stays at the screen's own sharpness. What changes is how many pixels the world itself is
// drawn with before the sharp upscale (upscale.js), and how many of the extra light passes run: one small step at a time.

/* mpx: most pixels (millions) the world is drawn with. shed: 0 everything, 1 no lens and lighter clouds, 2 lighter edges and bounce, 3 only the essentials */
export const RUNGS = Object.freeze([[99, 0], [5, 0], [3.7, 0], [2.8, 0], [2.1, 1], [1.6, 1], [1.6, 2], [1.2, 2], [1.2, 3], [.9, 3], [.65, 3], [.45, 3]].map(([mpx, shed]) => Object.freeze({ mpx, shed })));
export const PERF_MAX = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 1 / 64;
/* how much of each screen side the world is drawn with; whole steps, so a small change never reallocates every buffer */
export const scaleFor = (rung, pixels) => clamp(Math.round(Math.sqrt(RUNGS[rung].mpx * 1e6 / Math.max(1, pixels)) / STEP) * STEP, .4, 1);
const same = (a, b, px) => RUNGS[a].shed === RUNGS[b].shed && scaleFor(a, px) === scaleFor(b, px);
/* the next rung that really looks different on this screen; on a small window the first few are all the same picture */
export function step(rung, by, pixels) { let r = rung; const dir = Math.sign(by); for (let n = Math.abs(by); n > 0; n--) { let q = r + dir; while (q >= 0 && q < RUNGS.length && same(q, r, pixels)) q += dir; if (q < 0 || q >= RUNGS.length) break; r = q; } return r; }
/* where to begin, before anything has been measured */
export function firstRung({ quality = 'high', gpu = '', saved = null, cores = 8 } = {}) {
  if (Number.isInteger(saved) && saved >= 0 && saved < RUNGS.length) return saved;
  if (quality === 'ultra') return 1;
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 10;
  if (/intel(?!.*\barc\b)|uhd|hd graphics|iris|mali|adreno|powervr|geforce (mx|gt )|radeon\(tm\) graphics|vega [0-9]\b/i.test(gpu)) return 6;
  return cores <= 4 ? 5 : 3;
}
/* A typical frame: single long ones (something loading) say nothing about what the machine can hold */
export function typical(times) { if (!times.length) return 0; const s = [...times].sort((a, b) => a - b), mid = s[s.length >> 1], ok = s.filter(t => t <= mid * 2.2); return ok.reduce((a, b) => a + b, 0) / ok.length; }
const median = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0;

export const SLOW = 19.6, FAST = 17.7, WINDOW = 1000, BUSY = 30;   /* BUSY: ms of our own work that are too many whatever the graphics card does */
export class Governor {
  constructor({ rung = 3, top = 0, pixels = 2e6, perfMax = PERF_MAX } = {}) { this.perfMax = perfMax; this.held = 0; this.rung = Math.max(rung, top); this.top = top; this.pixels = pixels; this.perf = 0; this.patience = 7; this.clear(); this.trial = null; this.hold = 0; this.slowFor = this.fastFor = 0; this.climbed = null; this.fps = 60; this.cpu = 0; this.bound = 'none'; this.clock = 0; }
  clear() { this.times = []; this.cpus = []; this.sum = 0; this.skip = 250; }
  /* frame: ms since the last frame; cpu: ms of our own work inside it. Returns true when rung or perf changed */
  frame(ms, cpu) {
    this.clock += ms; if (this.skip > 0) { this.skip -= ms; return false; }   // the frame that changes sizes is never judged
    this.times.push(ms); this.cpus.push(cpu); this.sum += ms; if (this.sum < WINDOW || this.times.length < 8) return false;
    const t = typical(this.times), c = median(this.cpus); this.times = []; this.cpus = []; this.sum = 0; this.fps = 1000 / t; this.cpu = c; return this.judge(t, c);
  }
  set(rung, perf = this.perf) { const moved = rung !== this.rung || perf !== this.perf; this.rung = rung; this.perf = perf; if (moved) this.clear(); return moved; }
  judge(t, c) {
    const T = this.trial; this.trial = null;
    if (T?.up) { if (t > T.t * 1.12) { this.noUp = this.clock + 6e4; return this.set(T.rung, T.perf); } }   // a sharper picture did cost something after all
    else if (T && T.perf !== this.perf ? c > T.c * .96 && t > SLOW && t > T.t * .95 : T && t > SLOW && t > T.t * .95) {   // saving our own work is judged by our own work: the rest of the frame is not its doing
      if (T.perf === this.perf && !T.far) { const r = step(this.rung, 3, this.pixels); if (r !== this.rung) { this.trial = { ...T, far: true }; return this.set(r); } }   // a screen shows frames in whole sixtieths, so a real saving can be too small to see: one larger step before giving up
      this.hold = this.clock + 45e3; this.slowFor = 0; if (T.perf !== this.perf) this.held = this.clock + 9e4; return this.set(T.rung, T.perf); }   // it bought nothing: give the picture back
    /* A browser makes our code wait when the graphics card is behind, and that waiting looks just like work of our own. So where there is none to save, or saving it bought nothing, fewer pixels get their try too. */
    const spent = this.perfMax === 0 || this.perf >= this.perfMax || this.clock < this.held, gpu = (c < t * .7 && c < BUSY || spent) && this.clock >= this.hold; this.bound = t <= SLOW ? 'none' : gpu ? 'gpu' : 'cpu';
    if (t > SLOW) {
      this.fastFor = 0; this.slowFor++;
      if (this.climbed != null && this.clock - this.climbed < 6000) { this.patience = Math.min(120, this.patience * 2); this.climbed = null; this.slowFor = 2; }   // that step up was one too many
      if (gpu) { if (this.slowFor < 2 && t < 28) return false; const r = step(this.rung, t > 45 ? 3 : t > 28 ? 2 : 1, this.pixels); if (r !== this.rung) { this.trial = { t, rung: this.rung, perf: this.perf }; this.slowFor = 0; return this.set(r); } }
      if (this.slowFor < (t > 45 ? 2 : 3)) return false; this.slowFor = 0;
      if (this.perf < this.perfMax && this.clock >= this.held) { this.trial = { t, c, rung: this.rung, perf: this.perf }; return this.set(this.rung, this.perf + 1); }
      // our own work is what takes the time, so a smaller picture is no help: give it back a step at a time, down to where nothing is left out of it
      const r = Math.max(this.top, 3, step(this.rung, -1, this.pixels)); if (c > t * .8 && r < this.rung && this.clock >= (this.noUp || 0)) { this.trial = { t, c, up: true, rung: this.rung, perf: this.perf }; return this.set(r); } return false;
    }
    this.slowFor = 0; if (t > FAST) { this.fastFor = 0; return false; }
    if (++this.fastFor < this.patience) return false; this.fastFor = 0;
    if (this.perf > 0) { this.climbed = this.clock; return this.set(this.rung, this.perf - 1); }
    const r = Math.max(this.top, step(this.rung, -1, this.pixels)); if (r === this.rung) return false; this.climbed = this.clock; return this.set(r);
  }
}
