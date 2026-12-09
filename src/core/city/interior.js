// Interior compiler (gate 02, foundation): footprint + floors + purpose -> rooms, walls with door gaps, stairs, windows, furniture slots, collision boxes and a walkability graph.
// Pure functions, no three.js, deterministic from a seed. A cafe is not an apartment: the purpose picks the room program. Representation levels: B0 silhouette ... B3 generated accessible interior
// (this file) ... B5 authored. Only B3 layout exists here; furnishing is slots (kind + position), not meshes. Not yet connected to the streamed world's buildings.
import { mulberry32 } from '../util.js';

export const PROGRAMS = {
  cafe: { ground: ['counter', 'seating', 'kitchen', 'toilet'], upper: ['storage'], door: 'front', ceiling: 3.4 },
  shop: { ground: ['sales', 'storage'], upper: ['storage'], door: 'front', ceiling: 3.4 },
  apartment: { ground: ['lobby', 'living', 'bedroom', 'bath'], upper: ['living', 'bedroom', 'bath', 'kitchen'], door: 'front', ceiling: 2.7 },
  house: { ground: ['living', 'kitchen', 'bedroom', 'bath'], upper: ['bedroom', 'bedroom', 'bath'], door: 'front', ceiling: 2.6 },
  office: { ground: ['reception', 'open', 'meeting', 'toilet'], upper: ['open', 'meeting', 'toilet'], door: 'front', ceiling: 3.0 }
};
const FURN = { counter: ['counter', 'till', 'stool'], seating: ['table', 'chair', 'chair'], kitchen: ['cooker', 'bench', 'fridge'], toilet: ['toilet', 'basin'], storage: ['shelf', 'shelf', 'crate'], sales: ['shelf', 'shelf', 'shelf', 'till'], lobby: ['mailboxes'], living: ['sofa', 'table', 'tv'], bedroom: ['bed', 'wardrobe'], bath: ['bath', 'basin', 'toilet'], reception: ['desk', 'chair'], open: ['desk', 'desk', 'chair'], meeting: ['table', 'chair', 'chair'] };
export const WALL_T = 0.2, DOOR_W = 0.95, DOOR_H = 2.1, STAIR_W = 1.1;

/* split rect {x,z,w,d} into n cells with a BSP, longest side first; returns rects */
function split(rect, n, rand) {
  const cells = [rect];
  while (cells.length < n) {
    cells.sort((a, b) => Math.max(b.w, b.d) - Math.max(a.w, a.d)); const c = cells.shift(), alongX = c.w >= c.d, t = 0.4 + rand() * 0.2;
    if (alongX) { const w1 = c.w * t; cells.push({ x: c.x, z: c.z, w: w1, d: c.d }, { x: c.x + w1, z: c.z, w: c.w - w1, d: c.d }); } else { const d1 = c.d * t; cells.push({ x: c.x, z: c.z, w: c.w, d: d1 }, { x: c.x, z: c.z + d1, w: c.w, d: c.d - d1 }); }
  }
  return cells;
}
const shared = (a, b) => {   // shared wall segment between two rects, or null
  const eps = 1e-6;
  if (Math.abs(a.x + a.w - b.x) < eps || Math.abs(b.x + b.w - a.x) < eps) { const x = Math.abs(a.x + a.w - b.x) < eps ? b.x : a.x, z0 = Math.max(a.z, b.z), z1 = Math.min(a.z + a.d, b.z + b.d); if (z1 - z0 > DOOR_W + 0.4) return { dir: 'x', at: x, from: z0, to: z1 }; }
  if (Math.abs(a.z + a.d - b.z) < eps || Math.abs(b.z + b.d - a.z) < eps) { const z = Math.abs(a.z + a.d - b.z) < eps ? b.z : a.z, x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w); if (x1 - x0 > DOOR_W + 0.4) return { dir: 'z', at: z, from: x0, to: x1 }; }
  return null;
};

