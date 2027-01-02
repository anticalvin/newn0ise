import { FIXTURE, FIXTURE_GLSL } from './fixture-surface.js';
import { ArchitectureDetail } from './architecture-detail.js';
import { PHOTO_SURFACE } from '../../../src/core/photographic.js';
import { WINDOW_OPTICS, GLASS_OPTICS_GLSL } from '../../../src/core/glazing-optics.js';
// Building pipeline: OSM footprint -> extruded mesh with a roof form, merged per tile. The facade (windows, doors, lit windows at night) is a shader on the wall normals,
// so near detail costs no extra geometry. Heights come from tags where mapped; the rest are inferred by the importer and flagged hs:"inferred" (never shown as verified).
import {NIGHT_OCCUPANCY_GLSL} from './night-cycle.js';
import { grain, groundFinish, facadeFinish } from './finish.js';
import { kept as lookedAfter } from './precincts.js';
import { CRACKS, CRACK_GLSL } from './cracks.js';
import { wearOf, working, landOf, pack } from './wear.js';
import { roadIndexSteps, carriageWidth, deckVerts, CLASSES } from './roads.js';
import { CAR } from './carfinish.js';
import { LAMPS, lampKind } from './lighting.js';
import { wingsOf, wingRoof } from './houseroofs.js';
import { relief, porch } from './facaderelief.js';
import { WET, wetSurface, leftWater, wetEdge, wetNormal, wetLamps } from './climate.js';
import { GROUND, FIELD_GLSL, SURFACE_GLSL, ROAD_GLSL, CITY_GLSL, BUMP, gateSun } from './ground.js';
import * as THREE from 'three';

const isMappedTank = b => /^(storage_tank|silo)$/.test(b.k||'');
const TANK_PAINT = [0xb0b5b5,0x9da8ab,0x8f999d,0xb7b9b5];
const WALL = { house: [0xe8e1d2, 0xdcd0bb, 0xf0ece4, 0xd7c3a3], apartments: [0xd9cdb8, 0xc9bfae, 0xe0d6c4], commercial: [0xa9acaf, 0xb8bcc0, 0x9a9da0], office: [0x8f979d, 0xa3abb2, 0x7f878d], industrial: [0xa9a79f, 0x9b9a93], retail: [0xd0c7b6, 0xc2b8a6], yes: [0xe2d9c8, 0xd2c8b4, 0xc4bba9, 0xeae5db] };
// Approximate Bo-Kaap low-rise precinct in Cape Town region metres.
const CITY_PAINT = {
  johannesburg:[0xc28b68,0xbfa18e,0x9b7766,0xe0ceaf,0x9a8c7d,0xc4bcb1],
  durban:[0xdac599,0xeee9d5,0x9abdb7,0xf2d6b3,0xc2cecf,0xd9e0ce]
};
const PLASTER = [0xed6570,0x23b7a5,0xf3b52c,0xb4c855,0xb16bac,0xf29f72,0x67bada,0xf7d66c];
const ROOF = [0x9a5a45, 0x6b6560, 0x7a4a3c, 0x555a5e, 0x8a6a52];
const PITCHED = new Set(['house', 'detached', 'residential', 'yes', 'semidetached_house', 'terrace', 'bungalow', 'villa']);
const hash = id => ((id * 2654435761) >>> 0) / 4294967296;
const col = new THREE.Color();

/* a mapped colour is often one plain word ("blue"); no wall is painted in a screen primary */
const mapped = c => { const q = new THREE.Color(c), h = q.getHSL({}, THREE.SRGBColorSpace); return h.s > .66 ? q.setHSL(h.h, .66 - .2 * (h.s - .66), Math.min(h.l, .62) * .94, THREE.SRGBColorSpace) : q; };
export function wallColor(b) {
  if (b.col) { try { return mapped(b.col); } catch {} }
  const pal = isMappedTank(b)?TANK_PAINT:WALL[b.k] || (['house', 'detached', 'terrace', 'bungalow', 'villa', 'semidetached_house'].includes(b.k) ? WALL.house : WALL.yes);
  return new THREE.Color(pal[Math.floor(hash(b.id) * pal.length)]).offsetHSL(0, 0, (hash(b.id * 7) - 0.5) * 0.05);
}

/* WorldTruth view of a building record: every significant field with where it came from. The runtime mesh is derived from this, never the other way round. */
export const TIERS = { 1: 'T1 real footprint', 2: 'T2 real footprint + sourced massing', 3: 'T3 sourced massing + appearance', 4: 'T4 authored landmark' };
export function truthOf(b, landmark) {
  const ps = b.ps || {}, hsrc = b.hs || 'inferred', pitchedGuess = !b.rs && PITCHED.has(b.k);
  return {
    id: b.id, tier: landmark ? 4 : (b.tt || 1), tierName: TIERS[landmark ? 4 : (b.tt || 1)],
    fields: {
      footprint: { value: (b.p.length / 2) + ' vertices', source: 'osm' },
      height: { value: b.h, source: b.compactMassing ? 'inferred:compact one-storey mass' : hsrc, ...(b.compactMassing ? {originalInference:b.sourceH} : {}), verified: hsrc === 'tag' || hsrc === 'levels' },
      levels: b.lv ? { value: +b.lv, source: 'tag' } : null,
      minHeight: b.mh != null ? { value: b.mh, source: ps.mh || 'tag' } : null,
      roofShape: { value: b.rs || (pitchedGuess ? 'inferred:pitched-or-flat' : 'inferred:flat'), source: b.rs ? 'tag' : 'inferred' },
      roofHeight: b.rh != null ? { value: b.rh, source: 'tag' } : null, roofDirection: b.rd != null ? { value: b.rd, source: 'tag' } : null,
      facadeColour: { value: b.col || null, source: b.col ? 'tag' : 'inferred:palette' }, roofColour: { value: b.rc || null, source: b.rc ? 'tag' : 'inferred:palette' },
      material: b.mat ? { value: b.mat, source: 'tag' } : null,
      parts: b.parts ? { value: b.parts.length, source: 'osm building:part', heights: b.parts.map(p => ({ id: p.id, h: p.h, source: p.hs })) } : null,
    },
    landmark: !!landmark
  };
}

function ringArea(xs, zs) { let A = 0; for (let i = 0; i < xs.length; i++) { const j = (i + 1) % xs.length; A += xs[i] * zs[j] - xs[j] * zs[i]; } return A / 2; }
const parseCol = (c, fallback) => { if (c) { try { return mapped(c); } catch {} } return fallback; };

/* Roof form for a footprint: flat, pyramidal/hipped (apex at centroid), gabled (ridge along the long axis of the oriented box), skillion (one slope). Tags win; otherwise a guess for small houses only. */
function roofForm(b, area, n, top, xs, zs, cx, cz, hTotal) {
  let shape = b.rs; if (shape === 'gable') shape = 'gabled'; if (shape === 'pyramid') shape = 'pyramidal';
  const shed = /^(industrial|warehouse|shed|garages?|hangar)$/.test(b.k || ''); if (!shape) shape = PITCHED.has(b.k) && area < (b.k === 'yes' ? 320 : 460) && n <= 16 && hTotal < 11 ? 'pyramidal' : shed && area > 12 && area < 5000 && n <= 12 && hTotal < 15 ? 'wings' : 'flat';
  if (!b.rs && /^(church|chapel)$/.test(b.k) && area < 900 && n === 4) shape = 'gabled';
  if (shape === 'flat') return { shape };
  const rh = b.rh != null ? b.rh : Math.min(3.2, 0.32 * Math.max(3, Math.sqrt(area))), wings = !b.rs || shape === 'hipped' || shape === 'gabled' ? wingsOf(xs, zs, shed ? 2 : 4) : null; if (shape === 'wings' && !wings) return { shape: 'flat' };
  return { shape, rh: Math.max(0.5, rh), wings, shed };
}

