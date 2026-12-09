// District generators: pure functions (no three.js) that turn a handful of authored parameters into lists of boxes in FIRST LIGHT's format.
// A box is {x, y, z, w, h, d, mat, solid}: centre x/z, BOTTOM y, size w/h/d, a material name from flmaterials.js, and whether it blocks movement.
// An editable entity (district.building, district.road, ...) stores only the few parameters; its facade, windows, sills, balconies and roof equipment are
// derived here and drawn by boxbatch.js as instanced groups, so thousands of details never count against the entity limit and never get saved.
import { mulberry32 } from './util.js';
import { buildRoom, wallBoxes } from './prefabs/room.js';

export class BoxSet {
  constructor() { this.list = []; }
  add(x, y, z, w, h, d, mat, solid = false) { this.list.push({ x, y, z, w, h, d, mat, solid }); return this; }
  get length() { return this.list.length; }
}
export const rng = seed => mulberry32((seed | 0) + 0x9e3779b9 | 0);
export const WALLS = ['stucco1', 'stucco2', 'stucco3', 'brick'];

// ---- a street-front building: a wall block, cornice, rooftop box, window rhythm, sills, balconies, side windows and floor lines; optional skyline tower above ----
// front = +1 faces +z, -1 faces -z. All coordinates are local to the building centre; y = 0 is the ground.
export function genBuilding({ w, d, h, front = 1, wall = 'stucco1', sky = 0, seed = 1 }) {
  const S = new BoxSet(), rand = rng(seed);
  S.add(0, 0, 0, w, h, d, wall, true);
  S.add(0, h, 0, w + .45, .27, d + .45, 'concrete'); S.add(0, h + .27, 0, w + .35, .14, d + .35, 'dark'); S.add(.18 * w, h + .41, -.12 * d, w * .29, .65, d * .25, 'concrete');
  const floors = Math.max(1, Math.round(h / 3.1)), fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const fy = .8 + f * fh;
    for (let j = 0; j < Math.floor(w / 2.8); j++) {
      const x = -w / 2 + 1.45 + j * 2.8, z = front * (d / 2 + .055);
      S.add(x, fy, z, 1.65, 1.45, .12, 'dark'); S.add(x, fy + .08, z + front * .075, 1.48, 1.28, .035, rand() < .17 ? 'windowlit' : 'window');
      S.add(x, fy + .08, z + front * .09, .055, 1.28, .045, 'metal'); S.add(x, fy - .08, z + front * .1, 1.92, .1, .22, 'concrete');
      if (f > 0 && j % 3 === 1 && rand() > .4) { S.add(x, fy - .28, z + front * .42, 2.0, .17, .82, 'concrete'); S.add(x, fy - .05, z + front * .82, 1.95, .72, .045, 'rail'); }
    }
    for (let j = 0; j < Math.floor(d / 3); j++) { const z = -d / 2 + 1.5 + j * 3; for (const s of [-1, 1]) { S.add(s * (w / 2 + .04), fy, z, .09, 1.35, 1.55, 'dark'); S.add(s * (w / 2 + .10), fy + .07, z, .025, 1.21, 1.41, 'window'); } }
  }
  for (let f = 0; f < floors; f++) S.add(0, f * fh + .05, 0, w + .12, .12, d + .1, 'concrete');
  if (sky > 0) {   // taller skyline block set back on the roof, lit windows on its long faces
    const tw = w * .76, td = d * .76, y0 = h + .45;
    S.add(0, y0, 0, tw, sky * 3.1, td, rand() < .5 ? 'stucco2' : 'concrete', true);
    for (let f = 0; f < sky; f++) for (let j = 0; j < Math.floor(tw / 2.6); j++) for (const side of [-1, 1]) S.add(-tw / 2 + 1.4 + j * 2.6, y0 + f * 3.1 + .65, side * (td / 2 + .05), 1.85, 1.75, .08, rand() < .53 ? 'windowlit' : 'window');
    S.add(0, y0 + sky * 3.1, 0, tw + .35, .32, td + .35, 'dark');
  }
  return S;
}

