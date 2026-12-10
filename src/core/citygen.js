// City planner: a pure, seeded function (no three.js, no DOM) that turns {size, seed} into a PLAN: roads, districts, blocks, parcels, building footprints
// and classified ground. biomes.js applies the plan to the world (entities, urban surface layer, levelled terrain). Because the plan is data and the same
// seed gives the same plan, it can be tested, diffed, persisted (seed + CITY_GEN_VERSION) and regenerated without touching what the player built on top.
//
// Hierarchy: arterial roads (wide) and residential streets on a perturbed grid; blocks inside them; each block belongs to a district (plaza, downtown,
// commercial, residential, suburb, industrial, park) that decides its parcels, setbacks, height, architecture and ground. Every cell of the developed area is
// assigned a surface class (SURF in terrain.js), so no natural material is left between roads, pavements and buildings.
// Vegetation is DESIGNED, never left over: the only soft ground is a park block, the plaza's centre bed, and small kerbed planters (plan.green lists every
// sanctioned rectangle; plan.trees are the palms, each inside one). Lawns, soil and bare "natural" ground do not exist between buildings.
import { mulberry32 } from './util.js';
import { SURF } from './surf.js';
import { footprints, carSpotOk } from './carspawn.js';

export const CITY_GEN_VERSION = 4;
export const PAVE = 2.3;          // kerb + pavement strip beyond the carriageway edge (0.5 + 1.8), matches genRoad
const WALLS = ['stucco1', 'stucco2', 'stucco3', 'brick'];

