// Exposure adaptation (gate 07, foundation): pure. The eye adapts slowly going from bright to dark and quickly going from dark to bright.
// Output is an EV offset for tone mapping. The caller supplies scene luminance per frame (a coarse probe, or sceneLuminance() from time of day + indoor factor).
export const SUN_LUM = 8000, SKY_LUM = 3000, INDOOR_LUM = 80, NIGHT_LUM = 5;
export function sceneLuminance({ hour = 12, indoor = 0, overcast = 0 } = {}) {
  const day = Math.max(0, Math.sin((hour - 6) / 12 * Math.PI)), out = NIGHT_LUM + (SKY_LUM + SUN_LUM * (1 - overcast) * 0.5 - NIGHT_LUM) * day ** 1.5 * (1 - overcast * 0.6);
  return out * (1 - indoor) + (INDOOR_LUM + out * 0.01) * indoor;   // indoors: lamps plus a little daylight through windows
}
export class Exposure {
  constructor({ ev = 0, key = 0.18, minEv = -3, maxEv = 4, fast = 0.6, slow = 2.5 } = {}) { this.ev = ev; this.key = key; this.minEv = minEv; this.maxEv = maxEv; this.fast = fast; this.slow = slow; this.lum = 1000; }
  targetEv(lum) { return Math.max(this.minEv, Math.min(this.maxEv, Math.log2(this.key * 6000 / Math.max(lum, 1e-3)) * 0.5)); }   // half strength: keep some day/night mood
  // seconds: brightening (iris closes, EV falls) is fast; darkening (EV rises) is slow
  step(dt, lum) { this.lum = lum; const t = this.targetEv(lum), tau = t > this.ev ? this.slow : this.fast; this.ev += (t - this.ev) * (1 - Math.exp(-dt / tau)); return this.ev; }
}
