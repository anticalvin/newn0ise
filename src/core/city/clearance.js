// Door, doorway and stair clearance for generated, furnished interiors (genEnterable). Pure: no three.js, runs in node tests and in the page.
// A walking collision grid is built per storey from the solid boxes the player's capsule would hit (between step height and head height), grown by the capsule radius.
// Every door has a CLEARANCE ZONE (door width plus swing arc plus approach area) that no furniture collider may touch, and every door and stair foot must be reachable from the
// way in by a walkable path on the grid (flood fill). Used by tools/clearance-test.mjs (all kinds, many seeds) and tools/core-smoke-city.mjs (the live flat).
export const CAPSULE_R = 0.3;   // player collider radius (m); paths must be at least this far from every solid
const CELL = 0.1, STEP = 0.3, HEAD = 1.8;
const STRUCTURE = new Set(['plaster']);   // the partition walls furnish() cuts the doorways into: structure, not furniture

/** genEnterable's result in the building's own frame (front = +z): a building built facing -z is rotated half a turn back. */
export function localView(g) { if (g.front !== -1) return g; return { ...g, S: { list: g.S.list.map(b => ({ ...b, x: -b.x, z: -b.z })) }, doorways: g.doorways.map(q => ({ ...q, x: -q.x, z: -q.z })), front: 1 }; }

/** Clearance zones in the building's local frame (front = +z). Each {kind, f, x0, z0, x1, z1}. */
export function clearanceZones(g, w, d) {
  const T = g.T ?? 0.3, z1 = d / 2 - T, zs = [], DW = g.door.w, st = g.stair;
  // the street door: its width plus 0.35 m each side for the swing and the handle, 1.5 m deep into the room (door leaf swing and the step in)
  zs.push({ kind: 'front door', f: 0, x0: -(DW / 2 + 0.35), x1: DW / 2 + 0.35, z0: z1 - 1.5, z1: z1 + 0.01 });
  for (const q of g.doorways) zs.push({ kind: 'room doorway', f: q.f, x0: q.x - q.w / 2 - 0.3, x1: q.x + q.w / 2 + 0.3, z0: q.z - 1.0, z1: q.z + 1.0 });
  const z0 = -d / 2 + T, zFoot = z0 + st.uLen;   // stair landing: the strip in front of the flights' open end, on every storey
  for (let f = 0; f < g.floors; f++) zs.push({ kind: 'stair landing', f, x0: st.xa - 0.575, x1: st.xb + 0.575, z0: zFoot, z1: zFoot + 1.0 });
  return zs;
}

/** Walking grid for storey f. blocked(i,j) is true inside any solid the capsule would touch. */
export function storeyGrid(g, w, d, f) {
  const T = g.T ?? 0.3, NX = Math.ceil(w / CELL), NZ = Math.ceil(d / CELL), blk = new Uint8Array(NX * NZ), y0 = f * g.fh, ox = -w / 2, oz = -d / 2;
  const mark = (x0, z0, x1, z1, r) => { const i0 = Math.max(0, Math.floor((x0 - r - ox) / CELL)), i1 = Math.min(NX - 1, Math.ceil((x1 + r - ox) / CELL) - 1), j0 = Math.max(0, Math.floor((z0 - r - oz) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((z1 + r - oz) / CELL) - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blk[j * NX + i] = 1; };
  const [fa, fb] = g.furniture, list = g.S.list;
  for (let k = 0; k < list.length; k++) { const b = list[k]; if (!b.solid) continue; if (b.y + b.h <= y0 + STEP || b.y >= y0 + HEAD) continue; if (b.y + b.h > y0 + HEAD + 0.5 && b.y < y0 - 1) continue; mark(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2, CAPSULE_R); }
  // the outer ring beyond the walls is not walkable inside the building
  mark(-1e3, -1e3, ox + T, 1e3, 0); mark(w / 2 - T, -1e3, 1e3, 1e3, 0); mark(-1e3, -1e3, 1e3, oz + T, 0); mark(-1e3, d / 2 - T, 1e3, 1e3, 0);
  // the stair void/flights are not walkable floor (the foot is reached from the front strip)
  const st = g.stair, z0 = -d / 2 + T; mark(st.xa - 0.575, z0, st.xb + 0.575, z0 + st.uLen, 0);
  void fa; void fb;
  return { NX, NZ, blk, ox, oz, at: (x, z) => { const i = Math.floor((x - ox) / CELL), j = Math.floor((z - oz) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; } };
}
/** Flood fill from (sx, sz); returns a Uint8Array of reached cells, or null if the start itself is blocked. Cells are widened by the capsule already (see storeyGrid). */
export function flood(grid, sx, sz) {
  const { NX, NZ, blk } = grid, s = grid.at(sx, sz); if (s < 0 || blk[s]) return null;
  const seen = new Uint8Array(NX * NZ), q = [s]; seen[s] = 1;
  for (let h = 0; h < q.length; h++) { const c = q[h], i = c % NX, j = (c / NX) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const n = b * NX + a; if (!seen[n] && !blk[n]) { seen[n] = 1; q.push(n); } } }
  return seen;
}
export const reached = (grid, seen, x, z) => { const c = grid.at(x, z); return c >= 0 && !!seen[c]; };

/** Full check of one generated building. Returns a list of problems (empty = fine). `g` is genEnterable's result. */
export function checkBuilding(g0, w, d) {
  const g = localView(g0), out = [], T = g.T ?? 0.3, zones = clearanceZones(g, w, d), [fa, fb] = g.furniture, st = g.stair, z0 = -d / 2 + T, zFoot = z0 + st.uLen, z1 = d / 2 - T;
  // 1. no furniture collider inside any clearance zone
  for (const z of zones) for (let k = fa; k < fb; k++) { const b = g.S.list[k]; if (!b.solid || STRUCTURE.has(b.mat)) continue; const y0 = z.f * g.fh; if (b.y + b.h <= y0 + 0.05 || b.y >= y0 + HEAD) continue; if (b.x + b.w / 2 > z.x0 && b.x - b.w / 2 < z.x1 && b.z + b.d / 2 > z.z0 && b.z - b.d / 2 < z.z1) { out.push(`${z.kind} (storey ${z.f}) blocked by furniture (${b.mat}) at ${b.x.toFixed(2)},${b.z.toFixed(2)}`); break; } }
  // 2. walkable paths: storey 0 from just inside the street door, upper storeys from the top of the stair; every doorway (both sides) and the stair foot must be reached
  for (let f = 0; f < g.floors; f++) {
    const grid = storeyGrid(g, w, d, f), sx = f === 0 ? 0 : (st.xb), sz = f === 0 ? z1 - 0.45 : zFoot + 0.45, seen = flood(grid, sx, sz);
    if (!seen) { out.push(`storey ${f}: nowhere to stand at the ${f === 0 ? 'street door' : 'top of the stairs'}`); continue; }
    if (!reached(grid, seen, (st.xa + st.xb) / 2, zFoot + 0.45)) out.push(`storey ${f}: the stair foot cannot be reached from ${f === 0 ? 'the street door' : 'the arrival landing'}`);
    for (const q of g.doorways.filter(q => q.f === f)) for (const dz of [-0.7, 0.7]) if (!reached(grid, seen, q.x, q.z + dz)) out.push(`storey ${f}: doorway at ${q.x.toFixed(2)},${q.z.toFixed(2)} cannot be reached on its ${dz < 0 ? 'back' : 'front'} side`);
  }
  return out;
}
