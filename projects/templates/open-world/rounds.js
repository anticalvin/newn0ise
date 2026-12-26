// The people in a building before they know you are there. They go from room to room. A noise makes them stop and listen; more of it and they come to where it was and look; if there is nobody they go back to what they were doing.
// Only being seen gives you away. Crouching, the dark and a wall between you all help; your own torch does not. After the third time they stop looking and phone. The rules are pure and tested in node.
import { toHome } from './homeplan.js';
import { h1 } from './stalls.js';
import { RISE } from './insides.js';

export const LISTEN = .3, LOOK = .55, WAKE = .9, SEEN = 1, PATIENCE = 3;
/* how fast somebody who could see you does, per second. off: how far you are from where they look, in radians. dark: no lamp on you. 0: not at all */
export function sight({ d, off, duck = false, dark = false, torch = false }) { const far = dark && !torch ? 5 : 9; if (d > far || off > 1.15 && d > (duck ? .8 : 1.4)) return 0; return (d < 3 ? 2.4 : d < 6 ? 1.1 : .6) * (duck ? .55 : 1) * (torch ? 1.25 : dark ? .6 : 1); }
/* one moment of it. A sound alone never goes all the way */
export function sense(sus, hear, see, dt, asleep = false) { let s = Math.max(0, sus - .06 * dt); if (hear > 0) s = Math.max(s, Math.min(.96, s + hear * (asleep ? .5 : 1.1) * dt)); return s + see * dt; }
/* what somebody does about it */
export const mind = (sus, asleep) => sus >= SEEN ? 'seen' : asleep ? sus >= WAKE ? 'wake' : 'sleep' : sus >= LOOK ? 'look' : sus >= LISTEN ? 'listen' : 'calm';
const pick = (l, r) => l[Math.floor(r * l.length) % l.length], HELLO = ['Hello? Is somebody there?', 'Who is that?', 'Is that you?', 'What was that?'], WOKE = ['Mm? What was that?', 'Did you hear something?', 'Who is walking there?'], NOTHING = ['Nothing. It is this house.', 'The cat, probably.', 'I need to sleep more.', 'Must have been next door.'], ENOUGH = ['No. No, that is somebody. I am phoning.', 'That is the third time. I am phoning them.'];

