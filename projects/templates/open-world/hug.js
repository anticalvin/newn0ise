// Taking cover. One press beside a wall, a car or a container and you are up against it: behind something low you stay down, behind something high you stand with your back to it. The stick moves you along it.
// Aim and you come out, over the top or round the nearest end; let go of aim and you slip back to where you were. Run, jump, press again or walk away from it and you leave.
// The geometry is pure and tested in node; Hug puts it on the walker.
import { toHome, toWorld } from './homeplan.js';

export const REACH = 1.5, OFF = .44, LOW = 1.42, MIN = .7, OUT = .62;
/* the sides of a solid box { c, h, q } as lines on the ground, and how high it comes above y; null when it is too low, or over your head */
export function sides(b, y) {
  const top = b.c[1] + b.h[1] - y; if (top < MIN || b.c[1] - b.h[1] > y + .55) return []; const a = 2 * Math.atan2(b.q[1], b.q[3]), c = Math.cos(a), s = Math.sin(a), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = i * b.h[0], v = j * b.h[2]; return [b.c[0] + u * c + v * s, b.c[2] - u * s + v * c]; }); return P.map((p, i) => ({ a: p, b: P[(i + 1) % 4], top }));
}
export const ring = (pts, top = 9) => { const o = []; for (let i = 0; i < pts.length; i += 2) { const j = (i + 2) % pts.length; o.push({ a: [pts[i], pts[i + 1]], b: [pts[j], pts[j + 1]], top }); } return o; };
/* the nearest side to you: where you would stand (x, z), which way is away from it (nx, nz), and its height. keep: only one that looks the same way as the one you are on */
export function nearest(lines, x, z, max = REACH, keep = null) {
  let best = null, bd = max; for (const l of lines) { const dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], L = Math.hypot(dx, dz); if (L < .35) continue; const t = Math.max(0, Math.min(1, ((x - l.a[0]) * dx + (z - l.a[1]) * dz) / L / L)), px = l.a[0] + dx * t, pz = l.a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (d >= bd) continue; let nx = -dz / L, nz = dx / L; if ((x - px) * nx + (z - pz) * nz < 0) { nx = -nx; nz = -nz; } if ((x - px) * nx + (z - pz) * nz < d * .75 || keep && nx * keep.nx + nz * keep.nz < .8) continue; bd = d; best = { x: px + nx * OFF, z: pz + nz * OFF, nx, nz, top: l.top, low: l.top < LOW, d }; } return best;
}
/* the nearer end of what you stand behind, and the place beside it to shoot from: { x, z, side, s } or null. solid(x, z): is there something there that hides you; free(x, z): can you stand there */
export function end(at, solid, free, far = 1.9) { const tx = at.nz, tz = -at.nx; for (let s = .1; s <= far; s += .15) for (const side of [1, -1]) { const x = at.x + tx * side * s, z = at.z + tz * side * s; if (solid(x - at.nx * (OFF + .16), z - at.nz * (OFF + .16))) continue; const X = x + tx * side * OUT, Z = z + tz * side * OUT; if (free(X, Z)) return { x: X, z: Z, side, s }; } return null; }

