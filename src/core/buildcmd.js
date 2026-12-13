// Building authoring commands: building.create (a floor plan becomes a group of walls, slabs, stairs and roof), building.furnish (a room type becomes furniture),
// building.inspect, building.list. A building is an ordinary group entity with ordinary build.* children, so prefab.create on it saves it as a prefab.
import { planBuilding, layoutRoom, checkPlan, PlanError, ROOM_TYPES, OPENING_WIDTH } from './buildplan.js';
import { FURNITURE } from './furniture.js';

export const BUILDING_COMMANDS = {
  'building.create': '{id?, at?:[x,z], width, depth, floors?:1..6, floorHeight?:2.8, wall?:0.2, roof?:"gable"|"flat"|"none", rooms?:[{id,name?,type:"living|bedroom|kitchen|bath|office|hall",x0,z0,x1,z1}], openings?:[{room,side:"n|s|e|w",kind:"door|window|gate",at?,floor?}], stairs?:"roomId"} → a building: walls with openings, floor slabs, a stairwell, stairs, a roof, as one group you can move or save as a prefab. Plan coordinates are metres from the footprint\'s north-west corner. One undo step.',
  'building.furnish': '{id (the building), room, type?, floor?:0, clear?:true} → place furniture in a room from its type (or the one you give). Items that do not fit are skipped and listed. One undo step.',
  'building.inspect': '{id} → the building\'s plan, rooms and part counts.',
  'building.list': '{} → the buildings in this scene.',
};

const isBuilding = r => r && r.prefab === 'prefab.group' && r.state && r.state.building;
const sizeOf = id => { const f = FURNITURE.find(x => x[0] === id); return f ? f[2] : null; };

export function buildingCommand(app, core, c) {
  const E = app.entities, fail = (code, msg, extra) => ({ ok: false, code, msg, ...(extra || {}) });
  const snap = () => E.serialize(), restore = s => E.load(s);
  const tx = (label, fn) => {
    const before = snap();
    try { const out = fn(); const after = snap(); core.push({ label, undo: () => restore(before), redo: () => restore(after) }); return out; }
    catch (e) { restore(before); if (e instanceof PlanError) return fail(e.code, e.message, e.path ? { path: e.path } : undefined); if (e && e.code) return fail(e.code, e.message, e.path ? { path: e.path } : undefined); throw e; }
  };
  const groundAt = (x, z) => { try { return app.terrain.hAt(x, z); } catch (e) { return 0; } };
  const need = id => { const r = E.recs.get(String(id)); if (!isBuilding(r)) throw new PlanError('building.unknown', `"${id}" is not a building made with building.create. Run {"cmd":"building.list"}.`, 'id'); return r; };
  switch (c.cmd) {
    case 'building.list': return { ok: true, buildings: [...E.recs.values()].filter(isBuilding).map(r => ({ id: r.id, rooms: r.state.building.plan.rooms.map(x => x.id), floors: r.state.building.plan.floors, parts: [...E.recs.values()].filter(x => x.parent === r.id).length })) };
    case 'building.inspect': { try { const r = need(c.id), P = r.state.building.plan; return { ok: true, id: r.id, plan: P, rooms: P.rooms, furnished: r.state.building.furnished || {}, parts: [...E.recs.values()].filter(x => x.parent === r.id).length }; } catch (e) { return fail(e.code, e.message); } }
    case 'building.create': return tx('building.create', () => {
      const res = planBuilding(c), P = res.plan, at = Array.isArray(c.at) ? P.origin : (() => { const f = app.focusPoint ? app.focusPoint() : { x: 0, z: 0 }; return [Math.round(f.x), Math.round(f.z)]; })();
      const root = E.create({ prefab: 'prefab.group', ...(c.id ? { id: String(c.id) } : {}), position: [at[0], groundAt(at[0], at[1]), at[1]], tags: ['building'], state: { building: { plan: { width: P.width, depth: P.depth, floors: P.floors, floorHeight: P.floorHeight, wall: P.wall, roof: P.roof, rooms: P.rooms, openings: P.openings, stairs: P.stairs ? P.stairs.room : null } } } });
      if (root.id.length > 36) throw new PlanError('building.id', 'Use a building id of 36 characters or fewer.', 'id');
      for (const p of res.parts) E.create({ prefab: p.prefab, id: `${root.id}_${p.local}`, parent: root.id, position: p.position, rotationDeg: p.rotationDeg, parameters: p.parameters, tags: p.tags });
      return { ok: true, id: root.id, parts: res.parts.length, rooms: P.rooms.map(r => r.id), warnings: res.warnings, msg: `Built ${root.id}: ${P.rooms.length} room${P.rooms.length === 1 ? '' : 's'}, ${P.floors} floor${P.floors === 1 ? '' : 's'}, ${res.parts.length} parts.${res.warnings.length ? ' ' + res.warnings.join(' ') : ''}` };
    });
    case 'building.furnish': return tx('building.furnish', () => {
      const b = need(c.id), P = b.state.building.plan, room = P.rooms.find(r => r.id === String(c.room)); if (!room) throw new PlanError('building.room', `No room "${c.room}" in ${b.id}. Rooms: ${P.rooms.map(r => r.id).join(', ')}.`, 'room');
      const type = c.type == null ? room.type : String(c.type); if (!ROOM_TYPES.includes(type)) throw new PlanError('building.invalid', `type must be one of ${ROOM_TYPES.join(', ')}`, 'type');
      const floor = Math.round(+c.floor || 0); if (floor < 0 || floor >= P.floors) throw new PlanError('building.floor', `${b.id} has floors 0 to ${P.floors - 1}.`, 'floor');
      const tag = `furn:${room.id}:${floor}`;
      if (c.clear !== false) for (const r of [...E.recs.values()]) if (r.parent === b.id && r.tags.includes(tag)) E.remove(r.id);
      const lay = layoutRoom(room, type, P.wall, sizeOf), cx = P.width / 2, cz = P.depth / 2; let n = 0;
      for (const it of lay.items) { const id = `${b.id}_f${floor}${room.id}${n++}`.slice(0, 64); E.create({ prefab: 'asset', id, parent: b.id, position: [it.position[0] - cx, floor * P.floorHeight + it.position[1], it.position[2] - cz], rotationDeg: [0, it.yaw, 0], parameters: { assetId: it.assetId }, tags: ['furniture', tag] }); }
      const st = E.get(b.id).state; E.set(b.id, { state: { ...st, building: { ...st.building, furnished: { ...(st.building.furnished || {}), [`${room.id}:${floor}`]: type } } } });
      return { ok: true, placed: lay.items.length, skipped: lay.skipped, msg: `Furnished ${room.id} as ${type}: ${lay.items.length} item${lay.items.length === 1 ? '' : 's'}${lay.skipped.length ? `, ${lay.skipped.length} did not fit (${lay.skipped.join(', ')})` : ''}.` };
    });
  }
  return fail('building.unknown', 'Unknown building command ' + c.cmd);
}
export { checkPlan, OPENING_WIDTH };
