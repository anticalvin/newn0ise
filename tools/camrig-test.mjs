// Camera rig test (node, pure): the rig against a box world with a swept-sphere cast. Run: node tools/camrig-test.mjs
import { CamRig, CAM } from '../src/core/city/camrig.js';
let fail = 0; const say = (n, ok, x = '') => { console.log((ok ? '  ok   ' : '  FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fail++; };
const boxes = [[-2, 0, 3, 2, 6, 3.6], [4, 0, -8, 5, 4, 4], [-6, 0, -2, -5.6, 5, 6]].map(b => ({ x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] }));   // thin walls and a block
const inBox = (p, r) => boxes.some(b => p[0] > b.x0 - r && p[0] < b.x1 + r && p[1] > b.y0 - r && p[1] < b.y1 + r && p[2] > b.z0 - r && p[2] < b.z1 + r);
const cast = (a, b, r) => { let lo = 0; if (inBox(a, r * 0.5)) return 0; for (let i = 1; i <= 64; i++) { const t = i / 64, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; if (inBox(p, r)) return lo; lo = t; } return 1; };
const rig = new CamRig(); let lastPulled = false, pv = [9, 0, 9], inside = 0, maxJump = 0, last = null, n = 0, minD = 9, maxD = 0; const dt = 1 / 60;
for (let i = 0; i < 6000; i++) {   // the character walks a loop around and through the obstacles, looking around, sprinting, aiming and switching shoulder
  const t = i * dt, px = Math.sin(t * 0.35) * 9, pz = Math.cos(t * 0.5) * 9, yaw = t * 0.9, pitch = Math.sin(t * 0.7) * 0.5;
  if (i % 700 === 350) rig.switchShoulder();
  { const dx = px - pv[0], dz = pz - pv[1 + 1], L = Math.hypot(dx, dz) || 1, st = Math.min(L, 6 * dt), np = [pv[0] + dx / L * st, 0, pv[2] + dz / L * st]; if (!inBox([np[0], 0.9, np[2]], 0.4)) pv = np; }   // the character is solid: it cannot walk through the walls, it slides along the loop instead
  const r = rig.update(dt, { pivot: pv, yaw, pitch, aim: Math.floor(t / 4) % 2 === 1, indoor: false, sprint: Math.floor(t / 3) % 2 === 0 }, cast);
  if (inBox(r.pos, 0.02)) inside++; if (last && !r.pulled && !lastPulled) maxJump = Math.max(maxJump, Math.hypot(r.pos[0] - last[0], r.pos[1] - last[1], r.pos[2] - last[2])); last = r.pos.slice(); lastPulled = r.pulled; n++; minD = Math.min(minD, r.dist); maxD = Math.max(maxD, r.dist);
}
say('the camera is never inside geometry over 100 s of walking, looking, aiming and sprinting', inside === 0, 'frames inside: ' + inside + ' of ' + n);
say('outside the instant pull-in against a wall, no frame moves the camera more than 0.2 m (no pops, easing out only)', maxJump < 0.2, 'max step ' + maxJump.toFixed(3) + ' m');
say('the camera got closer than the explore distance near walls and never closer than the 5 cm floor', minD < CAM.dist * 0.7 && minD >= CAM.minDist - 1e-6, 'min ' + minD.toFixed(2));
const open = new CamRig(); let r0; for (let i = 0; i < 120; i++) r0 = open.update(dt, { pivot: [30, 0, 30], yaw: 0, pitch: 0.1 }, cast); say('in open ground the camera sits at the explore distance', Math.abs(r0.dist - CAM.dist) < 0.05, r0.dist.toFixed(2));
let ra; for (let i = 0; i < 120; i++) ra = open.update(dt, { pivot: [30, 0, 30], yaw: 0, pitch: 0.1, aim: true }, cast); say('aiming brings the camera in to the aim distance', Math.abs(ra.dist - CAM.aimDist) < 0.05, ra.dist.toFixed(2));
const ind = new CamRig(); let ri; for (let i = 0; i < 120; i++) ri = ind.update(dt, { pivot: [30, 0, 30], yaw: 0, pitch: 0.1, indoor: true }, cast); say('indoors the distance shrinks by the indoor scale', Math.abs(ri.dist - CAM.dist * CAM.indoorScale) < 0.05, ri.dist.toFixed(2));
const sw = new CamRig(); for (let i = 0; i < 120; i++) sw.update(dt, { pivot: [30, 0, 30], yaw: 0, pitch: 0 }, cast); const before = sw.pos.slice(); sw.switchShoulder(); let mj = 0, prev = before; for (let i = 0; i < 90; i++) { const q = sw.update(dt, { pivot: [30, 0, 30], yaw: 0, pitch: 0 }, cast).pos; mj = Math.max(mj, Math.hypot(q[0] - prev[0], q[2] - prev[2])); prev = q.slice(); }
say('switching shoulder glides (no step over 0.1 m per frame) and ends on the other side', mj < 0.1 && Math.sign(prev[0] - 30) !== Math.sign(before[0] - 30), 'max step ' + mj.toFixed(3));
const wall = new CamRig(); let rw; for (let i = 0; i < 60; i++) rw = wall.update(dt, { pivot: [0, 0, 4.4], yaw: 0, pitch: 0 }, cast); say('with a wall right behind the character the camera does not pass through it', !inBox(rw.pos, 0.02) && rw.pulled, 'dist ' + rw.dist.toFixed(2));
console.log('NOT TESTED HERE: a real character, touch/gamepad input, aim IK, per-weapon profiles, Rapier raycasts, feel.');
console.log(fail ? 'camrig-test: ' + fail + ' failed' : 'camrig-test: ok'); process.exit(fail ? 1 : 0);
