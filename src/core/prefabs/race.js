// Race prefabs. `race.gate` is one checkpoint: a pair of posts and a banner across the road; its local +z is the direction of travel and `index` is its place in the route
// (0 is the start and finish line). `logic.race` declares the race itself: laps, countdown, how many AI drivers, the reward. The route is every gate sorted by index, so a
// track is edited by moving gates in the level editor and nothing else. The runtime that runs it is race.js (Play only; records are never written).
import * as THREE from 'three';
import { field } from '../schema.js';

const mat = (c, r = 0.6, m = 0, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e ? c : 0x000000, emissiveIntensity: e });
export function registerRace(E) {
  E.register('race.gate', {
    label: 'Race gate', category: 'Racing', components: ['model', 'trigger'],
    schema: [field('index', 'int', { min: 0, max: 99, default: 0, label: 'Order (0 = start and finish)' }), field('width', 'number', { min: 6, max: 30, step: 0.5, default: 14, label: 'Width (m)' }), field('height', 'number', { min: 3, max: 10, step: 0.5, default: 5.5, label: 'Banner height' })],
    build(r) {
      const { width: w, height: h, index } = r.parameters, g = new THREE.Group(), post = mat('#d8d4cc', 0.5, 0.3), bar = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.0 }), glow = new THREE.MeshStandardMaterial({ color: 0xf0b86a, emissive: 0xf0b86a, emissiveIntensity: 1.2, roughness: 0.4 }), geos = [];
      for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, h, 10), post); m.position.set(sx * w / 2, h / 2, 0); m.castShadow = true; g.add(m); const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), glow); l.position.set(sx * w / 2, h + 0.15, 0); g.add(l); }
      const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d'); if (index === 0) { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f0'; x.fillRect(i * 16, j * 16, 16, 16); } } else { x.fillStyle = '#16181b'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#f0b86a'; x.font = '700 22px system-ui'; x.textAlign = 'center'; x.fillText('CHECKPOINT ' + index, 128, 24); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const banner = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.0), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false })); banner.position.set(0, h - 0.5, 0); g.add(banner);
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xf0b86a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.set(0, h / 2, 0); g.add(beam); let base = 0; const wp = new THREE.Vector3(); beam.onBeforeRender = (r, sc, cam) => { cam.getWorldPosition(wp); const k = Math.min(1, Math.max(0, (wp.distanceTo(beam.getWorldPosition(new THREE.Vector3())) - 6) / 12)); beam.material.opacity = base * k; };
      g.traverse(o => { if (o.geometry) geos.push(o.geometry); });
      return { object: g, colliders: () => [], setState: s => { base = s === 'next' ? 0.14 : 0; beam.material.opacity = base; glow.emissiveIntensity = s === 'next' ? 3.2 : s === 'done' ? 0.2 : 1.2; glow.color.set(s === 'done' ? 0x6fcf8a : 0xf0b86a); glow.emissive.set(s === 'done' ? 0x6fcf8a : 0xf0b86a); }, dispose: () => { geos.forEach(o => o.dispose()); t.dispose(); [post, bar, glow, banner.material, beam.material].forEach(m => m.dispose()); } };
    },
  });
  E.register('logic.race', {
    label: 'Race', category: 'Racing', components: ['trigger'],
    schema: [field('name', 'string', { default: 'City circuit', label: 'Name' }), field('laps', 'int', { min: 1, max: 20, default: 2, label: 'Laps' }), field('countdown', 'int', { min: 1, max: 6, default: 3, label: 'Countdown (s)' }), field('ai', 'int', { min: 0, max: 7, default: 3, label: 'AI drivers' }),
      field('skill', 'number', { min: 0.5, max: 1.1, step: 0.05, default: 0.85, label: 'AI pace' }), field('reward', 'int', { min: 0, max: 100000, default: 600, label: 'Reward for 1st (cash)' }), field('startRadius', 'number', { min: 6, max: 60, step: 1, default: 24, label: 'Start prompt radius (m)' })],
    build() { const g = new THREE.Group(); return { object: g, colliders: () => [] }; },
  });
}
export const RACE_ITEMS = [['race.gate', 'Race gate', 'Racing', {}], ['logic.race', 'Race', 'Racing', {}]];
