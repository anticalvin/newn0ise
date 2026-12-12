// World builder: one call makes a whole, playable world (city, island, desert, highlands, blank), and the spawn dock drops enemies, vehicles,
// weapons and props in front of the player. Everything goes through core.exec / entity records, so it saves, undoes and plays like hand-built levels.
// While playing, a spawn is also made live at once (fighter, car, pickup) so you never have to stop to try it.
import { propModels } from './propmodels.js';
import { Car } from './vehicle.js';

const BIOMES = [
  ['city', 'City', 'Streets, blocks and traffic'],
  ['island', 'Island', 'Beach, palms and a pier'],
  ['desert', 'Desert', 'Dunes, mesas and heat'],
  ['highlands', 'Highlands', 'Green hills and peaks'],
  ['blank', 'Blank', 'A grid to build on'],
];
const SPAWN = {
  Enemies: [['brawler', 'Brawler'], ['heavy', 'Heavy'], ['dummy', 'Dummy']],
  Vehicles: [['coupe', 'Coupe'], ['compact', 'Compact'], ['utility', 'Utility']],
  Weapons: [['pistol', 'Pistol'], ['rifle', 'Rifle'], ['shotgun', 'Shotgun'], ['repeater', 'Repeater'], ['revolver', 'Magnum'], ['smg', 'SMG']],
  Props: [['crate', 'Crate'], ['barrel', 'Barrel'], ['boulder', 'Boulder'], ['health', 'Health'], ['ammo', 'Ammo']],
};
const CAR_COLORS = ['#c0392b', '#2f7fb8', '#d6a52c', '#e8e4dc', '#1d1f22', '#5fa86a'];

