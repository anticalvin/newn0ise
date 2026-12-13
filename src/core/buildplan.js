// Building authoring, the pure part: a floor plan (footprint, rooms, openings, stairs, roof) becomes a list of ordinary build.* parts, and a room type becomes a furniture layout.
// No three.js here, so node tests cover it. buildcmd.js turns the parts into entities under one group, so "save as prefab" is just prefab.create on that group.
// Plan coordinates: metres, origin at the footprint's minimum corner, x east, z south. Parts come back relative to the footprint centre. Rooms are rectangles shared by every floor.

export class PlanError extends Error { constructor(code, msg, path) { super(msg); this.code = code; this.path = path; } }
const bad = (code, msg, path) => { throw new PlanError(code, msg, path); };
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, EPS = 0.02;
const num = (v, a, b, d, path) => { if (v == null) return d; if (!Number.isFinite(+v)) bad('building.invalid', `${path} must be a number`, path); return Math.min(b, Math.max(a, +v)); };
export const ROOM_TYPES = ['living', 'bedroom', 'kitchen', 'bath', 'office', 'hall'];
export const OPENING_WIDTH = { door: 1.5, window: 1.7, gate: 3.0 };

export function checkPlan(p = {}) {
  const width = num(p.width, 2, 60, 8, 'width'), depth = num(p.depth, 2, 60, 6, 'depth'), floors = Math.round(num(p.floors, 1, 6, 1, 'floors')), floorHeight = num(p.floorHeight, 2.2, 4.5, 2.8, 'floorHeight'), wall = num(p.wall, 0.1, 0.5, 0.2, 'wall');
  const roof = p.roof == null ? 'gable' : p.roof; if (!['gable', 'flat', 'none'].includes(roof)) bad('building.invalid', 'roof must be gable, flat or none', 'roof');
  const rooms = (Array.isArray(p.rooms) && p.rooms.length ? p.rooms : [{ id: 'main', type: 'living', x0: 0, z0: 0, x1: width, z1: depth }]).map((r, i) => {
    const id = String(r.id == null ? 'room' + (i + 1) : r.id); if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) bad('building.invalid', `room id "${id}" must be 1-24 letters, digits, _ or -`, `rooms[${i}].id`);
    const type = r.type == null ? 'hall' : String(r.type); if (!ROOM_TYPES.includes(type)) bad('building.invalid', `room type must be one of ${ROOM_TYPES.join(', ')}`, `rooms[${i}].type`);
    const x0 = r1(+r.x0), z0 = r1(+r.z0), x1 = r1(+r.x1), z1 = r1(+r.z1);
    if (![x0, z0, x1, z1].every(Number.isFinite)) bad('building.invalid', `room "${id}" needs x0, z0, x1, z1 in metres`, `rooms[${i}]`);
    if (x1 - x0 < 1.2 || z1 - z0 < 1.2) bad('building.room_small', `Room "${id}" is smaller than 1.2 m on a side. Make it bigger.`, `rooms[${i}]`);
    if (x0 < -EPS || z0 < -EPS || x1 > width + EPS || z1 > depth + EPS) bad('building.room_outside', `Room "${id}" sticks out of the ${width} x ${depth} m footprint. Move it inside or make the footprint bigger.`, `rooms[${i}]`);
    return { id, name: String(r.name || id).slice(0, 40), type, x0, z0, x1, z1 };
  });
  if (rooms.length > 24) bad('building.invalid', 'At most 24 rooms.', 'rooms');
  const seen = new Set(); for (const r of rooms) { if (seen.has(r.id)) bad('building.invalid', `Two rooms are called "${r.id}".`, 'rooms'); seen.add(r.id); }
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { const a = rooms[i], b = rooms[j]; if (a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.z0 < b.z1 - EPS && b.z0 < a.z1 - EPS) bad('building.room_overlap', `Rooms "${a.id}" and "${b.id}" overlap. Rooms share walls, they do not overlap.`, 'rooms'); }
  const byId = new Map(rooms.map(r => [r.id, r]));
  const openings = (Array.isArray(p.openings) ? p.openings : []).map((o, i) => {
    const room = byId.get(String(o.room)); if (!room) bad('building.invalid', `Opening ${i + 1} names room "${o.room}", which is not in the plan.`, `openings[${i}].room`);
    if (!['n', 's', 'e', 'w'].includes(o.side)) bad('building.invalid', 'side must be n, s, e or w', `openings[${i}].side`);
    const kind = o.kind == null ? 'door' : o.kind; if (!OPENING_WIDTH[kind]) bad('building.invalid', 'kind must be door, window or gate', `openings[${i}].kind`);
    const floor = o.floor == null ? (kind === 'window' ? 'all' : 0) : o.floor === 'all' ? 'all' : Math.round(num(o.floor, 0, floors - 1, 0, `openings[${i}].floor`));
    return { room: room.id, side: o.side, kind, at: o.at == null ? null : num(o.at, 0, 80, 0, `openings[${i}].at`), floor };
  });
  let stairs = null;
  if (p.stairs != null && p.stairs !== false) { const id = typeof p.stairs === 'string' ? p.stairs : p.stairs && p.stairs.room; const room = byId.get(String(id)); if (!room) bad('building.invalid', `stairs needs a room id from the plan, e.g. "stairs":"${rooms[0].id}"`, 'stairs'); if (floors > 1) stairs = { room: room.id, width: num(p.stairs && p.stairs.width, 0.8, 3, 1.1, 'stairs.width') }; }
  return { width, depth, floors, floorHeight, wall, roof, rooms, openings, stairs, origin: Array.isArray(p.at) ? [num(p.at[0], -5000, 5000, 0, 'at[0]'), num(p.at[1], -5000, 5000, 0, 'at[1]')] : [0, 0] };
}