export class Rounds {
  constructor(house) { this.h = house; this.stats = { strolls: 0, looks: 0, woke: 0, calmed: 0 }; }
  /* a spot in one of their own rooms, or null */
  somewhere(q, n) { const H = this.h.i.H, P = H.plans[q.l] || H.plans[0], U = q.unit, R = P.rooms.filter(r => r.t !== 'corridor' && (!U || (r.x0 + r.x1) / 2 > U.cx - U.w / 2 && (r.x0 + r.x1) / 2 < U.cx + U.w / 2 && (U.s < 0 ? r.z0 > U.z - .3 : r.z1 < U.z + .3))); if (!R.length) return null; const r = R[Math.floor(h1(q.seed % 99991, n, 881) * R.length)]; for (let i = 0; i < 8; i++) { const x = r.x0 + (r.x1 - r.x0) * (.2 + .6 * h1(q.seed % 99991, n * 9 + i, 883)), z = r.z0 + (r.z1 - r.z0) * (.2 + .6 * h1(q.seed % 99991, n * 9 + i, 885)); if (P.stand(x, z)) return [x, z, q.l]; } return null; }
  /* the place in one of their rooms that is furthest from you, by way of a route that does not go past you */
  away(q, u, v) { const H = this.h.i.H, [a, b] = toHome(H, q.x, q.z); let best = null, m = -1e9; for (let n = 0; n < 14; n++) { const t = this.somewhere(q, 700 + n); if (!t) continue; const g = this.h.way(q.l, t[0], t[1], 'away' + n).way(a, b); if (!g) continue; const s = Math.hypot(t[0] - u, t[1] - v) - 3 * Math.max(0, (g[0] * (u - a) + g[1] * (v - b)) / (Math.hypot(u - a, v - b) || 1)); if (s > m) { m = s; best = t; } } return best; }
  halt(q) { const it = q.ac.intent; it.mx = it.mz = 0; it.run = false; }
  turn(q, to, dt, rate = 3) { const a = to - q.ac.yaw; q.ac.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * rate); }
  /* one step on the way. true when they are there, null when there is no way */
  go(q, dt, pace) {
    const h = this.h, H = h.i.H, [u, v, l] = q.to, ac = q.ac, it = ac.intent; ac.streetFloor = () => h.i.H ? H.base + (q.h ?? q.l * RISE) + .01 : ac.pos.y; if (q.climb) { this.halt(q); h.climb(q, dt); return false; }
    const [a, b] = toHome(H, q.x, q.z); if (q.l === l && Math.hypot(a - u, b - v) < .5) { this.halt(q); return true; } const g = h.guide(q, u, v, l, 'to' + q.seed); if (!g) { this.halt(q); return null; } it.analog = true; it.run = false; it.walk = true; it.mx = g[0] * pace; it.mz = g[1] * pace; if (g[0] || g[1]) this.turn(q, Math.atan2(g[0], g[1]), dt, 8); return false;
  }
  /* before anybody has been seen. q.sus is already up to date */
  update(q, dt, u, v) {
    const h = this.h, I = h.i, w = h.w, now = mind(q.sus, q.asleep), me = w.walker;
    if (now === 'sleep') return; if (now === 'wake') { I.rise(q); this.stats.woke++; q.sus = LOOK + .1; w.say('“' + pick(WOKE, h1(q.seed % 99991, 3, 887)) + '”', 2800); return this.search(q, u, v, 1.6); }
    if (!q.ac || q.ac.fall || q.ac.hp <= 0) return; if (q.ac.brain) return;
    if (q.mode === 'look') {
      if ((q.goT += dt) > 20) return this.calm(q); if (q.wait > 0) { q.wait -= dt; this.halt(q); return; }
      if (q.stood === undefined) { const r = this.go(q, dt, .8); if (r === false) { if (now === 'look' && q.l === I.L && (q.fresh = (q.fresh || 0) + dt) > 2.2 && Math.hypot(q.to[0] - u, q.to[1] - v) > 1.5 && q.sus > .8) { q.fresh = 0; q.to = [u, v, I.L]; } return; } q.stood = 0; q.at = q.ac.yaw; }
      q.stood += dt; this.halt(q); this.turn(q, q.at + Math.sin(q.stood * 1.5) * 1.5, dt, 4); if (q.stood > 4.2) this.calm(q); return;
    }
    if (now === 'look') return this.search(q, u, v, .9);
    if (now === 'listen') { this.halt(q); if (q.climb) this.h.climb(q, dt); else if (q.l === I.L) this.turn(q, Math.atan2(me.x - q.x, me.z - q.z), dt, 1.6); q.mode = 'listen'; return; }
    if (q.mode !== 'stroll') { this.halt(q); if (q.climb) { this.h.climb(q, dt); return; } q.idle = (q.idle ?? 4 + h1(q.seed % 99991, 7, 889) * 8) - dt; if (q.idle > 0) return; q.n = (q.n || 0) + 1; const to = this.somewhere(q, q.n); if (!to) { q.idle = 9; return; } q.to = to; q.goT = 0; q.mode = 'stroll'; this.stats.strolls++; return; }
    if (this.go(q, dt, .62) !== false || (q.goT += dt) > 18) { q.mode = null; this.halt(q); q.idle = (q.name === 'Night guard' ? 2 : 6) + h1(q.seed % 99991, q.n, 891) * 10; }
  }
  search(q, u, v, wait) {
    const w = this.h.w, I = this.h.i; q.looks = (q.looks || 0) + 1; this.stats.looks++; q.stood = undefined; q.goT = 0; q.wait = wait; q.to = [u, v, I.L]; q.mode = 'look'; w.life.event = 'in:look'; w.a.hap?.();
    if (q.looks >= PATIENCE && !q.phoned) { q.phoned = true; w.say('“' + pick(ENOUGH, h1(q.seed % 99991, 5, 887)) + '”', 3600); this.h.told(); } else if (wait < 1.5) w.say('“' + pick(HELLO, h1(q.seed % 99991, q.looks, 887)) + '”', 2600);
  }
  calm(q) { q.mode = null; q.stood = undefined; q.sus = Math.min(q.sus, .15); q.idle = 1; this.stats.calmed++; if (!q.phoned) this.h.w.say('“' + pick(NOTHING, h1(q.seed % 99991, q.looks || 0, 893)) + '”', 2600); }
}
