// Procedural gun models: real proportions (metres), separate moving parts (slide, bolt, pump, mag, cylinder, hammer), muzzle and ejection-port anchors,
// and hand grip anchors. Built from boxes and cylinders; there is no gun asset in the repo and nothing here is downloaded. The barrel points down -Z.
import * as THREE from 'three';
import { makeGun, gunReady } from '../../../src/core/gunmodels.js';

const mats = () => ({
  steel: new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.85, roughness: 0.36 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.5, roughness: 0.5 }),
  poly: new THREE.MeshStandardMaterial({ color: 0x1b1c1e, metalness: 0.1, roughness: 0.75 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4426, metalness: 0, roughness: 0.62 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 }),
  worn: new THREE.MeshStandardMaterial({ color: 0x6d7076, metalness: 0.9, roughness: 0.28 }),
});
const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); return m; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r, l, n = 12) => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateX(Math.PI / 2); return g; };
const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };

// Each builder returns { group, parts, hip:[x,y,z], ads:[x,y,z], rhand, lhand, lmag, len, sightY, name }
// Positions are relative to the group origin (centre of the receiver); hip/ads are where the group sits in front of the camera.
export function buildGun(id) {
  if (gunReady(id)) { const real = makeGun(id); if (real) return real; }   // the real CC0 models (src/core/gunmodels.js) once loaded; the procedural ones below are the fallback
  const M = mats(), g = new THREE.Group(), p = {}; g.name = 'gun.' + id; const out = { group: g, parts: p, id };
  if (id === 'pistol') {
    const frame = add(g, B(0.03, 0.034, 0.17), M.dark, 0, -0.008, -0.01); add(g, B(0.026, 0.1, 0.045), M.poly, 0, -0.07, 0.045, 0.2); add(g, B(0.03, 0.006, 0.07), M.dark, 0, -0.03, -0.03);
    p.slide = new THREE.Group(); g.add(p.slide); add(p.slide, B(0.034, 0.034, 0.2), M.steel, 0, 0.022, -0.02); add(p.slide, B(0.004, 0.012, 0.01), M.dark, 0, 0.044, 0.07); add(p.slide, B(0.004, 0.01, 0.008), M.dark, 0, 0.044, -0.105); add(p.slide, C(0.008, 0.06), M.worn, 0, 0.018, -0.14);
    p.mag = new THREE.Group(); g.add(p.mag); add(p.mag, B(0.022, 0.085, 0.032), M.dark, 0, -0.09, 0.052, 0.2); add(p.mag, B(0.026, 0.01, 0.036), M.poly, 0, -0.135, 0.062, 0.2);
    p.hammer = add(g, B(0.006, 0.014, 0.012), M.dark, 0, 0.03, 0.098);
    p.muzzle = anchor(g, 0, 0.022, -0.17); p.eject = anchor(g, 0.02, 0.03, -0.01); p.sight = 0.049;
    out.hip = [0.13, -0.115, -0.42]; out.ads = [0, -0.054, -0.28]; out.rhand = [0.002, -0.07, 0.055]; out.lhand = [-0.028, -0.085, 0.03]; out.lmag = [-0.0, -0.17, 0.07]; out.len = 0.23; out.sightY = 0.049; out.chargeSlide = true;
  } else if (id === 'revolver') {
    add(g, B(0.032, 0.05, 0.1), M.worn, 0, 0, 0.0); add(g, B(0.03, 0.095, 0.045), M.wood, 0, -0.075, 0.07, 0.3); add(g, C(0.011, 0.2), M.worn, 0, 0.016, -0.15); add(g, B(0.014, 0.014, 0.18), M.steel, 0, -0.006, -0.15);
    p.cylinder = new THREE.Group(); p.cylinder.position.set(0, 0.0, -0.01); g.add(p.cylinder); add(p.cylinder, C(0.027, 0.07, 14), M.steel, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; add(p.cylinder, C(0.006, 0.072, 8), M.dark, Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0); }
    p.hammer = add(g, B(0.008, 0.026, 0.016), M.dark, 0, 0.034, 0.055, -0.3); p.mag = new THREE.Group(); g.add(p.mag); p.muzzle = anchor(g, 0, 0.016, -0.25); p.eject = anchor(g, 0.02, 0.0, 0); p.sight = 0.04;
    out.hip = [0.13, -0.12, -0.42]; out.ads = [0, -0.046, -0.3]; out.rhand = [0.002, -0.075, 0.075]; out.lhand = [-0.03, -0.09, 0.05]; out.lmag = [-0.02, -0.12, -0.02]; out.len = 0.3; out.sightY = 0.04; out.swingCylinder = true;
  } else if (id === 'smg') {
    add(g, B(0.05, 0.065, 0.24), M.dark, 0, 0, 0); add(g, B(0.04, 0.045, 0.14), M.poly, 0, 0.0, -0.18); add(g, C(0.011, 0.14), M.steel, 0, 0.004, -0.31); add(g, C(0.019, 0.1), M.dark, 0, 0.004, -0.39); add(g, B(0.03, 0.1, 0.045), M.poly, 0, -0.08, 0.08, 0.22); add(g, B(0.03, 0.03, 0.2), M.poly, 0, 0.0, 0.22); add(g, B(0.04, 0.07, 0.04), M.poly, 0, -0.02, 0.33); add(g, B(0.01, 0.02, 0.06), M.steel, 0, 0.05, -0.02);
    p.bolt = add(g, B(0.016, 0.014, 0.05), M.worn, 0.03, 0.024, 0.02); p.mag = new THREE.Group(); g.add(p.mag); add(p.mag, B(0.026, 0.17, 0.034), M.dark, 0, -0.12, -0.05, 0); add(p.mag, B(0.03, 0.012, 0.038), M.poly, 0, -0.21, -0.05);
    p.muzzle = anchor(g, 0, 0.004, -0.45); p.eject = anchor(g, 0.026, 0.02, 0.0); p.sight = 0.07;
    out.hip = [0.14, -0.13, -0.42]; out.ads = [0, -0.07, -0.3]; out.rhand = [0.002, -0.08, 0.08]; out.lhand = [-0.0, -0.05, -0.16]; out.lmag = [0, -0.2, -0.05]; out.len = 0.45; out.sightY = 0.07;
  } else if (id === 'rifle') {
    add(g, B(0.046, 0.075, 0.28), M.dark, 0, 0, 0); add(g, B(0.05, 0.045, 0.3), M.poly, 0, -0.002, -0.28); add(g, C(0.009, 0.28), M.steel, 0, 0.012, -0.5); add(g, C(0.016, 0.05), M.dark, 0, 0.012, -0.66);
    add(g, B(0.03, 0.095, 0.04), M.poly, 0, -0.08, 0.1, 0.25); add(g, C(0.016, 0.22), M.poly, 0, 0.006, 0.26); add(g, B(0.042, 0.1, 0.2), M.poly, 0, -0.015, 0.4, 0.06); add(g, B(0.03, 0.02, 0.2), M.steel, 0, 0.049, -0.05);
    add(g, B(0.006, 0.03, 0.01), M.dark, 0, 0.078, 0.1); add(g, B(0.006, 0.04, 0.008), M.dark, 0, 0.062, -0.55);
    p.bolt = add(g, B(0.014, 0.02, 0.05), M.worn, 0.0, 0.052, 0.12); p.mag = new THREE.Group(); g.add(p.mag); add(p.mag, B(0.03, 0.14, 0.05), M.dark, 0, -0.11, -0.04, 0.12); add(p.mag, B(0.032, 0.012, 0.054), M.poly, 0, -0.18, -0.025, 0.12);
    p.muzzle = anchor(g, 0, 0.012, -0.7); p.eject = anchor(g, 0.025, 0.02, 0.0); p.sight = 0.085;
    out.hip = [0.15, -0.14, -0.46]; out.ads = [0, -0.085, -0.34]; out.rhand = [0.002, -0.085, 0.1]; out.lhand = [-0.0, -0.045, -0.3]; out.lmag = [0, -0.2, -0.05]; out.len = 0.7; out.sightY = 0.085;
  } else if (id === 'shotgun') {
    add(g, B(0.046, 0.065, 0.2), M.dark, 0, 0, 0.0); add(g, C(0.015, 0.62), M.steel, 0, 0.018, -0.4); add(g, C(0.013, 0.5), M.steel, 0, -0.022, -0.34); add(g, B(0.04, 0.05, 0.28), M.wood, 0, -0.018, 0.33, 0.1); add(g, B(0.028, 0.09, 0.04), M.wood, 0, -0.07, 0.1, 0.3);
    add(g, B(0.006, 0.01, 0.01), M.dark, 0, 0.044, -0.68); add(g, C(0.019, 0.02), M.steel, 0, 0.018, -0.72);
    p.pump = new THREE.Group(); g.add(p.pump); add(p.pump, B(0.046, 0.04, 0.17), M.wood, 0, -0.022, -0.28); add(p.pump, B(0.02, 0.01, 0.05), M.dark, 0, -0.045, -0.28);
    p.bolt = p.pump; p.mag = new THREE.Group(); g.add(p.mag); p.muzzle = anchor(g, 0, 0.018, -0.73); p.eject = anchor(g, 0.026, 0.02, 0.0); p.sight = 0.052;
    out.hip = [0.15, -0.14, -0.46]; out.ads = [0, -0.054, -0.3]; out.rhand = [0.002, -0.08, 0.1]; out.lhand = [0, -0.04, -0.28]; out.lmag = [0.02, -0.05, 0.02]; out.len = 0.74; out.sightY = 0.052; out.pumpAction = true;
  } else throw new Error('unknown gun ' + id);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.matrixAutoUpdate = true; } });
  out.shell = { color: id === 'shotgun' ? 0xb23a2a : 0xc9a24a, len: id === 'shotgun' ? 0.07 : id === 'revolver' ? 0.04 : id === 'rifle' ? 0.045 : 0.03, r: id === 'shotgun' ? 0.01 : 0.005 };
  return out;
}

