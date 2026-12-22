// First-person arms. A dedicated arm rig: two-bone IK (upper arm and forearm with a real elbow) from fixed shoulders behind the camera to a jointed hand
// (palm, four fingers with three joints, a two-joint thumb) that wraps the weapon's grips. Skin and sleeve colours come from the player's character
// (character.mats: jacket, pants, skin; the builder characters expose the same), so the arms are the character's arms.
// Drawn in the viewmodel scene (weapons.js) in camera space with its own near plane, so nothing clips.
// The weapon hands the rig two grip frames in camera space ({p, q} per hand): the right hand takes the pistol grip, the left the fore-end, a magazine or the slide,
// whatever the reload choreography (weaponanim.js) asks for. Unarmed, the hands rest low; interact reaches, mantle pushes up, equip lifts.
import * as THREE from 'three';

const ease = (a, b, k) => a + (b - a) * k, damp = (dt, r) => 1 - Math.exp(-r * dt);
const UP = new THREE.Vector3(0, 1, 0), V = () => new THREE.Vector3();
export const ARM = { upper: 0.3, fore: 0.28 };

function limb(sleeve, r0, r1) { const g = new THREE.CylinderGeometry(r1, r0, 1, 14, 1); const m = new THREE.Mesh(g, sleeve); m.frustumCulled = false; return m; }
// a hand: the palm lies in XZ, fingers extend toward -Z and curl toward -Y (the palm side); the thumb sits on +X
export function makeHand(skin) {
  const g = new THREE.Group(), palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.03, 4, 12), skin); palm.rotation.z = Math.PI / 2; palm.scale.set(0.5, 1, 1.35); g.add(palm); palm.position.z = -0.002;   // a rounded, flattened palm
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const x = -0.031 + i * 0.0205, L = [0.036, 0.026, 0.02].map(l => l * (i === 0 || i === 3 ? 0.92 : 1)), root = new THREE.Group(); root.position.set(x, 0, -0.042); g.add(root);
    let parent = root; const js = [];
    for (let j = 0; j < 3; j++) { const pivot = new THREE.Group(); parent.add(pivot); const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088 - j * 0.0008, L[j], 6, 16), skin); cap.rotation.x = Math.PI / 2; cap.position.z = -L[j] / 2; pivot.add(cap); const next = new THREE.Group(); next.position.z = -L[j]; pivot.add(next); js.push(pivot); parent = next; }
    fingers.push(js);
  }
  const thumb = new THREE.Group(); thumb.position.set(0.04, -0.002, -0.012); g.add(thumb); const t1 = new THREE.Group(), t2 = new THREE.Group(); thumb.add(t1);
  { const c1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.034, 3, 8), skin); c1.rotation.x = Math.PI / 2; c1.position.z = -0.017; t1.add(c1); t2.position.z = -0.034; t1.add(t2); const c2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.028, 3, 8), skin); c2.rotation.x = Math.PI / 2; c2.position.z = -0.014; t2.add(c2); }
  g.traverse(n => { n.frustumCulled = false; });
  return { g, fingers, thumb, t1, t2, curl: 0, thumbOut: 0 };
}
function poseHand(h, curl, thumb) {   // curl 0 = open, 1 = closed around a grip; thumb 0 = along the hand, 1 = wrapped
  h.curl = curl; for (const js of h.fingers) { js[0].rotation.x = -curl * 1.25; js[1].rotation.x = -curl * 1.35; js[2].rotation.x = -curl * 0.9; }
  h.thumb.rotation.set(0.0, -0.55 + 0.55 * (1 - thumb), 0.0); h.t1.rotation.x = -thumb * 0.25; h.t2.rotation.x = -thumb * 0.7; h.thumb.rotation.y = -0.2 - 0.7 * (1 - thumb);
}

