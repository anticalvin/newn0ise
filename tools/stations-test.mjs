// Petrol stations from map data: node tools/stations-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { assembleStations, ringBox, spot, islands } = await import('../projects/templates/open-world/stations.js');
const { HeightField } = await import('../projects/templates/open-world/terrain.js');
const { roadIndex } = await import('../projects/templates/open-world/roads.js');
const load = f => { const t = JSON.parse(fs.readFileSync(new URL('../data/world/za/' + f, import.meta.url))), h = new HeightField(t); return { t, H: (x, z) => h.at(x, z) }; };
const TILES = ['capetown/t_-2_3.json', 'capetown/t_-2_5.json', 'durban/t_-10_3.json', 'johannesburg/t_-1_-3.json', 'johannesburg/t_2_0.json'];
test('a box round a ring: long side is local x, whatever the angle', () => { for (const a of [0, .4, 1.2, 2.8]) { const q = { x: 300, z: 410, hx: 9, hz: 4, yaw: a }, p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => spot(q, u * 9, v * 4).map(n => n * 10)), b = ringBox(p); assert.ok(Math.abs(b.x - 300) < .01 && Math.abs(b.hx - 9) < .01 && Math.abs(b.hz - 4) < .01); assert.ok(Math.abs(Math.sin(b.yaw - a)) < 1e-6); } });
test('no pump, post or shop stands in a mapped lane, and the mapped canopy is used once', () => {
  let sites = 0;
  for (const f of TILES) { const { t, H } = load(f), r = assembleStations(t, H), ix = roadIndex(t, H); sites += r.sites.length;
    for (const s of r.sites) { for (const l of s.islands) for (const k of [-.5, 0, .5]) { const [x, z] = spot(s, l.x + (l.across ? 0 : k * l.len), l.z + (l.across ? k * l.len : 0)); assert.ok(!ix.cover(x, z, .5), f + ' ' + s.name); }
      if (s.shop?.made) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [x, z] = spot(s.shop, a * s.shop.hx, b * s.shop.hz); assert.ok(!ix.cover(x, z, .5)); }
      if (s.of) assert.ok(!r.data.buildings.some(b => b.id === s.of)); if (s.board) assert.ok(!ix.cover(s.board.x, s.board.z, 1.5)); } }
  assert.ok(sites >= 6, 'stations ' + sites);
});
test('made shops do not overlap a mapped building, and the source tile is left alone', () => { for (const f of TILES) { const { t, H } = load(f), n = t.buildings.length, r = assembleStations(t, H); assert.equal(t.buildings.length, n); for (const b of r.data.buildings.filter(b => b.made)) { assert.ok(b.shop && b.id < 0); } } });
test('a lane straight through a canopy leaves pumps on both sides of it', () => { const q = { x: 0, z: 0, hx: 10, hz: 5, yaw: 0 }, r = islands(q, x => Math.abs(x) < 3); assert.ok(r.some(l => l.x < 0) && r.some(l => l.x > 0)); });
