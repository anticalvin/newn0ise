// Arm lengths and joint positions come from the rendered rig. Solve in chest space so the
// same targets work under torso animation, character scaling and imported rig retargeting.
import * as THREE from 'three';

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
const pole = new THREE.Vector3(), orientation = new THREE.Quaternion(), inverse = new THREE.Quaternion();
export const isLongGrip = kind => longGrip.has(kind);

export function poseWeapon(character, dt, state) {
  const { gun, chest } = character;
  if (!gun) return;
  const sign = character.handedness === 'left' ? 1 : -1;
  const primary = sign < 0 ? character.armR : character.armL;
  const secondary = sign < 0 ? character.armL : character.armR;
  const input = state.weaponPose;
  const weight = input && ['aim', 'fire', 'reload', 'obstructed'].includes(input.mode) && !state.act ? 1 : 0;
  character.aimW = THREE.MathUtils.damp(character.aimW || 0, weight, 16, dt);
  const blend = character.aimW;
  if (blend < .002) { gun.quaternion.identity(); return; }

  const aim = input?.direction;
  chest.getWorldQuaternion(inverse).invert();
  if (aim) direction.copy(aim).applyQuaternion(inverse);
  else direction.set(0, 0, 1);
  const obstruction = input?.obstruction || 0, reload = input?.mode === 'reload' ? input.reload : 0;
  const recoil = input?.recoil || 0;
  direction.y = THREE.MathUtils.clamp(direction.y + recoil * .12 - obstruction * .54 + reload * .38, -.9, .85);
  direction.normalize();
  const reach = (isLongGrip(character.gunKind) ? .38 : .43) - obstruction * .2 - recoil * .075 - reload * .2;
  main.set(sign * .085, .29, 0).addScaledVector(direction, reach);
  solveArm(primary, main, pole.set(sign * .8, -1, -.3), blend);

  const gap = isLongGrip(character.gunKind) ? .2 : .035;
  support.copy(main).addScaledVector(direction, gap);
  support.x -= sign * (.05 + reload * .07);
  support.y -= .035 + reload * .19;
  solveArm(secondary, support, pole.set(-sign, -.85, -.15), blend);

  // The mount points down local -Y. Counter-rotate the posed hand so the item
  // follows the aim direction while the elbow can bend naturally.
  orientation.setFromUnitVectors(down, direction);
  inverse.copy(primary.up.quaternion).multiply(primary.lo.quaternion).invert();
  gun.quaternion.identity().slerp(inverse.multiply(orientation), blend);
}
