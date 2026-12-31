// One feel for walking, shared by the editor's Play actor (tune.js TUNE defaults) and First Light (simulation.js). Pure: no three.js, no DOM.
// Constant-acceleration toward a target velocity (not an exponential lerp), 1.5x acceleration when reversing, weak air control,
// coyote time + jump buffer + variable jump height (gravity differs while the button is held, released early, and falling), turn rate that eases off with speed,
// and auto-step: ledges up to `step` metres are walked onto, not blocked by.
// Gaits (m/s): walk is an ordinary human walk, jog the default pace, run is a deliberate sprint. foeWalk/foeRun keep hostile AI on its combat pacing.
export const LOCO = { walk: 1.7, jog: 3.6, run: 6.2, foeWalk: 2.5, foeRun: 5.7, accel: 34, decel: 42, airAccel: 7, rev: 1.5, jump: 7.4, gUp: 20, gCut: 36, gDown: 32, coyote: 0.12, jbuf: 0.14, step: 0.38, fall: 34, radius: 0.36, height: 1.7 };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

// Target speed for an intent {mx, mz, run, walk, analog}. Keyboard: jog by default, Shift sprints, Z (it.walk) walks. Analog stick or touch joystick: magnitude picks the gait
// (up to half tilt walks, then blends to jog, then to sprint at the rim). Hostile AI that is not steered by an analog value keeps its tuned combat pace.
export function gaitSpeed(it, mag, player = true, L = LOCO) {
  if (mag <= 0.04) return 0;
  if (it.analog) return mag < 0.5 ? L.walk * mag / 0.5 : mag < 0.8 ? L.walk + (L.jog - L.walk) * sstep((mag - 0.5) / 0.3) : L.jog + (L.run - L.jog) * sstep((mag - 0.8) / 0.2);
  if (!player) return it.run ? L.foeRun : L.foeWalk;
  return it.run ? L.run : it.walk ? L.walk : L.jog;
}
export function targetSpeed(mag, run, analog, L = LOCO, walk = false) { return gaitSpeed({ run, analog, walk }, mag, true, L); }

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

// Ordinary local Blank walking, deliberately separate from streamed, proving
// ground, vehicles and authored action states. Native controller/rig remain.
export function blankWalkRoute(a) {
  const p=a?.app;
  return !!(a?.isPlayer&&p?.level&&p.mode==='explore'&&p.terrain?.preset==='blank'&&!p.geo?.active&&!p.worldGen&&!p.lv?.rt?.soma&&!p.driving&&!p.aimv?.armed?.()&&!a.board&&!a.swimming&&!a.fall&&!(a.combatT>.05));
}
export function unarmedBlankRoute(a){return blankWalkRoute(a)&&!(a.app.shooter?.active&&a.app.shooter.armed);}
export function blankWalker(a){return blankWalkRoute(a)&&a.state==='free';}
export function walkAcceleration(base,moving,speed,run,reverse) {
  const heft=1-.26*clamp(speed/Math.max(.1,run),0,1);
  return Math.max(0,base)*(moving?.64:.78)*heft*(reverse&&moving?1.17:1);
}
// Measured motion in the support frame. A blocked player may still request
// motion (push a door/prop) but cannot drive the gait from that intention.
export function contactTravel(before,after,dt,support=null) {
  if(!(dt>0)||dt>.25)return {x:0,z:0,speed:0};
  const x=(after.x-before.x)/dt-(support?.x||0),z=(after.z-before.z)/dt-(support?.z||0);
  if(!Number.isFinite(x+z)||Math.hypot(x,z)>17)return {x:0,z:0,speed:0};
  return {x,z,speed:Math.hypot(x,z)};
}
