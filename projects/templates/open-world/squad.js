// A group that fights as a group. Everybody has a nature (steady, hot-headed, careful, nervous, or the one in charge), they talk to each other about what you are doing, they come forward when you load or are hurt,
// they lose their nerve when it goes badly, and a bigger lot has friends it can phone. armed.js still does the aiming, cover and turns; this only says how each of them goes about it.
// temper(), nerve(), breaks(), call() and phones() are pure (tools/squad-test.mjs).
import { h1 } from './stalls.js';
import { Shooter } from './armed.js';

/* lo, hi: how close they like to be (metres). more: extra rounds a string. slow: how long between strings. dig: how much they like cover. nerve: what they can take */
export const TEMPER = { steady: { lo: 7, hi: 17, more: 0, slow: 1, dig: 1, nerve: .62 }, hot: { lo: 4, hi: 9, more: 1, slow: .74, dig: .8, nerve: .95 }, careful: { lo: 12, hi: 24, more: 0, slow: 1.2, dig: 1.7, nerve: .5 }, nervous: { lo: 10, hi: 20, more: 1, slow: 1.35, dig: 1.4, nerve: .3 }, boss: { lo: 9, hi: 18, more: 1, slow: .85, dig: 1.2, nerve: .85 } };
export const temper = (i, n, r) => i === 0 && n > 2 ? 'boss' : r < .34 ? 'steady' : r < .58 ? 'hot' : r < .8 ? 'careful' : 'nervous';
/* how the fight feels to them, 0 lost .. 1 winning. up: still standing, n: how many began, boss: is theirs up, me: your health 0..1, near: metres to you */
export const nerve = ({ up, n, boss = true, me = 1 }) => Math.max(0, Math.min(1, .28 + .62 * up / Math.max(1, n) + (boss ? .08 : -.14) + (1 - me) * .3));
/* does this one run? Hurt people run sooner; whoever is alone against you after being many runs soonest */
export const breaks = (kind, mood, hp, up, n) => n > 1 && 1 - mood + (hp < .35 ? .22 : 0) + (up === 1 && n > 2 ? .18 : 0) > TEMPER[kind].nerve + .18;
/* what somebody shouts about you, or null */
export const call = s => s.load ? 'load' : s.hurt ? 'hurt' : s.lost ? 'lost' : s.flank ? 'flank' : s.down ? 'down' : null;
/* do they have friends to phone? Once, when somebody falls and it is a big enough lot */
export const phones = (n, r, done) => !done && n >= 3 && r < .55;
/* how a fight went, in two short lines. lost: health it cost you */
export const verdict = ({ out, ran, lost, secs }) => [lost <= 0 ? 'Not a scratch' : lost < 25 ? 'Clean work' : lost < 70 ? 'That was close' : 'Barely standing', [out ? out + ' down' : '', ran ? ran + ' ran' : '', Math.max(1, Math.round(secs)) + ' s'].filter(Boolean).join(' · ')];
const SAY = { load: ['“They’re loading! Go, go!”', '“Empty! Now!”'], hurt: ['“They’re hurt! Finish it!”', '“One more push!”'], lost: ['“Where did they go?”', '“Check the other side!”'], flank: ['“Go round! I’ve got the front!”', '“Left side, left side!”'], down: ['“Man down!”', '“They got him!”'], run: ['“I’m out! I’m out!”', '“Not worth it! Leave it!”', '“Run!”'], come: ['“Phone the others!”', '“Bring the car round!”'] };

