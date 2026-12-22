// Builds projects/blackwater/blackwater.n0level.json: the quay district for The Quay Job. Run it, then node tools/projects-index.mjs.
// Everything it writes is an ordinary entity, so the level can also be opened and changed by hand (Create > Edit Blackwater).
//   Quay Street  x = 0      Dock Road  x = -64      cross streets  z = 38, -44, -126      shop front  z = 48      boathouse  z < -133
import fs from 'node:fs';
import { collector } from '../src/core/kits.js';

const K = collector(41), WEST = 90, EAST = -90, PAVE = 0.12;
const block = (x, z, w, h, d, color, finish = 'plain', y = 0, tag) => K.put('build.block', x, y, z, 0, { size: [w, h, d], color, finish }, tag ? { tags: [].concat(tag) } : {});
const tagAt = (tag, x, y, z) => K.put('logic.zone', x, y, z, 0, { zone: tag, size: [1, 1, 1] }, { tags: [tag] });
const pave = (x, z, w, d) => block(x, z, w, PAVE, d, '#8d8b86', 'concrete');

// ---- pavements, lane marks and crossings ----
pave(-32, -3, 54, 72); pave(-32, -85, 54, 72);                       // the two city blocks
pave(9.25, -44, 8.5, 60); pave(9.25, -103, 8.5, 58); pave(9.25, 9.5, 8.5, 47);   // quay side
pave(-74, 9.5, 10, 47); pave(-74, -44, 10, 60); pave(-74, -103, 10, 58);         // dock side
pave(-32, 45.5, 74, 5); pave(24, 45.5, 38, 5);                       // in front of the shop row
for (let z = 28; z > -120; z -= 8) if (Math.abs(z + 44) > 7) for (const x of [0, -64]) block(x, z, 0.14, 0.015, 3, '#d9d6cc');
for (let x = -10; x > -56; x -= 8) for (const z of [38, -44, -126]) block(x, z, 3, 0.015, 0.14, '#d9d6cc');
for (let i = -4; i <= 4; i++) block(i, 31, 0.5, 0.016, 2.4, '#d9d6cc');

// ---- city blocks: homes and shops round the edge, a yard in the middle ----
const homes = (x, z0, n, step, yaw, pick) => { for (let i = 0; i < n; i++) K.m(pick[i % pick.length], x, z0 - i * step, yaw, { y: PAVE }); };
for (const top of [24, -58]) {
  homes(-13.2, top, 7, 9, WEST * -1 + 180, ['building.townhouse', 'building.townhouse', 'building.shopfront']);
  homes(-50.8, top - 2, 7, 9, 90 + 180, ['building.townhouse', 'building.shopfront', 'building.townhouse']);
  K.m('building.office', -32, top - 8, 0, { y: PAVE }).m('building.garage', -26, top - 28, 90, { y: PAVE }).m('street.dumpster', -36, top - 28, 20, { y: PAVE }).m('industry.generator', -32, top - 40, 0, { y: PAVE }).m('vehicle.van', -38, top - 44, 160, { y: PAVE });
  for (const [x, z] of [[-24, -46], [-40, -36], [-30, -52]]) K.m('nature.tree.oak', x, top + z, x * 9, { y: PAVE, s: 0.85 });
}

// ---- the harbour on the east side: rail, water, boats, cranes ----
for (const z of [10, -44, -100]) block(48, z, 68, 0.03, 60, '#2c5a6b', 'plain');
for (let z = 30; z > -130; z -= 12) { block(13.7, z - 6, 0.35, 0.95, 11.6, '#7a7d80', 'concrete'); K.m('harbour.mooring', 12.6, z, 0, { y: PAVE }); }
[[18, 18, 'sail', 12], [20, 2, 'speedboat', -8], [19, -14, 'boat', 20], [21, -36, 'sail', 170], [19, -62, 'speedboat', 5], [22, -82, 'sail', 14], [18, -104, 'boat', -20]].forEach(([x, z, n, a]) => K.m('harbour.' + n, x, z, a));
K.m('harbour.dock', 16, 8, 90).m('harbour.dock', 16, -25, 90).m('harbour.dock', 16, -72, 90).m('harbour.lighthouse', 34, -118).m('industry.crane', 27, -50, 90).m('harbour.lifering', 12.8, -6, -90, { y: PAVE }).m('harbour.lifering', 12.8, -68, -90, { y: PAVE });