import * as THREE from 'three';
import { Civilian, addBirds } from './citylife.js';
import { planCity, surfaceOps } from './citygen.js';
import { footprints, findCarSpot } from './carspawn.js';
import { KINDS, wallFor } from './buildingkinds.js';
import { stream } from './rng.js';
const RND = stream('core/biomes');
export function createBiomes(app) {
  const core = app.core, ui = app.ui;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = (x, z) => app.terrain.hAt(x, z);
  const ent = (prefab, x, z, yaw = 0, parameters = {}, dy = 0, opts = {}) => core.exec({ cmd: 'entity.create', prefab, position: [x, g(x, z) + dy, z], rotation: [0, yaw, 0], parameters, tags: ['world'], ...opts });

  // ---- populate per biome ----
  // City: seeded, 3x3 blocks (a bigger grid does not fit the 256 m terrain: the land ends at ~96 m from the centre). Every block gets a role, so a city reads as a place:
  // towers in the core, houses at the edge, and one each of corner shop, park, petrol station, police station and car park.
  // An elevated highway runs along one side on real pillars. Civilians walk the sidewalks (citylife.js), police idle at the station.
  function city(o = {}) {
    const useModels = !!(propModels(app).ready && app.quality !== 'low');   // real street props when they have loaded (started at boot); box props otherwise
    const plan = planCity({ size: o.size || 5, seed: o.seed || 7 }), T = app.terrain, walk = [], cops = [], n = plan.n; city.plan = app.cityPlan = plan; city.apartment = null; city.flat = null;
    // 1. ground: level the whole developed area (nothing floats, nothing sinks), then classify every cell: pavement, kerb, asphalt, then each block's own ground
    T.levelRect(-plan.plateau, -plan.plateau, plan.plateau, plan.plateau, 1.6, 12);
    for (const op of surfaceOps(plan)) T.paintSurf(...op);
    app.afterTerrain && app.afterTerrain(true);
    const bld = (x, z, yaw, w, h, d, wall, seed) => ent('district.building', x, z, yaw, { size: [w, h, d], wall, sky: Math.floor(h / 9), seed: seed ?? Math.floor(rnd() * 9999) });
    const box = (x, z, boxes, label) => ent('district.cluster', x, z, 0, { boxes: JSON.stringify(boxes), label });
    const streetProp = (kind, x, z, yaw, lift = 0) => ent('district.street-prop', x, z, yaw, { kind, models: useModels }, lift, { components: { collider: { type: 'dynamic', material: kind === 'bin' ? 'plastic' : 'wood', ccd: false } }, tags: ['world', 'street-prop'] });
    // building kinds, doors and street furniture come from the shared lot system (buildingkinds.js); the plan decides WHERE, this decides WHAT and whether you can walk in
    const KW = {   // kind weights by zone
      core:  [['office', .26], ['shop', .18], ['restaurant', .16], ['cafe', .14], ['salon', .1], ['flats', .16]],
      mid:   [['shop', .2], ['cafe', .14], ['restaurant', .14], ['salon', .11], ['home', .13], ['flats', .15], ['office', .06], ['warehouse', .07]],
      outer: [['home', .5], ['flats', .2], ['shop', .08], ['cafe', .07], ['warehouse', .1], ['salon', .05]],
    };
    const roll = list => { let r = rnd(), k = list[0][0]; for (const [n, w] of list) { if ((r -= w) <= 0) { k = n; break; } } return k; };
    const stats = city.stats = { kinds: {}, enterable: {}, buildings: 0, closed: 0 }, firstEnt = {};
    const door = (x, z, yaw, size) => { doors.push([x + (size[2] / 2) * Math.sin(yaw), z + (size[2] / 2) * Math.cos(yaw)]); const dz = size[2] / 2 - 0.15; ent('interact.door', x + dz * Math.sin(yaw), z + dz * Math.cos(yaw), yaw, { width: 1.4, height: 2.3, glass: ((Math.round(x * 3) ^ Math.round(z * 5)) & 1) === 0 }); };
    const lot = (x, z, yaw, w, d, zone, wantKind, hFix) => {
      const kind = wantKind || (must.length && rnd() < 0.6 ? must.shift() : roll(KW[zone])), K = KINDS[kind], core = zone === 'core', bs = Math.floor(rnd() * 99999);
      let h = K.commercial ? 6.6 + Math.floor(rnd() * (core ? 5 : 3)) * 3.3 : kind === 'home' ? 6.6 + Math.floor(rnd() * 2) * 3.3 : kind === 'warehouse' ? 5 + rnd() * 3 : kind === 'office' ? 14 + Math.floor(rnd() * (core ? 7 : 3)) * 3.3 : 9.9 + Math.floor(rnd() * (core ? 6 : 3)) * 3.3;
      if (hFix) h = hFix;
      const fit = K.enterable && w >= 8.5 && (d >= 11.5 || (kind === 'home' && !city.apartment && d >= 10.5)),   // the first home always gets to be yours, even on a slightly shallow lot
         want = fit && (!firstEnt[kind] || rnd() < (K.commercial ? 0.5 : 0.38));
      if (want) { firstEnt[kind] = 1; h = Math.max(6.6, Math.round(h / 3.3) * 3.3); }
      const wall = wallFor(rnd, kind);
      const r = ent('district.building', x, z, yaw, { size: [w, h, d], wall, seed: bs, kind, enterable: !!want, sky: 0, models: useModels });
      if (r && r.ok && want && kind === 'home' && !city.apartment) {
        // the player's apartment: the first enterable home. Television and console in the living room against the east wall, both facing into the room.
        const co = Math.cos(yaw), si = Math.sin(yaw), wp = (lx, lz) => [x + lx * co + lz * si, z - lx * si + lz * co], rx1 = w / 2 - 0.45;
        const [tx, tz] = wp(rx1 - 0.35, d / 5), [cx2, cz2] = wp(rx1 - 0.55, d / 5 + 2.2);
        ent('home.tv', tx, tz, yaw - Math.PI / 2, {}, 0.03); ent('home.console', cx2, cz2, yaw - Math.PI / 2, {}, 0.03);
        // a lived-in flat: a sofa facing the television, a bed against the back wall (sleep to pass the night), a wardrobe; sofa, bed and wardrobe can all be picked up and moved (T)
        const [sx, sz] = wp(rx1 - 3.4, d / 5), [bx, bz] = wp(rx1 - 1.2, -(d / 2 - 1.8)), [wx, wz] = wp(rx1 - 3.9, -(d / 2 - 1.1));
        for (const q of [ent('home.sofa', sx, sz, yaw + Math.PI / 2, { color: '#6b4f3a' }, 0.03), ent('home.bed', bx, bz, yaw, {}, 0.03), ent('home.wardrobe', wx, wz, yaw, {}, 0.03)]) if (!q.ok) console.warn('flat furniture', q.code, q.msg);
        // dressing: rug under a coffee table in front of the sofa, a floor lamp and plant by the window wall, a bookshelf and a framed print on the back wall
        const [ux, uz] = wp(rx1 - 2.2, d / 5), [tbx, tbz] = wp(rx1 - 2.1, d / 5), [lx, lz] = wp(rx1 - 0.4, d / 5 - 2.4), [px, pz] = wp(rx1 - 0.4, d / 5 + 3.4), [shx, shz] = wp(rx1 - 3.0, -(d / 2 - 0.5)), [prx, prz] = wp(rx1 - 0.05, d / 5);
        ent('home.rug', ux, uz, yaw + Math.PI / 2, {}, 0.03); ent('home.table', tbx, tbz, yaw + Math.PI / 2, {}, 0.03); ent('home.lamp', lx, lz, yaw, {}, 0.03); ent('home.plant', px, pz, yaw, {}, 0.03); ent('home.shelf', shx, shz, yaw, {}, 0.03); ent('home.print', prx, prz, yaw - Math.PI / 2, {}, 0.03);
        city.flat = { x: x, z: z, spawn: wp(rx1 - 4.6, d / 5 + 1.2), face: yaw + Math.PI / 2 };
        city.apartment = { x, z, yaw, w, d, h }; if (app.economy) app.economy.home.apartment = { x: +x.toFixed(1), z: +z.toFixed(1) };
      }
      if (r && r.ok && want && ['shop', 'restaurant', 'cafe', 'salon', 'office'].includes(kind)) {
        // staff behind the counter: positions follow the room layout in districtgen/buildingkinds (stair on the west, room east of it)
        const T0 = 0.3, x1e = w / 2 - T0 - 0.15, x0e = Math.max(-w / 2 + T0 + 3.15, 1), cx = (x0e + x1e) / 2, zb = -d / 2 + T0 + 0.15, zf = d / 2 - T0 - 0.15;
        const [lx, lz] = kind === 'restaurant' ? [cx, zb + 1.95] : kind === 'cafe' ? [cx + 1, zb + 2.0] : kind === 'shop' ? [cx, zf - 3.3] : kind === 'salon' ? [cx - 1.2, zf - 2.8] : [cx, zf - 2.6];
        const co = Math.cos(yaw), si = Math.sin(yaw), px = x + lx * co + lz * si, pz = z - lx * si + lz * co;
        ent('actor.brawler', px, pz, yaw + Math.PI, {}, 0.13, { tags: ['world', 'civilian'], state: { patrol: [[px, pz]], kind: 'staff', place: kind, look: Math.floor(rnd() * 1e6) } });
      }
      if (r && r.ok) { stats.buildings++; stats.kinds[kind] = (stats.kinds[kind] || 0) + 1; if (want) { door(x, z, yaw, [w, h, d]); stats.enterable[kind] = (stats.enterable[kind] || 0) + 1; } else stats.closed++; }
      if (r && !r.ok) (stats.errors = stats.errors || []).push(r.msg || r.code);
      return r;
    };
    // one block: two opposite sides lined with lots (rows run along x or z by the seed), a courtyard strip between, planting in it
    const doors = [], must = ['shop', 'salon', 'restaurant', 'cafe', 'home'].sort(() => rnd() - 0.5);   // every city has at least one of each street kind
    const ZONE = { plaza: 'core', downtown: 'core', commercial: 'mid', industrial: 'mid', residential: 'outer', suburb: 'outer' };
    const furnX = (() => {
      const near = (x, z, yaw, length) => { const a = []; for (const [dx, dz] of doors) { const lx = yaw === 0 ? dx - x : dz - z, off = yaw === 0 ? dz - z : dx - x; if (Math.abs(off) < 10 && Math.abs(lx) < length / 2 + 3) a.push(+(yaw === 0 ? lx : -lx).toFixed(2)); } return a.join(','); };
      const furn = (x, z, yaw, length, wd) => {
        const record = ent('district.furniture', x, z, yaw, { length, width: wd, seed: Math.floor(rnd() * 99999), density: 0.8 + rnd() * 0.8, avoid: near(x, z, yaw, length), loose: true, models: useModels });
        if (!record.ok) return;
        const { looseProps } = app.entities.rt.get(record.id);
        const co = Math.cos(yaw), si = Math.sin(yaw);
        for (const prop of looseProps) streetProp(prop.kind, x + prop.x * co + prop.z * si, z - prop.x * si + prop.z * co, yaw + prop.yaw, prop.y);
      };
      return furn;
    })();
    // 2. roads: one entity per segment between junctions, so kerbs and pavements stop at the crossing road instead of cutting through it
    for (const r of plan.roads) for (const s of r.segs) {
      const mid = (s.a + s.b) / 2, len = s.b - s.a; if (len < 6) continue;
      if (r.axis === 'x') ent('district.road', mid, r.pos, 0, { length: len, width: r.width, dashed: r.kind !== 'secondary' }); else ent('district.road', r.pos, mid, Math.PI / 2, { length: len, width: r.width, dashed: r.kind !== 'secondary' });
      if (r.kind !== 'arterial' || true) { const off = r.hw + 1.6; if (r.axis === 'x') ent('district.streetline', mid, r.pos + off, 0, { length: len, spacing: r.kind === 'arterial' ? 16 : 24, palms: false, lamps: true, seed: Math.floor(mid) & 255 }); else ent('district.streetline', r.pos + off, mid, Math.PI / 2, { length: len, spacing: r.kind === 'arterial' ? 16 : 24, palms: false, lamps: true, seed: Math.floor(mid) & 255 }); }
    }
    // petrol stations announce themselves: a tall pylon sign (brand panel over a price board) at the street corner, visible from the next junction
    for (const b of plan.blocks) if (b.role === 'petrol') { const px = b.rect[0] + 1.6, pz = b.rect[3] - 1.6; box(px, pz, [[0, 0, 0, 0.45, 9.5, 0.45, 'metal', true], [0, 9.5, 0, 3.4, 1.7, 0.4, 'signRed', false], [0, 7.6, 0, 3.0, 1.7, 0.36, 'signCream', false], [0, 7.6, 0.2, 2.6, 0.18, 0.05, 'signGreen', false], [0, 8.05, 0.2, 2.6, 0.18, 0.05, 'signAmber', false], [0, 8.5, 0.2, 2.6, 0.18, 0.05, 'signBlack', false], [0, 9.5, 0.22, 2.4, 0.5, 0.05, 'signCream', false]], 'petrol sign'); }
    // 2b. junction detail: zebra crossings on every arm and signal heads on the arterial and secondary crossings (one cluster per junction keeps the entity count down)
    for (let i = 0; i < plan.lines.length; i++) for (let j = 0; j < plan.lines.length; j++) {
      const LX = plan.lines[i], LZ = plan.lines[j], bx = [], last = plan.lines.length - 1;
      const arm = (sx, sz) => { // a crossing on the arm leaving the junction towards (sx, sz); bars run along the walking-across axis' perpendicular, as painted
        if (sx) { const x = sx * (LX.hw + 1.8); for (let k = -Math.floor((LZ.hw - 0.5) / 0.95); k <= Math.floor((LZ.hw - 0.5) / 0.95); k++) bx.push([x, 0.058, k * 0.95, 2.6, 0.012, 0.5, 'paint', false]); }
        else { const z = sz * (LZ.hw + 1.8); for (let k = -Math.floor((LX.hw - 0.5) / 0.95); k <= Math.floor((LX.hw - 0.5) / 0.95); k++) bx.push([k * 0.95, 0.058, z, 0.5, 0.012, 2.6, 'paint', false]); }
      };
      if (i > 0) arm(-1, 0); if (i < last) arm(1, 0); if (j > 0) arm(0, -1); if (j < last) arm(0, 1);
      if (LX.kind !== 'street' && LZ.kind !== 'street') for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const px = sx * (LX.hw + 1.0), pz = sz * (LZ.hw + 1.0), fx = -sx;   // pole on the pavement corner, head turned along the nearer road
        bx.push([px, 0, pz, 0.14, 4.4, 0.14, 'metal', true], [px, 3.5, pz, 0.34, 0.95, 0.34, 'dark', false]);
        for (const [m, dy] of [['signRed', 0.3], ['signAmber', 0], ['signGreen', -0.3]]) bx.push([px + fx * 0.19, 3.5 + dy, pz, 0.04, 0.2, 0.2, m, false]);
      }
      if (bx.length) box(LX.pos, LZ.pos, bx, 'junction ' + i + ',' + j);
    }
    // 2c. planting is designed: every street tree stands in a kerbed pit, every other palm in a planter bed or a park (plan.green); each bed gets a low concrete kerb and a soil top
    { const kerb = (rc, bx) => { const w = rc.x1 - rc.x0, d = rc.z1 - rc.z0, cx = (rc.x0 + rc.x1) / 2, cz = (rc.z0 + rc.z1) / 2, t = 0.14; bx.push([cx, 0, rc.z0 + t / 2, w, 0.32, t, 'concrete', false], [cx, 0, rc.z1 - t / 2, w, 0.32, t, 'concrete', false], [rc.x0 + t / 2, 0, cz, t, 0.32, d - 2 * t, 'concrete', false], [rc.x1 - t / 2, 0, cz, t, 0.32, d - 2 * t, 'concrete', false], [cx, 0, cz, w - 2 * t, 0.12, d - 2 * t, 'plant', false]); };
      for (const b of plan.blocks) if (b.planters && b.planters.length) { const bx = []; for (const rc of b.planters) kerb({ x0: rc.x0 - b.cx, z0: rc.z0 - b.cz, x1: rc.x1 - b.cx, z1: rc.z1 - b.cz }, bx); box(b.cx, b.cz, bx, 'planters'); }
      if (plan.pits.length) { const bx = []; for (const rc of plan.pits) kerb(rc, bx); box(0, 0, bx, 'tree pits'); }
      for (const t of plan.trees) if (t.pit) app.palms.add(t.x, t.z, t.s, rnd() * 6.28); }
    // 3. blocks: parcels, buildings, props, parked cars
    for (const b of plan.blocks) {
      const [x0, z0, x1, z1] = b.rect; for (const [sx, sz] of [[x0 - 1.2, z0 - 1.2], [x1 + 1.2, z0 - 1.2], [x0 - 1.2, z1 + 1.2], [x1 + 1.2, z1 + 1.2]]) walk.push([sx, sz]);
      for (const p of b.parcels) {
        if (p.kind === 'building') lot(p.cx, p.cz, p.yaw, p.w, p.d, ZONE[b.role] || 'mid', b.role === 'industrial' ? 'warehouse' : undefined, p.h);
        else if (p.kind === 'store') ent('retail.convenience', p.cx, p.cz, p.yaw, { width: p.w, depth: p.d, height: 3.4, seed: plan.seed + b.i * 7 + b.j });
        else if (p.kind === 'canopy') { const hw = p.w / 2, hd = p.d / 2, bx = [[0, p.y, 0, p.w, 0.7, p.d, 'concrete', true], [0, p.y + 0.7, 0, p.w - 0.6, 0.12, p.d - 0.6, 'dark', false], [0, p.y - 0.08, 0, p.w - 1.2, 0.08, p.d - 1.2, 'lamp', false]]; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx.push([sx * (hw - 1.2), 0, sz * (hd - 1.2), 0.5, p.y, 0.5, 'metal', true]); box(p.cx, p.cz, bx, 'canopy'); }
      }
      for (const p of b.props) {
        if (p.t === 'palm') app.palms.add(p.x, p.z, p.planter ? p.s : 0.7 + rnd() * 0.6, rnd() * 6.28);
        else if (p.t === 'crate') ent('prop.crate', p.x, p.z, rnd()); else if (p.t === 'barrel') ent('prop.barrel', p.x, p.z, 0);
        else if (p.t === 'boulder') ent('prop.boulder', p.x, p.z, rnd() * 6, { r: 0.6 + rnd() * 0.6 });
        else if (p.t === 'dumpster') { box(p.x, p.z, [[0, 0, 0, 2.0, 1.15, 1.05, 'metal', true], [0, 1.15, 0, 2.05, 0.1, 1.1, 'dark', false]], 'dumpster'); }
        else if (p.t === 'bin') streetProp('bin', p.x, p.z, rnd() * 6, 0);
        else if (p.t === 'camp') {
          // a squatters' camp: two tents, a bedroll, a fire barrel and crates, with three people who do not want you there
          box(p.x, p.z, [[-1.6, 0, 0.2, 1.7, 0.2, 1.1, 'fabric', false], [-1.6, 0.2, 0.2, 1.3, 0.55, 0.9, 'fabric', false], [1.6, 0, -0.3, 1.5, 0.18, 1.0, 'linen', false], [1.6, 0.18, -0.3, 1.1, 0.5, 0.8, 'fabric', false], [0, 0, 0.9, 1.3, 0.06, 0.6, 'duvet', false]], 'camp');
          ent('prop.barrel', p.x + 0.2, p.z - 0.8, 0); ent('prop.crate', p.x - 0.4, p.z + 1.0, 0.4);
          for (let k = 0; k < 3; k++) ent('actor.brawler', p.x + (k - 1) * 1.8, p.z + (rnd() - 0.5) * 1.6, rnd() * 6.28, {}, 0.13, { tags: ['world', 'homeless'], state: { patrol: [[p.x - 3, p.z], [p.x + 3, p.z], [p.x, p.z + 1.2]] } });
        }
        else if (p.t === 'pump') ent('interact.pump', p.x, p.z, p.yaw || 0, { fuel: 'petrol', price: 23.5 });
      }
      for (const c of b.cars) { const r = ent('vehicle.car', c.x, c.z, c.yaw, { color: CAR_COLORS[Math.floor(rnd() * 6)], model: c.model }); if (b.role === 'police') cops.push([c.x + 2, c.z - 3]); }
    }
    for (const r of plan.roads) for (const s of r.segs) { const len = s.b - s.a; if (len < 10) continue; const mid = (s.a + s.b) / 2; if (r.axis === 'x') furnX(mid, r.pos, 0, len - 1, r.width); else furnX(r.pos, mid, Math.PI / 2, len - 1, r.width); }
    // curbside parking on streets: spots come from the plan, already checked against every building, interior and planter (carspawn.js)
    for (const c of plan.curbCars) ent('vehicle.car', c.x, c.z, c.yaw, { color: CAR_COLORS[Math.floor(rnd() * 6)], model: c.model });
    // elevated highway on pillars along the north edge, when it fits on the terrain
    const hz = -plan.half - 14; if (Math.abs(hz) + 6 < 124) { ent('district.road', 0, hz, 0, { length: plan.half * 2 + 20, dashed: true }, 7); for (let x = -plan.half - 8; x <= plan.half + 8; x += 16) bld(x, hz, 0, 1.6, 7, 1.6, 'stucco2', 1); }
    // people: civilians on the sidewalks, police at the station, a few street toughs
    // people: civilians with a sidewalk route (tag + patrol state; Play turns them into Civilian brains), police at the station, a few street toughs
    // a living street: commuters, joggers on long routes, people standing about (often in pairs, talking), hurried office workers, road crews and the odd kid
    const PKINDS = [['walker', 40], ['hurried', 14], ['jogger', 8], ['loiterer', 18], ['worker', 6], ['kid', 4], ['talker', 10]], KT = PKINDS.reduce((t, k) => t + k[1], 0), pickKind = () => { let r = rnd() * KT; for (const [k, w] of PKINDS) { if ((r -= w) < 0) return k; } return 'walker'; };
    for (let i = 0; i < 16 + n * 11; i++) {
      const w = walk[Math.floor(rnd() * walk.length)]; let kind = pickKind();
      const nearby = walk.filter(q => Math.hypot(q[0] - w[0], q[1] - w[1]) <= (kind === 'jogger' ? 140 : kind === 'loiterer' || kind === 'talker' ? 8 : 60));
      const mk = (kx, kk, px, pz) => ent('actor.brawler', px, pz, rnd() * 6.28, {}, 0.13, { tags: ['world', 'civilian'], state: { patrol: nearby.length ? nearby : [w], kind: kx, look: Math.floor(rnd() * 1e6) } });
      if (kind === 'talker') { mk('loiterer', 0, w[0], w[1]); mk('loiterer', 0, w[0] + 1.1, w[1] + 0.4); continue; }
      mk(kind, 0, w[0] + rnd() * 2, w[1] + rnd() * 2);
    }
    cops.forEach(([x, z]) => ent('actor.heavy', x, z, Math.PI, {}, 0, { tags: ['world', 'police'], state: { patrol: [[x, z], [x + 2, z + 1]] } }));
    const far = plan.blocks.filter(b => b.ring === Math.max(...plan.blocks.map(q => q.ring)))[0] || plan.blocks[0]; enemies([[far.cx + 6, far.cz + 6], [far.cx - 8, far.cz + 4]]);
    plan.fixedCars.forEach((c, i) => ent('vehicle.car', c.x, c.z, c.yaw, { color: CAR_COLORS[i % 6], model: ['coupe', 'utility'][i % 2] })); loot([[4, 4], [-6, -8]]);
  }
  function island() { cars([[6, 0], [10, 4]]); enemies([[14, -10], [20, 6], [-6, 18]]); loot([[3, 3], [5, -4]]); }
  function desert() {
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 24 + rnd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r; ent('prop.boulder', x, z, rnd() * 6, { r: 0.8 + rnd() * 2.2 }); }
    cars([[8, 2], [12, -4], [-10, 6]]); enemies([[18, 12], [-20, -10], [26, -18], [-8, 26], [30, 30]]); loot([[3, 3], [-4, 4], [5, -5]]);
  }
  function highlands() {
    for (let i = 0, t = 0; i < 70 && t < 800; t++) { const x = (rnd() - 0.5) * 190, z = (rnd() - 0.5) * 190, h = g(x, z); if (h < 2 || h > 18 || Math.hypot(x, z) < 14 || app.terrain.nAt(x, z).y < 0.85) continue; app.palms.add(x, z, 0.8 + rnd() * 0.7, rnd() * 6.28); i++; }
    cars([[7, 3]]); enemies([[16, 10], [-18, 8], [10, -20]]); loot([[3, 3], [-4, -3]]);
  }
  const cars = list => list.forEach(([x, z], i) => ent('vehicle.car', x, z, rnd() * 6.28, { color: CAR_COLORS[i % 6], model: ['coupe', 'utility', 'compact'][i % 3] }));
  const enemies = list => list.forEach(([x, z], i) => ent('actor.' + (i % 3 === 2 ? 'heavy' : 'brawler'), x, z, rnd() * 6.28));
  const loot = list => list.forEach(([x, z], i) => ent('pickup.weapon', x, z, 0, { def: ['rifle', 'shotgun', 'pistol'][i % 3] }, 0.6));

  function create(kind, opts = {}) {
    const b = BIOMES.find(x => x[0] === kind); if (!b) return { ok: false, code: 'world.biome', msg: 'Pick one of: ' + BIOMES.map(x => x[0]).join(', '), path: 'biome' };
    // every world gets a random seed unless one is given; the same seed rebuilds the same world (kept in app.worldGen and saved with the project)
    const given = opts.seed != null && opts.seed !== '' && Number.isFinite(+opts.seed), sd = given ? Math.max(1, Math.abs(Math.floor(+opts.seed)) % 2147483646) : 1 + Math.floor(Math.random() * 2147483645);
    seed = sd; app.worldGen = { kind, seed: sd, size: opts.size || 5 }; app.setMode && app.mode === 'explore' && app.setMode('edit');
    app.newScene(kind === 'island' ? 'coast' : kind); if (kind === 'desert' && app.sandw) app.sandw.buildDesert();   // dunes are poured sand relaxed to its angle of repose
    app.name = b[1];
    if (app.env) { app.env.grade = kind === 'city' ? { hemi: 0.62, env: 0.7, sun: 1.12 } : null; app.env.set({}); }
    if (kind !== 'blank') { core.muted = true; try { ({ city, island, desert, highlands })[kind](opts); } finally { core.muted = false; } }
    app.sandy = kind === 'desert';
    if (kind !== 'blank') app._birds = addBirds(app, THREE);
    core.hist = []; core.ptr = 0; app.spawn = [0, 0, Math.PI, kind === 'city' ? g(0, 0) + .12 : 0]; if (kind === 'island') app.spawn = app.defaultSpawn();
    if (kind === 'city' && city.flat) { const f = city.flat; app.spawn = [f.spawn[0], f.spawn[1], f.face, g(f.x, f.z) + .45]; }   // you start in your own flat
    app.player.respawn(...app.spawn);
    if (kind === 'city') {
      app.cam.target.copy(app.player.pos);
      app.cam.target.y += 1.5 * app.player.scale;
      app.rig.setView(app.spawn[2] + Math.PI, city.flat ? .22 : .19, city.flat ? 2.6 : 5.2);
    }
    app.rig.snap();
    ui.render(); ui.updHist(); ui.brand(); dock.sync();
    if (kind !== 'blank') app.setMode('explore');
    ui.say(b[1] + ' ready (seed ' + sd + '). Open + to spawn enemies, cars and weapons.', 7000); app.events && app.events.emit('world.built', { biome: kind, seed: sd });
    return { ok: true, msg: b[1] + ' built', seed: sd, ...(kind === 'city' && city.stats ? { stats: city.stats } : {}) };
  }

  function reroll() { const g = app.worldGen; if (!g) return { ok: false, code: 'world.noseed', msg: 'Build a world first (biome.build), then re-roll it.' }; return create(g.kind, { size: g.size }); }
  // ---- quick spawn in front of the player ----
  function spawn(what, dist = 6) {
    if (app.geo && app.geo.active && app.geo.spawnItem) return app.geo.spawnItem(what, dist);   // the streamed world places things on its own street (open-world/manager.js)
    const P = app.player; if (!P) return { ok: false, msg: 'No player yet' };
    const yaw = P.ryaw ?? P.yaw ?? 0, d = Math.max(2, Math.min(40, +dist || 6)), x = P.pos.x + Math.sin(yaw) * d, z = P.pos.z + Math.cos(yaw) * d, face = yaw + Math.PI;
    const live = app.lv && app.lv.rt, E = app.entities;
    let sx = x, sz = z, sface = face;
    if (app.cityPlan && app.terrain.preset === 'city' && SPAWN.Vehicles.some(i => i[0] === what)) {   // a summoned car never appears inside a building, planter or on a footprint: the nearest legal lane, bay or driveway
      const fps = footprints(app.cityPlan), others = [...E.recs.values()].filter(q => q.prefab === 'vehicle.car').map(q => ({ x: q.transform.position[0], z: q.transform.position[2], yaw: q.transform.rotation[1] - Math.PI / 2 }));
      const spot = findCarSpot(app.cityPlan, fps, (px, pz) => app.terrain.surfAt(px, pz), P.pos.x, P.pos.z, yaw, others, d);
      if (!spot) return { ok: false, code: 'spawn.nospot', msg: 'No free road or bay near you for a car. Walk to a street and try again.' };
      sx = spot.x; sz = spot.z; sface = spot.yaw;
    }
    const hide = id => { const rt = E.rt.get(id); if (live && rt && rt.object) { rt.object.visible = false; live.hidden.push(rt.object); } return rt; };
    const kind = Object.entries(SPAWN).find(([, l]) => l.some(i => i[0] === what)); if (!kind) return { ok: false, code: 'spawn.unknown', msg: 'Unknown "' + what + '"', path: 'what' };
    let r;
    if (kind[0] === 'Enemies') { r = ent('actor.' + what, x, z, face); if (r.ok && live) { hide(r.id); const e = app.combat.add(what, x, z, face); e.fromEntity = r.id; live.actors.push(e); } }
    else if (kind[0] === 'Vehicles') { const color = CAR_COLORS[Math.floor(RND() * 6)]; r = ent('vehicle.car', sx, sz, sface + (sx === x && sz === z ? Math.PI / 2 : 0), { color, model: what }); if (r.ok && live) { const rt = hide(r.id); const car = new Car(app, sx, g(sx, sz), sz, sface + (sx === x && sz === z ? Math.PI / 2 : 0), { color, profile: what, id: r.id }); car.fromEntity = r.id; if (rt) rt.liveObject = car.mesh; live.cars.push(car); } }
    else if (kind[0] === 'Weapons') { r = ent('pickup.weapon', x, z, 0, { def: what }, 0.6); if (r.ok && live) live.pick.push({ r: E.get(r.id), o: E.rt.get(r.id).object, k: what, on: true, back: 0 }); }
    else if (what === 'health' || what === 'ammo') { r = ent('pickup.' + what, x, z, 0, {}, 0.6); if (r.ok && live) live.pick.push({ r: E.get(r.id), o: E.rt.get(r.id).object, k: what, on: true, back: 0 }); }
    else { const rad = what === 'boulder' ? 1.1 : what === 'crate' ? 0.5 : 0.45; r = ent('prop.' + what, x, z, 0, what === 'boulder' ? { r: rad } : {}); if (r.ok && live) { hide(r.id); const b = app.boulders.add(x, g(x, z) + rad * 1.05 + 0.4, z, rad, undefined, what); b.fromEntity = r.id; live.props && live.props.push(b); } }
    if (r && r.ok) { app.fx && app.fx.play('pickup', 0.4); ui.updHist && ui.updHist(); }
    return r;
  }

  // ---- the dock: one + button, a glass sheet with World / Spawn / Sky ----
  const root = document.getElementById('ui') || document.body;
  const btn = document.createElement('button'); btn.className = 'n0-dock-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Build menu'); btn.innerHTML = '<span>+</span>';
  const sheet = document.createElement('div'); sheet.className = 'n0-dock'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Build menu'); sheet.hidden = true;
  let tab = 'Spawn';
  const render = () => {
    const t = app.env ? app.env.p.time : 12, rain = app.weather ? app.weather.target ?? 0 : 0;
    sheet.innerHTML = `<div class="n0-dock-tabs">${['World', 'Spawn', 'Sky'].map(x => `<button data-tab="${x}" aria-pressed="${x === tab}">${x}</button>`).join('')}<button class="n0-dock-x" data-close aria-label="Close">×</button></div>` +
      (tab === 'World' ? `<p class="n0-dock-note">Build a new world. It replaces this scene.</p><label class="n0-dock-row">Seed <input type="text" inputmode="numeric" data-seed placeholder="random" value="${app.worldGen ? app.worldGen.seed : ''}" aria-label="World seed"><button data-reroll>Re-roll</button></label><div class="n0-dock-grid big">${BIOMES.map(([id, n, d]) => `<button data-biome="${id}" class="n0-b-${id}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`
      : tab === 'Spawn' ? Object.entries(SPAWN).map(([cat, l]) => `<div class="n0-dock-cat">${cat}</div><div class="n0-dock-grid">${l.map(([id, n]) => `<button data-spawn="${id}">${n}</button>`).join('')}</div>`).join('') + `<p class="n0-dock-note">Appears in front of you. ${app.lv && app.lv.rt ? 'Live now.' : 'Goes live when you Play.'}</p>`
      : `<label class="n0-dock-row">Time <input type="range" min="0" max="24" step="0.1" value="${t}" data-env="time"></label><label class="n0-dock-row">Clouds <input type="range" min="0" max="1" step="0.01" value="${app.env ? app.env.p.cloud : 0.3}" data-env="cloud"></label><label class="n0-dock-row">Rain <input type="range" min="0" max="1" step="0.05" value="${rain}" data-rain></label><div class="n0-dock-grid">${[['Dawn', 6.2], ['Noon', 12.5], ['Golden', 18], ['Night', 22.5]].map(([n, v]) => `<button data-time="${v}">${n}</button>`).join('')}</div>`);
  };
  const open = v => { sheet.hidden = !v; btn.setAttribute('aria-expanded', String(v)); btn.classList.toggle('on', v); if (v) render(); app.haptic && app.haptic(); };
  btn.onclick = () => open(sheet.hidden);
  sheet.addEventListener('pointerdown', e => e.stopPropagation()); sheet.addEventListener('wheel', e => e.stopPropagation());
  sheet.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close != null) return open(false);
    if (b.dataset.tab) { tab = b.dataset.tab; render(); return; }
    if (b.dataset.reroll != null) { open(false); reroll(); return; }
    if (b.dataset.biome) { open(false); const sv = sheet.querySelector('[data-seed]'); create(b.dataset.biome, { seed: sv && sv.value.trim() !== '' && app.worldGen && String(app.worldGen.seed) !== sv.value.trim() ? sv.value.trim() : undefined }); return; }
    if (b.dataset.spawn) { const r = spawn(b.dataset.spawn); if (r && r.ok === false) ui.toast(r.msg); else { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } return; }
    if (b.dataset.time) { core.exec({ cmd: 'environment.set', time: +b.dataset.time }); render(); }
  });
  sheet.addEventListener('input', e => { const i = e.target; if (i.dataset.env) core.exec({ cmd: 'environment.set', [i.dataset.env]: +i.value }); else if (i.dataset.rain != null) core.exec({ cmd: 'weather.set', rain: +i.value }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { open(false); return; } if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) open(sheet.hidden); });
  root.append(btn, sheet);
  const dock = { sync() { const show = !ui.startOpen && app.mode === 'explore' && !(app.phone && app.phone.open); btn.style.display = show ? '' : 'none'; if (!show && !sheet.hidden) open(false); } };
  setInterval(() => dock.sync(), 400);
  return { create, reroll, spawn, BIOMES, SPAWN, open, dock };
}