// ---- a straight road along local X: asphalt, two pavements and kerbs, edge lines, dashed centre line. `gaps` are positions along the road where the dashes stop (junctions) ----
export function genRoad({ length, width = 8.4, dashed = true, pavement = true, gaps = [] }) {
  const S = new BoxSet(), L = length, hw = width / 2;
  S.add(0, 0, 0, L, .055, width, 'asphalt');
  if (pavement) for (const s of [-1, 1]) { S.add(0, 0, s * (hw + 1.1 + .0), L, .13, 2.2, 'paving'); S.add(0, 0, s * (hw + .05), L, .17, .15, 'curb'); S.add(0, .064, s * (hw - .3), L, .014, .075, 'paint'); }
  if (dashed) for (let x = -L / 2 + 5; x < L / 2 - 1; x += 9) if (!gaps.some(g => Math.abs(x - g) < 6)) S.add(x, .064, 0, 3.7, .012, .10, 'paint');
  return S;
}
// a 12 m junction patch with zebra crossings on the two sides across the through road (the original, kept for old scenes)
// `corners` builds a CONNECTED crossroads: `size` is the whole cell (carriageway + both pavements, 12.8 m for the default road). The cell is an asphalt cross
// (the two carriageways) with a paving block and kerbs in each of the four corners and a zebra crossing on all four arms, so road segments that end at the
// cell edge continue into it with no overlap, no gap and no z-fighting. Road segments end at +-size/2 from the crossing centre.
export function genJunction({ size = 12, corners = false, road = 8.4 }) {
  const S = new BoxSet();
  if (!corners) {
    S.add(0, .015, 0, size, .15, size, 'asphalt');
    for (const side of [-1, 1]) for (let k = -3; k <= 3; k++) S.add(k * .95, .178, side * (size / 2 - .5), .52, .012, 2.3, 'paint');
    return S;
  }
  const hw = road / 2, arm = (size - road) / 2;
  S.add(0, 0, 0, size, .055, road, 'asphalt'); S.add(0, 0, 0, road, .055, size, 'asphalt');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    S.add(sx * (hw + arm / 2), 0, sz * (hw + arm / 2), arm, .13, arm, 'paving');
    S.add(sx * (hw + .05), 0, sz * (hw + arm / 2), .15, .17, arm, 'curb'); S.add(sx * (hw + arm / 2), 0, sz * (hw + .05), arm, .17, .15, 'curb');
  }
  for (let k = -3; k <= 3; k++) for (const sgn of [-1, 1]) { const o = hw + arm / 2 - .15; S.add(sgn * o, .056, k * 1.05, arm - .5, .012, .5, 'paint'); S.add(k * 1.05, .056, sgn * o, .5, .012, arm - .5, 'paint'); }
  return S;
}
// a flat slab of any material (pavement, deck, lawn edge, plinth)
export function genSlab({ size, mat = 'paving', solid = false }) { return new BoxSet().add(0, 0, 0, size[0], size[1], size[2], mat, solid); }
// a sea-front promenade: paved strip, railing posts every 3.4 m with two rails
export function genPromenade({ length, width = 4, rails = true }) {
  const S = new BoxSet(); S.add(0, 0, 0, length, .12, width, 'paving');
  if (rails) for (let x = -length / 2 + 2; x < length / 2; x += 3.4) { const z = -width / 2 - .1; S.add(x, 0, z, .085, .97, .085, 'metal', true); S.add(x + 1.7, .85, z, 3.4, .07, .07, 'metal'); S.add(x + 1.7, .35, z, 3.4, .045, .045, 'metal'); }
  return S;
}
// a street lamp: pole, arm and lamp head. Returns local box list; the light itself is a LightPool member (lightpool.js)
export function genLamp(S, x, z, side = 1) { S.add(x, 0, z, .14, 5.5, .14, 'metal'); S.add(x, 5.35, z + .8 * side, .11, .11, 1.7, 'metal'); S.add(x, 5.2, z + 1.55 * side, .42, .12, .32, 'lamp'); return [x, 5.1, z + 1.55 * side]; }

