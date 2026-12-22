// Clip-driven locomotion for the 16-bone Character rig. Real motion-captured-style clips (Quaternius Universal Animation Library, CC0; baked offline onto this rig
// by tools/clips/bake-ual.mjs into assets/core/clips/ual.json) replace the procedural gait. This file is pure maths (no three.js): a clip library, and a locomotion
// state machine that turns the actor's state (speed, ground, vertical speed, water depth, crouch) into a blended pose.
//   idle <-> walk <-> jog <-> sprint : one shared gait phase. Every clip's playback rate is chosen so the planted foot moves with the ground (rate = speed / the clip's
//     measured native speed, clamped); between gaits the clips are phase-aligned on the left heel strike and cross-faded, so feet do not skate or snap.
//   crouch idle / crouch walk, jump start -> airborne loop -> landing, swim idle / swim forward.
// Honest limits: rates are clamped (0.55 to 1.5), so between about 1.4 and 3 m/s two gaits are blended and residual foot slide is measured, not zero (see docs/CHARACTER_CLIPS.md).
// Sideways travel plays the forward gait (the body turns toward travel in third person); turn-in-place, mantle, vault and climb clips are not integrated yet.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const N = 48, FOOT_L = -1, FOOT_R = 1;   // pose floats per frame (16 bones x 3); onStep side: -1 left foot, +1 right (the Character's own convention)

export class ClipLib {
  constructor(json) {
    this.source = json.source; this.rig = json.rig; this.fps = json.fps; this.clips = {};
    for (const [k, c] of Object.entries(json.clips)) this.clips[k] = { name: k, dur: c.dur, frames: c.frames, loop: c.loop, speed: c.speed, strike: c.strike, data: Float32Array.from(c.data) };
  }
  has(n) { return !!this.clips[n]; }
  // linear sample into out (accumulated with weight w)
  add(name, t, w, out) {
    const c = this.clips[name]; if (!c || w <= 0) return; const nf = c.frames - 1; let f = c.loop ? ((t / c.dur) % 1 + 1) % 1 * nf : clamp(t / c.dur, 0, 1) * nf; const i = Math.min(nf - 1, Math.floor(f)), u = f - i, a = i * N, b = (i + 1) * N, d = c.data;
    for (let k = 0; k < N; k++) out[k] += (d[a + k] + (d[b + k] - d[a + k]) * u) * w;
  }
  static async load(url) { const r = await fetch(url); if (!r.ok) throw new Error('clips: ' + r.status + ' ' + url); return new ClipLib(await r.json()); }
}

export const GAIT = { walk: 'Walk_Loop', jog: 'Jog_Fwd_Loop', sprint: 'Sprint_Loop', idle: 'Idle_Loop', crouchIdle: 'Crouch_Idle_Loop', crouchWalk: 'Crouch_Fwd_Loop', jumpStart: 'Jump_Start', jumpLoop: 'Jump_Loop', jumpLand: 'Jump_Land', swimIdle: 'Swim_Idle_Loop', swimFwd: 'Swim_Fwd_Loop' };
export const RATE = { min: 0.55, max: 1.5 };

