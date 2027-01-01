// Rules: a small event-condition-action interpreter. Missions are DATA (a `logic.mission` entity holding a JSON rule list); this file is the only code that runs them.
// A rule: {id?, when:{event, <key>:<value>...}, if?:[condition...], then:[action...], once?:true (default: runs every time it matches)}.
//  - `when` matches an event on app.events by name; every other key must equal the event's field. Entity values may be an id or "tag:name"; actor "player" means the player.
//  - conditions: {flag, is?} {count, gte|lte|eq} {mission:"active|complete|failed"} {objective, done} {inZone, entity|actor} {not:condition}
//  - actions: {set, to?} {add, by?} {say} {objective, text} {done} {complete} {fail} {emit, ...data} {timer, seconds} {lock|unlock, msg?}
// Events come from interaction.* (interact.js), zone.enter/zone.exit (this file, from logic.zone entities), mission.*, timer and custom emits.
// State split (as for interactions): the authored records are never written. Flags, counters, objectives and status live in this world and die on Stop.
// The wider story conditions and actions (show, move, walk, talk, wait ...) are described in storydata.js and carried out by storyworld.js.
import { MORE_ACT, MORE_COND, HOLDS } from './storydata.js';
import { StoryWorld, isStoryAct, isStoryCond } from './storyworld.js';
const NUM = (c, k) => typeof c[k] === 'number';
const COND = { flag: 1, count: 1, mission: 1, objective: 1, inZone: 1, not: 1, ...MORE_COND };
const ACT = { set: 1, add: 1, say: 1, objective: 1, done: 1, complete: 1, fail: 1, emit: 1, timer: 1, lock: 1, unlock: 1, ...MORE_ACT };
const keyOf = (o, T) => Object.keys(o).find(k => Object.hasOwn(T, k));
const extra = (o, T) => { const k = Object.keys(o).find(k => typeof T[k] === 'function' && Object.hasOwn(T, k)); return k ? T[k](o) : null; };

// which of the wider actions this is, if any. An older action wins when both could match ({say, title} stays a say).
const OLD_ACT = ['set', 'add', 'say', 'objective', 'done', 'complete', 'fail', 'emit', 'timer', 'lock', 'unlock'];
const actKind = a => OLD_ACT.some(k => a[k] !== undefined) ? null : Object.keys(a).find(k => Object.hasOwn(MORE_ACT, k)) || null;

// static check: returns a list of problems in plain words (empty = fine). Used when a mission is saved and by `rules.check`.
export function checkRules(rules) {
  const out = [], bad = (i, m) => out.push(`rule ${i + 1}: ${m}`);
  if (!Array.isArray(rules)) return ['rules must be a list: [{"when":{"event":"..."},"then":[...]}]'];
  const cond = (c, i) => { if (!c || typeof c !== 'object' || !keyOf(c, COND)) return bad(i, `unknown condition ${JSON.stringify(c)}; use one of ${Object.keys(COND).join(', ')}`); const x = extra(c, MORE_COND); if (x) bad(i, x); if (c.not) cond(c.not, i); if (c.count !== undefined && !['gte', 'lte', 'eq'].some(k => NUM(c, k))) bad(i, `count "${c.count}" needs gte, lte or eq`); };
  rules.forEach((r, i) => {
    if (!r || typeof r !== 'object') return bad(i, 'must be an object');
    if (!r.when || typeof r.when.event !== 'string') bad(i, 'needs when.event, e.g. {"when":{"event":"interaction.picked"}}');
    if (r.if !== undefined) { if (!Array.isArray(r.if)) bad(i, '"if" must be a list'); else r.if.forEach(c => cond(c, i)); }
    if (!Array.isArray(r.then) || !r.then.length) bad(i, 'needs a non-empty "then" list');
    else r.then.forEach(a => { if (!a || typeof a !== 'object' || !keyOf(a, ACT)) return bad(i, `unknown action ${JSON.stringify(a)}; use one of ${Object.keys(ACT).join(', ')}`); const x = actKind(a) ? MORE_ACT[actKind(a)](a) : null; if (x) bad(i, x); if (a.timer !== undefined && !(a.seconds > 0)) bad(i, 'timer needs seconds > 0'); if (a.objective !== undefined && typeof a.text !== 'string') bad(i, `objective "${a.objective}" needs text`); });
  });
  return out;
}

