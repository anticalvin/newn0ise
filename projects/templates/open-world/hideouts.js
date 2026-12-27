// Broken buildings a crew has moved into: a brick loft, a dead cinema, a salt hall, a motel nobody opens any more. You can see in, walk in, and take what they keep in the trunks.
// They warn you before they do anything. Walk away and it is over; stay, reach for a trunk while somebody looks, or draw a gun, and it is a fight. Nobody phones the police about it.
// The same person runs a place every time and remembers you: whoever robbed them is not warned again, and whoever works for that crew may walk through.
// Where they stand and what they keep is set out in scenes.js (site). Places, crews and people are invented. The rules at the top are pure (tools/hideouts-test.mjs).
import { h1 } from './stalls.js';
import { CREWS } from './turf.js';
import { bonus, haul, ready, until } from './dens.js';
import { sight } from './rounds.js';
import { Shooter } from './armed.js';

export const NEAR = 85, GONE = 120, WARN = 5.5, GRUDGE = 3;
const pick = (l, r) => l[Math.floor(r * l.length) % l.length], turned = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
export const NAMES = {
  loft: { capetown: 'Last Tram Loft', johannesburg: 'Heavy Sky', durban: 'The Rope Loft', '': 'The Long Room' }, cinema: { capetown: 'Blue Hour Hall', johannesburg: 'Carbon Arcade', durban: 'Pearl Awning', '': 'After the Bell' },
  salthall: { capetown: 'Saltbrick Office', johannesburg: 'Copper Landing', durban: 'Sea Glass Hall', '': 'The Pale Current' }, motel: { capetown: 'Corner Lantern', johannesburg: 'Rosewood Morning', durban: 'Second Sunrise', '': 'The No Vacancy' }, oldoffice: { '': 'Receipt Room' }, oldterrace: { '': 'Paper Windows' } };
/* nobody works for two crews */
const BOSS = [['Vero', 'Duke', 'Ma Lindi', 'Half Moon', 'Uncle Sharp'], ['Tall Boy', 'Oupa Jay', 'Switch', 'Sis Pearl', 'Driftwood'], ['Captain Tin', 'Blom', 'Auntie Fay', 'Quarter Past', 'Whistle']];
/* who runs it, for which crew, and what it is called. The same on every visit */
export function about(q, x, z, region = '') { const s = h1(Math.round(x), Math.round(z), 981), n = NAMES[q] || {}; const crew = Math.floor(s * 97) % CREWS.length; return { seed: s, crew, boss: pick(BOSS[crew], h1(Math.round(x), Math.round(z), 983)), name: n[region] || n[''] || 'The old place' }; }
/* what they do when they have seen you on their floor. m: what they remember of you */
export const answer = (m, friend) => friend ? 'nod' : m?.robbed && m.round + 1 - m.robbed < GRUDGE ? 'fight' : 'warn';
/* a point of the plot in the world */
export const place = (s, u, v) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { x: s.x + u * c + v * n, z: s.z - u * n + v * c }; };
/* is this spot on their floor? */
export function within(s, x, z, pad = 0) { const [a, b, w, d] = s.site.in, c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; return Math.abs(dx * c - dz * n - a) < w + pad && Math.abs(dx * n + dz * c - b) < d + pad; }
const HEY = ['You lost? The road is that way.', 'This is not a museum. Turn round.', 'Nobody invited you. Walk.', 'I count to five. I am not good at counting.'], AGAIN = ['You. YOU. Get them!', 'That is the one who cleaned us out!', 'You came back? Lovely.'], HI = ['It is fine, that one works.', 'Kettle is on. Do not touch the trunks.', 'You are good. Mind the floor.'];

