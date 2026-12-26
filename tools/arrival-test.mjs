// The street doors of the three homes: a clear way in, real models, nothing overlapping, and only what has room.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ARRIVALS, WAY, HEAD, solids, fitting } from '../projects/templates/open-world/arrival.js';
import { HOMES, doorway, toWorld } from '../projects/templates/open-world/homeplan.js';
const kit = JSON.parse(readFileSync(new URL('../data/world/za/kit.json', import.meta.url))).models, box = m => kit[m]?.b;
test('every home has an entrance of its own', () => { const l = Object.values(HOMES).map(h => ARRIVALS[h.look]); assert.ok(l.every(Boolean)); assert.equal(new Set(l).size, 3); assert.equal(new Set(l.map(a => a.things.map(t => t[0]).join())).size, 3); });
for (const [k, A] of Object.entries(ARRIVALS)) {
  test(k + ': every model is in the street kit', () => { for (const [m] of A.things) assert.ok(box(m), m); });
  test(k + ': the way in is empty from the kerb to the glass', () => { for (const [u, v, w, d] of solids(A, box)) assert.ok(Math.abs(u) - w > WAY - .01, `${u} ${v}`); for (const [u, y, v, w, h, , , , tilt] of A.parts) if (Math.abs(u) - w / 2 < WAY && y + h / 2 > .1) assert.ok(y - h / 2 > HEAD + .1, `${u} ${y} ${v} ${tilt}`); });
  test(k + ': things do not stand in each other or in the piers, and all stay near the wall', () => { const l = solids({ parts: [], things: A.things }, box), all = solids(A, box); for (const [i, a] of l.entries()) { assert.ok(a[1] + a[3] < 2.6, A.things[i][0]); assert.ok(a[1] - a[3] > -.08, A.things[i][0] + ' in the wall'); for (const b of all) if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .01) assert.ok(Math.abs(a[0] - b[0]) > a[2] + b[2] - .02 || Math.abs(a[1] - b[1]) > a[3] + b[3] - .02, `${A.things[i][0]} at ${a[0]} and ${b[0]}`); } });
  test(k + ': on a road, in a wall or on a cliff nothing is put down', () => { assert.equal(fitting(A, box, () => 0).length, A.things.length); assert.equal(fitting(A, box, () => null).length, 0); assert.equal(fitting(A, box, u => u * 2).length, 0); });
}
test('nothing else of the street is put on the strip an entrance uses', () => { for (const h of Object.values(HOMES)) for (const u of [-10, -7, 0, 7, 10]) { const p = toWorld(h, u, 1); assert.ok(doorway(p.x, p.z), h.name + ' ' + u); } });