export function planCity({ size = 3, seed = 7, P = 48 } = {}) {
  const n = Math.max(3, Math.min(5, size | 0)) | 1, rnd = mulberry32((seed | 0) * 7919 + 13), pick = a => a[Math.floor(rnd() * a.length)];
  const half = (n * P) / 2, c = (n - 1) / 2, mid = Math.floor(n / 2);
  // ---- road hierarchy: the two central lines are arterials (14 m with a median-free 4-lane look); the rest are residential streets; outer ring is a secondary road
  const lineKind = i => (i === mid || i === mid + 1) ? 'arterial' : (i === 0 || i === n) ? 'secondary' : 'street';
  const widthOf = k => k === 'arterial' ? 12 : k === 'secondary' ? 9.6 : 8.4;
  const lines = []; for (let i = 0; i <= n; i++) { const kind = lineKind(i), width = widthOf(kind); lines.push({ i, pos: -half + i * P, kind, width, hw: width / 2 }); }
  const roads = [];
  for (const axis of ['x', 'z']) for (const L of lines) {
    // segments between the cross roads' edges, so pavements and kerbs stop at junctions instead of cutting across them
    const segs = []; for (let k = 0; k < n; k++) { const a = lines[k], b = lines[k + 1]; segs.push({ a: a.pos + a.hw, b: b.pos - b.hw }); }
    roads.push({ axis, pos: L.pos, kind: L.kind, width: L.width, hw: L.hw, segs, ends: [-half - lines[0].hw, half + lines[n].hw] });
  }
  const blocks = [], specials = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const lx0 = lines[i], lx1 = lines[i + 1], lz0 = lines[j], lz1 = lines[j + 1];
    const rect = [lx0.pos + lx0.hw + PAVE, lz0.pos + lz0.hw + PAVE, lx1.pos - lx1.hw - PAVE, lz1.pos - lz1.hw - PAVE];
    blocks.push({ i, j, rect, cx: (rect[0] + rect[2]) / 2, cz: (rect[1] + rect[3]) / 2, ring: Math.max(Math.abs(i - c), Math.abs(j - c)), role: null, district: null, parcels: [], surf: [], props: [], cars: [] });
  }
  // ---- districts: the centre block is the town square, rings outward go downtown, commercial/mixed, residential, suburb. Specials are placed deliberately.
  const shuffled = blocks.filter(b => b.ring > 0).sort((a, b) => a.ring - b.ring || (rnd() - 0.5)), take = (pred, role) => { const b = shuffled.find(x => !x.role && pred(x)); if (b) { b.role = role; specials.push(role); } return b; };
  const maxRing = Math.max(...blocks.map(b => b.ring));
  blocks.find(b => b.ring === 0).role = 'plaza';
  take(b => b.ring === 1, 'petrol'); take(b => b.ring === 1, 'police'); take(b => b.ring >= 1, 'park'); take(b => b.ring >= 1, 'parking');
  if (maxRing >= 2) { take(b => b.ring === maxRing, 'industrial'); take(b => b.ring === maxRing, 'construction'); take(b => b.ring === maxRing, 'park'); }
  for (const b of blocks) if (!b.role) b.role = b.ring === 1 ? (rnd() < 0.55 ? 'downtown' : 'commercial') : (b.ring === 2 && !(Math.abs(b.i - c) === 2 && Math.abs(b.j - c) === 2)) ? 'residential' : 'suburb';
  if (maxRing === 1) { let k = 0; for (const b of blocks) if (b.role === 'commercial' && (k++ & 1)) b.role = 'residential'; }
  const DISTRICT = { plaza: 'civic', downtown: 'downtown', commercial: 'commercial', residential: 'residential', suburb: 'suburb', industrial: 'industrial', park: 'parks', petrol: 'commercial', police: 'civic', parking: 'commercial', construction: 'industrial' };
  const building = (b, cx, cz, w, d, h, o = {}) => { const front = o.front ?? (cz >= b.cz ? 1 : -1); b.parcels.push({ kind: 'building', cx, cz, w, d, h, yaw: front > 0 ? 0 : Math.PI, wall: o.wall || pick(WALLS), seed: Math.floor(rnd() * 9999), use: o.use || b.role }); b.surf.push([SURF.FOUNDATION, cx - w / 2 - 0.4, cz - d / 2 - 0.4, cx + w / 2 + 0.4, cz + d / 2 + 0.4]); return front; };
  const fill = (b, cls) => b.surf.push([cls, ...b.rect]);
  const green = [], trees = [];   // sanctioned planting: rectangles {x0,z0,x1,z1,kind} and the palms standing in them {x,z,s}
  // a kerbed planter bed (centre, size) painted as landscaping; `tree` puts a palm in its middle. Beds are the only soft ground outside parks.
  const planter = (b, x, z, w, d, tree = true) => { const q = v => Math.round(v * 2) / 2; x = q(x); z = q(z); w = Math.round(w * 2) / 2; d = Math.round(d * 2) / 2; const r = { x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, kind: 'planter', block: b.i * 100 + b.j }; green.push(r); (b.planters = b.planters || []).push(r); b.surf.push([SURF.LANDSCAPED, r.x0, r.z0, r.x1, r.z1]); if (tree) { const t = { x, z, s: 0.7 + rnd() * 0.5, block: b.i * 100 + b.j }; trees.push(t); b.props.push({ t: 'palm', x, z, planter: true, s: t.s }); } return r; };
  // service alley down the middle of a block: dumpsters and bins along one wall, and usually a squatters' camp (tent, fire barrel, bedding) at a dead-end-feeling stretch. The camp's people are generated in biomes.js.
  const alleys = [], alley = (b, x0, x1, hz, w) => {
    const al = { block: b.i * 100 + b.j, x0: x0 + 1, x1: x1 - 1, z: hz, w, camp: null }; alleys.push(al); b.alley = al;
    for (let k = 0, n = 2 + Math.floor(rnd() * 2); k < n; k++) b.props.push({ t: 'dumpster', x: x0 + 5 + k * ((x1 - x0 - 10) / Math.max(1, n - 1)) * 0.9 + rnd() * 2, z: hz - w / 2 + 0.9, yaw: 0 });
    for (let k = 0; k < 3; k++) b.props.push({ t: 'bin', x: x0 + 3 + rnd() * (x1 - x0 - 6), z: hz + w / 2 - 0.5 });
    if (rnd() < 0.75) { const cx = x0 + 8 + rnd() * (x1 - x0 - 16); al.camp = { x: cx, z: hz }; b.props.push({ t: 'camp', x: cx, z: hz }); }
  };
  const car = (b, x, z, yaw, model) => b.cars.push({ x, z, yaw, model: model || pick(['coupe', 'compact', 'utility']) });
  const split = (a, z, k, gap) => { const out = [], cuts = [a]; for (let q = 1; q < k; q++) cuts.push(a + (z - a) * (q / k) + (rnd() - 0.5) * 3); cuts.push(z); for (let q = 0; q < k; q++) out.push([cuts[q] + (q ? gap / 2 : 0), cuts[q + 1] - (q < k - 1 ? gap / 2 : 0)]); return out; };

  for (const b of blocks) {
    const [x0, z0, x1, z1] = b.rect, W = x1 - x0, D = z1 - z0, hz = (z0 + z1) / 2; b.district = DISTRICT[b.role];
    switch (b.role) {
      case 'plaza': fill(b, SURF.PLAZA); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) planter(b, b.cx + sx * (W / 2 - 3), b.cz + sz * (D / 2 - 3), 2.6, 2.6); b.surf.push([SURF.PARK, b.cx - 5, b.cz - 5, b.cx + 5, b.cz + 5]); green.push({ x0: b.cx - 5, z0: b.cz - 5, x1: b.cx + 5, z1: b.cz + 5, kind: 'plaza-bed' }); b.props.push({ t: 'barrel', x: b.cx + 7, z: b.cz + 6 }); break;
      case 'downtown': {
        fill(b, SURF.PLAZA);
        for (const row of [-1, 1]) for (const [xa, xb] of split(x0 + 1, x1 - 1, rnd() < 0.5 ? 1 : 2, 1.5)) { const d = Math.min(15, D / 2 - 3.5), cz = hz + row * (D / 2 - 3 - d / 2), h = 21 + Math.floor(rnd() * 5) * 7; building(b, (xa + xb) / 2, cz, xb - xa, d, h, { use: 'tower' }); }
        planter(b, x0 + 3, z0 + 1.5, 2.2, 1.6); planter(b, x1 - 3, z1 - 1.5, 2.2, 1.6); break;
      }
      case 'commercial': {
        fill(b, SURF.COURTYARD); b.surf.push([SURF.DRIVEWAY, x0, hz - 1.75, x1, hz + 1.75]);   // service alley down the middle of the block
        for (const row of [-1, 1]) for (const [xa, xb] of split(x0 + 1, x1 - 1, 2 + (rnd() < 0.4 ? 1 : 0), 1.2)) { const d = D / 2 - 2.6 - 1.5, cz = hz + row * (1.75 + 1.5 + d / 2) + 0; building(b, (xa + xb) / 2, cz, xb - xa, d, 7 + Math.floor(rnd() * 3) * 3.2, { use: 'shop' }); }
        for (let k = 0; k < 3; k++) b.props.push({ t: 'crate', x: x0 + 4 + k * 8, z: hz + (k & 1 ? 0.8 : -0.8) }); alley(b, x0, x1, hz, 3.5); break;
      }
      case 'residential': {
        fill(b, SURF.COURTYARD); b.surf.push([SURF.DRIVEWAY, x0, hz - 1.6, x1, hz + 1.6]);
        for (const row of [-1, 1]) for (const [xa, xb] of split(x0 + 1.5, x1 - 1.5, 3, 1.6)) {
          const w = xb - xa, d = 11, cz = hz + row * (D / 2 - 6.5 - d / 2 + 4.2), cx = (xa + xb) / 2; building(b, cx, cz, w, d, 9.6 + (rnd() < 0.4 ? 3.2 : 0), { use: 'apartment' });
          const edge = row > 0 ? z1 : z0; b.surf.push([SURF.PATH, cx - 1, Math.min(edge, cz + row * d / 2), cx + 1, Math.max(edge, cz + row * d / 2)]);   // pavement to the front door
          if (rnd() < 0.7) planter(b, cx + w / 2 - 1.7, edge - row * 1.05, 1.6, 1.4);
        }
        alley(b, x0, x1, hz, 3.2); break;
      }
      case 'suburb': {
        fill(b, SURF.COURTYARD);
        const gap = W / 4 - 5.5 - 0.5;   // the open strip between the two houses of a row: the shared driveway
        for (const row of [-1, 1]) {
          const edge = row > 0 ? z1 : z0, cz = hz + row * (D / 4 + 1.5), d = 11, front = cz + row * d / 2;
          for (const sx of [-1, 1]) { const cx = b.cx + sx * (W / 4); building(b, cx, cz, 11, d, 6 + (rnd() < 0.4 ? 3.2 : 0), { use: 'house', wall: pick(['stucco1', 'stucco2', 'stucco3']) });
            b.surf.push([SURF.PATH, cx - 1.1, Math.min(edge, front), cx + 1.1, Math.max(edge, front)]); planter(b, cx - 3.4, edge - row * 0.7, 2.4, 1.0); }
          if (gap >= 1.2) { b.surf.push([SURF.DRIVEWAY, b.cx - gap, Math.min(edge, hz), b.cx + gap, Math.max(edge, hz)]); if (rnd() < 0.7) { if (gap >= 2.3) { car(b, b.cx - 1.2, edge - row * 4.4, row > 0 ? 0 : Math.PI); if (rnd() < 0.6) car(b, b.cx + 1.2, edge - row * 4.4, row > 0 ? 0 : Math.PI); } else car(b, b.cx, edge - row * 4.4, row > 0 ? 0 : Math.PI); } }
        }
        break;
      }
      case 'industrial': {
        fill(b, SURF.CONSTRUCTION);
        for (const row of [-1, 1]) building(b, b.cx, hz + row * (D / 4 + 1), Math.min(W - 4, 26), 12, 7, { use: 'shed', wall: 'stucco2' });
        b.surf.push([SURF.PARKING, x0 + 1, hz - 3.5, x0 + 9, hz + 3.5]); for (let k = 0; k < 5; k++) b.props.push({ t: k & 1 ? 'barrel' : 'crate', x: b.cx - 8 + k * 3.7, z: hz + (rnd() - 0.5) * 3 }); break;
      }
      case 'construction': fill(b, SURF.CONSTRUCTION); b.surf.push([SURF.FOUNDATION, b.cx - 8, b.cz - 6, b.cx + 8, b.cz + 6]); for (let k = 0; k < 6; k++) b.props.push({ t: k & 1 ? 'barrel' : 'crate', x: x0 + 3 + k * 5.6, z: z1 - 2.5 }); break;
      case 'park': {
        fill(b, SURF.PARK); green.push({ x0: b.rect[0], z0: b.rect[1], x1: b.rect[2], z1: b.rect[3], kind: 'park' }); b.surf.push([SURF.PATH, x0, b.cz - 1.25, x1, b.cz + 1.25], [SURF.PATH, b.cx - 1.25, z0, b.cx + 1.25, z1], [SURF.PLAZA, b.cx - 4.5, b.cz - 4.5, b.cx + 4.5, b.cz + 4.5]);
        for (let k = 0; k < 18; k++) { const x = x0 + 2 + rnd() * (W - 4), z = z0 + 2 + rnd() * (D - 4); if (Math.abs(x - b.cx) < 3.5 || Math.abs(z - b.cz) < 3.5) continue; b.props.push({ t: 'palm', x, z }); }
        for (let k = 0; k < 4; k++) b.props.push({ t: 'boulder', x: x0 + 3 + rnd() * (W - 6), z: z0 + 3 + rnd() * (D - 6) }); break;
      }
      case 'parking': { fill(b, SURF.PARKING); for (let r = -1; r <= 1; r += 2) for (let k = -3; k <= 3; k++) if (rnd() < 0.7) car(b, b.cx + k * 4, b.cz + r * 6, r > 0 ? 0 : Math.PI); break; }
      case 'police': { fill(b, SURF.COURTYARD); b.surf.push([SURF.PARKING, x0, hz + 3, x1, z1]); building(b, b.cx, z0 + 11, 22, 16, 9, { front: 1, wall: 'brick', use: 'police' }); for (const k of [-1, 0, 1]) car(b, b.cx + k * 6, z1 - 5, Math.PI / 2, 'coupe'); break; }
      case 'petrol': {
        // forecourt: shop at the rear (door to +z, facing the pumps), canopy over two pump islands, entrance and exit from the street at the front
        fill(b, SURF.ASPHALT); const shop = { cx: b.cx, cz: z0 + 5.5, w: 14, d: 8 };
        b.surf.push([SURF.FOUNDATION, shop.cx - shop.w / 2 - 0.6, shop.cz - shop.d / 2 - 0.6, shop.cx + shop.w / 2 + 0.6, shop.cz + shop.d / 2 + 0.6], [SURF.SIDEWALK, shop.cx - shop.w / 2 - 0.6, shop.cz + shop.d / 2, shop.cx + shop.w / 2 + 0.6, shop.cz + shop.d / 2 + 2.2]);
        b.parcels.push({ kind: 'store', cx: shop.cx, cz: shop.cz, w: shop.w, d: shop.d, yaw: 0, use: 'convenience' });
        const py = b.cz + 6; b.parcels.push({ kind: 'canopy', cx: b.cx, cz: py, w: 16, d: 11, y: 5 });
        for (const px of [-4, 4]) { b.surf.push([SURF.PLAZA, b.cx + px - 0.7, py - 3, b.cx + px + 0.7, py + 3]); b.props.push({ t: 'pump', x: b.cx + px, z: py - 1.6, yaw: Math.PI }, { t: 'pump', x: b.cx + px, z: py + 1.6, yaw: 0 }); }
        b.props.push({ t: 'barrel', x: x1 - 2, z: z0 + 3 }); car(b, b.cx - 8, py, 0, 'compact'); break;
      }
    }
  }
  // street trees: one palm in a kerbed pit every 16 m along the pavement of each arterial segment (the pits are the only planting on a street)
  const pits = [];   // pits are snapped inward to the 0.5 m paint grid, so a pit never spills onto the kerb or the carriageway
  for (const r of roads) if (r.kind === 'arterial') for (const s of r.segs) { const len = s.b - s.a, mid = (s.a + s.b) / 2; if (len < 6) continue; for (let u = -len / 2 + 8; u < len / 2; u += 16) { if (Math.abs(u) >= len / 2 - 3.4) continue; const t = mid + u; const off = r.hw + 1.6, x = r.axis === 'x' ? t : r.pos + off, z = r.axis === 'x' ? r.pos + off : t; const lo = v => Math.ceil(v * 2 - 1e-9) / 2, hi = v => Math.floor(v * 2 + 1e-9) / 2, rc = { x0: lo(x - 0.7), z0: lo(z - 0.7), x1: hi(x + 0.7), z1: hi(z + 0.7), kind: 'pit' }; green.push(rc); pits.push(rc); trees.push({ x, z, s: 0.8 + rnd() * 0.4, pit: true }); } }
  const city = { version: CITY_GEN_VERSION, seed, n, P, half, plateau: half + PAVE + 2, roads, blocks, lines, specials, alleys, green, trees, pits, curbCars: [], fixedCars: [], droppedCars: 0 };
  // ---- vehicles: every car stands on a lane, bay or driveway and overlaps no building, interior, column, planter or other car (carspawn.js) ----
  const fps = footprints(city), surf = planSurf(city), placed = [];
  for (const b of blocks) b.cars = b.cars.filter(c => { if (carSpotOk(city, fps, surf, c.x, c.z, c.yaw, placed)) { placed.push(c); return true; } city.droppedCars++; return false; });
  // street-side parking on residential streets, on the kerb side of the carriageway
  for (const r of roads) if (r.kind === 'street') for (const s of r.segs) if (rnd() < 0.7) { const t = s.a + 8 + rnd() * (s.b - s.a - 16), side = rnd() < 0.5 ? -1 : 1, off = side * (r.hw - 1.5), model = pick(['coupe', 'compact', 'utility']), c = r.axis === 'x' ? { x: t, z: r.pos + off, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, model } : { x: r.pos + off, z: t, yaw: side > 0 ? Math.PI : 0, model }; if (carSpotOk(city, fps, surf, c.x, c.z, c.yaw, placed)) { placed.push(c); city.curbCars.push(c); } }
  // the two cars left at the city edge for the player: on the outer ring road lane, facing along it
  for (const c of [{ x: -half + 3, z: 10, yaw: 0 }, { x: half - 3, z: -14, yaw: Math.PI }]) if (carSpotOk(city, fps, surf, c.x, c.z, c.yaw, placed)) { placed.push(c); city.fixedCars.push(c); }
  return city;
}

