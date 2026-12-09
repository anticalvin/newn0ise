// World builder: one call makes a whole, playable world (city, island, desert, highlands, blank), and the spawn dock drops enemies, vehicles,
// weapons and props in front of the player. Everything goes through core.exec / entity records, so it saves, undoes and plays like hand-built levels.
// While playing, a spawn is also made live at once (fighter, car, pickup) so you never have to stop to try it.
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
  Weapons: [['pistol', 'Pistol'], ['rifle', 'Rifle'], ['shotgun', 'Shotgun'], ['repeater', 'Repeater']],
  Props: [['crate', 'Crate'], ['barrel', 'Barrel'], ['boulder', 'Boulder'], ['health', 'Health'], ['ammo', 'Ammo']],
};
const CAR_COLORS = ['#c0392b', '#2f7fb8', '#d6a52c', '#e8e4dc', '#1d1f22', '#5fa86a'];

import * as THREE from 'three';
import { addBirds } from './citylife.js';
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
    const n = 3, P = 48, half = (n * P) / 2, L = n * P + 8, roads = [];
    for (let i = 0; i <= n; i++) roads.push(-half + i * P);
    // CONNECTED network: a kerbed crossroads cell at every intersection (12.8 m = carriageway + both pavements) and road segments that run from cell edge to cell edge,
    // plus short stubs past the outer cells. No overlapping roads, no z-fighting offsets, no pavement running through a junction.
    const CELL = 12.8, seg = P - CELL;
    for (const x of roads) for (const z of roads) ent('district.junction', x, z, 0, { size: CELL, corners: true, road: 8.4 });
    for (const z of roads) {
      for (let i = 0; i < roads.length - 1; i++) ent('district.road', (roads[i] + roads[i + 1]) / 2, z, 0, { length: seg, dashed: true });
      for (const sgn of [-1, 1]) ent('district.road', sgn * (half + CELL / 2 + 5), z, 0, { length: 10, dashed: false });
    }
    for (const x of roads) {
      for (let i = 0; i < roads.length - 1; i++) ent('district.road', x, (roads[i] + roads[i + 1]) / 2, Math.PI / 2, { length: seg, dashed: true });
      for (const sgn of [-1, 1]) ent('district.road', x, sgn * (half + CELL / 2 + 5), Math.PI / 2, { length: 10, dashed: false });
    }
    // ---- the seeded lot generator: every block is subdivided into frontage lots whose kind, size, facade, roof and enterability come from the seed ----
    const KW = {   // kind weights by zone
      core:  [['office', .26], ['shop', .18], ['restaurant', .16], ['cafe', .14], ['salon', .1], ['flats', .16]],
      mid:   [['shop', .2], ['cafe', .14], ['restaurant', .14], ['salon', .11], ['home', .13], ['flats', .15], ['office', .06], ['warehouse', .07]],
      outer: [['home', .5], ['flats', .2], ['shop', .08], ['cafe', .07], ['warehouse', .1], ['salon', .05]],
    };
    const roll = list => { let r = rnd(), k = list[0][0]; for (const [n, w] of list) { if ((r -= w) <= 0) { k = n; break; } } return k; };
    const stats = city.stats = { kinds: {}, enterable: {}, buildings: 0, closed: 0 }, firstEnt = {};
    const doors = [], must = ['shop', 'salon', 'restaurant', 'cafe', 'home'].sort(() => rnd() - 0.5);   // every city has at least one of each street kind
    // street furniture on every road segment, kept clear of every door (positions collected while the lots were built)
    const furnAll = () => {
      const near = (x, z, yaw, length) => { const a = []; for (const [dx, dz] of doors) { const lx = yaw === 0 ? dx - x : dz - z, off = yaw === 0 ? dz - z : dx - x; if (Math.abs(off) < 10 && Math.abs(lx) < length / 2 + 3) a.push(+(yaw === 0 ? lx : -lx).toFixed(2)); } return a.join(','); };
      const furn = (x, z, yaw, length) => {
        const record = ent('district.furniture', x, z, yaw, { length, width: 8.4, seed: Math.floor(rnd() * 99999), density: 0.8 + rnd() * 0.8, avoid: near(x, z, yaw, length), loose: true });
        if (!record.ok) return;
        const { looseProps } = app.entities.rt.get(record.id);
        const co = Math.cos(yaw), si = Math.sin(yaw);
        for (const prop of looseProps) streetProp(prop.kind, x + prop.x * co + prop.z * si, z - prop.x * si + prop.z * co, yaw + prop.yaw, prop.y);
      };
      for (const z of roads) for (let i = 0; i < roads.length - 1; i++) furn((roads[i] + roads[i + 1]) / 2, z, 0, seg - 1);
      for (const x of roads) for (let i = 0; i < roads.length - 1; i++) furn(x, (roads[i] + roads[i + 1]) / 2, Math.PI / 2, seg - 1);
    };
    const door = (x, z, yaw, size) => { doors.push([x + (size[2] / 2) * Math.sin(yaw), z + (size[2] / 2) * Math.cos(yaw)]); const dz = size[2] / 2 - 0.15; ent('interact.door', x + dz * Math.sin(yaw), z + dz * Math.cos(yaw), yaw, { width: 1.4, height: 2.3 }); };
    const lot = (x, z, yaw, w, d, zone, wantKind) => {
      const kind = wantKind || (must.length && rnd() < 0.6 ? must.shift() : roll(KW[zone])), K = KINDS[kind], core = zone === 'core', bs = Math.floor(rnd() * 99999);
      let h = K.commercial ? 6.6 + Math.floor(rnd() * (core ? 5 : 3)) * 3.3 : kind === 'home' ? 6.6 + Math.floor(rnd() * 2) * 3.3 : kind === 'warehouse' ? 5 + rnd() * 3 : kind === 'office' ? 14 + Math.floor(rnd() * (core ? 7 : 3)) * 3.3 : 9.9 + Math.floor(rnd() * (core ? 6 : 3)) * 3.3;
      const fit = K.enterable && w >= 8.5 && d >= 11.5, want = fit && (!firstEnt[kind] || rnd() < (K.commercial ? 0.5 : 0.38));
      if (want) { firstEnt[kind] = 1; h = Math.max(6.6, Math.round(h / 3.3) * 3.3); }
      const wall = wallFor(rnd, kind);
      const r = ent('district.building', x, z, yaw, { size: [w, h, d], wall, seed: bs, kind, enterable: !!want, sky: 0 });
      if (r && r.ok) { stats.buildings++; stats.kinds[kind] = (stats.kinds[kind] || 0) + 1; if (want) { door(x, z, yaw, [w, h, d]); stats.enterable[kind] = (stats.enterable[kind] || 0) + 1; } else stats.closed++; }
      if (r && !r.ok) (stats.errors = stats.errors || []).push(r.msg || r.code);
      return r;
    };
    // one block: two opposite sides lined with lots (rows run along x or z by the seed), a courtyard strip between, planting in it
    const block = (bx, bz, zone) => {
      const horiz = rnd() < 0.5, E = 17.2, along = 35.2 - 0.8;
      for (const sgn of [-1, 1]) {
        let pos = -along / 2, used = 0; const maxD = 11.5 + Math.floor(rnd() * 4);   // depth of this row
        while (along - used >= 8.5) {
          let w = 8.5 + rnd() * 7.5; if (along - used - w < 8.5) w = along - used; const c = pos + w / 2, d = Math.min(maxD, 11.5 + rnd() * 4.5);
          // rows along x: sgn=+1 is the +z side (faces +z, yaw 0), -1 the -z side (faces -z); rows along z: +x side faces +x
          if (horiz) lot(bx + c, bz + sgn * (E - d / 2), sgn > 0 ? 0 : Math.PI, w, d, zone); else lot(bx + sgn * (E - d / 2), bz + c, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, w, d, zone);
          pos += w; used += w;
        }
      }
      for (let i = 0, n = 2 + Math.floor(rnd() * 4); i < n; i++) { const u = (rnd() - 0.5) * 30, v = (rnd() - 0.5) * 3.4; app.palms.add(bx + (horiz ? u : v), bz + (horiz ? v : u), 0.6 + rnd() * 0.5, rnd() * 6.28); }
    };
    const walls = ['stucco1', 'stucco2', 'stucco3', 'brick'], bld = (x, z, yaw, w, h, d, wall) => ent('district.building', x, z, yaw, { size: [w, h, d], wall: wall || walls[Math.floor(rnd() * 4)], sky: Math.floor(h / 8), seed: Math.floor(rnd() * 99999) });
    const blocks = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -half + P / 2 + i * P, z = -half + P / 2 + j * P; if (Math.abs(x) < 1 && Math.abs(z) < 1) continue; blocks.push([x, z]); }
    blocks.sort(() => rnd() - 0.5); const roles = ['petrol', 'police', 'parking', 'park'], walk = [], cops = [];
    blocks.forEach(([bx, bz], k) => {
      const dist = Math.hypot(bx, bz) / P, role = roles[k] || (dist < 1.2 ? 'core' : dist < 2.1 ? 'mid' : 'outer'); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) walk.push([bx + sx * 21, bz + sz * 21]);
      if (role === 'core' || role === 'mid' || role === 'outer') block(bx, bz, role);
      else if (role === 'park') { for (let i = 0; i < 16; i++) { const x = bx + (rnd() - 0.5) * 34, z = bz + (rnd() - 0.5) * 34; app.palms.add(x, z, 0.7 + rnd() * 0.6, rnd() * 6.28); } for (let i = 0; i < 4; i++) ent('prop.boulder', bx + (rnd() - 0.5) * 26, bz + (rnd() - 0.5) * 26, rnd() * 6, { r: 0.6 + rnd() * 0.6 }); }
      else if (role === 'petrol') { bld(bx + 10, bz + 10, Math.PI, 9, 4, 7, 'stucco3'); for (const [px, pz] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) bld(bx + px, bz + pz, 0, 0.6, 5, 0.6, 'stucco2'); ent('district.building', bx, bz, 0, { size: [15, 0.7, 11], wall: 'stucco1', sky: 0, seed: 1 }, 5); for (const px of [-3, 3]) ent('prop.barrel', bx + px, bz, 0); cars([[bx - 3, bz + 1.5]]); }
      else if (role === 'police') { bld(bx, bz - 6, 0, 22, 9, 16, 'brick'); [[bx - 6, bz + 10], [bx, bz + 10], [bx + 6, bz + 10]].forEach(([x, z]) => ent('vehicle.car', x, z, Math.PI / 2, { color: ['#1d1f22', '#e8e4dc'][cops.length % 2], model: 'coupe' }) && cops.push([x + 2, z - 3])); }
      else if (role === 'parking') { for (let r = -1; r <= 1; r += 2) for (let c = -3; c <= 3; c++) if (rnd() < 0.7) ent('vehicle.car', bx + c * 4, bz + r * 6, r > 0 ? 0 : Math.PI, { color: CAR_COLORS[Math.floor(rnd() * 6)], model: ['coupe', 'compact', 'utility'][Math.floor(rnd() * 3)] }); }
    });
    furnAll();
    // elevated highway on pillars along the north edge
    const hz = -half - 14; ent('district.road', 0, hz, 0, { length: L + 20, dashed: true }, 7); for (let x = -half - 8; x <= half + 8; x += 16) bld(x, hz, 0, 1.6, 7, 1.6, 'stucco2');
    // Stable entity identities and routes are saved with the city.
    for (let i = 0; i < 6 + n * 3; i++) {
      const w = walk[Math.floor(rnd() * walk.length)];
      const nearby = walk.filter(p => Math.hypot(p[0] - w[0], p[1] - w[1]) <= 50);
      ent('actor.brawler', w[0] + rnd() * 2, w[1] + rnd() * 2, rnd() * 6.28, {}, .13, { tags: ['world', 'civilian'], state: { patrol: nearby } });
    }
    cops.forEach(([x, z]) => ent('actor.heavy', x, z, Math.PI, {}, 0, { tags: ['world', 'police'], state: { patrol: [[x, z], [x + 2, z + 1]] } }));
    enemies([[blocks[0][0] + 20, blocks[0][1] + 20], [blocks[1][0] - 20, blocks[1][1] + 20]]);
    cars([[-half, 10], [half, -14], [10, -half], [-14, half]]);
    plaza();

  }
  const streetProp = (kind, x, z, yaw, lift = 0) => ent('district.street-prop', x, z, yaw, { kind }, lift, {
    components: { collider: { type: 'dynamic', material: kind === 'bin' ? 'plastic' : 'wood', ccd: false } },
    tags: ['world', 'street-prop'],
  });
  function plaza() {
    // A playable central forecourt puts vehicles, street props and foot traffic on one route.
    ent('district.slab', 0, 0, 0, { size: [33, .11, 32], mat: 'paving', solid: true });
    ent('district.slab', -5.15, 0, 0, { size: [6.8, .02, 30], mat: 'asphalt', solid: false }, .11);
    for (const z of [-11, -7, -3, 1, 5, 9, 13]) ent('district.slab', -5.15, z, 0, { size: [.11, .02, 1.5], mat: 'paint' }, .132);
    ent('district.streetline', 12, 0, Math.PI / 2, { length: 29, spacing: 8, palms: false, lamps: true }, .11);
    ent('district.streetline', -12, 0, Math.PI / 2, { length: 29, spacing: 8, palms: true, lamps: true }, .11);
    for (const [kind, x, z] of [['bin', -1.5, -5], ['bench', 2, -6.5], ['crate', -1.8, -8], ['bin', -8.7, 3], ['bench', 7, -5]]) streetProp(kind, x, z, Math.PI, .12);
    ent('vehicle.car', -4.1, 2.8, Math.PI, { model: 'compact', color: '#4c9599' }, .12);
    ent('vehicle.car', -9, 7.3, Math.PI, { model: 'utility', color: '#dc9256' }, .12);
    for (const [i, x, z] of [[0, 2, -8], [1, 7, -9], [2, -9, -7], [3, 8, 6]]) ent('actor.brawler', x, z, i, {}, .13, {
      tags: ['world', 'civilian'],
      state: { patrol: [[x, z], [x, 9], [x + 1, 9], [x + 1, -9]] },
    });
    ent('build.breakable', -11, -12, 0, { size: [1.5, 1.1, .2], kind: 'wood', pieces: 10 }, .12);
    ent('pickup.weapon', 1.75, -2.8, 0, { def: 'pistol' }, .65);
    ent('pickup.ammo', 4, -4.8, 0, {}, .65);
    ent('district.road', 0, -24, 0, { length: 33, dashed: true }, .01);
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
    seed = sd; app.worldGen = { kind, seed: sd, size: 3 }; app.setMode && app.mode === 'explore' && app.setMode('edit');
    app.newScene(kind === 'island' ? 'coast' : kind); if (kind === 'desert' && app.sandw) app.sandw.buildDesert();   // dunes are poured sand relaxed to its angle of repose
    app.name = b[1];
    if (kind !== 'blank') { core.muted = true; try { ({ city, island, desert, highlands })[kind](opts); } finally { core.muted = false; } }
    app.sandy = kind === 'desert';
    if (kind !== 'blank') app._birds = addBirds(app, THREE);
    core.hist = []; core.ptr = 0; app.spawn = [0, 0, Math.PI, kind === 'city' ? g(0, 0) + .12 : 0]; if (kind === 'island') app.spawn = app.defaultSpawn();
    app.player.respawn(...app.spawn);
    if (kind === 'city') {
      app.cam.target.copy(app.player.pos);
      app.cam.target.y += 1.5 * app.player.scale;
      app.rig.setView(app.spawn[2] + Math.PI, .19, 5.2);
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
    const P = app.player; if (!P) return { ok: false, msg: 'No player yet' };
    const yaw = P.ryaw ?? P.yaw ?? 0, d = Math.max(2, Math.min(40, +dist || 6)), x = P.pos.x + Math.sin(yaw) * d, z = P.pos.z + Math.cos(yaw) * d, face = yaw + Math.PI;
    const live = app.lv && app.lv.rt, E = app.entities;
    const hide = id => { const rt = E.rt.get(id); if (live && rt && rt.object) { rt.object.visible = false; live.hidden.push(rt.object); } return rt; };
    const kind = Object.entries(SPAWN).find(([, l]) => l.some(i => i[0] === what)); if (!kind) return { ok: false, code: 'spawn.unknown', msg: 'Unknown "' + what + '"', path: 'what' };
    let r;
    if (kind[0] === 'Enemies') { r = ent('actor.' + what, x, z, face); if (r.ok && live) { hide(r.id); const e = app.combat.add(what, x, z, face); e.fromEntity = r.id; live.actors.push(e); } }
    else if (kind[0] === 'Vehicles') { const color = CAR_COLORS[Math.floor(RND() * 6)]; r = ent('vehicle.car', x, z, yaw + Math.PI / 2, { color, model: what }); if (r.ok && live) { const rt = hide(r.id); const car = new Car(app, x, g(x, z), z, yaw + Math.PI / 2, { color, profile: what, id: r.id }); car.fromEntity = r.id; if (rt) rt.liveObject = car.mesh; live.cars.push(car); } }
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