// parse the text a mission stores; throws a plain message if it is not valid JSON
export function parseRules(text) {
  let v; try { v = JSON.parse(text || '[]'); } catch (e) { throw new Error('rules is not valid JSON: ' + e.message); } return v;
}

// Save-slot format: distinct from the rounded HUD snapshot. Only authored logic.mission records
// are currently portable; code-generated goal gadgets retain their preexisting restart semantics.
const CHECKPOINT_VERSION = 1, MAX_ROWS = 20000;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const safeKey = k => typeof k === 'string' && k.length <= 8192 && !['__proto__','constructor','prototype'].includes(k);
const clock = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const ckFail = m => { throw new Error('Mission checkpoint: ' + m); };
const rows = (x, label) => { if (!Array.isArray(x) || x.length > MAX_ROWS) ckFail('invalid ' + label); return x; };
const checkMap = (x, label, values) => {
  if (!record(x) || Object.keys(x).length > MAX_ROWS || !Object.entries(x).every(([k,v]) => safeKey(k) && values(v))) ckFail('invalid ' + label);
};
function jsonValue(v, depth = 0) {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (depth >= 16) return false;
  if (Array.isArray(v)) return v.length <= MAX_ROWS && v.every(x => jsonValue(x, depth + 1));
  return record(v) && Object.keys(v).length <= MAX_ROWS && Object.entries(v).every(([k,x]) => safeKey(k) && jsonValue(x, depth + 1));
}
// what an event said, without anything that cannot be saved
const plain = ev => Object.fromEntries(Object.entries(ev || {}).filter(([, v]) => v === null || ['string', 'boolean'].includes(typeof v) || (typeof v === 'number' && Number.isFinite(v))));
const definition = (title, limit, auto, rules) => JSON.stringify([title, limit, !!auto, rules]);
function expectedMission(r) {
  const p = r.parameters || {}, rules = parseRules(p.rules), errors = checkRules(rules);
  if (errors.length) ckFail('invalid authored rule in ' + r.id);
  return { id: r.id, definition: definition(p.title, +p.limit || 0, p.autostart, rules), rules: rules.length, once: new Set(rules.flatMap((rule, i) => rule.once ? [rule.id || i] : [])) };
}