/** Raster of a plan's painted classes at 0.5 m (the same cells terrain.paintSurf makes): (x, z) -> SURF class. Pure, for the planner's own checks and the tests. */
export function planSurf(plan) {
  const PN = 512, S = 256, g = new Uint8Array(PN * PN);
  for (const [c, x0, z0, x1, z1] of surfaceOps(plan)) { const i0 = Math.max(0, Math.floor((Math.min(x0, x1) / S + .5) * PN)), i1 = Math.min(PN - 1, Math.ceil((Math.max(x0, x1) / S + .5) * PN) - 1), j0 = Math.max(0, Math.floor((Math.min(z0, z1) / S + .5) * PN)), j1 = Math.min(PN - 1, Math.ceil((Math.max(z0, z1) / S + .5) * PN) - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * PN + i] = c; }
  return (x, z) => { const i = Math.floor((x / S + .5) * PN), j = Math.floor((z / S + .5) * PN); return i < 0 || j < 0 || i >= PN || j >= PN ? 0 : g[j * PN + i]; };
}
/** Every classified cell of a plan in paint order: whole developed area as pavement, kerbs, carriageways on top, then each block's ground. Pure. */
export function surfaceOps(plan) {
  const ops = [], H = Math.max(plan.half + plan.lines[0].hw + PAVE, 128);   // paved to the edge of the terrain: no natural strip is left around the developed area
  ops.push([SURF.SIDEWALK, -H, -H, H, H]);
  for (const r of plan.roads) { const [a, b] = r.ends; for (const s of [-1, 1]) { const o0 = r.pos + s * r.hw, o1 = r.pos + s * (r.hw + 0.5); ops.push(r.axis === 'x' ? [SURF.CURB, a, Math.min(o0, o1), b, Math.max(o0, o1)] : [SURF.CURB, Math.min(o0, o1), a, Math.max(o0, o1), b]); } }
  for (const r of plan.roads) { const [a, b] = r.ends; ops.push(r.axis === 'x' ? [SURF.ASPHALT, a, r.pos - r.hw, b, r.pos + r.hw] : [SURF.ASPHALT, r.pos - r.hw, a, r.pos + r.hw, b]); }
  for (const b of plan.blocks) for (const o of b.surf) ops.push(o);
  for (const r of plan.pits) ops.push([SURF.LANDSCAPED, r.x0, r.z0, r.x1, r.z1]);   // street-tree pits sit in the pavement
  return ops;
}
