// Real Cape Town tiles: lamps stay off carriageways. A controlled two-road junction below
// separately checks emitted pavement triangles so merely removing all pavements cannot pass.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert/strict';
import { roadIndex, carriageWidth, roadGeometries, CLASSES } from '../projects/templates/open-world/roads.js';
import { streetProps } from '../projects/templates/open-world/buildings.js';
const dir = fileURLToPath(new URL('../data/world/za/capetown/', import.meta.url)), files = fs.readdirSync(dir).filter(f => /^t_/.test(f));
let lamps = 0, bad = 0;
for (const f of files) {
  const t = JSON.parse(fs.readFileSync(dir + f)), H = () => 0, ix = roadIndex(t), P = streetProps(t, H, r => !!CLASSES[r.c] && CLASSES[r.c].car && r.c !== 'service' && r.c !== 'track');
  for (const [x, , z, , , deck] of P.lamps) { lamps++; if (!deck && ix.cover(x, z, 0.4)) bad++; }   // a lamp on a bridge stands on its parapet, above whatever passes below
}
assert.ok(lamps > 100, 'lamps still appear'); assert.equal(bad, 0, 'no lamp on a carriageway');

const street = { id: 10, c: 'residential', p: [-300, 0, 300, 0], tight: 1 };   // no parking bay, so with and without a pavement the tar is the same width
const crossing = { id: 11, c: 'residential', p: [0, -300, 0, 300], sidewalk: 'no' };
const halfWidth = carriageWidth(crossing) / 2;
function pavementTriangles(crossroads) {
  const triangles = sidewalk => {
    const roads = [{ ...street, sidewalk }, ...(crossroads ? [crossing] : [])];
    const mesh = roadGeometries({ roads }, () => 0, new Set()).minor, out = [];
    for (let i = 0; i < mesh.i.length; i += 3) out.push(mesh.i.slice(i, i + 3).map(v => mesh.p.slice(v * 3, v * 3 + 3)));
    return out;
  };
  // Isolate the actual extra geometry, not a particular shader colour or elevation.
  const noPavement = new Set(triangles('no').map(t => JSON.stringify(t)));
  return triangles('both').filter(t => !noPavement.has(JSON.stringify(t)));
}
const spansCrossing = t => Math.min(...t.map(p => p[0])) < halfWidth && Math.max(...t.map(p => p[0])) > -halfWidth;
const uninterrupted = pavementTriangles(false), clipped = pavementTriangles(true);
assert.ok(uninterrupted.some(spansCrossing), 'without a crossing the pavement continues down the street');
assert.ok(clipped.some(t => t.every(p => p[0] <= -halfWidth)) && clipped.some(t => t.every(p => p[0] >= halfWidth)), 'pavements remain before and after the crossing');
assert.equal(clipped.filter(spansCrossing).length, 0, 'no pavement triangle crosses the other carriageway');
console.log({ tiles: files.length, lamps, lampsOnRoad: bad, junctionTrianglesBefore: uninterrupted.length, junctionTrianglesAfter: clipped.length });
{ // rails where the land falls away beside a main road
  const { fallsAway, steady } = await import('../projects/templates/open-world/roads.js'), assert = (await import('node:assert/strict')).default;
  assert.equal(fallsAway(() => 10, 10), false); assert.equal(fallsAway(d => 10 - d * .1, 10), false, 'a gentle bank'); assert.equal(fallsAway(d => 10 - d * .5, 10), true, 'a mountain pass'); assert.equal(fallsAway(d => 1.2 - d * .2, 1.2), true, 'the sea'); assert.equal(fallsAway(d => 10 + d, 10), false, 'a cutting');
  assert.deepEqual(steady([true, true, false, true, true]), [true, true, true, true, true], 'no rail one station long'); assert.deepEqual(steady([true, false, false, false, true, false, false, false, true]), [true, false, false, false, false, false, false, false, true], 'no gap one station long');
  console.log('  ok  rails stand where the land falls away');
}

/* clearOfRoads only looks in the cells and at the edges within reach: it has to answer as if it had looked at every road */
{
  const { RoadGraph } = await import('../projects/templates/open-world/roads.js'), G = new RoadGraph(); let widest = 0, said = 0;
  for (const [x, z] of [[-1, 4], [0, 4], [1, 4], [1, 5]]) G.addTile(x + ',' + z, JSON.parse(fs.readFileSync(dir + `t_${x}_${z}.json`)), x * 1000, z * 1000);
  const all = [...G.byTile.values()].flat().filter(e => e.cls.car); for (const e of all) widest = Math.max(widest, carriageWidth(e.r) / 2);
  for (const file of files) for (const r of JSON.parse(fs.readFileSync(dir + file)).roads) if (CLASSES[r.c]?.car) widest = Math.max(widest, carriageWidth(r) / 2); assert.ok(widest < 24, 'a road is wider than WIDEST: ' + widest);
  const slow = (x, z, pad) => all.every(e => { const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, t = Math.max(0, Math.min(1, ((x - e.a.x) * dx + (z - e.a.z) * dz) / (e.len * e.len))); return Math.hypot(x - e.a.x - t * dx, z - e.a.z - t * dz) >= carriageWidth(e.r) / 2 + pad; });
  for (let i = 0; i < 3000; i++) { const x = -900 + (i * 7919 % 28000) / 10, z = 4100 + (i * 6131 % 17000) / 10, pad = [0, .3, 1.6, 6][i % 4], a = G.clearOfRoads(x, z, pad); if (!a) said++; assert.equal(a, slow(x, z, pad), `${x},${z} pad ${pad}`); }
  assert.ok(said > 100, 'some of them are in a road');
}
console.log('clearOfRoads: same answer as looking at every road');
