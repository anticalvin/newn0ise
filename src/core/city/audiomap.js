// Pure audio mapping for the living city: which cars get a voice, what pitch/level they have, Doppler, and the ambience bed. No Web Audio here, so it is testable in node;
// src/core/cityaudio.js turns these numbers into oscillators, filters and panners.
export const IDLE_HZ = { sedan: 26, sports: 31, taxi: 23, bakkie: 24, van: 22, truck: 17 };       // engine firing fundamental at idle; trucks sit lower, sports cars higher
export const REV_HZ = { sedan: 1.5, sports: 2.0, taxi: 1.3, bakkie: 1.4, van: 1.3, truck: 0.9 };    // Hz gained per m/s of road speed (a stand-in for gearing)
export const SPEED_OF_SOUND = 343;

/* engine fundamental for a traffic car, with Doppler for relative radial speed `rv` (m/s, positive = moving away from the listener) */
export function engineHz(cls, v, rv = 0) {
  const base = (IDLE_HZ[cls] || 26) + (REV_HZ[cls] || 1.5) * v, k = SPEED_OF_SOUND / (SPEED_OF_SOUND + Math.max(-120, Math.min(120, rv)));
  return base * k;
}
/* level 0..1 of one voice: idle is quiet, speed and class loudness add, and distance falls off (inverse with a 6 m reference, silent past `max`) */
export function voiceGain(cls, v, d, max = 95) {
  if (d >= max) return 0;
  const loud = { sedan: 1, sports: 1.25, taxi: 1.2, bakkie: 1.1, van: 1.15, truck: 1.6 }[cls] || 1, src = (0.05 + Math.min(1, v / 18) * 0.12) * loud;
  const att = 6 / (6 + Math.max(0, d - 6) * 1.1), edge = Math.min(1, (max - d) / 20);
  return src * att * edge;
}
/* choose up to `n` cars for voices, nearest first, keeping a car's voice while it stays in range (hysteresis) so a voice never jumps between cars */
export function assignVoices(cars, held, n = 8, max = 95) {
  const ranked = cars.filter(c => c.d < max).sort((a, b) => (a.d - (held.has(a.id) ? 12 : 0)) - (b.d - (held.has(b.id) ? 12 : 0))).slice(0, n);
  return ranked.map(c => c.id);
}
/* ambience bed: distant traffic wash follows how many cars are within 650 m and the hour; wind follows the weather; birds by day, crickets at night.
   hour 0..24, cars count, wind 0..1. Returns gains 0..1 for each layer. */
export function ambience(hour, cars, wind) {
  const day = Math.max(0, Math.min(1, Math.sin((hour - 6) / 12 * Math.PI)));            // 0 at night, 1 at midday
  const rush = Math.exp(-((hour - 8) ** 2) / 4) + Math.exp(-((hour - 17.5) ** 2) / 5), traffic = Math.min(1, cars / 120) * (0.45 + 0.35 * day + 0.2 * Math.min(1, rush));
  return { traffic: 0.07 * traffic, wind: 0.001 + 0.002 * Math.max(0, Math.min(1, wind)), birds: 0.5 * day * (1 - Math.min(1, cars / 160) * 0.6), crickets: 0.4 * Math.max(0, 1 - day * 4) };
}
/* acoustic transition: 0 = outdoors, 1 = fully inside a building. Cutoff of the master low-pass (Hz) and reverb send. */
export function indoorFilter(indoor) { return { cutoff: 900 + 19100 * (1 - indoor) ** 3, gain: 1 - 0.35 * indoor }; }
/* player engine as rpm 0..1 from road speed with a simple automatic gearbox sized to the class's top speed */
export function gearRpm(speed, top, gears = 5) {
  const v = Math.abs(speed), size = Math.max(4, top / gears), g = Math.min(gears - 1, Math.floor(v / size)), inGear = (v - g * size) / size;
  return { gear: g + 1, rpm: Math.min(1, 0.18 + inGear * 0.72 + (g === 0 ? 0 : 0.08)) };
}

/* Cabin music has foreground priority, without muting road awareness. All values
   are independent of the master volume and restore to unity when radio is off. */
