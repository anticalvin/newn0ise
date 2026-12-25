// Being in somebody's back yard. People who are home notice you after a while: sooner if you run, much later if you stay low, and not at all behind the shed. First a voice, then a person, and then they fight you or phone the police.
// Behind a bush or a shed the police walk past you too, until they are close enough to trip over you.
// stir() is pure and tested in node; Trespass puts it in the yard you stand in.
import { dweller, reaction } from './insides.js';
import { nearest, ring } from './hug.js';
import { h1 } from './stalls.js';

export const CLOSE = 5, PHONE = 7, DOG = .17;
/* how sure they are that somebody is out there: 0 nothing, .5 a voice, 1 they come out. o: { k } */
export function stir(o, dt, { speed = 0, duck = false, hidden = false, home = true, asleep = false, dog = false }) {
  const loud = speed < .3 ? 0 : speed < 2.2 ? 1 : 2; if (!home && !dog) { o.k = Math.max(0, (o.k || 0) - dt * .1); return o.k; } if (hidden && loud < 2) { o.k = Math.max(0, (o.k || 0) - dt * .07); return o.k; }
  let r = [.03, .075, .2][loud] * (duck ? .3 : 1) * (asleep ? .35 : 1); if (!home) r = 0; if (dog) r += [.02, .07, .16][loud] * (duck ? .5 : 1); if (duck && !loud && !dog) r = -.03; return o.k = Math.max(0, Math.min(1.2, (o.k || 0) + r * dt));
}
const WHO = ['Is somebody out there?', 'Hello? Who is that?', 'Hey! That is my yard!', 'I can see you, you know.'], OUT = ['Right, that is it. Out!', 'What are you doing in my yard?', 'You picked the wrong wall to climb!'], CALL = ['I am phoning the police!', 'Stay right there. They are on their way.'], pick = (l, r) => l[Math.floor(r * l.length) % l.length];

export class Trespass {
  constructor(world) { this.w = world; this.yard = null; this.known = new Map(); this.hidden = false; this.owner = null; this.stats = { yards: 0, seen: 0, called: 0 }; this.t = 0; }
  /* low, and something in the yard to be behind */
  cover(x, z) { const w = this.w, me = w.walker; if (w.driving || w.home || !(me.duck || w.hug?.on)) return false; const t = w.tileAt(x, z), S = t && w.stage?.sets.get(t.key); if (!S) return false; const a = x - t.ox, b = z - t.oz; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of S.grid.get((Math.floor(a / 16) + i) + ',' + (Math.floor(b / 16) + j)) || []) if (s.q.hide && Math.hypot(s.x - a, s.z - b) < Math.max(...s.q.size) + .9) return true; return false; }
  update(dt) {
    const w = this.w, me = w.walker; if ((this.t += dt) < .2) return; const d = this.t; this.t = 0; const was = this.hidden; this.hidden = this.cover(me.x, me.z); if (this.hidden && !was && !this.told) { this.told = true; w.say('Out of sight while you stay low', 3000); }
    const Y = !w.driving && !w.home && !w.ko?.down ? w.stage?.yardAt(me.x, me.z) : null, l = Y?.back && Y.l.kind === 'home' ? Y.l : null; if (l !== this.yard) { this.yard = l; if (l) this.stats.yards++; } this.step(d, l); if (!l || w.life?.gyms?.bout) return;
    const o = this.known.get(l.id) || {}; this.known.set(l.id, o); if (this.known.size > 60) this.known.delete(this.known.keys().next().value); if (o.out) return; const hour = w.a.env.p.time, p = dweller(l.seed, 'house', hour), k0 = o.k || 0, dog = h1(l.seed, 5, 871) < DOG, k = stir(o, d, { speed: me.speed || 0, duck: me.duck, hidden: this.hidden, home: p.home, asleep: p.asleep, dog });
    if (dog && k > .18 && !o.dog) { o.dog = true; w.say('A dog starts barking', 2400); } if (k > .5 && k0 <= .5 && p.home && !o.voice) { o.voice = true; w.say('“' + pick(WHO, h1(l.seed, 1, 871)) + '”', 3000); w.a.hap?.(); } if (k >= 1 && p.home) this.out(l, o, Y.S.t, p);
  }
  /* they come out of the house, on the side you are on */
  out(l, o, t, p) {
    const w = this.w, me = w.walker, at = nearest(ring(l.b.p.map((v, i) => v / 10 + (i % 2 ? t.oz : t.ox))), me.x, me.z, 45) || { x: l.x + t.ox, z: l.z + t.oz }; o.out = true; this.stats.seen++; const does = reaction(l.seed, p.brave, w.brawl.weapon !== 'fists' && w.brawl.weapon !== 'spray'), fight = does === 'fight', n = w.life.foes.length; w.life.foesAt({ x: at.x, z: at.z }, 1, 'Keeper', 'yard', fight); const f = w.life.foes[n]; if (!f) return; f.ac.name = 'neighbour'; f.calm = !fight; if (!fight && f.ac.brain) f.ac.brain.aggro = false;
    if (!fight) f.ac.sentry = () => { const i = f.ac.intent, dx = me.x - f.who.x, dz = me.z - f.who.z; i.mx = i.mz = 0; f.ac.wantBlock = false; f.ac.yaw = Math.atan2(dx, dz); };
    this.owner = { f, l, does, t: 0, away: 0 }; w.life.event = 'yard:' + does; w.say('“' + pick(fight ? OUT : does === 'freeze' ? ['Take it easy. I am going back inside.'] : CALL, h1(l.seed, 2, 871)) + '”', 3400);
  }
  step(dt, l) {
    const O = this.owner, w = this.w; if (!O) return; O.t += dt; const f = O.f, gone = !w.life.foes.includes(f), down = f.ac.hp <= 0; O.away = l === O.l ? 0 : O.away + dt; if (!gone && !down && !O.called && O.does !== 'freeze' && O.t > (O.does === 'fight' ? 16 : PHONE)) { O.called = true; this.stats.called++; w.brawl.report('theft', f.who.x, f.who.z, .8, 60, 25); w.say('They have phoned the police', 2600); }
    /* you left: they go in again. Come back later and they are awake */
    if (gone || down || O.away > (O.does === 'fight' ? 12 : 5) || O.does === 'freeze' && O.t > 4) { if (!gone && !down) { w.a.combat.remove(f.ac); w.life.foes.splice(w.life.foes.indexOf(f), 1); } const o = this.known.get(O.l.id); if (o && !down) Object.assign(o, { out: false, k: .4, voice: false }); this.owner = null; }
  }
  clear() { this.owner = null; this.known.clear(); this.yard = null; }
}
