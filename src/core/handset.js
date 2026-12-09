// Handset: a small in-world device (First Light's; the Core smartphone in phone.js is a different device) with three views over state other systems already own, plus the one thing it owns itself, messages.
//   messages   rules a designer authors (DefSet 'message'): when something happens in the world (an encounter outcome, rain starting, an activity result, a car customised)
//              a message arrives after a delay. A rule fires once per cause, so reloading or replaying cannot send it twice.
//   fitness    the activity summary and history (read from the Activity Kit, never copied)
//   vehicles   the owned vehicles (read from the Garage); the actions here run the SAME commands as the garage panel and an agent: garage.recover, garage.repair.
// Saved: the inbox (messages, read flags), the clock and which causes already fired. Authored messages are never written by play.
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' && Number.isFinite(v);
export const WHEN_EVENTS = ['encounter.outcome', 'weather', 'activity.resolved', 'garage.customized', 'garage.recovered'];
export const blankMessage = (id, name, src = {}) => ({ id, name: name || id, rev: 1, from: src.from || 'Unknown', text: src.text || 'Hello.', when: src.when || { event: 'activity.resolved' }, delay: 3, once: true });
export function checkMessage(m) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!m || typeof m.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(m.id)) bad('id', 'id is 2 to 48 characters of a-z, 0-9, dot, dash, underscore, like "msg.courier-late".');
  if (!m || typeof m.name !== 'string' || !m.name.trim()) bad('name', 'Give the message rule a name.'); if (!m) return out;
  if (typeof m.from !== 'string' || !m.from.trim() || m.from.length > 40) bad('from', 'from is who sends it, 1 to 40 characters.');
  if (typeof m.text !== 'string' || !m.text.trim() || m.text.length > 240) bad('text', 'text is the message, 1 to 240 characters. {label}, {activity} and {score} are filled in.');
  const w = m.when || {}; if (!WHEN_EVENTS.includes(w.event)) bad('when.event', 'when.event is one of ' + WHEN_EVENTS.join(', ') + '.');
  if (w.weather !== undefined && !['rain', 'dry'].includes(w.weather)) bad('when.weather', 'when.weather is "rain" or "dry".');
  if (!num(m.delay) || m.delay < 0 || m.delay > 3600) bad('delay', 'delay is seconds before it arrives, 0 to 3600.');
  return out;
}
export const freshPhone = () => ({ v: 1, clock: 0, seq: 0, inbox: [], fired: {}, pending: [] });
export class Handset {
  // host: {facts() -> {rain}, activities() -> summary, vehicles() -> garage views, exec(cmd) -> result, emit(type, data), label(kind,id) -> string}
  constructor(messages, host) { this.messages = messages; this.host = host; this.state = freshPhone(); this.lastRain = null; this.log = []; }
  snapshot() { return clone(this.state); }
  restore(s) { this.state = freshPhone(); if (s && s.v === 1) Object.assign(this.state, clone(s)); this.lastRain = null; }
  reset() { this.state = freshPhone(); this.lastRain = null; this.log = []; }
  get unread() { return this.state.inbox.filter(m => !m.read).length; }
  match(rule, ev) {
    const w = rule.when; if (w.event !== ev.type) return false;
    if (w.encounter && ev.encounter !== w.encounter) return false; if (w.outcome && ev.outcome !== w.outcome) return false; if (w.activity && ev.activity !== w.activity) return false;
    if (w.minScore !== undefined && !(ev.max ? ev.score / ev.max >= w.minScore : false)) return false; if (w.weather && ev.weather !== w.weather) return false; return true;
  }
  // a world event: queue every rule that matches. The cause key makes it once-only.
  onEvent(ev) {
    for (const rule of this.messages.list) {
      if (!this.match(rule, ev)) continue; const cause = rule.id + '|' + (ev.encounter || '') + '|' + (ev.outcome || '') + '|' + (ev.activity || '') + (ev.type === 'activity.resolved' ? '|' + ev.run : '') + (ev.type === 'weather' ? '|' + ev.weather + '|' + (ev.nth || 0) : '');
      if (rule.once && this.state.fired[cause]) continue; this.state.fired[cause] = true; this.state.pending.push({ rule: rule.id, due: this.state.clock + rule.delay, ctx: { label: ev.label || ev.outcome || '', activity: ev.activityName || ev.activity || '', score: ev.score !== undefined ? ev.score + '/' + ev.max : '' }, cause });
      this.log.push({ t: +this.state.clock.toFixed(1), rule: rule.id, queued: true, cause }); if (this.log.length > 40) this.log.shift();
    }
  }
  tick(dt) {
    const s = this.state; s.clock += dt; const rain = this.host.facts().rain > 0.3;
    if (this.lastRain !== null && rain !== this.lastRain) { s.rainStarts = (s.rainStarts || 0) + (rain ? 1 : 0); this.onEvent({ type: 'weather', weather: rain ? 'rain' : 'dry', nth: rain ? s.rainStarts : s.rainStarts || 0 }); } this.lastRain = rain;
    if (!s.pending.length) return; const due = s.pending.filter(p => p.due <= s.clock); if (!due.length) return; s.pending = s.pending.filter(p => p.due > s.clock);
    for (const p of due) { const rule = this.messages.get(p.rule); if (!rule) continue; const text = rule.text.replace(/\{(label|activity|score)\}/g, (_, k) => p.ctx[k] || ''); const m = { id: 'm' + (++s.seq), rule: rule.id, from: rule.from, text, at: +s.clock.toFixed(1), read: false }; s.inbox.push(m); while (s.inbox.length > 50) s.inbox.shift(); this.host.emit('phone.message', { id: m.id, from: m.from, text: m.text }); }
  }
  view(name) {
    switch (name) {
      case 'messages': return { unread: this.unread, messages: this.state.inbox.slice().reverse().map(m => ({ ...m })) };
      case 'fitness': { const a = this.host.activities(); return a || { day: 0 }; }
      case 'vehicles': return { vehicles: this.host.vehicles() };
      default: return null;
    }
  }
  exec(c) {
    switch (c.cmd) {
      case 'phone.state': return { ok: true, unread: this.unread, messages: this.view('messages').messages, pending: this.state.pending.length, log: this.log.slice(-10) };
      case 'phone.view': { const v = this.view(c.view || 'messages'); return v ? { ok: true, view: v } : { ok: false, msg: 'view is messages, fitness or vehicles.' }; }
      case 'phone.read': { const m = c.id ? this.state.inbox.find(x => x.id === c.id) : null; if (c.id && !m) return { ok: false, msg: 'No message "' + c.id + '".' }; for (const x of c.id ? [m] : this.state.inbox) x.read = true; return { ok: true, unread: this.unread }; }
      case 'phone.delete': { const n = this.state.inbox.length; this.state.inbox = this.state.inbox.filter(x => x.id !== c.id); return n === this.state.inbox.length ? { ok: false, msg: 'No message "' + c.id + '".' } : { ok: true }; }
      case 'phone.act': { if (!['garage.recover', 'garage.repair'].includes(c.action)) return { ok: false, msg: 'The phone can run garage.recover and garage.repair.' }; return this.host.exec({ cmd: c.action, id: c.id }); }
      case 'phone.progress.reset': this.reset(); return { ok: true, msg: 'Messages cleared. Authored message rules are unchanged.' };
      default: return null;
    }
  }
}
