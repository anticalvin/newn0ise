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
