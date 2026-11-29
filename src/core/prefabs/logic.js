// Logic prefabs: `logic.zone` (a named trigger volume) and `logic.mission` (title, limit and a JSON rule list that src/core/rules.js runs in Play).
// Both are plain records: Play never writes them. Zones show as a faint box in the editor and are hidden in Play.
import * as THREE from 'three';
import { field, validateParams } from '../schema.js';
import { checkRules, parseRules } from '../rules.js';

export function registerLogic(E, { bad }) {
  const zoneSchema = [field('zone', 'string', { default: 'zone', label: 'Name' }), field('size', 'vec3', { default: [3, 2, 3], min: 0.2, max: 60, label: 'Size (w, h, d)' }), field('color', 'color', { default: '#7fe0c8', label: 'Colour' })];
  E.register('logic.zone', {
    label: 'Trigger zone', category: 'Gameplay', components: ['trigger'], schema: zoneSchema,
    validate: p => { const o = validateParams(zoneSchema, p, bad); o.zone = o.zone.trim().slice(0, 32); if (!o.zone) bad('entity.invalid', 'parameters.zone needs a name rules can refer to', 'parameters.zone'); return o; },
    build(r) {
      const [w, h, d] = r.parameters.size, g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: r.parameters.color, transparent: true, opacity: 0.14, depthWrite: false }), edge = new THREE.LineBasicMaterial({ color: r.parameters.color, transparent: true, opacity: 0.8 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), lines = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), edge); box.position.y = lines.position.y = h / 2; g.add(box, lines);
      return { object: g, colliders: () => [], dispose: () => { box.geometry.dispose(); lines.geometry.dispose(); m.dispose(); edge.dispose(); } };
    },
  });
  const missionSchema = [field('title', 'string', { default: 'Mission' }), field('limit', 'number', { default: 0, min: 0, max: 3600, step: 5, label: 'Time limit (s, 0 = none)' }), field('autostart', 'bool', { default: true, label: 'Start with Play' }),
    field('rules', 'string', { default: '[]', label: 'Rules (JSON)' })];
  E.register('logic.mission', {
    label: 'Mission', category: 'Gameplay', components: ['script'], schema: missionSchema,
    validate: p => { const o = validateParams(missionSchema, p, bad); let rules; try { rules = parseRules(o.rules); } catch (e) { bad('entity.invalid', e.message + '. Fix the JSON, or reset it to [].', 'parameters.rules'); } const pr = checkRules(rules); if (pr.length) bad('entity.invalid', pr[0] + (pr.length > 1 ? ` (+${pr.length - 1} more)` : ''), 'parameters.rules'); return o; },
    build() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xf4efe6, transparent: true, opacity: 0.7 }), s = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), m); s.position.y = 1.4; g.add(s); return { object: g, colliders: () => [], dispose: () => { s.geometry.dispose(); m.dispose(); } }; },
  });
}
