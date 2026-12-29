// Hands that hold the game's guns the way the Character builder does (hx/gripfit.js): where the hand sits on the gun, and fingers closed on the gun's own surface.
// Solved once per gun, side and hand size, and shared, so a street full of armed people costs one solve each kind.
import * as THREE from 'three';
import { handFrame } from '../hx/hold.js';
import { mainGrip, offGrip, palmSkin } from '../hx/gripfit.js';
import { PROPS } from '../hx/props.js';
const D = Math.PI / 180, fits = new Map(), soups = new Map(), v = new THREE.Vector3(), m = new THREE.Matrix4(), T = new THREE.Matrix4();

function soup(rig, kind) {
  if (soups.has(kind)) return soups.get(kind); const t = []; rig.group.updateWorldMatrix(true, true); const inv = rig.group.matrixWorld.clone().invert();
  rig.group.traverse(o => { if (!o.isMesh || !o.visible) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count; m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m); t.push(v.x, v.y, v.z); } });
  soups.set(kind, t); return t;
}
/** The hand of a rig at rest, in root space. joints: {'f-j': [x,y,z]}, wrist: Vector3 */
export function restHand(sd, joints, wrist) {
  const J = (f, j) => joints[f + '-' + j], k = J(3, 1), size = Math.hypot(k[0] - wrist.x, k[1] - wrist.y, k[2] - wrist.z) / 0.092, F = handFrame(J), tip = f => { const a = J(f, 2), b = J(f, 3); return b.map((x, i) => x + (x - a[i]) * 0.8); };
  return { sd, J, F, tip, size, skin: palmSkin(F, size), wrist: wrist.clone(), id: sd + Math.round(size * 60) + '/' + wrist.toArray().map(x => Math.round(x * 100)) };
}
/** How this hand holds this gun: { inv: matrix from the hand's rest space to the gun, curl: 15 radians (NaN = leave it) } or null when the gun is not one we know. */
export function gunGrip(rig, kind, hand, main) {
  const d = PROPS[kind]; if (!d || !d.trigger || !rig || !rig.group) return null; const key = kind + (main ? 'm' : 'o') + hand.id; if (fits.has(key)) return fits.get(key); let out = null;
  try {
    const t = soup(rig, kind), g = main ? mainGrip(hand, t, d, kind) : offGrip(hand, t, d, rig.lhand), inv = g.m.clone().invert(); if (!main) inv.premultiply(g.frame);
    const curl = new Float32Array(15).fill(NaN); for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) curl[(f + 1) * 3 + j] = g.shape.f[f][j] * D; out = { inv, curl };
  } catch (e) { console.warn('gun hands', kind, e); }
  fits.set(key, out); if (fits.size > 160) fits.delete(fits.keys().next().value); return out;
}
/** Where that puts the hand now: turn from rest (q) and wrist (p), in root space. */
export function handOnGun(g, rig, rinv, hand, q, p) { T.multiplyMatrices(rinv, rig.group.matrixWorld).multiply(g.inv); T.decompose(p, q, v); p.copy(hand.wrist).applyMatrix4(T); }