// elementary wall pieces: every room edge, shared edges once, merged along the line
export function wallPieces(rooms) {
  const lines = new Map(), add = (axis, c, a, b, room, side) => { const k = axis + ':' + r1(c); if (!lines.has(k)) lines.set(k, { axis, c: r1(c), edges: [] }); lines.get(k).edges.push({ a, b, room, side }); };
  for (const r of rooms) { add('x', r.z0, r.x0, r.x1, r.id, 'n'); add('x', r.z1, r.x0, r.x1, r.id, 's'); add('z', r.x0, r.z0, r.z1, r.id, 'w'); add('z', r.x1, r.z0, r.z1, r.id, 'e'); }
  const out = [];
  for (const L of lines.values()) {
    const br = [...new Set(L.edges.flatMap(e => [e.a, e.b]))].sort((x, y) => x - y); let cur = null;
    for (let i = 0; i + 1 < br.length; i++) {
      const p = br[i], q = br[i + 1], cov = L.edges.filter(e => e.a <= p + EPS && e.b >= q - EPS); if (!cov.length) { cur = null; continue; }
      const key = cov.map(e => e.room + e.side).sort().join();
      if (cur && cur.key === key && Math.abs(cur.b - p) < EPS) cur.b = q; else { cur = { axis: L.axis, c: L.c, a: p, b: q, key, sides: cov.map(e => ({ room: e.room, side: e.side })), exterior: cov.length === 1 }; out.push(cur); }
    }
  }
  return out;
}

const subtract = (R, H) => {
  const h = { x0: Math.max(R.x0, H.x0), z0: Math.max(R.z0, H.z0), x1: Math.min(R.x1, H.x1), z1: Math.min(R.z1, H.z1) }; if (h.x1 <= h.x0 || h.z1 <= h.z0) return [R];
  return [{ x0: R.x0, z0: R.z0, x1: h.x0, z1: R.z1 }, { x0: h.x1, z0: R.z0, x1: R.x1, z1: R.z1 }, { x0: h.x0, z0: R.z0, x1: h.x1, z1: h.z0 }, { x0: h.x0, z0: h.z1, x1: h.x1, z1: R.z1 }].filter(s => s.x1 - s.x0 > 0.05 && s.z1 - s.z0 > 0.05);
};

