import {canAuthorMovement,checkMovement,MOVEMENT_PRESETS} from './movement-profile.js';
import {roadGeometry,roadAt} from './driving-road.js';
// Set pieces and game starts for the level creator. A set is a function that lists ordinary entity specs, so whatever it places can be moved, recoloured, deleted and undone like
// anything built by hand. A game start is a whole small level of a type (shooter, platformer, race ...) that plays at once and is meant to be pulled apart.
// Commands: level.kits, level.kit {id, at, yawDeg}, level.start {id}, level.scatter {names, at, radius, count}. The Build panel's "Games and sets" tab draws these lists.
const D = Math.PI / 180, r3 = v => Math.round(v * 1000) / 1000;
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// collects specs in local space; at() moves the origin, so sets can be nested inside games
export function collector(seed = 7) {
  const out = [], st = [{ x: 0, y: 0, z: 0, a: 0 }], K = { rnd: seeded(seed), out };
  const put = (prefab, x, y, z, yaw = 0, parameters = {}, extra = {}) => { const o = st[st.length - 1], c = Math.cos(o.a), s = Math.sin(o.a); out.push({ prefab, parameters, ...extra, position: [r3(o.x + x * c + z * s), r3(o.y + y), r3(o.z - x * s + z * c)], rotation: [0, r3(o.a + yaw * D), 0], ...(extra.scale ? { scale: [].concat(extra.scale).length === 3 ? extra.scale : [extra.scale, extra.scale, extra.scale] } : {}) }); return K; };
  K.put = put;
  K.m = (id, x, z, yaw = 0, o = {}) => put('asset', x, o.y || 0, z, yaw, { assetId: id }, { ...(o.s ? { scale: o.s } : {}), ...(o.tag ? { tags: [].concat(o.tag) } : {}) });
  K.g = (id, x, z, yaw = 0, p = {}, y = 0, tag) => put('gadget.' + id, x, y, z, yaw, p, tag ? { tags: [].concat(tag) } : {});
  const finish = c => ({ '#a9845a': 'wood', '#b98a5a': 'wood', '#a6a39c': 'concrete', '#9aa1ab': 'concrete', '#7f8a92': 'concrete', '#8e98a6': 'concrete', '#8f9298': 'concrete', '#6f6b65': 'brick' })[c] || 'plain';
  K.box = (x, z, w, h, d, color = '#9aa1ab', y = 0, yaw = 0) => put('build.block', x, y, z, yaw, { size: [w, h, d], color, finish: finish(color) });
  K.ramp = (x, z, w, h, d, yaw = 0, color = '#8e98a6', y = 0) => put('build.ramp', x, y, z, yaw, { size: [w, h, d], color, finish: finish(color) });
  K.light = (x, y, z, color = '#ffd9a0', intensity = 24) => put('light.point', x, y, z, 0, { color, intensity });
  K.foe = (x, z, yaw = 0, kind = 'brawler', y = 0) => put('actor.' + kind, x, y, z, yaw, {}, { tags: ['enemy', 'hostile'] });
  K.start = (x, z, yaw = 180, y = 0) => put('spawn.player', x, y, z, yaw);
  K.coins = (n, x0, z0, x1, z1, y = 0) => { for (let i = 0; i < n; i++) { const t = n < 2 ? 0 : i / (n - 1); K.g('collect', x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0, { kind: 'coin' }, y); } return K; };
  K.at = (x, z, yaw, fn, y = 0) => { const o = st[st.length - 1], c = Math.cos(o.a), s = Math.sin(o.a); st.push({ x: o.x + x * c + z * s, y: o.y + y, z: o.z - x * s + z * c, a: o.a + yaw * D }); fn(K); st.pop(); return K; };
  K.row = (n, fn) => { for (let i = 0; i < n; i++) fn(i, n < 2 ? 0 : i / (n - 1)); return K; };
  return K;
}