// Pure preflight before replacing a scene, and again against the constructed runtime.
// Bound to the exact mission definitions inside the save, not currently open definitions.
export function validateMissionCheckpoint(state, sceneRecords) {
  if (!record(state) || state.version !== CHECKPOINT_VERSION || !clock(state.clock)) ckFail('unknown or damaged format');
  if (!Array.isArray(sceneRecords)) ckFail('missing scene entities');
  const entities = new Set(sceneRecords.map(r => r.id)), zones = new Set(sceneRecords.filter(r => r.prefab === 'logic.zone').map(r => r.id));
  const expected = new Map(sceneRecords.filter(r => r.prefab === 'logic.mission').map(r => [r.id, expectedMission(r)]));
  const seen = new Set();
  for (const m of rows(state.missions, 'missions')) {
    const e = expected.get(m?.id);
    if (!record(m) || !e || seen.has(m.id) || m.definition !== e.definition) ckFail('mission definition does not match the saved scene');
    seen.add(m.id);
    if (!['idle','active','complete','failed'].includes(m.status) || !clock(m.elapsed) || m.elapsed > state.clock || typeof m.note !== 'string') ckFail('invalid status or clock for ' + m.id);
    checkMap(m.flags, 'flags', v => jsonValue(v)); checkMap(m.counts, 'counts', v => typeof v === 'number' && Number.isFinite(v));
    const objectives = new Set();
    for (const o of rows(m.objectives, 'objectives')) {
      if (!record(o) || !safeKey(o.id) || objectives.has(o.id) || typeof o.text !== 'string' || typeof o.done !== 'boolean') ckFail('invalid objective');
      objectives.add(o.id);
    }
    const fired = rows(m.fired, 'once rules');
    if (new Set(fired).size !== fired.length || fired.some(k => !e.once.has(k))) ckFail('invalid once rule');
    for (const t of rows(m.timers, 'timers')) if (!record(t) || !safeKey(t.id) || !clock(t.at)) ckFail('invalid timer');
    // optional, from the story actions: rules part-way through their list, waiting to go on
    if (m.later !== undefined) for (const l of rows(m.later, 'waiting actions')) if (!record(l) || !Number.isInteger(l.rule) || !(l.rule >= 0 && l.rule < e.rules) || !Number.isInteger(l.step) || l.step < 0 || l.step > 1000 || !clock(l.at) || !jsonValue(l.ev)) ckFail('invalid waiting action');
  }
  if (seen.size !== expected.size) ckFail('a saved mission is missing');
  const occupancy = new Set();
  for (const o of rows(state.inside, 'zone occupancy')) {
    if (!record(o) || !zones.has(o.zone) || !['player','entity'].includes(o.kind) || (o.kind === 'player' ? o.id !== 'player' : !entities.has(o.id))) ckFail('invalid occupied zone');
    const k = JSON.stringify([o.zone,o.kind,o.id]); if (occupancy.has(k)) ckFail('duplicate occupied zone'); occupancy.add(k);
  }
  const locks = new Set();
  for (const l of rows(state.locks, 'interaction locks')) {
    if (!record(l) || !entities.has(l.id) || locks.has(l.id) || typeof l.message !== 'string' || !l.message) ckFail('invalid interaction lock');
    locks.add(l.id);
  }
  if (state.objects !== undefined) {
    const seenObjects = new Set(), nums = (v, n) => Array.isArray(v) && v.length === n && v.every(x => Number.isFinite(x));
    for (const o of rows(state.objects, 'changed objects')) {
      if (!record(o) || !entities.has(o.id) || seenObjects.has(o.id) || typeof o.hidden !== 'boolean' || !(o.person === true || (nums(o.p, 3) && nums(o.q, 4) && nums(o.s, 3)))) ckFail('invalid changed object');
      seenObjects.add(o.id);
    }
  }
  return state;
}

class Mission {
  constructor(rec, rules) { this.id = rec.id; this.title = rec.parameters.title; this.limit = +rec.parameters.limit || 0; this.rules = rules; this.status = 'idle'; this.flags = {}; this.counts = {}; this.obj = new Map(); this.fired = new Set(); this.timers = []; this.later = []; this.t = 0; this.note = ''; }
}

export class RuleWorld {
  constructor(app, interact, runtime = null) {
    this.a = app; this.in = interact; this.events = app.events; this.missions = []; this.zones = []; this.depth = 0; this.inside = new Map(); this.t = 0; this.listeners = [];
    const E = app.entities; this.story = new StoryWorld(app, this, runtime);
    E.recs.forEach(r => {
      if (r.prefab === 'logic.zone') { const rt = E.rt.get(r.id); if (rt) { rt.object.visible = false; this.zones.push({ id: r.id, name: r.parameters.zone, size: r.parameters.size, obj: rt.object, rec: r }); } }
      else if (r.prefab === 'logic.mission') { let rules; try { rules = parseRules(r.parameters.rules); } catch (e) { app.ui && app.ui.toast(r.parameters.title + ': ' + e.message); rules = []; } const p = checkRules(rules); if (p.length) app.ui && app.ui.toast(r.parameters.title + ' · ' + p[0]); this.missions.push(Object.assign(new Mission(r, p.length ? [] : rules), { auto: r.parameters.autostart })); }
    });
    // A load is not a new play session. Restore before subscribing; never re-emit
    // mission.started or an objective/reward event from an imported checkpoint.
    this.restoring = !!app.restoreMissionCheckpoint;
    if (this.restoring) this.restoreCheckpoint(app.restoreMissionCheckpoint);
    this.off = this.events.on('*', ev => this.onEvent(ev));
    if (!this.restoring) for (const m of this.missions) if (m.auto) this.start(m);
  }

