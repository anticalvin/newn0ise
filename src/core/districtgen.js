// District generators: pure functions (no three.js) that turn a handful of authored parameters into lists of boxes in FIRST LIGHT's format.
// A box is {x, y, z, w, h, d, mat, solid}: centre x/z, BOTTOM y, size w/h/d, a material name from flmaterials.js, and whether it blocks movement.
// An editable entity (district.building, district.road, ...) stores only the few parameters; its facade, windows, sills, balconies and roof equipment are
// derived here and drawn by boxbatch.js as instanced groups, so thousands of details never count against the entity limit and never get saved.
import { mulberry32 } from './util.js';
import { buildRoom } from './prefabs/room.js';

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
// a 12 m junction patch with zebra crossings on the two sides across the through road
export function genJunction({ size = 12 }) {
  const S = new BoxSet(); S.add(0, .015, 0, size, .15, size, 'asphalt');
  for (const side of [-1, 1]) for (let k = -3; k <= 3; k++) S.add(k * .95, .178, side * (size / 2 - .5), .52, .012, 2.3, 'paint');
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
