// Activity Kit: the one lifecycle every hobby, workout or game uses, with the rules of each activity kept separate.
//   discover (a marker and prompt inside the place) -> check eligibility (time, energy, facts, "why not") -> enter (input and camera are captured)
//   -> take input (keyboard, pad, touch map to the same actions) -> resolve (score) -> grant (once) -> result (retry or exit) -> exit (normal controls back).
//   Cancel is always available and grants nothing. A run has a stable id (`<activity>#<n>`); a reward is recorded against it, so reloading or replaying cannot grant it twice.
// Authored (DefSet): activity {id, name, kind, place, prompt, when, ruleset, params, input, camera, energyCost, reward}. The progression tuning is a one-record DefSet too.
// Rulesets (`registerRuleset`) are the only activity-specific code: init/input/tick/done/result. New ones (fishing, basketball, a race) plug in without touching the lifecycle.
// Saved progress (ActivityRuntime.snapshot): run counters, granted run ids, best scores, counts, short history, and the Progression state. Authored data is never written by play.
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' && Number.isFinite(v);
export function mulberry(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- rulesets ----------
const P = (name, label, min, max, def) => ({ name, label, min, max, default: def });
export const RULESETS = {};
export function registerRuleset(name, def) { RULESETS[name] = { name, ...def }; return RULESETS[name]; }
// strength: press on each beat. A rep counts when the press lands inside the window around the beat.
registerRuleset('rhythm', {
  assist: (p, a) => ({ ...p, window: Math.min(0.8, p.window * (1 + 2 * a)), interval: p.interval * (1 + 0.6 * a) }),
  label: 'Rhythm (reps on the beat)', params: [P('beats', 'Reps', 3, 40, 10), P('interval', 'Seconds between reps', 0.4, 3, 0.9), P('window', 'Hit window (s)', 0.08, 0.8, 0.3)], hint: 'Press on each beat',
  init: (p) => ({ t: 0, lead: 1.2, hits: 0, miss: 0, next: 0, marks: Array.from({ length: p.beats }, (_, i) => ({ at: 1.2 + i * p.interval, state: 'wait' })), p }),
  input(s) { const m = s.marks.find(x => x.state === 'wait' && Math.abs(x.at - s.t) <= s.p.window); if (!m) { s.miss++; s.flash = 'miss'; return { event: 'miss' }; } m.state = 'hit'; s.hits++; s.flash = 'hit'; return { event: 'hit' }; },
  tick(s, dt) { s.t += dt; for (const m of s.marks) if (m.state === 'wait' && s.t > m.at + s.p.window) { m.state = 'miss'; s.miss++; s.flash = 'miss'; } },
  done: s => s.marks.every(m => m.state !== 'wait'),
  result: s => ({ score: s.hits, max: s.p.beats, summary: s.hits + ' of ' + s.p.beats + ' reps clean' }),
  view: s => ({ hint: 'Press on the beat', t: s.t, beats: s.marks.map(m => ({ at: m.at, state: m.state })), score: s.hits, max: s.marks.length, flash: s.flash }),
});
// cardio: keep a steady cadence for a set time. Each press is judged against the interval you are aiming for.
registerRuleset('pace', {
  assist: (p, a) => ({ ...p, tolerance: Math.min(0.8, p.tolerance + 0.3 * a) }),
  label: 'Pace (steady cadence)', params: [P('duration', 'Seconds', 6, 120, 20), P('hz', 'Presses per second', 0.8, 4, 1.6), P('tolerance', 'Tolerance (0 to 1)', 0.1, 0.8, 0.35)], hint: 'Keep a steady beat',
  init: p => ({ t: 0, last: null, good: 0, taps: 0, p }),
  input(s) { s.taps++; const iv = 1 / s.p.hz; let ok = false; if (s.last !== null) ok = Math.abs((s.t - s.last) - iv) <= iv * s.p.tolerance; s.last = s.t; if (ok) s.good++; s.flash = ok ? 'hit' : 'miss'; return { event: ok ? 'hit' : 'miss' }; },
  tick(s, dt) { s.t += dt; }, done: s => s.t >= s.p.duration,
  result: s => { const max = Math.max(1, Math.floor(s.p.duration * s.p.hz)); return { score: Math.min(max, s.good), max, summary: s.good + ' steady strides of ' + max }; },
  view: s => ({ hint: 'Keep a steady beat', t: s.t, duration: s.p.duration, score: s.good, max: Math.floor(s.p.duration * s.p.hz), flash: s.flash }),
});
// pool: a power meter sweeps up and down; stop it inside the band around the target to pot the ball.
registerRuleset('meter', {
  assist: (p, a) => ({ ...p, band: Math.min(0.6, p.band * (1 + 1.2 * a)), speed: p.speed * (1 - 0.5 * a) }),
  label: 'Meter (stop in the band)', params: [P('shots', 'Shots', 1, 15, 3), P('speed', 'Sweeps per second', 0.4, 4, 1.1), P('band', 'Band width (0 to 1)', 0.05, 0.6, 0.22)], hint: 'Stop the meter in the band',
  init: (p, rng) => { const s = { t: 0, shot: 0, potted: 0, p, rng, v: 0, target: 0.3 + rng() * 0.5, results: [] }; return s; },
  input(s) { const ok = Math.abs(s.v - s.target) <= s.p.band / 2; s.results.push(ok); if (ok) s.potted++; s.shot++; s.flash = ok ? 'hit' : 'miss'; s.target = 0.25 + s.rng() * 0.55; s.t += 0.25; return { event: ok ? 'hit' : 'miss' }; },
  tick(s, dt) { s.t += dt; const ph = (s.t * s.p.speed) % 2; s.v = ph < 1 ? ph : 2 - ph; }, done: s => s.shot >= s.p.shots,
  result: s => ({ score: s.potted, max: s.p.shots, summary: s.potted + ' of ' + s.p.shots + ' potted' }),
  view: s => ({ hint: 'Stop the meter in the band', meter: s.v, target: s.target, band: s.p.band, shot: s.shot, shots: s.p.shots, score: s.potted, max: s.p.shots, flash: s.flash }),
});

// ---------- authored activity ----------
export const rulesetDefaults = name => Object.fromEntries((RULESETS[name] ? RULESETS[name].params : []).map(p => [p.name, p.default]));
export function blankActivity(id, name, src = {}) {
  const rs = src.ruleset || 'rhythm';
  return { id, name: name || id, rev: 1, kind: 'gym', place: { x: 0, z: 0, radius: 2.4 }, prompt: name || 'Start', color: '#8fd3c0', when: { time: null, energyMin: 10, facts: [] }, ruleset: rs, params: rulesetDefaults(rs),
    input: { keys: ['space', 'enter'], pad: 0, touch: true }, camera: { yaw: Math.PI, dist: 4.2 }, energyCost: 15, reward: { strength: 1, endurance: 0 } };
}
export function checkActivity(a, ctx = {}) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!a || typeof a.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(a.id)) bad('id', 'id is 2 to 48 characters of a-z, 0-9, dot, dash, underscore, like "act.bench-press".');
  if (!a || typeof a.name !== 'string' || !a.name.trim()) bad('name', 'Give the activity a name.'); if (!a) return out;
  const p = a.place || {}; if (!num(p.x) || !num(p.z)) bad('place', 'place needs numbers x and z (metres).'); else if (ctx.bounds && (p.x < ctx.bounds.minX || p.x > ctx.bounds.maxX || p.z < ctx.bounds.minZ || p.z > ctx.bounds.maxZ)) bad('place', 'That spot is outside the block.');
  if (!num(p.radius) || p.radius < 0.8 || p.radius > 12) bad('place.radius', 'place.radius is how close you must stand, 0.8 to 12 metres.');
  const rs = RULESETS[a.ruleset]; if (!rs) bad('ruleset', 'ruleset is one of ' + Object.keys(RULESETS).join(', ') + '.'); else for (const q of rs.params) { const v = (a.params || {})[q.name]; if (!num(v) || v < q.min || v > q.max) bad('params.' + q.name, q.label + ' must be a number from ' + q.min + ' to ' + q.max + '.'); }
  const w = a.when || {}; if (w.time != null && !(Array.isArray(w.time) && w.time.length === 2 && w.time.every(t => num(t) && t >= 0 && t <= 24))) bad('when.time', 'when.time is null or [from, to] hours.'); if (w.energyMin !== undefined && !(num(w.energyMin) && w.energyMin >= 0 && w.energyMin <= 100)) bad('when.energyMin', 'when.energyMin is the energy needed to start, 0 to 100.');
  if (!num(a.energyCost) || a.energyCost < 0 || a.energyCost > 100) bad('energyCost', 'energyCost is 0 to 100.');
  if (!a.reward || typeof a.reward !== 'object' || Object.values(a.reward).some(v => !num(v) || v < 0 || v > 10)) bad('reward', 'reward is a weight per stat, 0 to 10, like {strength:1, endurance:0}.');
  const c = a.camera || {}; if (!num(c.yaw) || !num(c.dist) || c.dist < 1.5 || c.dist > 12) bad('camera', 'camera needs yaw (radians) and dist 1.5 to 12 metres.');
  if (!a.input || !Array.isArray(a.input.keys) || !a.input.keys.length) bad('input.keys', 'input.keys lists the keys that press, like ["space","enter"].');
  return out;
}
export const DEFAULT_PROGRESSION = [{ id: 'prog.config', name: 'Progression tuning', rev: 1, energyMax: 100, recoveryPerMin: 14, fatigueRecoveryPerMin: 6, gainPerRun: 2.4, fatiguePenalty: 0.5, diminishing: 0.6, maxConditioning: 100, dayLength: 600, graceDays: 1, decayPerDay: { strength: 1.5, endurance: 2.5 }, body: { shoulders: 0.12, chest: 0.10, waist: -0.04 } }];
export function checkProgression(c) {
  const out = [], bad = (path, msg) => out.push({ path, msg }), rng = (k, lo, hi, what) => { if (!num(c[k]) || c[k] < lo || c[k] > hi) bad(k, what + ' must be from ' + lo + ' to ' + hi + '.'); };
  if (!c || typeof c.id !== 'string') return [{ path: 'id', msg: 'The progression record keeps its id.' }];
  rng('energyMax', 10, 1000, 'energyMax'); rng('recoveryPerMin', 0, 200, 'recoveryPerMin'); rng('fatigueRecoveryPerMin', 0, 200, 'fatigueRecoveryPerMin'); rng('gainPerRun', 0, 50, 'gainPerRun'); rng('fatiguePenalty', 0, 1, 'fatiguePenalty'); rng('diminishing', 0, 0.95, 'diminishing'); rng('maxConditioning', 10, 1000, 'maxConditioning'); rng('dayLength', 30, 86400, 'dayLength (seconds of play per day)'); rng('graceDays', 0, 30, 'graceDays');
  for (const k of ['strength', 'endurance']) if (!c.decayPerDay || !num(c.decayPerDay[k]) || c.decayPerDay[k] < 0 || c.decayPerDay[k] > 100) bad('decayPerDay.' + k, 'decayPerDay.' + k + ' is conditioning lost per idle day, 0 to 100.');
  return out;
}