export class Hideouts {
  constructor(life) { this.l = life; this.w = life.w; this.list = []; this.t = 0; this.on = null; this.stats = { met: 0, won: 0, clean: 0 }; }
  get me() { return this.l.data.me.hide ||= {}; }
  now() { return Date.now(); }
  of(s) { return this.me[s.id] ||= { round: 0, took: [] }; }
  live(s) { return ready(this.me[s.id]?.t, this.now()); }
  friend(s) { return this.l.work.passes(CREWS[s.crew][0]) && this.on?.betrayed !== s.id; }
  plan() {
    const w = this.w, f = w.focus(); this.list.length = 0; for (const [key, S] of w.stage?.sets || []) { S.sites ||= S.L.spots.filter(s => s.q.site).map(s => { const x = s.x + S.t.ox, z = s.z + S.t.oz; return { id: (w.regionKey ? w.regionKey + '/' : '') + key + ':' + Math.round(s.x) + '_' + Math.round(s.z), was: key + ':' + Math.round(s.x) + '_' + Math.round(s.z), x, z, yaw: s.yaw, site: s.q.site, ...about(s.q.name, x, z, w.regionKey || '') }; }); this.list.push(...S.sites); }
    for (const s of this.list) if (this.me[s.was] && !this.me[s.id]) { this.me[s.id] = this.me[s.was]; delete this.me[s.was]; }   // saved before places knew their city
    for (const s of this.list) s.d = Math.hypot(s.x - f.x, s.z - f.z); this.list.sort((a, b) => a.d - b.d);
  }
  update(dt) {
    if ((this.t -= dt) < 0) { this.t = .9; this.plan(); const s = this.list[0], w = this.w; if (!this.on && s?.d < NEAR && this.live(s) && !w.home && !this.l.quest?.s?.spawned && !w.tilePending(s.x, s.z)) this.gather(s); } if (this.on) this.step(dt);
  }
  gather(s) {
    const w = this.w, O = this.on = { s, men: [], state: 'calm', took: new Set(this.me[s.id]?.took || []), sum: this.me[s.id]?.sum || 0, seen: !!this.me[s.id]?.seen, t: 0, shots: w.brawl.stats.shots }, fame = this.l.mood?.fame || 0; this.stats.met++;
    s.site.post.forEach(([u, v, a], i) => {
      const p = place(s, u, v), from = this.l.foes.length; this.l.foesAt({ x: p.x - Math.cos(.6) * .6, z: p.z - Math.sin(.6) * .6 }, 1, CREWS[s.crew][0], 'hide'); const f = this.l.foes[from]; if (!f) return; const ac = f.ac; f.calm = true; f.hp0 = ac.hp; f.sus = 0; f.boss = i === 0; f.home = s.yaw + a; f.look = f.home; f.turn = 1 + i; ac.yaw = f.home; if (ac.brain) ac.brain.aggro = false;
      f.gun ||= new Shooter(w, ac, i === 0 && fame > 45 ? 'shotgun' : 'pistol'); f.armed = ac.sentry; f.gunned = i % 3 !== 1 || fame > 60; ac.character.setGun(null); ac.sentry = () => { ac.intent.mx = ac.intent.mz = 0; ac.faceTarget = false; ac.weaponPose = null; }; O.men.push(f); });
    if (!O.men.length) this.on = null;
  }
  /* a fight on their floor is between you and them until it is over */
  own(e) { const s = this.on?.s; return !!s && this.on.state === 'fight' && Math.hypot(e.x - s.x, e.z - s.z) < 60 && this.on.took.size < s.site.case.length; }
  up() { return this.on.men.filter(f => !f.out && f.ac.hp > 0); }
  step(dt) {
    const w = this.w, O = this.on, s = O.s, me = w.walker, d = Math.hypot(s.x - me.x, s.z - me.z), up = this.up(), P = w.a.player.pos; if (d > GONE || !this.list.includes(s) && d > 40) return this.end(); if (O.state === 'fight' || w.home) return; O.t -= dt;
    const mine = within(s, me.x, me.z) && !w.driving, h = w.a.env.p.time, dark = h < 6 || h > 18.6; let looked = 0;
    for (const f of up) {
      const ac = f.ac; if (ac.hp < f.hp0) return this.fight(); const dx = P.x - ac.pos.x, dz = P.z - ac.pos.z, far = Math.hypot(dx, dz), to = Math.atan2(dx, dz), clear = far < 16 && Math.abs(P.y - ac.pos.y) < 2 && f.gun.sees(ac.pos, P), see = clear ? sight({ d: Math.max(.1, far - 3), off: turned(to - ac.yaw), duck: me.duck, dark }) : 0;
      if ((f.turn -= dt) < 0) { f.turn = 3 + Math.random() * 5; f.look = f.home + (Math.random() - .5) * 2.4; } f.sus = Math.max(0, Math.min(1.2, f.sus + (mine ? see : see * .25) * dt - .12 * dt)); f.sees = see > 0; if (f.sees) looked = Math.max(looked, f.sus);
      const face = f.sus > .35 && clear ? to : f.look; ac.yaw += Math.atan2(Math.sin(face - ac.yaw), Math.cos(face - ac.yaw)) * Math.min(1, dt * 2.6);
    }
    if (O.men.some(f => f.out && !f.missed)) { const f = O.men.find(f => f.out && !f.missed); f.missed = true; if (up.some(m => Math.hypot(m.ac.pos.x - f.ac.pos.x, m.ac.pos.z - f.ac.pos.z) < 7 && m.gun.sees(m.ac.pos, f.ac.pos))) return this.fight(); }
    if (up.length && w.brawl.stats.shots !== O.shots) return this.fight(); O.shots = w.brawl.stats.shots;
    const act = answer(this.of(s), this.friend(s));
    if (O.state === 'calm' && mine && looked >= 1) { if (act === 'fight') { w.say('“' + pick(AGAIN, Math.random()) + '”', 3000); return this.fight(true); } O.state = act === 'nod' ? 'nod' : 'warn'; O.t = WARN; O.seen = act !== 'nod'; w.say(s.boss + ': “' + pick(act === 'nod' ? HI : HEY, Math.random()) + '”', 3400); w.a.hap?.(); }
    if ((O.state === 'warn' || O.state === 'calm' && looked > .5) && w.brawl.gunOut && act !== 'nod' && mine) return this.fight();
    if (O.state === 'warn') { if (!within(s, me.x, me.z, 2)) { O.state = 'calm'; for (const f of up) f.sus = .2; w.say('“That is what I thought.”', 2200); } else if (O.t < 0 && looked > .3) return this.fight(); }
  }
  fight(quiet) {
    const O = this.on, w = this.w; if (!O || O.state === 'fight') return; O.state = 'fight'; O.seen = true; for (const f of this.up()) { const ac = f.ac; f.calm = false; ac.sentry = null; if (f.gunned) { ac.sentry = f.armed; f.gun.rearm(); f.gun.t = 1 + Math.random() * .9; } if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; } ac.target = w.a.player; }
    if (!quiet) w.say('“' + CREWS[O.s.crew][0] + '! Up!”', 2200); w.a.hap?.(); w.shell.score?.cue('star');
  }
  // ---------- what E does ----------
  aim() {
    const O = this.on, w = this.w, me = w.walker; if (!O || w.home) return null; const s = O.s; if (Math.hypot(s.x - me.x, s.z - me.z) > 16) return null;
    for (let i = 0; i < s.site.case.length; i++) { if (O.took.has(i)) continue; const p = place(s, ...s.site.case[i]); if (Math.hypot(p.x - me.x, p.z - me.z) < 1.55 && Math.abs((me.y ?? 0) - this.level(p, me)) < 1.3) return { kind: 'hide', i, text: i ? 'Open the chest' : 'Open the trunk' }; }
    if (O.state === 'fight') return null; const b = this.up().find(f => f.boss); return b && Math.hypot(b.who.x - me.x, b.who.z - me.z) < 2.6 ? { kind: 'hide', boss: true, text: 'Talk to ' + s.boss } : null;
  }
  /* the floor a trunk stands on. Above it or under it is another room */
  level(p, me) { const w = this.w, h = w.heightAt?.(p.x, p.z); if (h == null) return me.y ?? 0; return Math.max(h, w.stage?.floor?.(p.x, p.z, h + 1) ?? -1e9); }
  use(t) {
    const O = this.on, w = this.w; if (!O) return; const s = O.s, m = this.of(s), crew = CREWS[s.crew][0]; if (t.boss) { const n = this.l.work.friend(crew); return w.shell.talk(s.boss, crew, this.friend(s) ? 'You again. Good. There is always something that has to be somewhere else.' : m.robbed ? 'You have some nerve. Say it quickly.' : n ? 'I have heard your name. Keep it up and you can come and go.' : 'You walked in here by yourself? Either you want work or you want trouble.', [['life:hide:work', 'Ask for work', crew], ...(m.robbed ? [['life:hide:sorry', 'Pay back what you took', 'R ' + this.debt(m)]] : []), ['close', 'Walk out']], s.name); }
    const watched = this.up().some(f => f.sees || f.sus > .5), first = !O.took.size; if (this.friend(s) && first) { O.betrayed = s.id; const C = this.l.work.me.crews; if (C) C[crew] = 0; w.say(crew + ' will remember that', 2600); }
    O.took.add(t.i); m.took = [...O.took]; const c = haul(s.seed, m.round, t.i, this.l.mood?.fame || 0); c.cash = Math.round(c.cash * .8 / 10) * 10; O.sum += c.cash; m.sum = O.sum; m.seen = O.seen || watched; w.a.fx?.play?.('pickup', .9); this.l.daily.errands.gain(c, 'took'); m.robbed = m.round + 1; m.owe = (m.owe || 0) + c.cash; if (watched) this.fight(); if (O.took.size >= s.site.case.length) this.done(); this.l.save();
  }
  debt(m) { return Math.max(100, Math.round((m.owe || 0) * .5 / 10) * 10); }
  act(a) {
    const w = this.w, O = this.on, k = a.startsWith('go:') && this.list.find(s => s.id === a.slice(3)); w.play.close(); if (k) { const l = w.frame.toLatLon(k.x, k.z); return this.l.setNav({ lat: l.lat, lon: l.lon, n: k.name }); } if (!O || O.state === 'fight') return; const s = O.s, m = this.of(s);
    if (a === 'work') { if (this.l.quest || this.l.work.on) return w.say('You are busy. Finish that first', 2600); O.state = 'nod'; this.l.work.begin({ trade: 'crew', crew: CREWS[s.crew][0], x: s.x, z: s.z, name: s.boss }); }
    if (a === 'sorry' && this.l.daily.spend(this.debt(m))) { delete m.robbed; delete m.owe; O.state = 'nod'; w.say(s.boss + ' counts it twice. “We are square.”', 3200); this.l.save(); }
  }
  done() {
    const O = this.on, w = this.w, s = O.s, m = this.of(s), extra = bonus(O.sum, O.seen); if (extra) this.l.pay(extra); this.l.incidents.cross(CREWS[s.crew][0]); m.t = this.now(); m.round++; m.took = []; m.sum = 0; m.seen = false; if (O.seen) this.l.dens.after(s.x, s.z); this.stats.won++; this.me.won = (this.me.won || 0) + 1; if (!O.seen) this.stats.clean++; this.l.event = O.seen ? 'den:won' : 'den:clean';
    const old = Object.keys(this.me).filter(k => this.me[k]?.t); if (old.length > 80) for (const k of old.sort((a, b) => this.me[a].t - this.me[b].t).slice(0, 30)) delete this.me[k]; w.shell.card(O.seen ? s.name + ' is empty' : 'Nobody saw a thing', 'R ' + (O.sum + extra) + (extra ? ' · R ' + extra + ' of it for being quiet' : '') + ' · ' + s.boss + ' will know your face', true);
  }
  end() { const O = this.on; if (!O) return; this.on = null; for (const f of O.men) { const i = this.l.foes.indexOf(f); if (i >= 0) { this.w.a.combat.remove(f.ac); this.l.foes.splice(i, 1); } } }
  clear() { this.on = null; this.list.length = 0; }
  // ---------- the map and the phone ----------
  marks(at, c) { for (const s of this.list) if (s.d < 700) at(s.x, s.z, () => { c.globalAlpha = this.live(s) ? 1 : .35; c.fillStyle = this.friend(s) ? '#8fc98a' : '#ff5a4d'; c.beginPath(); c.moveTo(-10, 8); c.lineTo(-10, -6); c.lineTo(-3, -1); c.lineTo(-3, -6); c.lineTo(4, -1); c.lineTo(4, -9); c.lineTo(10, -9); c.lineTo(10, 8); c.closePath(); c.fill(); c.globalAlpha = 1; }); }
  page(row) { const l = this.list.slice(0, 4); if (!l.length) return ''; const far = s => s.d < 950 ? Math.round(s.d / 10) * 10 + ' m away' : (s.d / 1000).toFixed(1) + ' km away'; return `<h4>Places nobody owns up to</h4>` + l.map(s => this.live(s) ? row(s.name, CREWS[s.crew][0] + ' · ask for ' + s.boss + ' · ' + far(s), 'Go', 'life:hide:go:' + s.id) : row(s.name, 'You emptied it', until(this.me[s.id].t, this.now()) + ' min')).join(''); }
}
