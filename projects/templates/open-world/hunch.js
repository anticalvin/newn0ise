// What the people in a house know about where you are, and no more than that. They know where they last saw you, or where they heard you; they go there, and if you are gone they look through the rooms one by one.
// They tell each other. Pure, tested in node (tools/hunch-test.mjs); household.js moves them.
import { h1 } from './stalls.js';
export const SURE = 1.8;   // seconds they go on knowing after you are out of sight
/* do they notice you, with nothing in between? off: how far you are from where they look, in radians */
export const notices = (d, off, duck = false) => d < (duck ? 1.6 : 2.4) || d < (duck ? 9 : 16) && Math.abs(off) < 1.25;
/* not everybody has a phone in reach, or the nerve */
export const phones = seed => h1(seed % 99991, 4, 861) < .6;
export class Hunch {
  constructor() { this.at = null; this.n = 0; this.swept = new Set(); this.rounds = 0; }
  /* a new place is one worth going to again; a step to the side is not */
  put(u, v, l, t, seen) { const a = this.at; if (!a || a.l !== l || Math.hypot(a.u - u, a.v - v) > .8 || t - a.t > SURE) { this.n++; this.swept.clear(); } this.at = { u, v, l, t, seen, n: this.n }; }
  saw(u, v, l, t) { this.put(u, v, l, t, true); }
  /* a sound counts only when nobody has you in sight */
  heard(u, v, l, t) { if (this.at?.seen && t - this.at.t < SURE) return; if (this.at && !this.at.seen && t - this.at.t < .9) return; this.put(u, v, l, t, false); }
  sure(t) { return !!this.at?.seen && t - this.at.t < SURE; }
  /* the next room nobody has looked in: the nearest one first, and the other floor after this one. rooms: { x0, x1, z0, z1, t } by floor */
  next(floors, l, u, v, stand) {
    for (let go = 0; go < 2; go++) {
      let best = null, m = 1e9; floors.forEach((rooms, L) => rooms.forEach((r, i) => { if (r.t === 'corridor' || this.swept.has(L + '/' + i)) return; const d = Math.hypot((r.x0 + r.x1) / 2 - u, (r.z0 + r.z1) / 2 - v) + Math.abs(L - l) * 9; if (d < m) { m = d; best = [L, i, r]; } }));
      if (!best) { if (!this.swept.size) return null; this.swept.clear(); this.rounds++; continue; } const [L, i, r] = best; this.swept.add(L + '/' + i);
      for (const [a, b] of [[.5, .5], [.35, .6], [.65, .4], [.3, .3], [.7, .7], [.5, .2], [.5, .8]]) { const x = r.x0 + (r.x1 - r.x0) * a, z = r.z0 + (r.z1 - r.z0) * b; if (stand(L, x, z)) return [x, z, L]; }
    } return null;
  }
}