// ---- a row of palms and street lamps along local X ----
export function genStreetline({ length, spacing = 17, palms = true, lamps = true, seed = 1, skip = [] }) {
  const S = new BoxSet(), rand = rng(seed), palmAt = [], lampAt = [];
  for (let x = -length / 2 + spacing / 2; x < length / 2; x += spacing) {
    if (skip.some(g => Math.abs(x - g) < 7)) continue;
    if (palms) palmAt.push({ x, z: 0, s: .78 + rand() * .38, r: rand() * 6.28 });
    if (lamps) lampAt.push(genLamp(S, x + 4, 0));
  }
  return { S, palms: palmAt, lamps: lampAt };
}
// ---- scattered vegetation inside a rectangle: shrubs and trees ----
export function genScatter({ size, count, kind = 'shrub', seed = 1 }) {
  const rand = rng(seed), out = []; for (let i = 0; i < count; i++) out.push({ x: (rand() - .5) * size[0], z: (rand() - .5) * size[1], s: (kind === 'tree' ? .8 + rand() : .25 + rand() * .45), r: rand() * 6.28 });
  return out;
}

// ---- a room shell: walls with doorways and windows, floor, optional roof slab with holes (lift shafts) ----
export const SIDE = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
export function genRoom({ width: W, depth: D, height: H, wall = 'concrete', openings = {}, roof = true, holes = [], floorHoles = [], thick = .22 }) {
  const S = new BoxSet();
  for (const q of buildRoom({ width: W, depth: D, height: H, wall: thick, ceiling: false, floor: !floorHoles.length, openings })) S.add(q.c[0], q.c[1] - q.h[1], q.c[2], 2 * q.h[0], 2 * q.h[1], 2 * q.h[2], q.kind === 'floor' ? 'floor' : wall, q.kind !== 'floor');
  // a slab with one rectangular hole (lift shaft): four boxes around it
  const slab = (x0, z0, x1, z1, hole, add) => { if (!hole) return add(x0, z0, x1, z1); const [hx, hz, hw, hd] = hole, a = hx - hw / 2, b = hx + hw / 2, c = hz - hd / 2, e = hz + hd / 2; add(x0, z0, a, z1); add(b, z0, x1, z1); add(a, z0, b, c); add(a, e, b, z1); };
  if (floorHoles.length) slab(-W / 2, -D / 2, W / 2, D / 2, floorHoles[0], (x0, z0, x1, z1) => { if (x1 - x0 > 1e-3 && z1 - z0 > 1e-3) S.add((x0 + x1) / 2, -.1, (z0 + z1) / 2, x1 - x0, .1, z1 - z0, 'floor'); });
  // glass in every opening that has a sill (a window), with a dark frame
  for (const [side, list] of Object.entries(openings)) for (const o of list) {
    if (!(o.sill > .2)) continue; const h = (o.top ?? H) - o.sill, ax = side === 'n' || side === 's', pos = side === 'n' ? -D / 2 + thick : side === 's' ? D / 2 - thick : side === 'w' ? -W / 2 + thick : W / 2 - thick;
    const g = (off, y, w, hh, th, mat, solid) => ax ? S.add(off, y, pos, w, hh, th, mat, solid) : S.add(pos, y, off, th, hh, w, mat, solid);
    g(o.offset, o.sill, o.width, h, .07, 'glass', true);
    for (const t of [-1, 1]) { g(o.offset + t * o.width / 2, o.sill, .16, h, .07, 'dark'); g(o.offset, o.sill + (t + 1) * h / 2 - .025, o.width, .05, .16, 'dark'); }
    g(o.offset, o.sill, .045, h, .14, 'dark');
  }
  if (roof) slab(-(W + .9) / 2, -(D + .9) / 2, (W + .9) / 2, (D + .9) / 2, holes[0], (x0, z0, x1, z1) => { if (x1 - x0 > 1e-3 && z1 - z0 > 1e-3) { S.add((x0 + x1) / 2, H, (z0 + z1) / 2, x1 - x0, .34, z1 - z0, 'concrete', true); S.add((x0 + x1) / 2, H + .34, (z0 + z1) / 2, Math.max(.1, x1 - x0 - .4), .09, Math.max(.1, z1 - z0 - .4), 'roof'); } });
  return S;
}

