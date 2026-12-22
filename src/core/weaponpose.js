// Arm lengths and joint positions come from the rendered rig. Solve in chest space so the
// same targets work under torso animation, character scaling and imported rig retargeting.
import * as THREE from 'three';
import { armsAvoidTorso } from './soma/limbs.js';

const down = new THREE.Vector3(0, -1, 0);
const delta = new THREE.Vector3(), bend = new THREE.Vector3(), elbow = new THREE.Vector3();
const lower = new THREE.Vector3(), qUpper = new THREE.Quaternion(), qLower = new THREE.Quaternion();

function solveArm(arm, target, pole, amount) {
  const origin = arm.up.position;
  const a = arm.lo.position.length(), b = arm.end.position.length();
  delta.copy(target).sub(origin);
  const d = THREE.MathUtils.clamp(delta.length(), Math.abs(a - b) + .001, a + b - .001);
  delta.normalize();
  const along = (a * a + d * d - b * b) / (2 * d);
  bend.copy(pole).addScaledVector(delta, -pole.dot(delta)).normalize();
  elbow.copy(delta).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
  lower.copy(delta).multiplyScalar(d).sub(elbow).normalize();
  qUpper.setFromUnitVectors(down, elbow.normalize());
  qLower.copy(qUpper).invert();
  lower.applyQuaternion(qLower);
  qLower.setFromUnitVectors(down, lower);
  arm.up.quaternion.slerp(qUpper, amount);
  arm.lo.quaternion.slerp(qLower, amount);
}

const longGrip = new Set(['rifle', 'shotgun', 'repeater', 'smg']);
const direction = new THREE.Vector3(), main = new THREE.Vector3(), support = new THREE.Vector3();
const rollX = new THREE.Vector3(), rollY = new THREE.Vector3(), rollZ = new THREE.Vector3(), rollU = new THREE.Vector3(), rollM = new THREE.Matrix4();
const low = new THREE.Vector3(), pole = new THREE.Vector3(), orientation = new THREE.Quaternion(), inverse = new THREE.Quaternion();
export const isLongGrip = kind => longGrip.has(kind);

