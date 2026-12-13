// Where a vehicle may be put in a generated city. Pure (no three.js, no DOM), shared by the planner, the world builder, the spawn dock and the tests.
// A car is an oriented rectangle (4.7 x 2.0 m plus a margin). It may only stand on a road lane, a car park, a driveway or a street-side bay, and it may
// never overlap a building footprint (which is also the volume of the building's interior), a canopy column, a planter or a street-tree pit.
import { SURF } from './surf.js';

export const CAR = { L: 4.7, W: 2.0, margin: 0.3 };
const PARKABLE = new Set([SURF.ASPHALT, SURF.PARKING, SURF.DRIVEWAY]);

/** Every solid footprint of a plan as axis-aligned rects {x0,z0,x1,z1,kind}: buildings and stores (their interiors are inside), highway pillars, petrol-pylon base and canopy columns. */
export function footprints(plan) {
  const out = [];
  for (const b of plan.blocks) for (const p of b.parcels) {
    if (p.kind === 'canopy') { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = p.cx + sx * (p.w / 2 - 1.2), z = p.cz + sz * (p.d / 2 - 1.2); out.push({ x0: x - 0.3, z0: z - 0.3, x1: x + 0.3, z1: z + 0.3, kind: 'column' }); } continue; }
    out.push({ x0: p.cx - p.w / 2, z0: p.cz - p.d / 2, x1: p.cx + p.w / 2, z1: p.cz + p.d / 2, kind: p.kind, use: p.use });
  }
  const hz = -plan.half - 14; for (let x = -plan.half - 8; x <= plan.half + 8; x += 16) out.push({ x0: x - 0.8, z0: hz - 0.8, x1: x + 0.8, z1: hz + 0.8, kind: 'pillar' });
  for (const b of plan.blocks) if (b.role === 'petrol') out.push({ x0: b.rect[0] + 1.6 - 0.25, z0: b.rect[3] - 1.6 - 0.25, x1: b.rect[0] + 1.6 + 0.25, z1: b.rect[3] - 1.6 + 0.25, kind: 'pylon' });
  return out;
}
/** Corners of the car rectangle (length along heading). yaw 0 faces +z. */
export function carCorners(x, z, yaw, m = CAR.margin) {
  const hl = CAR.L / 2 + m, hw = CAR.W / 2 + m, c = Math.cos(yaw), s = Math.sin(yaw), fx = s, fz = c, rx = c, rz = -s;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + rx * hw * a + fx * hl * b, z + rz * hw * a + fz * hl * b]);
}
/** Separating-axis test: oriented car rectangle against an axis-aligned rect. */
export function carHitsRect(x, z, yaw, r, m = CAR.margin) {
  const q = carCorners(x, z, yaw, m); let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (const [px, pz] of q) { mnx = Math.min(mnx, px); mxx = Math.max(mxx, px); mnz = Math.min(mnz, pz); mxz = Math.max(mxz, pz); }
  if (mxx <= r.x0 || mnx >= r.x1 || mxz <= r.z0 || mnz >= r.z1) return false;
  const rc = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]], axes = [[Math.cos(yaw), -Math.sin(yaw)], [Math.sin(yaw), Math.cos(yaw)]];
  for (const [ax, az] of axes) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [px, pz] of q) { const d = px * ax + pz * az; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [px, pz] of rc) { const d = px * ax + pz * az; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 <= b0 || b1 <= a0) return false; }
  return true;
}
/** Is (x, z, yaw) a legal place for a car? `surf(x, z)` returns the painted class (terrain.surfAt or a raster of surfaceOps); `others` are cars already placed [{x,z,yaw}]. */
export function carSpotOk(plan, fps, surf, x, z, yaw, others = []) {
  for (const f of fps) if (carHitsRect(x, z, yaw, f)) return false;
  for (const g of plan.green) if (carHitsRect(x, z, yaw, g, 0)) return false;
  if (!PARKABLE.has(surf(x, z))) return false;
  for (const [px, pz] of carCorners(x, z, yaw, 0)) if (!PARKABLE.has(surf(px, pz))) return false;
  for (const o of others) if (Math.hypot(o.x - x, o.z - z) < CAR.L - 0.2 && carsOverlap(x, z, yaw, o)) return false;
  return true;
}
export const carsOverlap = (x, z, yaw, o) => { const a = carCorners(x, z, yaw, 0.1), b = carCorners(o.x, o.z, o.yaw || 0, 0.1); for (const [ax, az] of [[Math.cos(yaw), -Math.sin(yaw)], [Math.sin(yaw), Math.cos(yaw)], [Math.cos(o.yaw || 0), -Math.sin(o.yaw || 0)], [Math.sin(o.yaw || 0), Math.cos(o.yaw || 0)]]) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [px, pz] of a) { const d = px * ax + pz * az; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [px, pz] of b) { const d = px * ax + pz * az; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 <= b0 || b1 <= a0) return false; } return true; };

/** A legal spot for a player-summoned car near (x, z) looking along `yaw`: first straight ahead (4..30 m, then a little to either side), then the nearest road lane.
 *  Returns {x, z, yaw} or null. The player may be inside a building: nothing ahead is legal then and the car is placed on the street outside. */
export function findCarSpot(plan, fps, surf, x, z, yaw, others = [], want = 6) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx, tries = [];
  for (let d = want; d <= 30; d += 2) for (const lat of [0, 2.4, -2.4, 4.8, -4.8]) for (const turn of [0, Math.PI / 2, -Math.PI / 2]) tries.push([x + fx * d + rx * lat, z + fz * d + rz * lat, yaw + Math.PI + turn]);
  for (const [px, pz, py] of tries) if (carSpotOk(plan, fps, surf, px, pz, py, others)) return { x: px, z: pz, yaw: py };
  // nearest road lane: slide along every road line to the closest legal lane point
  let best = null, bd = 1e18;
  for (const r of plan.roads) for (const s of r.segs) for (const lane of [-r.hw / 2, r.hw / 2]) for (let t = s.a + 6; t <= s.b - 6; t += 3) {
    const px = r.axis === 'x' ? t : r.pos + lane, pz = r.axis === 'x' ? r.pos + lane : t, py = r.axis === 'x' ? (lane > 0 ? -Math.PI / 2 : Math.PI / 2) : (lane > 0 ? Math.PI : 0), d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < bd && carSpotOk(plan, fps, surf, px, pz, py, others)) { bd = d; best = { x: px, z: pz, yaw: py }; }
  }
  return best;
}
