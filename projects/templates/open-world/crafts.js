// Everything you can take that is not a car: aircraft, helicopters, boats and bikes. This file is the numbers and the motion, with no three.js, so node can test it.
// Each craft is a plain record. `kind` picks the motion: 'plane' (fly), 'heli' (hover), 'boat' (sail), 'bike' (the car model on two wheels). Models are in craftmodels.js, places in venues.js.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
export const CRAFT = {
  // thrust m/s² at a standstill, vmax level top speed, vr take-off speed, roll how fast it banks, nose how fast it pitches, gear height of the origin above the wheels, len nose to tail, out how far to the side you step down
  trainer: { name: 'Swallow trainer', kind: 'plane', thrust: 4.2, vmax: 62, vr: 24, roll: 2.6, nose: 2.2, gear: 1.15, len: 8, out: 2.2, dist: 13, note: 'Light and forgiving' },
  duster: { name: 'Veld crop duster', kind: 'plane', thrust: 5.6, vmax: 70, vr: 22, roll: 3.2, nose: 2.8, gear: 1.4, len: 9, out: 2.4, dist: 14, note: 'Short strips and low passes' },
  twin: { name: 'Karoo twin turboprop', kind: 'plane', thrust: 5.2, vmax: 118, vr: 38, roll: 1.7, nose: 1.6, gear: 1.7, len: 15, out: 3.2, dist: 22, note: 'Fast between towns' },
  jet: { name: 'Protea 320 airliner', kind: 'plane', thrust: 4.6, vmax: 235, vr: 66, roll: .8, nose: .75, gear: 3.4, len: 37, out: 6, dist: 52, note: 'Heavy. Needs a long runway' },
  heli: { name: 'Gannet helicopter', kind: 'heli', vmax: 62, climb: 9, gear: 1.0, len: 11, out: 2.6, dist: 16, note: 'Lands almost anywhere' },
  // accel and vmax under power, turn rad/s at speed, roll into turns (+ leans in like a jet ski, - leans out like a ship), ride how much of the swell it follows, draft water it needs, seat where you sit
  launch: { name: 'Speedboat', kind: 'boat', vmax: 24, accel: 1.05, turn: 1.35, lean: .008, ride: 1, draft: .45, len: 6, seat: [-.46, .17, -.45], dist: 10, note: 'Quick and stable' },
  jetski: { name: 'Jet ski', kind: 'boat', vmax: 29, accel: 1.7, turn: 2.1, lean: .02, ride: 1.25, draft: .3, len: 3.1, seat: [0, .42, -.35], dist: 6.5, hop: 1, note: 'Leans in and jumps the swell' },
  kayak: { name: 'Sea kayak', kind: 'boat', vmax: 3.1, accel: .8, turn: 1.1, lean: -.02, ride: 1.1, draft: .2, len: 4.6, seat: [0, -.02, -.35], dist: 5.5, paddle: 1, note: 'Silent and slow' },
  yacht: { name: 'Sloop', kind: 'boat', vmax: 8.5, accel: .28, turn: .55, lean: 0, ride: .7, draft: 1.1, len: 11, seat: [0, .72, -3.6], dist: 17, sail: 1, note: 'Needs wind. Cannot sail straight into it' },
  cruiser: { name: 'Motor yacht', kind: 'boat', vmax: 15.5, accel: .42, turn: .5, lean: .004, ride: .55, draft: .9, len: 15, seat: [0, 2.55, -.4], dist: 23, note: 'Big, smooth and slow to stop' },
  trawler: { name: 'Fishing trawler', kind: 'boat', vmax: 6.4, accel: .2, turn: .3, lean: -.03, ride: .85, draft: 1.4, len: 14, seat: [0, 2.1, -2.2], dist: 22, note: 'Heavy. Rolls in a swell' },
  // boost multiplies power, grip and mass feed the shared car model
  moto: { name: 'Motocross bike', kind: 'bike', boost: 1.5, mass: 185, wb: 1.5, drive: 'rwd', len: 2.1, seat: [0, .39, -.15], dist: 5.4, note: 'Made to jump' },
  cycle: { name: 'Bicycle', kind: 'bike', pedal: 1, boost: .55, mass: 90, wb: 1.06, drive: 'rwd', len: 1.75, seat: [0, 0, 0], dist: 4.6, out: .8, note: 'Your legs do the work' },
  quad: { name: 'Quad bike', kind: 'bike', boost: 1.12, mass: 360, wb: 1.32, drive: 'awd', len: 2, seat: [0, .36, -.2], dist: 5.6, flat: 1, note: 'Four wheels, planted' },
  superbike: { name: 'Track superbike', kind: 'bike', boost: 2.1, mass: 215, wb: 1.44, drive: 'rwd', len: 2.05, seat: [0, .3, -.2], dist: 5.4, note: 'Very fast on tar, nervous on dirt' }
};

