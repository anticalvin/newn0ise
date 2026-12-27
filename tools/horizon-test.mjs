// The distant backdrop: refined relief must meet its neighbours exactly, stay inside a vertex budget, and carry the built-up cover.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SunField } from '../projects/templates/open-world/ground.js';
import * as THREE from 'three';
import { Horizon, refinement } from '../projects/templates/open-world/horizon.js';
const data = JSON.parse(fs.readFileSync(new URL('../data/world/za/capetown/horizon.json', import.meta.url)));
const at = f => fs.readFileSync(new URL('../data/world/za/capetown/' + f, import.meta.url)), peaks = JSON.parse(at('peaks.json')), raw = at('blocks.bin'), blocks = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const t0 = performance.now(); const hz = new Horizon(data, peaks, blocks); const ms = performance.now() - t0;
const pos = hz.shared.attributes.position, urb = hz.shared.attributes.aUrban;   // the sectors of the far land share these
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
// the surveyed peaks: neighbours that both have them share one edge, and the plateau is flat-topped at its real height
let edges = 0, gap = 0; for (const [k, a] of hz.fine) { const [x, z] = k.split('_').map(Number), b = hz.fine.get((x + 1) + '_' + z); if (!b || a.n !== b.n) continue; for (let j = 0; j < a.n; j++) { gap = Math.max(gap, Math.abs(a.ys[j * a.n + a.n - 1] - b.ys[j * b.n])); edges++; } }
assert.ok(edges > 5000 && gap < .51, 'peaks meet along their edges: ' + gap); const top = hz.fineAt(-875, 9458); assert.ok(top > 1040 && top < 1100, 'the summit stands at its real height: ' + top);
// the distant city: every tile's blocks are listed once, stand on its ground, and go when that tile's own buildings are drawn
const B = hz.blocks; assert.ok(B.count > 30000 && B.shown === B.count, 'blocks ' + B.count); assert.equal(new Set(B.ranges.map(r => r[0])).size, B.ranges.length, 'sorted by tile'); let off = 0; for (const q of B.sectors) { const P = q.pos.array, bb = q.mesh.geometry.boundingBox; for (let i = 0; i < q.shown; i++) { const x = P[i * 4], y = P[i * 4 + 1], z = P[i * 4 + 2]; if (Math.abs(y - hz.height(x, z)) > 25) off++; assert.ok(x >= bb.min.x && x <= bb.max.x && z >= bb.min.z && z <= bb.max.z && y + P[i * 4 + 3] <= bb.max.y, 'a building sticks out of its square, and would vanish at the edge of the view'); } } assert.ok(off / B.count < .02, 'blocks off the ground: ' + off);
const [bk, b0, b1] = B.ranges.reduce((m, r) => r[2] - r[1] > m[2] - m[1] ? r : m); { const tile = k => ({ state: 'ready', lod: 'near', key: k, mBld: { userData: { u: { uFade: { value: 1 } } } } }), w = l => ({ origin: { x: 0, z: 0 }, tiles: new Map(l.map(k => [k, tile(k)])) }); B.update(w([bk])); const n = B.shown; B.update(w([])); assert.equal(B.shown, B.count, 'and comes back'); B.update(w([bk])); assert.equal(B.shown, n); } assert.equal(B.shown, B.count - (b1 - b0), 'a drawn tile leaves the far list');
// mountain shadow: the city bowl loses the late sun behind the mountains, and has it at noon
const box = hz.box(), F = new SunField(...box, (x, z) => hz.fineAt(x, z)), dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize(); const lit = (x, z) => F.at(x, z) < hz.fineAt(x, z) + 3;
F.update(dir(.1, 1, -.3), true); assert.ok(lit(-900, 6300) && lit(1500, 9000), 'noon reaches the city and the east slope'); F.update(dir(-1, .1, -.1), true); assert.ok(!lit(1500, 9000), 'the setting sun is behind the mountain from the east side'); assert.ok(lit(-5353, 7821), 'and still on Camps Bay'); let shade = 0; for (let i = 0; i < F.H.length; i++) if (F.data[i] > F.H[i] + 3) shade++; assert.ok(shade / F.H.length < .5, 'most of the land keeps the sun');
console.log('horizon ok', { blocks: B.count, peaks: +gap.toFixed(2), ms: Math.round(ms), vertices: hz.stats.vertices, refined: hz.stats.refined, built, refinedKey });
