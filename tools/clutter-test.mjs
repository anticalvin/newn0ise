// What stands on a street: node tools/clutter-test.mjs
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) };
const { plan, modelFor, ADS, Clutter } = await import('../projects/templates/open-world/clutter.js');
const { parkingOffset, carriageWidth, laneInfo, CLASSES } = await import('../projects/templates/open-world/roads.js');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const road = (c, o = {}) => ({ id: 41, c, p: [1000, 5000, 9000, 5000], ...o }), tile = roads => ({ size: 1000, roads }), H = () => 0, far = () => 99, yes = () => true;
ok('a parked car leaves the driving lanes clear on every kind of street', () => {
  for (const c of Object.keys(CLASSES)) for (const lanes of [undefined, '1', '2', '3', '4', '5']) for (const oneway of [undefined, 'yes']) { const r = road(c, { lanes, oneway }), o = parkingOffset(r); if (o == null) continue; const w = carriageWidth(r), l = laneInfo(r).lanes, side = Math.min(w / 2 * (1 - 1 / l), l >= 3 ? o - 2 : 99); assert(side + .9 <= o - .8, `${c} ${lanes} ${side} ${o}`); assert(o + .86 < w / 2 + 1.2, 'room to walk past'); }
});
ok('nobody parks on motorways, links, bridges or in tunnels', () => { for (const r of [road('motorway'), road('trunk'), road('primary_link'), road('residential', { bridge: 'yes' }), road('residential', { tunnel: 'yes' }), road('footway')]) assert.equal(parkingOffset(r), null); });
ok('a street is the same every visit', () => assert.deepEqual(plan(tile([road('residential')]), 'capetown', H, far, yes), plan(tile([road('residential')]), 'capetown', H, far, yes)));
ok('cars keep a car length apart and stay clear of other roads', () => { const p = plan(tile([road('tertiary', { lanes: '3', oneway: 'yes' })]), 'capetown', H, far, yes); assert(p.cars.length > 20); for (const a of p.cars) for (const b of p.cars) if (a !== b && Math.abs(a[2] - b[2]) < 1) assert(Math.abs(a[0] - b[0]) > 5.5); assert.equal(plan(tile([road('tertiary')]), 'capetown', H, () => 2, yes).cars.length, 0); });
ok('nothing stands where it may not', () => { const p = plan(tile([road('primary')]), 'durban', H, far, () => false); assert.equal(p.cars.length + p.trees.length + p.poles.length + p.small.length + p.boards.length, 0); });
ok('a tavern takes a level plot by a main road, faces it and keeps its plot clear', () => { let got = 0; for (let id = 1; id < 30; id++) { const p = plan(tile([road('secondary', { id })]), 'other', H, far, yes); got += p.bars.length; assert(p.bars.length < 3); for (const b of p.bars) { assert(Math.abs(b[2] - 500) > 9); assert(Math.sign(Math.cos(b[3])) === Math.sign(500 - b[2]), 'faces the road'); for (const c of [...p.cars, ...p.small, ...p.signs, ...p.boards]) assert(Math.abs(c[0] - b[0]) > 6.6 || Math.abs(c[2] - b[2]) > 7.6); } assert.equal(plan(tile([road('secondary', { id })]), 'other', x => x * .3, far, yes).bars.length, 0, 'not on a slope'); } assert(got > 20); });
ok('wires join neighbouring poles only', () => { for (let id = 1; id < 60; id++) for (const [a, b] of plan(tile([road('residential', { id })]), 'other', H, far, yes).wires) assert(Math.hypot(a[0] - b[0], a[2] - b[2]) < 48); });
ok('every brand is a full record and every car a known body', () => { for (const a of ADS) assert.equal(a.length, 5); for (let i = 0; i <= 20; i++) assert(['sedan', 'metro', 'hatch', 'suv', 'bakkie', 'taxi'].includes(modelFor(i / 20))); });
ok('railings line the kerb near a junction, off the road, and leave the corner itself open', () => {
  let got = 0; for (let id = 1; id < 20; id++) { const r = road('primary', { id }), edge = carriageWidth(r) / 2, near = x => Math.abs(x - 500) - 5, rails = (region, nr) => plan(tile([r]), region, H, nr, yes).small.filter(c => c[4] === 'rail'); const l = rails('johannesburg', near); got += l.length;
    for (const c of l) { assert(near(c[0]) > 3.4 && near(c[0]) < 13); assert(Math.abs(c[2] - 500) > edge); } assert.equal(rails('johannesburg', far).length, 0); assert.equal(rails('other', near).length, 0); } assert(got > 40, got);
});
ok('a house wire runs from the pole top to a low house nearby, never to a tower or across the suburb', () => {
  const house = (x, h) => ({ h, p: [x, 1000, x + 100, 1000, x + 100, 1100, x, 1100] }), run = b => Clutter.prototype.drops.call({}, { data: { buildings: b }, hf: { at: () => 0 } }, [[100, 0, 90, 0]]);
  const l = run([house(1000, 4)]); assert(l.length > 0 && l.length % 6 === 0); assert(Math.abs(l[1] - 7.4) < 1e-9); assert(Math.abs(l.at(-2) - 3.2) < 1e-9); assert.equal(run([house(1000, 30)]).length, 0); assert.equal(run([house(2000, 4)]).length, 0);
});
console.log(`${n} passed`);
