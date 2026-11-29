// District prefabs: the editable city. Each record stores a few parameters (a building's size and facade, a road's length, a street line's spacing ...);
// districtgen.js derives the detail boxes, boxbatch.js draws them as instanced groups and returns the merged colliders. Nothing derived is ever saved.
// Origin of every prefab is on the ground at its centre (like prim.*). Rotate with transform.rotation to face another way.
import * as THREE from 'three';
import { field, validateParams } from '../schema.js';
import { compileBoxes, materialsFor } from '../boxbatch.js';
import { vegetationMesh } from '../vegetation.js';
import { genBuilding, genRoad, genJunction, genSlab, genPromenade, genStreetline, genScatter, genRoom, genTower, WALLS } from '../districtgen.js';
import { FL_MATERIAL_DEFS } from '../flmaterials.js';

const MATS = Object.keys(FL_MATERIAL_DEFS);
const json = (bad, v, path, what) => { try { return typeof v === 'string' ? JSON.parse(v || 'null') : v; } catch (e) { bad('entity.invalid', `${path} is not valid JSON (${what}): ${e.message}`, path); } };
const nums = s => String(s || '').split(',').map(x => parseFloat(x)).filter(Number.isFinite);

export function registerDistrict(E, { toWorld, bad }) {
  // shared plumbing: boxes -> runtime with colliders in world space, light list and an instance counter
  const rt = (r, ctx, boxes, extra = {}) => {
    const c = compileBoxes(boxes, materialsFor(ctx.app)), o = new THREE.Group(); o.add(c.object); let veg = [];
    for (const v of extra.veg || []) { const m = vegetationMesh(v.kind, v.list); o.add(m); veg.push(m); }
    const off = () => r.components.collider && r.components.collider.type === 'none';
    return { object: o, colliders: () => off() ? [] : toWorld(o, c.solids), instanceCount: () => c.instances + veg.reduce((n, m) => n + m.count, 0), info: () => ({ boxes: c.instances, draws: c.draws + veg.length, solids: c.solids.length }),
      lights: () => (extra.lamps || []).map(([x, y, z]) => { const v = new THREE.Vector3(x, y, z); o.updateMatrixWorld(true); return v.applyMatrix4(o.matrixWorld); }), dispose: () => { c.dispose(); veg.forEach(m => m.dispose()); } };
  };
  const reg = (name, label, schema, make, cat = 'District', validate) => E.register(name, { label, category: cat, components: ['model', 'collider'], schema, ...(validate ? { validate } : {}), build: (r, ctx) => make(r, ctx, r.parameters) });

  reg('district.building', 'Building', [field('size', 'vec3', { min: 3, max: 80, default: [26, 18, 18], label: 'Width, height, depth', step: 0.5 }), field('front', 'enum', { options: ['+z', '-z'], default: '+z', label: 'Faces' }),
    field('wall', 'enum', { options: WALLS, default: 'stucco1', label: 'Wall' }), field('sky', 'int', { min: 0, max: 12, default: 0, label: 'Skyline floors above' }), field('seed', 'int', { min: 0, max: 99999, default: 1, label: 'Seed (windows, balconies)' })],
    (r, c, p) => rt(r, c, genBuilding({ w: p.size[0], h: p.size[1], d: p.size[2], front: p.front === '-z' ? -1 : 1, wall: p.wall, sky: p.sky, seed: p.seed }).list.map(b => ({ ...b, y: b.y }))));
  reg('district.road', 'Road', [field('length', 'number', { min: 6, max: 400, default: 100, step: 1, label: 'Length' }), field('width', 'number', { min: 4, max: 20, default: 8.4, step: 0.2, label: 'Carriageway width' }), field('dashed', 'bool', { default: true, label: 'Centre dashes' }), field('pavement', 'bool', { default: true, label: 'Pavements and kerbs' }), field('gaps', 'string', { default: '', label: 'Dash gaps at (m along road, comma list)' })],
    (r, c, p) => rt(r, c, genRoad({ length: p.length, width: p.width, dashed: p.dashed, pavement: p.pavement, gaps: nums(p.gaps) }).list), 'District');
  reg('district.junction', 'Junction', [field('size', 'number', { min: 6, max: 30, default: 12, step: 0.5, label: 'Size' })], (r, c, p) => rt(r, c, genJunction({ size: p.size }).list));
  reg('district.slab', 'Slab', [field('size', 'vec3', { min: 0.02, max: 400, default: [10, 0.15, 10], label: 'Size', step: 0.05 }), field('mat', 'enum', { options: MATS, default: 'paving', label: 'Material' }), field('solid', 'bool', { default: false, label: 'Blocks movement' })],
    (r, c, p) => rt(r, c, genSlab({ size: p.size, mat: p.mat, solid: p.solid }).list));
  reg('district.promenade', 'Promenade', [field('length', 'number', { min: 4, max: 400, default: 100, step: 1, label: 'Length' }), field('width', 'number', { min: 1, max: 20, default: 4, step: 0.5, label: 'Width' }), field('rails', 'bool', { default: true, label: 'Sea-side railing' })], (r, c, p) => rt(r, c, genPromenade(p).list));
  reg('district.streetline', 'Palms and lamps', [field('length', 'number', { min: 6, max: 400, default: 100, step: 1, label: 'Length' }), field('spacing', 'number', { min: 6, max: 60, default: 17, step: 1, label: 'Spacing' }), field('palms', 'bool', { default: true, label: 'Palms' }), field('lamps', 'bool', { default: true, label: 'Street lamps' }), field('seed', 'int', { min: 0, max: 99999, default: 1, label: 'Seed' }), field('skip', 'string', { default: '', label: 'Skip near (m along line)' })],
    (r, c, p) => { const g = genStreetline({ length: p.length, spacing: p.spacing, palms: p.palms, lamps: p.lamps, seed: p.seed, skip: nums(p.skip) }); return rt(r, c, g.S.list, { veg: g.palms.length ? [{ kind: 'palm', list: g.palms }] : [], lamps: g.lamps }); });
  reg('district.scatter', 'Vegetation patch', [field('width', 'number', { min: 1, max: 300, default: 20, step: 1, label: 'Width' }), field('depth', 'number', { min: 1, max: 300, default: 8, step: 1, label: 'Depth' }), field('count', 'int', { min: 1, max: 400, default: 20, label: 'Count' }), field('kind', 'enum', { options: ['shrub', 'tree', 'palm'], default: 'shrub', label: 'Kind' }), field('seed', 'int', { min: 0, max: 99999, default: 1, label: 'Seed' })],
    (r, c, p) => rt(r, c, [], { veg: [{ kind: p.kind, list: genScatter({ size: [p.width, p.depth], count: p.count, kind: p.kind, seed: p.seed }) }] }));
  const roomSchema = [field('size', 'vec3', { min: 2, max: 60, default: [20, 3.35, 14], label: 'Width, height, depth', step: 0.05 }), field('wall', 'enum', { options: MATS, default: 'concrete', label: 'Wall' }), field('roof', 'bool', { default: true, label: 'Roof slab' }),
    field('openings', 'string', { default: '{}', label: 'Openings (JSON: {"s":[{"offset":0,"width":1.3,"sill":0,"top":2.3}]}; n=-z s=+z w=-x e=+x)' }), field('roofHole', 'string', { default: '', label: 'Roof hole [x,z,w,d] (lift shaft)' }), field('floorHole', 'string', { default: '', label: 'Floor hole [x,z,w,d]' })];
  const hole = (bad, v, path) => { if (!v) return []; const a = json(bad, v, path, 'four numbers'); if (!Array.isArray(a) || a.length !== 4 || !a.every(Number.isFinite)) bad('entity.invalid', `${path} must look like [x,z,width,depth]`, path); return [a]; };
  reg('district.room', 'Room shell', roomSchema, (r, c, p) => rt(r, c, genRoom({ width: p.size[0], depth: p.size[2], height: p.size[1], wall: p.wall, roof: p.roof, openings: json(bad, p.openings, 'parameters.openings', 'openings') || {}, holes: hole(bad, p.roofHole, 'parameters.roofHole'), floorHoles: hole(bad, p.floorHole, 'parameters.floorHole') }).list), 'Interiors',
    p => { const o = validateParams(roomSchema, p, bad); const op = json(bad, o.openings, 'parameters.openings', 'openings'); if (!op || typeof op !== 'object' || Array.isArray(op)) bad('entity.invalid', 'parameters.openings must be an object like {"s":[...]}', 'parameters.openings'); hole(bad, o.roofHole, 'parameters.roofHole'); hole(bad, o.floorHole, 'parameters.floorHole'); return o; });
  reg('district.tower', 'Tower with lift shaft', [field('size', 'vec3', { min: 4, max: 80, default: [19.5, 24, 13.5], label: 'Width, height, depth', step: 0.1 }), field('shaft', 'string', { default: '', label: 'Lift shaft [x,z,w,d] from centre' }), field('sill', 'number', { min: 0, max: 40, default: 6, step: 0.2, label: 'First window row' }), field('seed', 'int', { min: 0, max: 99999, default: 3, label: 'Seed' })],
    (r, c, p) => rt(r, c, genTower({ w: p.size[0], d: p.size[2], h: p.size[1], shaft: hole(bad, p.shaft, 'parameters.shaft')[0] || null, sill: p.sill, seed: p.seed }).list), 'District');
  // literal boxes captured from another scene (FIRST LIGHT import, furniture): [[x, y(bottom), z, w, h, d, "material", solid?], ...] relative to the entity
  reg('district.cluster', 'Box cluster', [field('boxes', 'string', { default: '[]', label: 'Boxes JSON [[x,y,z,w,h,d,"mat",solid]]' }), field('label', 'string', { default: 'cluster', label: 'Name' })],
    (r, c, p) => rt(r, c, clusterBoxes(p.boxes)), 'Interiors',
    p => { const o = { boxes: p.boxes ?? '[]', label: String(p.label || 'cluster').slice(0, 48) }; if (typeof o.boxes !== 'string') o.boxes = JSON.stringify(o.boxes); const a = json(bad, o.boxes, 'parameters.boxes', 'a list of boxes'); if (!Array.isArray(a)) bad('entity.invalid', 'parameters.boxes must be a list', 'parameters.boxes'); if (a.length > 4000) bad('entity.invalid', 'a cluster holds up to 4000 boxes', 'parameters.boxes'); for (const b of a) if (!Array.isArray(b) || b.length < 7 || !b.slice(0, 6).every(Number.isFinite) || !MATS.includes(b[6])) bad('entity.invalid', 'each box is [x,y,z,w,h,d,"material",solid?] with a known material', 'parameters.boxes'); return o; });
}
export function clusterBoxes(s) { return JSON.parse(s || '[]').map(([x, y, z, w, h, d, mat, solid]) => ({ x, y, z, w, h, d, mat, solid: !!solid })); }
export const DISTRICT_ITEMS = [['district.building', 'Building', 'District', {}], ['district.building', 'Apartment block (8 floors)', 'District', { size: [32, 28, 20], sky: 5 }], ['district.building', 'Mid-rise (14 floors)', 'District', { size: [36, 48, 24], sky: 6 }], ['district.building', 'Shopfront', 'District', { size: [22, 10, 14], sky: 2 }], ['district.tower', 'Tower with lift shaft', 'District', {}], ['district.road', 'Road', 'District', {}], ['district.junction', 'Junction', 'District', {}], ['district.slab', 'Slab', 'District', {}], ['district.promenade', 'Promenade', 'District', {}], ['district.streetline', 'Palms and lamps', 'District', {}], ['district.scatter', 'Vegetation patch', 'District', {}], ['district.room', 'Room shell', 'Interiors', {}], ['district.cluster', 'Box cluster', 'Interiors', {}]];
