// The rhythm of a fight. Nobody shoots just because their own clock ran out: whoever wants to fire asks for a turn, one string at a time, with a breath in between,
// so there is always a moment to move, answer or get behind something. Somebody new in a fight takes aim where you can see it before the first round. Pure sums; node tests them.
export const HUSH = 1.6, BREATH = [.35, .95], AIM = .6, HOLDS = 3.4;
/* how many may be aiming to hit at the same moment: one, a second from three of them, a third only when there are many and it has got serious */
export const firing = (men, stars = 0) => men >= 4 && stars >= 4 || men >= 7 ? 3 : men >= 3 ? 2 : 1;
/* the others do not stand and watch: they fire past you to keep you down. Those rounds never hit, so the noise goes on and it stays fair. How many at once, and how long between two strings of it */
export const COVERING = 2, LOOSE = [.25, .7];
export class Tempo {
  constructor(rand = Math.random) { this.on = new Map(); this.next = 0; this.rand = rand; this.men = new Map(); }
  /* somebody is in this fight, looked at every step */
  here(id, T) { if (!this.count(T)) this.last = T; this.men.set(id, T); }
  /* a fight never just stops: nobody has fired for HUSH seconds, so one of those with a clear line drops what they were doing and takes the shot. True for that one until the round is off, or the chance is gone */
  heard(T) { this.last = T; this.brave = null; }
  hush(id, T) { const B = this.brave; if (B && T <= B.t && B.t - T < 3) return B.id === id; this.brave = null; if (T < (this.last ?? T)) this.last = T; if (T - (this.last ?? T) < HUSH) return false; this.brave = { id, t: T + 2 }; this.on.set(id, T + HOLDS); return true; }
  count(T) { let n = 0; for (const [k, t] of this.men) if (T - t > 1.5 || T < t) this.men.delete(k); else n++; return n; }
  /* may this one start a string now? The turn is theirs until done(), or until it has plainly been forgotten */
  ask(id, T, stars = 0) { for (const [k, t] of this.on) if (T > t || t - T > HOLDS + 1) this.on.delete(k); if (this.on.has(id)) return true; if (T < this.next && this.next - T < 3 || this.on.size >= firing(this.count(T), stars)) return false; this.on.set(id, T + HOLDS); return true; }
  /* may this one fire past you now? */
  loose(id, T) { const L = this.wide ||= new Map(); for (const [k, t] of L) if (T > t || t - T > 3) L.delete(k); if (L.has(id)) return true; if (T < (this.nextL || 0) && this.nextL - T < 3 || L.size >= COVERING) return false; L.set(id, T + 2); this.nextL = T + LOOSE[0] + this.rand() * (LOOSE[1] - LOOSE[0]); return true; }
  spent(id) { this.wide?.delete(id); }
  done(id, T) { if (!this.on.delete(id)) return; this.next = T + BREATH[0] + this.rand() * (BREATH[1] - BREATH[0]); }
}
/* are you running from them, and not shooting? n: the way from them to you. `quiet`: seconds since your last round */
export const flees = (vx, vz, nx, nz, quiet) => quiet > 5 && vx * nx + vz * nz > 2.2;
/* what the police do about somebody who only runs: below four stars they run after you. Four and up they shoot, but seldom */
export const holdsFire = (stars, running) => running && stars < 4;
