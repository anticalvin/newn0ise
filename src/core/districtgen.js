// District generators: pure functions (no three.js) that turn a handful of authored parameters into lists of boxes in FIRST LIGHT's format.
// A box is {x, y, z, w, h, d, mat, solid}: centre x/z, BOTTOM y, size w/h/d, a material name from flmaterials.js, and whether it blocks movement.
// An editable entity (district.building, district.road, ...) stores only the few parameters; its facade, windows, sills, balconies and roof equipment are
// derived here and drawn by boxbatch.js as instanced groups, so thousands of details never count against the entity limit and never get saved.
import { mulberry32 } from './util.js';
import { buildRoom, wallBoxes } from './prefabs/room.js';
import { KINDS, styleFor, wallFor, awning, signage, closedFront, roofTop, facadeExtras, furnish } from './buildingkinds.js';

export class BoxSet {
  constructor(models = false) { this.list = []; this.models = models ? [] : null; }   // models: real furniture standing in for box furniture (propmodels.js); collision stays box-shaped and hidden
  mdl(kind, x, y, z, yaw = 0, s = 1) { this.models.push({ kind, x, y, z, yaw, s }); return this; }
  add(x, y, z, w, h, d, mat, solid = false) { this.list.push({ x, y, z, w, h, d, mat, solid }); return this; }
  get length() { return this.list.length; }
}
export const rng = seed => mulberry32((seed | 0) + 0x9e3779b9 | 0);
export const WALLS = ['stucco1', 'stucco2', 'stucco3', 'brick', 'brickDark', 'cream', 'ochre', 'sage', 'terracotta', 'concrete'];