export const SETS = [
  ['street', 'City street', 'Road, pavements, shops and homes', K => {
    K.box(0, 0, 8, 0.02, 48, '#3c3f44'); for (const s of [-1, 1]) K.box(s * 5.75, 0, 3.5, 0.16, 48, '#a6a39c'); K.row(9, i => K.box(0, -20 + i * 5, 0.16, 0.03, 2.2, '#e9e6df'));
    K.m('building.townhouse', -11.6, -16, 90).m('building.shopfront', -11.1, -4, 90).m('building.townhouse', -11.6, 7, 90).m('building.townhouse', -11.6, 13.2, 90).m('building.shopfront', 11.1, -15, -90).m('building.townhouse', 11.6, -5, -90).m('building.townhouse', 11.6, 1.2, -90).m('building.shopfront', 11.1, 12, -90);
    K.row(4, i => K.m('street.lamp', -4.4, -18 + i * 12, 90, { y: 0.16 }).m('street.lamp', 4.4, -12 + i * 12, -90, { y: 0.16 })); K.m('street.busstop', 6.2, 5.6, -90, { y: 0.16 }).m('street.bin', 4.7, 2.5, 0, { y: 0.16 }).m('street.hydrant', -4.6, 0.5, 90, { y: 0.16 }).m('street.mailbox', -4.8, -9, 90, { y: 0.16 }).m('street.phonebox', 6.6, -10, -90, { y: 0.16 }).m('street.planter', -5.4, 18, 0, { y: 0.16 }).m('vehicle.van', 2.9, 17, 180).m('street.trafficlight', 4.4, -22, 0, { y: 0.16 });
  }],
  ['yard', 'Container yard', 'Cover, height and sight lines', K => {
    K.m('industry.container.red', -9, -6, 0).m('industry.container.blue', -9, -6, 0, { y: 2.6 }).m('industry.container.green', -5.6, -7.5, 8).m('industry.container.open', 4, -8, 90).m('industry.container.blue', 10, -3, 90).m('industry.container.red', 9, 4.5, 0).m('industry.container.green', -7, 7, 90).m('industry.container.red', -7, 7, 90, { y: 2.6 });
    K.m('industry.crate.metal', 0, -2).m('industry.crate.metal', 1.2, -2.3, 12).m('industry.crate.metal', 0.5, -2.2, 5, { y: 1.08 }).m('industry.pallet.loaded', -2.5, 3).m('industry.pallet.loaded', 4.5, 1.5, 20).m('industry.drum', 3, 5).m('industry.drum', 3.6, 5.3).m('industry.drum.fire', -1, 8).m('street.barrier', 1, 6, 0).m('street.barrier', -3.4, -3.5, 90).m('industry.forklift', 6, -3.5, 140).m('industry.sandbags', 0, 12).m('street.scaffold', -2, -11); K.ramp(-3.3, 7, 2, 2.6, 5, -90);
  }],
  ['warehouse', 'Warehouse', 'Walk-in, with racks and an office', K => {
    K.m('building.warehouse', 0, 0); for (const x of [-5.6, -1.9, 1.9, 5.6]) K.m('industry.shelving', x, -5.5, 90).m('industry.shelving', x, -2.3, 90); K.m('industry.forklift', 0, 3, 160).m('industry.pallet.loaded', -5, 4).m('industry.pallet.loaded', -5, 6, 90).m('industry.pallet', 4.4, 4).m('industry.box', 4.4, 4, 10, { y: 0.12 }).m('industry.workbench', 6.9, 7, -90).m('industry.generator', -6.2, 8.5, 90); K.light(0, 5, -4, '#ffe9c4', 40).light(0, 5, 5, '#ffe9c4', 40);
  }],
  ['park', 'Park', 'Trees, paths and somewhere to sit', K => {
    K.box(0, 0, 26, 0.04, 26, '#5f7a4a').box(0, 0, 2.4, 0.06, 26, '#b9a98a').box(0, 0, 26, 0.06, 2.4, '#b9a98a'); [[-8, -8, 'oak'], [8, -9, 'birch'], [-9, 7, 'blossom'], [9, 8, 'oak'], [-4, -10, 'birch'], [5, 10, 'pine'], [-11, 1.9, 'cypress'], [11, -2.2, 'cypress']].forEach(([x, z, t]) => K.m('nature.tree.' + t, x, z, x * 31));
    K.m('street.lamp.old', -1.8, -7).m('street.lamp.old', 1.8, 7).m('street.bench', -2, -4, 90).m('street.bench', 2, 4, -90).m('camp.picnic', 6, -4, 20).m('nature.flowers', -4, 4).m('nature.flowers', -4.8, 4.6).m('nature.bush', 4, -8).m('nature.bush', -6, 10).m('sport.slide', -6, -3.4, 90).m('sport.swing', 6, 5.4).m('street.bin', 1.9, 2.2);
  }],
  ['skatepark', 'Skate park', 'Ramps, rails and a bowl edge', K => {
    K.box(0, 0, 26, 0.04, 20, '#8f9298'); K.m('sport.quarterpipe', -10.5, -3, 90).m('sport.quarterpipe', -10.5, 0.6, 90).m('sport.quarterpipe', 10.5, -3, -90).m('sport.quarterpipe', 10.5, 0.6, -90).m('sport.kicker', -3, -5, 90).m('sport.kicker', 2.6, -5, -90).m('sport.rail', 0, 1.5).m('sport.rail', 0, 4, 0); K.box(0, 7.5, 5, 0.5, 2.4, '#a6a39c').ramp(4, 7.5, 2.4, 0.5, 3, 90).ramp(-4, 7.5, 2.4, 0.5, 3, -90); K.m('street.bench', -6, 9.2, 180).m('street.lamp', 6, 9, 180);
  }],
  ['castle', 'Castle', 'Walls, towers, gate and courtyard', K => {
    for (const [x, z] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) K.m('fantasy.tower', x, z, x > 0 ? 45 : -45); for (let i = 0; i < 4; i++) { const p = -6 + i * 4; K.m('fantasy.wall', p, -11, 180).m('fantasy.wall', -11, p, -90).m('fantasy.wall', 11, p, 90); } K.m('fantasy.wall', -6.4, 11).m('fantasy.wall', 6.4, 11).m('fantasy.gate', 0, 11);
    K.m('farm.well', -4, 2).m('fantasy.throne', 0, -8).m('fantasy.banner', -2, -8.4).m('fantasy.banner', 2, -8.4).m('fantasy.brazier', -3.4, -6).m('fantasy.brazier', 3.4, -6).m('fantasy.anvil', 6, 1).m('fantasy.weaponrack', 7.6, 0, -90).m('fantasy.cart', 5, 6, 30).m('farm.hay.square', -7, 7, 20).m('fantasy.chest', 0, -9.6); K.light(0, 3, -6, '#ffb36b', 30);
  }],
  ['village', 'Village', 'Timber houses round a well', K => {
    K.box(0, 0, 9, 0.04, 9, '#b9a98a'); K.m('farm.well', 0, 0).m('fantasy.house', -8, -6, 40).m('fantasy.house', 7, -8, -30).m('fantasy.house', 9, 4, -90).m('fantasy.house', -9, 5, 90).m('shop.stall', 3.4, -3, -30).m('shop.stall', -3.6, 3.2, 150).m('fantasy.cart', 4, 5, 70).m('camp.signpost', 0, 9).m('nature.tree.oak', -13, 0).m('nature.tree.oak', 12, -2).m('farm.fence', -4, 9).m('farm.fence', -6.5, 9).m('farm.hay', 11, 9, 20).m('street.lamp.old', 2.6, 2.6);
  }],
  ['graveyard', 'Graveyard', 'Crypt, graves and dead trees', K => {
    K.box(0, 0, 22, 0.03, 20, '#4a4f45'); K.m('horror.crypt', 0, -7); for (let i = 0; i < 12; i++) { const x = -7.5 + (i % 4) * 5, z = -1.5 + Math.floor(i / 4) * 3.2; if (Math.abs(x) > 1.2) K.m(i % 5 === 2 ? 'horror.cross' : 'horror.grave', x + K.rnd() * 0.6, z + K.rnd() * 0.5, K.rnd() * 14 - 7); }
    for (let i = 0; i < 11; i++) { K.m('street.fence.iron', -10 + i * 2, -10); if (Math.abs(-10 + i * 2) > 1) K.m('street.fence.iron', -10 + i * 2, 9.9); } for (let i = 0; i < 10; i++) K.m('street.fence.iron', -11, -9 + i * 2, 90).m('street.fence.iron', 11, -9 + i * 2, 90);
    K.m('nature.tree.dead', -8, -5).m('nature.tree.dead', 8.5, 2, 80).m('nature.tree.dead', 7, -7, 160).m('horror.coffin', 4, -5, 25).m('horror.skulls', 3, -4).m('horror.pumpkin', -1.4, -3.4, 20).m('camp.lantern', 1.3, -3.6); K.light(0, 2.2, -3.6, '#ffb36b', 10);
  }],
  ['camp', 'Forest camp', 'Tents, a fire and tall pines', K => {
    K.m('camp.fire', 0, 0).m('camp.tent', -3.6, -2.4, 55).m('camp.tent', 3.4, -3, -50).m('camp.logseat', 0, 2.2).m('camp.logseat', -2.3, 1.2, 60).m('camp.lantern', 1.6, 1.4).m('camp.canoe', 5.4, 3, 30).m('camp.signpost', -5, 5, 20); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 8 + K.rnd() * 5; if (Math.abs(a - 0.1) > 0.35) K.m(K.rnd() < 0.7 ? 'nature.tree.pine' : 'nature.tree.birch', Math.sin(a) * r, Math.cos(a) * r, K.rnd() * 360, { s: r3(0.8 + K.rnd() * 0.5) }); } K.m('nature.log', 5, -7, 30).m('nature.stump', -6.5, 1).m('nature.rock.pile', 6.4, -1.5).light(0, 1, 0, '#ff9a4a', 20);
  }],
  ['farm', 'Farm', 'Barn, silo, crops and fences', K => {
    K.m('farm.barn', -8, -6, 30).m('farm.silo', -1.4, -11).m('farm.windmill', 9, -10).m('farm.tractor', 1, -3, 150).m('farm.scarecrow', 7, 4).m('farm.trough', -4, 4).m('farm.hay', -2, 1, 40).m('farm.hay', -3, -0.4, 10); for (let i = 0; i < 6; i++) K.m('farm.crops', 5 + (i % 3) * 2.3, 2 + Math.floor(i / 3) * 3.4); for (let i = 0; i < 8; i++) K.m('farm.fence', -9 + i * 2.5, 9.4);
  }],
  ['harbour', 'Harbour', 'Jetties, boats and a lighthouse', K => {
    K.box(0, -6, 30, 0.7, 12, '#a6a39c').box(0, 8, 30, 0.05, 16, '#3f6e80'); K.m('harbour.dock', -6, 3, 0).m('harbour.dock', 6, 3, 0).m('harbour.boat', -3.6, 3.5, 5).m('harbour.speedboat', 9.4, 5, 0).m('harbour.sail', 0.6, 9, 60).m('harbour.buoy', -10, 10).m('harbour.lighthouse', -11.5, -8, 0, { y: 0.7 }).m('harbour.mooring', -4, -0.7, 0, { y: 0.7 }).m('harbour.mooring', 4, -0.7, 0, { y: 0.7 }).m('harbour.lifering', 0, -0.8, 0, { y: 0.7 }).m('industry.container.blue', 11, -7, 0, { y: 0.7 }).m('industry.container.red', 7.6, -7.5, 0, { y: 0.7 }).m('industry.pallet.loaded', 2, -4, 0, { y: 0.7 }); K.ramp(0, -13.4, 5, 0.7, 3, 180);
  }],
  ['western', 'Western town', 'Saloon, water tower and cacti', K => {
    K.m('building.saloon', -9, -5, 90).m('building.saloon', 9, 4, -90).m('building.watertower', 9, -9).m('fantasy.cart', 3, -5, 20).m('farm.trough', -3.6, 0.5, 90).m('nature.cactus', -6, 9).m('nature.cactus', 5, 11, 40).m('nature.cactus', 14, -3, 80).m('farm.hay.square', -3.8, -8).m('industry.drum', 4, 0).m('camp.signpost', 0, 11).m('farm.windmill', -12, 9).m('nature.rock.pile', 1, -12);
  }],
  ['base', 'Moon base', 'Domes, pad and shuttle', K => {
    K.m('scifi.dome', -7, -5, 40).m('scifi.dome', 6, -8, -20).m('scifi.pad', 6, 5).m('scifi.ship', 6, 5, 200, { y: 0.25 }).m('scifi.antenna', -10, 4, 30).m('scifi.column', -3, 3).m('scifi.column', 0, -10).m('scifi.crate', -1, 1, 20).m('scifi.crate', 0.8, 2, -10).m('scifi.terminal', -4.6, 0.4, 40).m('scifi.door', 0, -4).m('scifi.wall', -3.2, -4).m('scifi.wall', 3.2, -4).m('scifi.drone', 2, -1);
  }],
  ['office', 'Office floor', 'Desks, meeting room, reception', K => {
    K.put('build.floor', 0, 0, 0, 0, { width: 16, depth: 12, material: 'tile' }); const y = 0.2; for (const [x, z, l, a] of [[0, -6, 16, 0], [-8, 0, 12, 90], [8, 0, 12, 90]]) K.put('build.wall', x, y, z, a, { length: l, height: 2.9, thickness: 0.16, material: 'plaster', opening: 'none' }); K.put('build.wall', 0, y, 6, 0, { length: 16, height: 2.9, thickness: 0.16, material: 'plaster', opening: 'door' });
    for (let i = 0; i < 4; i++) { const x = -5.4 + (i % 2) * 3.2, z = -3.6 + Math.floor(i / 2) * 3; K.m('furniture.desk', x, z, 0, { y }).m('office.monitor', x, z, 180, { y: y + 0.75 }).m('office.chair', x, z - 0.9, 0, { y }).m('office.partition', x + 1.6, z, 90, { y }); } K.m('office.reception', 1.6, 2.6, 0, { y }).m('office.plant', 7.2, 5.2, 0, { y }).m('office.cooler', -7.4, 4.6, 90, { y }).m('office.printer', -7.3, 2.6, 90, { y }).m('office.cabinet', 7.4, -5.4, 0, { y }).m('furniture.table', 4.6, -3, 0, { y }).m('office.chair', 4.2, -2, 180, { y }).m('office.chair', 5.2, -4, 0, { y }).m('office.whiteboard', 4.6, -5.4, 0, { y }); K.light(-4, 2.7, -2, '#fff1da', 14).light(4, 2.7, 0, '#fff1da', 14);
  }],
  ['bank', 'Bank vault', 'Counter, cameras, safe and vault', K => {
    K.put('build.floor', 0, 0, 0, 0, { width: 14, depth: 14, material: 'tile' }); const y = 0.2; for (const [x, z, l, a, o] of [[0, -7, 14, 0, 'none'], [-7, 0, 14, 90, 'none'], [7, 0, 14, 90, 'none'], [0, 7, 14, 0, 'door']]) K.put('build.wall', x, y, z, a, { length: l, height: 3.4, thickness: 0.2, material: 'concrete', opening: o });
    K.m('shop.counter', -3, 1, 0, { y }).m('shop.counter', 0, 1, 0, { y }).m('shop.counter', 3, 1, 0, { y }).m('shop.atm', -6.4, 4, 90, { y }).m('shop.vault', 0, -3, 0, { y }).m('office.camera', 6.6, 3, -90, { y: 2.7 }).m('office.camera', -6.6, -1, 90, { y: 2.7 }).m('shop.safe', -5, -6, 0, { y }).m('fantasy.gold', 3, -5.4, 0, { y }).m('office.plant', 6.2, 6.2, 0, { y }).m('office.plant', -6.2, 6.2, 0, { y }); for (const x of [-4.4, 4.4]) K.put('build.wall', x, y, -3.1, 0, { length: 5, height: 3.4, thickness: 0.2, material: 'concrete', opening: 'none' }); K.light(0, 3, 2, '#fff1da', 18).light(0, 3, -5, '#fff1da', 12);
  }],
  ['parkour', 'Parkour run', 'Vaults, ledges, a slide and gaps', K => {
    K.box(0, 0, 4, 0.9, 0.6, '#b98a5a').box(0, -5, 4, 0.9, 0.6, '#b98a5a').box(0, -9.4, 5, 1, 2.4, '#7f8a92', 1.12); for (const s of [-1, 1]) K.box(s * 2.3, -9.4, 0.4, 1.12, 2.4, '#7f8a92'); K.box(0, -15, 4, 1.5, 4, '#9aa1ab').box(0, -21.5, 4, 2.6, 4, '#9aa1ab').box(0, -28, 4, 2.6, 4, '#9aa1ab').box(4.6, -28, 3, 3.6, 4, '#8e98a6').ramp(4.6, -23.6, 3, 3.6, 5, 0); K.m('street.scaffold', -4, -21.5, 90).m('street.dumpster', -3.4, -4, 90);
  }],
  ['ring', 'Fight ring', 'Ring, stands and lights', K => { K.m('sport.ring', 0, 0).m('sport.stand', 0, -8).m('sport.stand', 0, 8, 180).m('sport.stand', -8.4, 0, 90).m('sport.bag', 7, -3, -90).m('sport.bag', 7, 0, -90).m('sport.weights', 7.4, 3.4, -90); K.light(0, 5, 0, '#fff1da', 60); }],
  ['maze', 'Hedge maze', 'A new layout each time', (K, seed) => {
    const N = 7, S = 3, R = seeded((seed || 1) * 7919 + 13), seen = new Set(['0,0']), open = new Set(), stack = [[0, 0]]; while (stack.length) { const [x, y] = stack[stack.length - 1], n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(a + ',' + b)); if (!n.length) { stack.pop(); continue; } const c = n[Math.floor(R() * n.length)]; open.add([x, y, ...c].join()); open.add([...c, x, y].join()); seen.add(c.join()); stack.push(c); }
    const o = -(N * S) / 2, wall = (x, z, w, d) => K.box(x, z, w, 2.4, d, '#3d6433'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = o + (x + 0.5) * S, cz = o + (y + 0.5) * S; if (x < N - 1 && !open.has([x, y, x + 1, y].join())) wall(cx + S / 2, cz, 0.6, S + 0.6); if (y < N - 1 && !open.has([x, y, x, y + 1].join())) wall(cx, cz + S / 2, S + 0.6, 0.6); }
    const L = N * S; wall(-L / 2, 0, 0.6, L + 0.6); wall(L / 2, 0, 0.6, L + 0.6); wall(S / 2, -L / 2, L - S + 0.6, 0.6); wall(-S / 2, L / 2, L - S + 0.6, 0.6); K.g('collect', 0, 0, 0, { kind: 'gem' });
  }],
];

