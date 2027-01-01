// Crews that hold a corner. Three made-up crews wait in works yards, trading estates and empty business streets, mostly after dark. Walk through and one of them wants money: pay, keep walking, or fight for it.
// Beat them and what they had put away is yours and the corner stays quiet for a good while. Where they stand comes from what the map says is built there (industrial and commercial land), never from who lives nearby.
// The rules are pure and tested in node; Turf puts them in the street.
import { h1 } from './stalls.js';
import { GOODS } from './goods.js';
import { Haunts } from './prowl.js';
import { cut } from './mood.js';

export const CREWS = [['Nightjars', ['Evening. This street has a price after dark.', 'You walk like somebody with a wallet.']], ['Glass Tide', ['Stop there. Tide takes its cut.', 'Nice shoes. Let us talk about the rest of it.']], ['Kestrels', ['We saw you coming from the corner. Everyone pays.', 'Hands where I can see them, and nobody trips.']]];
export const QUIET = 40 * 60e3, NOTICE = 13, CARE = 75;
/* what they ask for: a fifth of what you carry, never nothing and never everything */
export const toll = (cash, seed = .5) => Math.max(50, Math.min(4000, Math.round(cash * (.14 + seed * .12) / 10) * 10));
/* is this crew out now? Works yards from dusk, business streets late; half of them never go home, and somebody always stands outside a crew's own house */
export const out = (kind, hour, seed) => kind === 'den' || seed > .5 || (kind === 'industrial' ? hour >= 18 || hour < 5.5 : hour >= 20.5 || hour < 4.5);
/* what they had put away */
export const stash = seed => ({ cash: 900 + Math.round(seed * 41) * 100, goods: ['chain', seed > .35 && 'watch', seed > .6 && 'goldcoin', seed > .85 && 'goldcoin'].filter(g => g && GOODS[g]) });
/* somewhere in a patch of works or business land, on a street a car can use. One square kilometre has four at most. */
export function corners(areas, edges, tx, tz) {
  const spots = []; let n = 0;
  for (const a of areas || []) {
    if (spots.length > 3) break; if (a.k !== 'industrial' && a.k !== 'commercial' && a.k !== 'retail') continue; if (h1(tx, tz, 700 + n++) < .12) continue; const p = a.p, ins = (x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z * 10) !== (p[j + 1] > z * 10) && x * 10 < (p[j] - p[i]) * (z * 10 - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
    const l = edges.filter(e => e.cls?.car && e.len > 16 && !e.r.deck && !/^(motorway|trunk|primary)/.test(e.c) && ins((e.a.x + e.b.x) / 2 - tx * 1000, (e.a.z + e.b.z) / 2 - tz * 1000)); if (!l.length) continue;
    const s = h1(tx, tz, 730 + n), e = l[Math.floor(s * l.length)]; if (spots.some(q => Math.hypot(q.x - e.a.x, q.z - e.a.z) < 260)) continue; spots.push({ e, x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2, kind: a.k, seed: h1(tx, tz, 760 + n), id: tx + '_' + tz + '#' + n });
  }
  return spots;
}

export class Turf {
  constructor(life) { this.l = life; this.w = life.w; this.on = null; this.list = []; this.t = 0; this.haunts = new Haunts(this.w); }
  get me() { return this.l.data.me.turf ||= {}; }
  now() { return Date.now(); }
  plan() {
    const w = this.w, f = w.focus(); this.list.length = 0;
    for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.data || !w.regionKey && !t.data.town) continue; t.turf ||= corners(t.data.areas, w.graph.byTile.get(t.key) || [], t.tx, t.tz).map(s => ({ ...s, ...this.l.spot(s.e, .5, s.seed > .5 ? 1 : -1, 1.6) })).filter(s => !w.bi.inside(s.x, s.z)).map(s => { if (w.regionKey) return s; const q = w.frame.toLatLon(s.x, s.z); return { ...s, id: q.lat.toFixed(3) + ',' + q.lon.toFixed(3) }; })   /* out in the country a square has no fixed number, a place on the map does */; for (const s of t.turf) { s.d = Math.hypot(s.x - f.x, s.z - f.z); if (s.d < 900) this.list.push(s); } }
    for (const s of this.l.dens?.doors() || []) { if (w.bi.inside(s.x, s.z)) continue; s.d = Math.hypot(s.x - f.x, s.z - f.z); if (s.d < 260) this.list.push(s); }   /* lookouts outside their own front door */
    this.list.sort((a, b) => a.d - b.d);
  }
  live(s) { return out(s.kind, this.w.a.env.p.time, s.seed) && !(this.now() - (this.me[s.id] || 0) < QUIET); }
  crew(s) { return CREWS[Math.floor(s.seed * 97) % CREWS.length]; }
  update(dt) {
    const w = this.w, me = w.walker; if ((this.t -= dt) < 0) { this.t = 1.2; this.plan(); this.haunts.want(this.list.filter(s => s.kind !== 'den' && (this.live(s) || this.on?.s.id === s.id))); const s = this.list.find(q => this.live(q)); this.back(1.2); if (!this.on && s && s.d < 88 && !w.home && this.live(s) && !w.police?.stars && !this.l.quest?.s?.spawned && !w.tilePending(s.x, s.z)) this.gather(s); }
    this.haunts.update(dt); const O = this.on; if (!O) return; const left = O.men.filter(f => !f.out && !f.fled && this.l.foes.includes(f)), d = Math.hypot(O.s.x - me.x, O.s.z - me.z);
    if (O.state !== 'paid' && !left.length) { if (O.men.some(f => f.out || f.fled)) this.won(); else this.on = null; return; }
    if (d > 150) return this.end();
    if (O.state !== 'fight' && O.men.some(f => f.ac.hp < f.hp0)) return this.fight();
    /* they can hear as well as anybody: rounds close by, or a gun on them, and it starts */
    if (O.state !== 'fight' && O.state !== 'paid' && !w.home && (w.sim.time - (w.brawl.shotT ?? -99) < .6 && d < 34 || w.brawl.aiming && w.brawl.weapon !== 'fists' && d < 15 && (O.held = (O.held || 0) + dt) > 1.1)) return this.fight();
    if (O.state === 'wait' && O.s.kind === 'den' && !this.l.work.passes(this.crew(O.s)[0])) { if (d > CARE + 20) return this.end(); if (w.driving || w.home || w.play.panel) return; const by = Math.min(...left.map(f => Math.hypot(f.ac.pos.x + w.origin.x - me.x, f.ac.pos.z + w.origin.z - me.z))); if (by < 11 && !O.told) { O.told = true; w.say('“Nothing for you here. Keep walking.”', 2600); } O.near = by < 4.5 ? (O.near || 0) + dt : Math.max(0, (O.near || 0) - dt); if (O.near > 2.6) { w.say('“I said walk!”', 1600); this.fight(); } return; }
    if (O.state === 'wait' && this.l.work.passes(this.crew(O.s)[0])) { if (d < NOTICE && !O.nod) { O.nod = true; w.say(this.crew(O.s)[0] + ' nod at you. You are good here', 2600); } if (d > CARE + 20) this.end(); return; }
    if (O.state === 'wait') { if (d > CARE + 20) return this.end(); if (!w.driving && !w.home && !w.play.panel && !w.walker.swimming && d < NOTICE) { O.state = 'ask'; O.ask = Math.max(50, Math.round(toll(this.l.daily.cash, O.s.seed) * cut(this.l.mood?.fame || 0) / 10) * 10); const [name, lines] = this.crew(O.s); w.a.hap?.(); w.shell.talk(name, 'Their corner', lines[Math.floor(O.s.seed * 13) % lines.length], [['life:turf:pay', 'Hand it over', 'R ' + Math.min(O.ask, this.l.daily.cash)], ['life:turf:walk', 'Keep walking'], ['life:turf:fight', 'Hit first'], ...(this.l.work.on || this.l.quest ? [] : [['life:work:turf', 'Ask for work']])], name); } }
    else if (O.state === 'ask' && !w.play.panel) this.fight();   // closing the talk is an answer too
    else if (O.state === 'walk') { if (d > 26) { O.state = 'wait'; O.men.forEach(f => { f.calm = true; }); return this.end(true); } if ((O.t -= dt) < 0) this.fight(); }
  }
  gather(s) {
    const w = this.w, n = s.seed > .55 ? 4 : 3, [name] = this.crew(s), from = this.l.foes.length; this.l.foesAt(s, n, name, 'turf'); const men = this.l.foes.slice(from); if (!men.length) return; this.on = { s, men, state: 'wait', t: 0 };
    for (const f of men) { f.calm = true; f.hp0 = f.ac.hp; if (f.ac.brain) f.ac.brain.aggro = false; f.armed = f.ac.sentry; f.gunned = !!f.gun; const yaw = Math.atan2(s.x - w.origin.x - f.ac.pos.x, s.z - w.origin.z - f.ac.pos.z); if (f.gun) f.ac.character.setGun(null); f.ac.sentry = (dt, P) => { const dx = P.pos.x - f.ac.pos.x, dz = P.pos.z - f.ac.pos.z, near = Math.hypot(dx, dz) < 22; f.ac.intent.mx = f.ac.intent.mz = 0; f.ac.faceTarget = false; f.ac.weaponPose = null; f.ac.yaw = near ? Math.atan2(dx, dz) : yaw; }; }
    if (!this.me.told) { this.me.told = 1; w.say(name + ' stand on this corner. Cross over, or have cash ready', 4200); }
  }
  act(a) {
    const w = this.w, O = this.on, D = this.l.daily; w.play.close(); if (!O) return; if (a === 'fight') return this.fight();
    if (a === 'pay') { const n = Math.min(O.ask, D.cash); if (n) D.l.pay(-n); O.took = n; O.state = 'paid'; w.say(n ? 'R ' + n + ' gone. They let you through' : 'You have nothing. They laugh and let you through', 3400); this.l.event = 'turf:paid'; return; }
    O.state = 'walk'; O.t = 2.2 + O.s.seed * 3; w.say('They are deciding whether you are worth it. Keep moving', 2600);
  }
  fight() {
    const O = this.on, w = this.w; if (O.state === 'fight') return; O.state = 'fight'; const P = w.a.player; if (O.s.kind === 'den') this.l.dens.loud = O.s.D.id;
    O.men.forEach(f => { f.calm = false; const ac = f.ac; ac.sentry = null; if (f.gunned) { ac.sentry = f.armed; f.gun.rearm?.(); } if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; } ac.target = P; }); w.shell.score.cue('star');
  }
  won() {
    const O = this.on, w = this.w, q = stash(O.s.seed), cash = q.cash + (O.took || 0); this.me[O.s.id] = this.now(); this.me.won = (this.me.won || 0) + 1; this.on = null; if (O.s.kind === 'den') { const n = 250 + Math.round(O.s.seed * 30) * 20; this.l.pay(n); this.l.event = 'turf:won'; this.l.save(); this.payback = { t: 75 + Math.random() * 60, crew: this.crew(O.s)[0] }; w.shell.card('Nobody on the door', 'R ' + n + ' between them · the cases are inside, and they know you are coming'); return; } this.payback = { t: 75 + Math.random() * 60, crew: this.crew(O.s)[0] };
    this.l.pay(cash); for (const g of q.goods) this.l.daily.goods.add(g, { by: 'took', cond: 3, place: this.crew(O.s)[0] });
    this.l.event = 'turf:won'; this.l.save(); w.shell.card('The corner is yours', 'R ' + cash + (q.goods.length ? ' and ' + q.goods.map(g => GOODS[g][0].toLowerCase()).join(', ') : '') + ' · nobody stands here for a while');
  }
  /* you hit one of theirs: a minute or two later some of them come looking. On foot, out of sight, and only when nothing else is going on */
  back(dt) {
    const w = this.w, B = this.payback; if (!B || (B.t -= dt) > 0) return; if (w.home || w.driving || w.police?.stars || this.on && this.on.state !== 'wait' || w.play.panel || w.walker.swimming || w.ko?.down || this.l.foes.some(f => !f.out && !f.calm) || this.l.quest) { if (B.t < -240) this.payback = null; return; }
    const p = this.l.incidents.place(26, 36, true); if (!p) { B.t = 4; return; } this.payback = null; this.l.foesAt(p, 3, B.crew, 'payback', true); this.stats0 = (this.stats0 || 0) + 1; w.say(B.crew + ' want a word about their people', 3000); w.shell.score?.cue?.('star');
  }
  /* they lose interest: gone, or standing where they were */
  end(stay) { const O = this.on; if (!O) return; if (stay) { O.state = 'paid'; return; } for (const f of O.men) { const i = this.l.foes.indexOf(f); if (i >= 0) { this.w.a.combat.remove(f.ac); this.l.foes.splice(i, 1); } } this.on = null; }
  clear() { this.on = null; this.list.length = 0; this.haunts.clear(); }
  /* on the small map: a ring round every corner somebody is holding now */
  marks(at, c) { for (const s of this.list) if (s.d < 700 && s.kind !== 'den' && this.live(s)) at(s.x, s.z, () => { c.strokeStyle = '#ff5a4d'; c.fillStyle = 'rgba(255,90,77,.16)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill(); c.stroke(); }); }
}