export function stairRun(floorHeight) { const steps = Math.ceil(floorHeight / 0.18); return { steps, run: r2(steps * 0.27) }; }

// the whole building as parts: [{local, prefab, position:[x,y,z] (relative to the footprint centre), rotationDeg:[0,yaw,0], parameters, tags, floor}]
export function planBuilding(input) {
  const P = checkPlan(input), cx = P.width / 2, cz = P.depth / 2, T = P.wall, FH = P.floorHeight, parts = [], warnings = [];
  const at = (x, z) => [r2(x - cx), r2(z - cz)];
  let stairBox = null;
  if (P.stairs) {
    const R = P.rooms.find(r => r.id === P.stairs.room), { steps, run } = stairRun(FH), w = P.stairs.width, m = T / 2 + 0.1;
    if (R.z1 - R.z0 - 2 * m >= run && R.x1 - R.x0 - 2 * m >= w) stairBox = { x0: R.x0 + m, z0: R.z0 + m, x1: R.x0 + m + w, z1: R.z0 + m + run, yaw: 0, steps, run, w, room: R.id };
    else if (R.x1 - R.x0 - 2 * m >= run && R.z1 - R.z0 - 2 * m >= w) stairBox = { x0: R.x0 + m, z0: R.z0 + m, x1: R.x0 + m + run, z1: R.z0 + m + w, yaw: 90, steps, run, w, room: R.id };
    else bad('building.stairs_fit', `Room "${R.id}" is too small for stairs: they need ${r1(run + 2 * m)} x ${r1(w + 2 * m)} m. Make the room bigger or pick another room.`, 'stairs');
  }
  const pieces = wallPieces(P.rooms); let nw = 0;
  for (let f = 0; f < P.floors; f++) {
    const y0 = f * FH;
    for (const w of pieces) {
      // openings on this piece
      const here = P.openings.filter(o => (o.floor === 'all' || o.floor === f) && w.sides.some(s => s.room === o.room && s.side === o.side)).map(o => { const R = P.rooms.find(r => r.id === o.room), along = w.axis === 'x' ? [R.x0, R.x1] : [R.z0, R.z1], m = o.at == null ? (along[0] + along[1]) / 2 : along[0] + o.at; return { ...o, m, width: OPENING_WIDTH[o.kind] }; })
        .filter(o => o.m >= w.a + 0.2 && o.m <= w.b - 0.2).sort((p, q) => p.m - q.m);
      const cuts = []; let a = w.a;
      for (const o of here) { const lo = Math.max(a, o.m - o.width / 2), hi = Math.min(w.b, o.m + o.width / 2); if (hi - lo < 1.2) { warnings.push(`A ${o.kind} in "${o.room}" (${o.side}) does not fit its wall.`); continue; } if (lo - a > 0.05) cuts.push({ a, b: lo }); cuts.push({ a: lo, b: hi, opening: o.kind }); a = hi; }
      if (w.b - a > 0.05) cuts.push({ a, b: w.b });
      for (const c of cuts) {
        const len = c.b - c.a, mid = (c.a + c.b) / 2, ext = w.axis === 'x' ? T : 0;   // x-walls run through the corners, z-walls stop at them
        const [px, pz] = w.axis === 'x' ? at(mid, w.c) : at(w.c, mid);
        parts.push({ local: 'w' + nw++, prefab: 'build.wall', position: [px, r2(y0), pz], rotationDeg: [0, w.axis === 'x' ? 0 : 90, 0], parameters: { length: r2(len + ext - (w.axis === 'x' ? 0 : T)), height: FH, thickness: T, material: 'plaster', ...(c.opening ? { opening: c.opening } : {}) }, tags: ['building', w.exterior ? 'exterior' : 'interior'], floor: f });
      }
    }
    let ns = 0;
    for (const R of P.rooms) {
      const rects = f > 0 && stairBox && stairBox.room === R.id ? subtract(R, { x0: stairBox.x0 - 0.02, z0: stairBox.z0 - 0.02, x1: stairBox.x1 + 0.02, z1: stairBox.z1 + 0.02 }) : [R];
      for (const s of rects) { const h = T / 2, ex0 = s.x0 === R.x0 ? h : 0, ex1 = s.x1 === R.x1 ? h : 0, ez0 = s.z0 === R.z0 ? h : 0, ez1 = s.z1 === R.z1 ? h : 0, [px, pz] = at((s.x0 - ex0 + s.x1 + ex1) / 2, (s.z0 - ez0 + s.z1 + ez1) / 2); parts.push({ local: `s${f}_${R.id}_${ns++}`, prefab: 'build.floor', position: [px, r2(y0 - 0.2), pz], rotationDeg: [0, 0, 0], parameters: { width: r2(s.x1 - s.x0 + ex0 + ex1), depth: r2(s.z1 - s.z0 + ez0 + ez1), thickness: 0.2, material: R.type === 'bath' || R.type === 'kitchen' ? 'tile' : 'wood' }, tags: ['building', 'floor'], floor: f }); }
    }
    if (stairBox && f < P.floors - 1) {
      const [px, pz] = at((stairBox.x0 + stairBox.x1) / 2, (stairBox.z0 + stairBox.z1) / 2);
      parts.push({ local: 'st' + f, prefab: 'build.stairs', position: [px, r2(y0), pz], rotationDeg: [0, stairBox.yaw, 0], parameters: { width: stairBox.w, length: stairBox.run, height: FH, steps: stairBox.steps, material: 'wood' }, tags: ['building', 'stairs'], floor: f });
    }
  }
  if (P.roof !== 'none') { const rise = r2(Math.min(2.4, Math.max(0.6, P.depth * 0.28))); parts.push({ local: 'roof', prefab: 'build.roof', position: [0, r2(P.floors * FH), 0], rotationDeg: [0, 0, 0], parameters: { width: r2(P.width + 0.4), depth: r2(P.depth + 0.4), rise, style: P.roof }, tags: ['building', 'roof'], floor: P.floors }); }
  return { plan: P, parts, warnings, stairs: stairBox, rooms: P.rooms };
}