const setOf = id => SETS.find(s => s[0] === id);
const use = (K, id, x, z, yaw = 0) => K.at(x, z, yaw, k => setOf(id)[3](k, 3));
const circuit = (pts, K, width = 11) => { const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), y = Math.atan2(b[0] - a[0], b[1] - a[1]) / D; K.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, width, 0.02, L + 1, '#3c3f44', 0, y); K.put('build.cylinder', a[0], 0, a[1], 0, { size: [width, 0.021, width], color: '#3c3f44', finish: 'plain' }); } };

// These are ordinary authored records. A closed road is physically traversable forever,
// not a teleport/reset trick and not an unbounded streamed world.
function scenicDrive(K,sand=false){
 const parameters={shape:sand?'loop':'custom',...(sand?{}:{closed:true,points:JSON.stringify([[0,52],[24,50],[47,25],[45,-4],[35,-27],[10,-50],[-25,-47],[-48,-22],[-41,8],[-31,32]])}),radius:sand?32:43,width:sand?7:8.4,shoulder:sand?1.1:.7,dashed:true},path=roadGeometry(parameters);
 K.put('drive.road',0,0,0,0,parameters,{tags:['driving-route']});
 const car=roadAt(path,14,-1.9),start=roadAt(path,14,-.3);
 K.start(start.x,start.z,car.yaw/D+90,.09).put('vehicle.car',car.x,.06,car.z,car.yaw/D,{color:sand?'#cf955c':'#364f54',model:sand?'utility':'coupe'});
 const sign=roadAt(path,4,6);K.g('sign',sign.x,sign.z,sign.yaw/D+90,{text:sand?'Dune circuit · road & real loose sand':'Scenic circuit · free drive / no finish'});
 for(let i=0;i<(sand?20:38);i++){const d=path.distance*(i+.5)/(sand?20:38),side=i%2?1:-1,q=roadAt(path,d,side*(8+(K.rnd()*6))),k=.75+K.rnd()*1.25;
  if(sand)K.m(i%3?'nature.rock.pile':'nature.rock.tall',q.x,q.z,K.rnd()*360,{s:k*.85});
  else K.m(['nature.tree.pine','nature.tree.oak','nature.tree.cypress','nature.tree.birch','nature.tree.pine'][i%5],q.x,q.z,K.rnd()*360,{s:k});}
 for(let i=0;i<(sand?18:46);i++){const d=path.distance*(i+.2)/(sand?18:46),side=i%2?1:-1,q=roadAt(path,d,side*(sand?10+K.rnd()*6:14+K.rnd()*9));K.m(sand?['nature.rock.slab','nature.cactus','nature.rock.pile'][i%3]:['nature.tree.pine','nature.tree.oak','nature.bush','nature.tree.birch'][i%4],q.x,q.z,K.rnd()*360,{s:.65+K.rnd()*.9});}
 if(!sand){for(let i=0;i<12;i++){const q=roadAt(path,path.distance*i/12,6.2);K.m('street.lamp.old',q.x,q.z,q.yaw/D);} }
}
export const GAMES = [
  ['skyline-run', 'Skyline Run', 'Sprint across the freight roofs. Bank 12 coins in 75 seconds.', K => {
    K.start(0, 8);
    K.g('sign', 2, 6, -22, {text:'Shift to sprint · Space to jump · 12 coins'});
    const amber = '#ff902e', blue = '#29cfd9';
    // Low steps back onto the line from the service lane, on either side of halfway.
    for (const [x,z] of [[0,3],[-2,-27]]) {
      for (let i=0;i<6;i++) K.box(x,z-i*.65,4,.18*(i+1),.65,'#9aa1ab');
    }
    const roofs = [[0,-4,1.08],[2,-12,1.45],[-1,-20,1.8],[-2,-34,1.08],[1,-42,1.55],[3,-50,2], [0,-58,2.4]];
    roofs.forEach(([x,z,h],i)=>{
      const accent = i%2 ? amber : blue;
      K.box(x,z,5,h,6,'#7f8a92').box(x,z-2.8,5,.04,.32,accent,h);
      K.coins(3,x,z+1.8,x,z-1.8,h);
      for(const side of [-1,1]) K.box(x+side*2.42,z,.14,.15,4,accent,h);
    });
    K.g('checkpoint',-2,-25,180,{order:1});
    K.g('goal',0,-60,0,{title:'Skyline Run · bank 12 coins',needs:'coin',count:12,limit:75},2.4);
    K.m('sport.arch',0,-60,0,{y:2.4});
    for(const side of [-1,1]) {
      K.row(6,i=>{
        const x=side*10,z=5-i*13;
        K.m(i%2?'industry.container.red':'industry.container.blue',x,z,90);
        K.box(side*19,z,12,7+((i*7+side+1)%5)*3,11,'#8e98a6');
        if(i%2===0) K.light(side*5,3,z,side<0?blue:amber,48);
      });
    }
    K.m('industry.crane',-12,-66).m('industry.tank',10,-64);
  }, {session:{mode:'default',weapons:'none'},movement:'parkour',ground:'concrete',time:17.5}],
  ['scenic-drive','Scenic driving loop','An editable continuous road, forest edges and a real drivable coupe. Drive as long as you like.',K=>scenicDrive(K,false),{session:{mode:'default',weapons:'none'},ground:'grass',time:16.1}],
  ['sand-drive','Reactive sand driving loop','A closed paved circuit with loose-sand shoulders and off-road space. Actual wheel ruts; no timed finish.',K=>scenicDrive(K,true),{session:{mode:'default',weapons:'none'},ground:'reactive-sand',time:16.5}],
  ['shooter', 'First-person shooter', 'Clear the yard, wave after wave', K => {
    use(K, 'yard', 0, 0); K.start(0, 18); for (const [x, z, w, d] of [[0, -20, 40, 0.6], [0, 21, 40, 0.6], [-20, 0.5, 0.6, 41], [20, 0.5, 0.6, 41]]) K.box(x, z, w, 3.4, d, '#6f6b65');
    K.put('pickup.pistol', 1.5, 0, 16).put('pickup.rifle', -3.4, 0, -1).put('pickup.shotgun', 4, 0, -8).put('pickup.ammo', 6.5, 0, 9).put('pickup.ammo', -12, 0, 0).put('pickup.health', 13, 0, 8).put('pickup.health', -14, 0, -12); K.foe(0, -14).foe(8, -13).foe(-13, 3);
    K.g('spawner', -14, -16, 0, { who: 'brawler', total: 5, alive: 2, every: 4, range: 60 }).g('spawner', 14, -16, 0, { who: 'mixed', total: 5, alive: 2, every: 6, range: 60 }).g('goal', 0, -18, 0, { title: 'Reach the flag', needs: 'enemies' });
  }, { session: { mode: 'fps', loadout: ['pistol'] }, time: 17.6, ground: 'concrete' }],
  ['brawler', 'Brawler', 'Fight down the street to the boss', K => {
    use(K, 'street', 0, 0); K.start(0, 21); K.foe(-1.5, 10).foe(2, 7).foe(0, -1).foe(-2, -4).foe(2.4, -5).foe(0, -17, 0, 'heavy'); K.m('street.dumpster', -3.2, 3, 90).put('prop.crate', 2.8, 0, 11).put('prop.barrel', 3, 0, 1).put('prop.crate', -2.6, 0, -11).g('collect', 3, -10, 0, { kind: 'health', amount: 40 }).g('goal', 0, -22, 0, { title: 'Get to the end of the street', needs: 'enemies' });
  }, { session: { mode: 'default', weapons: 'none' }, time: 17.4, ground: 'concrete' }],
  ['platformer', 'Platformer', 'Coins, bounce pads and moving platforms', K => {
    K.start(0, 12, 180, 1.05); K.box(0, 12, 7, 1, 6, '#6d8f3f').g('hazard', 0, -22, 0, { style: 'lava', size: [60, 0.5, 62], damage: 0, back: true }); K.g('sign', -2.6, 10.4, 20, { text: 'Jump the gaps. The lava sends you back.' }, 1);
    K.box(0, 5, 3, 1.4, 3, '#a9845a').box(3, 0.5, 3, 1.9, 3, '#a9845a').box(0, -4, 3, 2.3, 3, '#a9845a').coins(3, 0, 5, 0, 5, 1.4).coins(1, 3, 0.5, 3, 0.5, 1.9).coins(1, 0, -4, 0, -4, 2.3); K.out.splice(-4, 2);
    K.put('build.platform', -4, 2.4, -8.6, 0, { size: [3, 0.3, 3], travel: [8, 0, 0], period: 7 }); K.box(0, -14, 6, 2.6, 5, '#6d8f3f').g('checkpoint', -1.8, -13, 180, { order: 1 }, 2.6).g('bounce', 1.6, -15, 0, { power: 13 }, 2.6); K.box(1.6, -20.5, 4, 6.2, 4, '#7f8a92').coins(1, 1.6, -17.6, 1.6, -17.6, 7).coins(2, 0.6, -20.5, 2.6, -20.5, 6.2);
    K.box(1.6, -26.5, 2.4, 6.2, 2.4, '#7f8a92').box(-2, -30, 2.4, 6.6, 2.4, '#7f8a92').coins(1, -2, -30, -2, -30, 6.6).box(-6, -33, 2.4, 7, 2.4, '#7f8a92'); K.put('build.platform', -10, 6.6, -36, 0, { size: [3, 0.3, 3], travel: [0, 3.4, 0], period: 6 }); K.box(-10, -42, 7, 10, 6, '#6d8f3f').coins(3, -12, -41, -8, -41, 10).g('goal', -10, -43.4, 0, { title: 'Reach the flag', needs: 'coin', count: 8 }, 10); K.m('toy.balloon', 14, -24, 0, { y: 4 }).m('nature.tree.pine', 2.4, 13.6, 0, { y: 1 });
  }, { session: { mode: 'default', weapons: 'none' }, time: 11 }],
  ['racer', 'Racing', 'Three laps against three drivers', K => {
    const P = [[0, 40], [0, -30], [18, -52], [48, -52], [62, -30], [44, -6], [60, 20], [62, 46], [38, 64], [14, 60]]; circuit(P, K); K.start(-6, 34, 90); for (const [i, t] of [[0, 0.35], [1, 0.55], [2, 0.5], [4, 0.5], [5, 0.5], [7, 0.5], [9, 0.3]].entries()) { const a = P[t[0]], b = P[(t[0] + 1) % P.length], y = Math.atan2(b[0] - a[0], b[1] - a[1]) / D; K.put('race.gate', a[0] + (b[0] - a[0]) * t[1], 0, a[1] + (b[1] - a[1]) * t[1], y, { index: i, width: 14 }); }
    K.put('logic.race', -10, 0, 20, 0, { name: 'Ring road', laps: 3, ai: 3 }).put('vehicle.car', 0, 0, 34, 180, { color: '#c0392b' }); K.m('sport.stand', -11, 8, 90).m('sport.stand', -11, 14, 90).m('sport.arch', 0, 19, 0, { s: [1.5, 1.2, 1] }); for (const [x, z, a] of [[8, -48, 45], [56, -48, -45], [68, 40, 90], [30, 70, 0], [-6, -40, 90]]) K.m('street.barrier', x, z, a).m('sport.tyres', x + 1.8, z + 1, 0).m('sport.tyres', x - 1.8, z - 1, 0); for (let i = 0; i < 14; i++) K.m('nature.tree.pine', 16 + (i % 5) * 7 + K.rnd() * 3, -34 + Math.floor(i / 5) * 24 + K.rnd() * 6, 0, { s: r3(0.9 + K.rnd() * 0.6) });
  }, { session: { mode: 'default', weapons: 'none' }, time: 15, ground: 'grass' }],
  ['adventure', 'Adventure', 'Find the key, open the castle, take the crown jewel', K => {
    use(K, 'village', 0, 22); use(K, 'castle', 0, -24); K.start(0, 36); for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; K.m(i % 3 ? 'nature.tree.oak' : 'nature.tree.pine', s * (15 + K.rnd() * 9), 34 - i * 3.2, K.rnd() * 360, { s: r3(0.8 + K.rnd() * 0.5) }); } K.m('fantasy.bridge', 0, 3).box(0, 3, 60, 0.03, 4.4, '#3f6e80'); K.m('camp.watchtower', -10, -2).g('collect', -10, -2, 0, { kind: 'key' }, 5.12);
    K.g('sign', 3.2, 30, -20, { text: 'The castle key is up the watchtower' }).g('gate', 0, -13, 0, { needs: 'key', size: [3.2, 3.4, 0.3] }); K.foe(3, -20).foe(-4, -22).foe(0, -29, 0, 'heavy').g('collect', 0, -31.4, 0, { kind: 'gem' }).g('goal', 0, 25.5, 0, { title: 'Bring the jewel back to the village', needs: 'gem' });
  }, { session: { mode: 'default', weapons: 'none' }, time: 16.4, ground: 'grass' }],
  ['horror', 'Horror escape', 'Three keys, one crypt, and they are awake', K => {
    use(K, 'graveyard', 0, 0); use(K, 'camp', 0, 25, 180); K.start(0, 34); K.m('building.ruin', 20, -4, -40).m('building.cottage', -21, 4, 80).g('collect', 20, -4, 0, { kind: 'key' }, 0.15).g('collect', -15.4, 5, 0, { kind: 'key' }).g('collect', 8, -5, 0, { kind: 'key' }).g('gate', 0, -4.6, 0, { needs: 'key', count: 3, size: [1.4, 2.4, 0.3] }, 0.4); K.g('spawner', -8, 3, 0, { who: 'brawler', total: 12, alive: 2, every: 8, range: 26 }).g('spawner', 16, -10, 0, { who: 'mixed', total: 6, alive: 1, every: 10, range: 18 }).g('goal', 0, -7.4, 0, { title: 'Find 3 keys and get into the crypt', needs: 'key', count: 3 }, 0.4); K.put('pickup.shotgun', 3.6, 0, 27).put('pickup.ammo', -20, 0, 9);
  }, { session: { mode: 'default', weapons: 'none' }, time: 21.4, ground: 'dirt' }],
  ['stunts', 'Stunt driving', 'Ramps, boost pads and coins', K => {
    K.start(-4, 30, 90); K.put('vehicle.car', 0, 0, 30, 180, { color: '#e0a92e' }); K.box(0, 0, 14, 0.02, 80, '#3c3f44'); K.g('boost', 0, 12, 180, { power: 24, size: [6, 1, 5] }).ramp(0, 2, 8, 2, 8, 0).coins(4, 0, -4, 0, -13, 2.6); for (let i = 0; i < 6; i++) K.m('vehicle.wreck', -3 + i * 1.2, -6 - (i % 2) * 2.3, 90 + i * 8); K.ramp(0, -18, 8, 1.6, 8, 180); K.g('boost', 0, -30, 180, { power: 30, size: [6, 1, 5] });
    for (let i = 0; i < 8; i++) K.m('street.cone', (i % 2 ? 3 : -3), -44 - i * 7).g('collect', i % 2 ? -3 : 3, -44 - i * 7, 0, { kind: 'coin' }); K.ramp(20, -30, 7, 2.6, 9, 0).ramp(20, -52, 7, 2.6, 9, 180).coins(3, 20, -38, 20, -44, 3.4).m('industry.tank', 30, -20).m('industry.crane', -26, -30).m('sport.arch', 0, -108, 0, { s: [1.4, 1.2, 1] }).g('goal', 0, -108, 0, { title: 'Drive through the arch', needs: 'coin', count: 10, limit: 120 });
  }, { session: { mode: 'default', weapons: 'none' }, time: 14, ground: 'sand' }],
  ['skate', 'Skating', 'Coins in the park, on a board', K => { use(K, 'skatepark', 0, 0); K.start(0, 5.6); K.coins(4, -8, -3, -5, -5).coins(4, -1.5, 1.5, 1.5, 1.5, 0.5).coins(4, 5, -5, 8, -3).coins(4, -1.8, 7.5, 1.8, 7.5, 0.5).g('goal', 0, -8.4, 0, { title: 'Roll through the flag', needs: 'coin', limit: 90 }); K.m('nature.tree.oak', -9, 12).m('nature.tree.oak', 9, 12); }, { session: { mode: 'default', weapons: 'none', skate: true }, time: 17, ground: 'concrete' }],
  ['open', 'Small open world', 'Town, harbour, farm and a car', K => {
    use(K, 'street', 0, 0); use(K, 'park', -36, 0); use(K, 'yard', 38, -8); use(K, 'farm', -34, 44); use(K, 'harbour', 6, 52); use(K, 'skatepark', 40, 28); circuit([[0, 26], [18, 26], [18, -30], [0, -30], [-19, -30], [-19, 26]], K, 7); K.start(-5, 14, 90); K.put('vehicle.car', 2.4, 0, 9, 180, { color: '#2f7fb8' }).put('vehicle.car', -16, 0, 10, 0, { color: '#d6a52c' }); for (const [x, z] of [[-5.4, 4], [5.6, -6], [-36, 3], [38, 22]]) K.put('actor.brawler', x, 0.16, z, 90); K.coins(5, -36, -10, -36, 10).coins(5, 32, 28, 48, 28).coins(5, -1, 26, 14, 26).g('collect', -34, 44, 0, { kind: 'trophy' });
  }, { time: 16.8, ground: 'grass' }],
];