/* Bays of a wall whose shop is open after dark, as [x, z] just outside the glass. The same rule the facade shader uses for its shutters (finish.js), so light falls only where a window is lit. */
export function openShops(ax, az, bx, bz, nx, nz, bays, h, door, style, sd) {
  const out = []; if (bays < 1 || style >= 6 || Math.floor(h / 3.25 + .5) < 3) return out;
  for (let i = 0; i < bays; i++) { const q = sd * 23.1 + i * .71; if (!(door && i === Math.floor(bays / 2)) && q - Math.floor(q) < .5) continue; const t = (i + .5) / bays; out.push([ax + (bx - ax) * t + nx * 1.1, az + (bz - az) * t + nz * 1.1]); } return out;
}
/* May this wall have shops in it? Only one that looks out on a street, and never the wall of a house. street(x, z): is that a road, a pavement or a square? */
const HOUSE = /^(house|detached|bungalow|terrace|semidetached_house|villa|residential|cabin|farm)$/;
export function trades(b, street, ax, az, bx, bz, nx, nz) { if (HOUSE.test(b.k || '') && b.h < 12) return false; for (const u of [.2, .5, .8]) for (const d of [1, 2.5, 4.5, 7]) if (street(ax + (bx - ax) * u + nx * d, az + (bz - az) * u + nz * d)) return true; return false; }
function pushWalls(S, xs, zs, bottom, top, wc, gmin, sign, height = null, front, shop = null, sells = null, detail = null) {
  const n = xs.length;
  let longest=0, entrance=-1;
  for(let i=0;i<n;i++){
    const j=(i+1)%n, length=Math.hypot(xs[i]-xs[j],zs[i]-zs[j]);
    if(length>longest){ longest=length; entrance=i; }
  }
  if(front)entrance=front.i;   // -1: the door is in another part of this building
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], L = Math.hypot(dx, dz); if (L < 0.05) continue;
    const nx = sign * dz / L, nz = -sign * dx / L;
    const bays = L<1.7 ? 0 : Math.max(1,Math.round(L/2.95));
    // The entrance wall counts its floors from the street, not from the highest ground under the building: on a slope the door would otherwise hang above the pavement.
    let gb = gmin; if (height && bays > 0) { const t = (Math.floor(bays / 2) + 0.5) / bays, px = xs[i] + dx * t, pz = zs[i] + dz * t; gb = Math.min(gmin, (height(px, pz) + height(px + nx * 1.4, pz + nz * 1.4)) / 2); gb = Math.max(gb, bottom + 0.05); }
    if (i === entrance && front?.grand && bays > 0) entry(S, xs[i] + dx * (Math.floor(bays / 2) + .5) / bays, zs[i] + dz * (Math.floor(bays / 2) + .5) / bays, dx / L, dz / L, nx, nz, gb, top - gb, front.grand);
    const q0 = S.pos.length / 3, h = top-gb, flag = i===entrance ? bays : -bays, quiet = !!sells && h > 7 && !sells(xs[i], zs[i], xs[j], zs[j], nx, nz); if (quiet) (S.quiet ||= []).push(S.pos.length / 3); if (shop && !quiet) S.shops.push(...openShops(xs[i], zs[i], xs[j], zs[j], nx, nz, bays, h, i === entrance, shop.style, shop.sd));
    // Narrow mapped facets intentionally have no window bays. Do not
    // equate that with zero surface-coordinate width: it collapses the
    // plaster/brick/paint UV into one column stretched across the face.
    // Preserve the exact window-bay coordinates on all populated walls.
    const uvSpan=bays||L/2.95;
    S.walls?.push({ ax: xs[i], az: zs[i], tx: dx / L, tz: dz / L, nx, nz, L, bays, gb, h, flag });
    S.facade.push(0,bottom-gb,h,flag, uvSpan,bottom-gb,h,flag, uvSpan,h,h,flag, 0,h,h,flag);
    S.pos.push(xs[i], bottom, zs[i], xs[j], bottom, zs[j], xs[j], top, zs[j], xs[i], top, zs[i]);
    for (let k = 0; k < 4; k++) { S.nor.push(nx, 0, nz); S.col.push(wc.r, wc.g, wc.b); S.base.push(gb); }
    // Outward normals and triangle fronts must agree. DoubleSide flips the
    // lighting normal on a back face; a positive XZ ring needs reverse winding.
    if (sign > 0) S.idx.push(q0, q0 + 2, q0 + 1, q0, q0 + 3, q0 + 2);
    else S.idx.push(q0, q0 + 1, q0 + 2, q0, q0 + 2, q0 + 3);
    if(detail){const street=!!detail.street?.(xs[i]+dx*.5+nx*1.4,zs[i]+dz*.5+nz*1.4);detail.builder.queue({id:detail.id,style:detail.style,sd:detail.sd,wc,ax:xs[i],az:zs[i],tx:dx/L,tz:dz/L,nx,nz,L,bays,gb,gmin,h,bottom,door:i===entrance,quiet,street:Number(street)});}
  }
}
/* what makes a door a way in, seen from across the street: a frame that stands proud of the wall, a step, and a canopy with its own edge */
function entry(S, x, z, tx, tz, nx, nz, y, tall, g) {
  const hw = tall / 3.25 + .5 < 3 ? .54 : .92, bar = (a, b, d, y0, y1, c) => ledge(S, x + tx * a, z + tz * a, x + tx * b, z + tz * b, nx, nz, d, y + y0, y + y1, c, y); if (tall < 3.1) return;
  const frame = new THREE.Color([0x2d3134, 0x5a3b28, 0xd8d2c4, 0x31473f, 0x7b2f2a][Math.floor(g.sd * 53) % 5]), hood = new THREE.Color([0x34383b, 0x8a857a, 0x5d2b28, 0x2c4650, 0xb9b2a4][Math.floor(g.sd * 71) % 5]), stone = new THREE.Color(0x8c887f), w = tall > 14 ? .85 : .45, d = tall > 14 ? 1.25 : .85;
  for (const s of [-1, 1]) bar(...(s < 0 ? [-hw - .17, -hw] : [hw, hw + .17]), .13, -.25, 2.36, frame); bar(-hw - .17, hw + .17, .15, 2.2, 2.42, frame); bar(-hw - .3, hw + .3, .46, -.55, .035, stone); bar(-hw - w, hw + w, d, 2.56, 2.7, hood); bar(-hw - w, hw + w, d + .03, 2.52, 2.57, frame);
}
function tri(S, a, b, c, col, gmin, sign) {   // one roof triangle, normal flipped to face up
  const q = S.pos.length / 3; S.pos.push(...a, ...b, ...c);
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; let flip = ny < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
  for (let k = 0; k < 3; k++) { S.nor.push(nx / l, ny / l, nz / l); S.col.push(col.r, col.g, col.b); S.base.push(gmin); }
  if (flip) S.idx.push(q, q + 2, q + 1); else S.idx.push(q, q + 1, q + 2);
  void sign;
}
/* the underside of anything that stands clear of the ground, seen from the street */
function under(S, xs, zs, y, wc, gmin) {
  let t; try { t = THREE.ShapeUtils.triangulateShape(xs.map((x, i) => new THREE.Vector2(x, zs[i])), []); } catch { return; } const q = S.pos.length / 3;
  for (let i = 0; i < xs.length; i++) { S.pos.push(xs[i], y, zs[i]); S.nor.push(0, -1, 0); S.col.push(wc.r * .8, wc.g * .8, wc.b * .8); S.base.push(gmin); }
  for (const [a, b, c] of t) { const cr = (xs[b] - xs[a]) * (zs[c] - zs[a]) - (zs[b] - zs[a]) * (xs[c] - xs[a]); if (cr > 0) S.idx.push(q + a, q + b, q + c); else S.idx.push(q + a, q + c, q + b); }
}
function pushRoof(S, xs, zs, top, form, b, rc, gmin, sign, cx, cz) {
  const n = xs.length;
  if (form.shape === 'flat' || n < 3) {
    const contour = []; for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(xs[i], zs[i]));
    let t; try { t = THREE.ShapeUtils.triangulateShape(contour, []); } catch { t = []; }
    const q = S.pos.length / 3, rr = rc.clone().lerp(new THREE.Color(0x77746f), 0.7);
    for (let i = 0; i < n; i++) { S.pos.push(xs[i], top, zs[i]); S.nor.push(0, 1, 0); S.col.push(rr.r, rr.g, rr.b); S.base.push(gmin); }
    for (const [a, b2, c] of t) { const cr = (xs[b2] - xs[a]) * (zs[c] - zs[a]) - (zs[b2] - zs[a]) * (xs[c] - xs[a]); if (cr > 0) S.idx.push(q + a, q + c, q + b2); else S.idx.push(q + a, q + b2, q + c); }
    return;
  }
  const apexY = top + form.rh;
  if (form.shape === 'gabled' || form.shape === 'hipped' || form.shape === 'skillion') {
    // oriented axis: roof:direction (degrees, direction the slope faces) when mapped, else the longest footprint edge
    let ax, az;
    if (b.rd != null) { const r = b.rd * Math.PI / 180; ax = Math.cos(r); az = Math.sin(r); } else { let best = 0; ax = 1; az = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(xs[j] - xs[i], zs[j] - zs[i]); if (L > best) { best = L; ax = (xs[j] - xs[i]) / L; az = (zs[j] - zs[i]) / L; } } }
    const px = -az, pz = ax;   // across-ridge axis
    let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const c = (xs[i] - cx) * px + (zs[i] - cz) * pz; lo = Math.min(lo, c); hi = Math.max(hi, c); }
    const half = Math.max(0.5, (hi - lo) / 2), mid = (hi + lo) / 2;
    // height of the roof over each vertex: gabled/hipped rise to the ridge across the short axis, skillion rises along it
    const ry = i => { const c = (xs[i] - cx) * px + (zs[i] - cz) * pz; return form.shape === 'skillion' ? top + form.rh * (c - lo) / (hi - lo || 1) : top + form.rh * (1 - Math.min(1, Math.abs(c - mid) / half)); };
    if (form.shape === 'gabled' && n === 4) {
      // true gable: two slopes meeting at a ridge over the middle of the short axis, triangular gable ends
      const cs = xs.map((x, i) => (x - cx) * px + (zs[i] - cz) * pz), low = [], high = [];
      for (let i = 0; i < 4; i++) (cs[i] < mid ? low : high).push(i);
      if (low.length === 2 && high.length === 2) {
        const R = i => [xs[i] - (cs[i] - mid) * px, apexY, zs[i] - (cs[i] - mid) * pz], V = i => [xs[i], top, zs[i]];
        for (const side of [low, high]) { const [i, j] = side; tri(S, V(i), V(j), R(j), rc, gmin, sign); tri(S, V(i), R(j), R(i), rc, gmin, sign); }
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if ((cs[i] < mid) !== (cs[j] < mid)) { const a1 = R(i), a2 = R(j); tri(S, V(i), V(j), [(a1[0] + a2[0]) / 2, apexY, (a1[2] + a2[2]) / 2], rc, gmin, sign); } }
        return;
      }
    } else if (form.shape !== 'gabled') {
      const ryC = form.shape === 'skillion' ? top + form.rh * (0 - lo) / (hi - lo || 1) : apexY; const c0 = [cx, ryC, cz];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(S, [xs[i], ry(i), zs[i]], [xs[j], ry(j), zs[j]], c0, rc, gmin, sign); }
      return;
    }
  }
  // pyramidal (and anything we cannot do better): apex at the centroid
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(S, [xs[i], top, zs[i]], [xs[j], top, zs[j]], [cx, apexY, cz], rc, gmin, sign); }
}

/* Lowest ground height under a footprint: its vertices, points every ~3 m along each edge and a ~4 m grid inside (capped), never above `seed`. */
export function footprintGroundMin(xs, zs, height, seed = 1e9) {
  let lo = seed, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const n = xs.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, L = Math.hypot(xs[j] - xs[i], zs[j] - zs[i]), k = Math.max(1, Math.ceil(L / 3));
    for (let s = 0; s < k; s++) lo = Math.min(lo, height(xs[i] + (xs[j] - xs[i]) * s / k, zs[i] + (zs[j] - zs[i]) * s / k));
    x0 = Math.min(x0, xs[i]); x1 = Math.max(x1, xs[i]); z0 = Math.min(z0, zs[i]); z1 = Math.max(z1, zs[i]);
  }
  const st = Math.max(4, Math.sqrt((x1 - x0) * (z1 - z0) / 300));
  for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) { let ins = false; for (let a = 0, b = n - 1; a < n; b = a++) if ((zs[a] > z) !== (zs[b] > z) && x < (xs[b] - xs[a]) * (z - zs[a]) / (zs[b] - zs[a]) + xs[a]) ins = !ins; if (ins) lo = Math.min(lo, height(x, z)); }
  return lo;
}

/* Geometry for the buildings of one tile. filter(b) can drop some (skyline LOD, the interactive store, authored landmarks).
   Parts replace the outline when present. mid=true builds massing only (no roof forms), for the mid LOD ring. Returns {geometry, count, triangles, parts} or null. */