// Weapon animation: sets the moving parts from the gun state. t: seconds since last shot; rt: reload progress 0..1, commit: fraction at which the magazine goes in.
export function animateGun(m, t, rt, commit = 0.62, perShell = false) {
  const p = m.parts, kick = Math.max(0, 1 - t * 14);
  if (p.slide) p.slide.position.z = 0.045 * kick;
  if (p.hammer) p.hammer.rotation.x = -0.3 + 0.6 * Math.max(0, 1 - t * 8);
  if (p.pump) p.pump.position.z = 0;
  if (p.bolt && p.bolt !== p.pump) p.bolt.position.z = (m.id === 'rifle' ? 0.12 : 0.02) + 0.035 * kick;
  if (p.pump && t < 0.5 && !perShell) { const u = t < 0.18 ? 0 : t < 0.32 ? (t - 0.18) / 0.14 : t < 0.46 ? 1 - (t - 0.32) / 0.14 : 0; p.pump.position.z = 0.1 * Math.sin(u * Math.PI); }
  // reload: mag drops out 0.15-0.4, new mag rises 0.45-commit, charge at the end
  if (rt > 0 && p.mag && !perShell) {
    const out = Math.min(1, Math.max(0, (rt - 0.15) / 0.2)), inn = Math.min(1, Math.max(0, (rt - 0.42) / (commit - 0.42)));
    p.mag.position.y = rt < 0.42 ? -0.22 * out * out : -0.22 * (1 - inn * inn * (3 - 2 * inn)); p.mag.visible = !(rt > 0.33 && rt < 0.42) || m.proxyMag === true;
    if (p.slide && rt > 0.78 && rt < 0.95) p.slide.position.z = 0.045 * Math.sin((rt - 0.78) / 0.17 * Math.PI);
    if (p.bolt && p.bolt !== p.pump && rt > 0.78 && rt < 0.95) p.bolt.position.z = (m.id === 'rifle' ? 0.12 : 0.02) + 0.05 * Math.sin((rt - 0.78) / 0.17 * Math.PI);
  } else if (p.mag) { p.mag.position.y = 0; p.mag.visible = !m.proxyMag; }
  if (p.cylinder) { p.cylinder.rotation.z = rt > 0 ? -1.6 * Math.sin(Math.min(1, rt * 1.4) * Math.PI) * 0 : 0; }
  if (perShell && p.pump && rt > 0) p.pump.position.z = 0.04;
}