export function specsOf(id, seed) { const s = setOf(id) || GAMES.find(g => g[0] === id); if (!s) return null; const K = collector(seed || 7); s[3](K, seed); return K.out; }
export const setIds = () => SETS.map(s => s[0]);

export function createKits(app) {
  const core = () => app.core, fail = (code, msg) => ({ ok: false, code, msg });
  const list = () => ({ ok: true, games: GAMES.map(([id, name, about]) => ({ id, name, about })), sets: SETS.map(([id, name, about]) => ({ id, name, about })) });
  // photographed models load on demand; everything the sets use is made in code, so placing is instant
  function build(specs, tag, at = [0, 0, 0], yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), ids = [], bad = [];
    for (const p of specs) { const [x, y, z] = p.position, r = core().exec({ cmd: 'entity.create', ...p, position: [r3(at[0] + x * c + z * s), r3(at[1] + y), r3(at[2] - x * s + z * c)], rotation: [0, r3(p.rotation[1] + yaw), 0], tags: ['placed', tag, ...(p.tags || [])] }); if (r.ok) ids.push(r.entity.id); else bad.push(p.prefab + ': ' + r.msg); }
    return { ids, bad };
  }
  return {
    list,
    place(c) {
      const s = setOf(c.id); if (!s) return fail('level.kit', `No set called "${c.id}". Use one of ${setIds().join(', ')}.`); const f = app.focusPoint ? app.focusPoint() : { x: 0, z: 0 }, at = Array.isArray(c.at) && c.at.length > 1 ? c.at.map(Number) : Array.isArray(c.position) ? c.position.map(Number) : [Math.round(f.x), Math.round(f.z)]; if (!at.every(Number.isFinite)) return fail('level.at', 'at must be [x,z] in metres.');
      const p = at.length > 2 ? at : [at[0], app.terrain.hAt(at[0], at[1]), at[1]], n = ++app.kitCount || (app.kitCount = 1), tag = s[0] + '-' + Date.now().toString(36).slice(-4) + n; const r = core().batch('Place ' + s[1].toLowerCase(), () => build(specsOf(c.id, c.seed || n), tag, p, (+c.yawDeg || 0) * D));
      return { ok: true, id: c.id, tag, placed: r.ids.length, ids: r.ids, ...(r.bad.length ? { warnings: r.bad } : {}), msg: s[1] + ' placed · ' + r.ids.length + ' pieces. One undo removes it.' };
    },
    // replace the level with a playable start. One undo brings the old level back.
    start(c) {
      const g = GAMES.find(x => x[0] === c.id); if (!g) return fail('level.start', `No game start called "${c.id}". Use one of ${GAMES.map(x => x[0]).join(', ')}.`); if (!app.level) return fail('level.blank', 'Open a blank level first (level.new).'); if (app.mode === 'explore' && app.lv.rt) app.setMode('edit');
      const opt = g[4] || {};
      // Validate before changing entities. A start with an authored controller
      // is local Blank only; do not silently change an unrelated runtime.
      if (opt.movement && (!canAuthorMovement(app) || !Object.hasOwn(MOVEMENT_PRESETS,opt.movement))) return fail('level.movement','Open stopped native Blank to build this start.');
      const movement=opt.movement?checkMovement(MOVEMENT_PRESETS[opt.movement]):null;
      const was = { plan: structuredClone(app.lv.plan), movement:structuredClone(app.lv.movement), time: app.env.p.time, name: app.name, ground: app.levelSurface };
      const now = () => { core().exec({ cmd: 'session.set', mode: 'default' }); if (opt.session) core().exec({ cmd: 'session.set', ...opt.session }); if (movement) app.lv.movement=structuredClone(movement); app.env.set({ time: opt.time || 12 }); app.name = g[1]; app.setLevelSurface && app.setLevelSurface(opt.ground || 'grid'); app.ui.brand && app.ui.brand(); };
      const r = core().batch('Start ' + g[1].toLowerCase(), () => {
        for (const x of app.entities.list().map(e => e.id)) if (app.entities.recs.has(x)) core().exec({ cmd: 'entity.remove', id: x });
        now(); core().push({ label: 'game settings', undo: () => { app.lv.plan = structuredClone(was.plan); if(movement)app.lv.movement=structuredClone(was.movement); app.env.set({ time: was.time }); app.name = was.name; app.setLevelSurface && app.setLevelSurface(was.ground); app.ui.brand && app.ui.brand(); }, redo: now }); return build(specsOf(c.id), 'start');
      });
      return { ok: true, id: c.id, placed: r.ids.length, ...(r.bad.length ? { warnings: r.bad } : {}), msg: g[1] + ' ready. Press E to play it, then change anything. Undo brings the old level back.' };
    },
    // many copies at once, each turned and sized a little differently, never on top of one another
    scatter(c) {
      const names = [].concat(c.names || c.name || []), at = Array.isArray(c.at) ? c.at.map(Number) : (f => [f.x, f.z])(app.focusPoint()), R = Math.min(120, Math.max(1, +c.radius || 8)), n = Math.min(200, Math.max(1, Math.round(+c.count || 10))), rnd = seeded(Math.floor(+c.seed || Date.now() % 1e9)); let ids;
      try { ids = names.map(x => app.models.resolve(x).id); } catch (e) { return fail(e.code || 'model.unknown', e.message); } if (!ids.length) return fail('level.scatter', 'Give names, for example ["nature.tree.oak","nature.bush"].'); const bad = ids.find(i => app.assets.meta(i).format === 'glb' && !app.assets.cache.has(i)); if (bad) return fail('model.load', `"${bad}" has not loaded yet. Place one first.`);
      const done = [], made = core().batch('Scatter ' + n, () => { const out = []; for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) { const id = ids[Math.floor(rnd() * ids.length)], k = 0.8 + rnd() * 0.45, sz = app.assets.size(id), rad = Math.min(2.2, Math.max(sz[0], sz[2]) * k * 0.4), a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R, x = at[0] + Math.sin(a) * d, z = at[1] + Math.cos(a) * d; if (done.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad)) continue;
        const r = core().exec({ cmd: 'entity.create', prefab: 'asset', parameters: { assetId: id }, position: [r3(x), r3(app.models.floorAt(x, z)), r3(z)], rotation: [0, r3(rnd() * Math.PI * 2), 0], scale: [r3(k), r3(k), r3(k)], tags: ['placed', 'scatter'] }); if (!r.ok) break; done.push([x, z, rad]); out.push(r.entity.id); i++; } return out; });
      return { ok: true, placed: made.length, ids: made, msg: made.length + ' placed' + (made.length < n ? ' (no room for more; widen the radius)' : '') };
    },
  };
}
