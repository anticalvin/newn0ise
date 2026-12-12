// First-person arms made from the player's own character: the skinned builder body (the Character page, MakeHuman mesh and 163-bone rig), cut down to the triangles that belong to the arms
// and hands, then posed by two-bone IK onto the grip frames that fphands.js already computes (weapon grips, reload hand frames, interact, mantle).
//   - Triangles are kept when every vertex is dominated by a shoulder, upper arm, forearm, wrist, metacarpal or finger bone (works for body, sleeves and gloves alike), so clothes, skin colour,
//     sleeves and the player's own look come through; the torso, head and legs are never drawn.
//   - The arm is scaled so its real length matches fphands' solver (ARM.upper + ARM.fore), the shoulder bone is placed at the camera-space shoulder anchor, the elbow comes from the
//     same two-bone solve and pole as the fallback arms, each segment is aimed (swing only, like rigimport.js), and the wrist takes the grip frame's orientation.
//   - Fingers curl about the hand's own across axis, so the fingers wrap a grip in the direction of the palm, on either hand.
// If the template is missing or a bone cannot be found, nothing here is drawn and fphands.js keeps its procedural arms.
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { ARM } from './fphands.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const key = n => String(n).replace(/[.\s_]/g, '').toLowerCase();
const ARMRE = /^(shoulder01|upperarm0[12]|lowerarm0[12]|wrist|metacarpal\d|finger\d-\d)[lr]$/;
const SIDE = { L: 'l', R: 'r' };

