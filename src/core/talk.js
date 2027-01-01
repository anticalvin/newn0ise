// Talk: a conversation in Play. A `logic.talk` record holds the lines and answers (storydata.js); this shows them, takes the answer and says what happened:
//   talk.start {talk, entity?}   talk.line {talk, line}   talk.choice {talk, line, choice, answer}   talk.end {talk, entity?}
// While it is open the player's keys belong to the conversation (one context on the session's input stack) and the camera looks past the player at the speaker.
import { nextLine, parseTalk, checkTalk } from './storydata.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const PITCH = { none: 0, low: 150, middle: 240, high: 360 };
const calm = () => !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

export class Talk {
  constructor(app, { end }) { this.a = app; this.onEnd = end; this.cur = null; this.key = e => this.onKey(e); }
  get open() { return !!this.cur; }
  begin(id, o = {}) {
    const rec = this.a.entities.recs.get(id); if (!rec || rec.prefab !== 'logic.talk' || this.cur) return false;
    let lines; try { lines = parseTalk(rec.parameters.lines); } catch (e) { return false; } if (!lines.length || checkTalk(lines).length) { this.a.ui.toast(rec.parameters.title + ': this conversation has a problem. Open it in Story.'); return false; }
    const a = this.a, who = o.with && o.with !== id ? o.with : null, act = who && a.lv.rt?.actors.find(x => x.fromEntity === who) || null;
    this.cur = { id, lines, title: rec.parameters.title, voice: PITCH[rec.parameters.voice] || 0, name: rec.parameters.speaker, entity: who, act, line: null, n: 0, shown: 0, pick: 0, ready: .25 };
    a.session.enter('talk'); a.input.clearEdges?.(); document.exitPointerLock?.(); addEventListener('keydown', this.key, true); this.was = { dist: a.rig.tDist, cine: a.cinematic }; a.cinematic = true;
    if (act) { act.social?.abandon?.(); this.sentry = act.sentry; act.sentry = () => this.look(act); }
    this.mount(); this.frame(); a.events.emit('talk.start', { talk: id, ...(who ? { entity: who } : {}) }); if (this.cur) this.show(lines[0]); return true;
  }
  look(act) { const p = this.a.player; act.intent.mx = act.intent.mz = 0; const w = Math.atan2(p.pos.x - act.pos.x, p.pos.z - act.pos.z), d = Math.atan2(Math.sin(w - act.yaw), Math.cos(w - act.yaw)); act.yaw += d * .14; }
  // over the player's shoulder, at whoever is speaking
  frame() {
    const a = this.a, c = this.cur, p = a.player; let x, z; if (c.act) { x = c.act.pos.x; z = c.act.pos.z; } else if (c.entity) { const o = a.entities.rt.get(c.entity)?.object; if (o) { const e = o.matrixWorld.elements; x = e[12]; z = e[14]; } } if (x === undefined) return;
    if (Math.hypot(x - p.pos.x, z - p.pos.z) > 12) return; p.yaw = p.prevYaw = Math.atan2(x - p.pos.x, z - p.pos.z);
    const want = Math.atan2(p.pos.x - x, p.pos.z - z) + .5, r = a.rig; r.tYaw = r.yaw + Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)); r.tPitch = .1; r.tDist = Math.min(r.tDist, 3.1);
  }
  mount() {
    const w = this.ui = el('section', 'st-talk'); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', this.cur.title); this.who = el('b', 'st-talk-who'); this.text = el('p', 'st-talk-text'); this.text.setAttribute('aria-live', 'polite'); this.opts = el('div', 'st-talk-opts'); w.append(this.who, this.text, this.opts);
    w.addEventListener('pointerdown', e => { e.stopPropagation(); if (!e.target.closest('button')) this.next(); }); document.body.append(w); requestAnimationFrame(() => w.classList.add('on'));
  }
  show(line) {
    const c = this.cur; if (!line) return this.end(); c.line = line; c.shown = calm() ? line.text.length : 0; c.pick = 0; c.ready = .2; this.who.textContent = line.who || c.name || ''; this.who.hidden = !this.who.textContent; this.text.textContent = line.text.slice(0, c.shown); this.opts.textContent = ''; this.drawn = false;
    this.a.events.emit('talk.line', { talk: c.id, line: line.id }); if (this.cur === c && c.shown >= line.text.length) this.answers();
  }
  answers() {
    if (this.drawn) return; this.drawn = true; const c = this.cur, list = c.line.choices || [];
    if (!list.length) { const b = el('button', 'st-talk-next', nextLine(c.lines, c.line.id) ? 'Next' : 'Close'); b.onclick = () => this.next(); this.opts.append(b); return; }
    list.forEach((o, i) => { const b = el('button', 'st-talk-opt'); b.append(el('kbd', '', String(i + 1)), el('span', '', o.text)); b.onclick = () => this.choose(i); b.onpointerenter = () => this.mark(i); this.opts.append(b); }); this.mark(0);
  }
  mark(i) { const n = this.opts.children.length; if (!n) return; this.cur.pick = (i + n) % n; [...this.opts.children].forEach((b, k) => b.classList.toggle('on', k === this.cur.pick)); }
  next() { const c = this.cur; if (!c || c.ready > 0) return; if (c.shown < c.line.text.length) { c.shown = c.line.text.length; this.text.textContent = c.line.text; this.answers(); return; } if (c.line.choices && c.line.choices.length) return; this.show(nextLine(c.lines, c.line.id)); }
  choose(i) {
    const c = this.cur, o = c && c.line.choices && c.line.choices[i]; if (!o || c.ready > 0) return; const from = c.line.id; this.a.fx.play('click', .6);
    this.a.events.emit('talk.choice', { talk: c.id, line: from, choice: i + 1, answer: o.text }); if (this.cur === c) this.show(nextLine(c.lines, from, i));
  }
  onKey(e) {
    if (!this.cur || this.a.play?.paused || this.a.ui.modalOpen()) return; const k = e.key, n = this.cur.line?.choices?.length || 0; if (e.metaKey || e.ctrlKey || e.altKey || k === 'Escape' || k === 'Tab') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (/^[1-9]$/.test(k) && this.drawn) this.choose(+k - 1); else if (this.drawn && n && (k === 'ArrowDown' || k === 's')) this.mark(this.cur.pick + 1); else if (this.drawn && n && (k === 'ArrowUp' || k === 'w')) this.mark(this.cur.pick - 1);
    else if (k === 'Enter' || k === ' ' || k.toLowerCase() === 'f' || k.toLowerCase() === 'e') { if (this.drawn && n) this.choose(this.cur.pick); else this.next(); }
  }
  pad() {   // controller: A goes on, the D-pad or the stick moves between answers
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); if (!g) return; const y = g.axes[1] || 0, s = { a: g.buttons[0]?.pressed, u: g.buttons[12]?.pressed || y < -.6, d: g.buttons[13]?.pressed || y > .6 }, w = this.padWas || s; this.padWas = s; const n = this.cur.line?.choices?.length || 0;
    if (s.a && !w.a) { if (this.drawn && n) this.choose(this.cur.pick); else this.next(); } else if (n && this.drawn && s.d && !w.d) this.mark(this.cur.pick + 1); else if (n && this.drawn && s.u && !w.u) this.mark(this.cur.pick - 1);
  }
  tick(dt) {
    const c = this.cur; if (!c) return; if (c.ready > 0) c.ready -= dt; this.pad(); if (!this.cur || !c.line) return; if (!this.a.player.alive) return this.end();
    if (c.shown < c.line.text.length) { const was = Math.floor(c.shown); c.shown = Math.min(c.line.text.length, c.shown + dt * 48); const now = Math.floor(c.shown); if (now !== was) { this.text.textContent = c.line.text.slice(0, now); if (c.voice && now % 3 === 0 && /\w/.test(c.line.text[now - 1] || '')) this.a.fx.tone('triangle', c.voice * (1 + (now * 7 % 5) * .03), c.voice, .05, .05); } if (c.shown >= c.line.text.length) this.answers(); }
  }
  end() {
    const c = this.cur; if (!c) return; this.cur = null; this.padWas = null; removeEventListener('keydown', this.key, true); const w = this.ui; this.ui = null; w.classList.remove('on'); setTimeout(() => w.remove(), 260);
    this.a.session.leave('talk'); this.a.cinematic = this.was.cine; this.a.rig.tDist = this.was.dist; this.a.input.clearEdges?.(); if (c.act) c.act.sentry = this.sentry || null;
    this.a.events.emit('talk.end', { talk: c.id, ...(c.entity ? { entity: c.entity } : {}) }); this.onEnd(c.id);
  }
  dispose() { if (this.cur) { const c = this.cur; this.cur = null; removeEventListener('keydown', this.key, true); this.ui.remove(); this.ui = null; this.a.session.leave('talk'); this.a.cinematic = this.was.cine; if (c.act) c.act.sentry = this.sentry || null; } }
}
