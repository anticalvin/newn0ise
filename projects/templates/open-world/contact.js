// Running into things on foot. A wall: the hands come up and the body gives. A person: shoulders knock, both of you lose a little balance, they look round, and at a run somebody can go over.
// Nobody walks through anybody.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const ROOM = .52;   // metres between two people's middles
/* two bodies closer than ROOM: how far to move you and them (metres along the line from them to you), and how fast you meet. `heavy`: they are standing or sitting and do not give way. */
export function part(dx, dz, vx, vz, heavy = false) {
  const d = Math.hypot(dx, dz); if (d >= ROOM) return null; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, gap = ROOM - d; return { nx, nz, me: gap * (heavy ? .8 : .55), them: gap * (heavy ? .2 : .45), force: Math.max(0, -(vx * nx + vz * nz)) };
}
export class Contact {
  constructor(world) { this.w = world; this.wall = null; this.met = new Map(); this.look = null; this.lookT = 0; }
  knock(dx, dz, force) { const m = this.w.a.character, y = this.w.walker.yaw; m?.push?.(dx * Math.cos(y) - dz * Math.sin(y), dx * Math.sin(y) + dz * Math.cos(y), force); }
  update(dt) {
    const w = this.w, p = w.walker, T = w.sim.time, B = p.bump, H = this.wall; if (H) { H.t += dt; if (H.t > H.dur) this.wall = null; }
    if (B) { this.knock(-B.x, -B.z, clamp(B.force * .34, .5, 2)); if (B.force > 2.4) { w.a.fx?.play?.('thud', clamp(B.force / 9, .2, .7)); if (B.force > 4) w.a.hap?.(); } if (B.force > 1.9 && w.brawl.weapon === 'fists') this.wall = { t: 0, dur: .3 + B.force * .06, x: p.x + B.x * .42, z: p.z + B.z * .42, y: p.y + 1.36, sx: -B.z, sz: B.x }; }
    if ((this.lookT -= dt) <= 0) { this.lookT = .3; this.look = null; let best = 6; for (const a of w.sim.actors.values()) { if (a.kind !== 'ped' || a.tier !== 'near') continue; const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz), t = wrap(Math.atan2(dx, dz) - p.yaw); if (d < best && Math.abs(t) < 1.5) { best = d; this.look = t; } } }
    if (p.m || p.swimming || w.home || w.driving) return; for (const [id, t] of this.met) if (t < T) this.met.delete(id);
    for (const a of w.sim.actors.values()) {
      if (a.kind !== 'ped' || a.tier !== 'near' || a.down > T || a.dead || a.gone) continue; const dx = p.x - a.x, dz = p.z - a.z; if (Math.abs(dx) > ROOM || Math.abs(dz) > ROOM || a.rig && (a.rig.fall || a.rig.state !== 'free') || Math.abs(w.actorFloor(a.x, a.z, a) - p.y) > 1.2) continue;
      const sit = !!a.still, q = part(dx, dz, p.vx, p.vz, sit); if (!q) continue; const r = w.resolve(p.x + q.nx * q.me, p.z + q.nz * q.me, .38, null); p.x = r.x; p.z = r.z;
      if (q.force > 0) { const keep = sit ? 1 : .55; p.vx += q.nx * q.force * keep; p.vz += q.nz * q.force * keep; p.speed = Math.hypot(p.vx, p.vz); } if (!sit) { a.ox = (a.ox || 0) - q.nx * q.them; a.oz = (a.oz || 0) - q.nz * q.them; }
      if (this.met.has(a.id)) { this.met.set(a.id, T + .8); continue; } this.met.set(a.id, T + .8); if (q.force < .5) continue;
      this.knock(q.nx, q.nz, clamp(q.force * .3, .3, 1.7)); w.a.fx?.play?.('thud', clamp(q.force / 14, .08, .5)); a.gawk = T + 1.6 + (a.seed % 10) * .12; a.face = Math.atan2(dx, dz); const f = q.force;
      if (sit) continue; a.vx = (a.vx || 0) - q.nx * f * .7; a.vz = (a.vz || 0) - q.nz * f * .7; if (a.rig) { const y = a.rig.yaw || 0, c = a.rig.character; c?.push?.(-q.nx * Math.cos(y) + q.nz * Math.sin(y), -q.nx * Math.sin(y) - q.nz * Math.cos(y), clamp(f * .45, .4, 2.6)); }
      if (f > 4.7) { w.brawl.hurt(a, { dmg: 2, push: f * .8, fell: .55, soft: true, by: 'bump', yaw: Math.atan2(-q.nx, -q.nz) }); a.panic = Math.min(a.panic || 0, T + 2.5); }
    }
  }
  /* palms against the wall you met, coming away as you turn */
  hands() { const h = this.wall; if (!h) return null; const k = h.t / h.dur, at = s => ({ x: h.x + h.sx * s, y: h.y, z: h.z + h.sz * s }); return { w: Math.min(1, k * 7) * (1 - k * k), R: at(.2), L: at(-.2) }; }
}
/* how much of the camera's arm is free of people, 0..1: somebody standing in it would fill the screen, so the view comes in past them. Never closer than `least` metres; the arm over their heads is fine */
export function past(ex, ey, ez, cx, cy, cz, people, least = 1.7) {
  const dx = cx - ex, dz = cz - ez, L = Math.hypot(dx, dz), D = Math.hypot(L, cy - ey); let g = 1; if (L < .6) return 1;
  for (const p of people) { const x = p.x - ex, z = p.z - ez, f = (x * dx + z * dz) / (L * L); if (f * L < .7 || f * L > L + .5) continue; if (Math.abs(x * dz - z * dx) / L > .46 || ey + (cy - ey) * Math.min(1, f) > p.y + 1.95) continue; g = Math.min(g, f - .62 / L); }
  return g >= 1 ? 1 : Math.max(Math.min(1, least / D), g);
}

/* No room behind you: how much further up the camera goes, so that it looks over your head and down the alley and not at the plaster. free(pitch): how long the boom can be at that pitch; was: how much it is raised now */
export const raised = (dist, up) => dist + (Math.min(dist, 1.8) - dist) * Math.min(1, up);
export function overhead(free, pitch, dist, was = 0) {
  if (pitch < -.12 || free(pitch) >= Math.min(dist, 1.9 + (was > .05 ? .5 : 0))) return 0; let best = .5, up = 0;
  for (const a of [.35, .6, .85, 1.1]) { const p = Math.min(1.25, Math.max(.1, pitch) + a), k = free(p) / raised(dist, p - pitch); if (k > .93) return p - pitch; if (k > best) { best = k; up = p - pitch; } } return up;
}
