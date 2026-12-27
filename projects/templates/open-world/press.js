// A crew that comes to you, anywhere in town and at any hour, more often after dark and more often still when you have just emptied one of their houses. You see them coming: they walk up, say what they want, and wait for an answer.
// Pay, talk your way past, or fight. Beat them and one of them has an address on him: the nearest crew house that is full. That is the round: they press you, you go to their place, they come back for it.
// odds(), size(), purse() and nerve() are pure (tools/press-test.mjs). The rest goes into Incidents.
import { CREWS, toll } from './turf.js';
export const GRUDGE = 15 * 60e3;
export const angry = (g, now) => !!g && now - g.t >= 0 && now - g.t < GRUDGE;
/* how likely the next thing that happens in the street is this one */
export const odds = (dark, shady, grudge) => Math.min(.75, .2 + (dark ? .14 : 0) + (shady ? .12 : 0) + (grudge ? .3 : 0));
/* how many come. A known name brings one more, a grudge another */
export const size = (r, fame, grudge) => Math.min(5, 2 + (r > .55 ? 1 : 0) + (fame > 45 ? 1 : 0) + (grudge ? 1 : 0));
export const purse = (r, n) => Math.round((260 + r * 420) * n / 10) * 10;
/* do they let you talk your way past? A known name helps, a grudge never does */
export const nerve = (fame, r, grudge) => !grudge && r < .3 + Math.min(.45, fame / 180);
const COME = ['Hey. You. Hold on a second.', 'We have been looking at you for three blocks.', 'Nice evening for a walk. Expensive, though.', 'Stop there, my friend. We only want to talk.'], BACK = ['You were in our house.', 'You have something of ours.', 'Remember us? You left the door open.'], PASS = ['They look at each other. Fine. Go', '“Leave it. I know that face.” They let you past'], pick = (l, r) => l[Math.floor(r * l.length) % l.length];