export function poseWeapon(character, dt, state) {
  const { gun, chest } = character;
  if (!gun) return;
  const sign = character.handedness === 'left' ? 1 : -1;
  const primary = sign < 0 ? character.armR : character.armL;
  const secondary = sign < 0 ? character.armL : character.armR;
  const input = state.weaponPose;
  // Both arms and the gun are solved whenever a weapon is held and no action owns the body: low ready while standing, walking or running, up on the aim ray when aiming.
  // The roll is pinned in every state, so the gun is never upside down whatever angle the forearm has (it used to hang from the hand's own frame outside the aim).
  const aiming = !!input?.direction && ['aim', 'fire', 'reload', 'obstructed'].includes(input.mode);
  const weight = input && !state.act ? 1 : 0;
  character.aimW = THREE.MathUtils.damp(character.aimW || 0, weight, 16, dt);
  character.aimK = THREE.MathUtils.damp(character.aimK || 0, aiming ? 1 : 0, aiming ? 16 : 9, dt);
  const blend = character.aimW, ak = character.aimK;
  if (blend < .002) { gun.quaternion.identity(); return; }

  const aim = input?.direction;
  chest.getWorldQuaternion(inverse).invert();
  if (aim) direction.copy(aim).applyQuaternion(inverse);
  else direction.set(0, 0, 1);
  // low ready: muzzle forward and down, a little toward the body, the gun carried in front of the belt; a long gun hangs lower across the body
  { const long = isLongGrip(character.gunKind), run = input?.mode === 'run' ? 1 : 0; low.set(-sign * (long ? .16 : .1), long ? -.62 : -1.1, .8 - run * .1).normalize();
    if (ak < .999) { if (!aim) direction.copy(low); else direction.lerp(low, 1 - ak); } }
  // The aim point swings with the mouse, often faster and wider than a real arm can follow. Keep the arms inside a cone in front of the chest
  // (so a fast flick or a point behind the shoulder never flips them) and chase the target with a critically damped follow instead of snapping.
  { direction.normalize(); const cz = direction.z, lim = 1.15; if (Math.acos(THREE.MathUtils.clamp(cz, -1, 1)) > lim) { const k = Math.sin(lim) / Math.max(1e-4, Math.hypot(direction.x, direction.y)); direction.set(direction.x * k, direction.y * k, Math.cos(lim)); }
    const sm = character._aimDir || (character._aimDir = direction.clone()); if (blend < .05 || ak < .5) sm.copy(direction); else { const f = 1 - Math.exp(-dt * 22); sm.lerp(direction, f).normalize(); } direction.copy(sm); }
  character.trig = Math.max(0, (character.trig || 0) - dt * 7); if ((input?.recoil || 0) > .55) character.trig = 1;   // the trigger finger squeezes on a shot and lets go
  const obstruction = input?.obstruction || 0, reload = input?.mode === 'reload' ? input.reload : 0;
  const recoil = input?.recoil || 0;
  direction.y = THREE.MathUtils.clamp(direction.y + recoil * .12 - obstruction * .54 + reload * .38, -.9, .85);
  direction.normalize();
  const reach = ((isLongGrip(character.gunKind) ? .38 : .43) - .06 * (1 - ak)) - obstruction * .2 - recoil * .075 - reload * .2;
  main.set(sign * .085, .29, 0).addScaledVector(direction, reach);


  // support hand: on the model's fore-end anchor, or following the reload choreography's path (weaponanim.js: fore -> magazine -> pouch -> slide ...)
  const rig = character.gunRig, anchor = name => {   // [metres along the barrel from the grip, metres down, metres toward the body]
    const f = rig ? rig.lhand : null;
    if (name === 'fore') return f ? [-f[2], -f[1] + .02, 0] : [isLongGrip(character.gunKind) ? .2 : .035, .035, 0];
    if (name === 'mag') return rig ? [-rig.lmag[2], -rig.lmag[1] - .05, 0] : [.02, .15, 0];
    if (name === 'pouch') return [-.05, .36, .12];
    if (name === 'slide') return rig ? [-rig.sight[2] - .03, -rig.sight[1] * .8, 0] : [-.02, -.05, 0];
    if (name === 'port') return [.1, .08, 0];
    if (name === 'cyl') return [.06, .02, 0];
    return [0, 0, 0];
  };
  const sp = input?.support, a0 = anchor(sp ? sp[0] : 'fore'), a1 = anchor(sp ? sp[1] : 'fore'), am = anchor('mag');
  if (!sp && ak < 1 && isLongGrip(character.gunKind)) for (let q = 0; q < 3; q++) a0[q] = a1[q] = am[q] + (a0[q] - am[q]) * ak;   // carried low, the support hand holds the magazine well, close to the body; on the aim it slides out to the fore-end
  const kk = sp ? sp[2] : 0, along = a0[0] + (a1[0] - a0[0]) * kk, drop = a0[1] + (a1[1] - a0[1]) * kk, body = a0[2] + (a1[2] - a0[2]) * kk;
  support.copy(main).addScaledVector(direction, along);
  support.x -= sign * ((isLongGrip(character.gunKind) ? .012 : .042) + reload * .03 + body);
  support.y -= drop;
  // Bring the weapon back into reach instead of leaving the off hand behind the fore-end.
  const reachLimit = secondary.lo.position.length() + secondary.end.position.length() - .005;
  const excess = Math.max(0, support.distanceTo(secondary.up.position) - reachLimit);
  if (!sp && excess) {
    const shift = Math.min(.14, excess * 1.18);
    main.addScaledVector(direction,-shift);
    support.addScaledVector(direction,-shift);
  }
  solveArm(primary, main, pole.set(sign * .8, -1, -.3), blend);
  solveArm(secondary, support, pole.set(-sign, -.85, -.15), blend);

  armsAvoidTorso(character);   // before the gun is counter-rotated, so the item still follows the aim after the arms are kept out of the trunk
  // The mount points down local -Y. Counter-rotate the posed hand so the item
  // follows the aim direction while the elbow can bend naturally.
  // Roll is pinned: the barrel (-Y) follows the aim and the item's up (-Z) stays toward the chest's up, so a rifle never ends up upside down.
  { const yb = rollY.copy(direction).negate(), up0 = rollU.set(0, 1, 0); up0.addScaledVector(direction, -up0.dot(direction)); if (up0.lengthSq() < 1e-4) up0.set(0, 0, -1).addScaledVector(direction, direction.z); up0.normalize();
    const zb = rollZ.copy(up0).negate(), xb = rollX.crossVectors(yb, zb); orientation.setFromRotationMatrix(rollM.makeBasis(xb, yb, zb)); }
  inverse.copy(primary.up.quaternion).multiply(primary.lo.quaternion).invert();
  gun.quaternion.identity().slerp(inverse.multiply(orientation), blend);
}