/* What kind of building it is, from its mapped use, height and size; its own number decides between the likely ones. */
/* where the glass is on a wall, by the same rules the facade shader draws it (finish.js): the sill you can paint under, and how much bare wall stands between two windows. b is a building record, h its height */
export function glassOf(b, h, area) {
  const st = facadeStyle(b, h, area), sd = hash(b.id * 31 + 7), rows = st === 8 ? 1 : Math.max(1, Math.floor(h / 3.25 + .5)), H = h / rows, shop = rows >= 3 && st !== 6 && st !== 7;
  const [hw, lo] = st === 0 ? [9, .92] : st === 1 ? [9, 0] : st === 2 ? [.5 + .12 * sd, .72] : st === 3 ? [.74 + .22 * sd, .9] : st === 4 ? [1.06, .42] : st === 5 ? [1.12, .06] : st === 6 ? [1.02, .92] : st === 8 ? [.46 + .1 * sd, 1.55] : [.95, H - 1.35];
  return { sill: shop ? 0 : Math.max(0, lo - .1), pier: Math.max(0, 2.95 - 2 * (shop ? 1.36 : hw) - .3), bay: 2.95, H };
}
export function facadeStyle(b, h, area, tile = {}) {
  if (b.compactMassing) return 7;
  const k = b.k, r = hash(b.id * 17 + 3), pick = o => { let t = r * o.reduce((a, q) => a + q[1], 0); for (const [s, w] of o) if ((t -= w) <= 0) return s; return o[0][0]; };
  if (isMappedTank(b)) return 7;
  if (k === 'industrial' || k === 'warehouse' || k === 'garage' || k === 'shed' || k === 'garages') return h > 10 && area < 900 ? 3 : 7; if (/^(church|cathedral|chapel)$/.test(k)) return 8; if (/^(mosque|temple|synagogue)$/.test(k)) return 2;
  if (h < 7.5 && (PITCHED.has(k) || area < 260)) return k !== 'yes' || area < 420 ? 6 : pick([[2, 4], [3, 2], [6, 3]]); if (k === 'apartments' || k === 'residential' || k === 'dormitory') return h > 9 ? pick([[5, 6], [3, 2], [2, 1], [0, 1]]) : pick([[3, 3], [2, 3], [5, 2]]);
  if (k === 'hotel') return pick([[5, 3], [4, 3], [1, 1], [2, 2]]); if (h > 45) return pick([[1, 5], [0, 3], [4, 4]]); if (h > 22) return pick([[1, 2], [0, 4], [4, 4], [5, 2], [3, 1]]); if (h > 11) return pick([[0, 2], [4, 2], [3, 3], [2, 4], [5, 2]]); void tile; return pick([[2, 6], [3, 3], [0, 1], [4, 1]]);
}
const STYLE_PAINT = { 0: [0xc9c4b8, 0xb5b0a5, 0xd8d3c6, 0xa49d92, 0xbfae98], 1: [0x3c4448, 0x4a4640, 0x2f3a40], 3: [0x9a5138, 0x8a4430, 0xa8674a, 0x7b4334, 0xb27c58, 0x94604a], 4: [0xd2c9b8, 0xa99e8e, 0xc6b79f, 0x8f8a82, 0xdcd6ca], 5: [0xe7dfcf, 0xd9c7a8, 0xe9e6de, 0xc99f7d, 0xb9c3bf], 7: [0x9aa3a6, 0xb7b2a5, 0x7f8f93, 0xa58f74, 0x8d9a86], 8: [0xf4f0e6, 0xece4d2, 0xd9c8a4, 0xf6f3ec, 0xc9b490] };
const PLASTER_OLD = { capetown: [0xe9e2d0, 0xd9b98c, 0xc9886a, 0x9fb5ac, 0xe3cf9f, 0xb7c4cc, 0xd98f77, 0xf0ebe0], johannesburg: [0xd8c3a0, 0xb98a66, 0xcbb79d, 0xe2d6bf, 0xa9775a], durban: [0xf2e8cf, 0xa9cfc4, 0xf0c9a4, 0xe8b7a2, 0xd3dfd8, 0xf4dfa8] };
/* what a suburb is painted: mostly white and cream, then sand, ochre, sage and face brick by the Cape; brick and cream on the Highveld; pastels in the Durban heat. How often a colour is in the list is how often you see it */
export const HOUSE_PAINT = { capetown: [0xf6f3ec, 0xf6f3ec, 0xf2ead8, 0xf2ead8, 0xefe0c0, 0xe2c698, 0xdcb26e, 0xbcc8a8, 0xa9c0cd, 0xc98260, 0xe6b89f, 0xa3583e, 0x99503a, 0xecd48e, 0xc7cbc8, 0x8d9698], johannesburg: [0xa55f40, 0x94503a, 0xb87a52, 0xa8694a, 0xead8b4, 0xe0c598, 0xf2ece0, 0xf2ece0, 0xd0ac78, 0xc4a482, 0xb9bfa4, 0xd98e66, 0xa9aba6], durban: [0xf6f2e6, 0xf6f2e6, 0xf3e6c6, 0xb9d6c9, 0xf2cfad, 0xb2cfdb, 0xf2dc94, 0xe7a58c, 0xd7c29a, 0xb0664a, 0xe2e4d8, 0x9fbfae] };
function styleColour(wc, style, sd, region) { const p = style === 6 ? HOUSE_PAINT[region] : style === 2 ? PLASTER_OLD[region] || PLASTER_OLD.capetown : STYLE_PAINT[style]; if (p) wc.setHex(p[Math.floor(sd * 997) % p.length]).offsetHSL(0, 0, (sd * 7.3 % 1 - .5) * .06); }
/* A box standing on the building in world axes along one wall: ax,az..bx,bz is its back edge, d how far it stands out, y0..y1 its height. mark: 1 plain, 2 glass. */
function ledge(S, ax, az, bx, bz, nx, nz, d, y0, y1, c, gmin, mark = 1, inner = false) {
  const face = (P, n) => { const q = S.pos.length / 3; for (const v of P) { S.pos.push(...v); S.nor.push(...n); S.col.push(c.r, c.g, c.b); S.base.push(gmin); S.facade.push(0, 0, 0, mark); } const [a, b, e] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0) S.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); else S.idx.push(q, q + 2, q + 1, q, q + 3, q + 2); };
  const L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L, ox = nx * d, oz = nz * d, A = [ax + ox, az + oz], B = [bx + ox, bz + oz];
  face([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], [nx, 0, nz]); face([[ax, y1, az], [bx, y1, bz], [B[0], y1, B[1]], [A[0], y1, A[1]]], [0, 1, 0]); face([[ax, y0, az], [bx, y0, bz], [B[0], y0, B[1]], [A[0], y0, A[1]]], [0, -1, 0]);
  face([[ax, y0, az], [A[0], y0, A[1]], [A[0], y1, A[1]], [ax, y1, az]], [-tx, 0, -tz]); face([[bx, y0, bz], [B[0], y0, B[1]], [B[0], y1, B[1]], [bx, y1, bz]], [tx, 0, tz]); if (inner) face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [-nx, 0, -nz]);
}
const edges = (xs, zs, sign, f) => { for (let i = 0, n = xs.length; i < n; i++) { const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], L = Math.hypot(dx, dz); if (L > .6) f(xs[i], zs[i], xs[j], zs[j], sign * dz / L, -sign * dx / L, L, dx / L, dz / L); } };
/* The top of a flat-roofed building: a parapet you can see over, and a cornice or a plain coping that suits its age. */
function crown(S, xs, zs, top, wc, gmin, sign, style, sd, h, low = -1e9) {
  if (h < 3.2 || xs.length > 60) return; const c = wc.clone().multiplyScalar(style === 1 ? 1.5 : 1.04), up = style === 6 ? .28 : style === 7 ? .2 : .55 + .5 * sd, out = style === 2 ? .34 : style === 0 ? .22 : .1;
  edges(xs, zs, sign, (ax, az, bx, bz, nx, nz, L, tx, tz) => { const e = out * .98; ledge(S, ax - nx * .22 - tx * e, az - nz * .22 - tz * e, bx - nx * .22 + tx * e, bz - nz * .22 + tz * e, nx, nz, .22 + out, top - (style === 2 ? .42 : .2), top + up, c, gmin, style===2||style===6?FIXTURE.PLASTER:FIXTURE.MASONRY, true); if (h > 9 && gmin + 3 > low && (style === 2 || style === 3) && L > 3) ledge(S, ax, az, bx, bz, nx, nz, .14, gmin + 3.05, gmin + 3.3, c, gmin,FIXTURE.MASONRY); });
}
/* a box in axes of its own: o its middle underneath, U across, V up the slope, N out of the roof; no underside */
function obox(S, o, U, V, N, w, d, h, c, gmin, mark = 1) {
  const at = (a, b, e) => [0, 1, 2].map(i => o[i] + U[i] * a * w / 2 + V[i] * b * d / 2 + N[i] * e * h), face = (P, n, uv) => { const q = S.pos.length / 3; P.forEach((v, i) => { S.pos.push(...v); S.nor.push(...n); S.col.push(c.r, c.g, c.b); S.base.push(gmin); S.facade.push(uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, 0, mark); }); const [a, b, e] = P, x = [0, 1, 2].map(i => b[i] - a[i]), y = [0, 1, 2].map(i => e[i] - a[i]); if ((x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2] >= 0) S.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); else S.idx.push(q, q + 2, q + 1, q, q + 3, q + 2); };
  face([at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)], N, mark === 3 ? [[0, 0], [w, 0], [w, d], [0, d]] : null); for (const s of [-1, 1]) { face([at(s, -1, 0), at(s, 1, 0), at(s, 1, 1), at(s, -1, 1)], U.map(v => v * s)); face([at(-1, s, 0), at(1, s, 0), at(1, s, 1), at(-1, s, 1)], V.map(v => v * s)); }
}
/* What people put on a pitched roof here: a solar geyser, panels for when the power is off, a satellite dish, a chimney. from: where the roof's own triangles begin in S.idx. North is -z, and that is where the sun is. */
const TANK = new THREE.Color(0xe9ebea), PLATE = new THREE.Color(0x0d1626), RIM = new THREE.Color(0xa9b0b4), PANEL = new THREE.Color(0x0b1430), DISH = new THREE.Color(0xc3c8cb), FLUE = new THREE.Color(0x9c5a43), CAP = new THREE.Color(0x6d6a66);
export function gear(S, from, gmin, seed) {
  const T = []; for (let i = from; i < S.idx.length; i += 3) { const P = [0, 1, 2].map(k => S.pos.slice(S.idx[i + k] * 3, S.idx[i + k] * 3 + 3)), n = S.nor.slice(S.idx[i] * 3, S.idx[i] * 3 + 3); if (n[1] > .985 || n[1] < .5) continue; const area = Math.abs((P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[2][0] - P[0][0]) * (P[1][2] - P[0][2])) / 2 / n[1]; if (area > 7) T.push({ P, n, area, k: area * (1 - n[2] * .9) }); } if (!T.length) return 0;
  T.sort((a, b) => b.k - a.k); let made = 0; const r = k => hash(seed * 13 + k * 101), taken = [];
  const spot = (t, w, d, tries, k) => { const { P, n } = t, U = [n[2], 0, -n[0]], l = Math.hypot(U[0], U[2]) || 1; U[0] /= l; U[2] /= l; const V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]]; if (V[1] < 0) V.forEach((v, i) => V[i] = -v);
    const inside = p => { const s = [0, 1, 2].map(i => { const a = P[i], b = P[(i + 1) % 3]; return (b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0]); }); return s.every(v => v >= 0) || s.every(v => v <= 0); };
    for (let i = 0; i < tries; i++) { const a = .18 + .5 * r(k + i * 3), b = (1 - a) * (.25 + .5 * r(k + i * 3 + 1)), o = [0, 1, 2].map(j => P[0][j] * a + P[1][j] * b + P[2][j] * (1 - a - b)), R = Math.hypot(w, d) / 2; if (taken.some(q => Math.hypot(q[0] - o[0], q[2] - o[2]) < q[3] + R)) continue; if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => inside([0, 1, 2].map(j => o[j] + U[j] * x * (w / 2 + .12) + V[j] * y * (d / 2 + .12))))) continue; taken.push([...o, R]); return { o, U, V, N: n }; } return null; };
  const move = (q, u, v, h) => [0, 1, 2].map(i => q.o[i] + q.U[i] * u + q.V[i] * v + q.N[i] * h);
  if (r(1) < .34) for (const [c, l] of [[4, 2], [3, 2], [2, 2], [3, 1], [2, 1]]) { const q = spot(T[0], c * 1.06, l * 1.72, 7, 10); if (!q) continue; for (let i = 0; i < c; i++) for (let j = 0; j < l; j++) { const u = (i - (c - 1) / 2) * 1.06, v = (j - (l - 1) / 2) * 1.72; obox(S, move(q, u, v, .07), q.U, q.V, q.N, 1.02, 1.66, .045, RIM, gmin); obox(S, move(q, u, v, .112), q.U, q.V, q.N, .948, 1.58, .008, PANEL, gmin, 3); } made++; break; }
  if (r(2) < .42) { const q = spot(T[0], 2, 2.3, 8, 40) || T[1] && spot(T[1], 2, 2.3, 6, 60); if (q) { for (const s of [-.5, .5]) { obox(S, move(q, s, -.25, .06), q.U, q.V, q.N, .94, 1.7, .08, RIM, gmin); obox(S, move(q, s, -.25, .135), q.U, q.V, q.N, .86, 1.62, .01, PLATE, gmin, 2); } for (const [w, h, y] of [[.3, .5, 0], [.5, .3, .1]]) obox(S, move(q, 0, .86, .08 + y), q.U, q.V, q.N, 1.72, w, h, TANK, gmin); made++; } }
  if (r(3) < .6) { const t = T[Math.min(T.length - 1, 1 + Math.floor(r(4) * 2))], q = spot(t, .8, .8, 6, 80); if (q) { const y = [0, 1, 0], a = .5 + r(5) * .5, F = [Math.sin(a) * .8, .6, -Math.cos(a) * .8], X = [Math.cos(a), 0, Math.sin(a)], Y = [F[1] * X[2] - F[2] * X[1], F[2] * X[0] - F[0] * X[2], F[0] * X[1] - F[1] * X[0]]; obox(S, q.o, [1, 0, 0], [0, 0, 1], y, .05, .05, .62, RIM, gmin); const m = [q.o[0], q.o[1] + .66, q.o[2]]; obox(S, m, X, Y, F, .82, .5, .035, DISH, gmin); obox(S, m, X, Y, F, .5, .82, .035, DISH, gmin); obox(S, m, X, Y, F, .7, .7, .032, DISH, gmin); obox(S, m, X, Y, F, .03, .03, .46, CAP, gmin); made++; } }
  if (r(6) < .3) { const q = spot(T[T.length - 1], .8, .8, 6, 120); if (q) { const y = [0, 1, 0], o = [q.o[0], q.o[1] - .5, q.o[2]], h = 1.75 + r(7) * .6; obox(S, o, q.U, [q.U[2], 0, -q.U[0]], y, .72, .5, h, FLUE, gmin); obox(S, [o[0], o[1] + h, o[2]], q.U, [q.U[2], 0, -q.U[0]], y, .86, .64, .1, CAP, gmin); obox(S, [o[0], o[1] + h + .1, o[2]], q.U, [q.U[2], 0, -q.U[0]], y, .26, .26, .28, FLUE, gmin); made++; } }
  return made;
}
/* Lift houses, tanks and air plant on the roof, kept inside the outline. */
function plant(S, xs, zs, top, gmin, sd, area, h, style, detail=null) {
  if (area < 90 || h < 7 || style === 7) return []; const occupied=[], requested=[], n = xs.length, inside = (x, z) => { let q = false; for (let a = 0, b = n - 1; a < n; b = a++) if ((zs[a] > z) !== (zs[b] > z) && x < (xs[b] - xs[a]) * (z - zs[a]) / (zs[b] - zs[a]) + xs[a]) q = !q; return q; };
  let i0 = 0, best = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(xs[j] - xs[i], zs[j] - zs[i]); if (L > best) { best = L; i0 = i; } } const j0 = (i0 + 1) % n, tx = (xs[j0] - xs[i0]) / best, tz = (zs[j0] - zs[i0]) / best, x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), rnd = (k => () => (k = k * 16807 % 2147483647) / 2147483647)(1 + Math.floor(sd * 2e9)); rnd();
  const want = Math.min(6, 1 + Math.floor(area / 160)); for (let k = 0, t = 0; k < want && t < 24; t++) { const big = k === 0 && h > 10, w = big ? 3.4 + rnd() * 2 : .9 + rnd() * 1.3, d = big ? 3 + rnd() * 1.6 : .8 + rnd(), y = big ? 2.4 + rnd() : .8 + rnd() * .7, x = x0 + (x1 - x0) * (.1 + .8 * rnd()), z = z0 + (z1 - z0) * (.1 + .8 * rnd()), P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (tx * u - tz * v) * .5, z + (tz * u + tx * v) * .5]); if (!P.every(q => inside(q[0], q[1]))) continue; k++;
    const c = new THREE.Color(big ? 0xb9b2a4 : rnd() > .5 ? 0x9aa0a2 : 0x6f7476), nx = tz, nz = -tx; ledge(S, P[3][0], P[3][1], P[2][0], P[2][1], P[0][0] - P[3][0] > 0 ? nx : nx, nz, d, top, top + y, c, gmin, FIXTURE.PAINT, true); occupied.push([x,z,Math.hypot(w,d)/2+.12]); if(detail&&style!==8)requested.push({x,z,tx,tz,width:w,depth:d,top,height:y,big,gmin,sd}); }
  for(const q of requested)detail.roofPlant({...q,occupied,inside});
  return occupied;
}
/* Up on a flat roof: rows of panels tipped to the north, green water tanks for when the taps are dry, and the washing. inside(x, z): is it on the roof? taken: what is there already, as [x, z, radius] */
const JOJO = [0x3f5d3a, 0x2f4f45, 0xc9b790, 0x4a4f50].map(c => new THREE.Color(c)), WASH = [0xf2f2ee, 0xc2413a, 0x2f5f9a, 0xe3b23c, 0x3d7a55, 0xd98fa8, 0x2b2d33].map(c => new THREE.Color(c));
export function rooftop(S, xs, zs, top, gmin, seed, area, kind, occupied=[]) {
  if (area < 60) return 0; const n = xs.length, inside = (x, z) => { let q = false; for (let a = 0, b = n - 1; a < n; b = a++) if ((zs[a] > z) !== (zs[b] > z) && x < (xs[b] - xs[a]) * (z - zs[a]) / (zs[b] - zs[a]) + xs[a]) q = !q; return q; }, r = k => hash(seed * 17 + k * 97), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), Y = [0, 1, 0], taken = occupied.slice(); let made = 0;
  const spot = (w, d, k, a) => { const c = Math.cos(a), s = Math.sin(a), R = Math.hypot(w, d) / 2; for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * r(k + i * 2), z = z0 + (z1 - z0) * r(k + i * 2 + 1); if (taken.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + R)) continue; if ([-1, 0, 1].every(u => [-1, 0, 1].every(v => { const p = u * (w / 2 + .5), q = v * (d / 2 + .5); return inside(x + p * c + q * s, z - p * s + q * c); }))) { taken.push([x, z, R]); return [x, z]; } } return null; };
  let i0 = 0, best = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(xs[j] - xs[i], zs[j] - zs[i]); if (L > best) { best = L; i0 = i; } } const j0 = (i0 + 1) % n; let a = Math.atan2(-(zs[j0] - zs[i0]), xs[j0] - xs[i0]); a -= Math.round(a / (Math.PI / 2)) * Math.PI / 2;   // along the walls, and as near to north as they allow
  if (r(1) < (kind === 'home' ? .3 : .42)) for (const [c, l] of [[10, 4], [8, 3], [6, 3], [6, 2], [4, 2], [3, 1]]) { const w = c * 1.04, d = l * 1.9, q = spot(w, d, 20, a); if (!q) continue; const t = .3, U = [Math.cos(a), 0, -Math.sin(a)], F = [-Math.sin(a), 0, -Math.cos(a)], V = [-F[0] * Math.cos(t), Math.sin(t), -F[2] * Math.cos(t)], N = [F[0] * Math.sin(t), Math.cos(t), F[2] * Math.sin(t)]; for (let j = 0; j < l; j++) { const v = (j - (l - 1) / 2) * 1.9, m = [q[0] - F[0] * v, top + .42, q[1] - F[2] * v]; obox(S, m, U, V, N, w, 1.66, .04, RIM, gmin); obox(S, m.map((k, i) => k + N[i] * .042), U, V, N, w - .06, 1.6, .006, PANEL, gmin, 3); obox(S, [m[0] - F[0] * .55, top, m[2] - F[2] * .55], U, [F[0], 0, F[2]], Y, w - .4, .06, .5, RIM, gmin); } made++; break; }
  if (r(2) < .4) { const k = 1 + Math.floor(r(3) * 2.6), q = spot(k * 1.7, 1.7, 50, a); if (q) { const c = JOJO[Math.floor(r(4) * JOJO.length)]; for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * 1.7, o = [q[0] + Math.cos(a) * u, top, q[1] - Math.sin(a) * u]; for (let e = 0; e < 3; e++) { const b = a + e * Math.PI / 6, X = [Math.cos(b), 0, -Math.sin(b)], Z = [Math.sin(b), 0, Math.cos(b)]; obox(S, o, X, Z, Y, 1.42, 1.42 * .52, 1.75 - e * .01, c, gmin); obox(S, [o[0], top + 1.74, o[2]], X, Z, Y, .8, .42, .16 - e * .01, c, gmin); } } made++; } }
  if (kind === 'flats' && r(5) < .75) for (let g = 0; g < 1 + Math.floor(area / 260) && g < 4; g++) { const q = spot(6.4, 1, 80 + g * 20, a); if (!q) continue; const U = [Math.cos(a), 0, -Math.sin(a)], F = [Math.sin(a), 0, Math.cos(a)], at = (u, y) => [q[0] + U[0] * u, top + y, q[1] + U[2] * u]; for (const s of [-3.1, 3.1]) obox(S, at(s, 0), U, F, Y, .07, .07, 1.95, RIM, gmin); obox(S, at(0, 1.86), U, F, Y, 6.2, .02, .02, RIM, gmin); for (let i = 0, u = -2.8; u < 2.6; i++) { const k = 130 + g * 40 + i * 3, w = .4 + r(k) * 1, h = .5 + r(k + 1) * .75; if (r(k + 2) > .16) obox(S, at(u + w / 2, 1.87 - h), U, F, Y, w, .025, h, WASH[Math.floor(r(k + 2) * 997) % WASH.length], gmin); u += w + .1; } made++; }
  return made;
}
/* Flats have balconies: a slab and a solid or glass rail on the longer walls, floor by floor. */
function balconies(S, xs, zs, gmin, top, wc, sign, sd, low = -1e9) {
  const h = top - gmin, rows = Math.max(1, Math.floor(h / 3.25 + .5)), H = h / rows, c = wc.clone().multiplyScalar(1.05), glass = sd > .55, deep = 1.05 + .35 * sd; let made = 0;
  edges(xs, zs, sign, (ax, az, bx, bz, nx, nz, L, tx, tz) => { if (L < 5.4 || made > 60) return; const bays = Math.max(1, Math.round(L / 2.95)), bw = L / bays, run = sd > .3 ? 2 : bays; for (let r = 1; r < rows; r++) for (let b = 0; b < bays; b += run + (run < bays ? 1 : 0)) { const s = b * bw + .12, e = Math.min(L, (b + run) * bw) - .12; if (e - s < 1.6) continue; made++; const y = gmin + r * H; if (y < low + .5) continue; const p = [ax + tx * s, az + tz * s, ax + tx * e, az + tz * e]; ledge(S, ...p, nx, nz, deep, y - .16, y + .03, c, gmin,FIXTURE.MASONRY); ledge(S, p[0] + nx * (deep - .07), p[1] + nz * (deep - .07), p[2] + nx * (deep - .07), p[3] + nz * (deep - .07), nx, nz, .06, y + .03, y + 1.05, c, gmin, glass ? 2 : FIXTURE.PLASTER, true); } });
}
/* The covered pavement of an old high street: a tin roof on slender posts, and on the grander ones a balcony with an iron rail above it. */
function veranda(S, xs, zs, gmin, sign, sd, pave, height, slab, sells = null) {
  const white = new THREE.Color([0xe8e3d6, 0x2f4a40, 0x6d2f27, 0xd9d2c0, 0x2d3b4c][Math.floor(sd * 41) % 5]), tin = new THREE.Color([0x8d9493, 0x7c4b3a, 0x55655d][Math.floor(sd * 89) % 3]), deep = 1.55;
  edges(xs, zs, sign, (ax, az, bx, bz, nx, nz, L, tx, tz) => { if (L < 5 || sells && !sells(ax, az, bx, bz, nx, nz)) return; for (const u of [.1, .5, .9]) for (const d of [.7, 1.45]) if (!pave(ax + tx * L * u + nx * d, az + tz * L * u + nz * d)) return; const y = gmin + 3.08, two = !slab && sd < .34, n = Math.max(2, Math.round(L / 3.3) + 1), beam = [ax + nx * (deep - .1), az + nz * (deep - .1), bx + nx * (deep - .1), bz + nz * (deep - .1)];
    if (slab) { const c = new THREE.Color([0xb9b2a4, 0x8f8b84, 0x3a3f42][Math.floor(sd * 61) % 3]); ledge(S, ax, az, bx, bz, nx, nz, deep + .1, y + .1, y + .34, c, gmin,FIXTURE.MASONRY); return; }
    ledge(S, ax, az, bx, bz, nx, nz, deep, y, y + .1, tin, gmin,FIXTURE.PAINT); ledge(S, ...beam, nx, nz, .12, y - .22, y + .16, white, gmin, FIXTURE.PAINT, true); if (two) { for (const [a, b] of [[.98, 1.05], [.55, .59], [.16, .2]]) ledge(S, ...beam, nx, nz, .06, y + a, y + b, white, gmin, FIXTURE.PAINT, true); ledge(S, ax, az, bx, bz, nx, nz, deep, y + 2.86, y + 2.94, tin, gmin,FIXTURE.PAINT); ledge(S, ...beam, nx, nz, .1, y + 2.7, y + 2.98, white, gmin, FIXTURE.PAINT, true); for (let s = .3; s < L; s += .42) ledge(S, beam[0] + tx * s, beam[1] + tz * s, beam[0] + tx * (s + .03), beam[1] + tz * (s + .03), nx, nz, .03, y + .16, y + 1, white, gmin,FIXTURE.PAINT); }
    for (let i = 0; i < n; i++) { const s = .12 + (L - .32) * i / (n - 1), px = beam[0] + tx * s, pz = beam[1] + tz * s; ledge(S, px, pz, px + tx * .1, pz + tz * .1, nx, nz, .1, height(px, pz) - .1, y + (two ? 2.9 : 0), white, gmin, FIXTURE.PAINT, true); } });
}
/** the wall and roof colours a building is drawn with up close, for the distant copy of it (tools/world/blocks.mjs) */
export function farColours(b, area, region) {
  const palette = CITY_PAINT[region], wc = parseCol(b.col, wallColor(b)), rc = parseCol(b.rc, new THREE.Color(ROOF[Math.floor(hash(b.id * 13) * ROOF.length)])); if (!b.col && palette && (b.k === 'yes' || b.k === 'apartments' || b.k === 'residential')) wc.set(palette[Math.floor(hash(b.id) * palette.length)]);
  const style = facadeStyle(b, b.h, area), sd = hash(b.id * 31 + 7); if (!b.col) styleColour(wc, style, sd, region); return { wall: wc.clone(), roof: rc.clone(), style };
}
/* buildings with a shape of their own elsewhere: the two cable stations (cableway.js). Their footprints stay solid here. */
const OWN_SHAPE = new Set([28198399, 28198401]);
/* Two walls in the same place flicker against each other: parts of one tower that share an outline, or one building mapped twice. Every piece that shares a stretch of wall with a taller one, facing the same way,
   steps back a few centimetres behind it. Returns Map(points -> how many steps back). Points are in decimetres. */