// ---- dock side: warehouses and containers ----
for (const [z, i] of [[16, 0], [-12, 1], [-62, 0], [-92, 1]]) { K.m('building.warehouse', -88, z, 90, { y: 0 }); K.m('industry.container.' + ['red', 'blue'][i], -76, z - 13, 90, { y: PAVE }); K.m('industry.pallet.loaded', -76, z + 9.5, 12, { y: PAVE }); }
K.m('industry.container.green', -77, -36, 0, { y: PAVE }).m('industry.container.blue', -77, -36, 0, { y: 2.72 }).m('industry.forklift', -74, -48, 40, { y: PAVE });

// ---- street furniture ----
for (let z = 26; z > -124; z -= 18) if (Math.abs(z + 44) > 8) { K.m('street.lamp', -5.6, z, 90, { y: PAVE }).m('street.lamp', 5.6, z - 9, -90, { y: PAVE }).m('street.lamp', -58.4, z - 9, -90, { y: PAVE }).m('street.lamp', -69.6, z, 90, { y: PAVE }); }
for (const [x, z] of [[4.4, 35], [-4.4, 8], [4.4, -19], [-4.4, -46], [4.4, -73], [-4.4, -100], [-30, 42], [-59.6, 17], [-68.4, -10], [-59.6, -73], [-68.4, -100], [-30, -121.5]]) K.light(x, 5.7, z, '#ffd9a4', 60);
for (const x of [-46, -30, -14]) for (const z of [43.6, -49.6, -120.4]) K.m('street.lamp', x, z, z > 0 ? 180 : 180, { y: PAVE });
K.m('street.busstop', 7.4, -30, -90, { y: PAVE }).m('street.phonebox', -7, 12, 90, { y: PAVE }).m('street.newsstand', 8.6, 4, -90, { y: PAVE }).m('street.bin', 6.4, 0, 0, { y: PAVE }).m('street.hydrant', -6, -10, 0, { y: PAVE }).m('street.mailbox', -6.2, 20, 90, { y: PAVE }).m('street.bench', 11, -12, 90, { y: PAVE }).m('street.bench', 11, -80, 90, { y: PAVE }).m('street.billboard', 11, -106, -90, { y: PAVE }).m('shop.umbrella', 9.4, -18, 0, { y: PAVE });
for (const [x, z] of [[5.7, 32], [-5.7, 32], [-5.7, -37.6], [5.7, -50.4], [-58.3, -37.6], [-69.7, -50.4]]) K.m('street.trafficlight', x, z, x > 0 ? 0 : 180, { y: PAVE });

