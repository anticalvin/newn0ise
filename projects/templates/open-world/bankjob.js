// Robbing a bank, as a game: no real bank, invented people, and rules you can learn in one go.
// Walk in like a customer. The moment you point a gun, everything starts: the public go down, and every guard has about two seconds before he makes up his mind. Hold your gun on him first and he may kneel and put his down; miss one and he shoots.
// The alarm counts from the same moment. Stop it at the panel by the door and you have all the time you like for the drawers and the vault; let it run and there are cars outside.
import { Shooter } from './armed.js';
import { answer, kneel, issue, HOLD } from './guards.js';
import { dress } from './looks.js';
import { h1 } from './stalls.js';

export const THINK = 2.1, CLOCK = 40, STARS_OUT = { quiet: 1.9, loud: 3.6 };
const TELLER = ['Next, please. That is you.', 'We are out of the small notes. We are always out of the small notes.', 'You need form eleven. We have no form eleven.', 'The system is slow today. The system says so itself.'], WAITS = ['Forty minutes. I came in with a full head of hair.', 'Two counters open, nine counters closed.', 'I only want my balance, and I already know I will not like it.'], WATCH = ['Afternoon. Hat off inside, please.', 'Staff only behind the counter.'];
/* what a guard does once it has started: he waits, he gives in, or he shoots. t: seconds since it started, on: how long your gun has been on him */
export function guardTurn({ t, on, d, off, mates, nerve }) { if (on >= HOLD * .75) return answer(d, off, mates, nerve); return t > THINK ? 'shoot' : 'wait'; }