function makeArm(skin, sleeve, side) {
  const g = new THREE.Group(), upper = limb(sleeve, 0.034, 0.03), fore = limb(sleeve, 0.03, 0.025), elbow = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), sleeve), cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.03, 14), sleeve), hand = makeHand(skin);
  g.add(upper, fore, elbow, cuff, hand.g); g.traverse(n => { n.frustumCulled = false; });
  return { g, upper, fore, elbow, cuff, hand, side, p: V(), q: new THREE.Quaternion(), wrist: V(), curl: 0.3, thumb: 0.2, init: false };
}

export function createHands(app) {
  const H = { group: new THREE.Group(), L: null, R: null, t: 0, equipT: 0, reach: 0, reachT: 0, mantle: 0, mantleT: 0, grip: 0, interactT: 0, kind: 'neutral' };
  const skin = new THREE.MeshStandardMaterial({ color: 0xb08a72, roughness: 0.75 }), sleeve = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.85 });
  H.L = makeArm(skin, sleeve, -1); H.R = makeArm(skin, sleeve, 1); H.group.add(H.L.g, H.R.g);
  // read the character's appearance when it exposes colours (the built-in and builder characters do; an unknown import keeps the neutral pair)
  H.syncAppearance = () => {
    const C = app.player && app.player.character, m = C && C.mats;
    if (m && m.length >= 3 && m[0].color && m[2].color) { sleeve.color.copy(m[0].color).multiplyScalar(0.6); skin.color.copy(m[2].color); H.kind = 'character'; } else { skin.color.set(0xb08a72); sleeve.color.set(0x3a3d42); H.kind = 'neutral'; }
  };
  H.interact = () => { H.reachT = 0.5; };
  H.setMantle = on => { H.mantleT = on ? 1 : 0; };
  H.equipKick = dir => { H.equipT = dir >= 0 ? -1 : 1; };   // -1: the hands start low and rise (equip); +1: they drop (unequip), then settle back
  const SH = { L: new THREE.Vector3(-0.21, -0.34, 0.16), R: new THREE.Vector3(0.21, -0.34, 0.16) }, POLE = { L: new THREE.Vector3(-0.55, -1, 0.35), R: new THREE.Vector3(0.55, -1, 0.35) };
  const e = V(), d = V(), n = V(), b = V(), tmp = V(), qa = new THREE.Quaternion(), M = new THREE.Matrix4();
  // two-bone solve: shoulder s, wrist w, pole direction -> elbow position
  const elbowOf = (s, w, pole, out) => {
    d.copy(w).sub(s); const len = Math.min(d.length(), ARM.upper + ARM.fore - 0.004), a = ARM.upper, c = ARM.fore; d.normalize();
    const along = (a * a + len * len - c * c) / (2 * len), h = Math.sqrt(Math.max(0, a * a - along * along));
    b.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); return out.copy(s).addScaledVector(d, along).addScaledVector(b, h);
  };
  const stretch = (m, from, to) => { tmp.copy(to).sub(from); const l = Math.max(1e-4, tmp.length()); m.position.copy(from).addScaledVector(tmp, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, tmp.multiplyScalar(1 / l)); };
  // place one arm: hand frame {p, q} in camera space; the wrist sits 0.045 behind the palm centre along the hand's +Z
  const place = (A, p, q, curl, thumb, dt, snap) => {
    if (!A.init || snap) { A.p.copy(p); A.q.copy(q); A.init = true; } else { const k = damp(dt, 26); A.p.lerp(p, k); A.q.slerp(q, k); }
    A.curl = ease(A.curl, curl, damp(dt, 16)); A.thumb = ease(A.thumb, thumb, damp(dt, 16));
    A.hand.g.position.copy(A.p); A.hand.g.quaternion.copy(A.q); poseHand(A.hand, A.curl, A.thumb);
    A.wrist.set(0, 0.002, 0.05).applyQuaternion(A.q).add(A.p);
    elbowOf(SH[A.side < 0 ? 'L' : 'R'], A.wrist, POLE[A.side < 0 ? 'L' : 'R'], e);
    stretch(A.upper, SH[A.side < 0 ? 'L' : 'R'], e); stretch(A.fore, e, A.wrist); A.elbow.position.copy(e); A.cuff.position.copy(A.wrist).addScaledVector(tmp.copy(A.wrist).sub(e).normalize(), -0.012); A.cuff.quaternion.setFromUnitVectors(UP, tmp.copy(A.wrist).sub(e).normalize());
  };
  // free pose: relaxed hands, low and forward, palm inward
  const freeFrame = (side, bx, by, asp) => {
    const wx = Math.max(0.55, Math.min(1, asp / 1.3)), p = V().set(side * 0.2 * wx + bx * side, -0.2 + by, -0.4);
    M.makeRotationFromEuler(new THREE.Euler(-0.25, -side * 0.35, side * 1.1)); return { p, q: new THREE.Quaternion().setFromRotationMatrix(M) };
  };
  H.update = (dt, st) => {
    H.t += dt; const t = H.t, w = Math.min(1, st.speed / 5), bobS = st.bob || t * 2;
    H.reachT = Math.max(0, H.reachT - dt); H.reach = ease(H.reach, H.reachT > 0 ? 1 : 0, damp(dt, 14));
    H.mantle = ease(H.mantle, H.mantleT, damp(dt, 10)); H.equipT = ease(H.equipT, 0, damp(dt, 7)); H.grip = ease(H.grip, st.armed ? 1 : 0, damp(dt, 12));
    const breath = Math.sin(t * 1.7) * 0.004, bx = Math.cos(bobS * 0.5) * 0.012 * w, by = Math.abs(Math.sin(bobS)) * 0.012 * w - (st.onGround === false ? 0.02 : 0) + breath;
    const fL = freeFrame(-1, bx, by, st.aspect || 1.6), fR = freeFrame(1, bx, by, st.aspect || 1.6);
    fR.p.lerp(V().set(0.1, -0.12, -0.62), H.reach); fL.p.lerp(V().set(-0.16, -0.02, -0.58), H.mantle); fR.p.lerp(V().set(0.16, -0.02, -0.58), H.mantle);
    for (const f of [fL, fR]) f.p.y += H.equipT * 0.3;
    let R = fR, Lh = fL, curlR = 0.35 + 0.3 * H.reach, curlL = 0.35, thR = 0.3, thL = 0.3;
    // Match the actual combo contact window and recovery, including hit stop.
    if (!st.armed && st.strike?.limb?.startsWith('hand')) {
      const left=st.strike.limb==='handL', f=left?fL:fR, side=left?-1:1;
      const [start,end]=st.strike.hit, time=st.strikeTime;
      const u=Math.max(0,Math.min(1,time/start,(st.strike.dur-time)/(st.strike.dur-end)));
      const weight=u*u*(3-2*u);
      f.p.lerp(V().set(side*.035,.012+st.plant*.023,-.64),weight);
      const other=left?fR:fL;
      other.p.y+=.075*weight;
      curlL=curlR=.94;thL=thR=.85;
    }
    if (st.hold && H.grip > 0.01) {
      const g = H.grip, hr = { p: V().fromArray(st.hold.R.p), q: new THREE.Quaternion().fromArray(st.hold.R.q) }, hl = { p: V().fromArray(st.hold.L.p), q: new THREE.Quaternion().fromArray(st.hold.L.q) };
      R = { p: fR.p.lerp(hr.p, g), q: fR.q.clone().slerp(hr.q, g) }; if (!st.hold.noL) Lh = { p: fL.p.lerp(hl.p, g * (1 - H.mantle)), q: fL.q.clone().slerp(hl.q, g * (1 - H.mantle)) };
      curlR = ease(curlR, st.hold.curlR != null ? st.hold.curlR : 0.85, g); curlL = ease(curlL, st.hold.curlL != null ? st.hold.curlL : 0.8, g); thR = thL = ease(0.3, 0.9, g);
    }
    place(H.R, R.p, R.q, curlR, thR, dt, st.snap); place(H.L, Lh.p, Lh.q, curlL, thL, dt, st.snap);
    H.group.visible = !st.hidden; void qa; void n;
  };
  return H;
}
