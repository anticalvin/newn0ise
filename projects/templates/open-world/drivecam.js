// The view behind a car. It moves with the car, not after it, so it never stutters at speed; it takes the bumps of the road out and leaves the hills in; it looks a little into the bend, and along the slide when the tail is out;
// the lens opens as you go faster. Look around yourself and it waits before it comes back, and comes back gently. The sums are pure (tools/drivecam-test.mjs).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* where the view wants to turn: behind the car, half way round to where a sliding car is really going, and a little into the bend. c: { yaw, speed, lat, steer } */
export function behind(c) { const v = Math.abs(c.speed), slide = c.speed > 4 ? clamp(Math.atan2(c.lat || 0, c.speed) * .5, -.45, .45) : 0, bend = clamp((c.steer || 0) * .55, -.16, .16) * smooth(4, 16, v) * Math.sign(c.speed || 1); return c.yaw + Math.PI + slide + bend; }
/* how fast it turns there: lazily at a crawl, closely at speed */
export const pace = v => 1.4 + 2.4 * smooth(3, 24, v);
/* degrees the lens opens, from 40 km/h up */
export const lens = (v, push = 0) => 12 * smooth(11, 52, v) + 4 * push;
export const WAIT = 1.3;
export class DriveCam {
  constructor() { this.wait = 0; this.k = 1; this.open = 0; this.last = null; }
  /* turned by hand this frame? Then it is yours for a moment */
  yaw(cam, c, last, dt) {
    const v = Math.abs(c.speed); if (Math.abs(wrap(cam.yaw - last)) > 1e-4) { this.wait = WAIT; this.k = 0; return cam.yaw; } if ((this.wait -= dt) > 0 || v < 2) return cam.yaw; this.k = Math.min(1, this.k + dt * 1.4); return cam.yaw + wrap(behind(c) - cam.yaw) * (1 - Math.exp(-pace(v) * this.k * dt));
  }
  /* carry the point it looks at: with the car, the rest eased in. to: where that point belongs now (scene metres), x, z: the car in region metres */
  carry(t, to, x, z, dt, flying = false) {
    const L = this.last, dx = L ? x - L.x : 0, dz = L ? z - L.z : 0; if (L && Math.hypot(dx, dz) < 12) { t.x += dx; t.z += dz; } this.last = { x, z }; const k = 1 - Math.exp(-7 * dt), gap = Math.abs(to.y - t.y); t.x += (to.x - t.x) * k; t.z += (to.z - t.z) * k; t.y = gap > 8 ? to.y : t.y + (to.y - t.y) * (1 - Math.exp(-(flying ? 12 : 5.5 + gap * 9) * dt)); return t;
  }
  zoom(v, push, dt, still) { this.open += ((still ? 0 : lens(v, push)) - this.open) * (1 - Math.exp(-2.6 * dt)); return this.open; }
  leave() { this.last = null; this.wait = 0; }
}