export class BankJob {
  constructor(inn) { this.i = inn; this.clear(); }
  get w() { return this.i.w; }
  clear() { if (this.on) { this.lastOn = true; this.lastBag = this.bag; } this.on = false; this.shots = undefined; this.warned = false; this.trespass = 0; this.t = 0; this.bag = 0; this.guards = []; }
  staff() {
    const I = this.i, H = I.H, P = H.plans[0], seed = H.I.seed, L = I.log(H.I.id), r = i => h1(seed, i + I.day * 7, 677), open = I.who(H.I).open; this.clear(); if (!open || L.robbed) return; const hall = P.rooms.find(q => q.t === 'hall'), C = P.counter, at = (x, z) => { for (let k = 0; k < 9; k++) { const u = x + (k % 3 - 1) * .5 * Math.ceil(k / 3), v = z + (Math.floor(k / 3) - 1) * .5; if (P.stand(u, v) && u > hall.x0 + .4 && u < hall.x1 - .4) return [u, v]; } return null; };
    P.things.filter(q => q.k === 'teller').forEach((T, i) => { if (i < 3 && (i < 1 || r(i) > .25)) I.body(0, seed + i, { x: T.x, z: T.z - .85, yaw: 0, role: 'teller', talk: TELLER, name: 'Teller' }); });
    for (let i = 0; i < 1 + Math.floor(r(20) * 3); i++) { const p = at(hall.x0 + (hall.x1 - hall.x0) * (.25 + .5 * r(21 + i)), C.z + 1.1 + i * .75); if (p) I.body(0, seed + 10 + i, { x: p[0], z: p[1], yaw: Math.PI, role: 'public', talk: WAITS, name: 'Customer' }); }
    const n = 1 + (r(30) > .4 ? 1 : 0) + (r(31) > .78 ? 1 : 0); for (let i = 0; i < n; i++) { const p = at(i % 2 ? hall.x1 - 1 : hall.x0 + 1, i === 2 ? C.z + 1.4 : hall.z1 - 1.3 - i * .9); if (!p) continue; const q = I.body(0, seed + 30 + i, { x: p[0], z: p[1], yaw: i % 2 ? -1.2 : 1.2, role: 'guard', talk: WATCH, name: 'Guard' }, 'brawler'), kind = issue('amenity:bank', r(33 + i)); dress(q.ac, { tall: 1.02, hat: 'cap', bag: null, hue: .6, hatCol: '#1c2a3d' }); q.ac.lookTag = 'law'; if (q.ac.brain) q.ac.brain.aggro = false; q.gun = new Shooter(this.w, q.ac, kind); q.armed = q.ac.sentry; q.kind = kind; q.nerve = .3 + r(36 + i) * .6; q.held = 0; const long = kind !== 'pistol' && kind !== 'revolver'; if (!long) q.ac.character.setGun(null); q.ac.sentry = () => { q.ac.intent.mx = q.ac.intent.mz = 0; q.ac.weaponPose = long ? { mode: 'ready' } : null; }; q.state = 'post'; q.who = null; this.guards.push(q); }
  }
  /* it has begun, one way or another */
  start(why) {
    if (this.on) return; const I = this.i, H = I.H, w = this.w; if (!H || !I.people.some(q => q.role)) return; this.on = true; this.t = 0; if (!H.stopped && !(H.siren > 0)) H.siren = CLOCK; w.life.event = 'bank:start'; w.brawl.panic?.(w.walker.x, w.walker.z, 0); w.say(why === 'gun' ? 'Everybody down! · the alarm panel is by the door' : 'Somebody has reached for the button · the panel is by the door', 4200); w.a.hap?.(); w.shell.score.cue('star');
    for (const q of I.people) if (q.role === 'public' || q.role === 'teller') { q.talk = null; q.drop = .15 + h1(q.seed, 2, 679) * 1.1; }
  }
  /* your gun on somebody: the seconds it has been there */
  aimed(q, dt) { const w = this.w, B = w.brawl, c = w.a.camera, p = q.ac.pos, v = c.getWorldDirection(this.v ||= c.position.clone()), x = p.x - c.position.x, y = p.y + 1.1 - c.position.y, z = p.z - c.position.z, L = Math.hypot(x, y, z) || 1, on = B.aiming && B.weapon !== 'fists' && B.weapon !== 'spray' && (x * v.x + y * v.y + z * v.z) / L > Math.cos(Math.max(.07, .5 / L)) && !this.i.wall(w.walker.x, w.walker.z, q.x, q.z); q.held = on ? (q.held || 0) + dt : Math.max(0, (q.held || 0) - dt * 2); return q.held; }
  update(dt, u, v) {
    const I = this.i, H = I.H, w = this.w, me = w.walker, P = H.plans[0], armed = w.brawl.weapon !== 'fists' && w.brawl.weapon !== 'spray'; if (!this.on) {
      let held = 0; if (armed && w.brawl.aiming) for (const q of I.people) if (q.role && q.ac) held = Math.max(held, this.aimed(q, dt)); if (held > .12 || armed && w.brawl.stats.shots !== this.shots && this.shots !== undefined) this.start('gun'); this.shots = w.brawl.stats.shots;
      for (const q of I.people) if (q.role && q.ac && (q.ac.fall || q.ac.hp < (q.hp0 ?? q.ac.hp))) this.start('fight');
      if (P.counter && v < P.counter.z - .2 && this.guards.length) { this.trespass = (this.trespass || 0) + dt; if (this.trespass > 1 && !this.warned) { this.warned = true; w.say('Guard: staff only back there', 2400); } if (this.trespass > 5) this.start('fight'); } else this.trespass = 0;
      return;
    }
    this.t += dt; const up = this.guards.filter(q => q.state !== 'knelt' && q.ac.hp > 0);
    for (const q of I.people) { if (q.role === 'guard' || !q.ac || q.ac.hp <= 0) continue; if (q.ac.fall || q.ac.state !== 'free') { q.ac.character.poser = null; continue; } if (this.t > q.drop && !q.ac.character.poser) { q.ac.character.kneelT = 0; q.ac.character.poser = kneel; } }
    for (const q of this.guards) {
      const ac = q.ac; if (ac.hp <= 0 || ac.fall && !q.dropped) { this.lose(q); if (ac.hp <= 0) continue; } if (ac.fall || ac.state !== 'free') { ac.character.poser = null; continue; } if (q.state === 'knelt') { ac.intent.mx = ac.intent.mz = 0; ac.character.poser = kneel; continue; } if (q.state === 'fight') continue;
      const d = Math.hypot(me.x - q.x, me.z - q.z), off = Math.atan2(Math.sin(Math.atan2(me.x - q.x, me.z - q.z) - ac.yaw), Math.cos(Math.atan2(me.x - q.x, me.z - q.z) - ac.yaw)), a = guardTurn({ t: this.t - (q.late || 0), on: this.aimed(q, dt), d, off, mates: Math.max(0, up.length - 1) * .5, nerve: q.nerve });
      if (a === 'kneel') { q.state = 'knelt'; this.lose(q); ac.character.kneelT = 0; if (ac.brain) ac.brain.aggro = false; ac.sentry = () => { ac.intent.mx = ac.intent.mz = 0; }; ac.weaponPose = null; for (const o of this.guards) if (o.state === 'post') { o.late = Math.max(o.late || 0, this.t - THINK * .35); o.nerve -= .12; } w.life.event = 'bank:knelt'; w.a.hap?.(); }
      else if (a === 'shoot') { q.state = 'fight'; if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; } ac.target = w.a.player; ac.sentry = q.armed; q.gun.rearm(); if (H.siren > 8 && !H.stopped) H.siren = 8; w.say('Guard: gun!', 1600); }
    }
  }
  lose(q) { if (q.dropped) return; q.dropped = true; const ac = q.ac, w = this.w, a = Math.atan2(w.walker.x - q.x, w.walker.z - q.z); ac.character.setGun(null); ac.weaponPose = null; if (q.state === 'fight' || ac.fall) { ac.sentry = null; q.state = 'fight'; } w.brawl.lay(q.kind, q.x + Math.sin(a) * .75, q.z + Math.cos(a) * .75, a, 16); }
  /* back on the pavement: what it was worth, and who is already on the way */
  out(H) {
    const w = this.w, P = w.police, n = this.lastBag || 0, L = this.i.log(H.I.id); if (!this.lastOn) return; this.lastOn = false; L.robbed = 1; const loud = !H.stopped; if (P) P.heat = Math.max(P.heat, loud ? STARS_OUT.loud : STARS_OUT.quiet); if (n) { w.life.data.me.banks = (w.life.data.me.banks || 0) + 1; w.life.event = 'bank:out'; w.life.save(); w.shell.card(H.I.bank, 'R ' + n.toLocaleString('en-ZA') + (loud ? ' · the whole street heard it' : ' · you have a head start'), true); }
  }
}
