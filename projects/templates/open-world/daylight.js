// How bright the day feels. Three things a camera and a sky do that a fixed lamp does not: the eye settles for what is in front of you (bright open ground pulls it down, shade and rooms let it up again),
// clouds drift across the sun and lay their shadows over streets and hills, and the light is warm for longer than a minute at each end of the day.
// eye(), cover() and shadeAt() are pure (tools/daylight-test.mjs); shadeAt() is the same sum as the shader's, so the eye knows when a cloud is over you.
import { GROUND } from './ground.js';
import {photoEye} from '../../../src/core/photographic.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const PATCH = 430, DEEP = .58;   // metres across, and how much of the sun a cloud takes
/* how much of the ground is under a cloud: none in a clean sky, most of it as it fills, and none again under a lid, where there is no sun left to take */
export const cover = cloud => sm(.12, .5, cloud) * .62 * (1 - sm(.72, .92, cloud));
/* the exposure to settle at. day 0..1, over: cloud over you 0..1, toward: how directly you look at the sun -1..1, up: how high it stands 0..1, room: indoors */
export function eye({ day = 1, cloud = 0, over = 0, toward = 0, up = 1, room = false }) {
  if (room) return 1.1; const open = day * (1 - sm(.55, 1, cloud)); let e = 1.02 + .07 * day - .2 * open * sm(.05, .6, up); e += .1 * open * over; e -= .1 * open * sm(.55, .98, toward); return clamp(e, .74, 1.12);
}
const fr = v => v - Math.floor(v), h = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
export function shadeAt(x, z, ox, oz, k) { if (k <= 0) return 0; const u = (x + ox) / PATCH, v = (z + oz) / PATCH, n = n2(u, v) * .68 + n2(u * 2.7 + 5, v * 2.7 + 5) * .32; return sm(1 - k - .02, 1 - k + .16, n * .86 + .07); }

export class Daylight {
  constructor(world) { this.w = world; this.x = 0; this.z = 0; this.over = 0; this.now = 1; }
  update(dt) {
    const w = this.w, a = w.a, E = a.env, p = E.p, v = 3 + p.wind * 11, day = E.day; this.x = (this.x + Math.cos(p.windAng + .6) * v * dt) % 220160; this.z = (this.z + Math.sin(p.windAng + .6) * v * dt) % 220160;
    const k = cover(p.cloud) * sm(.25, .8, day), f = w.focus(); GROUND.uDrift.value.set(this.x, this.z, k, DEEP); this.over += (shadeAt(f.x, f.z, this.x, this.z, k) - this.over) * Math.min(1, dt * 1.5);
    const s = E.shared.uSun.value, y = w.a.cam.yaw, c = Math.cos(w.a.cam.pitch || 0), toward = (-Math.sin(y) * s.x - Math.cos(y) * s.z) * c, want = (a.renderProfile==='legacy'?eye:photoEye)({ day, cloud: p.cloud, over: this.over, toward, up: Math.max(0, s.y), room: !!w.home });
    /* eyes close quickly and open slowly */
    this.now += (want - this.now) * Math.min(1, dt * (want < this.now ? 2.4 : .9)); if (Math.abs(a.renderer.toneMappingExposure - this.now) > .002) a.renderer.toneMappingExposure = this.now;
  }
  leave() { this.w.a.renderer.toneMappingExposure = 1; GROUND.uDrift.value.z = 0; }
}