export const Press = {
  grudged() { const g = this.l.data.me.grudge; return angry(g, Date.now()) ? g : null; },
  /* one of their places was emptied, or they lost a fight they should have won */
  cross(crew) { this.l.data.me.grudge = { crew, t: Date.now() }; this.next = Math.min(this.next, 50 + Math.random() * 60); },
  press() {
    const w = this.w; if (!w.inTown) return false; const p = this.place(26, 44, true); if (!p) return false; const r = Math.random(), g = this.grudged(), crew = g ? g.crew : CREWS[Math.floor(r * 97) % CREWS.length][0]; if (!g && this.l.work.passes(crew)) return false;
    const from = this.l.foes.length; this.l.foesAt(p, size(r, this.l.mood?.fame || 0, !!g), crew, 'street'); const men = this.l.foes.slice(from); if (!men.length) return false; const O = this.on = { kind: 'gang', men, crew, r, back: !!g, state: 'come', t: 0, still: 0, n: men.length };
    men.forEach((f, i) => { const ac = f.ac; f.calm = true; f.hp0 = ac.hp; f.armed = ac.sentry; f.gunned = !!f.gun; ac.character.setGun?.(null); if (ac.brain) ac.brain.aggro = false; const side = (i - (men.length - 1) / 2) * 1.15;   /* they walk side by side and stop in a half circle, never on top of you */
      ac.sentry = (dt, P) => { const dx = P.pos.x - ac.pos.x, dz = P.pos.z - ac.pos.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, tx = dx - ux * 2.6 + uz * side, tz = dz - uz * 2.6 - ux * side, D = Math.hypot(tx, tz) || 1, it = ac.intent, away = O.state === 'leave'; ac.faceTarget = false; ac.weaponPose = null; it.run = false; if (away) { it.mx = -ux; it.mz = -uz; } else if (D > .5 && L > 2) { it.mx = tx / D * .85; it.mz = tz / D * .85; it.run = L > 16; } else { it.mx = it.mz = 0; ac.yaw = Math.atan2(dx, dz); } }; });
    this.stats.pressed = (this.stats.pressed || 0) + 1; w.life.event = 'street:gang'; return true;
  },
  gang(dt) {
    const w = this.w, O = this.on, me = w.walker, up = O.men.filter(f => !f.out && !f.fled && this.l.foes.includes(f)); O.t += dt; let d = 1e9; for (const f of up) d = Math.min(d, Math.hypot(f.who.x - me.x, f.who.z - me.z));
    if (!up.length) return O.men.some(f => f.out || f.fled) ? this.beaten() : this.end();
    if (O.state !== 'fight' && up.some(f => f.ac.hp < f.hp0)) return this.gangUp();
    if (O.state === 'fight') { if (d > 95 || w.driving && d > 45) { w.say('You lost them', 2200); this.end(); } return; }
    if (O.state === 'leave') { if (d > 45 || O.t > 18) this.end(); return; }
    if (O.state === 'ask') { if (!w.play.panel) this.gangSay('walk'); return; }
    if (O.state === 'walk') { if ((O.wait -= dt) < 0) this.gangUp(); return; }
    if (w.driving || w.home || me.swimming || w.police?.stars) { if (d > 24 || O.t > 25) this.end(); return; }
    if (d < 20 && !O.told) { O.told = true; w.say('“' + pick(O.back ? BACK : COME, O.r) + '”', 3400); w.a.hap?.(); } if (O.told && O.back && w.brawl.gunOut && d < 14) return this.gangUp();
    if (O.t > 40 || d > 90) return this.end();   /* a wall in the way, or you walked off */
    if (d < 4.2 && !w.play.panel) {
      O.state = 'ask'; O.t = 0; const cash = this.l.daily.cash, n = O.ask = Math.max(60, Math.round(toll(cash, O.r) * (O.back ? 1.6 : 1) / 10) * 10); w.a.hap?.();
      w.shell.talk(O.crew, up.length + ' of them', O.back ? 'You took what was not yours. Pay it back, now, and we forget your face.' : pick(['Everybody who walks here pays. Today it is you.', 'Phone, wallet, whatever is in the bag. We are not fussy.', 'There is a toll on this pavement. Did nobody tell you?'], O.r), [['life:gang:pay', 'Hand it over', 'R ' + Math.min(n, cash)], ['life:gang:talk', O.back ? 'Say it was not you' : 'Talk your way past'], ['life:gang:fight', 'Hit first']], O.crew);
    }
  },
  gangSay(a) {
    const w = this.w, O = this.on; if (w.play.panel) w.play.close(); if (a.startsWith('go:')) return this.l.dens.act('go:' + a.slice(3)); if (O?.kind !== 'gang' || O.state !== 'ask') return; O.t = 0; if (a === 'fight') return this.gangUp();
    if (a === 'pay') { const n = Math.min(O.ask, this.l.daily.cash); if (n) this.l.pay(-n); if (O.back) this.l.data.me.grudge = null; O.took = n; O.state = 'leave'; this.l.save(); return w.say(n ? 'R ' + n + ' gone. So are they' : 'You have nothing. They laugh and walk off', 3000); }
    if (a === 'talk' && nerve(this.l.mood?.fame || 0, O.r, O.back)) { O.state = 'leave'; return w.say(pick(PASS, O.r * 7 % 1), 3000); } O.state = 'walk'; O.wait = 2.2 + O.r * 1.4; w.say(a === 'talk' ? '“That is not an answer.”' : 'They are not letting you walk', 2400);
  },
  gangUp() { const O = this.on, P = this.w.a.player; if (O.state === 'fight') return; this.turnOn(O.men); for (const f of O.men) if (f.gunned && !f.out) { f.ac.sentry = f.armed; f.gun.rearm?.(); f.gun.t = 1.2 + Math.random(); f.ac.target = P; } },
  beaten() {
    const w = this.w, O = this.on, n = purse(O.r, O.n) + (O.took || 0); O.men = []; this.end(); this.l.pay(n); this.stats.beaten = (this.stats.beaten || 0) + 1; this.l.data.me.beat = (this.l.data.me.beat || 0) + 1; w.life.event = 'street:beaten'; if (O.back) this.l.data.me.grudge = null; w.a.fx?.play?.('pickup', .8);
    const D = this.l.dens.list.filter(q => q.kind === 'crew' && this.l.dens.live(q)).sort((a, b) => (this.l.dens.name(b).startsWith(O.crew)) - (this.l.dens.name(a).startsWith(O.crew)) || a.d - b.d)[0]; this.l.save();
    if (!D || w.driving || w.play.panel || w.police?.stars) return w.say('They had R ' + n + ' between them', 3200); w.shell.talk('A folded note', O.crew, 'R ' + n + ' between them, and an address. ' + this.l.dens.name(D) + '. Three cases, if nobody has moved them.', [['life:gang:go:' + D.id, 'Go there', D.d < 950 ? Math.round(D.d / 10) * 10 + ' m' : (D.d / 1000).toFixed(1) + ' km'], ['close', 'Not now']], 'A folded note');
  },
};
