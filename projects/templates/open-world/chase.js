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
/* a place to fight from: { x, z } where nothing reaches somebody who is down, and { px, pz } a step to the side of it from where they can shoot. low / clear: is the line to you blocked for somebody crouching / open for somebody standing? taken: spots others have */
export function postAt(x, z, px, pz, low, clear, free, taken = [], traverse = () => true) {
  const a0 = Math.atan2(x - px, z - pz); let b = null, bs = 1e9;
  for (let i = 0; i < 14; i++) for (const r of [0, 1.6, 3, 4.8, 7, 9.5]) {
    if (!r && i) continue; const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .449, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, d = Math.hypot(X - px, Z - pz), s = r + Math.abs(d - 13) * .15; if (s >= bs || d < 6 || d > 30 || taken.some(q => Math.hypot(q.x - X, q.z - Z) < 1.6) || !low(X, Z) || r && !free(X, Z)) continue;
    const ux = (Z - pz) / d, uz = -(X - px) / d; for (const k of [1.2, -1.2, 1.9, -1.9, 2.6, -2.6]) { const A = X + ux * k, B = Z + uz * k; if (!taken.some(q => Math.hypot(q.x - A, q.z - B) < 1.2 || Math.hypot(q.px - A, q.pz - B) < 1.2)
      && clear(A, B) && free(A, B) && traverse(X, Z, A, B)) { bs = s; b = { x: X, z: Z, px: A, pz: B }; break; } }
  }
  return b;
}
/* does a round from (ax, az) along (dx, dz), going as far as it goes, pass close enough to make somebody at (x, z) duck? */
export function near(ax, az, dx, dz, far, x, z, r = 1.7) { const L = Math.hypot(dx, dz) || 1, X = x - ax, Z = z - az, f = (X * dx + Z * dz) / L; return f > 1 && f < far + 1.5 && Math.abs(X * dz - Z * dx) / L < r; }
/* does a car (centre c, lengthways along yaw) stand between two people, close in front of the first? */
export function behind(c, x, z, px, pz) { const dx = px - x, dz = pz - z, L = Math.hypot(dx, dz) || 1, X = c.x - x, Z = c.z - z, f = (X * dx + Z * dz) / L; if (f < 1 || f > 3.6 || f > L - 2) return false; return Math.abs(X * dz - Z * dx) / L < .5 + 1.5 * Math.abs(Math.sin(c.yaw) * dz - Math.cos(c.yaw) * dx) / L; }

/* Which way to walk when something stands between here and there: the heading nearest to the one you want whose next few steps are free. m (kept by the walker) remembers the side they chose, so that nobody
   dithers in front of a wall, and how far they really came: whoever does not get on, whatever their legs do, turns further. blocked(x, z) -> is this spot solid. */
export function steer(m, x, z, a, T, blocked, look = 2.6) {
  if (T < (m.till || 0) && m.head !== undefined) return m.head;
  if (m.x === undefined || T - m.t > .7) { const got = m.x === undefined || T - m.t > 2 ? 9 : Math.hypot(x - m.x, z - m.z); m.bad = got < .5 ? Math.min(4, (m.bad || 0) + 1) : 0; if (m.bad === 3) m.side = -(m.side || 1); m.x = x; m.z = z; m.t = T; }
  const free = h => { const c = Math.cos(h), n = Math.sin(h); for (let r = .3; r <= look; r += .45) for (const q of r < 1 ? [0, .34, -.34] : [0]) if (blocked(x + n * r + c * q, z + c * r - n * q)) return false; return true; }; m.till = T + .18;
  if (!m.bad && free(a)) { if (T > (m.keep || 0)) m.side = 0; return m.head = a; }
  const s0 = m.side || (free(a + .6) ? 1 : free(a - .6) ? -1 : 1); for (const s of [s0, -s0]) for (let k = m.bad ? 2 : 1; k <= 6; k++) if (free(a + s * k * .42)) { m.side = s; m.keep = T + 1.6; return m.head = a + s * k * .42; }
  return m.head = a + s0 * 2.4;
}