// ---- shop row: neighbours, the shop, the service alley down its east side ----
for (const x of [-12, -20.8, -29.6, -38.4, -47.2, -56]) K.m(x % 3 ? 'building.shopfront' : 'building.townhouse', x, 52.4, 180);
K.m('building.shopfront', 17, 52.4, 180).m('building.townhouse', 25, 52.6, 180).m('building.office', 36, 55.4, 180);
block(47, 38, 1, 3, 26, '#6f6b65', 'brick'); block(-94, 38, 1, 3, 26, '#6f6b65', 'brick'); block(-80, 48, 28, 3, 1, '#6f6b65', 'brick');
const wall = '#26282d', stone = '#d8d2c6', gold = '#b08d4c';
block(0, 57, 14, 0.06, 18, '#cfc8bb', 'tile', 0);                     // floor
block(0, 57, 14.4, 0.3, 18.4, wall, 'plain', 4.6);                   // roof
block(-7, 57, 0.3, 4.6, 18, stone, 'plaster'); block(7, 57, 0.3, 4.6, 18, stone, 'plaster');
block(-6.35, 48, 1.3, 4.6, 0.3, wall); block(6.35, 48, 1.3, 4.6, 0.3, wall); block(-1.55, 48, 0.5, 3, 0.3, wall); block(1.55, 48, 0.5, 3, 0.3, wall); block(0, 48, 11.4, 1.6, 0.3, wall, 'plain', 3);
for (const x of [-3.75, 3.75]) block(x, 48, 3.9, 0.7, 0.3, wall);
K.put('district.cluster', 0, 0, 48, 0, { label: 'shop windows', boxes: JSON.stringify([[-3.75, 0.7, 0, 3.9, 2.3, 0.06, 'glass', 1], [3.75, 0.7, 0, 3.9, 2.3, 0.06, 'glass', 1]]) });
block(-2.9, 60, 8, 4.6, 0.2, stone, 'plaster'); block(5.6, 60, 2.6, 4.6, 0.2, stone, 'plaster'); block(2.7, 60, 3.2, 2.2, 0.2, stone, 'plaster', 2.4);   // back office, open doorway at x = 1.1..4.3
block(-6.0, 66, 2.2, 4.6, 0.3, '#6f6b65', 'brick'); block(1.65, 66, 10.7, 4.6, 0.3, '#6f6b65', 'brick'); block(-4.3, 66, 1.2, 2.1, 0.3, '#6f6b65', 'brick', 2.5);
K.put('interact.door', -4.3, 0, 66, 0, { width: 1.2, height: 2.45, color: '#8b939c' }, { tags: ['back-door'] });
K.put('district.neon', 0, 1.35, 47.8, 180, { text: 'KLOOF GOLD', color: '#ffd9a0', width: 5, height: 0.9, style: 'wall', glow: 1.7 });
for (const z of [51, 55.6]) for (const s of [-1, 1]) K.m('shop.display', s * 5.9, z, s * -90, { y: 0.06 });
K.m('shop.counter', -3.4, 58.6, 180, { y: 0.06 }).m('shop.mannequin', -5.6, 48.9, 180, { y: 0.06 }).m('shop.mannequin', 5.6, 48.9, 180, { y: 0.06 }).m('shop.pedestal', 0, 54.5, 0, { y: 0.06, tag: 'case' });
K.m('toy.gem', 0, 54.5, 20, { y: 1.62, s: 1.1, tag: 'diamond' });
[[-5.9, 51], [5.9, 51], [-5.9, 55.6], [5.9, 55.6]].forEach(([x, z], i) => K.m('toy.gem', x, z, i * 40, { y: 1.2, s: 0.45, tag: 'loot' }));
K.m('shop.safe', -6.2, 61, 90, { y: 0.06 }).m('office.cabinet', -6.4, 63, 90, { y: 0.06 }).m('office.monitor', 6.1, 62.4, -90, { y: 0.9 }).m('office.chair', 6.4, 65.3, 200, { y: 0.06 }).m('office.camera', 6.6, 59.6, -140, { y: 3.4 });
block(6.2, 62.8, 1, 0.78, 2.6, '#5b4a38', 'wood', 0.06); K.m('toy.key', 6.1, 63.5, 40, { y: 0.92, s: 0.4, tag: 'case-key' });
block(0, 57, 13.8, 0.06, 17.6, '#e9e4da', 'plaster', 4.52); block(-64, -146, 14.4, 0.06, 25.4, '#9fb0b4', 'plain', 5.32);
K.light(0, 4, 52, '#ffe2b8', 46).light(0, 4, 57, '#ffe2b8', 34).light(2, 3.6, 63.4, '#cfe0ff', 22).light(9.4, 3.4, 59, '#ffc98a', 18).light(-3, 3.4, 69, '#ffc98a', 18);
// alley, 4 m wide, and the yard behind
block(11.3, 57.5, 0.4, 3.4, 19, '#6f6b65', 'brick'); block(2, 74, 19, 3.4, 0.4, '#6f6b65', 'brick'); block(-7.4, 70, 0.4, 3.4, 8, '#6f6b65', 'brick'); block(11.3, 70.5, 0.4, 3.4, 7, '#6f6b65', 'brick');
block(7.32, 60.5, 0.34, 0.7, 0.5, '#c23b2e', 'metal', 1.1, 'alarm-box');
K.m('street.dumpster', 10, 53.2, 90).m('street.trashbags', 10.2, 63.5).m('street.dumpster', 3.4, 72.8, 180).m('industry.box', 8.4, 72.4, 12).m('industry.pallet', 6, 72.6).m('office.camera', 7.5, 50.2, 90, { y: 3 });