export class Squads {
  constructor(life) { this.l = life; this.w = life.w; this.on = new Map(); this.t = 0; this.said = -99; this.stats = { fights: 0, ran: 0, waves: 0, pushes: 0 }; }
  say(k, gap = 5) { const T = this.w.sim.time; if (T - this.said < gap) return; this.said = T; const l = SAY[k]; this.w.say(l[Math.floor(Math.random() * l.length)], 1900); }
  clear() { this.on.clear(); }
  update(dt) {
    if ((this.t += dt) < .25) return; const step = this.t; this.t = 0; const w = this.w, by = new Map(), T = w.sim.time; for (const f of this.l.foes) { if (f.owner === 'gym' || f.ac.name === 'Keeper' || f.calm && !f.fled) continue; const k = f.owner + '|' + (f.owner === 'nemesis' ? '' : f.ac.name); (by.get(k) || by.set(k, []).get(k)).push(f); }
    for (const [k, G] of this.on) if (!by.has(k)) { this.on.delete(k); void G; }
    for (const [k, men] of by) {
      let G = this.on.get(k); if (!G) { this.on.set(k, G = { n: 0, down: 0, push: 0, wave: false, r: Math.random(), quietT: 0 }); this.stats.fights++; } men.forEach((f, i) => { if (f.temper) return; f.temper = f.boss ? 'boss' : temper(i, men.length, h1(f.who.seed || i, Math.round(f.who.x), 877)); if (f.temper === 'boss' && f.owner !== 'nemesis') { f.ac.maxHp = Math.round((f.ac.maxHp || 90) * 1.35); f.ac.hp = f.ac.maxHp; } if (f.gun) f.gun.way0 = TEMPER[f.temper]; });
      const up = men.filter(f => !f.out && !f.fled), hot = up.filter(f => f.ac.brain?.aggro); G.n = Math.max(G.n, men.filter(f => !f.fled).length); if (hot.length && G.T0 === undefined) { G.T0 = T; G.hp = w.a.player.hp; } if (!up.length && G.T0 !== undefined && !G.won) { G.won = true; if (G.n > 1 && !w.ko?.down && !w.knocked) { this.stats.won = (this.stats.won || 0) + 1; w.threat?.won(verdict({ out: men.filter(f => f.out).length, ran: men.filter(f => f.fled).length, lost: G.hp - w.a.player.hp, secs: T - G.T0 })); this.l.event = 'fight:won'; } } if (!hot.length) continue; const P = w.a.player, me = P.hp / (P.maxHp || 120), boss = men.find(f => f.temper === 'boss'), lost = men.filter(f => f.out).length, load = !!w.brawl.arsenal?.reloading, sees = hot.some(f => f.gun?.lookR === false); G.quietT = sees || !up.some(f => f.gun) ? 0 : G.quietT + step;
      const c = call({ load, hurt: me < .3, lost: G.quietT > 5, down: lost > G.down }); if (lost > G.down) { G.down = lost; if (phones(G.n, G.r, G.wave) && !w.home && !w.police?.stars) { G.wave = true; G.come = T + 9 + Math.random() * 5; this.say('come', 0); } } if (c) this.say(c, c === 'down' ? 3 : 7); if (G.quietT > 5) G.quietT = -6;
      if ((load || me < .3) && T > G.push) { G.push = T + 9; G.till = T + 3.4; this.stats.pushes++; }
      const go = T < (G.till || 0), mood = nerve({ up: up.length, n: G.n, boss: !boss || !boss.out && !boss.fled, me });
      for (const f of up) { if (f.gun) { const B = TEMPER[f.temper]; f.gun.way0 = go && f.temper !== 'nervous' && f.temper !== 'careful' ? { ...B, lo: 3.4, hi: 5.5, slow: B.slow * .7, dig: .1 } : B; } if (f.owner !== 'nemesis' && f.owner !== 'guard' && f.ac.state === 'free' && breaks(f.temper, mood, f.ac.hp / (f.ac.maxHp || 90), up.length, G.n) && Math.random() < .3) this.run(f); }
      if (G.come && T > G.come) { G.come = 0; this.wave(men, up); }
    }
  }
  /* they have had enough. The gun is dropped where they stood, and they do not come back tonight */
  run(f) {
    const w = this.w, ac = f.ac, m = w.walker; f.fled = f.calm = true; this.stats.ran++; this.say('run', 2); if (f.gun) { w.brawl.lay(f.gun.kind || 'pistol', f.who.x, f.who.z, 0, 3 + Math.floor(Math.random() * 7), f.gun.model); w.tempo?.done(f.gun, w.sim.time); f.gun = null; ac.shooter = null; ac.character.setGun(null); } ac.weaponPose = null; ac.faceTarget = false; if (ac.brain) ac.brain.aggro = false; ac.target = null;
    let turn = 0, tt = 0; ac.sentry = dt => { const I = ac.intent, dx = f.who.x - m.x, dz = f.who.z - m.z, d = Math.hypot(dx, dz) || 1, s = Math.hypot(ac.vel.x, ac.vel.z); if ((tt -= dt) < 0) { tt = .5; if (s < 1) turn += turn > 0 ? .8 : -.8; else turn *= .6; if (Math.abs(turn) > 2.4) turn = -Math.sign(turn) * .8; } const a = Math.atan2(dx / d, dz / d) + turn; I.run = true; I.walk = false; I.crouch = false; I.mx = Math.sin(a); I.mz = Math.cos(a); ac.yaw = a; if (d > 62) f.left = true; };
  }
  /* friends, from round a corner and never out of thin air in front of you */
  wave(men, up) {
    const w = this.w, m = w.walker; if (!up.length || w.home || w.driving) return; const f0 = up[0], yaw = w.a.cam.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw); for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, d = 36 + Math.random() * 24, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d, q = w.graph?.nearest(x, z, 24, true); if (!q || q.edge.r.deck || /motorway|trunk/.test(q.edge.c)) continue; const p = this.l.spot(q.edge, Math.max(.1, Math.min(.9, q.t)), i % 2 ? 1 : -1, 1.6), dx = p.x - m.x, dz = p.z - m.z, L = Math.hypot(dx, dz); if (L < 28 || L > 75 || w.bi.inside(p.x, p.z) || w.tilePending(p.x, p.z) || (dx * fx + dz * fz) / L > .25 && !this.l.incidents.behind(m, p)) continue;
      const from = this.l.foes.length; if(!this.l.foesAt(p,2,f0.ac.name,f0.owner,true,true))continue; for (const f of this.l.foes.slice(from)) { f.came = true; if (!f.gun && Math.random() < .5) f.gun = new Shooter(w, f.ac); } this.stats.waves++; w.say('More of them, on foot', 2400); w.shell.score?.cue?.('star'); return; }
  }
}
