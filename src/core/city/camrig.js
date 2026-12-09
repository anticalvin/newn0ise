// Third-person camera rig (gate 03, foundation). Pure maths, no three.js: you give it the character pivot, the look yaw/pitch and a `cast(from, to, radius)` that returns the fraction 0..1 of the
// segment travelled before it hits something (1 = clear). It gives back the camera position and the point to look at.
// Rules: the camera is never inside geometry (it is pulled in the same frame it would clip, and eased back out slowly); distance depends on context (explore, aim, indoor, sprint);
// the shoulder switch and the explore/aim blend are springs, so nothing jumps; yaw/pitch are the player's own, never fought by the rig.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const spring = (s, target, k, dt) => { const w = Math.sqrt(k); s.v += (target - s.x) * k * dt; s.v *= Math.exp(-2 * w * 0.9 * dt); s.x += s.v * dt; return s.x; };   // critically-ish damped, framerate independent enough for dt <= 1/30

export const CAM = { dist: 3.4, aimDist: 1.9, indoorScale: 0.55, sprintExtra: 0.5, shoulder: 0.55, aimShoulder: 0.7, height: 1.55, aimHeight: 1.5, radius: 0.22, minDist: 0.05, fadeBelow: 0.6, pullOut: 3.0, pitchMin: -1.2, pitchMax: 1.3 };

export class CamRig {
  constructor(cfg = {}) {
    this.c = { ...CAM, ...cfg }; this.shoulderSide = 1; this.sh = { x: this.c.shoulder, v: 0 }; this.aimS = { x: 0, v: 0 }; this.distS = { x: this.c.dist, v: 0 }; this.indoorS = { x: 0, v: 0 }; this.sprintS = { x: 0, v: 0 }; this.clearDist = this.c.dist; this.sideNow = this.c.shoulder;
    this.pos = [0, 0, 0]; this.look = [0, 0, 0]; this.stats = { pulledIn: 0, frames: 0 };
  }
  switchShoulder() { this.shoulderSide *= -1; }
  /* in: {pivot:[x,y,z] feet position, yaw, pitch, aim:boolean, indoor:boolean, sprint:boolean}  */
  update(dt, { pivot, yaw, pitch, aim = false, indoor = false, sprint = false }, cast) {
    const c = this.c, p = clamp(pitch, c.pitchMin, c.pitchMax);
    const a = spring(this.aimS, aim ? 1 : 0, 90, dt), ind = spring(this.indoorS, indoor ? 1 : 0, 40, dt);
    const sp = spring(this.sprintS, sprint ? 1 : 0, 25, dt), wantDist = lerp(c.dist + sp * c.sprintExtra, c.aimDist, a) * lerp(1, c.indoorScale, ind);
    const wantSide = this.shoulderSide * lerp(c.shoulder, c.aimShoulder, a); spring(this.sh, wantSide, 60, dt);
    const h = lerp(c.height, c.aimHeight, a), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;   // forward and right (y up, yaw 0 faces +z)
    const piv = [pivot[0], pivot[1] + h, pivot[2]];
    // the shoulder offset is applied to the pivot first, with its own cast, so the camera never sits behind a wall beside the head
    const sideT = cast(piv, [piv[0] + rx * this.sh.x, piv[1], piv[2] + rz * this.sh.x], c.radius), sideWant = this.sh.x * clamp(sideT, 0, 1);
    let sidePulled = false; if (Math.abs(sideWant) < Math.abs(this.sideNow) - 1e-9) { this.sideNow = sideWant; sidePulled = true; } else this.sideNow += clamp(sideWant - this.sideNow, -c.pullOut * dt, c.pullOut * dt);   // in at once, out slowly
    const side = Math.abs(this.sideNow) > Math.abs(sideWant) ? sideWant : this.sideNow;
    const origin = [piv[0] + rx * side, piv[1], piv[2] + rz * side];
    const cp = Math.cos(p), dir = [-fx * cp, Math.sin(p), -fz * cp];   // from the head toward the camera: behind and (for positive pitch = looking down) above
    const want = [origin[0] + dir[0] * wantDist, origin[1] + dir[1] * wantDist, origin[2] + dir[2] * wantDist];
    const t = clamp(cast(origin, want, c.radius), 0, 1), hitDist = Math.max(c.minDist, t * wantDist);
    // pull in immediately; ease back out so a passing pole does not make the camera pump
    if (hitDist < this.clearDist) { this.clearDist = hitDist; this.stats.pulledIn++; } else this.clearDist = Math.min(hitDist, this.clearDist + c.pullOut * dt);
    this.clearDist = Math.min(this.clearDist, hitDist);
    const dist = Math.min(wantDist, this.clearDist); this.distS.x = dist;
    this.pos = [origin[0] + dir[0] * dist, origin[1] + dir[1] * dist, origin[2] + dir[2] * dist];
    // look at a point ahead of the head, so aiming looks where the character looks
    const ahead = lerp(4, 12, a); this.look = [origin[0] - dir[0] * ahead, origin[1] - dir[1] * ahead, origin[2] - dir[2] * ahead];
    this.stats.frames++; return { pos: this.pos, look: this.look, dist, aim: a, pulled: dist < wantDist - 1e-6 || sidePulled, hideBody: dist < c.fadeBelow };   // hideBody: the camera is almost in the head, fade the character out instead of clipping into it
  }
}
