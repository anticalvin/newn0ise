// Houses on empty city streets, the join at the edge of the detailed data, and the proving ground. node tools/infill-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { fillStreets, part, joinEdge } from '../projects/templates/open-world/infill.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
import { rasterizeTile, SURF, CELL } from '../projects/templates/open-world/surface.js';
import { RegionFrame } from '../projects/templates/open-world/georef.js';
import { LOTS } from '../projects/templates/open-world/scenes.js';
import { bodies } from '../projects/templates/open-world/traffic-models.js';
const root = new URL('../data/world/za/', import.meta.url), json = f => JSON.parse(fs.readFileSync(new URL(f, root))), M = json('manifest.json');
const load = f => { const d = json(f), hf = new HeightField(d); return { d, H: (x, z) => hf.at(x, z) }; }, mid = b => { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } return [x / b.p.length / 5, z / b.p.length / 5]; };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
test('bare city streets get houses: none on a road, none on a mapped building, the mapped ones untouched, the same every time', () => {
  for (const f of ['capetown/t_13_10.json', 'capetown/t_8_6.json', 'johannesburg/t_-8_3.json', 'durban/t_-7_-13.json']) { const { d, H } = load(f), q = fillStreets(d, H), add = q.buildings.filter(b => b.hs === 'infill'), S = rasterizeTile({ ...d, buildings: [] }, 1000);
    assert.ok(add.length > 100, f + ' ' + add.length); assert.deepEqual(q.buildings.slice(0, d.buildings.length), d.buildings); assert.deepEqual(q, fillStreets(d, H)); assert.equal(new Set(q.buildings.map(b => b.id)).size, q.buildings.length, f + ' ids'); assert.ok(add.every(b => Number.isSafeInteger(b.id)));
    let road = 0, onto = 0; for (const b of add) { const [x, z] = mid(b); for (let i = 0; i < 8; i += 2) { const k = S.g[Math.floor(b.p[i + 1] / 10 / CELL) * S.n + Math.floor(b.p[i] / 10 / CELL)]; if (k === SURF.ROAD) road++; } if (d.buildings.some(o => inside(o.p, x * 10, z * 10))) onto++; } assert.equal(road, 0, f + ' corners on a road'); assert.equal(onto, 0, f + ' on a mapped building'); }
});
test('parks, water, runways and steep ground stay empty', () => {
  const d = { tx: 1, tz: 1, buildings: [], roads: [{ id: 1, c: 'residential', p: [0, 5000, 10000, 5000] }], areas: [], pois: [] }, flat = () => 20; assert.ok(fillStreets(d, flat).buildings.length > 60);
  for (const k of ['park', 'water', 'wood', 'pitch']) assert.equal(fillStreets({ ...d, areas: [{ k, p: [0, 0, 10000, 0, 10000, 10000, 0, 10000] }] }, flat).buildings.length, 0, k);
  assert.equal(fillStreets(d, (x, z) => 20 + z * .7).buildings.length, 0, 'steep'); assert.equal(fillStreets(d, flat, { hard: { bands: [{ p: [[0, 500], [1000, 500]], w: 60 }], polys: [] } }).buildings.length, 0, 'runway');
});
test('a line is cut where the data ends, and the two halves meet', () => {
  const p = [0, 5000, 10000, 5000], west = part(p, x => x < 400), east = part(p, x => x >= 400); assert.equal(west.runs.length, 1); assert.ok(Math.abs(west.runs[0].at(-2) - 4000) <= 1); assert.ok(Math.abs(east.runs[0][0] - 4000) <= 1);
  const J = joinEdge({ roads: [{ id: 1, c: 'residential', p }], buildings: [], areas: [], pois: [] }, { roads: [{ id: 9, c: 'residential', p: [0, 5040, 10000, 5040] }], buildings: [{ id: 2, p: [8000, 0, 8100, 0, 8100, 100, 8000, 100] }, { id: 3, p: [1000, 0, 1100, 0, 1100, 100, 1000, 100] }], areas: [], pois: [] }, x => x < 400);
  assert.equal(J.roads.length, 2); assert.deepEqual(J.roads[0].p.slice(-2), J.roads[1].p.slice(0, 2)); assert.deepEqual(J.buildings.map(b => b.id), [2]);
});
test('every square the manifest promises exists', () => { for (const r of Object.values(M.regions)) for (const t of Object.values(r.tiles)) assert.ok(fs.existsSync(new URL(t.file, root)), t.file); });
test('the proving ground is on open land: no mapped road or runway crosses it, and every place on it can be built', () => {
  const made = json('venues/made.json'), R = M.regions.capetown, F = new RegionFrame(R.zone, R.e0, R.n0), air = json('venues/-34_18.json').filter(r => r.p && /runway|taxiway|apron/.test(r.k)).flatMap(r => { const l = []; for (let i = 0; i < r.p.length; i += 2) { const q = F.toLocal(r.p[i], r.p[i + 1]), o = l.at(-1); if (o) for (let k = 1, n = Math.ceil(Math.hypot(q.x - o.x, q.z - o.z) / 25); k < n; k++) l.push({ x: o.x + (q.x - o.x) * k / n, z: o.z + (q.z - o.z) * k / n }); l.push(q); } return l; });
  for (const m of made) { if (m.k === 'harbour') continue; if (m.k === 'lot') { assert.ok(LOTS[m.lot], m.lot); for (const c of LOTS[m.lot].cars || []) if (c[3]) assert.ok(bodies[c[3]], 'no such car: ' + c[3]); continue; } for (let i = 0; i < m.p.length; i += 2) { const q = F.toLocal(m.p[i], m.p[i + 1]); for (const a of air) assert.ok(Math.hypot(a.x - q.x, a.z - q.z) > 60, m.n); } }
  const loops = made.filter(m => m.p && m.p[0] === m.p.at(-2) && m.p[1] === m.p.at(-1)); assert.equal(loops.length, 3);
});
test('the sea is deeper than its surface, the beach meets it without a step, and dry land is untouched', async () => {
  const { seabed } = await import('../projects/templates/open-world/wilds.js'); assert.equal(seabed(40), 40); assert.equal(seabed(1), 1); assert.ok(seabed(0) < -3); assert.ok(Math.abs(seabed(.999) - 1) < .01); assert.equal(seabed(-60), -30); let last = 9; for (let h = 2; h > -8; h -= .1) { const y = seabed(h); assert.ok(y <= last); last = y; }
});

test('a works area with streets and no buildings fills up, but squares with footpaths and the mapped old centre stay open', () => {
  const { d, H } = load('capetown/t_1_4.json'), q = fillStreets(d, H), add = q.buildings.filter(b => b.hs === 'infill'); assert.ok(add.length > 110, add.length); assert.equal(new Set(q.buildings.map(b => b.id)).size, q.buildings.length);
  const calm = fillStreets(d, H, { calm: [500, 500, 900] }).buildings.filter(b => b.hs === 'infill'); assert.ok(calm.length < 10, calm.length); assert.deepEqual(fillStreets(d, H), q);
});
