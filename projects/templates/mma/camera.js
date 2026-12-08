// Cage-side camera. It sits outside the cage on the side the fighters present to it, perpendicular to the line between them, and follows that line round as they
// circle. The angle is critically damped and rate-limited, so it never flips or snaps; when they clinch (almost zero separation) the line is undefined and the
// angle simply holds. Distance follows the fighters' separation and the aspect, so both stay in frame on a phone held upright.
const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class CageCamera {
  constructor(camera) { this.cam = camera; this.ang = Math.PI / 2; this.angV = 0; this.dist = 6.5; this.distV = 0; this.tx = 0; this.tz = 0; this.shake = 0; this.t = 0; this.kick = 0; this.side = -1; this.lastAngStep = 0; this.maxRate = 1.3; this.snapped = false; }
  // a, b: fighters {x,z} (render positions). aspect: viewport w/h. dt in seconds.
  update(a, b, aspect, dt, o = {}) {
    dt = Math.min(dt, 0.1); const dx = b.x - a.x, dz = b.z - a.z, sep = Math.hypot(dx, dz), cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
    let want = this.ang; if (sep > 0.35) { const px = dz / sep * this.side, pz = -dx / sep * this.side; want = Math.atan2(px, pz); }
    if (o.fixedAngle != null) want = o.fixedAngle;
    // framing: horizontal half-fov at this aspect, both fighters plus a margin must fit
    const vfov = this.cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vfov / 2) * aspect), need = Math.max(5.4, (sep + 2.1) / 2 / Math.tan(hf / 2));
    if (!this.snapped) { this.ang = want; this.dist = need; this.tx = cx; this.tz = cz; this.snapped = true; }
    const da = wrap(want - this.ang);
    // simple, robust form: move toward the target by a damped fraction, then clamp the per-frame angular speed
    const frac = 1 - Math.exp(-4.2 * dt); let inc = da * frac; inc = clamp(inc, -this.maxRate * dt, this.maxRate * dt); this.ang = wrap(this.ang + inc); this.lastAngStep = inc;
    this.dist += (need - this.dist) * (1 - Math.exp(-3.2 * dt)); this.tx += (cx - this.tx) * (1 - Math.exp(-6 * dt)); this.tz += (cz - this.tz) * (1 - Math.exp(-6 * dt));
    this.t += dt; this.shake = Math.max(0, this.shake - dt * 3.2); this.kick = Math.max(0, this.kick - dt * 5);
    const sh = this.shake * this.shake, nx = Math.sin(this.t * 61) * sh * 0.05, ny = Math.sin(this.t * 73 + 1) * sh * 0.04, k = this.kick * 0.1;
    const R = this.dist - k, y = 2.0 + (o.floorY || 0.25), cam = this.cam;
    cam.position.set(this.tx + Math.sin(this.ang) * R + nx, y + ny, this.tz + Math.cos(this.ang) * R); cam.lookAt(this.tx, 0.95 + (o.floorY || 0.25), this.tz); cam.updateMatrixWorld();
    return this;
  }
  hit(power = 1, guarded = false) { this.shake = Math.min(1, this.shake + (guarded ? 0.18 : 0.45) * power); this.kick = Math.min(1, this.kick + (guarded ? 0.2 : 0.6)); }
  get right() { return { x: Math.cos(this.ang), z: -Math.sin(this.ang) }; }          // world vector pointing screen-right
  get forward() { return { x: -Math.sin(this.ang), z: -Math.cos(this.ang) }; }        // world vector pointing into the screen
}
