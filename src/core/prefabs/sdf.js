// SDF model: a plain-JSON recipe of smooth-blended primitives (src/sdf) baked to an ordinary mesh with one material per recipe material. The entity keeps the
// recipe in `parameters.recipe`, so it saves and loads as JSON and can be edited with {cmd:'sdf', op:'set'}. Colliders are cheap analytic boxes, one per solid
// primitive (a compound), not the baked mesh. Build the recipe with its base at y = 0 so the model stands on the floor.
import * as THREE from 'three';
import { field, validateParams } from '../schema.js';
import { normalize, bakeRecipe, colliderBoxes, STARTER, LIMITS } from '../../sdf/index.js';

export const CORE_SDF = { res: 96, vertices: 200000 };   // Core's own caps (phone-first), tighter than the FORM limits
export function registerSdf(E, { toWorld, bad }) {
  const schema = [field('res', 'int', { min: 8, max: CORE_SDF.res, default: 48, label: 'Detail' }), field('crease', 'number', { min: 0, max: 180, step: 5, default: 40, label: 'Crease angle' }), field('color', 'color', { default: '#b9b4ac', label: 'Colour' })];
  E.register('model.sdf', {
    label: 'SDF model', category: 'Models', components: ['model', 'collider'], schema,
    validate(p) {
      const out = validateParams(schema, p, bad); const rec = p.recipe == null ? STARTER : p.recipe;
      if (typeof rec !== 'object') bad('entity.invalid', 'parameters.recipe must be an object like {"sdf":1,"tree":{...}}', 'parameters.recipe');
      try { out.recipe = normalize({ ...rec, res: p.res != null ? p.res : rec.res, crease: p.crease != null ? p.crease : rec.crease }); } catch (e) { bad('entity.invalid', 'parameters.recipe: ' + e.message, 'parameters.' + (e.path ? 'recipe.' + e.path : 'recipe')); }
      out.res = out.recipe.res; out.crease = out.recipe.crease; return out;
    },
    build(r, ctx) {
      const rec = r.parameters.recipe; let m;
      try { m = bakeRecipe(rec, { res: Math.min(rec.res, CORE_SDF.res), maxVertices: CORE_SDF.vertices }); } catch (e) { bad('entity.invalid', 'SDF model: ' + e.message, 'parameters.recipe'); }
      const o = new THREE.Group(), geos = [], mats = [];
      if (m.positions.length) {
        const g = new THREE.BufferGeometry(); geos.push(g);
        g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3)); g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2)); g.setIndex(new THREE.BufferAttribute(m.indices, 1));
        const base = r.parameters.color, list = rec.materials || [], matFor = i => { const c = list[i] ? list[i].color : base; return ctx.material(new THREE.Color(list.length ? c : base).getHex()); };
        const used = [...new Set(m.groups.map(q => q.mat))], slot = new Map(used.map((v, i) => [v, i])); used.forEach(v => mats.push(matFor(v)));
        m.groups.forEach(q => g.addGroup(q.start, q.count, slot.get(q.mat)));
        const mesh = new THREE.Mesh(g, mats.length === 1 ? mats[0] : mats); mesh.castShadow = mesh.receiveShadow = true; o.add(mesh);
      }
      const boxes = colliderBoxes(rec), none = () => r.components.collider && r.components.collider.type === 'none';
      return { object: o, colliders: () => none() ? [] : toWorld(o, boxes), dispose: () => geos.forEach(g => g.dispose()), stats: { vertices: m.stats.vertices, triangles: m.stats.triangles, hash: m.stats.hash } };
    },
  });
}
