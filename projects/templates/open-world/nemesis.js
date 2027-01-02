// Somebody who has not forgotten you. Whoever puts you on the ground, or crawls away from you alive, gets a name, a level and a reason. They come back when things are quiet, better armed and with friends, and they say what it is about.
// Beat them and it is over, or they get away once more and come back harder. Everybody here is invented. rise(), due(), says() and meet() are pure (tools/nemesis-test.mjs).
import { Shooter } from './armed.js';
import { h1 } from './stalls.js';

const FIRST = ['Skerp', 'Dollar', 'Ghost', 'Tall Boy', 'Biscuit', 'Radio', 'Kaptein', 'Smiley', 'Two-Tone', 'Velvet', 'Matchbox', 'Bishop', 'Lefty', 'Rooikat', 'Sugar'], LAST = ['from the bridge', 'the quiet one', 'of the yard', 'with the scar', 'the driver', 'the accountant', 'from upstairs', 'the locksmith'];
export const TOP = 5, GAP = [260, 520];
export const named = seed => FIRST[Math.floor(h1(seed, 1, 971) * FIRST.length)] + ' ' + LAST[Math.floor(h1(seed, 2, 971) * LAST.length)];
export const fresh = (seed, crew, why) => ({ seed, name: named(seed), crew, why, lvl: 1, met: 0, wins: why === 'won' ? 1 : 0, wait: 200 });
/* what a meeting does to them. how: 'won' they put you down, 'lost' you beat them and they lived, 'away' nobody finished it, 'dead' */
export function rise(n, how, r = .5) { if (how === 'dead') return null; const wait = GAP[0] + r * (GAP[1] - GAP[0]); return { ...n, met: n.met + 1, why: how === 'away' ? n.why : how, wins: n.wins + (how === 'won' ? 1 : 0), lvl: Math.min(TOP, n.lvl + (how === 'away' ? 0 : 1)), wait: how === 'won' ? wait * 1.4 : wait }; }
/* how they come: friends with them, the gun they carry, how much they can take */
export const meet = lvl => ({ men: Math.min(4, 1 + Math.floor(lvl / 2)), gun: lvl >= 4 ? 'rifle' : lvl >= 2 ? 'pistol' : null, hp: 90 + lvl * 28 });
/* beaten but not dead: do they get away? Less often the higher they have come */
export const escapes = (lvl, r) => r < .62 - lvl * .1;
export const purse = lvl => 400 + lvl * lvl * 350;
const SAY = { won: ['Back on your feet? I can fix that.', 'You fell nicely last time. Do it again.', 'They said you learned something. I said no.'], lost: ['You should have finished it.', 'I still hear a whistle in this ear. That is you.', 'I counted the days. You were on every one of them.'], first: ['You owe somebody. I collect.'] };
export const says = (n, r) => { const l = SAY[n.why] || SAY.first; return l[Math.floor(r * l.length) % l.length]; };