/* compile: footprint {w,d} metres (an axis-aligned envelope; real footprints are fitted to their oriented bounding box by the caller), floors, purpose, seed.
   Returns {floors:[{y, rooms:[{id,kind,x,z,w,d}], doors:[{a,b,dir,at,pos}], entrance?, stairs?, windows:[], furniture:[], walls:[box]}], graph:{nodes,edges}, stats} in building-local metres, x,z from the envelope corner. */
export function compileInterior({ w, d, floors = 1, purpose = 'house', seed = 1 }) {
  const prog = PROGRAMS[purpose] || PROGRAMS.house, rand = mulberry32(seed | 0), H = prog.ceiling, out = { purpose, w, d, ceiling: H, floors: [] };
  if (w < 4 || d < 4) return { ...out, error: 'footprint too small for an interior (needs at least 4 x 4 m)' };
  const stairW = STAIR_W, stairLen = 3.2, sx = w - stairW - 0.4, sz = d - stairLen - 0.4;   // stairwell tucked into the back right corner, same place on every floor
  const hasStairs = floors > 1 && sx > 1 && sz > 1;
  for (let f = 0; f < floors; f++) {
    const kinds = (f === 0 ? prog.ground : prog.upper).slice(), n = Math.max(1, Math.min(kinds.length, Math.floor(w * d / 14)));
    const circ = { x: 0, z: 0, w, d }, rects = split(circ, n, rand), rooms = rects.map((r, i) => ({ id: f + ':' + i, kind: kinds[i % kinds.length], ...r }));
    // the room holding the stairwell and, on the ground floor, the entrance gets the circulation role
    const flo = { y: f * (H + 0.3), rooms, doors: [], windows: [], furniture: [], walls: [] };
    const doors = new Set();
    // connect rooms: spanning tree over shared walls (prefer long walls), then every door is a gap in that wall
    const edges = []; for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { const s = shared(rooms[i], rooms[j]); if (s) edges.push({ i, j, s, len: s.to - s.from }); }
    edges.sort((a, b) => b.len - a.len); const parent = rooms.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (const e of edges) { if (find(e.i) === find(e.j)) continue; parent[find(e.i)] = find(e.j); const pos = (e.s.from + e.s.to) / 2; flo.doors.push({ a: rooms[e.i].id, b: rooms[e.j].id, dir: e.s.dir, at: e.s.at, pos }); doors.add(e.s.dir + ':' + e.s.at + ':' + e.s.from); }
    if (find(0) !== find(rooms.length - 1) && rooms.length > 1) { const roots = new Set(rooms.map((_, i) => find(i))); if (roots.size > 1) out.error = 'rooms could not be connected'; }
    if (f === 0) { const front = rooms.reduce((b, r) => (r.z < b.z ? r : b), rooms[0]); flo.entrance = { room: front.id, dir: 'z', at: 0, pos: front.x + front.w / 2 }; }
    if (hasStairs) { const host = rooms.find(r => sx >= r.x && sx + stairW <= r.x + r.w + 1e-6 && sz >= r.z && sz + stairLen <= r.z + r.d + 1e-6) || rooms.find(r => r.w > stairW + 1 && r.d > stairLen + 1); if (host) flo.stairs = { room: host.id, x: Math.max(host.x + 0.2, Math.min(sx, host.x + host.w - stairW - 0.2)), z: Math.max(host.z + 0.2, Math.min(sz, host.z + host.d - stairLen - 0.2)), w: stairW, len: stairLen, rise: H + 0.3, up: f < floors - 1, down: f > 0 }; }
    // window on every exterior wall of every room that is long enough, aligned so the same wall has the same rhythm on every floor
    for (const r of rooms) for (const side of [['z', 0, r.z < 1e-6], ['z', d, r.z + r.d > d - 1e-6], ['x', 0, r.x < 1e-6], ['x', w, r.x + r.w > w - 1e-6]]) {
      if (!side[2]) continue; const len = side[0] === 'z' ? r.w : r.d, a0 = side[0] === 'z' ? r.x : r.z, k = Math.floor(len / 2.6);
      for (let q = 0; q < k; q++) { const pos = a0 + (q + 0.5) * len / k; if (f === 0 && side[0] === 'z' && side[1] === 0 && flo.entrance && Math.abs(pos - flo.entrance.pos) < 1.4) continue; flo.windows.push({ room: r.id, dir: side[0], at: side[1], pos, w: 1.3, h: 1.3, sill: 0.9 }); }
    }
    for (const r of rooms) { const list = FURN[r.kind] || []; list.forEach((kind, i) => { const px = r.x + 0.6 + ((i * 1.1 + rand() * 0.4) % Math.max(0.5, r.w - 1.2)), pz = r.z + 0.6 + ((i * 0.9 + rand() * 0.4) % Math.max(0.5, r.d - 1.2)); if (!(flo.stairs && px > flo.stairs.x - 0.4 && px < flo.stairs.x + stairW + 0.4 && pz > flo.stairs.z - 0.4 && pz < flo.stairs.z + stairLen + 0.4)) flo.furniture.push({ room: r.id, kind, x: +px.toFixed(2), z: +pz.toFixed(2) }); }); }
    // wall collision boxes (centre x,z, size w,d, height) with door gaps cut out
    const wallBox = (dir, at, from, to) => { const gaps = [...flo.doors.filter(q => q.dir === dir && Math.abs(q.at - at) < 1e-6).map(q => q.pos)]; if (flo.entrance && dir === 'z' && at === 0) gaps.push(flo.entrance.pos); gaps.sort((a, b) => a - b); let c = from; const seg = (a, b) => { if (b - a > 0.05) flo.walls.push(dir === 'z' ? { x: (a + b) / 2, z: at, w: b - a, d: WALL_T, h: H } : { x: at, z: (a + b) / 2, w: WALL_T, d: b - a, h: H }); }; for (const g of gaps) { seg(c, g - DOOR_W / 2); c = g + DOOR_W / 2; } seg(c, to); };
    const seen = new Set(); for (const r of rooms) for (const [dir, at, a, b] of [['z', r.z, r.x, r.x + r.w], ['z', r.z + r.d, r.x, r.x + r.w], ['x', r.x, r.z, r.z + r.d], ['x', r.x + r.w, r.z, r.z + r.d]]) { const key = dir + ':' + at.toFixed(3) + ':' + a.toFixed(3) + ':' + b.toFixed(3); if (!seen.has(key)) { seen.add(key); wallBox(dir, at, a, b); } }
    out.floors.push(flo);
  }
  out.graph = walkGraph(out);
  out.stats = { rooms: out.floors.reduce((s, f) => s + f.rooms.length, 0), doors: out.floors.reduce((s, f) => s + f.doors.length, 0), windows: out.floors.reduce((s, f) => s + f.windows.length, 0), furniture: out.floors.reduce((s, f) => s + f.furniture.length, 0), stairs: out.floors.filter(f => f.stairs).length };
  return out;
}
/* walkability graph over rooms (+ the outside as 'out'): doors and the entrance are edges, stairs join the same room id across floors */
export function walkGraph(b) {
  const nodes = new Set(['out']), edges = []; for (const f of b.floors) { for (const r of f.rooms) nodes.add(r.id); for (const q of f.doors) edges.push([q.a, q.b]); if (f.entrance) edges.push(['out', f.entrance.room]); }
  for (let i = 0; i + 1 < b.floors.length; i++) { const a = b.floors[i].stairs, c = b.floors[i + 1].stairs; if (a && c) edges.push([a.room, c.room]); }
  return { nodes: [...nodes], edges };
}
export function reachable(graph, from = 'out') { const adj = new Map(); for (const n of graph.nodes) adj.set(n, []); for (const [a, b] of graph.edges) { adj.get(a).push(b); adj.get(b).push(a); } const seen = new Set([from]), q = [from]; while (q.length) { const n = q.pop(); for (const m of adj.get(n)) if (!seen.has(m)) { seen.add(m); q.push(m); } } return seen; }