// ---- a street-front building: a wall block, cornice, rooftop box, window rhythm, sills, balconies, side windows and floor lines; optional skyline tower above ----
// front = +1 faces +z, -1 faces -z. All coordinates are local to the building centre; y = 0 is the ground.
export function genBuilding({ w, d, h, front = 1, wall = 'stucco1', sky = 0, seed = 1, kind = null, roof = null }) {
  const S = new BoxSet(), rand = rng(seed), K = kind && KINDS[kind] ? KINDS[kind] : null, st = K ? styleFor(rng(seed + 77), kind) : null, pitch = st ? st.pitch : 2.8, ww = st ? st.winW : 1.65, shop = !!(K && (K.commercial || kind === 'warehouse'));
  S.add(0, 0, 0, w, h, d, wall, true);
  S.add(0, h, 0, w + .45, .27, d + .45, 'concrete'); S.add(0, h + .27, 0, w + .35, .14, d + .35, 'dark'); S.add(.18 * w, h + .41, -.12 * d, w * .29, .65, d * .25, 'concrete');
  const floors = Math.max(1, Math.round(h / 3.1)), fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const fy = .8 + f * fh;
    for (let j = 0; j < Math.floor(w / pitch); j++) {
      if (f === 0 && shop) break;   // a shopfront replaces the first row of windows
      const x = st ? -w / 2 + pitch / 2 + j * pitch + (w - Math.floor(w / pitch) * pitch) / 2 : -w / 2 + 1.45 + j * 2.8, z = front * (d / 2 + .055);
      S.add(x, fy, z, ww, 1.45, .12, 'dark'); S.add(x, fy + .08, z + front * .075, ww - .17, 1.28, .035, rand() < (st ? st.lit : .17) ? 'windowlit' : 'window');
      S.add(x, fy + .08, z + front * .09, .055, 1.28, .045, 'metal'); S.add(x, fy - .08, z + front * .1, ww + .27, .1, .22, st ? st.trim : 'concrete');
      if (st && st.shutters && f > 0) for (const sx of [-1, 1]) S.add(x + sx * (ww / 2 + .2), fy, z + front * .08, .32, 1.45, .06, sx > 0 ? 'awnGreen' : 'awnGreen');
      if (f > 0 && j % 3 === 1 && rand() > (st ? 1 - st.balcony : .4)) { S.add(x, fy - .28, z + front * .42, 2.0, .17, .82, 'concrete'); S.add(x, fy - .05, z + front * .82, 1.95, .72, .045, 'rail'); }
    }
    for (let j = 0; j < Math.floor(d / 3); j++) { const z = -d / 2 + 1.5 + j * 3; for (const s of [-1, 1]) { S.add(s * (w / 2 + .04), fy, z, .09, 1.35, 1.55, 'dark'); S.add(s * (w / 2 + .10), fy + .07, z, .025, 1.21, 1.41, 'window'); } }
  }
  for (let f = 0; f < floors; f++) S.add(0, f * fh + .05, 0, w + .12, .12, d + .1, 'concrete');
  if (K) {   // kind: honest closed ground floor, signage, awning, facade rhythm and a roof from the seed (all drawn on the +z face, flipped below when front = -1)
    const T = new BoxSet();
    facadeExtras(T, { w, h, d, style: st, floors, fh }); closedFront(T, { w, d, kind, rand: rng(seed + 5), style: st });
    if (K.sign) signage(T, { kind, x: 0, w: Math.min(w - 1.2, 7), y: 2.9, z: d / 2 + .06, rand, bladeX: Math.min(w / 2 - .5, Math.min(w - 1.2, 7) / 2 + .35) });
    if (K.awning !== false && K.awn && rng(seed + 9)() < .8) awning(T, { x: 0, w: Math.min(w - 1.4, 8), y: 2.75, z: d / 2 + .1, mats: K.awn });
    if (!sky) roofTop(T, { w, d, y0: h + .41, kind, roof: roof || st.roof, rand: rng(seed + 13) });
    for (const b of T.list) S.add(b.x, b.y, front === 1 ? b.z : -b.z, b.w, b.h, b.d, b.mat, b.solid);
  }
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
    const lim = length / 2 - 3.4;   // nothing stands in a junction or on a crossing: the run is trimmed to the pavement between the cross roads
    if (palms && Math.abs(x) < lim) palmAt.push({ x, z: 0, s: .78 + rand() * .38, r: rand() * 6.28 });
    if (lamps) { const lx = Math.abs(x + 4) < lim ? x + 4 : Math.abs(x - 4) < lim ? x - 4 : null; if (lx !== null) lampAt.push(genLamp(S, lx, 0)); }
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
export function genEnterable({ w, d, h, front = 1, wall = 'stucco1', seed = 1, kind = 'shop', roof = null, models = false, goods = '' }) {
  const K = KINDS[kind] || KINDS.shop, st = styleFor(rng(seed + 77), KINDS[kind] ? kind : 'shop');
  const S = new BoxSet(models), rand = rng(seed), T = .3, floors = Math.max(2, Math.round(h / 3.3)), fh = h / floors, H = fh * floors;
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
  S.add(0, -.3, 0, w, .32, d, 'floor');   // ground slab: top just above the ground so terrain never pokes through the floor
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
    S.add(xb + .66, base, zU(uF / 2), .1, fh - .26, uF, 'plaster', true);   // the stair is walled off from the rooms on its open side (full storey height; it opens at the front end only), so you cannot see into other rooms from the flights
  }
  S.add(xb + .62, H, zU(uF / 2), .05, 1.0, uF, 'rail', true);   // guard round the roof hatch
  // furnishings by kind (ground floor) and by room (every floor): see buildingkinds.js. The lane between the door and the stair foot stays clear on every floor.
  const rx0 = xb + 1.2, rx1 = x1 - .15;
  const doorways = [], f0 = S.list.length;   // furnish reports every partition doorway it cuts; [f0, f1) is the furniture, so tests can tell it from the structure
  const zFoot = z0 + LD + LF;   // front end of the stair flights: the landing strip in front of them is reserved on every storey, and the street door's swing and approach on the ground floor
  for (let f = 0; f < floors; f++) furnish(S, { kind, f, rand, floors, goods, room: { foot: zFoot, x0: rx0, x1: rx1, zb: z0 + .15, zf: z1 - .15, y: f * fh, fh, lane: 1.0, doorways, reserve: [{ x0: xa - .575 - .3, x1: xb + .575 + .3, z0: zFoot, z1: zFoot + 1.3 }, ...(f === 0 ? [{ x0: -(DW / 2 + .35 + .3), x1: DW / 2 + .35 + .3, z0: z1 - 1.8, z1: z1 + .01 }] : [])] } });
  const f1 = S.list.length;
  // street face: sign, awning and roof of this kind (all in the +z frame, flipped with the rest below)
  if (K.sign) signage(S, { kind, x: 0, w: Math.min(w - 1.2, 7), y: 2.9, z: d / 2 + .06, rand, bladeX: Math.min(w / 2 - .5, Math.min(w - 1.2, 7) / 2 + .35) });
  if (K.awn && rng(seed + 9)() < .85) awning(S, { x: 0, w: Math.min(w - 1.4, 8), y: 2.75, z: d / 2 + .1, mats: K.awn });
  if (kind === 'home') { S.add(0, 2.55, d / 2 + .02, DW + .9, .08, .5, 'concrete'); S.add(-DW / 2 - .75, 1.5, d / 2 + .06, .2, .2, .06, 'signCream'); S.add(DW / 2 + .75, 1.9, d / 2 + .1, .16, .16, .1, 'lamp'); }
  facadeExtras(S, { w, h, d, style: { ...st, facade: st.facade === 'arcade' ? 'banded' : st.facade }, floors, fh, door: true });
  { const rf = roof || st.roof; if (rf === 'tanks' || rf === 'units') roofTop(S, { w: w - .6, d: d - .6, y0: H + .05, kind, roof: rf, rand: rng(seed + 13), minX: 0.5 }); }   // the roof is a walkable terrace: only equipment that leaves the way from the hatch clear
  S.add(0, 0, d / 2 + .5, DW + 1.2, .08, 1.0, 'paving');   // doorstep slab
  const out = new BoxSet(models);
  if (S.models) for (const m of S.models) out.mdl(m.kind, front === 1 ? m.x : -m.x, m.y, front === 1 ? m.z : -m.z, front === 1 ? m.yaw : m.yaw + Math.PI, m.s);
  for (const b of S.list) out.add(front === 1 ? b.x : -b.x, b.y, front === 1 ? b.z : -b.z, b.w, b.h, b.d, b.mat, b.solid);
  const hl = hulls.map(pts => pts.map((v, i) => (i % 3 === 1 ? v : front === 1 ? v : -v)));
  return { S: out, hulls: hl, door: { x: 0, z: front * (d / 2 - T / 2), w: 1.4, h: 2.3 }, floors, fh, stair: { xa, xb, uLen: LD + LF, zBack: front === 1 ? z0 : -z0 }, front, furniture: [f0, f1], doorways: doorways.map(q => ({ ...q, x: front === 1 ? q.x : -q.x, z: front === 1 ? q.z : -q.z })), T };
}

