// How somebody on foot keeps after you: they go the way you went, not at the wall you went round. Every couple of steps you leave a mark; whoever is after you runs to the newest one they have a clear way to.
// Trail, part() and hideOut() are pure, so node can test them.
export const STEP = 1.4, KEEP = 70;
export class Trail {
  constructor() { this.l = []; }
  drop(x, z, T) { const a = this.l.at(-1); if (a) { const d = Math.hypot(a.x - x, a.z - z); if (d < STEP) return; if (d > 14) this.l.length = 0; } this.l.push({ x, z, T }); if (this.l.length > KEEP) this.l.shift(); }   /* a jump of more than a dozen metres is a car or a door, not a path */
  clear() { this.l.length = 0; }
  /* where to run from here: the newest mark with a clear way to it; failing that, the nearest */
  next(x, z, open) { let near = null, nd = 1e9; for (let i = this.l.length - 1, n = 0; i >= 0; i--) { const p = this.l[i], d = Math.hypot(p.x - x, p.z - z); if (d < nd) { nd = d; near = p; } if (d > 40 || d < .5 || n > 22) continue; n++; if (open(p.x, p.z)) return p; } return nd < 40 && nd > .5 ? near : null; }
}
/* who does what when several come at once: the first holds and shoots, the next goes round one side, the next round the other */
export const part = i => i % 3 === 0 ? { role: 'hold', side: 0 } : { role: 'flank', side: i % 3 === 1 ? 1 : -1 };
/* where somebody going round wants to be: off to one side of you, a third of a circle away from the one who holds */
export function flankAt(px, pz, nx, nz, side, r) { const a = side * 1.15, c = Math.cos(a), s = Math.sin(a), x = -nx, z = -nz; return { x: px + (x * c - z * s) * r, z: pz + (x * s + z * c) * r }; }
/* somewhere close that a shot from (px, pz) does not reach. low(x, z): is the line at chest height blocked there? free(x, z): can they stand there? */
export function hideOut(x, z, px, pz, low, free) { const a0 = Math.atan2(x - px, z - pz); let b = null, bs = 1e9; for (let i = 0; i < 12; i++) for (const r of [2, 3.6, 5.4]) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .52, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, s = r + Math.abs(Math.hypot(X - px, Z - pz) - 12) * .1; if (s < bs && free(X, Z) && low(X, Z)) { bs = s; b = { x: X, z: Z }; } } return b; }
