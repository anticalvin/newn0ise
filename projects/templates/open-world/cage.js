// Walls that only a falling body feels: the ropes of a ring, the walls of a room you are in. People on their feet have their own way of staying inside; somebody thrown is a loose body, and this is what stops it.
// Boxes are in region metres: { x, y, z (middle), hx, hy, hz, yaw }. Rebuilt when the frame moves, gone when cleared.
export const BODIES = 4, CAGE = (8 << 16) | BODIES;   // fall.js puts the parts of a body in group 4; phys.js leaves group 8 out of walking and of the ground under your feet
/* four walls round a rectangle, thick outward, so that nothing gets past them in one step */
export function round(cx, cz, yaw, hw, hd, y0, y1, thick = .6) {
  const s = Math.sin(yaw), c = Math.cos(yaw), y = (y0 + y1) / 2, hy = (y1 - y0) / 2, at = (u, v, hx, hz) => ({ x: cx + c * u + s * v, y, z: cz - s * u + c * v, hx, hy, hz, yaw });
  return [at(hw + thick, 0, thick, hd + thick * 2), at(-hw - thick, 0, thick, hd + thick * 2), at(0, hd + thick, hw + thick * 2, thick), at(0, -hd - thick, hw + thick * 2, thick)];
}
export class Cage {
  constructor(world) { this.w = world; this.list = null; this.cols = []; this.key = ''; }
  set(list) { this.clear(); this.list = list; this.sync(); }
  sync() {
    const w = this.w, P = w.a.phys; if (!this.list || !P?.ready || !P.world) return; const o = w.origin, key = o.x + ',' + o.z; if (key === this.key && this.of === P.world) return; this.drop(); this.key = key; this.of = P.world;
    for (const b of this.list) this.cols.push(P.world.createCollider(P.R.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x - o.x, b.y, b.z - o.z).setRotation({ x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }).setFriction(.5).setRestitution(.12).setCollisionGroups(CAGE)));
  }
  drop() { const P = this.w.a.phys; if (P?.world && P.world === this.of) for (const c of this.cols) try { P.world.removeCollider(c, false); } catch { /* the world was rebuilt */ } this.cols = []; this.key = ''; }
  clear() { this.drop(); this.list = null; }
}