export function cabinMix(priority) { return priority ? { street: 0.46, engine: 0.34, tyres: 0.6 } : { street: 1, engine: 1, tyres: 1 }; }

/* Acoustic envelope for 16 on Bree. Classify the player, not the chase camera,
   in the same surveyed coordinates as the suite collision. The glass walls
   enclose local u ±6.6, v -7.95..4.87. A short fade at the open doors
   gives the uncovered U-shaped terrace its outdoor sound back. */
export function suiteShelter(geo) {
  const h = geo?.home, p = geo?.walker;
  if (!h || !p) return 0;
  const dx = p.x - h.x, dz = p.z - h.z, c = Math.cos(h.angle), s = Math.sin(h.angle);
  const u = dx * c - dz * s, v = dx * s + dz * c;
  const edge = Math.min(6.6 - Math.abs(u), v + 7.95, 4.87 - v);
  return Math.max(0, Math.min(1, edge / 0.65));
}

/* Streamed shop shelter uses the same footprint as its physical interior. */
export function storeShelter(geo) {
  const F = geo?.storeFrame, p = geo?.walker;
  if (!geo?.storeActive || !F || !p || geo.driving) return 0;
  const dx = p.x - F.cx, dz = p.z - F.cz, cy = Math.cos(F.yaw), sy = Math.sin(F.yaw);
  const lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
  return Math.abs(lx) < F.w / 2 && Math.abs(lz) < F.d / 2 ? 1 : 0;
}

/* Sheltered weather/wildlife are not an indoor sound source. Keep a faint
   low-pass traffic bed, but fade wind and insects to zero deeper in the room.
   The TV, record player, dialogue and other foreground audio are separate. */
export function suiteBed(mix, shelter) {
  const open = 1 - shelter;
  return { traffic: mix.traffic * (0.15 + 0.85 * open), wind: mix.wind * open * open,
    birds: mix.birds * open * open, crickets: mix.crickets * open * open };
}
export function rainBed(rain, shelter, sound = true) {
  return sound ? rain * rain * 0.09 * (1 - shelter) ** 2 : 0;
}

// Audio families are artistic vehicle classes, not claimed brand-exact engines.
// The local attenuation still belongs to the existing radio/master bus.
export const ENGINE_FAMILIES = Object.freeze({
  saloon: { pitch:1, cylinders:4, base:.78, range:1.06, strength:.43 },
  sports: { pitch:1.18, cylinders:8, base:.70, range:.72, strength:.48 },
  bakkie: { pitch:.88, cylinders:6, base:.75, range:.83, strength:.46 },
  van: { pitch:.78, cylinders:4, base:.72, range:.82, strength:.39 }
});
export function engineFamily(cls) {
  if(/^(sports|karoogt|super|coupe)$/.test(cls))return 'sports';
  if(/^(taxi|van|courier|cashvan)$/.test(cls))return 'van';
  if(/^(bakkie|dcab|truck|suv|policevan)$/.test(cls))return 'bakkie';
  return 'saloon';
}
export function engineLoad(car) {
  if(car.off||car.pedal)return 0;
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
  // Actual drive input retains load at high speed, on slopes and when the
  // vehicle's acceleration approaches zero. Measured aLong remains a small
  // contribution and is the compatibility fallback for legacy callers.
  const acc=clamp(car.aLong/5);
  return Number.isFinite(car.audioThrottle)?clamp(car.audioThrottle)*(.8+.2*acc):acc;
}
export function accelerationRecording(cls,rpm,load,priority=1) {
  const family=engineFamily(cls),p=ENGINE_FAMILIES[family],clamp=x=>Math.max(0,Math.min(1,Number(x)||0)),x=clamp(rpm),l=clamp(load),v=clamp(priority);
  // Real sample is a steady loaded texture, not a prerecorded shift cycle.
  // Synthetic RPM carries the complete band; loaded texture eases away at
  // idle and coast, and follows RPM without extreme resampling.
  const envelope=clamp((x-.10)/.32)*l**1.35;
  return {family,pitch:p.pitch,cylinders:p.cylinders,rate:p.base+x*p.range,level:p.strength*envelope*v,envelope};
}