/* Aeroplanes. s: {x,y,z,yaw,pitch,bank,speed,throttle,sink,ground}. in: {mx,mz (W climbs), up, down}. env: ground(x,z) surface height, solid(x,y,z), wet(x,z). Returns 'crash', 'touchdown', 'airborne' or null. */
export function fly(s, c, inp, dt, env) {
  // W alone is enough to fly: on the ground it opens the throttle and lifts the nose when there is speed for it, in the air it climbs and keeps the power on. Shift and Space are for finer work.
  const go = inp.up || inp.mz > .1 && (s.ground || s.speed < c.vr * 1.7), ease0 = inp.down || s.ground && inp.mz < -.1;
  s.throttle = clamp((s.throttle || 0) + ((go ? 1 : 0) - (ease0 ? 1 : 0)) * .55 * dt, 0, 1);
  const drag = c.thrust / (c.vmax * c.vmax), hold = clamp(s.speed / c.vr, 0, 1.4); let ev = null;
  s.speed += (c.thrust * s.throttle - drag * s.speed * s.speed - (s.ground ? 0 : 5.4 * Math.sin(s.pitch) + .5)) * dt;
  if (s.ground) {
    s.speed -= Math.min(Math.max(0, s.speed), ((s.throttle ? 0 : .7) + (ease0 && s.throttle < .02 ? 5.5 : 0)) * dt); s.speed = Math.max(0, s.speed);
    s.yaw -= inp.mx * clamp(s.speed / 6, 0, 1) * .75 / (1 + s.speed / 22) * dt; s.bank = ease(s.bank, 0, 6, dt); s.sink = 0;
    s.pitch = ease(s.pitch, (inp.mz > .1 || inp.up && hold > 1.12) && hold > .85 ? .2 : 0, c.nose, dt);
  } else {
    const say = Math.min(1, hold);
    s.pitch = ease(s.pitch, inp.mz * .52 * say - Math.max(0, .9 - hold) * .5, c.nose, dt); s.bank = ease(s.bank, inp.mx * .98 * say, c.roll, dt);
    s.yaw -= clamp(9.81 * Math.tan(s.bank) / Math.max(18, s.speed), -.62, .62) * dt; s.sink = ease(s.sink || 0, hold < .95 ? (.95 - hold) * 17 : 0, 1.6, dt);
  }
  if (s.ground) s.y = env.ground(s.x, s.z);   // finer ground can load under a rolling aircraft: ride up on it, only a step in the way ahead is a crash
  const f = s.speed * Math.cos(s.pitch) * dt, nx = s.x + Math.sin(s.yaw) * f, nz = s.z + Math.cos(s.yaw) * f, g = env.ground(nx, nz); let ny = s.y + (s.speed * Math.sin(s.pitch) - (s.sink || 0)) * dt;
  if (env.solid(nx, ny, nz)) { if (s.speed > 9) return 'crash'; s.speed = 0; return null; }
  s.x = nx; s.z = nz; const vy = (ny - s.y) / dt;
  if (s.ground) { if (s.pitch > .06 && s.speed > c.vr && ny > g + .02) { s.ground = false; ev = 'airborne'; } else { if (g - s.y > 1.2 && s.speed > 14) return 'crash'; if (env.wet(nx, nz)) return 'crash'; ny = g; } }
  else if (ny <= g) { if (env.wet(nx, nz) || vy < -7 || Math.abs(s.bank) > .55 || s.pitch < -.3) { s.y = g; return 'crash'; } s.ground = true; s.sink = 0; ny = g; ev = 'touchdown'; }
  s.y = Math.min(ny, 9000); return ev;
}

/* Helicopters: Shift climbs, Space descends, W and S tilt forward and back, A and D turn. Let go and it holds a hover. */
export function hover(s, c, inp, dt, env) {
  const lift = (inp.up ? 1 : 0) - (inp.down ? 1 : 0), was = s.ground; s.throttle = ease(s.throttle || 0, s.ground && lift <= 0 ? .35 : 1, 1.2, dt);
  if (s.ground && lift <= 0) { s.speed = 0; s.pitch = ease(s.pitch, 0, 5, dt); s.bank = ease(s.bank, 0, 5, dt); s.vy = 0; s.y = env.ground(s.x, s.z); return null; }
  s.vy = ease(s.vy || 0, lift * c.climb, 1.5, dt); s.speed = ease(s.speed, inp.mz * (inp.mz < 0 ? 14 : c.vmax), .55, dt); s.turn = ease(s.turn || 0, inp.mx, 3, dt); s.yaw -= s.turn * 1.05 * dt;
  s.pitch = ease(s.pitch, -clamp((inp.mz * c.vmax - s.speed) / c.vmax, -1, 1) * .26 - s.speed / c.vmax * .14, 2.4, dt); s.bank = ease(s.bank, inp.mx * clamp(s.speed / 26, .12, 1) * .5, 2.4, dt);
  const nx = s.x + Math.sin(s.yaw) * s.speed * dt, nz = s.z + Math.cos(s.yaw) * s.speed * dt, ny = s.y + s.vy * dt, g = env.ground(nx, nz);
  if (env.solid(nx, ny, nz)) { if (Math.abs(s.speed) > 12) return 'crash'; s.speed *= -.3; s.y = Math.max(ny, env.ground(s.x, s.z)); return null; }
  s.x = nx; s.z = nz;
  if (ny <= g) { s.y = g; if (env.wet(nx, nz) || s.vy < -7.5 || Math.abs(s.speed) > 16) return 'crash'; s.ground = true; return was ? null : 'touchdown'; }
  s.ground = false; s.y = Math.min(ny, 4200); return was ? 'airborne' : null;
}