  // a mission made in code (a goal gadget with no mission of its own), started at once
  addMission({ id, title, limit = 0, rules }) { const m = new Mission({ id, parameters: { title, limit } }, rules); this.missions.push(m); this.start(m); return m; }

  // ---------- references ----------
  rec(id) { return this.a.entities.recs.get(id); }
  isEntity(ref, id) { if (ref == null) return true; if (typeof ref === 'string' && ref.startsWith('tag:')) { const r = this.rec(id); return !!(r && r.tags && r.tags.includes(ref.slice(4))); } return ref === id; }
  isActor(ref, id) { if (ref == null) return true; return (ref === 'player' ? this.a.player && this.a.player.id : ref) === id; }
  entitiesOf(ref) { const out = []; this.a.entities.recs.forEach((r, id) => { if (this.isEntity(ref, id)) out.push(id); }); return out; }

  // ---------- event matching ----------
  matches(w, ev) {
    if (w.event !== ev.type) return false;
    for (const k of Object.keys(w)) { if (k === 'event') continue; const v = w[k], x = ev[k]; if (k === 'entity') { if (!this.isEntity(v, x)) return false; } else if (k === 'actor') { if (!this.isActor(v, x)) return false; } else if (x !== v) return false; }
    return true;
  }
  onEvent(ev) {
    if (this.restoring || this.depth > 8 || ev.type === 'rule.ran') return;   // an emit loop must not hang the game
    this.depth++;
    try {
      for (const m of this.missions) {
        if (m.status !== 'active') continue;
        m.rules.forEach((r, i) => {
          if (!this.matches(r.when, ev)) return; const key = r.id || i; if (r.once && m.fired.has(key)) return;
          if (!(r.if || []).every(c => this.test(m, c, ev))) return; if (r.once) m.fired.add(key); this.events.emit('rule.ran', { mission: m.id, rule: i }); this.go(m, i, 0, ev);
        });
      }
    }
    finally { this.depth--; }
  }

  // a rule's actions in order. `wait` and a conversation hold up what comes after them
  go(m, rule, step, ev) {
    const list = m.rules[rule].then;
    for (let i = step; i < list.length; i++) {
      const a = list[i], k = actKind(a);
      if (k === 'wait') { m.later.push({ rule, step: i + 1, at: this.t + a.wait, ev: plain(ev) }); return; }
      if (k && HOLDS.has(k) && i + 1 < list.length) { m.later.push({ rule, step: i + 1, at: Infinity, hold: k, ev: plain(ev) }); this.act(m, a, ev); return; }
      this.act(m, a, ev);
    }
  }
  resume(kind) { for (const m of this.missions) for (const l of m.later) if (l.hold === kind) { l.hold = null; l.at = this.t; } }

  // ---------- conditions ----------
  test(m, c, ev) {
    if (c.not) return !this.test(m, c.not, ev);
    if (c.flag !== undefined) return c.is === undefined ? !!m.flags[c.flag] : m.flags[c.flag] === c.is;
    if (c.count !== undefined) { const v = m.counts[c.count] || 0; return (NUM(c, 'gte') ? v >= c.gte : true) && (NUM(c, 'lte') ? v <= c.lte : true) && (NUM(c, 'eq') ? v === c.eq : true); }
    if (c.mission !== undefined) return m.status === c.mission;
    if (c.objective !== undefined) { const o = m.obj.get(c.objective); return !!o && o.done === (c.done !== false); }
    if (c.inZone !== undefined) return this.inZone(c.inZone, c);
    if (isStoryCond(c)) return this.story.test(m, c, ev);
    return false;
  }
  inZone(name, c) { const z = this.zones.filter(z => z.name === name); if (!z.length) return false; const pts = c.actor !== undefined ? this.actorPoints(c.actor) : this.entityPoints(c.entity); return pts.some(p => z.some(zz => this.contains(zz, p))); }
  contains(z, p) { z.obj.updateMatrixWorld(true); const l = z.obj.worldToLocal(p.clone()), [w, h, d] = z.size; return Math.abs(l.x) <= w / 2 && Math.abs(l.z) <= d / 2 && l.y >= -0.08 && l.y <= h; }
  actorPoints(ref) { const A = this.a, out = []; for (const x of [A.player, ...(A.combat ? A.combat.actors : [])]) if (x && this.isActor(ref, x.id)) out.push(x.pos.clone()); return out; }
  entityPoints(ref) { const out = []; this.in.entries.forEach(e => { if (this.isEntity(ref, e.id)) { e.obj.updateMatrixWorld(true); out.push(e.obj.getWorldPosition(e.obj.position.clone())); } }); return out; }