export class Hug {
  constructor(world) { this.w = world; this.on = null; this.out = 0; this.pull = 0; this.stats = { taken: 0, leaned: 0 }; }
  lines(x, z, y) {
    const w = this.w, H = w.home; if (H?.visit) { const P = H.plans[w.indoors.L], [u, v] = toHome(H, x, z), o = []; for (const [a, b, h, d, f] of P.solid) { if (Math.abs(a - u) > h + 2.4 || Math.abs(b - v) > d + 2.4) continue; const T = f && [...P.things, ...P.isles].find(q => Math.abs(q.x - a) < .05 && Math.abs(q.z - b) < .05), top = f ? T?.h ?? 1 : 3; if (top < MIN) continue; const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = toWorld(H, a + i * h, b + j * d); return [p.x, p.z]; }); C.forEach((p, i) => o.push({ a: p, b: C[(i + 1) % 4], top })); } return o; }
    if (H) return []; const o = []; for (const r of w.bi.near(x, z, 2)) if (x > r.x0 - 3 && x < r.x1 + 3 && z > r.z0 - 3 && z < r.z1 + 3) o.push(...ring(r.pts)); for (const b of [...(w.stage?.boxes(x, z, 4) || []), ...(w.clutter?.boxes(x, z, 4) || [])]) if (!b.gone) o.push(...sides(b, y)); const c = w.car; if (c?.root?.visible && Math.hypot(c.x - x, c.z - z) < 6) { const a = c.yaw / 2; o.push(...sides({ c: [c.x, c.y + .7, c.z], h: [.92, .72, 2.2], q: [0, Math.sin(a), 0, Math.cos(a)] }, y)); } return o;
  }
  solid(x, z, y) { const w = this.w, H = w.home; if (H?.visit) { const [u, v] = toHome(H, x, z); return H.plans[w.indoors.L].solid.some(q => Math.abs(q[0] - u) < q[2] && Math.abs(q[1] - v) < q[3]); } if (w.bi.inside(x, z)) return true; for (const b of this.near) { const a = 2 * Math.atan2(b.q[1], b.q[3]), c = Math.cos(a), s = Math.sin(a), X = x - b.c[0], Z = z - b.c[2]; if (Math.abs(X * c - Z * s) < b.h[0] && Math.abs(X * s + Z * c) < b.h[2] && b.c[1] + b.h[1] - y > MIN && b.c[1] - b.h[1] < y + .6) return true; } return false; }
  free(x, z, y) { for (const [a, b] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) if (this.solid(x + a, z + b, y)) return false; return this.w.home || Math.abs(this.w.groundAt(x, z, y) - y) < .6; }
  boxes(x, z) { const w = this.w; this.near = w.home ? [] : [...(w.stage?.boxes(x, z, 5) || []), ...(w.clutter?.boxes(x, z, 5) || [])].filter(b => !b.gone); }
  can() { const w = this.w, me = w.walker; return !w.driving && !w.god && !w.tour?.mode && !w.launch?.root?.visible && me.onGround && !me.c && !me.m && !me.swimming && !w.sitting?.on && !w.ko?.down && !w.knocked && (!w.home || w.home.visit); }
  /* the button. True when it did something */
  toggle() {
    if (this.on) { this.leave(); return true; } const w = this.w, me = w.walker; if (!this.can()) return false; const at = nearest(this.lines(me.x, me.z, me.y), me.x, me.z); if (!at) return false; this.on = at; this.out = 0; this.pull = 0; this.peek = null; me.duck = at.low; this.stats.taken++; w.a.fx?.play?.('step', .5); w.a.hap?.(); if (!this.told) { this.told = true; const L = w.a.input?.pad?.active; w.say(L ? 'In cover. Hold aim to lean out, let go to come back' : 'In cover. Hold right click to lean out, Z to leave', 4200); } return true;
  }
  leave() { if (!this.on) return; if (this.on.low) this.w.walker.duck = false; this.on = null; this.peek = null; this.out = 0; }
  /* which way the body looks while it is on the wall, or null to leave that to the gun */
  get face() { const c = this.on; return c && !this.w.brawl.aiming && this.out < .25 ? Math.atan2(c.nx, c.nz) : null; }
  /* takes the way you push, gives back the way you go */
  step(dt, mx, mz, inp) {
    const c = this.on, w = this.w, me = w.walker; if (!c) return null; if (!this.can() || inp.run || inp.jump || !w.brawl.gunOut && w.brawl.weapon !== 'fists' && w.brawl.aiming) { this.leave(); return null; } const m = Math.hypot(mx, mz), away = m > .3 ? (mx * c.nx + mz * c.nz) / m : 0; this.boxes(me.x, me.z);
    if (w.brawl.aiming) { if (!this.peek) { const e = c.low ? null : end(c, (x, z) => this.solid(x, z, me.y), (x, z) => this.free(x, z, me.y)); this.peek = e || { x: c.x, z: c.z }; this.stats.leaned++; } this.out += (1 - this.out) * (1 - Math.exp(-11 * dt)); me.duck = false; const k = 1 - Math.exp(-11 * dt); me.x += (this.peek.x - me.x) * k; me.z += (this.peek.z - me.z) * k; return { x: 0, z: 0 }; }
    if (this.peek || this.out > .02) { this.peek = null; this.out *= Math.exp(-11 * dt); me.duck = c.low; const k = 1 - Math.exp(-11 * dt); me.x += (c.x - me.x) * k; me.z += (c.z - me.z) * k; if (this.out > .12) return { x: 0, z: 0 }; this.out = 0; }
    this.pull = away > .72 ? this.pull + dt : 0; if (this.pull > .22) { this.leave(); return null; } const tx = c.nz, tz = -c.nx, along = m > .15 ? mx * tx + mz * tz : 0;
    /* along the wall, and on to the next piece of it; at an end you stop */
    if (Math.abs(along) > .12) { const s = Math.sign(along), n = nearest(this.lines(me.x + tx * s * .3, me.z + tz * s * .3, me.y), me.x + tx * s * .3, me.z + tz * s * .3, 1.1, c); if (n && n.d < OFF + .3) { n.x -= tx * s * .3; n.z -= tz * s * .3; Object.assign(c, n); me.duck = c.low; } else { const k = 1 - Math.exp(-10 * dt); me.x += (c.x - me.x) * k; me.z += (c.z - me.z) * k; return { x: 0, z: 0 }; } }
    else { const n = nearest(this.lines(me.x, me.z, me.y), me.x, me.z, 1.2, c); if (!n) { this.leave(); return null; } Object.assign(c, n); }
    const k = 1 - Math.exp(-12 * dt), off = (c.x - me.x) * c.nx + (c.z - me.z) * c.nz; me.x += c.nx * off * k; me.z += c.nz * off * k; return { x: tx * along * .8, z: tz * along * .8 };
  }
}