// ---- furnishing ----
// item: [assetId, anchor, along 0..1, yawOverride?, {y?, rel?:[index, dx, dz]}]. Anchors n/s/e/w put the back against that wall; the facing yaw points into the room. c = room centre.
export const LAYOUTS = {
  bedroom: [['furniture.bed', 'n', 0.5], ['furniture.sidetable', 'n', 0.04], ['furniture.sidetable', 'n', 0.96], ['furniture.wardrobe', 'e', 0.3], ['furniture.dresser', 'w', 0.7], ['furniture.rug', 'c', 0.5, 0], ['furniture.plant', 's', 0.05]],
  living: [['furniture.tvstand', 'n', 0.5], ['furniture.tv', 'n', 0.5, null, { y: 0.5 }], ['furniture.sofa', 's', 0.5], ['furniture.rug', 'c', 0.5, 0], ['furniture.coffeetable', 'c', 0.5, 0], ['furniture.armchair', 'e', 0.5], ['furniture.plant', 'n', 0.04], ['furniture.bookshelf', 'w', 0.5]],
  kitchen: [['furniture.kitchen.fridge', 'n', 0.06], ['furniture.kitchen.counter', 'n', 0.25], ['furniture.kitchen.sink', 'n', 0.5], ['furniture.kitchen.stove', 'n', 0.75], ['furniture.kitchen.counter', 'n', 0.94], ['furniture.table.round', 'c', 0.5, 0], ['furniture.stool', 'c', 0.5, 0, { rel: [5, 0.7, 0] }]],
  bath: [['furniture.bath.toilet', 'n', 0.12], ['furniture.bath.sink', 'n', 0.7], ['furniture.bath.tub', 's', 0.5]],
  office: [['furniture.desk', 'n', 0.5], ['furniture.chair', 'c', 0.5, 180, { rel: [0, 0, 0.8] }], ['furniture.bookshelf', 'w', 0.5], ['furniture.bookshelf', 'e', 0.5], ['furniture.plant', 's', 0.06]],
  hall: [['furniture.plant', 'n', 0.06], ['furniture.sidetable', 'n', 0.5]],
};
const FACE = { n: 0, s: 180, w: 90, e: 270 };