  // ---------- actions ----------
  act(m, a, ev) {
    if (a.set !== undefined) m.flags[a.set] = a.to === undefined ? true : a.to;
    else if (a.add !== undefined) m.counts[a.add] = (m.counts[a.add] || 0) + (a.by === undefined ? 1 : a.by);
    else if (a.say !== undefined) this.say(a.say);
    else if (a.objective !== undefined) { m.obj.set(a.objective, { text: a.text, done: false }); this.events.emit('mission.objective', { mission: m.id, objective: a.objective }); }
    else if (a.done !== undefined) { const o = m.obj.get(a.done); if (o && !o.done) { o.done = true; this.events.emit('mission.objective.done', { mission: m.id, objective: a.done }); this.say('✓ ' + o.text); } }
    else if (a.complete !== undefined) this.finish(m, 'complete', typeof a.complete === 'string' ? a.complete : 'Complete');
    else if (a.fail !== undefined) this.finish(m, 'failed', typeof a.fail === 'string' ? a.fail : 'Failed');
    else if (a.emit !== undefined) { const { emit, ...rest } = a; this.events.emit(emit, rest); }
    else if (a.timer !== undefined) m.timers.push({ id: a.timer, at: this.t + a.seconds });
    else if (a.lock !== undefined || a.unlock !== undefined) { const ref = a.lock ?? a.unlock; for (const id of this.entitiesOf(ref)) { const e = this.in.entries.get(id); if (e) { e.locked = a.lock !== undefined ? (a.msg || 'It is locked.') : null; } } }
    else if (isStoryAct(a)) this.story.act(m, a, ev);
  }
  // begin again from nothing (a mission started by another rule, or by command)
  restart(m) { m.flags = {}; m.counts = {}; m.obj.clear(); m.fired.clear(); m.timers = []; m.later = []; m.status = 'idle'; this.start(m); }
  say(t) { if (this.a.ui && this.a.ui.toast) this.a.ui.toast(t); }
  start(m) { if (m.status === 'active') return; m.status = 'active'; m.t = 0; m.note = ''; this.events.emit('mission.started', { mission: m.id }); this.dirty = true; }
  finish(m, status, note) { if (m.status !== 'active') return; m.status = status; m.note = note; this.events.emit('mission.' + (status === 'complete' ? 'complete' : 'failed'), { mission: m.id, note }); this.say((status === 'complete' ? '✓ ' : '✗ ') + m.title + ' · ' + note); this.dirty = true; }

