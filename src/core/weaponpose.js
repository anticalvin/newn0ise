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

/* how a body carries itself behind each kind of gun. blade: how far the chest turns side on; drop, tip, nose: the head comes down, over and forward to the sights. Metres in chest space, right-handed (mirrored for the left). */
const STANCE = {
  long: { blade: .52, pocket: [.15, .3, .085], drop: .1, tip: .2, ready: [.2, .02, .19], point: [.44, -.78, .45], run: [.15, .2, .2], runPoint: [.8, .2, .56] },
  hand: { blade: .2, out: [.03, .365, .5], drop: .07, tip: .05, ready: [.27, -.17, .13], point: [.05, -.96, .26], run: [.25, .03, .24], runPoint: [.05, -.25, .96] },
};
const up = new THREE.Vector3(), side = new THREE.Vector3(), pt = new THREE.Vector3(), rest = new THREE.Vector3(), cq = new THREE.Quaternion();
const hangQ = new THREE.Quaternion(), hangX = new THREE.Vector3(1, 0, 0);
const palm = () => ({ w: 0, p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3() });

export function poseWeapon(character, dt, state) {
  const { gun, chest } = character;
  const grips = character.grips ||= { R: palm(), L: palm() };
  if (!gun) { grips.R.w = grips.L.w = 0; character.supW = 0; return; }
  const sign = character.handedness === 'left' ? 1 : -1, right = sign < 0;
  const primary = right ? character.armR : character.armL, secondary = right ? character.armL : character.armR;
  const input = state.weaponPose, long = isLongGrip(character.gunKind), Q = STANCE[long ? 'long' : 'hand'], rig = character.gunRig;
  // Both arms and the gun are solved whenever a weapon is held and no action owns the body: carried low while standing or walking, across the body at a run, up in the shoulder or out on both arms on the aim.
  const aiming = !!input?.direction && ['aim', 'fire', 'reload', 'obstructed'].includes(input.mode), damp = THREE.MathUtils.damp;
  /* Nobody is looking down it: the arm hangs all the way down and swings as it likes (soma/sway.js), the gun in the hand at the end of it. Only a long gun at a run goes across the body, in both hands. */
  const working = aiming || !!input?.support || input?.mode === 'guard' || long && input?.mode === 'run';
  character.aimW = damp(character.aimW || 0, input && working && !state.act ? 1 : 0, working ? 15 : 6.5, dt); character.holdK = damp(character.holdK ?? 1, state.act ? 0 : 1, 14, dt);
  character.aimK = damp(character.aimK || 0, aiming ? 1 : 0, aiming ? 15 : 8, dt);
  character.runK = damp(character.runK || 0, input?.mode === 'run' ? 1 : 0, 9, dt);
  const blend = character.aimW, ak = character.aimK, rk = character.runK * (1 - ak);
  const G = grips[right ? 'R' : 'L'], H = grips[right ? 'L' : 'R'];
  const closed = () => { gun.updateWorldMatrix(true, true); (character.gunMount || gun).getWorldPosition(G.p); const barrel = rollU.set(0, -1, 0).applyQuaternion(gun.getWorldQuaternion(orientation)).normalize(), top = up.set(0, 0, -1).applyQuaternion(orientation).normalize(); side.crossVectors(top, barrel); G.w = Math.max(blend, character.holdK); G.f.copy(barrel).addScaledVector(top, -.12).normalize(); G.n.copy(side).multiplyScalar(-sign); return [barrel, top]; };
  /* at the end of a hanging arm a gun points at the ground a little ahead of you: a pistol nearly along the forearm, a long one tipped further so it clears the road */
  const bent = Math.max(0, -primary.lo.rotation.x), hang = hangQ.setFromAxisAngle(hangX, -((long ? .62 : .3) - bent * .35));
  if (blend < .002) { gun.quaternion.copy(hang); character.supW = 0; H.w = 0; closed(); return; }
  const recoil = input?.recoil || 0, obstruction = input?.obstruction || 0, reload = input?.mode === 'reload' ? input.reload : 0;

  // ---- the body goes behind the gun: side on, leaning in, the head down to the sights and still looking where you look ----
  const aim = input?.direction, k = ak * blend, head = character.headG;
  { const turn = sign * Q.blade * k, pitch = aim ? Math.asin(THREE.MathUtils.clamp(aim.y, -.95, .95)) : 0; character.aimP = damp(character.aimP || 0, pitch, 18, dt);
    chest.rotation.y += turn; chest.rotation.x += (.07 - character.aimP * .3 - recoil * .05) * k;
    if (head) { head.rotation.y -= turn; head.rotation.x += (Q.drop * 1.6 - character.aimP * .55) * k; head.rotation.z -= sign * Q.tip * k; } }
  chest.getWorldQuaternion(cq); inverse.copy(cq).invert();
  if (aim) direction.copy(aim).applyQuaternion(inverse); else direction.set(0, 0, 1);
  low.fromArray(Q.point); pt.fromArray(Q.runPoint); low.lerp(pt, rk); low.x *= -sign; low.normalize();
  if (ak < .999) { if (!aim) direction.copy(low); else direction.lerp(low, 1 - ak); }
  // The aim swings faster and wider than an arm can follow: keep it inside a cone in front of the body and chase it instead of snapping.
  { direction.normalize(); const lim = 1.25; if (Math.acos(THREE.MathUtils.clamp(direction.z, -1, 1)) > lim) { const c = Math.sin(lim) / Math.max(1e-4, Math.hypot(direction.x, direction.y)); direction.set(direction.x * c, direction.y * c, Math.cos(lim)); }
    const sm = character._aimDir || (character._aimDir = direction.clone()); if (blend < .05) sm.copy(direction); else sm.lerp(direction, 1 - Math.exp(-dt * (ak > .5 ? 26 : 14))).normalize(); direction.copy(sm); }
  character.trig = Math.max(0, (character.trig || 0) - dt * 7); if (recoil > .55) character.trig = 1;   // the trigger finger squeezes on a shot and lets go
  direction.y = THREE.MathUtils.clamp(direction.y + recoil * (long ? .05 : .13) - obstruction * .54 + reload * .3 + (input?.move?.pitch || 0), -.95, .92); direction.normalize();

  // ---- where the grip is: the butt in the shoulder, or both arms out in front of the eyes ----
  const butt = rig?.butt ?? .27, breathe = Math.sin((character.t || 0) * 1.7) * .004;
  if (long) { main.fromArray(Q.pocket); main.x *= sign; main.addScaledVector(direction, butt - .045 - recoil * .035 - obstruction * .16 - reload * .05); }
  else { main.set(0, Q.out[1], 0).addScaledVector(direction, Q.out[2] - recoil * .06 - obstruction * .2 - reload * .16); main.x += sign * Q.out[0]; }
  main.y += breathe - reload * .07;
  if (input?.move) {
    main.addScaledVector(direction, input.move.reach);
    main.y += input.move.lift;
  }
  rest.fromArray(Q.ready); pt.fromArray(Q.run); rest.lerp(pt, rk); rest.x *= sign; rest.y += breathe + Math.sin((character.ph || 0) * 2) * .012 * Math.min(1, state.speed || 0); main.lerp(rest, 1 - ak);

  // ---- the other hand: under the fore-end, round the pistol hand, or wherever the reload sends it (weaponanim.js) ----
  const anchor = name => {   // [metres along the barrel from the grip, metres down, metres toward the body]
    const f = rig ? rig.lhand : null;
    if (name === 'fore') return long ? f ? [Math.min(-f[2], butt + .06), -f[1] - .012, 0] : [.24, .02, 0] : [.03, .03, 0];
    if (name === 'mag') return rig ? [-rig.lmag[2], -rig.lmag[1] - .03, 0] : [.02, .15, 0];
    if (name === 'pouch') return [-.05, .36, .12];
    if (name === 'slide') return rig ? [-rig.sight[2] - .03, -rig.sight[1] * .8, 0] : [-.02, -.05, 0];
    if (name === 'port') return [.1, .08, 0];
    if (name === 'cyl') return [.06, .02, 0];
    return [0, 0, 0];
  };
  const sp = input?.support, a0 = anchor(sp ? sp[0] : 'fore'), a1 = anchor(sp ? sp[1] : 'fore'), kk = sp ? sp[2] : 0, mix = j => a0[j] + (a1[j] - a0[j]) * kk;
  character.supW = damp(character.supW || 0, long || sp || aiming ? 1 : 0, 12, dt); const sw = character.supW * blend;   // a pistol carried low is in one hand; the other arm swings
  up.set(0, 1, 0).addScaledVector(direction, -direction.y).normalize(); if (up.lengthSq() < .5) up.set(0, 0, -1); side.crossVectors(up, direction);   // side: the character's left
  const place = () => support.copy(main).addScaledVector(direction, mix(0) + .048).addScaledVector(up, -mix(1)).addScaledVector(side, -sign * (mix(2) + reload * .02)); place();
  // keep the gun where the off hand can reach it
  { const lim = secondary.lo.position.length() + secondary.end.position.length() - .03, far = Math.max(0, support.distanceTo(secondary.up.position) - lim); if (!sp && far && sw > .5) { main.addScaledVector(direction, -Math.min(.16, far * 1.15)); place(); } }
  solveArm(primary, main, pole.set(sign * (long ? .8 : .4), -1, -.25), blend);
  solveArm(secondary, support, pole.set(-sign * (long ? .35 : .6), -1, -.1), sw);

  armsAvoidTorso(character);   // before the gun is turned, so it still follows the aim after the arms are kept out of the trunk
  // The mount points down local -Y. Counter-rotate the posed hand so the barrel (-Y) follows the aim and the gun's up (-Z) stays up: it is never upside down.
  { const yb = rollY.copy(direction).negate(), zb = rollZ.copy(up).negate(), roll = ((sp ? reload * .5 : 0) + (input?.move?.roll || 0)) * sign + (1 - ak) * (long ? .28 : 0) * sign; if (roll) zb.applyAxisAngle(direction, roll); rollX.crossVectors(yb, zb); orientation.setFromRotationMatrix(rollM.makeBasis(rollX, yb, zb)); }
  inverse.copy(primary.up.quaternion).multiply(primary.lo.quaternion).invert();
  gun.quaternion.copy(hang).slerp(inverse.multiply(orientation), blend);

  // ---- the palms: a skinned hand (rigimport.js) closes round these, so it holds the gun and not the air beside it ----
  const [barrel, top] = closed();
  secondary.end.getWorldPosition(H.p); H.w = sw;
  if (long) { H.f.copy(barrel).multiplyScalar(.62).addScaledVector(side, sign * .72).addScaledVector(top, .16).normalize(); H.n.copy(top); H.p.addScaledVector(top, -.005); }
  else { H.f.copy(barrel).addScaledVector(side, sign * .42).addScaledVector(top, -.1).normalize(); H.n.copy(side).multiplyScalar(sign); if (!sp) H.p.addScaledVector(side, -sign * .028); }
}