// sizeOf(assetId) → [w,h,d] or null. Returns {items:[{assetId, position:[x,y,z] (plan coords, room floor level), yaw}], skipped:[assetId]}
export function layoutRoom(room, type, wall, sizeOf) {
  const m = wall / 2 + 0.05, ix0 = room.x0 + m, iz0 = room.z0 + m, ix1 = room.x1 - m, iz1 = room.z1 - m, placed = [], items = [], skipped = [];
  const rect = it => { const sw = it.yaw % 180 === 0 ? it.size[0] : it.size[2], sd = it.yaw % 180 === 0 ? it.size[2] : it.size[0]; return { x0: it.x - sw / 2, x1: it.x + sw / 2, z0: it.z - sd / 2, z1: it.z + sd / 2 }; };
  (LAYOUTS[type] || []).forEach((spec, i) => {
    const [assetId, anchor, along, yawOv, opt = {}] = spec, size = sizeOf(assetId); if (!size) { skipped.push(assetId); placed.push(null); return; }
    const yaw = yawOv == null ? (anchor === 'c' ? 0 : FACE[anchor]) : yawOv, sw = yaw % 180 === 0 ? size[0] : size[2], sd = yaw % 180 === 0 ? size[2] : size[0];
    if (sw > ix1 - ix0 + 1e-6 || sd > iz1 - iz0 + 1e-6) { skipped.push(assetId); placed.push(null); return; }
    let x, z;
    if (opt.rel) { const base = placed[opt.rel[0]]; if (!base) { skipped.push(assetId); placed.push(null); return; } x = base.x + opt.rel[1]; z = base.z + opt.rel[2]; }
    else if (anchor === 'n' || anchor === 's') { x = ix0 + sw / 2 + (ix1 - ix0 - sw) * along; z = anchor === 'n' ? iz0 + sd / 2 : iz1 - sd / 2; }
    else if (anchor === 'e' || anchor === 'w') { z = iz0 + sd / 2 + (iz1 - iz0 - sd) * along; x = anchor === 'w' ? ix0 + sw / 2 : ix1 - sw / 2; }
    else { x = (room.x0 + room.x1) / 2; z = (room.z0 + room.z1) / 2; }
    const it = { assetId, x: r2(x), z: r2(z), y: opt.y || 0, yaw, size }, rc = rect(it);
    if (rc.x0 < ix0 - 0.01 || rc.x1 > ix1 + 0.01 || rc.z0 < iz0 - 0.01 || rc.z1 > iz1 + 0.01) { skipped.push(assetId); placed.push(null); return; }
    const flat = size[1] < 0.05 || opt.y; const clash = !flat && placed.some((o, j) => o && !o.flat && j !== i && (() => { const q = rect(o); return rc.x0 < q.x1 + 0.05 && q.x0 < rc.x1 + 0.05 && rc.z0 < q.z1 + 0.05 && q.z0 < rc.z1 + 0.05; })());
    if (clash) { skipped.push(assetId); placed.push(null); return; }
    placed.push({ ...it, flat }); items.push({ assetId, position: [it.x, it.y, it.z], yaw });
  });
  return { items, skipped };
}