  // ---------- fixed step: zones, timers, limits ----------
  tick(dt) {
    if (this.restoring) return;
    this.t += dt; this.story.tick(dt);
    for (const m of this.missions) for (const l of [...m.later]) if (this.t >= l.at) { m.later.splice(m.later.indexOf(l), 1); this.go(m, l.rule, l.step, l.ev); }
    for (const z of this.zones) {
      const seen = new Set(), now = [];
      for (const x of [this.a.player, ...(this.a.combat ? this.a.combat.actors : [])]) if (x && this.contains(z, x.pos)) now.push(['actor', x.id, x.pos]);
      this.in.entries.forEach(e => { e.obj.updateMatrixWorld(true); const p = e.obj.getWorldPosition(e.obj.position.clone()); if (this.contains(z, p)) now.push(['entity', e.id]); });
      for (const [kind, id] of now) { const k = z.id + '|' + kind + '|' + id; seen.add(k); if (!this.inside.has(k)) { this.inside.set(k, { z, kind, id }); this.events.emit('zone.enter', { zone: z.name, zoneId: z.id, [kind]: id }); } }
      for (const [k, v] of [...this.inside]) if (v.z === z && !seen.has(k)) { this.inside.delete(k); this.events.emit('zone.exit', { zone: z.name, zoneId: z.id, [v.kind]: v.id }); }
    }
    for (const m of this.missions) {
      if (m.status !== 'active') continue; m.t += dt;
      for (const tm of [...m.timers]) if (this.t >= tm.at) { m.timers.splice(m.timers.indexOf(tm), 1); this.events.emit('timer', { timer: tm.id }); }
      if (m.limit > 0 && m.t >= m.limit) this.finish(m, 'failed', 'Time is up');
    }
    this.hud();
  }

