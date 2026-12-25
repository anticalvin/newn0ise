// Limb constraints for the block rig (the imported skeleton copies these poses): an arm may never pass through the trunk.
// The torso is an elliptical column around the chest's local axis (wider than deep); elbow and hand are tested in chest space and pushed out to its surface,
// then the arm is re-solved with a two-bone solution to the (possibly moved) hand, bending toward the push so the elbow clears the body.
import * as THREE from 'three';
import { twoBone } from './gait.js';

const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const S = new V(), El = new V(), H = new V(), H2 = new V(), pole = new V(), K = new V(), A = new V(), inv = new THREE.Matrix4(), qP = new Q(), qT = new Q(), qd = new Q(), v = new V(), eu = new E(0, 0, 0, 'XYZ');
export const TORSO = { y0: -0.3, y1: 0.43, ax: 0.2, az: 0.15, hx: 0.19, hz: 0.145 };   // chest-space column: elbow margin, then hand margin

// pushes a chest-space point out of the column; returns the penetration depth (0 when outside)
function pushOut(p, ax, az) {
  if (p.y < TORSO.y0 || p.y > TORSO.y1) return 0;
  const q = (p.x / ax) ** 2 + (p.z / az) ** 2; if (q >= 1) return 0;
  const k = 1 / Math.sqrt(Math.max(q, 1e-4)), x = p.x * k, z = p.z * k, d = Math.hypot(x - p.x, z - p.z); p.x = x * 1.01; p.z = z * 1.01; return d;
}
const angles = (dir, out) => { out.x = Math.atan2(-dir.z, -dir.y); out.z = Math.asin(clamp(dir.x, -1, 1)); return out; };
const AN = new V();

export function armsAvoidTorso(ch) {
  const chest = ch.chest; let moved = false;
  for (const arm of [ch.armR, ch.armL]) {
    chest.updateWorldMatrix(true, false); inv.copy(chest.matrixWorld).invert();
    arm.up.getWorldPosition(S).applyMatrix4(inv); arm.lo.getWorldPosition(El).applyMatrix4(inv); arm.end.getWorldPosition(H).applyMatrix4(inv);
    const e2 = El.clone(), h2 = H2.copy(H), d1 = pushOut(e2, TORSO.ax, TORSO.az), d2 = pushOut(h2, TORSO.hx, TORSO.hz);
    if (d1 + d2 < 1e-4) continue;
    // chest space -> world for the solve
    const toW = p => p.clone().applyMatrix4(chest.matrixWorld);
    const Sw = toW(S), Ew = toW(e2), Hw = toW(h2), a = S.distanceTo(El), b = El.distanceTo(H);
    pole.copy(Ew).sub(Sw); twoBone(Sw, Hw, a, b, pole, K, A);
    const up = arm.up, lo = arm.lo; up.parent.getWorldQuaternion(qP);
    v.copy(K).sub(Sw).normalize().applyQuaternion(qd.copy(qP).invert()); angles(v, AN); up.rotation.set(AN.x, up.rotation.y, AN.z); qT.copy(qP).multiply(qd.setFromEuler(up.rotation));
    v.copy(A).sub(K).normalize().applyQuaternion(qd.copy(qT).invert()); angles(v, AN); lo.rotation.set(AN.x, lo.rotation.y, AN.z); moved = true;
  }
  if (moved) ch.chest.updateMatrixWorld(true);
  void eu; return moved;
}

/** Put a hand on a point of the world: arm is ch.armR or ch.armL, `at` a scene position, w 0..1. The elbow keeps to the side it is on and drops a little, as an arm that bears weight does. */
const Tw = new V(), Pw = new V(), q0 = new Q(), q9 = new Q();
/* a foot on a wall or a rung: the ankle goes to a point in scene metres and the knee comes out in front and a little to the side */
export function stepTo(ch, leg, at, w) {
  if (!(w > .002)) return; leg.up.updateWorldMatrix(true, true); leg.up.getWorldPosition(S); leg.lo.getWorldPosition(El); leg.end.getWorldPosition(H); const a = S.distanceTo(El), b = El.distanceTo(H); Tw.set(at.x, at.y, at.z); H2.copy(H).lerp(Tw, w); const R = (a + b) * .995; if (H2.distanceTo(S) > R) H2.sub(S).setLength(R).add(S);
  const out = leg === ch.legR ? -1 : 1, y = ch.root.rotation.y; Pw.set(Math.sin(y) * .5 + Math.cos(y) * out * .55, .45, Math.cos(y) * .5 - Math.sin(y) * out * .55); twoBone(S, H2, a, b, Pw, K, A);
  leg.up.parent.getWorldQuaternion(q0); v.copy(K).sub(S).normalize().applyQuaternion(q9.copy(q0).invert()); angles(v, AN); leg.up.rotation.set(AN.x, 0, AN.z); q0.multiply(q9.setFromEuler(leg.up.rotation));
  v.copy(A).sub(K).normalize().applyQuaternion(q9.copy(q0).invert()); angles(v, AN); leg.lo.rotation.set(AN.x, 0, AN.z); leg.end.rotation.set(-.35, 0, 0); leg.up.updateMatrixWorld(true);
}
export function reachTo(ch, arm, at, w) {
  if (!(w > .002)) return; arm.up.updateWorldMatrix(true, true); arm.up.getWorldPosition(S); arm.lo.getWorldPosition(El); arm.end.getWorldPosition(H);
  const a = S.distanceTo(El), b = El.distanceTo(H); Tw.set(at.x, at.y, at.z); H2.copy(H).lerp(Tw, w); const R = (a + b) * .995; if (H2.distanceTo(S) > R) H2.sub(S).setLength(R).add(S);
  const out = arm === ch.armR ? -1 : 1, y = ch.root.rotation.y; Pw.copy(El).sub(S); Pw.x += Math.cos(y) * out * .16; Pw.z -= Math.sin(y) * out * .16; Pw.y -= .12; twoBone(S, H2, a, b, Pw, K, A);
  arm.up.parent.getWorldQuaternion(q0); v.copy(K).sub(S).normalize().applyQuaternion(q9.copy(q0).invert()); angles(v, AN); arm.up.rotation.set(AN.x, 0, AN.z); q0.multiply(q9.setFromEuler(arm.up.rotation));
  v.copy(A).sub(K).normalize().applyQuaternion(q9.copy(q0).invert()); angles(v, AN); arm.lo.rotation.set(AN.x, 0, AN.z); arm.up.updateMatrixWorld(true);
}
