// What the police know. Taking a car calls nobody by itself: somebody has to see it and phone. Then the car is known, by its shape and its colour, and there is a ring on the map round the place:
// inside it, in that car, you carry one star until you leave, hide the car or have it resprayed. The star brings no police. One patrol car really is on its beat, and it has to see you.
// phoneTime, reach, Known and spotted are pure (tools/wanted-test.mjs); Bulletin is the thin layer over the street.
import { sightline } from './police.js';
export const RING = 380, KEEP_S = 1500, HOLD = .62, SEE = 48, KNOW = 22;
export const keyOf = car => car.clsId + '|' + car.bodyMat.color.getHex().toString(16);
/* seconds until somebody has got through: people fumble */
export const phoneTime = (n, jacked) => (jacked ? 13 : 8) + ((n * 2654435761 >>> 0) % 100) / 100 * 5;
/* who phones: the nearest one who saw it and is still in a state to */
export const caller = (list, x, z, r = SEE) => { let b = null, bd = r; for (const p of list) { if (p.dead || p.gone || p.out) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
/* seconds a patrol has to look at a known car before it is sure; null: too far. In the ring they are looking for it, elsewhere they only have a list */
export const doubt = (d, inside, k = 1) => d > (inside ? 62 : KNOW) * k ? null : inside ? .5 + d / 40 : 1.6 + d / 14;
/* where a patrol looks next for a known car: first the place it was seen, then round it in widening turns. It does not know where you are */
export const sweep = (b, n) => { if (!n) return [b.x, b.z]; const a = n * 2.4 + b.x, r = Math.min(b.r * .72, 60 + n * 34 % (b.r * .66)); return [b.x + Math.cos(a) * r, b.z + Math.sin(a) * r]; };
export class Known {
  constructor(b = null) { this.b = b?.key ? { ...b } : null; }
  set(key, x, z, T, reg = null) { this.b = { key, x, z, r: RING, until: T + KEEP_S, reg }; }
  /* gone once its time is up, wherever you are and whatever you do meanwhile */
  live(T) { if (this.b && T > this.b.until) this.b = null; return this.b; }
  /* '' nothing to do with you, 'list' known but outside the ring, 'ring' inside it */
  where(key, x, z, T) { const b = this.b; if (!b) return ''; if (T > b.until) { this.b = null; return ''; } if (key !== b.key) return ''; return Math.hypot(x - b.x, z - b.z) < b.r ? 'ring' : 'list'; }
}
export class Bulletin {
  constructor(police) { this.p = police; this.w = police.w; this.calls = []; this.n = 0; this.t = 0; this.look = 0; this.K = new Known(); this.stats = { calls: 0, stopped: 0, known: 0, spotted: 0 }; }
  /* the place it was seen is in the city you are in: metres mean something else in the next one */
  get here() { const r = this.K.b?.reg; return !r || r === this.w.regionKey; }
  get now() { return this.here ? this.K.b : null; }
  get T() { return this.w.life?.data?.me?.playedT || 0; }
  load() { const me = this.w.life?.data?.me; if (this.loaded || !me) return; this.loaded = true; if (me.bolo) this.K = new Known(me.bolo); }
  save() { const l = this.w.life; if (!l?.data?.me) return; l.data.me.bolo = this.K.b; l.save(); }
  clear() { this.calls.length = 0; this.K.b = null; this.state = ''; this.save(); }
  /* you took a car at x, z. jacked: the driver you pulled out */
  theft(x, z, jacked = null) {
    const w = this.w, P = this.p; if (P.eye(x, z)) { this.K.set(keyOf(w.car), x, z, this.T, w.regionKey); this.save(); P.heat = Math.max(P.heat, 1.1); w.say('An officer saw that', 2400); return; }
    const l = []; if (jacked) l.push({ get x() { return jacked.pos.x + w.origin.x; }, get z() { return jacked.pos.z + w.origin.z; }, get out() { return jacked.hp <= 0 || jacked.state === 'dead'; }, jacked: true });
    for (const a of w.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.dead && !a.gone && Math.hypot(a.x - x, a.z - z) < SEE && sightline(w, a.x, a.z, x, z)) l.push(a);
    const who = l[0]?.jacked ? l[0] : caller(l, x, z); if (!who) { w.say('Nobody saw you take it', 2600); return; } this.calls.push({ x, z, who, l, t: phoneTime(++this.n, who.jacked), key: keyOf(w.car) }); this.stats.calls++;
  }
  /* returns where you stand with them: '', 'list' or 'ring' */
  update(dt, me) {
    const w = this.w; this.load(); const D = w.life?.data?.me; if (D) D.playedT = (D.playedT || 0) + dt; if (this.K.b && !this.K.live(this.T)) this.save();
    for (const c of [...this.calls]) {
      if (c.who.out || c.who.dead || c.who.gone && !c.who.jacked && c.t > 5) { const n = caller(c.l.filter(p => p !== c.who), c.x, c.z); if (n) { c.who = n; c.t = Math.max(c.t, 5); } else { this.calls.splice(this.calls.indexOf(c), 1); this.stats.stopped++; w.say('Nobody is left to phone that in', 2600); continue; } }
      if (!c.said && c.t < 6) { c.said = true; w.say('Somebody is phoning in the car', 2600); } if ((c.t -= dt) > 0) continue;
      this.calls.splice(this.calls.indexOf(c), 1); this.K.set(c.key, c.x, c.z, this.T, w.regionKey); this.stats.known++; this.save();
    }
    const near = w.driving || w.car?.root.visible && !w.home && Math.hypot(w.car.x - w.walker.x, w.car.z - w.walker.z) < 9, was = this.state || '', s = this.state = near && w.car && !w.life?.rides?.on && !w.home ? this.here ? this.K.where(keyOf(w.car), me.x, me.z, this.T) : '' : '';
    if (s !== was) { if (s === 'ring') w.say(was === 'list' ? 'Back where they are looking for this car' : 'They know this car. One star until you leave the ring, dump it or respray it', 5200); else if (was === 'ring' && !this.p.seen && this.p.heat < 1) w.say(s === 'list' ? 'Out of the ring. The car is still on the list' : 'They are looking for a car you are not in', 3400); }
    if (!s || !w.driving) { this.look = Math.max(0, this.look - dt * .5); return s; }
    let sure = 0; for (const u of this.p.units) { if (u.state !== 'beat') continue; const d = Math.hypot(u.x - me.x, u.z - me.z), need = doubt(d, s === 'ring', w.dark > .5 ? .75 : 1); if (need && (u.eyes ??= sightline(w, u.x, u.z, me.x, me.z))) sure = Math.max(sure, 1 / need); if ((u.eyeT = (u.eyeT || 0) - dt) < 0) { u.eyeT = .3; u.eyes = undefined; } }
    this.look = sure ? this.look + dt * sure : Math.max(0, this.look - dt * .4); if (this.look >= 1) { this.look = 0; this.stats.spotted++; this.K.set(this.K.b.key, me.x, me.z, this.T, w.regionKey); this.save(); if (this.p.heat < 1) { this.p.heat = 1; w.say('A patrol has seen the car. Lose them', 3600); } } return s;
  }
  /* on both maps: the ring they are looking in */
  mark(c, k) { this.p.calls?.mark(c, k); const H = this.p.hunted; if (H) { c.save(); c.fillStyle = 'rgba(255,86,86,.16)'; c.strokeStyle = '#ff6b6b'; c.lineWidth = 3 * k; c.beginPath(); c.arc(H.x, H.z, H.r, 0, 7); c.fill(); c.stroke(); c.restore(); } const b = this.K.b; if (!b || !this.here) return; c.save(); c.fillStyle = 'rgba(91,140,255,.13)'; c.strokeStyle = '#7ea6ff'; c.lineWidth = 3 * k; c.setLineDash([12 * k, 9 * k]); c.beginPath(); c.arc(b.x, b.z, b.r, 0, 7); c.fill(); c.stroke(); c.restore(); }
}
