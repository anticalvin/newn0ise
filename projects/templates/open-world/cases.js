// Plays the stories of tales.js on the ordinary job engine (life.js): the people who stand there, what you answer, cars that run from you, and what stays changed afterwards. A chapter is saved when it ends, once; leave halfway and you start that chapter again.
import { FRIENDS, NAMES, TALES, tale, holds, said, open, perks, ending } from './tales.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), rand = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ');

export class Cases {
  constructor(life) { this.l = life; this.w = life.w; this.t = 0; this.stats = { met: 0, won: 0, chased: 0 }; }
  get me() { const m = this.l.data.cases; m.done ||= {}; m.trust ||= {}; return m; }
  get perks() { return perks(this.me.done); }
  get on() { const Q = this.l.quest; return Q?.q.tale ? Q : null; }
  /* everything that is true now: how earlier chapters ended, and what you said in this one */
  get facts() { return { ...Object.fromEntries(Object.values(this.me.done).map(k => [k, 1])), ...this.on?.facts }; }
  begin(id) { const t = tale(id), l = this.l; if (!t || l.quest || !open(t, this.me.done)) return; if (l.w.home || !l.w.inTown) { l.w.play.close(); return l.w.say('Go out into the streets of a town first', 3000); } const q = { ...t, tale: id, intro: t.about, steps: [...t.steps] }; if (l.start(q, null)) l.quest.facts ||= {}; }
  /* steps that are not for this version of the story are passed over */
  skip(st) { return !!this.on && !holds(st, this.facts); }
  *staff() { const Q = this.on, st = Q?.step, s = Q?.s; if (st?.do === 'meet' && s.at?.snapped && !s.gone) yield { id: 'tale#' + Q.q.tale + Q.i, x: s.at.x, z: s.at.z, yaw: s.at.yaw || 0, where: 'tale', name: st.who, role: st.role, trade: 'story', body: st.who }; else if (!Q) yield* this.friends(); }
  /* the people whose stories are over, on the streets round the middle of town. One each, always the same corner */
  *friends() {
    const l = this.l, w = this.w, b = l.bossAt; if (!b?.snapped || !w.regionKey) return; if (this.town !== w.frame) { this.town = w.frame; this.spots = {}; } let i = 0;
    const ends = Object.values(this.me.done).filter(k => FRIENDS[k]); for (const how of ends) { const F = FRIENDS[how]; i++; if (ends.findLast(k => FRIENDS[k][0] === F[0]) !== how) continue;   /* somebody from two stories stands there once, as they are now */ let p = this.spots[how]; if (!p) { const a = i * 1.9, x = b.x + Math.sin(a) * 30, z = b.z + Math.cos(a) * 30, n = w.graph.nearest(x, z, 60, true); if (!n) continue; p = this.spots[how] = l.aside(n); } yield { id: 'friend#' + F[0], ...p, where: 'friend', trade: 'story', body: F[0], name: F[0], role: F[1], lines: F.slice(2) }; }
  }