// ---- a tower: solid body around an optional lift shaft, window rhythm and floor bands. The shaft is a real void (the cabin travels in it) ----
export function genTower({ w, d, h, shaft = null, sill = 6, seed = 3 }) {
  const S = new BoxSet(), rand = rng(seed);
  if (shaft) {
    const [sx, sz, sw, sd] = shaft, x0 = sx - sw / 2, x1 = sx + sw / 2, z0 = sz - sd / 2, z1 = sz + sd / 2, hw = w / 2, hd = d / 2, solid = (a, b, c, e) => { if (b - a > 1e-3 && e - c > 1e-3) S.add((a + b) / 2, 0, (c + e) / 2, b - a, h, e - c, 'concrete', true); };
    solid(-hw, x0, -hd, hd); solid(x1, hw, -hd, hd); solid(x0, x1, -hd, z0); solid(x0, x1, z1, hd);
  } else S.add(0, 0, 0, w, h, d, 'concrete', true);
  for (let f = 0; f < Math.floor((h - sill) / 3.2); f++) {
    const y = sill + f * 3.2;
    for (let j = 0; j < Math.floor(w / 3.1); j++) { const x = -w / 2 + 1.55 + j * 3.1; for (const z of [-d / 2 - .0, d / 2 + .0]) S.add(x, y, z, 2.25, 1.8, .08, rand() < .65 ? 'windowlit' : 'window'); }
    S.add(0, y - .22, 0, w + .6, .19, d + .6, 'metal');
  }
  return S;
}