// ---- the boathouse at the end of Dock Road: drive in ----
block(-64, -146, 15, 0.04, 26, '#8f9298', 'concrete'); block(-71.4, -146, 0.4, 5.4, 26, '#5d6f74', 'metal'); block(-56.6, -146, 0.4, 5.4, 26, '#5d6f74', 'metal'); block(-64, -159, 15, 5.4, 0.4, '#5d6f74', 'metal'); block(-64, -146, 15.4, 0.3, 26.4, '#3b464a', 'metal', 5.4); block(-64, -133.1, 15, 1.2, 0.4, '#3b464a', 'metal', 4.2);
K.put('district.neon', -64, 2.5, -132.8, 0, { text: 'BOATHOUSE 07', color: '#bfe3ff', width: 5.4, height: 0.9, style: 'wall', glow: 1.6 });
K.m('harbour.speedboat', -59.2, -152, 0).m('industry.workbench', -70.4, -150, 90).m('industry.toolbox', -70.2, -147.6, 80).m('industry.drum', -58, -140).m('industry.drum', -57.8, -141).m('harbour.lifering', -71, -143, 90, { y: 1.4 });
K.light(-64, 4.4, -139, '#ffe2b8', 40).light(-64, 4.4, -152, '#ffe2b8', 40);
block(-8.3, -134, 44.6, 2.6, 0.6, '#6f6b65', 'brick');
block(-79.7, -134, 16.2, 2.6, 0.6, '#6f6b65', 'brick'); block(-43.5, -134, 25.8, 2.6, 0.6, '#6f6b65', 'brick');
block(-93.6, -126, 0.6, 2.6, 16, '#6f6b65', 'brick'); block(13.7, -128, 0.6, 2.6, 12, '#6f6b65', 'brick');

// ---- people and cars ----
K.put('spawn.player', 6.6, PAVE, -24, 200, {}, { tags: ['quay-job'] });
K.put('vehicle.car', 3, 0.05, -21, 0, { color: '#e2733a' }, { tags: ['getaway'] });
K.put('vehicle.car', -60.6, 0.05, 2, 180, { color: '#f1f2f4' }, { tags: ['patrol'] }).put('vehicle.car', -36, 0.05, -123.6, 90, { color: '#f1f2f4' }, { tags: ['patrol'] });
K.put('actor.brawler', 0.5, 0.06, 51.4, 180, {}, { tags: ['security'] }).put('actor.brawler', 4.6, 0.06, 62.8, 90, {}, { tags: ['marksman'] }).put('actor.brawler', -61, 0.04, -147, 0, {}, { tags: ['fixer'] });
const walks = [[7, 6, [[7, 24], [7, -34]]], [-7.4, -8, [[-7.4, 28], [-7.4, -36]]], [-20, 45.6, [[-52, 45.6], [-10, 45.6]]], [-7.4, -70, [[-7.4, -54], [-7.4, -116]]], [8, -90, [[8, -56], [8, -118]]]];
walks.forEach(([x, z, patrol], i) => K.put('actor.brawler', x, PAVE, z, i * 70, {}, { tags: ['civilian'], state: { patrol, look: 11 + i * 37 } }));
tagAt('front', 0, 0, 45.6); tagAt('refuge', -64, 0, -147);

const n = {}, ents = K.out.map(e => { const base = e.prefab.replace(/\./g, '_'); n[base] = (n[base] || 0) + 1; return { id: base + '_' + n[base], prefab: e.prefab, parent: null, transform: { position: e.position, rotation: e.rotation, scale: e.scale || [1, 1, 1] }, parameters: e.parameters || {}, components: {}, state: e.state || {}, tags: e.tags || [] }; });
const doc = { format: 'n0ise.level', v: 2, levelSurface: 'asphalt', name: 'Blackwater', env: { time: 18.1, cloud: 0.42, wind: 0.5, windAng: 0, sea: 0.45, tide: -60 }, session: { mode: 'default', weapons: 'none' }, soma: 'regular', hud: { scale: 1, opacity: 1, widgets: {} }, ents };
fs.writeFileSync(new URL('../projects/blackwater/blackwater.n0level.json', import.meta.url), JSON.stringify(doc) + '\n');
console.log('blackwater:', ents.length, 'entities');