// ---------- progression state: temporary (energy, fatigue) separate from lasting (conditioning), and the body it shapes ----------
export class Progression {
  constructor(cfgSet) { this.cfgSet = cfgSet; this.state = Progression.fresh(cfgSet.get('prog.config')); }
  static fresh(c) { return { v: 1, energy: c.energyMax, fatigue: 0, conditioning: { strength: 0, endurance: 0 }, day: 0, dayClock: 0, lastTrainedDay: { strength: 0, endurance: 0 } }; }
  get cfg() { return this.cfgSet.get('prog.config'); }
  snapshot() { return clone(this.state); }
  restore(s) { this.state = s && s.v === 1 ? { ...Progression.fresh(this.cfg), ...clone(s), conditioning: { ...clone(s.conditioning || {}) }, lastTrainedDay: { strength: 0, endurance: 0, ...clone(s.lastTrainedDay || {}) } } : Progression.fresh(this.cfg); }
  advance(dt) { const c = this.cfg, s = this.state; s.energy = Math.min(c.energyMax, s.energy + c.recoveryPerMin * dt / 60 * (1 - s.fatigue / 200)); s.fatigue = Math.max(0, s.fatigue - c.fatigueRecoveryPerMin * dt / 60); s.dayClock += dt; while (s.dayClock >= c.dayLength) { s.dayClock -= c.dayLength; this.newDay(); } }
  newDay() { const c = this.cfg, s = this.state; s.day++; for (const k of Object.keys(s.conditioning)) { const idle = s.day - (s.lastTrainedDay[k] || 0); if (idle > c.graceDays) s.conditioning[k] = Math.max(0, s.conditioning[k] - (c.decayPerDay[k] || 0)); } }
  sleep() { const s = this.state; this.newDay(); s.energy = this.cfg.energyMax; s.fatigue = 0; s.dayClock = 0; }
  // spend energy and add lasting conditioning for one finished run. Returns what changed (for the history).
  apply(def, res) {
    const c = this.cfg, s = this.state, frac = res.max ? res.score / res.max : 0, gains = {}; s.energy = Math.max(0, s.energy - def.energyCost); s.fatigue = Math.min(100, s.fatigue + def.energyCost * 0.5);
    for (const [stat, w] of Object.entries(def.reward || {})) { if (!(stat in s.conditioning) || !w) continue; const room = 1 - c.diminishing * (s.conditioning[stat] / c.maxConditioning), g = +(c.gainPerRun * w * frac * room * (1 - c.fatiguePenalty * s.fatigue / 100)).toFixed(3); s.conditioning[stat] = Math.min(c.maxConditioning, +(s.conditioning[stat] + g).toFixed(3)); gains[stat] = g; if (g > 0) s.lastTrainedDay[stat] = s.day; }
    return gains;
  }
  body() { const c = this.cfg, s = this.state, st = s.conditioning.strength / c.maxConditioning, en = s.conditioning.endurance / c.maxConditioning; return { shoulders: +(1 + c.body.shoulders * st).toFixed(4), chest: +(1 + c.body.chest * st).toFixed(4), waist: +(1 + c.body.waist * en).toFixed(4), strength: st, endurance: en }; }
}

