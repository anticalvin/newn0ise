// First-person view model: its own scene and camera (fixed field of view, so zooming the world for ADS never distorts the gun), drawn after the world with the
// depth cleared so it cannot clip into walls. Layers of motion, each a damped spring: idle breathing, walking bob, look sway (the gun lags the camera),
// sprint pose, recoil kick and pitch, reload (gun tilts, magazine slides out and in, left hand follows it, bolt is racked), swap (lower and raise), ADS blend.
import * as THREE from 'three';
import { buildGun, animateGun } from './gunmodel.js';
import { stream } from '../../../src/core/rng.js';
const RND = stream('horde/viewmodel');

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = t => t * t * (3 - 2 * t), clamp01 = x => Math.max(0, Math.min(1, x));
function flashTexture() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,235,1)'); r.addColorStop(0.25, 'rgba(255,200,110,.85)'); r.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,230,160,.8)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 31, 32 + Math.sin(a) * 31); g.stroke(); } return new THREE.CanvasTexture(c); }

export function makeFlash(tex) { const f = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2, 1.7, 1.2) })), b = a.clone(); b.rotation.z = Math.PI / 2; const c = a.clone(); c.rotation.y = Math.PI / 2; f.add(a, b, c); f.visible = false; return f; }
export class ViewModel {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(54, 1, 0.01, 6); this.scene.add(this.camera);
    this.scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x2a2018, 1.1)); const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(-0.6, 1, 0.8); this.scene.add(key);
    this.flashTex = flashTexture(); this.models = {}; this.cur = null; this.root = new THREE.Group(); this.scene.add(this.root);
    this.skin = new THREE.MeshStandardMaterial({ color: 0x24211f, roughness: 0.8 }); this.sleeve = new THREE.MeshStandardMaterial({ color: 0x3a3f35, roughness: 0.9 });
    const hand = () => { const g = new THREE.Group(); const palm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.08), this.skin); palm.position.z = 0; g.add(palm); const th = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.05), this.skin); th.position.set(0.026, 0.01, -0.01); g.add(th); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.012, 0.045), this.skin); f.position.set(-0.014 + i * 0.01, -0.028, -0.015); f.rotation.x = 0.5; g.add(f); } return g; };
    this.handR = hand(); this.handL = hand(); this.armGeo = new THREE.CylinderGeometry(0.03, 0.04, 1, 10); this.armR = new THREE.Mesh(this.armGeo, this.sleeve); this.armL = new THREE.Mesh(this.armGeo, this.sleeve);
    this.scene.add(this.armR, this.armL); this.root.add(this.handR); this.s = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0, kick: 0, kickV: 0, kickP: 0, kickPV: 0, spr: 0, bobT: 0, bobA: 0, sway: [0, 0], swayV: [0, 0], swap: 0, ads: 0, lh: [0, 0, 0], land: 0 }; this.flash = 0; this.sinceShot = 9; this.recoilKick = 0;
    this.muzzleWorld = new THREE.Vector3(); this.ejectWorld = new THREE.Vector3(); this.visible = true; this.t = 0;
  }
  setEnvironment(tex, intensity = 0.55) { this.scene.environment = tex; this.scene.environmentIntensity = intensity; }
  model(id) {
    if (this.models[id]) return this.models[id]; const m = buildGun(id); m.group.visible = false; this.root.add(m.group);
    const f = makeFlash(this.flashTex); m.parts.muzzle.add(f); m.flashMesh = f; this.models[id] = m; return m;
  }
  equip(id) { if (this.cur) this.cur.group.visible = false; this.curId = id; this.cur = this.model(id); this.cur.group.visible = this.visible; this.root.add(this.handR); this.s.swap = 1; }
  fire(kick) { this.s.kickV -= 0.9 * kick; this.s.kickPV += 2.4 * kick; this.sinceShot = 0; this.flash = 0.055; if (this.cur) { const f = this.cur.flashMesh; f.visible = true; f.rotation.z = RND() * 6.28; f.scale.setScalar(0.8 + RND() * 0.7); } this.s.y += 0.004; }
  // ctx: { dt, look:{x,y} radians this frame, speed, sprint, crouch, ads 0..1, reload 0..1, swap 0..1 (1 = gun down), perShell, commit, aspect }
  update(c) {
    const m = this.cur; if (!m) return; const dt = Math.min(c.dt, 0.05), S = this.s; this.t += dt; this.sinceShot += dt;
    const mv = clamp01(c.speed / 5), spr = c.sprint ? 1 : 0; S.spr = damp(S.spr, spr, 9, dt); S.ads = c.ads; const a = ease(c.ads);
    S.bobA = damp(S.bobA, mv * (c.sprint ? 1.5 : 1) * (1 - a * 0.85), 8, dt); S.bobT += dt * (6 + c.speed * 1.35);
    // sway: the gun lags the look delta and returns
    const k = 1 - a * 0.6; for (let i = 0; i < 2; i++) { const d = (i === 0 ? c.look.x : c.look.y) / Math.max(dt, 1e-3); S.swayV[i] += (-d * 0.0075 * k - S.sway[i]) * 38 * dt; S.swayV[i] *= Math.exp(-9 * dt); S.sway[i] += S.swayV[i] * dt; S.sway[i] = Math.max(-0.06, Math.min(0.06, S.sway[i])); }
    // springs for recoil kick (back) and pitch (up)
    S.kickV += (-S.kick * 260 - S.kickV * 24) * dt; S.kick += S.kickV * dt; S.kickPV += (-S.kickP * 220 - S.kickPV * 20) * dt; S.kickP += S.kickPV * dt;
    const hip = m.hip, ads = m.ads, p = [hip[0] + (ads[0] - hip[0]) * a, hip[1] + (ads[1] - hip[1]) * a, hip[2] + (ads[2] - hip[2]) * a];
    const bx = Math.sin(S.bobT) * 0.011 * S.bobA, by = -Math.abs(Math.cos(S.bobT)) * 0.014 * S.bobA, br = Math.sin(S.bobT) * 0.02 * S.bobA, breathe = Math.sin(this.t * 1.7) * 0.0012 * (1 - a * 0.7);
    let x = p[0] + bx + S.sway[0] * 1.0, y = p[1] + by + breathe - S.sway[1] * 0.8 + (c.crouch ? 0.004 : 0), z = p[2] + S.kick * 0.045, rx = S.kickP * 0.075 + S.sway[1] * 0.9, ry = -S.sway[0] * 1.2 + br * 0.4, rz = br + S.sway[0] * 0.8;
    // sprint pose: gun lowered and canted across the body
    const sp = ease(S.spr); x += -0.06 * sp; y += -0.075 * sp; z += 0.02 * sp; rx += -0.5 * sp; ry += 0.55 * sp; rz += -0.28 * sp + Math.sin(S.bobT * 0.5) * 0.04 * sp * S.bobA;
    // reload: tilt and dip while the mag comes out, hold the gun back toward the body
    const rt = c.reload; if (rt > 0) { const u = Math.sin(Math.min(1, rt) * Math.PI), w = c.perShell ? 0.5 : 1; y += -0.05 * u * w; rz += 0.45 * u * w; rx += 0.35 * u * w; ry += -0.35 * u * w; x += -0.02 * u * w; z += 0.03 * u; }
    // swap: 1 = lowered out of view
    const sw = ease(clamp01(c.swap)); y += -0.28 * sw; rx += -0.9 * sw; S.swap = sw;
    this.root.position.set(x, y - 0.012 * (1 - a), z - 0.04 * (1 - a)); this.root.rotation.set(rx, ry, rz); this.root.scale.setScalar(0.88); this.root.updateMatrixWorld(true);
    animateGun(m, this.sinceShot, rt, c.commit, c.perShell);
    // hands: right on the grip (child of the gun), left on the foregrip or following the magazine
    const rh = m.rhand; this.handR.position.set(rh[0], rh[1], rh[2]); m.group.add(this.handR);
    let lh = m.lhand.slice(); if (rt > 0 && !c.perShell) { const e1 = ease(clamp01(rt / 0.2)), e2 = ease(clamp01((rt - 0.62) / 0.15)), mag = m.parts.mag ? m.parts.mag.position.y : 0; const toMag = e1 * (1 - e2); lh = [lh[0] + (m.lmag[0] - lh[0]) * toMag, lh[1] + (m.lmag[1] + mag - lh[1]) * toMag, lh[2] + (m.lmag[2] - lh[2]) * toMag]; } else if (rt > 0 && c.perShell) { const u = Math.sin(rt * 14) * 0.5 + 0.5; lh = [m.lhand[0] - 0.02 - u * 0.02, m.lhand[1] - 0.05 - u * 0.03, m.lhand[2] + 0.18]; }
    S.lh[0] = damp(S.lh[0], lh[0], 30, dt); S.lh[1] = damp(S.lh[1], lh[1], 30, dt); S.lh[2] = damp(S.lh[2], lh[2], 30, dt); this.handL.position.set(S.lh[0], S.lh[1], S.lh[2]); m.group.add(this.handL);
    // forearms: from each hand back and down to a point off screen
    m.group.updateMatrixWorld(true); this.limb(this.armR, this.handR, new THREE.Vector3(0.16, -0.36, 0.1)); this.limb(this.armL, this.handL, new THREE.Vector3(-0.2, -0.36, 0.06));
    // flash
    if (this.flash > 0) { this.flash -= dt; if (this.flash <= 0 && m.flashMesh) m.flashMesh.visible = false; }
    m.parts.muzzle.getWorldPosition(this.muzzleWorld); m.parts.eject.getWorldPosition(this.ejectWorld);
    this.camera.aspect = c.aspect || 1; this.camera.updateProjectionMatrix();
  }
  limb(mesh, hand, off) { const a = new THREE.Vector3(); hand.getWorldPosition(a); const d = off.clone().sub(a), L = d.length(); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mesh.scale.set(1, L, 1); }
  setVisible(v) { this.visible = v; if (this.cur) this.cur.group.visible = v; this.armR.visible = this.armL.visible = this.handR.visible = this.handL.visible = v; }
  dispose() { this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); this.flashTex.dispose(); }
}
