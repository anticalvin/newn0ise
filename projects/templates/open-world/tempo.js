// The rhythm of a fight. Nobody shoots just because their own clock ran out: whoever wants to fire asks for a turn, one string at a time, with a breath in between,
// so there is always a moment to move, answer or get behind something. Somebody new in a fight takes aim where you can see it before the first round. Pure sums; node tests them.
export const BREATH = [.3, .8], AIM = .5, HOLDS = 3.4;
/* how many may be firing at the same moment: one keeps your head down while the others move. A big lot, or a serious one, has three guns going */
export const firing = (men, stars = 0) => men >= 5 || men >= 4 && stars >= 4 ? 3 : men >= 2 ? 2 : 1;
export class Tempo {
  constructor(rand = Math.random) { this.on = new Map(); this.next = 0; this.rand = rand; this.men = new Map(); }
  /* somebody is in this fight, looked at every step */
  here(id, T) { this.men.set(id, T); }
  count(T) { let n = 0; for (const [k, t] of this.men) if (T - t > 1.5 || T < t) this.men.delete(k); else n++; return n; }
  /* may this one start a string now? The turn is theirs until done(), or until it has plainly been forgotten */
  ask(id, T, stars = 0) { for (const [k, t] of this.on) if (T > t || t - T > HOLDS + 1) this.on.delete(k); if (this.on.has(id)) return true; if (T < this.next && this.next - T < 3 || this.on.size >= firing(this.count(T), stars)) return false; this.on.set(id, T + HOLDS); return true; }
  done(id, T) { if (!this.on.delete(id)) return; this.next = T + BREATH[0] + this.rand() * (BREATH[1] - BREATH[0]); }
}
/* are you running from them, and not shooting? n: the way from them to you. `quiet`: seconds since your last round */
export const flees = (vx, vz, nx, nz, quiet) => quiet > 5 && vx * nx + vz * nz > 2.2;
/* what the police do about somebody who only runs: below four stars they run after you. Four and up they shoot, but seldom */
export const holdsFire = (stars, running) => running && stars < 4;
