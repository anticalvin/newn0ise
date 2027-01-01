// Arms that hang. Each arm is two weights on a hinge: the upper arm swings from a shoulder that is being carried about, the forearm swings from the upper arm. What moves them is what moves a real arm:
//   - the shoulder itself: setting off leaves the arms behind, stopping throws them forward, a turn swings one out and the other in, a step down drops them
//   - gravity, always straight down whatever the trunk is doing, less of it in the air and more on a landing
//   - a little muscle, in time with the opposite leg. It only keeps the swing going: it takes a stride or two to build, and it goes on for a moment after the legs have stopped
//   - the elbow: loose at a walk, held more bent the faster you go, and it never folds the wrong way
// Nothing in here is a pose or a clip. Angles are radians; `x` is the swing in the WORLD (+ is behind you), `o` is away from the body, `e` is the bend of the elbow (0 straight, + bent).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const G = 9.81, L = .43, L2 = .3, R = .19, W2 = G / L;
const H = 1 / 120;

/** how far and how bent somebody swings their arms at a speed (m/s) */
export function swingAt(v) { const jog = sstep((v - 2) / 1.2), run = sstep((v - 3.6) / 2.2); return { amp: .05 * Math.min(1, v / .4) + .23 * Math.min(1, v / 1.7) + .14 * jog + .2 * run, bend: .2 + .05 * Math.min(1, v) + .5 * jog + .62 * run, tone: .25 + .35 * jog + .25 * run, mid: -.02 - .05 * jog - .04 * run }; }

export class Sway {
  constructor(seed = 0) {
    const f = n => { const s = Math.sin((seed + 1) * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s); };
    /* no two people, and no two arms, swing alike */
    this.own = [.86 + f(1) * .26, .86 + f(2) * .26]; this.lag = [f(3) * .24 - .12, f(4) * .24 - .12]; this.hang = [.07 + f(5) * .05, .07 + f(6) * .05]; this.soft = .9 + f(7) * .25;
    this.a = [0, 1].map(() => ({ x: 0, vx: 0, o: .1, vo: 0, e: .2, ve: 0 })); this.acc = 0; this.was = null; this.af = [0, 0]; this.al = 0; this.up = 0; this.t = f(8) * 50; this.stir = 0;
  }
  reset() { this.was = null; this.acc = 0; for (const q of this.a) { q.x = q.vx = q.vo = q.ve = 0; q.o = .1; q.e = .2; } }
  /* s: { vf, vs m/s in the body's frame, yaw rad, twist how far the shoulders are turned from the hips, lift m (how high the hips are), air 0..1, load [right, left] 0..1 something heavy in that hand }, phase: turns of the stride clock or null when nobody walks, rate: strides a second */
  step(dt, s, phase, rate) {
    if (!(dt > 0)) return this.a; dt = Math.min(dt, .1); const w = this.was, sp = Math.hypot(s.vf, s.vs); this.t += dt;
    if (w) {
      let dy = s.yaw - w.yaw; dy -= Math.PI * 2 * Math.round(dy / (Math.PI * 2)); const spin = clamp(dy / dt, -9, 9), tw = clamp((s.twist - w.twist) / dt, -7, 7), sh = [s.vf + (spin + tw) * R, s.vf - (spin + tw) * R], lv = clamp((s.lift - w.lift) / dt, -6, 6), k = 1 - Math.exp(-dt * 26);
      for (let i = 0; i < 2; i++) this.af[i] += (clamp((sh[i] - (w.sh ? w.sh[i] : sh[i])) / dt, -26, 26) - this.af[i]) * k;
      this.al += (clamp((s.vs - w.vs) / dt + spin * s.vf, -22, 22) - this.al) * k; this.up += (clamp((lv - (w.lv ?? lv)) / dt, -9, 16) - this.up) * k; this.was = { ...s, sh, lv };
    } else this.was = { ...s };
    const q = swingAt(sp), back = s.vf < -.2 ? -1 : 1, Om = Math.PI * 2 * Math.max(.3, rate || .3), d = .9 * this.soft, n = Math.max(1, Math.min(14, Math.round(dt / H))), h = dt / n;
    /* how far behind its push an arm swings at this rhythm: push that much early, and as hard as this swing needs */
    const re = W2 - Om * Om, im = d * 2 * Om, size = Math.hypot(re, im), late = Math.atan2(im, re), air = s.air || 0, g = clamp(G * (1 - .8 * air) + this.up * (1 - air), 2, 24) / L;
    for (let u = 0; u < n; u++) {
      const ph = phase == null ? 0 : (phase + (u + 1 - n) / n * dt * (rate || 0)) * Math.PI * 2;
      for (let i = 0; i < 2; i++) {
        const a = this.a[i], sg = i ? -1 : 1, load = s.load?.[i] || 0, amp = q.amp * this.own[i] * (1 - .45 * load), heavy = 1 / (1 + load * .5), idle = Math.sin(this.t * .83 + i * 2.1) * .012 + Math.sin(this.t * 1.7 + i) * .006;
        const push = phase == null ? 0 : -Math.cos(ph + late + this.lag[i]) * sg * amp * size * back, mid = (q.mid + idle) * W2 * (1 - load * .7) - air * .42 * 9;
        const ax = -g * Math.sin(a.x) + mid + push + this.af[i] / L * .4 * Math.cos(a.x) - 2 * (phase == null ? 2.1 : d) * a.vx;
        a.vx += ax * h; a.x += a.vx * h;
        const out = this.hang[i] + .05 * sstep((sp - 2) / 2) + air * .5; a.vo += (-(W2 + 14) * (a.o - out) * heavy + sg * this.al / L * .34 - 2 * 1.5 * a.vo) * h; a.o += a.vo * h;
        if (a.o < .02) { a.o = .02; if (a.vo < 0) a.vo *= -.18; }   /* against your side */
        /* the forearm: left behind by the upper arm, pulled down by its own weight, held bent by as much as the pace asks */
        const rest = Math.max(.08, q.bend * (1 - .55 * load) + (sp > .5 ? .22 * clamp(-a.x * 1.6, -.5, 1) : 0)), tone = 26 + 120 * q.tone, ae = ax * .55 * (1 - q.tone) + (G / L2) * (1 - q.tone) * .35 * Math.sin(a.x) - tone * (a.e - rest) - (5 + 9 * q.tone) * a.ve;
        a.ve += ae * h; a.e += a.ve * h; if (a.e < .05) { a.e = .05; if (a.ve < 0) a.ve *= -.1; } else if (a.e > 2.2) { a.e = 2.2; a.ve = Math.min(0, a.ve); }
        a.x = clamp(a.x, -1.5, 1.15); a.o = Math.min(a.o, 1.2);
      }
    }
    for (const a of this.a) if (!Number.isFinite(a.x + a.vx + a.o + a.vo + a.e + a.ve)) { this.reset(); break; }
    return this.a;
  }
}
