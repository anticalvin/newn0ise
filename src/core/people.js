// People: named locals, reusable reaction profiles, a short memory of meaningful events, and the one runtime that decides how a person responds.
// Authored (DefSets, saved under their own keys):
//   reaction profile {id, name, rev, rules:[{id, label, when:{event, near?, task?, weather?, memory?, greets?, crowd?}, do, lines[], gesture, cooldown}], fallback:{do}}
//     rules are a PRIORITY LIST: the first one that matches and is off cooldown wins. `do` is ignore | greet | make_room | object | disengage.
//   person {id (a world actor id, stable), name, rev, profile, task, relations:[{with, as}], memoryLimit, memoryTtl}
// Saved progress (Runtime.snapshot): memory per person, which line each rule said last (so barks do not repeat), cooldowns, greet counts, the clock.
// Detailed behaviour runs only for people near the player; nothing here simulates the city. Nothing interrupts an open conversation or a running activity.
// Every decision is recorded with the rule it matched and why the others did not, for the editor's "why".
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' && Number.isFinite(v);
export const EVENTS = ['greet', 'approach', 'crowd', 'bump', 'weather'], DOS = ['ignore', 'greet', 'make_room', 'object', 'disengage'], GESTURES = ['none', 'wave', 'nod', 'shrug', 'point', 'step_back'];

export function blankProfile(id, name) { return { id, name: name || id, rev: 1, rules: [{ id: 'r1', label: 'Greeting', when: { event: 'greet', near: 3.5 }, do: 'greet', lines: ['Hello.'], gesture: 'nod', cooldown: 20 }], fallback: { do: 'ignore' } }; }
export function checkProfile(p) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!p || typeof p.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(p.id)) bad('id', 'id is 2 to 48 characters of a-z, 0-9, dot, dash, underscore, like "react.friendly".');
  if (!p || typeof p.name !== 'string' || !p.name.trim()) bad('name', 'Give the profile a name.');
  if (!Array.isArray(p && p.rules) || !p.rules.length) bad('rules', 'A profile needs at least one rule.'); else {
    const ids = new Set();
    for (const [i, r] of p.rules.entries()) {
      const at = 'rules.' + i;
      if (!r || typeof r.id !== 'string' || ids.has(r.id)) bad(at + '.id', 'Each rule needs its own id, like "r1".'); else ids.add(r.id);
      const w = (r && r.when) || {}; if (!EVENTS.includes(w.event)) bad(at + '.when.event', 'when.event is one of ' + EVENTS.join(', ') + '.');
      if (w.near !== undefined && !(num(w.near) && w.near > 0 && w.near <= 30)) bad(at + '.when.near', 'when.near is metres, above 0 and up to 30.');
      if (w.task !== undefined && !(Array.isArray(w.task) && w.task.every(x => typeof x === 'string'))) bad(at + '.when.task', 'when.task is a list of words the person\'s task must contain, like ["jogging"].');
      if (w.weather !== undefined && !['rain', 'dry'].includes(w.weather)) bad(at + '.when.weather', 'when.weather is "rain" or "dry".');
      if (w.memory !== undefined && !(w.memory && typeof w.memory === 'object' && typeof w.memory.kind === 'string')) bad(at + '.when.memory', 'when.memory is {kind:"encounter.outcome", encounter?, outcome?, within?} (within = seconds).');
      if (w.greets !== undefined && !(w.greets && (num(w.greets.gte) || num(w.greets.lte)))) bad(at + '.when.greets', 'when.greets is {gte:n} or {lte:n}: how many times the player has greeted this person.');
      if (w.crowd !== undefined && !(num(w.crowd) && w.crowd >= 1)) bad(at + '.when.crowd', 'when.crowd is how many other people must be close, 1 or more.');
      if (!DOS.includes(r && r.do)) bad(at + '.do', 'do is one of ' + DOS.join(', ') + '.');
      if (['greet', 'object'].includes(r && r.do) && !(Array.isArray(r.lines) && r.lines.length && r.lines.every(l => typeof l === 'string' && l.trim()))) bad(at + '.lines', 'A greeting or objection needs at least one line of speech.');
      if (r && r.gesture !== undefined && !GESTURES.includes(r.gesture)) bad(at + '.gesture', 'gesture is one of ' + GESTURES.join(', ') + '.');
      if (r && r.cooldown !== undefined && !(num(r.cooldown) && r.cooldown >= 0)) bad(at + '.cooldown', 'cooldown is seconds, 0 or more.');
    }
  }
  if (!p || !p.fallback || !DOS.includes(p.fallback.do) || ['greet', 'object'].includes(p.fallback.do)) bad('fallback', 'fallback.do is ignore, make_room or disengage (what they do when no rule matches).');
  return out;
}
export function checkPerson(p, ctx = {}) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!p || typeof p.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(p.id)) bad('id', 'id is the world actor id, like "ped.shopkeeper".'); else if (ctx.hasActor && !ctx.hasActor(p.id)) bad('id', 'There is no person "' + p.id + '" in this world.');
  if (!p || typeof p.name !== 'string' || !p.name.trim()) bad('name', 'Give the person a name.');
  if (!p || typeof p.profile !== 'string' || (ctx.hasProfile && !ctx.hasProfile(p.profile))) bad('profile', 'profile must be an existing reaction profile' + (ctx.profileIds ? ' (' + ctx.profileIds().join(', ') + ')' : '') + '.');
  if (p && p.task !== undefined && typeof p.task !== 'string') bad('task', 'task is a short phrase like "jogging".');
  if (p && p.memoryLimit !== undefined && !(Number.isInteger(p.memoryLimit) && p.memoryLimit >= 0 && p.memoryLimit <= 20)) bad('memoryLimit', 'memoryLimit is how many events they remember, 0 to 20.');
  if (p && p.memoryTtl !== undefined && !(num(p.memoryTtl) && p.memoryTtl >= 0)) bad('memoryTtl', 'memoryTtl is seconds before they forget, 0 or more.');
  for (const [i, r] of ((p && p.relations) || []).entries()) if (!r || typeof r.with !== 'string' || typeof r.as !== 'string') bad('relations.' + i, 'A relation is {with:"ped.x", as:"neighbour"}.');
  return out;
}
export const blankPerson = (id, name) => ({ id, name: name || id, rev: 1, profile: 'react.neutral', task: '', relations: [], memoryLimit: 4, memoryTtl: 3600 });

