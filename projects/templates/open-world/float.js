// How a hull sits, rides and slams. Pure numbers: node can test it. Every hull is a spring on the water under four points of it, stiff for a jet ski and slow for a trawler, and nothing holds it down when the sea drops away.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* the hull at the waterline: half beam, bow, stern, how full the bow is, height of its widest line, half height, both ends pointed; then how far it sits above its drawn waterline */
export const SHAPE = { launch: [1.05, 3.3, 2.85, 2.4, .42, .7, 0, .13], jetski: [.56, 1.6, 1.45, 3, .32, .46, 0, .1], kayak: [.34, 2.3, 2.3, 2.4, .2, .28, 1, .05], yacht: [1.72, 5.6, 5.05, 2.2, .95, 1.65, 0, 0], cruiser: [2.35, 7.6, 6.5, 2.9, 1.5, 2.15, 0, 0], trawler: [2.25, 7, 6.7, 3, 1.6, 2.4, 0, 0] };
/* s: { y, vy, pitch, vp, roll, vr, last }. H(x,z): the water. Returns how hard it slammed, or 0. pitch is nose down positive, roll lifts the hull's own +x side. */
export function bob(s, id, c, dt, x, z, yaw, speed, lean, H) {
  const [b, f, a, , , , , sit] = SHAPE[id] || SHAPE.launch, u = Math.sin(yaw), v = Math.cos(yaw), L = (f + a) * .34, B = b * .8, F = H(x + u * L, z + v * L), A = H(x - u * L, z - v * L), M = H(x, z), R = H(x + v * B, z - u * B), Q = H(x - v * B, z + u * B);
  const fast = clamp(speed / c.vmax, 0, 1), skim = c.sail || c.len > 9 || c.paddle ? 0 : clamp((fast - .28) / .4, 0, 1), want = (F + A + M * 2 + R + Q) / 6 + sit + skim * .16; if (!Number.isFinite(s.y)) Object.assign(s, { y: want, vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, last: want });
  const w = 13 / Math.sqrt(c.len), rise = clamp((want - s.last) / Math.max(dt, .004), -9, 9), deep = .2 + c.len * .028; s.last = want; let hit = 0; const was = s.air; s.air = s.y > want + .12 + c.len * .01;
  if (s.air) s.vy -= 9.81 * dt; else { if (was && s.vy - rise < -1.6) hit = rise - s.vy; s.vy += ((want - s.y) * w * w - 1.5 * w * (s.vy - rise * .8)) * dt; }
  s.y += s.vy * dt; if (s.y < want - deep) { s.y = want - deep; s.vy = Math.max(s.vy, rise * .9); }
  const hump = skim || !(c.sail || c.len > 9) ? Math.exp(-(((fast - .3) / .2) ** 2)) * .11 + fast * .035 : 0, tp = s.air ? s.pitch + .25 * dt * 8 : Math.atan2(A - F, 2 * L) * c.ride * .8 - hump * (c.paddle ? 0 : 1), tr = (s.air ? 0 : Math.atan2(R - Q, 2 * B) * clamp(3 / c.len, .25, .8)) + lean;
  s.vp += ((clamp(tp, -.42, .3) - s.pitch) * w * w * .8 - 1.5 * w * s.vp) * dt; s.pitch += s.vp * dt; s.vr += ((clamp(tr, -.6, .6) - s.roll) * w * w - 1.3 * w * s.vr) * dt; s.roll += s.vr * dt; return hit;
}
/* Holding your breath. s: { dive, air }. ask: 1 down, -1 up, 0 drift. room: metres of water you can go down. Returns true when you ran out and must come up. */
export function dive(s, dt, ask, room, moving = false) {
  s.dive ||= 0; s.air ??= 1; if (s.air <= 0) s.gasp = true; if (s.gasp) { ask = -1; if (s.dive < .1 && s.air > .25) s.gasp = false; }
  const v = ask > 0 ? 1.5 : ask < 0 ? -(s.gasp ? 2.4 : 1.7) : s.dive > .5 && !moving ? -.25 : s.dive > .5 ? 0 : -1; s.dv = (s.dv || 0) + (v - (s.dv || 0)) * Math.min(1, dt * 4); s.dive = clamp(s.dive + s.dv * dt, 0, Math.max(0, Math.min(9, room))); if (!s.dive && s.dv < 0) s.dv = 0;
  s.air = clamp(s.air + (s.dive > .35 ? -dt / (moving ? 26 : 38) : dt / 3), 0, 1); return !!s.gasp;
}