/* How fast a sail drives the boat for the angle between the bow and where the wind blows FROM: dead upwind nothing, across it fastest, running before it a little slower. */
export const sailPower = off => { const a = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))); return a < .62 ? 0 : clamp((a - .62) / .7, 0, 1) * (1 - .32 * clamp((a - 1.9) / 1.2, 0, 1)); };
/* Boats. s: {x,z,yaw,speed,lean}. wind: {from (rad), force 0..1}. env.clear(x,z,draft). Returns 'bump' when the hull meets something at speed. */
export function sail(s, c, inp, dt, wind, env) {
  let want = inp.mz * (inp.mz < 0 ? c.vmax * .22 : c.vmax), heel = 0;
  if (c.sail) { const off = s.yaw - wind.from, p = sailPower(off); want = inp.mz > 0 ? Math.max(1.4, c.vmax * p * (.45 + .75 * wind.force)) : inp.mz * 1.4; heel = Math.sin(off) * (inp.mz > 0 ? p : 0) * .34 * (.4 + wind.force); }
  s.speed += (want - s.speed) * (1 - Math.exp(-dt * c.accel * (inp.mz < 0 && s.speed > 0 ? 1.8 : inp.mz ? 1 : .6)));
  const k = Math.abs(s.speed), way = c.paddle ? 1 : clamp(k / (c.vmax * .22), c.len > 9 ? .12 : .35, 1);
  // the bow comes round before the boat does: turning builds up, and the hull slides on until its keel bites
  s.rate = ease(s.rate || 0, inp.mx * c.turn * way * (1 - .45 * clamp(k / 26, 0, 1)) * (s.speed < -.2 ? -1 : 1), 9 / Math.sqrt(c.len), dt); const dy = -s.rate * dt; s.yaw += dy; s.lat = clamp((s.lat || 0) * Math.exp(-dt * (c.sail || c.paddle ? 5 : 2.6)) - dy * s.speed, -7, 7); s.speed *= 1 - Math.min(.5, Math.abs(s.rate) * .16) * dt;
  s.lean = ease(s.lean || 0, -inp.mx * s.speed * c.lean + heel, 3, dt);
  const sx = Math.sin(s.yaw), cz = Math.cos(s.yaw), nx = s.x + (sx * s.speed + cz * s.lat) * dt, nz = s.z + (cz * s.speed - sx * s.lat) * dt, lead = Math.sign(s.speed || 1) * c.len * .46;
  if ([0, lead * .55, lead].every(d => env.clear(nx + sx * d, nz + cz * d, c.draft))) { s.x = nx; s.z = nz; return null; }
  const hit = k > 4; s.lat = 0; s.speed *= -.18; if (!hit) s.speed = 0; return hit ? 'bump' : null;
}

/* ---- laps ---- */
/* Distance along a closed line for a point, and how far off it. line: [[x,z],...], cum: running lengths. */
export function along(line, cum, x, z) { let best = 1e9, at = 0; for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az, L2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; at = cum[i] + t * Math.sqrt(L2); } } return { d: best, s: at }; }
/* Feed it the distance along the circuit each frame. A lap counts only if you really went round: the travelled distance must match, either way round, so cutting across or shuffling over the line gives nothing. */
export class Laps {
  constructor(length) { this.L = length; this.last = null; this.run = 0; this.time = 0; this.count = 0; this.best = 0; }
  step(s, dt) { if (this.last === null) { this.last = s; return null; } let d = s - this.last; if (d > this.L / 2) d -= this.L; else if (d < -this.L / 2) d += this.L; this.last = s; if (Math.abs(d) > 60) { this.run = 0; this.time = 0; return null; }   // teleported, or cut across the infield
    this.run += d; if (Math.abs(this.run) > 3 || this.time) this.time += dt; if (Math.abs(this.run) < this.L) return null;
    const t = this.time; this.run -= Math.sign(this.run) * this.L; this.time = 1e-6; this.count++; const record = !this.best || t < this.best; if (record) this.best = t; return { time: t, record, count: this.count }; }
}
