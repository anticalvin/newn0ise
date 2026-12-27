// What stops a body that is falling or lying: the walls of the houses round it, parked and standing cars, and everything solid on the street. On their feet people have rig.walls(); somebody thrown by a shot or a car
// is thirteen loose parts, and without these an arm goes through the wall, or a whole person through a door. Only falling bodies feel them (the groups of cage.js), and they are there only while somebody is down.
import { CAGE } from './cage.js';
const REACH = 5, THICK = .7;
/* the walls of one building near a place, each a slab with its outer face on the wall: { x, y, z, hx, hy, hz, yaw } in region metres. pts: [x, z, ...] */
export function wallSlabs(pts, x, z, y0, y1, reach = REACH) {
  const n = pts.length / 2, out = []; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += pts[i * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[i * 2 + 1]; } const side = A > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[j * 2] - ax, dz = pts[j * 2 + 1] - az, L = Math.hypot(dx, dz); if (L < .05) continue; const u = ((x - ax) * dx + (z - az) * dz) / L, t = Math.max(0, Math.min(L, u)); if (Math.hypot(ax + dx * t / L - x, az + dz * t / L - z) > reach) continue;
    const a = Math.max(0, u - reach), b = Math.min(L, u + reach), m = (a + b) / 2, nx = side * dz / L, nz = -side * dx / L;   /* outward */
    out.push({ x: ax + dx * m / L - nx * THICK / 2, y: (y0 + y1) / 2, z: az + dz * m / L - nz * THICK / 2, hx: (b - a) / 2, hy: (y1 - y0) / 2, hz: THICK / 2, yaw: Math.atan2(-dz, dx) });
  } return out;
}
export class Solids {
  constructor(world) { this.w = world; this.map = new Map(); this.t = 0; this.at = ''; }
  get size() { return this.map.size; }
  update() {
    const w = this.w, P = w.a.phys; if (!P?.ready || !P.world) return; const falls = P.falls, o = w.origin, at = o.x + ',' + o.z; if (this.of !== P.world || this.at !== at) { this.clear(); this.of = P.world; this.at = at; }
    if (!falls.size) { if (this.map.size) this.clear(); this.t = 0; return; } let k = ''; for (const ac of falls) { const p = ac.fall.rig.parts.pelvis.translation(); k += Math.round(p.x / 1.5) + ',' + Math.round(p.z / 1.5) + ';'; } if (k === this.key && w.frameN < this.t) return; this.key = k; this.t = w.frameN + 20;
    const want = new Map(); for (const ac of falls) this.round(ac, want);
    for (const [q, c] of this.map) if (!want.has(q)) { try { P.world.removeCollider(c, false); } catch { /* the world was rebuilt */ } this.map.delete(q); }
    for (const [q, b] of want) if (!this.map.has(q)) this.map.set(q, P.world.createCollider(P.R.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x - o.x, b.y, b.z - o.z).setRotation(b.q || { x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }).setFriction(.6).setRestitution(.05).setCollisionGroups(CAGE)));
  }
  round(ac, want) {
    const w = this.w, o = w.origin, p = ac.fall.rig.parts.pelvis.translation(), x = p.x + o.x, z = p.z + o.z; if (ac.housed || ac.isPlayer && w.home) return;   /* rooms have walls of their own (indoors.js) */
    const inn = w.bi.inside(x, z), box = b => { if (b.gone || Math.hypot(b.h[0], b.h[2]) < .06 || b.c[1] + b.h[1] < p.y - 1.5) return; const g = v => Math.round(v * 20); want.set('b' + g(b.c[0]) + ',' + g(b.c[1]) + ',' + g(b.c[2]) + ',' + g(b.h[0]) + ',' + g(b.q[1] * 4), { x: b.c[0], y: b.c[1], z: b.c[2], hx: Math.max(.04, b.h[0]), hy: Math.max(.04, b.h[1]), hz: Math.max(.04, b.h[2]), q: { x: b.q[0], y: b.q[1], z: b.q[2], w: b.q[3] } }); };
    for (const rec of w.bi.near(x, z, REACH)) { if (rec === inn || x < rec.x0 - REACH || x > rec.x1 + REACH || z < rec.z0 - REACH || z > rec.z1 + REACH || rec.top < p.y - .5 || rec.low < p.y - .5 || w.storeActive && rec.id === w.store?.id) continue; const y = p.y - 2; wallSlabs(rec.pts, x, z, y, Math.min(rec.top, y + 8)).forEach((b, i) => want.set('w' + rec.id + '_' + i + '_' + Math.round(b.x) + '_' + Math.round(b.z) + '_' + Math.round(b.hx * 2) + '_' + Math.round(y), b)); }
    for (const b of w.life.boxes(x, z)) box(b); for (const b of w.life.cars(x, z)) box(b); for (const b of w.shopWalls?.(x, z, REACH) || []) box(b);
  }
  clear() { const P = this.w.a.phys; if (P?.world && P.world === this.of) for (const c of this.map.values()) try { P.world.removeCollider(c, false); } catch { /* the world was rebuilt */ } this.map.clear(); this.key = ''; }
}
/* every part of a fallen body stays on top of the ground under it, not only its middle. floor(x, z) in scene metres; how: metres of flesh below the middle of each part */
const THICKNESS = { pelvis: .1, torso: .11, head: .09 };
export function above(parts, floor) {
  const p = parts.pelvis.translation(), f = floor(p.x, p.z), whole = Number.isFinite(f) ? f + THICKNESS.pelvis - p.y : 0; let n = 0;
  if (whole > .25) for (const b of Object.values(parts)) { const t = b.translation(), v = b.linvel(); b.setTranslation({ x: t.x, y: t.y + whole, z: t.z }, true); if (v.y < 0) b.setLinvel({ x: v.x, y: 0, z: v.z }, true); n++; }
  for (const [k, b] of Object.entries(parts)) { const t = b.translation(), g = floor(t.x, t.z), up = Number.isFinite(g) ? g + (THICKNESS[k] || .055) - t.y : 0; if (up < .004 || up > 1.4) continue; const v = b.linvel(); b.setTranslation({ x: t.x, y: t.y + up, z: t.z }, up > .02); if (v.y < 0) b.setLinvel({ x: v.x * .92, y: 0, z: v.z * .92 }, up > .02); n++; }
  return n;
}
