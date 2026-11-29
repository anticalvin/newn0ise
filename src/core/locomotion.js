// One feel for walking, shared by the editor's Play actor (tune.js TUNE defaults) and First Light (simulation.js). Pure: no three.js, no DOM.
// Constant-acceleration toward a target velocity (not an exponential lerp), 1.5x acceleration when reversing, weak air control,
// coyote time + jump buffer + variable jump height (gravity differs while the button is held, released early, and falling), turn rate that eases off with speed,
// and auto-step: ledges up to `step` metres are walked onto, not blocked by.
export const LOCO = { walk: 2.5, run: 5.7, accel: 34, decel: 42, airAccel: 7, rev: 1.5, jump: 7.4, gUp: 20, gCut: 36, gDown: 32, coyote: 0.12, jbuf: 0.14, step: 0.38, fall: 34, radius: 0.36, height: 1.7 };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

// target speed for an intent {mag 0..1, run, analog}
export function targetSpeed(mag, run, analog, L = LOCO) { if (mag <= 0.04) return 0; return analog ? (mag < 0.6 ? L.walk * mag / 0.6 : L.walk + (L.run - L.walk) * sstep((mag - 0.6) / 0.35)) : (run ? L.run : L.walk); }

// horizontal velocity update. v = {vx, vz}; want = target velocity in world space. Mutates v.
export function accelerate(v, wantX, wantZ, moving, grounded, dt, L = LOCO) {
  const ax = wantX - v.vx, az = wantZ - v.vz, al = Math.hypot(ax, az); if (al < 1e-5) return;
  const rev = (v.vx * wantX + v.vz * wantZ) < 0 ? L.rev : 1, acc = grounded ? (moving ? L.accel : L.decel) * rev : L.airAccel, m = Math.min(al, acc * dt);
  v.vx += ax / al * m; v.vz += az / al * m;
}

// jump + gravity. s = {vy, grounded, coyote, jumpBuf}; returns true on the step the jump starts. Mutates s.
export function jumpAndFall(s, wantJump, held, dt, L = LOCO) {
  if (wantJump) s.jumpBuf = L.jbuf; s.coyote = s.grounded ? L.coyote : (s.coyote || 0) - dt; s.jumpBuf = (s.jumpBuf || 0) - dt;
  let jumped = false;
  if (s.jumpBuf > 0 && s.coyote > 0) { s.vy = L.jump; s.grounded = false; s.coyote = 0; s.jumpBuf = 0; jumped = true; }
  else if (s.grounded && s.vy <= 0) s.vy = -2; else s.vy -= (s.vy > 0 ? (held ? L.gUp : L.gCut) : L.gDown) * dt;
  s.vy = Math.max(s.vy, -L.fall); return jumped;
}

// facing eases toward the direction of travel, faster when slow
export function turnToward(yaw, dirx, dirz, speed, dt, L = LOCO) { const ty = Math.atan2(dirx, dirz), rate = 17 - 7 * Math.min(1, speed / L.run); return yaw + wrapAngle(ty - yaw) * (1 - Math.exp(-rate * dt)); }