// Identical whole-building volumes mapped twice have no visible second
// structure. Retain all map records for identity/queries/collision; only emit
// the most informative shell, ignoring ring start and winding. Do not collapse
// real parts, stacked floors or merely near/overlapping footprints.
export function coincidentShells(buildings) {
  const groups=new Map(), hidden=new Set();
  const score=b=>Number(!!b.n)*16+Number(!!b.am)*8+Number(!!b.st)*4+Number(!!b.col||!!b.rc)*2+Number(b.k!=='yes');
  for(const b of buildings) {
    if(b.parts?.length||!b.p||b.p.length<6)continue;
    const points=[];for(let i=0;i<b.p.length;i+=2)points.push(b.p[i]+','+b.p[i+1]);
    // Canonical cyclic edge set, not a sorted point cloud: distinct polygon order is meaningful.
    const edges=points.map((p,i)=>[p,points[(i+1)%points.length]].sort().join(':')).sort().join(';');
    const key=[edges,b.h,b.mh||0,b.gy??'',b.rs??'',b.rh??'',b.rd??'',b.rm??''].join('|'), prior=groups.get(key);
    if(!prior){groups.set(key,b);continue;}
    if(score(b)>score(prior)||(score(b)===score(prior)&&b.id<prior.id)){hidden.add(prior.p);groups.set(key,b);}else hidden.add(b.p);
  }
  return hidden;
}
export function stepsBack(buildings) {
  const L = [], out = new Map(), lines = new Map();out.hidden=coincidentShells(buildings); for (const b of buildings) for (const q of b.parts?.length ? b.parts : [b]) { if(out.hidden.has(q.p))continue; let A = 0; const p = q.p, n = p.length; for (let i = 0; i < n; i += 2) A += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; L.push({ p, h: q.h || 0, mh: q.mh || 0, n: L.length, s: A > 0 ? 1 : -1 }); }
  for (const q of L) for (let i = 0; i < q.p.length; i += 2) { const j = (i + 2) % q.p.length, ax = q.p[i], az = q.p[i + 1], l = Math.hypot(q.p[j] - ax, q.p[j + 1] - az); if (l < 12) continue; const ux = (q.p[j] - ax) / l * q.s, uz = (q.p[j + 1] - az) / l * q.s, t = ax * ux + az * uz, w = { q, ux, uz, o: ax * uz - az * ux, a: Math.min(t, t + l * q.s), b: Math.max(t, t + l * q.s) }, a = Math.round(Math.atan2(uz, ux) / .05), o = Math.round(w.o / 6); w.k = a * 1e5 + o; const k = w.k; (lines.get(k) || lines.set(k, []).get(k)).push(w); }
  const behind = new Map(); for (const l of lines.values()) for (const w of l) for (let a = -1; a < 2; a++) for (let o = -1; o < 2; o++) for (const v of lines.get(w.k + a * 1e5 + o) || []) {
    if (v.q === w.q || v.q.h < w.q.h || v.q.h === w.q.h && v.q.n > w.q.n) continue; if (Math.min(v.q.h, w.q.h) - Math.max(v.q.mh, w.q.mh) < .3 || Math.abs(v.o - w.o) > 1.2 || Math.min(v.b, w.b) - Math.max(v.a, w.a) < 6 || v.ux * w.ux + v.uz * w.uz < .998) continue; (behind.get(w.q) || behind.set(w.q, new Set()).get(w.q)).add(v.q); }
  for (const q of [...behind.keys()].sort((a, b) => b.h - a.h || a.n - b.n)) out.set(q.p, Math.min(4, 1 + Math.max(...[...behind.get(q)].map(v => out.get(v.p) || 0)))); return out;
}
/* a ring moved inward by d metres */
export function inset(xs, zs, d, sign) {
  const n = xs.length, X = [], Z = [], N = xs.map((x, i) => { const j = (i + 1) % n, l = Math.hypot(xs[j] - x, zs[j] - zs[i]) || 1; return [-(zs[j] - zs[i]) / l * sign, (xs[j] - x) / l * sign]; }); for (let i = 0; i < n; i++) { const a = N[(i + n - 1) % n], b = N[i], k = d / Math.max(.35, 1 + a[0] * b[0] + a[1] * b[1]); X.push(xs[i] + (a[0] + b[0]) * k); Z.push(zs[i] + (a[1] + b[1]) * k); } return [X, Z];
}
/* the ring of an upper floor, or null where the outline is too thin or too crooked to stand back from */
export function setBack(xs, zs, d, sign) {
  const [X, Z] = inset(xs, zs, d, sign), n = xs.length, A = Math.abs(ringArea(xs, zs)), B = ringArea(X, Z); if (Math.sign(B) !== sign || Math.abs(B) < .34 * A || Math.abs(B) < 80) return null;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = xs[j] - xs[i], ez = zs[j] - zs[i], fx = X[j] - X[i], fz = Z[j] - Z[i]; if (ex * fx + ez * fz < .2 * (ex * ex + ez * ez)) return null; let q = false; for (let a = 0, b = n - 1; a < n; b = a++) if ((zs[a] > Z[i]) !== (zs[b] > Z[i]) && X[i] < (xs[b] - xs[a]) * (Z[i] - zs[a]) / (zs[b] - zs[a]) + xs[a]) q = !q; if (!q) return null; }
  return [X, Z];
}
export function buildGeometry(tile, height, filter, opt = {}) {
  /* the wall this ring has its door in: the one that looks on the street (yards.js ways), and none when the door is in another part */
  const door = (b, p, style, sd, isPart) => { const W = tile.ways?.get(b.id); if (!W) return undefined; if (W.part !== p) return isPart ? { i: -1 } : undefined; return { i: W.i, grand: !opt.mid && style < 6 ? { sd } : null }; };
  const back = tile.stepsBack ||= stepsBack(tile.buildings);
  const land = tile.land ||= working(tile.areas); const S = { pos: [], nor: [], col: [], base: [], facade: [], style: [], idx: [], shops: [] }; let count = 0, parts = 0; const detail=opt.architecture&&!opt.mid?new ArchitectureDetail(opt.architecture.maxTriangles??20000):null;
  const emit = (b, p, owner, isPart) => {
    const n = p.length / 2; if (n < 3 || OWN_SHAPE.has(owner.id)) return;
    let xs = [], zs = []; for (let i = 0; i < n; i++) { xs.push(p[i * 2] / 10); zs.push(p[i * 2 + 1] / 10); }
    const A = ringArea(xs, zs); if (back.has(p)) [xs, zs] = inset(xs, zs, back.get(p) * .07, A > 0 ? 1 : -1); if (Math.abs(A) < (b.post ? .05 : isPart ? 1.5 : 4)) return;
    let cx = 0, cz = 0, gmin = 1e9; for (let i = 0; i < n; i++) { cx += xs[i]; cz += zs[i]; gmin = Math.min(gmin, height(xs[i], zs[i])); } cx /= n; cz /= n;
    const gdense = Math.min(footprintGroundMin(xs, zs, height, gmin), opt.foundationUnder ? opt.foundationUnder(xs,zs) : Infinity);   // the foundation reaches the lowest ground under the whole footprint, so a building on a slope never hovers over its downhill side
    // Occupied floors sit uphill. Retaining walls reach the downhill edge.
    for(let i=0;i<n;i++) {
      const j=(i+1)%n, steps=Math.ceil(Math.hypot(xs[j]-xs[i],zs[j]-zs[i])/4);
      for(let k=0;k<steps;k++) gmin=Math.max(gmin,height(xs[i]+(xs[j]-xs[i])*k/steps,zs[i]+(zs[j]-zs[i])*k/steps));
    }
    if (b.gy != null) gmin = b.gy;   // a canopy and its posts share one level
    const mh = b.mh || 0, bottom = mh > 0 ? gmin + mh : gdense - 0.6, top = gmin + b.h, sign = A > 0 ? 1 : -1;
    if (top - bottom < (mh > 0 ? .25 : .8)) return;
    const tank=isMappedTank(owner), wc = parseCol(owner.col, wallColor(owner)), rc = parseCol(owner.rc, tank?wc.clone().multiplyScalar(.88):new THREE.Color(ROOF[Math.floor(hash(owner.id * 13) * ROOF.length)]));
    const east = tile.tx*tile.size+cx, south = tile.tz*tile.size+cz;
    const palette=CITY_PAINT[tile.region];
    if(!owner.col && palette && (owner.k==='yes'||owner.k==='apartments'||owner.k==='residential')){
      wc.set(palette[Math.floor(hash(owner.id)*palette.length)]);
    }
    if (!palette && !owner.col && PITCHED.has(owner.k) && owner.h<=12 && Math.abs(A)<650 &&
        east>-2460 && east<-1700 && south>3840 && south<4780 && east+.52*(south-4300)<-1710)
      wc.set(PLASTER[Math.floor(hash(owner.id)*PLASTER.length)]);
    const lot=!isPart&&tile.fronts?.get(owner.id);
    if(!tank && lot?.paint && !owner.col)wc.setHex(lot.paint);
    if(!tank && lot?.beach && !owner.rc)rc.setHex([0x505a61,0x767573,0x945746][owner.id%3]);
    const style = facadeStyle(owner, b.h, Math.abs(A), tile), sd = hash(owner.id * 31 + 7); if (!tank && !owner.col && !lot?.paint) styleColour(wc, style, sd, tile.region);
    if(tank){
      const q0=S.base.length;pushWalls(S,xs,zs,bottom,top,wc,gmin,sign,height,{i:-1});
      const radii=xs.map((x,i)=>Math.hypot(x-cx,zs[i]-cz)),round=n>=10&&Math.min(...radii)/Math.max(1e-8,...radii)>.8;
      if(round)for(let k=q0;k<S.base.length;k++){const j=k*3,x=S.pos[j]-cx,z=S.pos[j+2]-cz,l=Math.hypot(x,z)||1;S.nor[j]=x/l;S.nor[j+1]=0;S.nor[j+2]=z/l;}
      pushRoof(S,xs,zs,top,opt.mid?{shape:'flat'}:roofForm(b,Math.abs(A),n,top,xs,zs,cx,cz,b.h),b,rc,gmin,sign,cx,cz);
      // The mapped tank is a solid steel vessel, not an occupied office. Every
      // side and roof face uses the existing sheet-metal fixture finish. No
      // windows, door frames, podiums, HVAC, domestic roof gear or guessed pipes.
      while(S.facade.length<S.base.length*4)S.facade.push(0,0,0,0);
      for(let k=q0;k<S.base.length;k++){S.facade[k*4]=S.facade[k*4+1]=S.facade[k*4+2]=0;S.facade[k*4+3]=FIXTURE.METAL;}
      const kept=pack(style,wearOf(owner,style,owner.h,landOf(land,cx*10,cz*10))*lookedAfter(tile.region,east,south));while(S.style.length<S.base.length*2)S.style.push(kept,sd);if(isPart)parts++;return;
    }
    const sells = opt.street && !mh ? (...w) => trades(owner, opt.street, ...w) : null; S.quiet = null; S.walls = !opt.mid && !(isPart && b.h < 9) ? [] : null; pushWalls(S, xs, zs, bottom, top, wc, gmin, sign, height,owner.compactMassing ? {i:-1} : lot?.front || door(owner, p, style, sd, isPart), !isPart && !opt.mid ? { style, sd } : null, sells, detail&&!isPart&&!mh?{builder:detail,id:owner.id,style,sd,street:opt.street}:null);
    const from = S.idx.length, form = opt.mid ? { shape: 'flat' } : roofForm(b, Math.abs(A), n, top, xs, zs, cx, cz, b.h);
    if (form.wings) {
      const home = !form.shed, join = /^(terrace|semidetached_house)$/.test(owner.k), board = new THREE.Color([0xe9e6dd, 0x3a2c22, 0x4b5054, 0xd9d2c2][Math.floor(sd * 83) % 4]); pushRoof(S, xs, zs, top, { shape: 'flat' }, b, rc, gmin, sign, cx, cz);   // whatever the wings leave open is closed underneath
      wingRoof(S, form.wings, { top, pitch: home ? .44 + .2 * (sd * 7 % 1) : .22, rise: b.rh, eave: join ? .06 : home ? .38 + .2 * (sd * 11 % 1) : .25, gable: b.rs === 'gabled' ? 1 : b.rs === 'hipped' ? 0 : home ? .42 : 1, seed: sd, roof: rc, wall: wc, board, gmin, marks: { wall: style === 7 ? FIXTURE.METAL : FIXTURE.PLASTER, board: FIXTURE.PAINT } });
    } else if (b.box && form.shape !== 'flat') {   // an L or T shaped house under one roof: the roof covers its whole box, so the notch becomes a covered stoep; too open a shape stays flat
      const bx = [], bz = []; for (let i = 0; i < 8; i += 2) { bx.push(b.box[i] / 10); bz.push(b.box[i + 1] / 10); } const BA = ringArea(bx, bz);
      if (Math.abs(A) > .68 * Math.abs(BA)) pushRoof(S, bx, bz, top, form, b, rc, gmin, BA > 0 ? 1 : -1, (bx[0] + bx[2]) / 2, (bz[0] + bz[2]) / 2); else { form.shape = 'flat'; pushRoof(S, xs, zs, top, form, b, rc, gmin, sign, cx, cz); }
    } else pushRoof(S, xs, zs, top, form, b, rc, gmin, sign, cx, cz);
    if (mh > 0) under(S, xs, zs, bottom, wc, gmin);
    while (S.facade.length < S.base.length*4) S.facade.push(0,0,0,0);
    if (!opt.mid && !isPart && !mh && style === 6 && form.shape !== 'flat' && b.h < 9) gear(S, from, gmin, owner.id % 100003);
    if (S.walls && !isPart && !mh && form.wings && style === 6 && b.h < 9) porch(S, ledge, S.walls, { sd, roof: rc, board: new THREE.Color(sd * 47 % 1 > .5 ? 0xe4e0d6 : 0x4a3b30), gmin, ground: height, street: opt.street });
    if (S.walls && opt.street && form.shape === 'flat') relief(S, ledge, S.walls, { style, sd, wc, gmin, street: opt.street, tower: b.h > 24, low: bottom, cap: isPart ? 340 : 620 });
    /* the top floor of a bigger building steps back from the street behind a terrace */
    const outX = xs, outZ = zs, upper = S.walls && !isPart && !mh && form.shape === 'flat' && b.h > 14 && b.h < 90 && style < 6 && Math.abs(A) > 210 && n <= 14 && sd * 53 % 1 < .6 ? setBack(xs, zs, 2.3 + sd, sign) : null, roofTop = top; if (upper) { const q0 = S.base.length, keep = S.walls; S.walls = null; while (S.facade.length < S.base.length * 4) S.facade.push(0, 0, 0, 0); pushWalls(S, ...upper, top, top + 3.15, wc.clone().multiplyScalar(.93), top, sign, null, { i: -1 }); pushRoof(S, ...upper, top + 3.15, { shape: 'flat' }, b, rc, top, sign, cx, cz); for (let k = q0; k < S.base.length; k++) S.base[k] = gmin; while (S.facade.length < S.base.length * 4) S.facade.push(0, 0, 0, 0); S.walls = keep; }
    if (!opt.mid) { if (!isPart && form.shape === 'flat') { crown(S, xs, zs, top, wc, gmin, sign, style, sd, b.h, bottom); if (upper) { [xs, zs] = upper; edges(xs, zs, sign, (ax, az, bx, bz, nx, nz, L, tx, tz) => ledge(S, ax - nx * .2 - tx * .5, az - nz * .2 - tz * .5, bx - nx * .2 + tx * .5, bz - nz * .2 + tz * .5, nx, nz, .75, roofTop + 3.0, roofTop + 3.28, wc.clone().multiplyScalar(1.06), gmin, FIXTURE.MASONRY, true)); } const up = upper ? roofTop + 3.16 : top, occupied=plant(S, xs, zs, up, gmin, sd, Math.abs(A), b.h, style,detail); if (!mh && b.h > 2.8 && b.h < 70 && xs.length < 60) rooftop(S, xs, zs, up, gmin, owner.id % 100003, Math.abs(A), style === 6 ? 'home' : /^(apartments|residential|dormitory)$/.test(owner.k) || style === 5 ? 'flats' : 'work',occupied); } if (style === 5 && b.h < 60) balconies(S, outX, outZ, gmin, top, wc, sign, sd, bottom); if (!isPart && !mh && opt.pave && style < 6 && b.h > 6.4 && sd < .78 && !/^(hospital|clinic|police)$/.test(b.am || '')) veranda(S, outX, outZ, gmin, sign, sd, opt.pave, height, b.h > 17 || style < 2 || style > 3, sells); }
    { const kept = pack(style, wearOf(owner, style, owner.h, landOf(land, cx * 10, cz * 10)) * lookedAfter(tile.region, east, south)); while (S.style.length < S.base.length*2) S.style.push(kept, sd); for (const q of S.quiet || []) for (let k = 0; k < 4; k++) S.style[(q + k) * 2 + 1] = sd - 2; }   /* a number below zero: no shops in this wall (finish.js) */
    if (isPart) parts++;
  };
  for (const b of tile.buildings) {
    if (filter && !filter(b) || back.hidden?.has(b.p)) continue;
    if (b.parts && b.parts.length) { for (const q of b.parts) emit({ ...q, k: b.k, id: q.id }, q.p, { ...b, col: q.col || b.col, rc: q.rc || b.rc }, true); count++; }
    else { emit(b, b.p, b, false); count++; }
  }
  if (!count) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.nor, 3));
  g.setAttribute('aStyle', new THREE.Float32BufferAttribute(S.style, 2));
  g.setAttribute('aFacade',new THREE.Float32BufferAttribute(S.facade,4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(S.col, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(S.base, 1)); g.setIndex(S.idx);
  const detailGeometry=detail?.geometry()||null; return { geometry: g, shops: S.shops, count, parts, triangles: S.idx.length / 3, detailGeometry, detailStats:detail?.stats||null };
}

/* Pavement, seen from above: u is metres along the street and across it, so joints run with the kerb. Poured concrete, square flags or clay brick by district, with trenches filled in tar, sunk slabs and dirt in the joints. */
const FLAGS_GLSL = `
/* a slab breaks from edge to edge, in a line that wanders a little, and now and then forks. l: metres from its middle, id: which slab */
float broken(vec2 l, vec2 id, float often) {
  if (gh(id + 17.) > often) return 0.; float a = gh(id + 23.) * 3.1416, way = (gh(id + 29.) - .5) * .5, w = (gn(l * 3.3 + id * 7.) - .5) * .3 + (gn(l * 14. + id) - .5) * .06; vec2 n = vec2(cos(a), sin(a)); float s = dot(l, n) + way * .5 + w, d = abs(s);
  if (gh(id + 31.) > .5) { float b = a + .7 + .8 * gh(id + 37.); vec2 m = vec2(cos(b), sin(b)); d = min(d, max(abs(dot(l, m) + way * .3 + w * .8), s * 1.) + step(s, 0.)); }
  return 1. - smoothstep(.0025, .0075 + fwidth(l.x) * .8, d);
}
vec3 flags(vec2 u, vec2 wp, float far) {
  float k = gn(wp * .009 + 41.), fine = 1. - smoothstep(10., 38., far), mid = 1. - smoothstep(26., 90., far), mott = gn(wp * .37), px = max(fwidth(u.x), fwidth(u.y)) * .7; vec3 c;
  if (k < .42) { vec2 q = u / vec2(1.8, 1.7), e = (.5 - abs(fract(q) - .5)) * vec2(1.8, 1.7); float j = 1. - smoothstep(.008, .016 + px, min(e.x, e.y)), t = gh(floor(q)); c = vec3(.208, .203, .19) * (.9 + .13 * t * mid + .05 * gn(vec2(u.x * 46., u.y * 3.)) * fine); c *= 1. - .42 * j * mid; if (fine > 0.) c *= 1. - .5 * fine * broken((fract(q) - .5) * vec2(1.8, 1.7), floor(q), .22); }
  else if (k < .64) { vec2 q = u / .6; q.x += .5 * mod(floor(q.y), 2.); vec2 e = (.5 - abs(fract(q) - .5)) * .6; float j = 1. - smoothstep(.006, .013 + px, min(e.x, e.y)), t = gh(floor(q)); c = mix(vec3(.198, .192, .178), vec3(.212, .196, .17), gh(floor(q) + 7.)) * (.86 + .22 * t * mid); c *= 1. - .3 * step(.955, gh(floor(q) + 3.)) * mid; c *= 1. - .5 * j * mid; if (fine > 0.) c *= 1. - .5 * fine * broken((fract(q) - .5) * .6, floor(q), .09); }
  else { vec2 q = u / vec2(.22, .11); q.x += .5 * mod(floor(q.y), 2.); vec2 e = (.5 - abs(fract(q) - .5)) * vec2(.22, .11); float j = 1. - smoothstep(.004, .009 + px, min(e.x, e.y)), t = gh(floor(q)); c = mix(vec3(.2, .142, .112), vec3(.176, .15, .132), smoothstep(.35, .7, gn(wp * .06))) * (.86 + .3 * t * fine); c *= 1. - .42 * j * fine; c *= 1. - .3 * step(.62, gn(floor(q) * vec2(.22, .11) * 1.3 + 5.)) * step(.72, t) * fine; }
  float cell = floor(u.x / 7.), dug = step(.86, gh(vec2(cell, floor(k * 40.)))), a = fract(u.x / 7.) * 7. - 1. - 2. * gh(vec2(cell, 3.)), in_ = step(0., a) * step(a, 1.1 + 1.6 * gh(vec2(cell, 5.))); c = mix(c, vec3(.088, .088, .09) * (.85 + .3 * gn(wp * 6.)), dug * in_ * .86 * mid);
  c *= .9 + .2 * mott + .1 * (gh(floor(wp * 46.)) - .5) * fine; c *= 1. - .26 * smoothstep(.58, .8, gn(wp * .5 + 31.)) * mid; c *= 1. - .34 * step(.982, gh(floor(wp * 7.))) * (1. - smoothstep(5., 16., far));
  if (far < 160.) { vec3 t = cityAt(k < .64 ? 2. : 1., wp, k < .64 ? 2.3 : 1.5); float seen = 1. - smoothstep(45., 160., far); c *= mix(1., t.z, .85 * seen); bumpW += vec3(t.x, 0., t.y) * .55 * seen; } return c;
}`;
const GRAIN_GLSL = '\nuniform vec2 uOrg;\nfloat gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gh(i),gh(i+vec2(1.0,0.0)),f.x),mix(gh(i+vec2(0.0,1.0)),gh(i+vec2(1.0,1.0)),f.x),f.y);}\n/* the upright side of a bridge, a ramp or a cutting: poured concrete in panels with their joints, tie holes, rain marks under the edge and a dirty foot. rgb, and how upright it is in a */\nvec4 castWall(vec3 l,float y,float far){vec3 f=normalize(cross(dFdx(l),dFdy(l))+vec3(0.,1e-9,0.));float up=1.-smoothstep(.34,.52,abs(f.y));if(up<=0.)return vec4(0.);vec2 t=normalize(vec2(-f.z,f.x)+1e-5);if(abs(t.x)>abs(t.y)?t.x<0.:t.y<0.)t=-t;vec2 q=vec2(dot(l.xz,t),y),b=q/vec2(3.6,1.8),e=(.5-abs(fract(b)-.5))*vec2(3.6,1.8);float fine=1.-smoothstep(14.,60.,far),mid=1.-smoothstep(60.,240.,far);vec3 ct=far<240.?cityAt(2.,q,3.1):vec3(0.,0.,1.);vec3 c=vec3(.25,.243,.228)*mix(1.,ct.z,mid)*(.86+.2*gh(floor(b))*mid+.2*gn(q*.32)+.08*gn(q*3.1)*fine+.07*(gh(floor(q*70.))-.5)*fine);c*=1.-.42*mid*(1.-smoothstep(.012,.03+far*.0012,min(e.x,e.y)));vec2 h=abs(abs(fract(b)-.5)-.28)*vec2(3.6,1.8);c*=1.-.5*fine*(1.-smoothstep(.03,.045,length(h)));c*=1.-.26*mid*smoothstep(.56,.86,gn(vec2(q.x*1.7,q.y*.16)));return vec4(c,up);}' + FLAGS_GLSL;
export const uSoil = { value: new THREE.Vector3(0.6, 0.5, 0.38) };   // shared: the earth colour of the region (identity.js)
let _noLamps; const noLamps = () => { if (!_noLamps) { _noLamps = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); _noLamps.needsUpdate = true; } return _noLamps; };
/* One material recipe for terrain, roads and buildings: vertex colours, a dithered fade-in (no popping when a tile streams in), and for buildings the facade shader. */
/* lean the shading by the slope of rockUp (metres), from screen derivatives */
const rockNormal = `if (rockUp > 0.) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hx = dFdx(rockUp), hy = dFdy(rockUp); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 g = sign(dt) * (hx * r1 + hy * r2); normal = normalize(abs(dt) * normal - g * .8); }\n`;
export function tileMaterial({ windows = false, side = THREE.FrontSide, rough = 0.92, polygonOffset = 0, pit = null, org = null, hole = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0.02, side });
  if (polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -polygonOffset; m.polygonOffsetUnits = -polygonOffset; }
  const road = !!polygonOffset;
  if (road) m.defines = { CAPE_ROAD: 1 };
  const u = { uGrain:{ value:grain() }, uGround: { value: noLamps() }, uFade: { value: 0 }, uDetail: { value: 0 }, uNight: { value: 0 }, uPhoto: PHOTO_SURFACE, ...(windows ? {uWindowOptics:WINDOW_OPTICS} : {}), uLamp: { value: noLamps() }, uSoil, ...GROUND, ...WET, ...(windows ? CRACKS : {}) }; m.userData.u = u;
  if (pit) Object.assign(u, pit); if (hole) Object.assign(u, hole);
  if (org) Object.assign(u, org);   // terrain only: shared uOrg (floating origin) so the world-space grain stays put when the world rebases
  m.customProgramCacheKey = () => (windows ? 'geo-tile-windows-16' : road ? 'geo-road-10' : 'geo-tile-8') + (pit ? '-pit' : '') + (hole ? '-hole' : '') + (org ? '-grain' : '');   // the closure differs but its source text does not, so say so explicitly
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBase;\nvarying vec3 vWP;\nvarying vec3 vWN;\nvarying float vBase;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.0)).xyz; vWN=normalize(mat3(modelMatrix)*normal); vBase=aBase;');
    const pitCode = pit ? 'vec2 pd=vWP.xz-uPit.xy; float pc=cos(uPitYaw), ps=sin(uPitYaw); vec2 pl=vec2(pd.x*pc-pd.y*ps, pd.x*ps+pd.y*pc); if(abs(pl.x)<uPit.z && abs(pl.y)<uPit.w) discard;\n' : hole ? 'vec2 hd=vWP.xz-uHole.xy; float hc=cos(uHoleYaw), hs=sin(uHoleYaw); if(uHole.z>0. && vWP.y>uHoleY.x && vWP.y<uHoleY.y && abs(hd.x*hc-hd.y*hs)<uHole.z && abs(hd.x*hs+hd.y*hc)<uHole.w) discard;\n' : '';
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWet; uniform float uRain; uniform float uClock; uniform float uPud; uniform float uFade; uniform float uDetail; uniform float uNight; uniform float uPhoto; uniform sampler2D uLamp; uniform sampler2D uGround; uniform vec3 uSoil;' + (pit ? '\nuniform vec4 uPit; uniform float uPitYaw;' : '') + (hole ? '\nuniform vec4 uHole; uniform float uHoleYaw; uniform vec2 uHoleY;' : '') + FIELD_GLSL + (windows ? CRACK_GLSL : '') + CITY_GLSL + (windows || road ? FIXTURE_GLSL : '') + (windows ? '\nuniform float uWindowOptics;\n' + GLASS_OPTICS_GLSL + NIGHT_OCCUPANCY_GLSL : '') + (org ? GRAIN_GLSL + SURFACE_GLSL : road ? GRAIN_GLSL + ROAD_GLSL : GRAIN_GLSL) + '\nvarying vec3 vWP; varying vec3 vWN; varying float vBase;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + pitCode + 'if(uFade<0.999){ float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))); if(d>uFade) discard; }\nfloat wetPool=0., wetFilm=0., rockUp=0.;\nfloat winLit=0.0, glz=0., glzMetal=0., wetSand=0.; float fixR=.8,fixM=0.,fixK=0.; vec3 fixFace=vec3(0.,1.,0.); vec3 winTint=vec3(1.,.78,.45);' + (windows ? '\nfloat paneMask=0.,paneSky=1.,paneR=.13,paneF0=.04; vec3 paneRoom=vec3(0.);' : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += winLit*winTint*.95;\n{ vec3 lampLight = uNight > .01 ? texture2D(uLamp, vLocal.xz / 1000.).rgb : vec3(0.); lampLight.rg *= mix(vec2(.22), vec2(1.), smoothstep(.12, .62, lampLight.rg)); totalEmissiveRadiance += (diffuseColor.rgb + .012) * (vec3(1., .74, .47) * lampLight.r + vec3(.86, .93, 1.) * lampLight.g' + (windows ? '' : ' + vec3(1., .76, .48) * lampLight.b * .8') + ') * 1.0 * uNight * ' + (windows ? 'exp(-max(0., vWP.y - vBase) * .2)' : '(.6 - .3 * wetFilm - .15 * wetPool)') + '; }');
    const extra = windows ? 'varying vec4 vFacade; flat varying vec2 vStyle;' : road ? 'varying vec3 vRoad;' : '';
    const attr = windows ? 'attribute vec4 aFacade; attribute vec2 aStyle;' : road ? 'attribute vec3 aRoad;' : '';
    const assign = windows ? 'vFacade=aFacade; vStyle=aStyle;' : road ? 'vRoad=aRoad;' : '';
    const vary = 'varying vec3 vLocal;'+extra+'\n';
    sh.vertexShader = attr+vary+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal=position;'+assign);
    sh.fragmentShader = 'uniform sampler2D uGrain;'+vary+sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+(org ? '' : windows ? facadeFinish : groundFinish));
    if (windows) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,mix(.07,.18,uPhoto),glz),fixR,fixK); roughnessFactor=mix(roughnessFactor,paneR,paneMask);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(max(metalnessFactor,glzMetal*(1.-uPhoto)),fixM,fixK);');
    if (road) sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n'+wetEdge);
    if (windows) sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(paneF0),paneMask); material.specularColorBlended=mix(material.specularColorBlended,vec3(paneF0),paneMask);').replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,paneRoom+reflectedLight.directSpecular+reflectedLight.indirectSpecular*paneSky,paneMask);\n#include <opaque_fragment>');
    if (road) { Object.assign(sh.uniforms, { uCarHi: CAR.uCarHi, uCarLo: CAR.uCarLo }); sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uCarHi,uCarLo; float tarGloss=0.;').replace('#include <opaque_fragment>','if(vRoad.z<.5){ vec3 tv=normalize(vWP-cameraPosition),tn=inverseTransformDirection(normal,viewMatrix),tr=reflect(tv,tn); float tf=pow(1.-clamp(-dot(tv,tn),0.,1.),5.); vec3 ts=mix(uCarLo,uCarHi,pow(clamp(tr.y,0.,1.),.55)); ts=mix(ts,vec3(dot(ts,vec3(.3,.55,.15))),.55); outgoingLight+=ts*(tf*(.07+.45*tarGloss)+tarGloss*.012); }\n#include <opaque_fragment>'); }
    if (road) sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,fixR,fixK)-tarGloss*.42; if(vRoad.z>6.5&&uWet>.01){diffuseColor.rgb*=1.-.14*uWet;roughnessFactor*=1.-.15*uWet;}').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,fixM,fixK);');
    if (org) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 gp = vWP.xz + uOrg; vec3 raw = diffuseColor.rgb; float low = 1. - smoothstep(1.6, 2.8, vWP.y), sandy = smoothstep(mix(.45, .24, low), mix(.6, .36, low), raw.r) * smoothstep(mix(.12, .06, low), mix(.24, .14, low), raw.r - raw.b), n = gn(gp * 1.7) * 0.45 + gn(gp * 0.43) * 0.35 + gn(gp * 0.11) * 0.45; diffuseColor.rgb *= 0.84 + 0.3 * n;
        // Bare earth breaks through the grass in patches, with pebbles and dead stalks up close.
        float greenish = smoothstep(-.02, .05, diffuseColor.g - diffuseColor.r * .93), far = length(cameraPosition - vWP), near = 1. - smoothstep(14., 70., far);
        float patchy = smoothstep(.54, .74, gn(gp * .071) * .55 + gn(gp * .31 + 9.) * .45); vec3 soil = uSoil * uSoil * (.55 + .7 * gn(gp * 2.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, soil, patchy * greenish * .62);
        float peb = smoothstep(.5, .9, gn(gp * 13.) * gn(gp * 5.3 + 3.) * 1.7), gritty = 1. - smoothstep(4., 18., far); diffuseColor.rgb *= 1. + near * (.16 * peb + .22 * (gn(gp * 3.1) - .5)) + gritty * .3 * (gh(floor(gp * 90.)) * .6 + gh(floor(gp * 37.)) * .4 - .5); diffuseColor.rgb = mix(diffuseColor.rgb, uSoil * .8, near * greenish * .16 * smoothstep(.42, .95, gn(gp * vec2(31., 13.)) * gn(gp * 5.) * 1.6));
        // Beach: fine grain, wind ripples and trodden hollows above the tide, dark firm sand below it.
        if (sandy > 0.) { float fine = 1. - smoothstep(3., 22., far), dent = gn(gp * 2.1 + gn(gp * .7) * 2.), rip = sin((gp.x * .8 + gp.y * .6) * 21. + gn(gp * .9) * 9.), tide = 1. - smoothstep(.55, 1.35, vWP.y + (gn(gp * .13) - .5) * .7);
          vec3 sd = raw * (.86 + .16 * gn(gp * .19) + .08 * gn(gp * 1.1)) * (1. + fine * (.16 * (gh(floor(gp * 150.)) - .5) + .05 * rip * (1. - tide)) - near * .12 * smoothstep(.55, .85, dent) * (1. - tide)); sd *= mix(vec3(1.), vec3(.60, .55, .50), tide); wetSand = sandy * (1. - smoothstep(.25, 1.05, vWP.y + (gn(gp * .13) - .5) * .7));
          diffuseColor.rgb = mix(diffuseColor.rgb, sd, sandy); rockUp = sandy * near * (1. - tide) * (dent * .05 + rip * .004 * fine); }
        // City ground: concrete pavers and tar where the map is built up solid, worn earth along the edges. The surface raster (surface.js) says where.
        vec3 gr = texture2D(uGround, (vLocal.xz + (vec2(gn(gp * .9), gn(gp * .9 + 7.)) - .5) * 1.6) / 1000.).rgb; float lay = texture2D(uGround, vLocal.xz / 1000.).r, soft = clamp(fwidth(lay), .012, .08); gr.r = lay; float hard = smoothstep(.5 - soft, .5 + soft, lay), worn = smoothstep(.12, .5, gr.g) * (1. - hard);
        if (hard > 0.) {
          // Four finishes, one to a block (surface.js says which): rolled tar with mends and cracks, poured concrete in bays, small brick, and swept gravel.
          vec2 at2 = vLocal.xz * .5, mid2 = floor(at2), fr = at2 - mid2 - .5; float votes[5] = float[5](0., 0., 0., 0., 0.), walkW = 0., code = 160., top = 0.;
          // the raster is in squares of two metres: the nine squares round a spot vote, so that one paving meets the next along a soft line and never in a staircase
          for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 o = vec2(float(i), float(j)); vec2 w1 = vec2(i == 0 ? .75 - fr.x * fr.x : .5 * (.5 + o.x * fr.x) * (.5 + o.x * fr.x), j == 0 ? .75 - fr.y * fr.y : .5 * (.5 + o.y * fr.y) * (.5 + o.y * fr.y)); float w = w1.x * w1.y, c = texelFetch(uGround, clamp(ivec2(mid2 + o), ivec2(0), textureSize(uGround, 0) - 1), 0).a * 255.;
            if (c > 150.) { walkW += w; if (w > top) { top = w; code = c; } } else if(c<60.) votes[int(clamp(floor(c / 12. + .5), 0., 4.))] += w; }
          float laid = 0., most = .001; for (int i = 1; i < 5; i++) if (votes[i] > most) { most = votes[i]; laid = float(i); }
          float pick = laid < .5 || laid > 4.5 ? .5 : laid < 1.5 ? .2 : laid < 2.5 ? .5 : laid < 3.5 ? .7 : .9, fine = 1. - smoothstep(9., 34., far), mott = gn(gp * .37), grit = gh(floor(gp * 46.)) - .5;
          vec3 tar = vec3(.098, .098, .1) * (.84 + .34 * mott + .12 * gn(gp * 5.) + .34 * grit * fine); float mend = step(.94, gh(floor(gp / vec2(3.1, 2.3)) + 9.)) * (1. - smoothstep(30., 110., far)); tar *= 1. - .2 * mend; { float cw = gn(gp * .55 + 2.) + .24 * gn(gp * 3.7) + .1 * gn(gp * 13.), cd = abs(cw - .66) * (fwidth(gp.x) + fwidth(gp.y)) / max(fwidth(cw), 1e-4); tar *= 1. - .34 * fine * (1. - smoothstep(.006, .022, cd)) * step(.58, gn(gp * .13 + 11.)) * smoothstep(.36, .5, gn(gp * 1.1 + 21.)); }
          vec2 by = gp / 3.2, bf = abs(fract(by) - .5); vec3 con = vec3(.2, .194, .18) * (.86 + .12 * gh(floor(by)) + .16 * mott + .05 * gn(gp * 9.) + .1 * grit * fine); con *= 1. - .34 * smoothstep(.487, .497, max(bf.x, bf.y)) * (1. - smoothstep(20., 70., far));
          vec2 bq = gp * vec2(4.4, 8.8); bq.x += .5 * mod(floor(bq.y), 2.); vec2 be = abs(fract(bq) - .5); vec3 brk = mix(vec3(.225, .135, .098), vec3(.175, .118, .092), mott) * (.86 + .3 * (gh(floor(bq)) - .3) * fine); brk *= 1. - .38 * smoothstep(.4, .48, max(be.x, be.y * .94)) * (1. - smoothstep(5., 20., far));
          vec3 grv = mix(uSoil * uSoil * 1.15, vec3(.17, .158, .138), .6) * (.82 + .3 * mott + .5 * grit * fine);
          vec3 slab = pick < .36 ? tar : pick < .66 ? con : pick < .84 ? brk : grv; slab *= 1. - .22 * smoothstep(.6, .78, gn(gp * .55 + 31.)) * (1. - smoothstep(25., 90., far));
          slab = mix(slab, tar, smoothstep(.08, .18, gr.b));   // what shows between two pieces of road is road
          // the pavement itself: the same paving as the strip along the kerb, laid along the street it belongs to (the angle is in the alpha of the raster)
          float edge2 = clamp(fwidth(walkW), .01, .08), walk = smoothstep(.5 - edge2, .5 + edge2, walkW); if (walk > 0.) { float th = (max(code, 160.) - 160.) / 94. * 1.5707963; vec2 h = vec2(cos(th), sin(th)); slab = mix(slab, flags(vec2(dot(vLocal.xz, h), dot(vLocal.xz, vec2(-h.y, h.x))), gp, far), walk); }
          if (gr.b > .3) { vec2 bay = abs(fract(gp / 7.5) - .5); float seam = smoothstep(.489, .497, max(bay.x, bay.y)) * (1. - smoothstep(60., 220., far)); vec3 conc = vec3(.29, .285, .27) * (.88 + .16 * gh(floor(gp / 7.5)) + .12 * gn(gp * .8) + .05 * gn(gp * 9.)); conc *= 1. - .45 * seam; conc *= 1. - .42 * smoothstep(.66, .82, gn(gp * .16 + 3.)) * gn(gp * 1.7); slab = mix(slab, conc, smoothstep(.3, .6, gr.b)); }
          // where paving ends it ends in a row of set stones, on the ground just as in life
          float rim = (1. - smoothstep(.7, .74, lay)) * (1. - smoothstep(.02, .06, gr.b)) * (1. - smoothstep(25., 60., far)); if (rim > 0.) { vec2 e = vec2(texture2D(uGround, (vLocal.xz + vec2(.5, 0.)) / 1000.).r - texture2D(uGround, (vLocal.xz - vec2(.5, 0.)) / 1000.).r, texture2D(uGround, (vLocal.xz + vec2(0., .5)) / 1000.).r - texture2D(uGround, (vLocal.xz - vec2(0., .5)) / 1000.).r); rim *= 1. - smoothstep(.13, .15 + fwidth(gp.x) * .5, (lay - .5) / max(length(e), .05)); vec2 along = normalize(vec2(-e.y, e.x) + 1e-5); e = abs(along.x) > abs(along.y) ? vec2(1., 0.) : vec2(0., 1.);
            float run = dot(gp, e) * 2.6, jt = smoothstep(.44, .49, abs(fract(run) - .5)); slab = mix(slab, vec3(.27, .262, .24) * (.84 + .22 * gh(vec2(floor(run), 3.)) + .1 * gn(gp * 7.)) * (1. - .5 * jt * fine), rim); }
          if (walk < .99 && far < 220.) { float seen = (1. - smoothstep(60., 220., far)) * (1. - walk); vec3 t; if (pick < .36 && gr.b < .3) { vec2 tp = gp / 2.1; vec3 tc = textureGrad(uSurfC, vec3(tp, 4.), dFdx(gp) / 2.1, dFdy(gp) / 2.1).rgb; t = vec3(textureGrad(uSurfR, vec3(tp, 4.), dFdx(gp) / 2.1, dFdy(gp) / 2.1).rg * vec2(2., -2.) + vec2(-1., 1.), clamp(lum(tc) / .07, .4, 2.)); } else t = cityAt(pick < .66 || pick > .84 || gr.b > .3 ? 2. : 1., gp, 2.7); slab *= mix(1., t.z, .8 * seen); bumpW += vec3(t.x, 0., t.y) * .5 * seen * hard; }
          { vec4 cw = castWall(vLocal, vWP.y, far); slab = mix(slab, cw.rgb, cw.a); }
          diffuseColor.rgb = mix(diffuseColor.rgb, slab, hard); }
        diffuseColor.rgb = mix(diffuseColor.rgb, uSoil * uSoil * (.7 + .6 * gn(gp * 1.9)), worn * .55 * step(.02, uSoil.r));
        // The mapped colour says what grows here; the textures say what it looks like. Towns, paving and beaches keep their own finish.
        gX = dFdx(vWP); gY = dFdy(vWP); awayG = far; float wild = (1. - hard) * (1. - sandy); if (wild > .004) diffuseColor.rgb = dress(vec3(gp.x, vWP.y, gp.y), normalize(vWN), diffuseColor.rgb, wild);
        // Explicit mapped grass marker in otherwise-unused ground finish code.
        // The exact cell (not interpolated code) prevents paving from inheriting turf.
        float landCode=texelFetch(uGround,clamp(ivec2(floor(vLocal.xz*.5)),ivec2(0),textureSize(uGround,0)-1),0).a*255.;
        float turfMask=(1.-smoothstep(9.,35.,far))*(1.-hard)*(1.-worn)*smoothstep(.68,.94,vWN.y);
        if(abs(landCode-64.)<.5&&turfMask>.004){vec3 turf=textureGrad(uTurf,gp/.64,gX.xz/.64,gY.xz/.64).rgb;diffuseColor.rgb*=mix(vec3(1.),vec3(.9,1.02,.91)*(.23+1.18*turf.r),turfMask);bumpW+=vec3(turf.g*2.-1.,0.,turf.b*2.-1.)*.68*turfMask;}

      }`);
    // rain: buildings only darken; ground and roads carry water (grass and bare earth soak most of it up)
    const hard = windows ? '0.' : road ? 'step(vRoad.z,6.5)' : 'mix(.22, 1., smoothstep(.42, .58, texture2D(uGround, vLocal.xz / 1000.).r))';
    sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (org ? 'roughnessFactor = mix(roughnessFactor, .16, wetSand);\n' : '') + wetSurface.replaceAll('WETHARD', hard) + (road ? leftWater : '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (windows ? rockNormal + BUMP : org ? rockNormal + BUMP : road ? 'if(vRoad.z>6.5)normal=normalize((viewMatrix*vec4(fixFace,0.)).xyz);\nbumpW *= 1. - wetPool;\n' + BUMP : '') + (windows ? '' : wetNormal)).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (windows ? '' : wetLamps) + (org ? '\ntotalEmissiveRadiance += (diffuseColor.rgb * 2.2 + .05) * mountainLights(vec3(vWP.x + uOrg.x, vWP.y, vWP.z + uOrg.y), normalize(vWN), uNight);' : ''));
    // what mirrors says so in the alpha of the picture: puddles most, wet tar well, and tar at night a little, as if the street had been hosed down for a film (src/core/mirrorpass.js)
    if (road || org) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n{ float hardM = ' + hard + '; gl_FragColor.a = 1. - clamp(max(max(wetPool * .96, wetFilm * .62), .34 * uNight * max(0., hardM * 1.282 - .282) * smoothstep(.72, .97, vWN.y))' + (road ? ' + uPud * step(vRoad.z, .5) * step(vWP.y, cameraPosition.y) * (.13 + .5 * tarGloss)' : '') + ', 0., 1.); }');
    sh.fragmentShader = gateSun(sh.fragmentShader, 'vec3(vWP.x + uOrg.x, vWP.y, vWP.z + uOrg.y)');
  };
  return m;
}
export const fadeIn = (mats, dt, speed = 1.6) => { let done = true; for (const m of mats) { const f = m.userData.u.uFade; if (f.value < 1) { f.value = Math.min(1, f.value + dt * speed); done = false; } } return done; };

/* Footprints in region metres for collision. Spatial hash of 64 m cells; add/remove per tile. */
/* what is never drawn (a sliver, a slab lower than a step) or hangs over your head (a bridge between two towers, a canopy) may not stop anybody at street level */
export function unseen(b) { if (b.solids || b.k === 'icon') return false; if (b.parts?.length) return !b.parts.some(q => (q.mh || 0) < 2.2 && q.h > .8); if ((b.mh || 0) >= 2.2) return true; let A = 0; const p = b.p; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; A += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(A / 200) < (b.post ? .05 : 4) || b.h < .8; }
export class BuildingIndex {
  constructor() { this.cells = new Map(); this.byTile = new Map(); this.byId = new Map(); }
  addTile(tk, tile, ox, oz) {
    const list = [];
    for (const b of tile.buildings) {
     if (unseen(b)) continue;
     for (const ring of b.solids || [b.p]) {
      const pts = ring.map((v, i) => v / 10 + (i % 2 ? oz : ox)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
      const rec = { id: b.id, pts, b, x0, x1, z0, z1, tile: tk, top: b.top ?? Infinity }; list.push(rec); if (!this.byId.has(b.id)) this.byId.set(b.id, rec);
      for (let cx = Math.floor(x0 / 64); cx <= Math.floor(x1 / 64); cx++) for (let cz = Math.floor(z0 / 64); cz <= Math.floor(z1 / 64); cz++) { const k = cx + ',' + cz; let c = this.cells.get(k); if (!c) this.cells.set(k, c = new Set()); c.add(rec); }
     }
    }
    this.byTile.set(tk, list);
  }
  removeTile(tk) {
    for (const rec of this.byTile.get(tk) || []) { this.byId.delete(rec.id); for (let cx = Math.floor(rec.x0 / 64); cx <= Math.floor(rec.x1 / 64); cx++) for (let cz = Math.floor(rec.z0 / 64); cz <= Math.floor(rec.z1 / 64); cz++) { const c = this.cells.get(cx + ',' + cz); if (c) { c.delete(rec); if (!c.size) this.cells.delete(cx + ',' + cz); } } }
    this.byTile.delete(tk);
  }
  near(x, z, r = 0) { const out = new Set(); for (let cx = Math.floor((x - r) / 64); cx <= Math.floor((x + r) / 64); cx++) for (let cz = Math.floor((z - r) / 64); cz <= Math.floor((z + r) / 64); cz++) { const c = this.cells.get(cx + ',' + cz); if (c) for (const rec of c) out.add(rec); } return out; }
  /* Push a circle (x,z,rad) out of any footprint. Returns the corrected position and whether it moved. `skip` ignores one building (the one being entered). */
  resolve(x, z, rad, skip, y = -Infinity) {   // `y`: how high you are; on a deck you are above the roof of what stands under it
    let moved = false;
    for (const rec of this.near(x, z, rad + 2)) {
      if (rec.ghost || rec.id === skip || y > rec.top || y > rec.low || x < rec.x0 - rad || x > rec.x1 + rad || z < rec.z0 - rad || z > rec.z1 + rad) continue;
      const p = rec.pts; let inside = false, bestD = 1e9, bx = 0, bz = 0;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
        const dx = xj - xi, dz = zj - zi, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L2)), px = xi + dx * t, pz = zi + dz * t, d = Math.hypot(x - px, z - pz);
        if (d < bestD) { bestD = d; bx = px; bz = pz; }
      }
      if (inside || bestD < rad) { const d = bestD || 1e-3, nx = (x - bx) / d, nz = (z - bz) / d, push = inside ? bestD + rad : rad - bestD; x += (inside ? -nx : nx) * push; z += (inside ? -nz : nz) * push; moved = true; }
    }
    return { x, z, moved };
  }
  inside(x, z) { for (const rec of this.near(x, z)) { if (x < rec.x0 || x > rec.x1 || z < rec.z0 || z > rec.z1) continue; const p = rec.pts; let ins = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) ins = !ins; } if (ins) return rec; } return null; }
}

/* Overhead sign gantries over one-way motorway carriageways: [x, y, z, yaw (direction of travel), half carriageway width, label]. About one per 650 m of each way, never on bridges or decks.
   Every leg stands clear of every lane, and nothing hangs in a road above. Where a slip road or the other carriageway takes one side, the sign is held out on one leg from the other: the last value is 0 for both legs, -1 or 1 for the side it stands on. */
export function gantries(tile,height){const g=gantrySteps(tile,height);let r;while(!(r=g.next()).done){}return r.value;}
export function* gantrySteps(tile, height) {
  const eligible=tile.roads.filter(r=>/^(motorway|trunk)$/.test(r.c)&&r.oneway==='yes'&&r.tunnel!=='yes'&&!(r.bridge&&r.bridge!=='no')&&!r.deck&&r.p.length>=4);
  if(!eligible.length)return [];
  const out = [], ix = yield* roadIndexSteps(tile, height);let work=0;
  for (const r of eligible) {
    if(++work%24===0)yield;
    const hw = carriageWidth(r) / 2, label = (r.ref || r.name || '').split(';')[0].slice(0, 9) || 'Exit'; let acc = 120 + hash(r.id) * 500;
    for (let i = 0; i < r.p.length - 2; i += 2) {
      const ax = r.p[i] / 10, az = r.p[i + 1] / 10, bx = r.p[i + 2] / 10, bz = r.p[i + 3] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 2) continue;
      for (; acc < L; acc += 650) { const x = ax + (bx - ax) * acc / L, z = az + (bz - az) * acc / L; 
        for (const shift of [0, 24, -24, 48, -48, 80]) { const u = acc + shift; if (u < 4 || u > L - 4) continue; const px = ax + (bx - ax) * u / L, pz = az + (bz - az) * u / L; if (px < 14 || px > 986 || pz < 14 || pz > 986) continue; const y = height(px, pz), ux = (bx - ax) / L, uz = (bz - az) / L, span = hw + 1.3, at = s => [px + uz * span * s, pz - ux * span * s], good = s => { const [q, w] = at(s); return !ix.cover(q, w, .55) && !ix.coverSame(q, w, .55, null, 0, y) && Math.abs(height(q, w) - y) < 1.5; }, a = good(-1), b = good(1); if (!a && !b) continue;
          if ([-1, -.5, 0, .5, 1].some(s => { const [q, w] = at(s); return ix.between(q, w, 1, y + 1.5, y + 10.5); })) continue; if (out.some(g => Math.hypot(g[0] - px, g[2] - pz) < 60 && g[5] === label && Math.cos(g[3] - Math.atan2(ux, uz)) > .8)) break;
          out.push([px, y, pz, Math.atan2(ux, uz), hw, label, a && b ? 0 : a ? -1 : 1]); break; } }
      acc -= L;
    }
  }
  return out.slice(0, 24);
}

/* Street furniture and trees for the near ring: lamp posts along roads with a pavement, trees in parks. Deterministic from OSM ids. */
// A named, explicitly lit multi-lane service road is a public-map road
// corridor (ports, industrial access), not a parking aisle or driveway.
export function streetPropRoad(r){return !!CLASSES[r.c]?.car&&r.c!=='track'&&(r.c!=='service'||typeof r.name==='string'&&r.name.trim()&&r.lit==='yes'&&Number(r.lanes)>=2&&!/^(driveway|parking_aisle|alley|drive-through)$/.test(r.service||''));}
export function streetProps(...args) { const g=streetPropSteps(...args);let r;while(!(r=g.next()).done){}return r.value; }
export function* streetPropSteps(tile, height, roadsOk, vegOk = null, postOk = null, over = null, publishLamps = null) {
  const lamps = [], trees = [], ix = yield* roadIndexSteps(tile, height);let work=0;
  for (const r of tile.roads) {
    if(++work%24===0)yield;
    if (!roadsOk(r) || r.p.length < 4) continue;
    if (r.tunnel === 'yes' || r.tunnel === 'building_passage' || (r.bridge && r.bridge !== 'no' && !r.deck) || r.dirt || (tile.country && !tile.town && !/^(motorway|trunk)$/.test(r.c))) continue; const kind = lampKind(r.c), wide = kind === 1 && !/yes/.test(r.oneway || ''), deck = r.deck ? deckVerts(r) : null; let acc = hash(r.id) * 24, side = hash(r.id * 3) > 0.5 ? 1 : -1;
    for (let i = 0; i < r.p.length - 2; i += 2) {
      if(++work%24===0)yield;
      const ax = r.p[i] / 10, az = r.p[i + 1] / 10, bx = r.p[i + 2] / 10, bz = r.p[i + 3] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, gap = LAMPS[kind].gap;
      const off = carriageWidth(r) / 2 + (deck ? .25 : kind === 2 ? 1.7 : 1.35);     // at the back of the kerb or on the parapet, never on the carriageway, whatever the road's width
      let d = acc; for (; d < L; d += gap) { if(++work%24===0)yield; if (wide) side = -side; const u = d / L, x = ax + (bx - ax) * u + nx * off * side, z = az + (bz - az) * u + nz * off * side; const y = deck ? deck[i / 2] * (1 - u) + deck[i / 2 + 1] * u : height(x, z);
        // The whole pole footprint must be outside every occupied carriageway at
        // its actual height (including its own road and nearby parallel decks).
        // A seam halo is reserved for adjacent tile roads that are not yet indexed;
        // keep the lamps back rather than placing a post through an unseen lane.
        const seam = 12, size = tile.size || 1000, lyr = Number(r.layer) || (deck ? 1 : 0);
        if (x < seam || z < seam || x > size - seam || z > size - seam ||
            ix.coverSame(x,z,deck ? .15 : .50,null,lyr,y) || (!deck && ix.cover(x,z,.4)) ||
            (!deck && postOk && !postOk(x, z))) continue;
        // No pole, on the ground or on a ramp, may pass through a road above it.
        if ([2,4,6,8,10,12,14].some(dy => dy < LAMPS[kind].head + 1.5 && ix.coverSame(x,z,1.1,null,lyr,y+dy)) || over?.(x, z, y, LAMPS[kind].head + 1.5)) continue;   // `over` knows footbridges too
        lamps.push([x,y,z,Math.atan2(-nx * side, -nz * side),kind,deck ? 1 : 0]); }
      acc = d - L;
    }
  }
  // Road positions and actual deck clearance are now complete. Publish
  // street illumination before unrelated park/tree generation.
  const posts=lamps.slice(0,1400);if(publishLamps)yield* publishLamps(posts);
  for (const a of tile.areas || []) {
    if (a.k !== 'park' && a.k !== 'wood') continue;
    const p = a.p.map(v => v / 10); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    const step = a.k === 'wood' ? 7 : 11; let seed = a.id;
    for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
      if(++work%24===0)yield;
      seed = (seed * 1103515245 + 12345) >>> 0; const jx = x + ((seed >>> 8) % 100) / 100 * step, jz = z + ((seed >>> 16) % 100) / 100 * step;
      let ins = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > jz) !== (p[j + 1] > jz) && jx < (p[j] - p[i]) * (jz - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) ins = !ins;
      if (ins && jx>=0 && jz>=0 && jx<(tile.size||1000) && jz<(tile.size||1000) && trees.length < 900 && (!vegOk || vegOk(jx, jz, 1.2))) trees.push([jx, height(jx, jz), jz, 0.8 + ((seed >>> 4) % 60) / 100]);
    }
  }
  return { lamps: posts, trees };
}
