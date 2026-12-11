// Outrun protection (pure). If you move faster than sectors can load, the game must never let you fall into the void. Three layers:
//  1. Speed: extra drag when the sector you are heading into is not ready (stronger the more of the path ahead is unloaded). Subtle: it only bites above `soft` m/s.
//  2. Safe floor: while the sector under you (or the one you are about to cross) is not ready, a collision floor is held at the last known good ground height.
//  3. Void rescue: if you are below the lowest ground by `voidDepth` anyway, return the last safe position.
// `ready(x, z)` says whether the ground there is built; `ground(x, z)` is the terrain height (the terrain function is always available, so the floor can follow it).
export class OutrunGuard {
  constructor({ ready, ground, soft = 28, hard = 70, maxDrag = 2.6, look = [0.4, 0.9, 1.6], voidDepth = 25, spawn = null } = {}) {
    this.ready = ready; this.ground = ground; this.soft = soft; this.hard = hard; this.maxDrag = maxDrag; this.look = look; this.voidDepth = voidDepth;
    this.safe = spawn ? { x: spawn[0], y: spawn[1], z: spawn[2] } : null; this.floorY = null; this.drag = 0; this.enabled = true; this.rescues = 0; this.floorFrames = 0; this.heldFrames = 0; this.lastRescue = -1e9;
  }
  // p = {x,y,z}, v = {x,z}; returns {drag, floorY|null, rescue|null}
  update(p, v, t = 0) {
    if (!this.enabled) return { drag: 0, floorY: null, rescue: null };
    const sp = Math.hypot(v.x, v.z), here = this.ready(p.x, p.z), g = this.ground(p.x, p.z); let notReady = 0;
    for (const s of this.look) if (!this.ready(p.x + v.x * s, p.z + v.z * s)) notReady++;
    this.drag = sp > this.soft && notReady ? Math.min(this.maxDrag, (notReady / this.look.length) * this.maxDrag * Math.min(1, (sp - this.soft) / (this.hard - this.soft))) : 0;
    const needFloor = !here || (notReady > 0 && sp > this.soft * 0.5); let floorY = null;
    if (needFloor) { floorY = Math.max(g, this.floorY ?? -Infinity); if (p.y >= g - 1) floorY = g; this.floorY = floorY; this.floorFrames++; } else this.floorY = null;
    if (here && p.y > g - 2 && p.y < g + 40) this.safe = { x: p.x, y: Math.max(p.y, g + 0.2), z: p.z };
    let rescue = null;
    if (p.y < g - this.voidDepth || !Number.isFinite(p.y)) { if (t - this.lastRescue > 0.5) { this.rescues++; this.lastRescue = t; rescue = this.safe ? { ...this.safe, y: Math.max(this.safe.y, g + 0.2) } : { x: p.x, y: g + 1, z: p.z }; } }
    if (floorY !== null) this.heldFrames++; return { drag: this.drag, floorY, rescue };
  }
}