export class ClipLoco {
  constructor(lib, o = {}) {
    this.lib = lib; this.p = o.phase ?? 0; this.t = o.t ?? 0; this.air = 0; this.airT = 0; this.landT = 0; this.landW = 0; this.crouchW = 0; this.swimW = 0; this.was = true; this.lastSide = 0; this.pose = new Float32Array(N); this.w = {}; this.strikePrev = 0;
    this.G = { ...GAIT, ...(o.names || {}) };
  }
  // speed in m/s (world), s: Character state. Writes this.pose (Euler per bone, the rig's own convention). Returns the footstep events fired this call: [{side}].
  update(dt, s) {
    const L = this.lib, G = this.G, c = n => L.clips[n], out = this.pose, ev = [], sp = Math.max(0, s.speed || 0), back = (s.vf || 0) < -0.3 * sp && sp > 0.4;
    out.fill(0); this.t += dt;
    const air = !s.onGround && (s.depth || 0) < 0.8, swim = (s.depth || 0) > 0.8;
    this.crouchW += ((s.crouch ? 1 : 0) - this.crouchW) * Math.min(1, dt * 9); this.swimW += ((swim ? 1 : 0) - this.swimW) * Math.min(1, dt * 7);
    if (air) { this.airT += dt; this.air += (1 - this.air) * Math.min(1, dt * 16); } else { if (this.was === false && this.airT > 0.12) { this.landT = 0.0001; } this.airT = 0; this.air += (0 - this.air) * Math.min(1, dt * 12); }
    this.was = !air;
    const jl = c(G.jumpLand); if (this.landT > 0) { this.landT += dt; if (this.landT > (jl ? jl.dur : 0.4)) this.landT = 0; }
    // ---- gait ladder: walk -> jog -> sprint on one phase ----
    const wk = c(G.walk), jg = c(G.jog), spr = c(G.sprint), id = c(G.idle), nat = { walk: wk.speed, jog: jg.speed, sprint: spr.speed };
    const wIdle = 1 - sstep((sp - 0.1) / 0.45), moving = 1 - wIdle;
    const toJog = sstep((sp - 1.5) / 1.4), toSprint = sstep((sp - 4.2) / 1.6);
    const wWalk = moving * (1 - toJog), wJog = moving * toJog * (1 - toSprint), wSpr = moving * toJog * toSprint;
    // cycles per second: each clip wants speed / native speed playback; blended by weight. Clamp the per-clip rate.
    const cps = (clip, nsp) => clamp(sp / Math.max(0.2, nsp), RATE.min, RATE.max) / clip.dur;
    const sumW = wWalk + wJog + wSpr || 1, cyc = (wWalk * cps(wk, nat.walk) + wJog * cps(jg, nat.jog) + wSpr * cps(spr, nat.sprint)) / sumW;
    const dir = back ? -1 : 1; this.p = s.clock != null ? ((s.clock + wk.strike[0]) % 1 + 1) % 1 : ((this.p + dir * cyc * dt * (s.onGround ? 1 : 0.35)) % 1 + 1) % 1;   // the foot planner's stride clock, when it owns the legs, so shoulders and hips turn with the real steps
    // footsteps: left heel strike at the reference clip's strike phase, right half a cycle later
    if (s.onGround && moving > 0.3) { const sL = wk.strike[0], sR = wk.strike[1], a = this.strikePrev, b = this.p, cross = k => dir > 0 ? (a <= b ? a < k && b >= k : (k > a || k <= b)) : (a >= b ? a > k && b <= k : (k < a || k >= b)); if (cross(sL)) ev.push({ side: FOOT_L }); if (cross(sR)) ev.push({ side: FOOT_R }); }
    this.strikePrev = this.p;
    const ph = (clip) => (((this.p + (wk.strike[0] - clip.strike[0])) % 1 + 1) % 1) * clip.dur;
    const stand = (1 - this.crouchW) * (1 - this.air) * (1 - this.swimW), crouch = this.crouchW * (1 - this.air) * (1 - this.swimW);
    const idleT = this.t % id.dur;
    L.add(G.idle, idleT, wIdle * stand, out); L.add(G.walk, ph(wk), wWalk * stand, out); L.add(G.jog, ph(jg), wJog * stand, out); L.add(G.sprint, ph(spr), wSpr * stand, out);
    if (crouch > 0.001) { const cw = c(G.crouchWalk), ci = c(G.crouchIdle), m = sstep((sp - 0.12) / 0.3); L.add(G.crouchIdle, this.t % ci.dur, (1 - m) * crouch, out); L.add(G.crouchWalk, (((this.p * 2) % 1 + 1) % 1) * cw.dur, m * crouch, out); }
    // jump: start clip while rising, loop in the air, landing clip over the ground gait
    const air1 = this.air * (1 - this.swimW);
    if (air1 > 0.001) { const js = c(G.jumpStart), jlp = c(G.jumpLoop), a = this.airT < js.dur ? 1 - sstep((this.airT - js.dur * 0.6) / (js.dur * 0.4)) : 0; L.add(G.jumpStart, Math.min(this.airT, js.dur), a * air1, out); L.add(G.jumpLoop, this.airT, (1 - a) * air1, out); }
    if (this.swimW > 0.001) { const m = sstep((sp - 0.15) / 0.3), sf = c(G.swimFwd), si = c(G.swimIdle); L.add(G.swimIdle, this.t % si.dur, (1 - m) * this.swimW, out); L.add(G.swimFwd, ((this.t / sf.dur) % 1) * sf.dur, m * this.swimW, out); }
    this.landW = 0;
    if (this.landT > 0 && jl) { const e = this.landT / jl.dur, w = sstep(this.landT / 0.06) * (1 - sstep((e - 0.55) / 0.45)); this.landW = w; if (w > 0) { const tmp = new Float32Array(N); L.add(G.jumpLand, this.landT, 1, tmp); for (let k = 0; k < N; k++) out[k] = lerp(out[k], tmp[k], w); } }
    this.w = { idle: wIdle * stand, walk: wWalk * stand, jog: wJog * stand, sprint: wSpr * stand, crouch, air: air1, swim: this.swimW, land: this.landW, cyc, back };
    return ev;
  }
}
