// The hand that holds the phone is the character's own hand. The hand, wrist and forearm (with whatever sleeve covers them) are cut out of the player's skinned body, posed once on the CPU
// around the handset, and kept as plain meshes: no second skeleton, no per-frame cost, and the same skin, nails and clothes you see on the character.
// Everything below is in phone space: x right, y up, z out of the screen, metres, origin in the middle of the glass.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Right hand. knuckle: where the middle knuckle sits; aim: wrist to knuckle; each finger lists the way its three bones point: across the back, round the far edge, up beside it.
export const GRIP = {
  knuckle: [0.012, -0.032, -0.0315], aim: [-0.42, 0.9, -0.05], palm: [-0.6, 0.05, 0.8], fore: [-0.3, 0.93, -0.2],
  fingers: { 2: [[-0.62, 0.78, -0.02], [-0.66, 0.75, -0.02], [-0.7, 0.7, 0]], 3: [[-0.97, 0.2, 0.08], [-0.96, 0.1, 0.24], [-0.3, 0.05, 0.95]], 4: [[-0.99, 0.02, 0.14], [-0.95, 0, 0.32], [-0.3, 0, 0.95]], 5: [[-0.97, -0.1, 0.22], [-0.93, -0.06, 0.36], [-0.35, 0, 0.94]] },
  thumb: [[0.04, 0.93, 0.38], [-0.1, 0.97, 0.16], [-0.1, 0.99, -0.06]],
};
const HAND = 0.092;   // wrist to middle knuckle of an average adult hand

const armBone = n => /^(lowerarm|wrist|metacarpal|finger)/.test(n);
/** The right (or left) hand of a skinned character, wrapped round the phone. Returns a group in phone space, or null when the model has no such hand. */
export function gripHand(model, side = 'R', G = GRIP) {
  const skins = []; model.traverse(o => { if (o.isSkinnedMesh && o.skeleton && !o.userData.noGrip) skins.push(o); });
  const body = skins.find(m => m.skeleton.bones.some(b => b.name === 'wrist.' + side || b.name === 'wrist' + side)); if (!body) return null;
  const tail = '.' + side, key = n => n.replace(/\.?([LR])$/, '.$1'), rest = new Map(), dir = new Map(), D = new Map(), mirror = side === 'L' ? -1 : 1;
  body.skeleton.bones.forEach((b, i) => rest.set(key(b.name), V().setFromMatrixPosition(new THREE.Matrix4().copy(body.skeleton.boneInverses[i]).invert())));
  const J = n => rest.get(n + tail); if (!['wrist', 'lowerarm01', 'finger1-1', 'finger2-1', 'finger3-1', 'finger5-1', 'finger3-3'].every(J)) return null;
  // rest frame of the hand: along the middle finger, towards the thumb, out of the palm; and the rotation and scale that carry it into the grip
  const W = J('wrist'), K = J('finger3-1'), f = K.clone().sub(W), scale = HAND / f.length(); f.normalize();
  const a = J('finger2-1').clone().sub(J('finger5-1')); a.addScaledVector(f, -a.dot(f)).normalize(); const n = V().crossVectors(a, f).multiplyScalar(mirror);
  const vec = p => V(p[0] * mirror, p[1], p[2]).normalize(), F = vec(G.aim), N = vec(G.palm); N.addScaledVector(F, -N.dot(F)).normalize(); const A = V().crossVectors(F, N).multiplyScalar(mirror);
  const from = new THREE.Matrix4().makeBasis(a, f, n), to = new THREE.Matrix4().makeBasis(A, F, N), R = to.multiply(from.clone().transpose()), back = R.clone().transpose();
  // fingertips: the last bone has no child, so its direction comes from the skin it moves
  const P = body.geometry.attributes.position, SI = body.geometry.attributes.skinIndex, SW = body.geometry.attributes.skinWeight, sum = new Map(), at = V();
  for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) { if (SW.getComponent(i, k) < 0.6) continue; const nm = key(body.skeleton.bones[SI.getComponent(i, k)].name); if (!nm.endsWith('-3' + tail)) continue; const s = sum.get(nm) || { p: V(), n: 0 }; s.p.add(at.fromBufferAttribute(P, i)); s.n++; sum.set(nm, s); }
  const turn = (joint, moved, q) => new THREE.Matrix4().makeTranslation(moved.x, moved.y, moved.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-joint.x, -joint.y, -joint.z));
  const bend = (name, d0, target, parent) => { const j = J(name), q = new THREE.Quaternion().setFromUnitVectors(d0, target); D.set(name + tail, turn(j, j.clone().applyMatrix4(parent), q)); return D.get(name + tail); };
  const I = new THREE.Matrix4();
  for (const i of [1, 2, 3, 4, 5]) {
    let up = I; const want = i === 1 ? G.thumb : G.fingers[i];
    for (let s = 1; s <= 3; s++) {
      const name = `finger${i}-${s}`, j = J(name), end = s < 3 ? J(`finger${i}-${s + 1}`) : (sum.get(name + tail) || {}).p; if (!j || !end) continue;
      const d0 = s < 3 ? end.clone().sub(j).normalize() : end.clone().multiplyScalar(1 / sum.get(name + tail).n).sub(j).normalize();
      up = bend(name, d0, vec(want[s - 1]).transformDirection(back), up); dir.set(name, up);
    }
  }
  { const d0 = W.clone().sub(J('lowerarm01')).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d0, vec(G.fore).transformDirection(back)), m = turn(W, W, q), half = turn(W, W, new THREE.Quaternion().slerp(q, 0.75)); D.set('lowerarm01' + tail, m); D.set('lowerarm02' + tail, half); }
  const place = new THREE.Matrix4().makeTranslation(G.knuckle[0] * mirror, G.knuckle[1], G.knuckle[2]).multiply(new THREE.Matrix4().makeScale(scale, scale, scale)).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-K.x, -K.y, -K.z));
  const g = new THREE.Group(); g.name = 'phoneHand.' + side; g.userData.joints = {};
  for (const i of [1, 2, 3, 4, 5]) g.userData.joints[i] = [1, 2, 3, 4].map(s => { const nm = `finger${i}-${Math.min(3, s)}` + tail, p = s < 4 ? rest.get(nm) : sum.get(nm) && sum.get(nm).p.clone().multiplyScalar(1 / sum.get(nm).n), m = D.get(nm); return p && m ? p.clone().applyMatrix4(m).applyMatrix4(place).toArray().map(x => +x.toFixed(4)) : null; });
  for (const m of skins) { const part = cut(m, D, place, tail, key, I); if (part) g.add(part); }
  return g.children.length ? g : null;
}