// ---- an ENTERABLE building: a hollow shell you can walk into. Walls are built from wall pieces with real openings (a front door, shop windows, upper-floor
// windows), floors are slabs, floors are joined by a dog-leg stair (landing at half height, headroom = one storey) up to a walkable roof, and each storey is
// furnished for its use (ground floor a shop, upper floors flats). Nothing here is decoration over a solid block: collision is the same boxes that are drawn.
// Local frame like genBuilding: centre, y = 0 ground, front = +1 faces +z (-1 is the same building turned 180 degrees).
// Returns {S, door:{x,z,w,h}, floors, fh} (door is where the interact.door entity belongs, in the front wall plane).
export function genEnterable({ w, d, h, front = 1, wall = 'stucco1', seed = 1 }) {
  const S = new BoxSet(), rand = rng(seed), T = .3, floors = Math.max(2, Math.round(h / 3.3)), fh = h / floors, H = fh * floors;
  const DW = 1.5, DH = 2.35, ops = [];   // ops[f] = openings per wall for storey f, heights relative to that storey's floor (wallBoxes assumes openings do not overlap along x)
  const nz = Math.max(1, Math.floor((d - 2 * T - 2.4) / 3.2) + 1);
  for (let f = 0; f < floors; f++) {
    const op = { s: [], n: [], e: [], w: [] };
    if (f === 0) { op.s.push({ offset: 0, width: DW, sill: 0, top: DH }); if (w >= 12) for (const o of [-w / 4 - .4, w / 4 + .4]) op.s.push({ offset: o, width: 2.2, sill: .9, top: 2.4 }); }
    else for (let x = -w / 2 + 1.9; x < w / 2 - 1.2; x += 2.8) op.s.push({ offset: x, width: 1.4, sill: .9, top: 2.3 });
    for (let x = -w / 2 + 1.9; x < w / 2 - 1.2; x += 2.8) op.n.push({ offset: x, width: 1.4, sill: .9, top: 2.3 });
    for (let j = 0; j < nz; j++) for (const side of ['e', 'w']) op[side].push({ offset: (j - (nz - 1) / 2) * 3.2, width: 1.3, sill: .9, top: 2.3 });
    ops.push(op);
  }
  S.add(0, -.1, 0, w, .1, d, 'floor');
  for (let f = 0; f < floors; f++) {
    const op = ops[f], y0 = f * fh, put = (list, fn) => list.forEach(q => { const c = fn(q); S.add(c[0], y0 + q.c[1] - q.h[1], c[1], 2 * c[2], 2 * q.h[1], 2 * c[3], wall, true); });
    put(wallBoxes(w, fh, T, op.s), q => [q.c[0], d / 2 - T / 2, q.h[0], q.h[2]]); put(wallBoxes(w, fh, T, op.n), q => [q.c[0], -d / 2 + T / 2, q.h[0], q.h[2]]);
    put(wallBoxes(d - 2 * T, fh, T, op.e), q => [w / 2 - T / 2, q.c[0], q.h[2], q.h[0]]); put(wallBoxes(d - 2 * T, fh, T, op.w), q => [-w / 2 + T / 2, q.c[0], q.h[2], q.h[0]]);
    // glass and frames in every window opening
    for (const [side, list] of Object.entries(op)) for (const o of list) {
      if (!(o.sill > .2)) continue; const hh = o.top - o.sill, ax = side === 'n' || side === 's', sy = y0 + o.sill;
      const pos = side === 'n' ? -d / 2 + T / 2 : side === 's' ? d / 2 - T / 2 : side === 'w' ? -w / 2 + T / 2 : w / 2 - T / 2;
      const g = (off, y, ww, h2, th, mat, solid) => ax ? S.add(off, y, pos, ww, h2, th, mat, solid) : S.add(pos, y, off, th, h2, ww, mat, solid);
      g(o.offset, sy, o.width, hh, .07, 'glass', true);
      for (const t of [-1, 1]) { g(o.offset + t * o.width / 2, sy, .1, hh, .12, 'dark'); g(o.offset, sy + (t + 1) * hh / 2 - .025, o.width, .05, .12, 'dark'); }
      g(o.offset, sy - .06, o.width + .3, .08, .34, 'concrete');   // outer sill
    }
  }
  // door jamb lining so the opening reads as a doorway
  S.add(0, DH, d / 2 - T / 2, DW + .3, .12, T + .06, 'dark');
  // floor slabs (the stair void is cut out of every slab above the ground floor and the roof), exterior bands, cornice and parapet
  const x0 = -w / 2 + T, x1 = w / 2 - T, z0 = -d / 2 + T, z1 = d / 2 - T;
  const xa = x0 + .1 + .6, xb = xa + 1.25, LD = 1.2, per = Math.max(2, Math.round(fh / .17 / 2)), run = .55,   /* run >= capsule radius*1.2 so the character controller's autostep can climb */ rise = fh / (per * 2), LF = per * run;
  const hole = [xa - .6, z0, xb + .6, z0 + LD + LF];   // x0, z0, x1, z1 of the void
  const slab = (y, th, mat) => {
    const [a, b, c, e] = hole, add = (X0, Z0, X1, Z1) => { if (X1 - X0 > 1e-3 && Z1 - Z0 > 1e-3) S.add((X0 + X1) / 2, y, (Z0 + Z1) / 2, X1 - X0, th, Z1 - Z0, mat, true); };
    add(x0, z0, a, z1); add(c, z0, x1, z1); add(a, e, c, z1); // left strip, right strip, front strip (the back is the void)
  };
  const ring = (y, th, m) => { const X = w / 2 + m, Z = d / 2 + m; S.add((x1 + X) / 2, y, 0, X - x1, th, 2 * Z, 'concrete'); S.add(-(x1 + X) / 2, y, 0, X - x1, th, 2 * Z, 'concrete'); S.add(0, y, (z1 + Z) / 2, 2 * x1, th, Z - z1, 'concrete'); S.add(0, y, -(z1 + Z) / 2, 2 * x1, th, Z - z1, 'concrete'); };
  for (let f = 1; f <= floors; f++) {
    const y = f * fh - .25; slab(y, .25, f === floors ? 'concrete' : 'floor');   // roof slab is flush with the top stair tread (no lip to trip on)
    if (f < floors) ring(f * fh - .12, .24, .05);
  }
  ring(H + .05, .22, .225);   // perimeter only: a full-footprint lid would cover the stairwell opening
  for (const [px, pz, pw, pd] of [[0, d / 2 + .1, w + .4, .22], [0, -d / 2 - .1, w + .4, .22], [w / 2 + .1, 0, .22, d], [-w / 2 - .1, 0, .22, d]]) S.add(px, H + .27, pz, pw, .75, pd, 'concrete', true);
  // dog-leg stair per storey: flight A (left) climbs from the front foot to the landing at half height, flight B (right) from the landing to the next floor.
  // COLLISION is a thin sloped slab (convex hull) per flight, not the individual treads: a capsule controller snags on narrow treads, and a slab matches the
  // drawn treads to within half a rise. The treads are drawn as non-solid blocks over the slab. Clearance above any flight is one full storey minus the slab.
  const zU = u => z0 + u, uF = LD + LF, TH = .35, hulls = [];
  const ramp = (x, uA, yA, uB, yB, base) => { const p = []; for (const xx of [x - .575, x + .575]) for (const [u, y] of [[uA, yA], [uB, yB]]) p.push(xx, base + y, zU(u), xx, base + y - TH, zU(u)); hulls.push(p); };
  for (let f = 0; f <= floors - 1; f++) {
    const base = f * fh;
    S.add((xa + xb) / 2, base + fh / 2 - .2, zU(LD / 2), xb - xa + 1.15, .2, LD, 'floor', true);   // landing slab
    ramp(xa, uF, 0, LD, fh / 2, base); ramp(xb, LD, fh / 2, uF, fh, base);
    for (let k = 0; k < per; k++) {
      const ta = (k + 1) * rise, tb = fh / 2 + (k + 1) * rise, ya = Math.max(f ? -TH : 0, ta - TH - rise), yb = tb - TH - rise;
      S.add(xa, base + ya, zU(uF - (k + .5) * run), 1.15, ta - ya, run, 'concrete');
      S.add(xb, base + yb, zU(LD + (k + .5) * run), 1.15, tb - yb, run, 'concrete');
    }
    S.add(xb + .62, base, zU(uF / 2), .05, 1.0, uF, 'rail', true);   // guard on the open side of the well
  }
  S.add(xb + .62, H, zU(uF / 2), .05, 1.0, uF, 'rail', true);   // guard round the roof hatch
  // furnishings by storey use
  const ux = xb + 1.2, rx0 = ux, rx1 = x1 - .15, cx = (rx0 + rx1) / 2, fz = u => zU(u), uFu = uF + .6;
  for (let f = 0; f < floors; f++) {
    const y = f * fh, lampY = y + fh - .25 - .12;
    S.add(cx, lampY, fz(uFu + 2.5), .5, .12, .5, 'lamp'); S.add(xa, lampY, fz(uFu + 2.5), .5, .12, .5, 'lamp');
    if (f === 0) {   // shop: counter, shelving with goods
      S.add(cx, y, fz(uFu + 2.2), Math.min(4, rx1 - rx0 - 1), .95, .9, 'wood', true); S.add(cx, y + .95, fz(uFu + 2.2), Math.min(4, rx1 - rx0 - 1) + .1, .05, 1.0, 'dark');
      for (let sx = rx0 + .6; sx < rx1 - .6; sx += 2.2) { S.add(sx, y, z0 + .3, 1.9, 2.0, .45, 'wood', true); for (let r = 0; r < 4; r++) S.add(sx + (rand() - .5) * .5, y + .25 + r * .45, z0 + .3, .5, .3, .35, 'package' + (1 + Math.floor(rand() * 4))); }
    } else {          // flat: bed, rug, table with chairs, sofa
      S.add(rx1 - 1.1, y, z0 + 1.05, 1.5, .45, 2.0, 'wood', true); S.add(rx1 - 1.1, y + .45, z0 + 1.05, 1.42, .22, 1.92, 'linen'); S.add(rx1 - 1.1, y + .67, z0 + .45, 1.3, .14, .5, 'duvet');
      S.add(cx - .6, y, fz(uFu + 1.6), 3.2, .012, 2.4, 'rug'); S.add(cx - .6, y + .72, fz(uFu + 1.6), 1.5, .05, .9, 'wood', true);
      for (const [lx, lz] of [[-.75, -.45], [.75, -.45], [-.75, .45], [.75, .45]]) S.add(cx - .6 + lx, y, fz(uFu + 1.6) + lz, .06, .72, .06, 'wood');
      for (const lz of [-1.0, 1.0]) S.add(cx - .6, y, fz(uFu + 1.6) + lz, .5, .45, .5, 'fabric', true);
      S.add(rx1 - .6, y, fz(uFu + 2.6), .9, .8, 2.0, 'fabric', true);
    }
  }
  S.add(0, 0, d / 2 + .5, DW + 1.2, .08, 1.0, 'paving');   // doorstep slab
  const out = new BoxSet();
  for (const b of S.list) out.add(front === 1 ? b.x : -b.x, b.y, front === 1 ? b.z : -b.z, b.w, b.h, b.d, b.mat, b.solid);
  const hl = hulls.map(pts => pts.map((v, i) => (i % 3 === 1 ? v : front === 1 ? v : -v)));
  return { S: out, hulls: hl, door: { x: 0, z: front * (d / 2 - T / 2), w: 1.4, h: 2.3 }, floors, fh, stair: { xa, xb, uLen: LD + LF, zBack: front === 1 ? z0 : -z0 } };
}