// ---------- the lifecycle ----------
export const freshActivityProgress = () => ({ v: 1, runs: {}, granted: {}, best: {}, counts: {}, history: [] });
export class ActivityRuntime {
  // host: {facts() -> {x,z,time}, busy() -> string|null (an encounter conversation), emit(type, data), seed}
  constructor(set, progression, host, opt = {}) { this.set = set; this.pg = progression; this.host = host; this.progress = freshActivityProgress(); this.phase = 'idle'; this.run = null; this.result = null; this.offers = []; this.acc = 0; this.clock = 0; this.seed = opt.seed || 7; }
  get capturing() { return this.phase !== 'idle'; }
  def(id) { return this.set.get(id); }
  snapshot() { return { ...clone(this.progress), progression: this.pg.snapshot() }; }
  restore(p) { this.cancel(true); this.progress = freshActivityProgress(); if (p && p.v === 1) { const { progression, ...rest } = clone(p); Object.assign(this.progress, rest); this.pg.restore(progression); } else this.pg.restore(null); }
  reset() { this.cancel(true); this.progress = freshActivityProgress(); this.pg.restore(null); }
  // eligibility: [] means go; otherwise plain reasons
  eligibility(a, f = this.host.facts()) {
    const why = [], st = this.pg.state;
    if (this.phase !== 'idle' && !(this.run && this.run.id === a.id)) why.push('another activity is running');
    const busy = this.host.busy(); if (busy) why.push(busy);
    if (a.when.time && !(a.when.time[0] <= a.when.time[1] ? f.time >= a.when.time[0] && f.time < a.when.time[1] : f.time >= a.when.time[0] || f.time < a.when.time[1])) why.push('open ' + a.when.time[0] + ' to ' + a.when.time[1] + ' only');
    if (st.energy < (a.when.energyMin ?? 0)) why.push('too tired (energy ' + Math.round(st.energy) + ', needs ' + a.when.energyMin + ')');
    if (f.inVehicle) why.push('get out of the car first');
    return why;
  }
  tick(dt) {
    this.clock += dt; this.pg.advance(dt);
    if (this.run) { const r = RULESETS[this.run.def.ruleset]; r.tick(this.run.state, dt); this.run.t += dt; const f = this.host.facts(); if (Math.hypot(f.x - this.run.def.place.x, f.z - this.run.def.place.z) > this.run.def.place.radius + 8) return this.cancel(false, 'you left'); if (this.phase === 'running' && r.done(this.run.state)) this.resolve(); return; }
    this.acc += dt; if (this.acc < 0.19) return; this.acc = 0; const f = this.host.facts(); this.offers = [];
    for (const a of this.set.list) { const d = Math.hypot(f.x - a.place.x, f.z - a.place.z); if (d <= a.place.radius) { const why = this.eligibility(a, f); this.offers.push({ id: a.id, label: a.prompt || a.name, name: a.name, dist: d, eligible: why.length === 0, reasons: why }); } }
    this.offers.sort((x, y) => x.dist - y.dist);
  }
  available() { return this.offers; }
  enter(id) {
    const a = this.def(id); if (!a) return { ok: false, code: 'activity.unknown', msg: 'No activity "' + id + '".' }; const why = this.eligibility(a); if (why.length) return { ok: false, code: 'activity.blocked', msg: 'Not now: ' + why[0] + '.', reasons: why };
    const n = (this.progress.runs[id] || 0) + 1; this.progress.runs[id] = n; const runId = id + '#' + n, rs = RULESETS[a.ruleset], assist = Math.max(0, Math.min(1, (this.host.assist ? this.host.assist() : 0) || 0)), params = assist && rs.assist ? rs.assist(clone(a.params), assist) : a.params;
    this.run = { id, def: clone(a), runId, assist, state: rs.init(params, mulberry(this.seed * 7919 + n * 104729 + id.length)), t: 0 }; this.phase = 'running'; this.result = null; this.host.emit('activity.entered', { activity: id, run: runId }); return { ok: true, run: runId, msg: 'Started ' + a.name };
  }
  input(action) {
    if (action === 'cancel') return this.cancel(false, 'cancelled'); if (this.phase === 'result') { if (action === 'retry') return this.retry(); if (action === 'act') return this.exit(); return { ok: true }; }
    if (this.phase !== 'running') return { ok: false, msg: 'No activity is running.' }; if (action !== 'act') return { ok: false, msg: 'Unknown action "' + action + '".' };
    const r = RULESETS[this.run.def.ruleset], res = r.input(this.run.state, this.run.t); this.host.emit('activity.input', { activity: this.run.id, event: res && res.event }); if (r.done(this.run.state)) this.resolve(); return { ok: true, ...res };
  }
  resolve() {
    const run = this.run; if (!run || this.phase !== 'running') return; const r = RULESETS[run.def.ruleset], res = r.result(run.state);
    let gains = {}, granted = false; if (!this.progress.granted[run.runId]) { this.progress.granted[run.runId] = true; granted = true; gains = this.pg.apply(run.def, res); }   // a run id is paid out once, ever
    const c = this.progress.counts, b = this.progress.best; c[run.id] = (c[run.id] || 0) + 1; if (res.score > (b[run.id] || 0)) b[run.id] = res.score;
    const day = this.pg.state.day, entry = { run: run.runId, activity: run.id, name: run.def.name, kind: run.def.kind, score: res.score, max: res.max, summary: res.summary, assist: run.assist || 0, gains, day, at: +this.clock.toFixed(1) }; this.progress.history.push(entry); while (this.progress.history.length > 40) this.progress.history.shift();
    this.phase = 'result'; this.result = { ...entry, granted, energy: Math.round(this.pg.state.energy), conditioning: clone(this.pg.state.conditioning) }; this.host.emit('activity.resolved', { activity: run.id, run: run.runId, score: res.score, max: res.max, gains, granted });
  }
  retry() { const id = this.run.id; this.phase = 'idle'; this.run = null; const e = this.enter(id); if (!e.ok) { this.result = null; this.host.emit('activity.exited', { activity: id }); return e; } return e; }
  exit() { const id = this.run && this.run.id; this.phase = 'idle'; this.run = null; this.result = null; this.acc = 1; if (id) this.host.emit('activity.exited', { activity: id }); return { ok: true, msg: 'Back to normal controls' }; }
  cancel(silent, why = 'cancelled') { if (!this.run) return { ok: false, msg: 'No activity is running.' }; const id = this.run.id; const wasRunning = this.phase === 'running'; this.phase = 'idle'; this.run = null; this.result = null; this.acc = 1; if (!silent) this.host.emit(wasRunning ? 'activity.cancelled' : 'activity.exited', { activity: id, why }); return { ok: true, msg: wasRunning ? 'Cancelled: nothing granted.' : 'Back to normal controls' }; }
  view() { if (!this.run) return null; const r = RULESETS[this.run.def.ruleset]; return { id: this.run.id, name: this.run.def.name, phase: this.phase, run: this.run.runId, hint: r.hint, state: this.phase === 'running' ? r.view(this.run.state) : null, result: this.result, energy: Math.round(this.pg.state.energy) }; }
  cameraHint() { return this.run ? this.run.def.camera : null; }
  // everything the "progress at home" screen shows
  summary() { const st = this.pg.state, c = this.pg.cfg; return { day: st.day, energy: Math.round(st.energy), energyMax: c.energyMax, fatigue: Math.round(st.fatigue), conditioning: { strength: +st.conditioning.strength.toFixed(1), endurance: +st.conditioning.endurance.toFixed(1) }, max: c.maxConditioning, body: this.pg.body(), best: { ...this.progress.best }, counts: { ...this.progress.counts }, history: this.progress.history.slice(-8).reverse() }; }
  exec(c) {
    switch (c.cmd) {
      case 'activity.state': return { ok: true, phase: this.phase, view: this.view(), offers: this.offers, summary: this.summary() };
      case 'activity.enter': return this.enter(c.id);
      case 'activity.input': return this.input(c.action || 'act');
      case 'activity.cancel': return this.cancel(false);
      case 'activity.exit': return this.exit();
      case 'activity.retry': return this.run ? this.retry() : { ok: false, msg: 'Nothing to retry.' };
      case 'activity.summary': return { ok: true, summary: this.summary() };
      case 'activity.progress.reset': this.reset(); return { ok: true, msg: 'Activity progress cleared. Authored activities are unchanged.' };
      case 'activity.rulesets': return { ok: true, rulesets: Object.values(RULESETS).map(r => ({ name: r.name, label: r.label, params: r.params })) };
      default: return null;
    }
  }
}