export function streetPropBoxes(kind, models = false) {
  const s = new BoxSet();
  if (models && (kind === 'bin' || kind === 'bench')) {   // collision only; propmodels.js draws the real thing
    if (kind === 'bin') s.add(0, 0, 0, .5, .9, .5, 'hidden', true); else { s.add(0, .42, 0, 1.6, .06, .5, 'hidden', true); for (const x of [-.7, .7]) s.add(x, 0, 0, .08, .42, .45, 'hidden', true); }
  } else if (kind === 'bin') {
    s.add(0, 0, 0, .5, .9, .5, 'signGreen', true);
    s.add(0, .9, 0, .56, .06, .56, 'dark');
    s.add(0, .84, .275, .24, .035, .04, 'metal');
  } else if (kind === 'bench') {
    s.add(0, .42, 0, 1.6, .06, .5, 'wood', true);
    s.add(0, .75, .22, 1.6, .4, .06, 'wood');
    for (const x of [-.7, .7]) s.add(x, 0, 0, .08, .42, .45, 'dark', true);
  } else {
    s.add(0, 0, 0, .65, .65, .65, 'wood', true);
    for (const z of [-.334, .334]) for (const y of [.06, .53]) s.add(0, y, z, .65, .06, .035, 'dark');
  }
  return s;
}

