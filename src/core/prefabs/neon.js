// Neon sign: a dark board with glowing lettering drawn on a canvas and shown unlit and un-tonemapped, brighter than the bloom threshold, so the night look's bloom makes it
// glow and nothing else is needed. `style` picks a ground pylon with its own post, a hanging blade, or a flat wall board. Origin on the floor; +z is the face.
import * as THREE from 'three';
import { field } from '../schema.js';

export function registerNeon(E) {
  E.register('district.neon', {
    label: 'Neon sign', category: 'District', components: ['model'],
    schema: [field('text', 'string', { default: 'DINER', label: 'Text' }), field('color', 'color', { default: '#ff3d8b', label: 'Colour' }), field('glow', 'number', { min: 1, max: 6, step: 0.1, default: 2.6, label: 'Brightness (bloom)' }),
      field('width', 'number', { min: 0.6, max: 8, step: 0.1, default: 2.4 }), field('height', 'number', { min: 0.3, max: 4, step: 0.1, default: 0.9 }), field('style', 'enum', { options: ['pylon', 'blade', 'wall'], default: 'pylon', label: 'Mount' })],
    build(r) {
      const { text, color, glow, width: w, height: h, style } = r.parameters, g = new THREE.Group(), geos = [], mats = [], M = m => { mats.push(m); return m; };
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(64, Math.round(512 * h / w)); const x = c.getContext('2d'); x.fillStyle = '#050506'; x.fillRect(0, 0, c.width, c.height);
      let size = c.height * 0.62; x.font = '700 ' + size + 'px system-ui,sans-serif'; while (x.measureText(text).width > c.width * 0.9 && size > 12) { size -= 4; x.font = '700 ' + size + 'px system-ui,sans-serif'; }
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = color; x.shadowBlur = 22; x.strokeStyle = color; x.lineWidth = 6; x.strokeText(text, c.width / 2, c.height / 2 + 2); x.shadowBlur = 0; x.fillStyle = color; x.fillText(text, c.width / 2, c.height / 2 + 2); x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillText(text, c.width / 2, c.height / 2 + 2); x.strokeStyle = color; x.lineWidth = 3; x.strokeRect(10, 10, c.width - 20, c.height - 20);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const face = M(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.color.setScalar(glow);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face); const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.1), M(new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.7, metalness: 0.4 })));
      const y0 = style === 'pylon' ? 3.0 : style === 'blade' ? 3.6 : 2.4; sign.position.set(0, y0, 0.06); back.position.set(0, y0, 0); g.add(back, sign); const post = M(new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6, metalness: 0.6 }));
      if (style === 'pylon') { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, y0 - h / 2, 8), post); p.position.set(0, (y0 - h / 2) / 2, -0.05); g.add(p); } else if (style === 'blade') { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), post); arm.position.set(0, y0 + h / 2 + 0.1, -0.45); g.add(arm); }
      g.traverse(o => { if (o.geometry) geos.push(o.geometry); });
      return { object: g, colliders: () => [], dispose: () => { geos.forEach(o => o.dispose()); mats.forEach(m => m.dispose()); tex.dispose(); } };
    },
  });
}
export const NEON_ITEMS = [['district.neon', 'Neon sign', 'District', {}], ['district.neon', 'Neon blade sign', 'District', { style: 'blade', width: 0.9, height: 1.8, text: 'HOTEL', color: '#2fd3ff' }]];