export const freshPeopleProgress = () => ({ v: 1, clock: 0, memory: {}, said: {}, cd: {}, greets: {}, last: {} });
export class PeopleRuntime {
  // host: {facts() -> {x,z,speed,rain,time}, actor(id) -> {x,z}|null, face(id, {x,z}, secs), sidestep(id, {x,z}, secs), say(id, name, text, meta), emit(type, data), busy() -> string|null, reserved(id) -> string|null, worldFact(name)}
  constructor(people, profiles, host, opt = {}) { this.people = people; this.profiles = profiles; this.host = host; this.progress = freshPeopleProgress(); this.log = []; this.near = new Map(); this.acc = 0; this.R = opt.radius || 20; this.lastRain = null; }
  prof(id) { return this.profiles.get(id); }
  snapshot() { return clone(this.progress); }
  restore(p) { this.progress = freshPeopleProgress(); if (p && p.v === 1) Object.assign(this.progress, clone(p)); this.near.clear(); }
  reset() { this.progress = freshPeopleProgress(); this.near.clear(); this.log = []; }
  // ---- memory ----
  remember(pid, entry) {
    const per = this.people.get(pid); if (!per || per.memoryLimit === 0) return; const m = this.progress.memory[pid] || (this.progress.memory[pid] = []); m.push({ ...entry, at: this.progress.clock }); while (m.length > (per.memoryLimit ?? 4)) m.shift();
  }
  memories(pid) { const per = this.people.get(pid), ttl = per && per.memoryTtl; return (this.progress.memory[pid] || []).filter(e => !ttl || this.progress.clock - e.at <= ttl); }
  // an event the world published (an encounter ended): everyone close enough, and anyone named in it, remembers it
  onEvent(ev) {
    if (ev.type !== 'encounter.outcome' || !ev.place) return; const seen = new Set(ev.actors || []);
    for (const per of this.people.list) { const a = this.host.actor(per.id); if (seen.has(per.id) || (a && Math.hypot(a.x - ev.place.x, a.z - ev.place.z) <= 25)) this.remember(per.id, { kind: 'encounter.outcome', encounter: ev.encounter, outcome: ev.outcome, label: ev.label || ev.outcome }); }
  }
  // ---- matching ----
  matchRule(r, per, ev, ctx) {   // -> null when it matches, else the plain reason it does not
    const w = r.when; if (w.event !== ev) return 'event is ' + ev + ', rule wants ' + w.event;
    if (w.near !== undefined && ctx.dist > w.near) return 'player is ' + ctx.dist.toFixed(1) + ' m away, rule needs within ' + w.near + ' m';
    if (w.task && !w.task.some(t => (per.task || '').toLowerCase().includes(t.toLowerCase()))) return 'task "' + (per.task || 'none') + '" is not ' + w.task.join(' or ');
    if (w.weather === 'rain' && !(ctx.rain > 0.3)) return 'needs rain'; if (w.weather === 'dry' && ctx.rain > 0.3) return 'needs dry weather';
    if (w.memory) { const hit = this.memories(per.id).find(m => m.kind === w.memory.kind && (!w.memory.encounter || m.encounter === w.memory.encounter) && (!w.memory.outcome || m.outcome === w.memory.outcome) && (!w.memory.within || this.progress.clock - m.at <= w.memory.within)); if (!hit) return 'does not remember ' + w.memory.kind + (w.memory.encounter ? ' ' + w.memory.encounter : '') + (w.memory.outcome ? ' (' + w.memory.outcome + ')' : ''); }
    const g = this.progress.greets[per.id] || 0; if (w.greets && ((num(w.greets.gte) && g < w.greets.gte) || (num(w.greets.lte) && g > w.greets.lte))) return 'greeted ' + g + ' times, rule needs ' + (num(w.greets.gte) ? '>= ' + w.greets.gte : '<= ' + w.greets.lte);
    if (w.crowd && ctx.crowd < w.crowd) return 'only ' + ctx.crowd + ' others close, needs ' + w.crowd;
    return null;
  }
  context(per) { const f = this.host.facts(), a = this.host.actor(per.id) || { x: f.x, z: f.z }; let crowd = 0; for (const o of this.people.list) if (o.id !== per.id) { const b = this.host.actor(o.id); if (b && Math.hypot(b.x - f.x, b.z - f.z) < 4) crowd++; } return { dist: Math.hypot(a.x - f.x, a.z - f.z), rain: f.rain, speed: f.speed || 0, crowd, time: f.time }; }
  // dry run: what would this person do for this event right now, and why not each other rule
  preview(pid, ev = 'greet') {
    const per = this.people.get(pid); if (!per) return null; const prof = this.prof(per.profile); if (!prof) return { person: pid, ok: false, reasons: ['profile "' + per.profile + '" is missing'] };
    const ctx = this.context(per), rows = []; let win = null;
    for (const r of prof.rules) { let why = this.matchRule(r, per, ev, ctx); const cdUntil = this.progress.cd[pid + '|' + r.id]; if (!why && cdUntil > this.progress.clock) why = 'on cooldown for ' + Math.ceil(cdUntil - this.progress.clock) + ' more seconds'; rows.push({ rule: r.id, label: r.label, do: r.do, matches: !why, why: why || 'matches' }); if (!why && !win) win = r; }
    return { person: pid, name: per.name, event: ev, rule: win ? win.id : null, do: win ? win.do : prof.fallback.do, rows, context: { dist: +ctx.dist.toFixed(1), rain: ctx.rain > 0.3, crowd: ctx.crowd, task: per.task, greets: this.progress.greets[pid] || 0, memories: this.memories(pid).map(m => m.kind + ' ' + (m.encounter || '') + ' ' + (m.outcome || '')) } };
  }
  // ---- deciding and acting ----
  react(pid, ev) {
    const per = this.people.get(pid); if (!per) return { ok: false, msg: 'No such person "' + pid + '".' }; const note = d => { this.progress.last[pid] = d; this.log.push(d); if (this.log.length > 60) this.log.shift(); return d; };
    const busy = this.host.busy(), res = this.host.reserved(pid); if (busy || res) return { ok: true, ...note({ t: +this.progress.clock.toFixed(1), person: pid, name: per.name, event: ev, rule: null, do: 'ignore', blocked: busy ? 'the player is busy: ' + busy : per.name + ' is in ' + res }) };
    const gl = this.progress.cd[pid + '|*']; if (gl > this.progress.clock && ev !== 'greet') return { ok: true, ...note({ t: +this.progress.clock.toFixed(1), person: pid, name: per.name, event: ev, rule: null, do: 'ignore', blocked: 'just reacted, waiting ' + Math.ceil(gl - this.progress.clock) + ' s' }) };
    if (ev === 'greet') this.progress.greets[pid] = (this.progress.greets[pid] || 0) + 1;
    const pv = this.preview(pid, ev); if (!pv || pv.ok === false) return { ok: false, msg: (pv && pv.reasons[0]) || 'no profile' }; const prof = this.prof(per.profile), rule = prof.rules.find(r => r.id === pv.rule), d = { t: +this.progress.clock.toFixed(1), person: pid, name: per.name, event: ev, rule: pv.rule, do: pv.do, why: pv.rows.map(r => r.rule + ': ' + r.why), context: pv.context };
    if (rule && rule.when.event === ev) { this.progress.cd[pid + '|' + rule.id] = this.progress.clock + (rule.cooldown ?? 20); }
    this.progress.cd[pid + '|*'] = this.progress.clock + 2.5; const f = this.host.facts();
    if (rule && ['greet', 'object'].includes(rule.do)) { const said = this.progress.said[pid] || (this.progress.said[pid] = {}); let i = ((said[rule.id] ?? -1) + 1) % rule.lines.length; said[rule.id] = i; d.line = rule.lines[i]; this.host.say(pid, per.name, d.line, { rule: rule.id, do: rule.do, gesture: rule.gesture || 'none' }); }
    if (['greet', 'object'].includes(pv.do) || (rule && rule.face)) this.host.face(pid, { x: f.x, z: f.z }, 4);
    if (pv.do === 'make_room') { this.host.sidestep(pid, this.awayFrom(pid, f, 1.4, true), 2.2); } else if (pv.do === 'disengage') { this.host.sidestep(pid, this.awayFrom(pid, f, 4, false), 3.5); }
    d.gesture = rule ? rule.gesture || 'none' : 'none'; if (d.gesture !== 'none') this.host.emit('people.gesture', { person: pid, gesture: d.gesture });
    this.host.emit('people.reacted', { person: pid, event: ev, rule: pv.rule, do: pv.do, line: d.line || null }); return { ok: true, ...note(d), line: d.line || null };
  }
  awayFrom(pid, f, m, side) { const a = this.host.actor(pid), dx = a.x - f.x, dz = a.z - f.z, l = Math.hypot(dx, dz) || 1; return side ? { x: a.x - dz / l * m, z: a.z + dx / l * m } : { x: a.x + dx / l * m, z: a.z + dz / l * m }; }
  // the player's greet action: the nearest person within reach answers
  greet() {
    const f = this.host.facts(); let best = null; for (const per of this.people.list) { const a = this.host.actor(per.id); if (!a) continue; const d = Math.hypot(a.x - f.x, a.z - f.z); if (d <= 3.5 && (!best || d < best.d)) best = { per, d }; }
    if (!best) return { ok: false, msg: 'Nobody is close enough to greet.' }; return this.react(best.per.id, 'greet');
  }
  nearest() { const f = this.host.facts(); let best = null; for (const per of this.people.list) { const a = this.host.actor(per.id); if (!a) continue; const d = Math.hypot(a.x - f.x, a.z - f.z); if (d <= 3.5 && (!best || d < best.d)) best = { id: per.id, name: per.name, d }; } return best; }
  tick(dt) {
    this.progress.clock += dt; this.acc += dt; if (this.acc < 0.24) return; this.acc = 0; const f = this.host.facts();
    const rain = f.rain > 0.3; if (this.lastRain !== null && rain !== this.lastRain) this.lastRain = rain, this.weatherChanged(f); this.lastRain = rain;
    for (const per of this.people.list) {
      const a = this.host.actor(per.id); if (!a) continue; const d = Math.hypot(a.x - f.x, a.z - f.z); if (d > this.R) { this.near.delete(per.id); continue; }
      const st = this.near.get(per.id) || 'far';
      if (st === 'far' && d < 4) { this.near.set(per.id, 'near'); this.react(per.id, 'approach'); }
      else if (st === 'near' && d < 1.3) { this.near.set(per.id, 'close'); this.react(per.id, (f.speed || 0) > 1.6 ? 'bump' : 'crowd'); }
      else if (st === 'close' && d > 2.2) this.near.set(per.id, 'near'); else if (st === 'near' && d > 7) this.near.set(per.id, 'far');
    }
  }
  weatherChanged(f) { for (const per of this.people.list) { const a = this.host.actor(per.id); if (a && Math.hypot(a.x - f.x, a.z - f.z) < 12) this.react(per.id, 'weather'); } }
  explain(pid) { const rows = (pid ? [this.people.get(pid)] : this.people.list).filter(Boolean).map(p => ({ id: p.id, name: p.name, profile: p.profile, task: p.task, memories: this.memories(p.id), last: this.progress.last[p.id] || null, greets: this.progress.greets[p.id] || 0, preview: this.preview(p.id, 'greet') })); return pid ? rows[0] || null : rows; }
  exec(c) {
    switch (c.cmd) {
      case 'people.explain': return { ok: true, people: this.explain(c.id), log: this.log.slice(-(c.log || 10)) };
      case 'people.greet': return this.greet();
      case 'people.react': return this.react(c.id, c.event || 'greet');
      case 'people.preview': { const p = this.preview(c.id, c.event || 'greet'); return p ? { ok: true, preview: p } : { ok: false, msg: 'No such person "' + c.id + '".' }; }
      case 'people.memory': return { ok: true, memory: c.id ? this.memories(c.id) : this.progress.memory };
      case 'people.progress.reset': this.reset(); return { ok: true, msg: 'Memories, cooldowns and greet counts cleared. Authored people are unchanged.' };
      default: return null;
    }
  }
}