// ---- street furniture along a road (local X): lamp posts, benches, bins, hydrants, bollards, planters, bike racks, post boxes, the odd bus shelter. Drawn from the seed,
// kept off the doorway lines by a clear margin, on the kerb side of both pavements. Returns {S, lamps:[[x,y,z]]} (lamp positions light the street at night).
export function genStreetFurniture({ length, width = 8.4, seed = 1, density = 1, avoid = [], loose = false, models = false }) {
  const S = new BoxSet(), rand = rng(seed), lamps = [], props = [], hw = width / 2, py = .13, M = [];   // M: real models standing in for the box props (collision boxes stay, drawn hidden)
  for (const s of [-1, 1]) {
    let x = -length / 2 + 2 + rand() * 3, k = 0;
    while (x < length / 2 - 2) {
      const kerb = s * (hw + .55), mid = s * (hw + 1.5), r = rand(), step = 3 + rand() * 5 / density;
      if (avoid.some(a => Math.abs(x - a) < 2.6)) { x += step; k++; continue; }   // keep doorways and their approach clear
      if (k % 3 === 0) {   // lamp post
        S.add(x, py, kerb, .12, 5.2, .12, 'metal', true); S.add(x, py + 5.1, kerb - s * .22, .1, .1, .5, 'metal'); S.add(x, py + 5.0, kerb - s * .45, .5, .12, .3, 'lamp'); S.add(x, py, kerb, .3, .25, .3, 'dark', true); lamps.push([x, py + 4.95, kerb - s * .45]);
      } else if (loose && r < .36) { props.push({ kind: r < .22 ? 'bench' : 'bin', x, y: py, z: r < .22 ? mid : kerb, yaw: s < 0 ? Math.PI : 0 }); }
      else if (r < .22) { if (models) { S.add(x, py + .42, mid, 1.6, .06, .5, 'hidden', true); for (const a of [-.7, .7]) S.add(x + a, py, mid, .08, .42, .45, 'hidden', true); M.push({ kind: 'bench', x, y: py, z: mid, yaw: s < 0 ? Math.PI : 0 }); } else { S.add(x, py + .42, mid, 1.6, .06, .5, 'wood', true); S.add(x, py + .75, mid + s * .22, 1.6, .4, .06, 'wood'); for (const a of [-.7, .7]) S.add(x + a, py, mid, .08, .42, .45, 'dark', true); } }
      else if (r < .36) { if (models) { S.add(x, py, kerb, .5, .9, .5, 'hidden', true); M.push({ kind: 'bin', x, y: py, z: kerb, yaw: 0 }); } else { S.add(x, py, kerb, .5, .9, .5, 'dark', true); S.add(x, py + .9, kerb, .56, .06, .56, 'metal'); } }
      else if (r < .46) { if (models) { S.add(x, py, kerb, .2, .6, .2, 'hidden', true); M.push({ kind: 'hydrant', x, y: py, z: kerb, yaw: 0 }); } else { S.add(x, py, kerb, .2, .6, .2, 'signRed', true); S.add(x, py + .6, kerb, .28, .08, .28, 'signRed'); S.add(x + .16, py + .38, kerb, .12, .06, .1, 'signRed'); } }
      else if (r < .6) { for (let b = 0; b < 3; b++) S.add(x + b * .9, py, kerb, .16, .75, .16, 'metal', true); }
      else if (r < .76) { S.add(x, py, mid, 1.1, .55, 1.1, 'wood', true); S.add(x, py + .55, mid, 1.0, .25, 1.0, 'plant'); S.add(x, py + .8, mid, .12, 1.4, .12, 'wood'); S.add(x, py + 1.9, mid, 1.4, 1.2, 1.4, 'plant'); }
      else if (r < .86) { for (let b = 0; b < 4; b++) S.add(x + b * .35, py, mid, .05, .5, .5, 'metal'); S.add(x + .5, py + .5, mid - .22, 1.1, .04, .04, 'metal'); }
      else if (r < .93) { S.add(x, py, kerb, .55, 1.15, .45, 'signBlue', true); S.add(x, py + 1.15, kerb, .62, .12, .5, 'dark'); }
      else if (length > 24) { S.add(x, py + 2.5, mid + s * .5, 3.6, .12, 1.6, 'glass'); for (const a of [-1.7, 1.7]) S.add(x + a, py, mid + s * .5, .1, 2.5, 1.5, 'metal', true); S.add(x, py, mid + s * 1.2, 3.4, 2.4, .05, 'glass'); S.add(x, py + .45, mid + s * .8, 2.4, .08, .5, 'wood', true); x += 3; }
      x += step; k++;
    }
  }
  return { S, lamps, props, models: M };
}