  // ---------- talking ----------
  talk(o) { const Q = this.on; if (Q?.step.do !== 'meet') return; this.o = o; const st = Q.step; if (st.need && this.l.astray()) return this.w.shell.talk(st.who, st.role, 'You came. And ' + Q.cargo.n + '? Where is it?', [['close', 'I will get it']]); this.line = 0; this.stats.met++; this.page(); }
  page() {
    const Q = this.on, st = Q?.step; if (!st) return this.w.play.close(); if (Q.s.answer) return this.show(Q.s.answer.say || 'Right.', [['life:tale:done', 'Go', '']]);   /* you closed it after answering: it goes on from your answer */ const l = said(st.lines, this.facts), i = Math.min(this.line, l.length - 1), last = i >= l.length - 1, ask = (st.ask || [{ t: 'Right' }]).map((a, k) => [a, k]).filter(([a]) => holds(a, this.facts)), cash = this.l.daily.cash; this.w.talkcam.shot(this.o, i);
    this.show(l[i], last ? ask.map(([a, k]) => ['life:tale:say:' + k, a.t, a.n || (a.bonus ? '+ ' + rand(a.bonus) : ''), a.cost > cash && !this.paid(k)]) : [['life:tale:next', 'Go on', '']]);
  }
  show(text, acts) { const st = this.on.step; this.w.shell.open(`<header><b>${esc(st.who)}</b><span>${esc(st.role)}</span></header><p class="z-say">${esc(text)}</p><div class="z-menu">${acts.map(([z, t, n, off]) => `<button class="z-row" data-z="${z}"${off ? ' disabled' : ''}><span>${esc(t)}${off ? '<small>You do not have that on you</small>' : ''}</span><span>${esc(n)}</span></button>`).join('')}</div>`, st.who); this.w.shell.$.talk.classList.add('film'); }
  act(a) {
    const [k, v] = a.split(':'), Q = this.on, st = Q?.step, w = this.w; if (k === 'begin') { w.play.close(); return this.begin(v); } if (st?.do !== 'meet') return w.play.close(); if (k === 'next') { this.line++; return this.page(); }
    if (k === 'say') { const A = (st.ask || [{ t: 'Right' }])[+v]; if (!A || Q.s.answer || !holds(A, this.facts) || A.cost > this.l.daily.cash && !this.paid(+v)) return; const had = this.paid(+v); Q.s.answer = A; if (A.set) Q.facts[A.set] = 1; const T = this.me.trust; if (!had) T[st.who] = (T[st.who] || 0) + (A.trust || 0); if (A.cost && !had) { (this.me.paid ||= {})[this.slip(+v)] = 1; this.l.pay(-A.cost); this.l.save(); } if (A.bonus) Q.bonus = (Q.bonus || 0) + A.bonus; if (A.then) Q.q.steps.splice(Q.i + 1, 0, ...A.then); w.a.hap?.(); this.l.mood?.did(A.trust < 0 ? 'fail' : 'win'); if (A.say) { this.w.talkcam.shot(this.o, 2); return this.show(A.say, [['life:tale:done', 'Go', '']]); } return this.finish(); }
    if (k === 'done') this.finish();
  }
  /* what you paid in a chapter you had to start again is not asked for twice */
  slip(k) { const Q = this.on; return Q.q.tale + ':' + Q.step.who + ':' + k; }
  paid(k) { return !!this.me.paid?.[this.slip(k)]; }
  finish() { const Q = this.on, st = Q?.step; if (st?.do !== 'meet') return; this.w.play.close(); if (st.rides) this.w.shell.fade(() => { Q.s.gone = Q.s.met = true; const o = this.o; if (o) { this.l.unpeople(o); this.l.people.delete(o.id); } }); else Q.s.met = true; }
  /* closed the window halfway: they are still there, and start again */
  greet(o) { this.said = (this.said || 0) + 1; this.w.shell.talk(o.name, o.role, o.lines[this.said % o.lines.length], [['close', 'See you']]); }
  // ---------- driving off ----------
  chase(st, s, me) {
    const w = this.w, S = w.sim; let a = s.car && S.actors.get(s.car);
    if (!s.car) { let best = null, bs = 1e9; for (const [, l] of w.graph.byTile) for (const e of l) { if (!e.cls.car || e.len < 24 || /^(service|motorway|trunk)/.test(e.c)) continue; const x = (e.a.x + e.b.x) / 2, z = (e.a.z + e.b.z) / 2, d = Math.hypot(x - me.x, z - me.z), q = Math.abs(d - 62); if (d > 34 && q < bs) { bs = q; best = e; } } if (!best || bs > 220) { s.none = (s.none || 0) + this.dt; if (s.none > 6) { s.none = -8; w.say('No sign of them here. Drive on, towards the busier streets', 3600); } return; }   /* no street, no car: it waits for one. Nothing is won for a chase that did not happen */
      const id = s.car = 'tale#' + this.on.q.tale + this.on.i, away = (p, q) => Math.hypot(p.x - me.x, p.z - me.z) > Math.hypot(q.x - me.x, q.z - me.z); a = this.l.carRecord(id, st.vc, best, .5, { speed: .78, panic: 1e12, dir: best.r.oneway === '-1' ? -1 : best.r.oneway === 'yes' || away(best.b, best.a) ? 1 : -1 }); S.actors.set(id, a); this.stats.chased++; return; }
    if (!a || a.gone) { s.why = 'They got away'; s.lost = true; return; } if (!a.x) return; s.at = a; const d = Math.hypot(a.x - me.x, a.z - me.z); a.panic = 1e12; if (s.pin) { [a.x, a.z, a.yaw] = s.pin; a.v = 0; return; }
    s.close = d < 9 ? (s.close || 0) + this.dt : Math.max(0, (s.close || 0) - this.dt * .4); if (d > 60 && a.v > 5) a.speed = .6; else a.speed = .78;   /* they look back, and wait for a gap: never so far off that it is no chase */
    if (a.wreck > S.time || s.close > 6) { s.pin = [a.x, a.z, a.yaw]; a.stopT = 1e12; a.v = 0; a.wreck = 0; this.on.quarry = { x: a.x + Math.cos(a.yaw) * 2.6, z: a.z - Math.sin(a.yaw) * 2.6 }; w.say('They have stopped', 1800); s.met = true; } else if (d > 480) { s.why = 'They got away'; s.lost = true; }
  }
  update(dt) {
    this.dt = dt; const w = this.w, Q = this.on, S = w.sim, me = w.driving ? w.car : w.walker; if (Q) { const st = Q.step, s = Q.s; if (st.do === 'chase' && !s.met && S) this.chase(st, s, me); if (st.do === 'meet') { const o = this.l.people.get('tale#' + Q.q.tale + Q.i); if (o && s.at) { s.at.x = o.x; s.at.z = o.z; } }
      if (st.lines && st.do !== 'meet' && !w.play.panel) { s.sayT = (s.sayT ?? 3) - dt; const l = said(st.lines, this.facts); if (s.sayT <= 0 && (s.li || 0) < l.length) { w.say(l[s.li || 0], 5200); s.li = (s.li || 0) + 1; s.sayT = 9; } } }
    /* somebody lets you know, once a visit, that there is a story waiting */
    if (!this.told && w.inTown && !Q && !w.home && !w.play.panel && !w.police?.stars && (this.idle = (this.idle || 0) + dt) > 40) { this.told = true; const n = TALES.find(x => !this.me.done[x.id] && open(x, this.me.done)); if (n) { w.shell.card(n.from + ' is looking for you', n.about); w.say('Pause, then Missions, to go and meet them', 4200); } }
    /* eleven at night, if the tape was not sold */
    { const h = w.a.env.p.time; if (h >= 23 && h < 23.4 && this.perks.names && w.inTown && !w.home) { if ((this.nameT = (this.nameT ?? 1) - dt) < 0 && (this.nameI || 0) < NAMES.length) { w.say(NAMES[this.nameI || 0], 4200); this.nameI = (this.nameI || 0) + 1; this.nameT = 5; } } else if (h < 23 && h > 1) { this.nameI = 0; this.nameT = 1; } }
    /* a day's takings from the club go to the bank, never twice for one day */
    if ((this.t -= dt) < 0) { this.t = 4; const pay = this.perks.club, day = Math.floor(this.l.daily.goods.d.clock / 24), m = this.me; if (pay) { m.day ??= day; const n = Math.min(7, day - m.day); if (n > 0) { m.day = day; const r = w.play.record; r.bank = Math.floor(r.bank || 0) + pay * n; w.play.save(); this.l.save(); w.shell.card('Your share', rand(pay * n) + ' paid into EishBank'); } } }
  }
  /* over: write down how, pay, and say what it changed */
  won(Q) {
    const w = this.w, l = this.l, t = tale(Q.q.tale), how = ending(t, Q.facts || {}), first = !this.me.done[t.id], sum = (first ? t.pay : Math.round(t.pay / 4)) + (Q.bonus || 0); this.me.done[t.id] = how; for (const k of Object.keys(this.me.paid || {})) if (k.startsWith(t.id + ':')) delete this.me.paid[k]; this.stats.won++; l.pay(sum); w.play.record.completed++; w.play.save(); l.end(); l.mood?.lean(/sold|mine|shop/.test(how) ? -14 : 14); l.save(); const [a, b] = t.ends[how];
    w.shell.card(t.name, a + ' · ' + rand(sum), true); w.shell.card('From now on', b); const next = TALES.find(x => !this.me.done[x.id] && open(x, this.me.done)); if (next) w.shell.card(next.from + ' is looking for you', 'Missions · ' + next.name);
  }
  menu(row) {
    const D = this.me.done, q = this.l.quest; return `<h4>Stories · ${Object.keys(D).length} of ${TALES.length}</h4>` + TALES.map(t => { const can = open(t, D), end = D[t.id]; return row(can ? t.name : 'Not yet', end ? t.ends[end]?.join('. ') || 'Over' : can ? t.about : 'After ' + [t.needs].flat().filter(n => !D[n]).map(n => tale(n).name).join(' and '), end ? 'Play again' : can ? rand(t.pay) : '', can && !q ? 'life:tale:begin:' + t.id : null); }).join('');
  }
}
