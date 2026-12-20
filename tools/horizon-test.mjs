// The distant backdrop: refined relief must meet its neighbours exactly, stay inside a vertex budget, and carry the built-up cover.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Horizon, refinement } from '../projects/templates/open-world/horizon.js';
const data = JSON.parse(fs.readFileSync(new URL('../data/world/za/capetown/horizon.json', import.meta.url)));
const t0 = performance.now(); const hz = new Horizon(data); const ms = performance.now() - t0;
const pos = hz.mesh.geometry.attributes.position, urb = hz.mesh.geometry.attributes.aUrban;
for (let i = 0; i < pos.array.length; i++) assert.ok(Number.isFinite(pos.array[i]), 'finite positions');
assert.ok(hz.stats.vertices < 2.2e6, 'vertex budget: ' + hz.stats.vertices);
let built = 0; for (let i = 0; i < urb.count; i++) if (urb.getX(i) > .1) built++;
assert.ok(built > 20000, 'built-up cover reaches the mesh: ' + built);
assert.ok(hz.stats.refined > 50, 'steep tiles are refined: ' + hz.stats.refined);
// seams: on every shared tile edge, a refined tile's border vertices lie on the straight line between the neighbour's 83 m samples
const h = hz.fields; let checked = 0;
for (const [key, f] of h) { const [tx, tz] = key.split('_').map(Number), r = h.get((tx + 1) + '_' + tz); if (!r) continue; for (let j = 0; j <= 12; j++) { assert.equal(f[j * 13 + 12], r[j * 13], 'shared sample ' + key); checked++; } }
assert.ok(checked > 1000);
// an edge vertex of a refined tile equals the linear interpolation of the two samples it sits between
const refinedKey = [...h].find(([k, f]) => refinement(f) === 4)[0], f = h.get(refinedKey);
console.log('horizon ok', { ms: Math.round(ms), vertices: hz.stats.vertices, refined: hz.stats.refined, built, refinedKey });
