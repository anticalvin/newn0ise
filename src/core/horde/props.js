// Scene dressing that the game logic points at: wall-buy displays (a mounted gun and a glowing price tag), the mystery box (lid, light column, floating weapon),
// power-up pickups and the lights. Visual only; the game owns prices, timers and state.
import * as THREE from 'three';
import { buildGun } from './gunmodel.js';

export function labelSprite(text, sub, w = 256, h = 96) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = 'rgba(12,12,12,.8)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9dfcb'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#e9dfcb'; g.font = '700 36px ui-monospace,Menlo,monospace'; g.textAlign = 'center'; g.fillText(text, w / 2, 42); g.fillStyle = '#c9a24a'; g.font = '600 28px ui-monospace,Menlo,monospace'; g.fillText(sub, w / 2, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeBuyDisplay(buy, name) {
  const g = new THREE.Group(); g.position.set(buy.x, 0, buy.z); g.rotation.y = Math.atan2(buy.nx, buy.nz);   // local +z faces out of the wall
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.05), new THREE.MeshStandardMaterial({ color: 0x1a1a18, roughness: 0.9 })); board.position.set(0, 1.55, 0.03); g.add(board);
  const gun = buildGun(buy.weapon); gun.group.rotation.y = Math.PI / 2; gun.group.scale.setScalar(1.3); gun.group.position.set(0, 1.6, 0.1); gun.group.traverse(o => { if (o.isMesh) o.material = o.material.clone(); }); g.add(gun.group);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: labelSprite(name.toUpperCase(), String(buy.cost)), toneMapped: false })); tag.position.set(0, 1.0, 0.07); g.add(tag);
  return g;
}
export function makeBox() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.8 }), metal = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.8, roughness: 0.4 }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.4, 2.2), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 0.8), wood); base.position.y = 0.3; g.add(base);
  for (const x of [-0.7, 0, 0.7]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.84), metal); band.position.set(x, 0.3, 0); g.add(band); }
  const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.4); const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.8), wood); top.position.set(0, 0.06, 0.4); lid.add(top); g.add(lid);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 5, 16, 1, true), glow); beam.position.y = 2.6; g.add(beam);
  return { group: g, lid, beam, glow };
}
export const POWERS = { maxammo: { label: 'MAX AMMO', color: '#9fc2ff', c: 0x6fa8ff, timed: 0 }, insta: { label: 'INSTA-KILL', color: '#ff6b5e', c: 0xff3b30, timed: 20 }, double: { label: 'DOUBLE POINTS', color: '#ffd36a', c: 0xffc93a, timed: 20 }, nuke: { label: 'KABOOM', color: '#ff9a4a', c: 0xff8a2a, timed: 0 } };
export function makePower(type) {
  const p = POWERS[type], m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: p.c, emissive: p.c, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2 })); m.userData.type = type; return m;
}
// lights: a fixed set so shaders never recompile mid-game. `q` is the quality preset.
export function makeLights(scene, map, q) {
  const L = { lamps: [] };
  L.hemi = new THREE.HemisphereLight(0x2a3552, 0x0d0a08, q === 'low' ? 0.85 : 0.6); scene.add(L.hemi);
  L.moon = new THREE.DirectionalLight(0x7f95c8, q === 'low' ? 0.5 : 0.7); L.moon.position.set(-18, 30, 14); scene.add(L.moon);
  if (q === 'high') { L.moon.castShadow = true; L.moon.shadow.mapSize.set(1024, 1024); const c = L.moon.shadow.camera; c.left = -30; c.right = 30; c.top = 22; c.bottom = -22; c.near = 5; c.far = 80; L.moon.shadow.bias = -0.0004; L.moon.shadow.normalBias = 0.04; }
  const n = q === 'low' ? 1 : 3; for (let i = 0; i < n; i++) { const [x, z, y] = map.L.lamps[i], l = new THREE.PointLight(0xffc27a, 16, 13, 1.8); l.position.set(x, y - 0.25, z); scene.add(l); L.lamps.push({ light: l, base: 16, ph: i * 1.7 }); }
  L.flash = new THREE.SpotLight(0xfff0d8, 45, 26, 0.45, 0.6, 1.6); L.flash.position.set(0, 1.5, 0); L.flash.target.position.set(0, 1.4, -5); scene.add(L.flash, L.flash.target);
  L.muzzle = new THREE.PointLight(0xffa850, 0, 9, 2); scene.add(L.muzzle);
  return L;
}