  // ---------- on-screen mission panel (glass, like the interaction prompt) ----------
  hud() {
    const live = this.missions.filter(m => m.status !== 'idle'); const sig = live.map(m => m.id + m.status + [...m.obj].map(([k, o]) => k + o.done + o.text).join() + (m.limit ? Math.ceil(m.limit - m.t) : '')).join('|'); if (sig === this.sig) return; this.sig = sig;
    if (!this.el) { const el = this.el = document.createElement('div'); el.className = 'ms-hud'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));top:calc(104px + env(safe-area-inset-top));max-width:min(300px,calc(100vw - 28px));padding:12px 14px;border-radius:18px;font:500 13px/1.35 system-ui,sans-serif;color:#f4efe6;background:rgba(18,18,20,.62);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);pointer-events:none;z-index:30'; document.body.appendChild(el); }
    this.el.style.display = live.length ? 'block' : 'none'; this.el.textContent = '';
    for (const m of live) {
      const header = document.createElement('div');
      header.className = 'ms-head';
      header.textContent = m.title;
      const badge = document.createElement('strong');
      const remaining = Math.max(0, Math.ceil(m.limit - m.t));
      badge.textContent = m.status === 'active' ? (m.limit ? Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0') : 'LIVE') : m.status.toUpperCase();
      badge.classList.toggle('urgent', m.status === 'failed' || (m.status === 'active' && !!m.limit && remaining <= 10));
      header.appendChild(badge); this.el.appendChild(header);
      if (m.note) { const note = document.createElement('div'); note.textContent = m.note; this.el.appendChild(note); }
      for (const [, o] of m.obj) { const l = document.createElement('div'); l.style.cssText = 'opacity:' + (o.done ? 0.55 : 1) + ';' + (o.done ? 'text-decoration:line-through' : ''); l.textContent = (o.done ? '✓ ' : '○ ') + o.text; this.el.appendChild(l); }
    }
    if (window.__N0_PLAYER__ && live.length && live.every(m => m.status !== 'active')) {
      const restart = document.createElement('button');
      restart.textContent = 'Run again [Enter]';
      restart.onclick = () => location.reload();
      this.el.appendChild(restart);
      if (!this.restart) {
        this.restart = e => { if (e.key === 'Enter' && !this.a.ui.modalOpen() && this.el?.querySelector('button')) location.reload(); };
        window.addEventListener('keydown', this.restart);
      }
    }
  }
  // Save full simulation state at one tick boundary. Do not save NPC zone occupancy:
  // their world state/positions are not yet persisted. Player and authored props are stable.
  checkpoint() {
    const records = [...this.a.entities.recs.values()];
    const authored = new Set(records.filter(r => r.prefab === 'logic.mission').map(r => r.id));
    if (!authored.size || this.missions.some(m => !authored.has(m.id))) return null;
    const entityIds = new Set(records.map(r => r.id)), playerId = this.a.player?.id;
    const state = { version: CHECKPOINT_VERSION, clock: this.t,
      missions: this.missions.map(m => ({ id: m.id, definition: definition(m.title, m.limit, m.auto, m.rules),
        status: m.status, elapsed: m.t, note: m.note, flags: structuredClone(m.flags), counts: {...m.counts},
        objectives: [...m.obj].map(([id,o]) => ({id,...o})), fired: [...m.fired], timers: m.timers.map(t => ({...t})),
        ...(m.later.length ? { later: m.later.map(l => ({ rule: l.rule, step: l.step, at: l.hold ? this.t : l.at, ev: l.ev })) } : {}) })),
      inside: [...this.inside.values()].flatMap(v => v.kind === 'actor' && v.id === playerId ? [{zone:v.z.id,kind:'player',id:'player'}] :
        v.kind === 'entity' && entityIds.has(v.id) ? [{zone:v.z.id,kind:'entity',id:v.id}] : []),
      locks: [...this.in.entries].flatMap(([id,e]) => entityIds.has(id) && typeof e.locked === 'string' && e.locked ? [{id,message:e.locked}] : []) };
    const objects = this.story.checkpoint(); if (objects.length) state.objects = objects;
    return validateMissionCheckpoint(state, records);
  }
  restoreCheckpoint(state) {
    validateMissionCheckpoint(state, [...this.a.entities.recs.values()]);
    // Make new containers, rather than letting a runtime mutate the saved record.
    const zoneById = new Map(this.zones.map(z => [z.id,z]));
    const byId = new Map(this.missions.map(m => [m.id,m]));
    for (const o of state.inside) if (!zoneById.has(o.zone) || (o.kind === 'entity' && !this.in.entries.has(o.id))) ckFail('missing runtime zone or object');
    for (const l of state.locks) if (!this.in.entries.has(l.id)) ckFail('missing locked object');
    for (const m of state.missions) if (!byId.has(m.id)) ckFail('missing runtime mission');
    this.t = state.clock;
    for (const x of state.missions) {
      const m = byId.get(x.id); m.status=x.status; m.t=x.elapsed; m.note=x.note;
      m.flags=structuredClone(x.flags); m.counts={...x.counts};
      m.obj=new Map(x.objectives.map(({id,text,done})=>[id,{text,done}]));
      m.fired=new Set(x.fired); m.timers=x.timers.map(t=>({...t})); m.later=(x.later||[]).map(l=>({...l,hold:null}));
    }
    this.inside.clear();
    for (const o of state.inside) {
      const z=zoneById.get(o.zone), kind=o.kind==='player'?'actor':'entity', id=o.kind==='player'?this.a.player.id:o.id;
      this.inside.set(z.id+'|'+kind+'|'+id,{z,kind,id});
    }
    this.in.entries.forEach(e=>{e.locked=null;});
    for (const l of state.locks) this.in.entries.get(l.id).locked=l.message;
    if (state.objects) this.story.restore(state.objects);
    this.sig=null;
  }
  // GameSave calls this only after the saved player pose and progress have been installed.
  resumeCheckpoint() { this.restoring=false; this.hud(); }
  // ---------- commands ----------
  snapshot() { return this.missions.map(m => ({ mission: m.id, title: m.title, status: m.status, note: m.note, flags: { ...m.flags }, counts: { ...m.counts }, objectives: [...m.obj].map(([id, o]) => ({ id, text: o.text, done: o.done })), seconds: +m.t.toFixed(1) })); }
  find(id) { return id == null ? this.missions[0] : this.missions.find(m => m.id === id || m.title === id); }
  dispose() { if (this.restart) window.removeEventListener('keydown',this.restart); this.off && this.off(); this.story.dispose(); this.inside.clear(); for (const z of this.zones) z.obj.visible = true; if (this.el) { this.el.remove(); this.el = null; } this.in.entries.forEach(e => { e.locked = null; }); }
}