function cut(mesh, D, place, tail, key, I) {
  const G = mesh.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight; if (!SI || !SW || !P) return null;
  const mine = mesh.skeleton.bones.map(b => { const n = key(b.name); return n.endsWith(tail) && armBone(n); }), mats = mesh.skeleton.bones.map(b => D.get(key(b.name)) || I);
  const inside = new Uint8Array(P.count); let any = 0; for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (mine[SI.getComponent(i, k)]) w += SW.getComponent(i, k); if (w > 0.5) { inside[i] = 1; any++; } } if (!any) return null;
  const idx = G.index, count = idx ? idx.count : P.count, at = i => idx ? idx.getX(i) : i, map = new Map(), pos = [], nor = [], uv = [], out = [], v = V(), q = V(), t = V(), nm = V(), M = new THREE.Matrix4().multiplyMatrices(place, mesh.bindMatrix), groups = G.groups.length ? G.groups : [{ start: 0, count, materialIndex: 0 }], ranges = [];
  const add = i => { let j = map.get(i); if (j != null) return j; q.set(0, 0, 0); nm.set(0, 0, 0); let ws = 0; v.fromBufferAttribute(P, i); for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (!w) continue; ws += w; const m = mats[SI.getComponent(i, k)]; q.addScaledVector(t.copy(v).applyMatrix4(m), w); if (N) nm.addScaledVector(t.fromBufferAttribute(N, i).transformDirection(m), w); }
    q.multiplyScalar(1 / (ws || 1)).applyMatrix4(M); nm.transformDirection(M); j = pos.length / 3; map.set(i, j); pos.push(q.x, q.y, q.z); nor.push(nm.x, nm.y, nm.z); if (U) uv.push(U.getX(i), U.getY(i)); return j; };
  for (const r of groups) { const s0 = out.length; for (let i = r.start; i < Math.min(count, r.start + r.count); i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (inside[a] && inside[b] && inside[c]) out.push(add(a), add(b), add(c)); } if (out.length > s0) ranges.push([s0, out.length - s0, r.materialIndex || 0]); }
  if (!out.length) return null;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (U) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(out);
  const own = m => { const c = m.clone(); c.transparent = false; c.depthWrite = true; c.opacity = 1; if (c.emissive) c.emissive.setScalar(0); return c; }, many = Array.isArray(mesh.material); if (many) for (const r of ranges) geo.addGroup(...r);
  const o = new THREE.Mesh(geo, many ? mesh.material.map(own) : own(mesh.material)); o.name = 'grip.' + mesh.name; o.frustumCulled = false; return o;
}

/** How far the hand reaches over the glass, in metres: 0 means nothing covers the screen. Used by the test. */
export function covers(group, halfW, halfH) {
  let worst = 0; group.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < 0.001 || Math.abs(x) > halfW || Math.abs(y) > halfH) continue; worst = Math.max(worst, Math.min(halfW - Math.abs(x), halfH - Math.abs(y))); } }); return worst;
}