export class Nemesis {
  constructor(life) { this.l = life; this.w = life.w; this.on = null; this.stats = { made: 0, came: 0, ended: 0 }; }
  get me() { return this.l.data.me.nemesis || null; } set me(v) { this.l.data.me.nemesis = v; }
  /* you went down: whoever of them was nearest did it */
  floored() {
    const O = this.on; if (O) { this.me = rise(this.me, 'won', Math.random()); this.leave(); this.l.save(); return; } if (this.me) return; const w = this.w, m = w.walker; let b = null, bd = 34; for (const f of this.l.foes) { if (f.out || f.owner === 'guard' || f.owner === 'gym' || f.ac.name === 'Keeper') continue; const d = Math.hypot(f.who.x - m.x, f.who.z - m.z); if (d < bd) { bd = d; b = f; } } if (!b) return; this.make(b.ac.name, 'won');
  }
  /* somebody you hurt and did not finish */
  slipped(f) { if (this.me || this.on || f.owner === 'guard' || f.owner === 'gym' || f.ac.hp <= 0 || f.ac.hp > (f.ac.maxHp || 90) * .8 || Math.random() > .5) return; this.make(f.ac.name, 'lost'); }
  make(crew, why) { this.me = fresh(Math.floor(Math.random() * 1e6), crew, why); this.stats.made++; this.l.save(); this.w.shell.note?.(this.me.name + ' will remember this'); }
  get calm() { const w = this.w; return this.l.incidents.calm && !this.l.incidents.on && !this.l.dens?.on && w.inTown !== false && !w.ko?.down; }
  update(dt) {
    const n = this.me; if (this.on) return this.fight(dt); if (!n) return;
    if (!Number.isFinite(n.lvl) || !n.name) { this.me = null; return; } if (!this.calm) return; if ((n.wait -= dt) > 0) return; n.wait = 12; this.come(n);
  }
  /* out of sight, on foot, on a street */
  come(n) {
    const w = this.w, m = w.walker, K = meet(n.lvl), yaw = w.a.cam.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw); for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.283, d = 34 + Math.random() * 26, q = w.graph?.nearest(m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, 20, true); if (!q || q.edge.r.deck || /motorway|trunk/.test(q.edge.c)) continue; const p = this.l.spot(q.edge, Math.max(.12, Math.min(.88, q.t)), i % 2 ? 1 : -1, 1.8), dx = p.x - m.x, dz = p.z - m.z, L = Math.hypot(dx, dz); if (L < 26 || L > 70 || w.bi.inside(p.x, p.z) || w.tilePending(p.x, p.z)) continue; if ((dx * fx + dz * fz) / L > .3 && !this.l.incidents.behind(m, p)) continue;
      const from = this.l.foes.length; this.l.foesAt(p, K.men, n.crew || 'Chancers', 'nemesis', true); const men = this.l.foes.slice(from), B = men[0]; if (!B) continue; for (const f of men) if (f === B ? K.gun : f.gun) { f.gun = new Shooter(w, f.ac, f === B ? K.gun : 'pistol'); } else if (f === B && f.gun) { f.gun = null; f.ac.sentry = null; f.ac.character.setGun(null); }
      B.ac.name = n.name; B.ac.hp = B.ac.maxHp = K.hp; B.boss = true; this.on = { n, men, B, t: 0, said: false, hp: K.hp }; this.stats.came++; this.l.event = 'nemesis:came'; return; }
  }
  fight(dt) {
    const O = this.on, w = this.w, m = w.walker, B = O.B, d = Math.hypot(B.who.x - m.x, B.who.z - m.z); O.t += dt; if (!this.l.foes.includes(B) && !B.out) { this.me = rise(this.me, 'away', Math.random()); return this.leave(); }
    if (!O.said && d < 24) { O.said = true; w.shell.card(O.n.name, 'Level ' + O.n.lvl + ' · ' + (O.n.why === 'won' ? 'put you down before' : 'has not forgotten you'), false); w.say('“' + says(O.n, Math.random()) + '”', 3600); w.shell.score?.cue?.('star'); w.a.hap?.(); }
    if (!B.out && !O.run && B.ac.hp < O.hp * .28 && !O.tried) { O.tried = true; if (escapes(O.n.lvl, Math.random())) { O.run = true; B.calm = true; B.gun = null; B.ac.character.setGun(null); B.ac.weaponPose = null; if (B.ac.brain) B.ac.brain.aggro = false; B.ac.sentry = () => { const I = B.ac.intent, x = B.who.x - m.x, z = B.who.z - m.z, k = Math.hypot(x, z) || 1; I.run = true; I.mx = x / k; I.mz = z / k; B.ac.yaw = Math.atan2(x, z); }; w.say('“This is not finished!”', 2600); } }
    if (B.out) { const n = purse(O.n.lvl); this.stats.ended++; this.l.daily.errands.cash(B.who.x, B.who.z, n); this.l.mood?.shift(8, 4, 'Settled it with ' + O.n.name); this.me = null; w.shell.card(O.n.name, 'It is over. What they carried is on the ground', true); this.l.event = 'nemesis:ended'; this.on = null; return this.l.save(); }
    if (O.run && d > 55) { this.me = rise(this.me, 'lost', Math.random()); w.say(O.n.name + ' got away. They will be back, and better at it', 3600); this.leave(); return this.l.save(); } if (d > 140 || O.t > 260) { this.me = rise(this.me, 'away', Math.random()); this.leave(); }
  }
  leave() { const O = this.on; this.on = null; if (!O) return; for (const f of O.men) { if (f.out) continue; const i = this.l.foes.indexOf(f), d = Math.hypot(f.who.x - this.w.walker.x, f.who.z - this.w.walker.z); if (i >= 0 && d > 40) { this.w.a.combat.remove(f.ac); this.l.foes.splice(i, 1); } } }
  page(row) { const n = this.me; return n ? row(n.name, n.why === 'won' ? 'Put you down, and is looking for you' : 'You let them go. They have not let it go', 'Level ' + n.lvl) : ''; }
}
