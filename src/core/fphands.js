// First-person hands and forearms. Procedural so they work for every rig: the dummy, the custom character and any import whose appearance we cannot read.
// Skin and sleeve colours come from the player's character (character.mats: jacket, pants, skin) when it has them; otherwise a neutral grey pair is used.
// Drawn in the viewmodel scene (weapons.js), parented to the viewmodel root (camera space), so they never clip into level geometry.
// Poses are layered, all spring-damped so any change eases and a new event can interrupt the last:
//   idle breath + walk bob, interact reach (right hand), mantle (both hands up and forward), equip / unequip lift, reload, gun-held grips (right on the grip, left under the fore-end).
import * as THREE from 'three';

const ease = (a, b, k) => a + (b - a) * k, damp = (dt, r) => 1 - Math.exp(-r * dt);
const UP = new THREE.Vector3(0, 1, 0);

function makeArm(skin, sleeve) {
  const g = new THREE.Group();
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 1, 6, 12), sleeve); fore.frustumCulled = false;   // length is set per frame from the hand-to-shoulder distance
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.025, 14), sleeve); cuff.frustumCulled = false;
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.09), skin); palm.position.set(0, 0, -0.045);
  const fingers = [];
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.05, 4, 8), skin); f.rotation.x = Math.PI / 2; f.position.set(-0.027 + i * 0.018, 0, -0.115); hand.add(f); fingers.push(f); }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.04, 4, 8), skin); th.rotation.set(Math.PI / 2, 0, 0.6); th.position.set(0.045, -0.002, -0.05); hand.add(th);
  hand.add(palm); g.add(fore, cuff, hand); g.traverse(n => { n.frustumCulled = false; });
  return { g, fore, cuff, hand, fingers, th, p: new THREE.Vector3(), v: new THREE.Vector3() };
}

export function createHands(app) {
  const H = { group: new THREE.Group(), L: null, R: null, t: 0, equipT: 0, reach: 0, reachT: 0, mantle: 0, mantleT: 0, grip: 0, interactT: 0, kind: 'neutral' };
  const skin = new THREE.MeshStandardMaterial({ color: 0xb08a72, roughness: 0.75 }), sleeve = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.85 });
  H.L = makeArm(skin, sleeve); H.R = makeArm(skin, sleeve); H.group.add(H.L.g, H.R.g);
  // read the character's appearance when it exposes colours (the built-in character does; an unknown import keeps the neutral pair)
  H.syncAppearance = () => {
    const C = app.player && app.player.character, m = C && C.mats;
    if (m && m.length >= 3 && m[0].color && m[2].color) { sleeve.color.copy(m[0].color); skin.color.copy(m[2].color); H.kind = 'character'; } else { skin.color.set(0xb08a72); sleeve.color.set(0x3a3d42); H.kind = 'neutral'; }
  };
  // events other systems can raise: reach (interaction), mantle, equip
  H.interact = () => { H.reachT = 0.5; };
  H.setMantle = on => { H.mantleT = on ? 1 : 0; };
  H.equipKick = dir => { H.equipT = dir >= 0 ? -1 : 1; };   // -1: the hands start low and rise (equip); +1: they drop (unequip), then settle back
  const target = { L: new THREE.Vector3(), R: new THREE.Vector3() }, sh = { L: new THREE.Vector3(-0.3, -0.62, 0.12), R: new THREE.Vector3(0.3, -0.62, 0.12) };
  const seg = (A, hp, s, dt) => {   // place hand at hp, forearm from the shoulder anchor to the wrist, fingers curl by `curl`
    A.p.lerp(hp, damp(dt, 22)); const d = A.v.copy(A.p).sub(s), len = Math.max(0.05, d.length());
    A.g.position.set(0, 0, 0); A.hand.position.copy(A.p);
    A.fore.position.copy(s).addScaledVector(d, 0.5); A.fore.scale.set(1, len * 0.86, 1); A.fore.quaternion.setFromUnitVectors(UP, d.clone().normalize());
    A.cuff.position.copy(A.p).addScaledVector(d, -0.04 / len); A.cuff.quaternion.copy(A.fore.quaternion);
  };
  // state: {armed, wp:{R:[x,y,z], L:[x,y,z]} grip points in viewmodel space, speed, onGround, ads, reload, obstruct}
  H.update = (dt, st) => {
    H.t += dt; const t = H.t, w = Math.min(1, st.speed / 5), bobS = st.bob || t * 2;
    H.reachT = Math.max(0, H.reachT - dt); H.reach = ease(H.reach, H.reachT > 0 ? 1 : 0, damp(dt, 14));
    H.mantle = ease(H.mantle, H.mantleT, damp(dt, 10)); H.equipT = ease(H.equipT, 0, damp(dt, 7)); H.grip = ease(H.grip, st.armed ? 1 : 0, damp(dt, 12));
    const breath = Math.sin(t * 1.7) * 0.004, bx = Math.cos(bobS * 0.5) * 0.012 * w, by = Math.abs(Math.sin(bobS)) * 0.012 * w - (st.onGround === false ? 0.02 : 0);
    // free pose: relaxed hands low and forward
    const asp = st.aspect || 1.6, wx = Math.max(0.55, Math.min(1, asp / 1.3)), fr = (s) => target[s === 1 ? 'L' : 'R'].set(s * 0.19 * wx + bx * s, -0.19 + by + breath, -0.42);   // narrow (portrait) screens pull the hands inward so they stay in frame
    const free = { L: fr(1).clone(), R: fr(-1).clone() };
    // right hand reaches forward and up for an interaction
    free.R.lerp(new THREE.Vector3(0.1, -0.12, -0.62), H.reach);
    // mantle: both hands up and forward on the ledge
    free.L.lerp(new THREE.Vector3(-0.16, -0.02, -0.58), H.mantle); free.R.lerp(new THREE.Vector3(0.16, -0.02, -0.58), H.mantle);
    // equip lift / unequip drop
    for (const k of ['L', 'R']) free[k].y += H.equipT * 0.28;
    // gun-held grips: positions come from the viewmodel holder (right = grip, left = fore-end), so the hands follow sway, kick, ADS and the wall pull-back
    const armedPos = { L: free.L, R: free.R };
    if (st.armed && st.wp) { const g = H.grip; armedPos.R = free.R.clone().lerp(new THREE.Vector3().fromArray(st.wp.R), g); armedPos.L = free.L.clone().lerp(new THREE.Vector3().fromArray(st.wp.L), g * (1 - H.mantle)); }
    const reloadL = st.reload || 0; if (reloadL) armedPos.L.add(new THREE.Vector3(-0.05 * reloadL, -0.1 * reloadL, 0.1 * reloadL));
    for (const k of ['L', 'R']) armedPos[k].z = Math.min(armedPos[k].z, -0.22);   // never closer than the near plane allows a sane forearm
    seg(H.R, armedPos.R, sh.R, dt); seg(H.L, armedPos.L, sh.L, dt);
    // hand orientation: the palm faces inward; when holding, curl the fingers
    const curl = ease(0.25 + 0.2 * H.reach, 1, H.grip), roll = (s, A) => { A.hand.rotation.set(-0.15 - 0.1 * H.mantle, s * 0.25, s * (0.2 - 0.5 * H.grip)); for (const f of A.fingers) f.rotation.x = Math.PI / 2 - curl * 0.9; };
    roll(-1, H.R); roll(1, H.L);
    H.group.visible = !st.hidden;
  };
  return H;
}