export function createSkinArms(app, hands) {
  const S = { group: new THREE.Group(), ready: false, error: null, tris: 0, bones: 0, T: null, sides: {}, lastT: null };
  S.group.name = 'skinnedArms'; S.group.visible = false;
  // ---- build: clone the template, keep only arm triangles, index the bones ----
  S.build = T => {
    S.dispose(); S.error = null; if (!T || !T.root) { S.error = 'no template'; return false; }
    try {
      const root = skClone(T.root); root.updateMatrixWorld(true); const byKey = new Map(); root.traverse(o => { if (o.isBone) byKey.set(key(o.name), o); });
      const need = side => ['upperarm01', 'lowerarm01', 'wrist', 'finger31', 'finger11', 'finger51'].map(n => (n.startsWith('finger') ? n.replace(/^finger(\d)(\d)$/, 'finger$1-$2') : n) + side);
      for (const sd of ['l', 'r']) for (const n of need(sd)) if (!byKey.has(key(n))) { S.error = 'missing bone ' + n; return false; }
      let tris = 0, kept = 0;
      root.traverse(m => {
        if (!m.isMesh) return;
        if (!m.isSkinnedMesh) { m.visible = false; return; }   // eyes, hair cards and the like hang off the head
        const g = m.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = m.skeleton.bones; if (!si || !sw) { m.visible = false; return; }
        const dom = new Uint8Array(si.count);
        for (let i = 0; i < si.count; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > w) { w = ww; b = si.getComponent(i, k); } } dom[i] = ARMRE.test(key(bones[b] ? bones[b].name : '')) ? 1 : 0; }
        const idx = g.index ? g.index.array : null, n = idx ? idx.length : si.count, out = [];
        for (let i = 0; i < n; i += 3) { const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2; tris++; if (dom[a] && dom[b] && dom[c]) { out.push(a, b, c); kept++; } }
        if (!out.length) { m.visible = false; return; }
        g.setIndex(out); g.clearGroups(); m.geometry = g; m.frustumCulled = false; m.castShadow = false;
        const mats = Array.isArray(m.material) ? m.material : [m.material]; m.material = Array.isArray(m.material) ? mats.map(x => x.clone()) : m.material.clone();
        for (const mt of [].concat(m.material)) { mt.side = THREE.FrontSide; }
      });
      if (!kept) { S.error = 'no arm triangles'; return false; }
      S.tris = kept; S.total = tris;
      // the body faces +z (its left side is +x); the viewmodel looks down -z, so turn it round before any rest data is read (T.facing covers a model that faces the other way)
      root.rotation.y = Math.PI + (T.facing || 0); root.updateMatrixWorld(true);
      // rest data (group space with the clone at the origin, before scaling)
      const wp = b => b.getWorldPosition(V()), wq = b => b.getWorldQuaternion(Q());
      const sides = {};
      for (const sd of ['l', 'r']) {
        const up = byKey.get(key('upperarm01' + sd)), lo = byKey.get(key('lowerarm01' + sd)), wr = byKey.get(key('wrist' + sd));
        const fingers = []; for (let f = 1; f <= 5; f++) { const ch = []; for (let j = 1; j <= 3; j++) { const b = byKey.get(key('finger' + f + '-' + j + sd)); if (b) ch.push(b); } fingers.push(ch); }
        const all = []; up.traverse(o => { if (o.isBone) all.push(o); });
        const a = wp(up).distanceTo(wp(lo)), c = wp(lo).distanceTo(wp(wr));
        const f = wp(fingers[2][0]).sub(wp(wr)).normalize(), thumbSide = wp(fingers[0][0]).sub(wp(fingers[2][0])); thumbSide.addScaledVector(f, -thumbSide.dot(f)).normalize();
        // palm normal from forward and thumb with the chirality of that hand (right: t x f, left: f x t; a right palm-down hand points forward with the thumb toward the body)
        const n = sd === 'r' ? V().crossVectors(thumbSide, f) : V().crossVectors(f, thumbSide);
        sides[sd] = { up, lo, wr, fingers, a, c, all, rest: new Map(all.map(b => [b, { q: b.quaternion.clone(), p: b.position.clone(), wq: wq(b), wp: wp(b) }])), f0: f, n0: n.normalize(), t0: thumbSide,
          dirUp: wp(lo).sub(wp(up)).normalize(), dirLo: wp(wr).sub(wp(lo)).normalize(), wrRestQ: wq(wr) };
      }
      const k = (ARM.upper + ARM.fore) / (sides.l.a + sides.l.c); root.scale.setScalar(k); root.updateMatrixWorld(true);
      S.k = k; S.mid = wp(sides.l.up).add(wp(sides.r.up)).multiplyScalar(0.5); S.sides = sides; S.root = root; S.group.add(root); S.T = T; S.bones = byKey.size; S.ready = true; return true;
    } catch (e) { S.error = String(e && e.message || e); S.ready = false; return false; }
  };
  S.dispose = () => { if (S.root) { S.root.traverse(n => { if (n.isMesh) { for (const m of [].concat(n.material)) m.dispose(); n.geometry.dispose(); } }); S.group.remove(S.root); } S.root = null; S.ready = false; S.sides = {}; S.group.visible = false; };
  // ---- pose (everything in group space: the space fphands.js computes its hand frames in) ----
  const qa = Q(), qg = Q(), gInv = new THREE.Matrix4(), gqInv = Q(), tmpV = V(), basis = new THREE.Matrix4(), sc = V();
  const gP = b => b.getWorldPosition(V()).applyMatrix4(gInv), gQ = b => b.getWorldQuaternion(Q()).premultiply(gqInv);
  const setGQ = (bone, q) => { bone.parent.updateWorldMatrix(true, false); const pg = bone.parent.getWorldQuaternion(Q()).premultiply(gqInv); bone.quaternion.copy(pg.invert().multiply(q)); bone.updateMatrixWorld(true); };
  const aim = (bone, restDir, want, restWQ) => setGQ(bone, qa.setFromUnitVectors(restDir, want).multiply(restWQ).clone());
  // two-bone elbow, same plane convention as fphands.js
  const elbowOf = (s, w, pol, a, c, out) => {
    const d = V().copy(w).sub(s), len = Math.min(d.length(), a + c - 0.004); d.normalize(); const along = (a * a + len * len - c * c) / (2 * len), h = Math.sqrt(Math.max(0, a * a - along * along));
    tmpV.copy(pol).addScaledVector(d, -pol.dot(d)).normalize(); return out.copy(s).addScaledVector(d, along).addScaledVector(tmpV, h);
  };
  const SHO = { l: V().set(-0.21, -0.34, 0.16), r: V().set(0.21, -0.34, 0.16) }, POLE = { l: V().set(-0.55, -1, 0.35).normalize(), r: V().set(0.55, -1, 0.35).normalize() };
  const CURL = [[0.55, 0.6, 0.5], [0.95, 1.25, 0.8], [1.0, 1.3, 0.85], [1.0, 1.3, 0.85], [1.05, 1.3, 0.8]];
  // right-handed frame from forward f, palm normal n, thumb side t: x = t, y = -n, z = x cross y
  const frame = (f, n, t) => { const y = V().copy(n).negate(), z = V().crossVectors(t, y); void f; basis.makeBasis(t, y, z); return new THREE.Quaternion().setFromRotationMatrix(basis); };
  // A: the fphands arm record {wrist, q (hand frame), curl, thumb}; H: the hands state (grip, mantle)
  const poseSide = (sd, A, H) => {
    const R = S.sides[sd]; if (!R) return;
    for (const [b, r] of R.rest) { b.quaternion.copy(r.q); b.position.copy(r.p); }
    S.root.updateMatrixWorld(true);   // the whole body sits rigidly behind the camera (see update), so vertices shared with the torso never stretch
    const a = R.a * S.k, c = R.c * S.k, sp = gP(R.up);
    // hand frame: forward -Z of the grip frame; its palm normal (-Y) is kept when the hand holds something and blended to a relaxed inward palm when it does not
    const fwd = V().set(0, 0, -1).applyQuaternion(A.q), palG = V().set(0, -1, 0).applyQuaternion(A.q), inward = V().set(sd === 'l' ? 1 : -1, -0.35, 0), down = V().set(0, -1, 0);
    const free = inward.lerp(down, H.mantle || 0), w = Math.max(H.grip || 0, 0), pal = V().copy(free).lerp(palG, w);
    pal.addScaledVector(fwd, -pal.dot(fwd)).normalize();
    // the grip frame puts the palm centre on the grip axis; a real palm sits beside the grip (its surface on it), so back the hand off along the palm normal while holding
    const wp = A.wrist.clone().addScaledVector(pal, -0.032 * w);
    const ew = elbowOf(sp, wp, POLE[sd], a, c, V());
    aim(R.up, R.dirUp, ew.clone().sub(sp).normalize(), R.rest.get(R.up).wq);
    aim(R.lo, R.dirLo, wp.clone().sub(gP(R.lo)).normalize(), R.rest.get(R.lo).wq);
    const thumb = sd === 'r' ? V().crossVectors(fwd, pal) : V().crossVectors(pal, fwd);
    const tgt = frame(fwd, pal, thumb.normalize()), cur0 = frame(R.f0, R.n0, R.t0);
    setGQ(R.wr, qa.copy(tgt).multiply(cur0.invert()).multiply(R.wrRestQ).clone());
    // fingers curl about the across axis (forward x palm normal) of the live hand, toward the palm
    const axis = V().crossVectors(fwd, pal).normalize(), curl = Math.max(0, Math.min(1, A.curl)), th = Math.max(0, Math.min(1, A.thumb));
    for (let f = 0; f < 5; f++) {
      const amt = f === 0 ? th : curl;
      for (let j = 0; j < R.fingers[f].length; j++) {
        const b = R.fingers[f][j]; b.quaternion.copy(R.rest.get(b).q); b.updateMatrixWorld(true);
        qg.copy(gQ(b)); qa.setFromAxisAngle(axis, CURL[f][j] * amt * (f === 0 ? 0.8 : 1)).multiply(qg); setGQ(b, qa.clone());
      }
    }
    void sc;
  };
  // numbers for the tests: where the posed hand really is, in group space (fingers must curl toward the palm side, the thumb must sit on the anatomically correct side)
  S.metrics = () => {
    if (!S.ready) return null; S.group.updateWorldMatrix(true, true); gInv.copy(S.group.matrixWorld).invert(); const out = {};
    for (const sd of ['l', 'r']) {
      const R = S.sides[sd], wr = gP(R.wr), m1 = gP(R.fingers[2][0]), m3 = gP(R.fingers[2][2]), th = gP(R.fingers[0][0]), up = gP(R.up), lo = gP(R.lo);
      const f = m1.clone().sub(wr).normalize(), t = th.clone().sub(m1); t.addScaledVector(f, -t.dot(f)).normalize(); const pal = sd === 'r' ? V().crossVectors(t, f) : V().crossVectors(f, t);
      const tip = m3.clone().sub(m1); out[sd] = { up: up.toArray().map(x => +x.toFixed(3)), elbow: lo.toArray().map(x => +x.toFixed(3)), restA: +(R.a * S.k).toFixed(3), restC: +(R.c * S.k).toFixed(3), k: +S.k.toFixed(3), wrist: wr.toArray().map(x => +x.toFixed(3)), forward: f.toArray().map(x => +x.toFixed(2)), palm: pal.toArray().map(x => +x.toFixed(2)), curlToPalm: +tip.dot(pal).toFixed(3), tipFromBase: +tip.length().toFixed(3), upper: +up.distanceTo(lo).toFixed(3), fore: +lo.distanceTo(wr).toFixed(3) };
    }
    return out;
  };
  S.update = (H, hidden) => {
    if (!S.ready) { S.group.visible = false; return; }
    S.group.visible = !hidden; if (hidden) return; S.root.position.set(0, -0.34, 0.16).sub(S.mid); S.group.updateWorldMatrix(true, true); gInv.copy(S.group.matrixWorld).invert(); gqInv.setFromRotationMatrix(new THREE.Matrix4().extractRotation(S.group.matrixWorld)).invert();
    poseSide('l', H.L, H); poseSide('r', H.R, H);
  };
  return S;
}
