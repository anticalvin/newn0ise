// Encounters: authored, versioned, data-only events a designer places in the world, and the one runtime that plays them (Editor Play and export run this same file).
// Pure: no DOM, no three.js. A game gives the runtime a small `host` (facts about the world, actors, speech) and the runtime does the rest.
//
//  AUTHORED (EncounterSet, saved under its own key, never touched by playing):
//    {format:'n0ise.encounters', version:1, seq, encounters:[{id, name, rev, place, start, when, actors, repeat, timeout, leave, beats, outcomes}]}
//    ids are stable and never reused; beats, choices and outcomes get ids from a counter, so renaming or reordering never breaks a reference.
//  PROGRESS (Runtime.progress, saved with the game save, separate): {clock, rng, facts, enc:{id:{status, count, outcome, lastEnd}}}.
//    Replacing the authored set never resets progress; resetting progress never edits the authored set.
//  COMMANDS (EncounterSet.exec): the only way to change authored data. Each is validated whole (nothing half-applies), undoable, and returns {ok, msg, code, path}.
//    The editor panel and a coding agent call the same ones: encounter.create/set/move/outcome.add/outcome.remove/remove/undo/redo/list/get/validate/reset.
//  RUNTIME (Runtime): checks eligibility, reserves actors, caps simultaneous encounters, ends or cancels them when the player leaves, and records WHY every encounter
//    was eligible, blocked or selected (`explain()`), with a seeded random choice so tests repeat.
export const FORMAT = 'n0ise.encounters', VERSION = 1;
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' && Number.isFinite(v);
const ID = /^[a-z0-9][a-z0-9._-]{1,47}$/;
export const KINDS = ['street', 'shop', 'interior'], MODES = ['player', 'ambient'], WEATHER = ['any', 'dry', 'rain'];
export function mulberry(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- defaults and validation ----------
export function blankEncounter(id, name, x = 0, z = 0) {
  return { id, name: name || id, rev: 1, place: { kind: 'street', x, z }, start: { mode: 'player', radius: 6, prompt: 'Talk', weight: 1 }, when: { time: null, weather: 'any', vehicle: 'foot', mission: null, facts: [] },
    actors: [{ role: 'npc', ref: null, spawn: { x, z: z + 1.5, color: '#6b7f73', skin: '#bd8764' } }], repeat: { mode: 'once', cooldown: 60, max: 0 }, timeout: { seconds: 0, outcome: null }, leave: { radius: 22, outcome: null },
    beats: [{ id: 'b1', role: 'npc', text: 'Hello.', variants: [], choices: [{ id: 'c1', label: 'Goodbye', outcome: 'o1' }] }], outcomes: [{ id: 'o1', label: 'Done', set: {}, moves: [], line: null, emit: null }] };
}
// checks one definition. `ctx` may carry {hasActor(ref), bounds:{minX,maxX,minZ,maxZ}}. Returns [{path, msg}], empty when fine.
export function checkEncounter(e, ctx = {}) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!e || typeof e !== 'object') return [{ path: '', msg: 'An encounter is an object: {id, name, place, start, ...}.' }];
  if (typeof e.id !== 'string' || !ID.test(e.id)) bad('id', 'id must be 2 to 48 characters of a-z, 0-9, dot, dash or underscore, like "enc.delayed-delivery". It is the stable name saves refer to.');
  if (typeof e.name !== 'string' || !e.name.trim()) bad('name', 'Give the encounter a name.');
  const p = e.place || {}; if (!KINDS.includes(p.kind)) bad('place.kind', 'place.kind is one of ' + KINDS.join(', ') + '.'); if (!num(p.x) || !num(p.z)) bad('place', 'place needs numbers x and z (metres).');
  else if (ctx.bounds && (p.x < ctx.bounds.minX || p.x > ctx.bounds.maxX || p.z < ctx.bounds.minZ || p.z > ctx.bounds.maxZ)) bad('place', 'That spot is outside the block. Stay inside x ' + ctx.bounds.minX + ' to ' + ctx.bounds.maxX + ', z ' + ctx.bounds.minZ + ' to ' + ctx.bounds.maxZ + '.');
  const s = e.start || {}; if (!MODES.includes(s.mode)) bad('start.mode', 'start.mode is "player" (the player starts it) or "ambient" (it starts by itself).'); if (!num(s.radius) || s.radius < 1 || s.radius > 80) bad('start.radius', 'start.radius is the trigger area in metres, 1 to 80.');
  if (s.prompt !== undefined && typeof s.prompt !== 'string') bad('start.prompt', 'start.prompt is the button text, like "Talk".'); if (s.weight !== undefined && !(num(s.weight) && s.weight > 0)) bad('start.weight', 'start.weight must be above 0.');
  const w = e.when || {}; if (w.time != null && !(Array.isArray(w.time) && w.time.length === 2 && w.time.every(t => num(t) && t >= 0 && t <= 24))) bad('when.time', 'when.time is null (any time) or [from, to] in hours 0 to 24, like [7, 19]. A window that wraps midnight is fine: [20, 4].');
  if (w.weather !== undefined && !WEATHER.includes(w.weather)) bad('when.weather', 'when.weather is one of ' + WEATHER.join(', ') + '.'); if (w.vehicle !== undefined && !['any', 'foot'].includes(w.vehicle)) bad('when.vehicle', 'when.vehicle is "foot" (player on foot) or "any".');
  if (w.mission != null && !(Array.isArray(w.mission) && w.mission.every(x => typeof x === 'string'))) bad('when.mission', 'when.mission is null or a list of mission state names.');
  for (const [i, f] of (w.facts || []).entries()) if (!f || typeof f.fact !== 'string' || !('is' in f || 'isNot' in f || 'unset' in f)) bad('when.facts.' + i, 'Each fact test is {fact:"name", is:"value"}, {fact, isNot:"value"} or {fact, unset:true}.');
  const roles = new Set(); if (!Array.isArray(e.actors) || !e.actors.length) bad('actors', 'An encounter needs at least one actor role: {role:"shopkeeper", ref:"ped.shopkeeper"} or {role, spawn:{x,z}}.');
  else for (const [i, a] of e.actors.entries()) { if (!a || typeof a.role !== 'string' || !/^[a-z][a-z0-9_]{0,23}$/.test(a.role)) { bad('actors.' + i + '.role', 'role is a short lowercase name like "courier".'); continue; } if (roles.has(a.role)) bad('actors.' + i + '.role', 'Two actors use the role "' + a.role + '".'); roles.add(a.role);
    if (!a.ref && !(a.spawn && num(a.spawn.x) && num(a.spawn.z))) bad('actors.' + i, 'Role "' + a.role + '" needs ref (an existing person, like "ped.shopkeeper") or spawn {x, z}.'); else if (a.ref && ctx.hasActor && !ctx.hasActor(a.ref)) bad('actors.' + i + '.ref', 'There is no person "' + a.ref + '" in this world.'); }
  const R = e.repeat || {}; if (!['once', 'repeatable'].includes(R.mode)) bad('repeat.mode', 'repeat.mode is "once" or "repeatable".'); if (R.cooldown !== undefined && !(num(R.cooldown) && R.cooldown >= 0)) bad('repeat.cooldown', 'repeat.cooldown is seconds, 0 or more.'); if (R.max !== undefined && !(Number.isInteger(R.max) && R.max >= 0)) bad('repeat.max', 'repeat.max is a whole number, 0 for no limit.');
  const outIds = new Set((e.outcomes || []).map(o => o && o.id)); if (!Array.isArray(e.outcomes) || !e.outcomes.length) bad('outcomes', 'An encounter needs at least one outcome.');
  else for (const [i, o] of e.outcomes.entries()) { if (!o || typeof o.id !== 'string' || !/^[a-z0-9_]{1,24}$/.test(o.id)) bad('outcomes.' + i + '.id', 'outcome ids are short, like "o1".'); if (!o || typeof o.label !== 'string') bad('outcomes.' + i + '.label', 'Give the outcome a label.');
    if (o && o.set && Object.values(o.set).some(v => !['string', 'number', 'boolean'].includes(typeof v))) bad('outcomes.' + i + '.set', 'set holds fact values: text, a number or true/false.');
    for (const [j, m] of ((o && o.moves) || []).entries()) if (!roles.has(m.role) || !(num(m.x) && num(m.z))) bad('outcomes.' + i + '.moves.' + j, 'A move is {role, x, z, despawn?} for one of this encounter\'s roles.'); }
  const beatIds = new Set((e.beats || []).map(b => b && b.id)); if (!Array.isArray(e.beats) || !e.beats.length) bad('beats', 'An encounter needs at least one beat (a line and its choices).');
  else for (const [i, b] of e.beats.entries()) { if (!b || typeof b.id !== 'string') { bad('beats.' + i + '.id', 'beat needs an id like "b1".'); continue; } if (!roles.has(b.role)) bad('beats.' + i + '.role', 'Beat "' + b.id + '" is spoken by "' + b.role + '", which is not one of the actors.'); if (typeof b.text !== 'string' || !b.text.trim()) bad('beats.' + i + '.text', 'Beat "' + b.id + '" needs its line of dialogue.');
    for (const [j, v] of (b.variants || []).entries()) if (!v || !v.if || typeof v.if.fact !== 'string' || typeof v.text !== 'string') bad('beats.' + i + '.variants.' + j, 'A variant is {if:{fact, is}, text}.');
    if (!Array.isArray(b.choices) || !b.choices.length) bad('beats.' + i + '.choices', 'Beat "' + b.id + '" needs at least one choice, or the player is stuck.');
    else for (const [j, c] of b.choices.entries()) { if (!c || typeof c.id !== 'string' || typeof c.label !== 'string') { bad('beats.' + i + '.choices.' + j, 'A choice is {id, label, outcome}.'); continue; } if (c.outcome ? !outIds.has(c.outcome) : !(c.goto && beatIds.has(c.goto))) bad('beats.' + i + '.choices.' + j, 'Choice "' + c.label + '" must lead to an outcome that exists, or to a beat (goto).'); } }
  const dup = (list, key, path) => { const seen = new Set(); for (const x of list || []) if (x && seen.has(x[key])) bad(path, 'Two entries share the id "' + x[key] + '".'); else seen.add(x && x[key]); }; dup(e.beats, 'id', 'beats'); dup(e.outcomes, 'id', 'outcomes');
  const T = e.timeout || {}; if (T.seconds !== undefined && !(num(T.seconds) && T.seconds >= 0)) bad('timeout.seconds', 'timeout.seconds is 0 (none) or more.'); if (T.seconds > 0 && !outIds.has(T.outcome)) bad('timeout.outcome', 'Pick the outcome that happens when time runs out.');
  const L = e.leave || {}; if (L.radius !== undefined && !(num(L.radius) && L.radius >= 3 && L.radius <= 200)) bad('leave.radius', 'leave.radius is metres, 3 to 200.'); if (L.outcome && !outIds.has(L.outcome)) bad('leave.outcome', 'leave.outcome must be an outcome that exists, or empty (walking away just cancels).');
  return out;
}
const fill = (e, base) => { const o = clone(base); for (const k of Object.keys(e)) o[k] = e[k] && typeof e[k] === 'object' && !Array.isArray(e[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? { ...o[k], ...e[k] } : e[k]; return o; };

// ---------- the authored set, with the shared commands ----------
export class EncounterSet {
  constructor({ defaults = [], store = null, ctx = {} } = {}) {
    this.defaults = clone(defaults); this.store = store; this.ctx = ctx; this.listeners = new Set(); this.undoStack = []; this.redoStack = []; this.doc = null;
    this.doc = this.load() || this.fresh();
  }
  fresh() { return { format: FORMAT, version: VERSION, seq: 100, encounters: clone(this.defaults) }; }
  load() { if (!this.store) return null; try { const j = this.store.get(); return j ? EncounterSet.migrate(j) : null; } catch (e) { this.loadError = e.message; return null; } }
  // versioned: a file from a newer n0ise is refused whole; older ones are upgraded here
  static migrate(j) {
    if (!j || j.format !== FORMAT) throw new Error('Not an encounter set (format ' + (j && j.format) + ').'); const v = +j.version || 1; if (v > VERSION) throw new Error('This encounter set was made by a newer n0ise (version ' + v + '). Update Core to open it.');
    if (!Array.isArray(j.encounters)) throw new Error('The encounter set has no encounters list.'); return { format: FORMAT, version: VERSION, seq: +j.seq || 100, encounters: j.encounters };
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  persist() { if (this.store) try { this.store.put(this.doc); } catch (e) { this.saveError = e.message; } }
  changed(why) { this.rev = (this.rev || 0) + 1; this.persist(); for (const f of this.listeners) f({ type: 'encounters.changed', why }); }
  get list() { return this.doc.encounters; }
  get(id) { return this.doc.encounters.find(e => e.id === id); }
  nextId(prefix) { return prefix + (++this.doc.seq); }
  validate(e) { return checkEncounter(e, this.ctx); }
  fail(code, msg, path) { return { ok: false, code, msg, path }; }
  // run a change on a copy; apply only if the whole set stays valid, push one undo entry
  mutate(label, fn) {
    const before = clone(this.doc), next = clone(this.doc);
    try { const r = fn(next); if (r && r.ok === false) return r; var extra = r; } catch (e) { return this.fail('encounter.invalid', e.message); }
    for (const e of next.encounters) { const p = this.validate(e); if (p.length) return this.fail('encounter.invalid', e.id + ': ' + p[0].msg, e.id + '.' + p[0].path); }
    const ids = next.encounters.map(e => e.id); if (new Set(ids).size !== ids.length) return this.fail('encounter.duplicate', 'Two encounters share an id.');
    this.doc = next; this.undoStack.push({ label, before, after: clone(next) }); if (this.undoStack.length > 100) this.undoStack.shift(); this.redoStack.length = 0; this.changed(label);
    return { ok: true, msg: label, ...(extra && typeof extra === 'object' ? extra : {}) };
  }
  undo() { const u = this.undoStack.pop(); if (!u) return this.fail('encounter.nothing', 'Nothing to undo.'); this.doc = clone(u.before); this.redoStack.push(u); this.changed('undo ' + u.label); return { ok: true, msg: 'Undid: ' + u.label }; }
  redo() { const u = this.redoStack.pop(); if (!u) return this.fail('encounter.nothing', 'Nothing to redo.'); this.doc = clone(u.after); this.undoStack.push(u); this.changed('redo ' + u.label); return { ok: true, msg: 'Redid: ' + u.label }; }
  // set one value by dotted path, e.g. {id, path:'start.radius', value:9} or 'when.time' or 'beats.0.text'. Bumps the encounter's rev.
  setPath(id, path, value) {
    return this.mutate('Edit ' + id + ' ' + path, d => {
      const e = d.encounters.find(x => x.id === id); if (!e) return this.fail('encounter.unknown', 'No encounter "' + id + '". Run {"cmd":"encounter.list"}.');
      const ks = String(path).split('.'); if (['id', 'rev'].includes(ks[0])) return this.fail('encounter.locked', ks[0] + ' cannot be edited: ids are stable.'); let o = e;
      for (const k of ks.slice(0, -1)) { if (o[k] == null || typeof o[k] !== 'object') return this.fail('encounter.path', 'No "' + path + '" in ' + id + '.'); o = o[k]; } o[ks[ks.length - 1]] = value; e.rev++;
    });
  }
  exec(c) {
    switch (c.cmd) {
      case 'encounter.list': return { ok: true, encounters: this.list.map(e => ({ id: e.id, name: e.name, rev: e.rev, place: e.place, mode: e.start.mode, repeat: e.repeat.mode, outcomes: e.outcomes.map(o => o.id) })), version: VERSION };
      case 'encounter.get': { const e = this.get(c.id); return e ? { ok: true, encounter: clone(e) } : this.fail('encounter.unknown', 'No encounter "' + c.id + '".'); }
      case 'encounter.validate': { const e = c.encounter || this.get(c.id); if (!e) return this.fail('encounter.unknown', 'Pass {id} or {encounter}.'); const p = this.validate(e); return { ok: p.length === 0, problems: p, msg: p.length ? p[0].msg : 'Valid.' }; }
      case 'encounter.create': return this.mutate('Create encounter', d => {
        const src = c.encounter || {}, id = src.id || ('enc.' + (String(src.name || 'new').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'new')); let uid = id, n = 1; while (d.encounters.some(e => e.id === uid) || (d.retired || []).includes(uid)) uid = id + '-' + (++n);
        const e = fill({ ...src, id: uid }, blankEncounter(uid, src.name, src.place && src.place.x, src.place && src.place.z)); d.encounters.push(e); return { id: uid };
      });
      case 'encounter.set': return this.setPath(c.id, c.path, c.value);
      case 'encounter.move': return this.mutate('Move ' + c.id, d => { const e = d.encounters.find(x => x.id === c.id); if (!e) return this.fail('encounter.unknown', 'No encounter "' + c.id + '".'); if (!num(c.x) || !num(c.z)) return this.fail('encounter.invalid', 'move needs numbers x and z.', 'place'); const dx = c.x - e.place.x, dz = c.z - e.place.z; e.place.x = c.x; e.place.z = c.z; for (const a of e.actors) if (a.spawn) { a.spawn.x += dx; a.spawn.z += dz; } for (const o of e.outcomes) for (const m of o.moves || []) { m.x += dx; m.z += dz; } if (c.kind) e.place.kind = c.kind; e.rev++; });
      case 'encounter.outcome.add': return this.mutate('Add outcome to ' + c.id, d => {   // add an outcome (and, with `choice`, the button that reaches it) with no code
        const e = d.encounters.find(x => x.id === c.id); if (!e) return this.fail('encounter.unknown', 'No encounter "' + c.id + '".'); const o = { id: 'o' + (++d.seq), label: c.label || 'New outcome', set: c.set || {}, moves: c.moves || [], line: c.line || null, emit: c.emit || null };
        e.outcomes.push(o); if (c.choice) { const b = e.beats.find(x => x.id === (c.choice.beat || e.beats[0].id)); if (!b) return this.fail('encounter.unknown', 'No beat "' + c.choice.beat + '" in ' + c.id + '.'); b.choices.push({ id: 'c' + (++d.seq), label: c.choice.label || o.label, outcome: o.id }); } e.rev++; return { outcome: o.id };
      });
      case 'encounter.outcome.remove': return this.mutate('Remove outcome from ' + c.id, d => { const e = d.encounters.find(x => x.id === c.id); if (!e) return this.fail('encounter.unknown', 'No encounter "' + c.id + '".'); if (e.outcomes.length < 2) return this.fail('encounter.invalid', 'An encounter needs at least one outcome.'); e.outcomes = e.outcomes.filter(o => o.id !== c.outcome); for (const b of e.beats) b.choices = b.choices.filter(x => x.outcome !== c.outcome); if (e.timeout.outcome === c.outcome) e.timeout = { seconds: 0, outcome: null }; if (e.leave.outcome === c.outcome) e.leave.outcome = null; e.rev++; });
      case 'encounter.remove': return this.mutate('Remove ' + c.id, d => { if (!d.encounters.some(e => e.id === c.id)) return this.fail('encounter.unknown', 'No encounter "' + c.id + '".'); d.encounters = d.encounters.filter(e => e.id !== c.id); d.retired = [...(d.retired || []), c.id]; });   // a removed id is retired: never reused
      case 'encounter.undo': return this.undo();
      case 'encounter.redo': return this.redo();
      case 'encounter.reset': return this.mutate('Reset to the shipped encounters', d => { d.encounters = clone(this.defaults); });
      case 'encounter.export': return { ok: true, doc: clone(this.doc) };
      case 'encounter.import': try { const d = EncounterSet.migrate(c.doc); return this.mutate('Import encounters', n => { n.encounters = clone(d.encounters); n.seq = Math.max(n.seq, d.seq); }); } catch (e) { return this.fail('encounter.invalid', e.message); }
      default: return null;
    }
  }
}

// ---------- the runtime ----------
const inWindow = (t, w) => !w || (w[0] <= w[1] ? t >= w[0] && t < w[1] : t >= w[0] || t < w[1]);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const freshProgress = () => ({ v: 1, clock: 0, rng: 0, seed: 1, facts: {}, enc: {} });
export class Runtime {
  // host: {facts() -> {x, z, time, rain, mission, inVehicle}, actor(ref) -> {x,z}|null, spawn(id, spec) -> id, despawn(id), hold(id, faceTarget|null), release(id), move(id, {x,z}, done), say(actorId, text), emit(type, data)}
  constructor(set, host, opt = {}) {
    this.set = set; this.host = host; this.cap = opt.cap || 1; this.progress = freshProgress(); this.rng = mulberry(1); this.active = null; this.reserved = new Map(); this.temps = new Map(); this.leaving = []; this.verdicts = new Map(); this.log = []; this.offers = []; this.dialogue = null; this.acc = 0; this.presenceR = opt.presence || 45;
    this.off = set.on(() => { this.sync(); }); this.setSeed(this.progress.seed);
  }
  setSeed(n) { this.progress.seed = n | 0; this.progress.rng = 0; this.rng = mulberry(n | 0); }
  rand() { this.progress.rng++; return this.rng(); }
  pr(id) { return this.progress.enc[id] || (this.progress.enc[id] = { status: 'idle', count: 0, outcome: null, lastEnd: -1e9 }); }
  note(id, verdict, why) { const k = id + '|' + verdict + '|' + why; if (this.last === k) return; this.last = k; this.log.push({ t: +this.progress.clock.toFixed(1), id, verdict, why }); if (this.log.length > 60) this.log.shift(); }
  def(id) { return this.set.get(id); }

  // ---- saved progress ----
  snapshot() { const p = clone(this.progress); for (const k of Object.keys(p.enc)) if (p.enc[k].status === 'active') p.enc[k].status = 'idle'; return p; }   // an interrupted encounter is not resumed mid-line: it is simply offered again
  restore(p) {
    this.end(false); for (const id of [...this.temps.keys()]) this.host.despawn(id); this.temps.clear(); this.leaving = []; const q = freshProgress(); if (p && p.v === 1) { Object.assign(q, { clock: +p.clock || 0, seed: p.seed | 0 || 1, rng: p.rng | 0, facts: { ...(p.facts || {}) }, enc: clone(p.enc || {}) }); for (const k of Object.keys(q.enc)) if (q.enc[k].status === 'active') q.enc[k].status = 'idle'; }
    this.progress = q; this.rng = mulberry(q.seed); for (let i = 0; i < q.rng; i++) this.rng(); this.sync();
  }
  // the world was rebuilt (new game): its people are gone, so forget who was spawned or reserved. Progress is replaced by restore() or resetProgress().
  worldReset() { this.active = null; this.dialogue = null; this.reserved.clear(); this.temps.clear(); this.leaving = []; this.offers = []; this.verdicts.clear(); this.sync(); }
  resetProgress() { this.end(false); this.progress = freshProgress(); this.setSeed(1); this.sync(); }

  // ---- eligibility: the reasons, in the order a designer would check them ----
  evaluate(e, f = this.host.facts()) {
    const why = [], pr = this.pr(e.id), place = e.place, d = dist(f, place), blocked = m => { why.push(m); return { id: e.id, eligible: false, status: 'blocked', reasons: why, dist: d }; };
    if (pr.status === 'active') return { id: e.id, eligible: false, status: 'active', reasons: ['running now'], dist: d };
    if (e.repeat.mode === 'once' && pr.count > 0) return blocked('already happened (one-shot), outcome "' + pr.outcome + '"');
    if (e.repeat.max > 0 && pr.count >= e.repeat.max) return blocked('reached its limit of ' + e.repeat.max + ' times');
    const cd = pr.lastEnd + e.repeat.cooldown - this.progress.clock; if (pr.count > 0 && cd > 0) return blocked('cooling down for ' + Math.ceil(cd) + ' more seconds');
    if (!inWindow(f.time, e.when.time)) return blocked('time ' + f.time.toFixed(1) + 'h is outside ' + e.when.time[0] + ' to ' + e.when.time[1]);
    const wet = f.rain > 0.3; if (e.when.weather === 'rain' && !wet) return blocked('needs rain'); if (e.when.weather === 'dry' && wet) return blocked('needs dry weather, it is raining');
    if (e.when.vehicle === 'foot' && f.inVehicle) return blocked('the player is in a vehicle'); if (e.when.mission && !e.when.mission.includes(f.mission)) return blocked('mission is "' + f.mission + '", needs ' + e.when.mission.join(' or '));
    for (const t of e.when.facts || []) { const v = this.progress.facts[t.fact]; if ('is' in t && v !== t.is) return blocked('fact "' + t.fact + '" is ' + (v === undefined ? 'unset' : '"' + v + '"') + ', needs "' + t.is + '"'); if ('isNot' in t && v === t.isNot) return blocked('fact "' + t.fact + '" is "' + v + '"'); if (t.unset && v !== undefined) return blocked('fact "' + t.fact + '" is already "' + v + '"'); }
    for (const a of e.actors) { const id = this.actorId(e, a), by = this.reserved.get(id); if (by && by !== e.id) return blocked('"' + a.role + '" is busy in ' + by); if (a.ref && !this.host.actor(a.ref)) return blocked('"' + a.ref + '" is not here'); }
    if (this.active && this.active.id !== e.id) return blocked('another encounter is running (' + this.active.id + '), cap ' + this.cap);
    if (d > e.start.radius) return blocked('too far: ' + d.toFixed(0) + ' m, trigger is ' + e.start.radius + ' m');
    why.push('all conditions hold, ' + d.toFixed(0) + ' m inside a ' + e.start.radius + ' m trigger'); return { id: e.id, eligible: true, status: 'eligible', reasons: why, dist: d };
  }
  actorId(e, a) { return a.ref || e.id + '.' + a.role; }
  explain(id) { const f = this.host.facts(), rows = this.set.list.filter(e => !id || e.id === id).map(e => { const v = this.evaluate(e, f), pr = this.pr(e.id); return { id: e.id, name: e.name, status: v.status, eligible: v.eligible, reasons: v.reasons, count: pr.count, outcome: pr.outcome, selected: !!(this.selected && this.selected.id === e.id) }; }); return id ? rows[0] || null : rows; }

  // ---- presence: authored actors who are part of the street even before the player talks to them ----
  presence(e, f) {   // should this encounter's spawned actors exist right now?
    const pr = this.pr(e.id); if (e.repeat.mode === 'once' && pr.count > 0) return false; if (!inWindow(f.time, e.when.time)) return false; if (e.when.vehicle === 'foot' && false) return false;
    for (const t of e.when.facts || []) { const v = this.progress.facts[t.fact]; if (('is' in t && v !== t.is) || ('isNot' in t && v === t.isNot) || (t.unset && v !== undefined)) return false; }
    return dist(f, e.place) <= this.presenceR * (this.temps.has(e.id) ? 1.2 : 1);
  }
  sync() {   // spawn or remove actors to match presence; also drop everything of an encounter that was removed or changed
    const f = this.host.facts(), want = new Set();
    for (const e of this.set.list) { if (!this.presence(e, f) && !(this.active && this.active.id === e.id)) continue; for (const a of e.actors) if (!a.ref && a.spawn) { const id = this.actorId(e, a); want.add(id); const t = this.temps.get(id); if (!t) { this.host.spawn(id, { ...a.spawn, encounter: e.id, role: a.role }); this.temps.set(id, { enc: e.id, role: a.role, rev: e.rev }); } else if (t.rev !== e.rev) { this.host.move(id, { x: a.spawn.x, z: a.spawn.z }, null, true); t.rev = e.rev; } } }
    for (const [id, t] of [...this.temps]) if (!want.has(id) && !this.leaving.some(l => l.id === id)) { this.host.despawn(id); this.temps.delete(id); }
    if (this.active && !this.def(this.active.id)) this.end(false);
  }

  // ---- tick: call from the fixed step ----
  tick(dt) {
    this.progress.clock += dt; this.acc += dt; if (this.acc < 0.19) return; const step = this.acc; this.acc = 0; const f = this.host.facts();
    this.sync();
    for (const l of [...this.leaving]) { const p = this.host.actor(l.id); if (!p || p.arrived || l.t++ > 400 || dist(p, f) > 60) { this.leaving.splice(this.leaving.indexOf(l), 1); this.sync(); } }
    if (this.active) { const e = this.def(this.active.id); this.watch(e, f, step); }
    this.offers = []; let ambient = [];
    for (const e of this.set.list) {
      const v = this.evaluate(e, f), old = this.verdicts.get(e.id); this.verdicts.set(e.id, v);
      if (v.eligible) { (e.start.mode === 'player' ? this.offers : ambient).push({ e, v }); if (!old || !old.eligible) this.note(e.id, 'eligible', v.reasons.join('; ')); }
      else if (v.status === 'blocked' && (!old || old.reasons[0] !== v.reasons[0]) && dist(f, e.place) < e.start.radius * 3) this.note(e.id, 'blocked', v.reasons[0]);
    }
    this.offers.sort((a, b) => a.v.dist - b.v.dist);
    if (!this.active && ambient.length) { const total = ambient.reduce((n, x) => n + x.e.start.weight, 0); let r = this.rand() * total, pick = ambient[0]; for (const x of ambient) { r -= x.e.start.weight; if (r <= 0) { pick = x; break; } } this.selected = { id: pick.e.id, from: ambient.map(x => x.e.id) }; this.note(pick.e.id, 'selected', 'chosen from [' + this.selected.from.join(', ') + '] by seed ' + this.progress.seed + ' draw ' + this.progress.rng); this.start(pick.e.id, 'ambient'); }
  }
  // what the player can start right now: [{id, label, dist}]
  available() { return this.offers.map(({ e, v }) => ({ id: e.id, label: e.start.prompt || 'Talk', dist: v.dist, name: e.name })); }

  // ---- running ----
  start(id, how = 'player') {
    const e = this.def(id); if (!e) return { ok: false, code: 'encounter.unknown', msg: 'No encounter "' + id + '".' };
    const v = this.evaluate(e); if (!v.eligible) { this.note(id, 'blocked', v.reasons[0]); return { ok: false, code: 'encounter.blocked', msg: 'Not now: ' + v.reasons[0] + '.', reasons: v.reasons }; }
    if ([this.active].filter(Boolean).length >= this.cap) return { ok: false, code: 'encounter.cap', msg: 'Too many encounters running.' };
    this.sync(); const f = this.host.facts(); this.active = { id, how, beat: e.beats[0].id, t: 0 }; this.pr(id).status = 'active';
    for (const a of e.actors) { const aid = this.actorId(e, a); this.reserved.set(aid, id); this.host.hold(aid, { x: f.x, z: f.z }); }
    this.note(id, 'started', how + ' start'); this.host.emit('encounter.started', { encounter: id, how }); this.show(e); return { ok: true, msg: 'Started ' + e.name };
  }
  show(e) {
    const b = e.beats.find(x => x.id === this.active.beat); let text = b.text; for (const v of b.variants || []) { const t = v.if, cur = this.progress.facts[t.fact]; if (('is' in t && cur === t.is) || ('isNot' in t && cur !== t.isNot) || (t.unset && cur === undefined)) { text = v.text; break; } }
    this.active.t = 0; this.dialogue = { encounter: e.id, name: e.name, beat: b.id, role: b.role, actor: this.actorId(e, e.actors.find(a => a.role === b.role)), text, choices: b.choices.map(c => ({ id: c.id, label: c.label })) };
    this.host.say(this.dialogue.actor, text, this.dialogue);
  }
  choose(choice) {
    if (!this.active) return { ok: false, code: 'encounter.idle', msg: 'No conversation is open.' }; const e = this.def(this.active.id), b = e.beats.find(x => x.id === this.active.beat), c = b.choices.find(x => x.id === choice) || b.choices[+choice - 1];
    if (!c) return { ok: false, code: 'encounter.choice', msg: 'No choice "' + choice + '". Choices: ' + b.choices.map(x => x.id).join(', ') + '.' };
    if (c.outcome) return this.finish(e, c.outcome, 'chose "' + c.label + '"'); this.active.beat = c.goto; this.show(e); return { ok: true };
  }
  watch(e, f, step) {   // timeout and leaving
    this.active.t += step; if (e.timeout.seconds > 0 && this.active.t >= e.timeout.seconds) return this.finish(e, e.timeout.outcome, 'no answer in ' + e.timeout.seconds + ' s');
    const anchor = e.actors.map(a => this.host.actor(this.actorId(e, a))).find(Boolean) || e.place, d = dist(f, anchor);
    if (d > e.leave.radius || (e.when.vehicle === 'foot' && f.inVehicle)) { if (e.leave.outcome) this.finish(e, e.leave.outcome, 'the player walked away'); else this.cancel('the player walked away'); }
  }
  // end without an outcome: nothing is consumed, so coming back offers the same encounter once more (never a second copy)
  cancel(why) { if (!this.active) return { ok: false, msg: 'Nothing is running.' }; const id = this.active.id; this.note(id, 'interrupted', why); this.end(true); this.host.emit('encounter.cancelled', { encounter: id, why }); return { ok: true, msg: 'Cancelled: ' + why }; }
  end(emit) { if (!this.active) return; const e = this.def(this.active.id), id = this.active.id; if (e) for (const a of e.actors) { const aid = this.actorId(e, a); this.reserved.delete(aid); this.host.release(aid); } this.pr(id).status = 'idle'; this.active = null; this.dialogue = null; this.sync(); }
  finish(e, outcomeId, why) {
    const o = e.outcomes.find(x => x.id === outcomeId); if (!o) return { ok: false, code: 'encounter.outcome', msg: 'No outcome "' + outcomeId + '".' }; const pr = this.pr(e.id);
    for (const [k, v] of Object.entries(o.set || {})) this.progress.facts[k] = v; pr.count++; pr.outcome = o.id; pr.lastEnd = this.progress.clock;
    const first = e.actors[0]; this.note(e.id, 'outcome', o.id + ' (' + why + ')'); const leaving = [];
    for (const m of o.moves || []) { const a = e.actors.find(x => x.role === m.role), aid = this.actorId(e, a); this.reserved.delete(aid); this.host.release(aid); this.host.move(aid, { x: m.x, z: m.z }, null); if (m.despawn !== false && !a.ref) leaving.push({ id: aid, t: 0 }); }
    const speaker = this.actorId(e, e.actors.find(a => a.role === (o.line && o.line.role)) || first); if (o.line && o.line.text) this.host.say(speaker, o.line.text, { outcome: o.id });
    this.leaving.push(...leaving); this.end(false); this.dialogue = null; this.host.emit('encounter.outcome', { encounter: e.id, outcome: o.id, label: o.label, place: { x: e.place.x, z: e.place.z }, actors: e.actors.map(a => this.actorId(e, a)) }); if (o.emit) this.host.emit(o.emit, { encounter: e.id, outcome: o.id });
    if (e.repeat.mode === 'once') this.sync(); return { ok: true, outcome: o.id, msg: o.label };
  }
  exec(c) {
    switch (c.cmd) {
      case 'encounter.explain': return { ok: true, encounters: this.explain(c.id), log: this.log.slice(-(c.log || 12)), seed: this.progress.seed, active: this.active && this.active.id };
      case 'encounter.state': return { ok: true, progress: this.snapshot(), active: this.active && { ...this.active }, dialogue: this.dialogue, offers: this.available() };
      case 'encounter.start': return this.start(c.id, 'player');
      case 'encounter.choose': return this.choose(c.choice);
      case 'encounter.cancel': return this.cancel('cancelled');
      case 'encounter.seed': this.setSeed(+c.seed || 1); return { ok: true, msg: 'Seed ' + this.progress.seed };
      case 'encounter.progress.reset': this.resetProgress(); return { ok: true, msg: 'Encounter progress cleared. The authored encounters are unchanged.' };
      default: return null;
    }
  }
  dispose() { this.off && this.off(); this.end(false); for (const id of this.temps.keys()) this.host.despawn(id); this.temps.clear(); }
}
