// Open land: parks, hillsides and squares. node tools/openland-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { finishes, FINISH_STEP, SURF, rasterizeTile, CELL } from '../projects/templates/open-world/surface.js';
import { share } from '../projects/templates/open-world/flora.js';
import { layout } from '../projects/templates/open-world/stage.js';
import { YARDS, LOTS } from '../projects/templates/open-world/scenes.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };

test('a block is laid with one finish, whatever its shape, and a town has no loose gravel', () => {
  const n = 40, g = new Uint8Array(n * n).fill(SURF.ROAD); for (let j = 3; j < 17; j++) for (let i = 3; i < 17; i++) g[j * n + i] = SURF.PLAZA; for (let j = 22; j < 34; j++) for (let i = 5; i < 30; i++) g[j * n + i] = i < 15 ? SURF.PLAZA : SURF.APRON;
  const f = finishes(g, n), a = new Set(), b = new Set(); for (let q = 0; q < n * n; q++) if (g[q] !== SURF.ROAD) (Math.floor(q / n) < 20 ? a : b).add(f[q]); assert.equal(a.size, 1); assert.equal(b.size, 1); for (const v of [...a, ...b]) assert.ok(v >= FINISH_STEP && v <= 3 * FINISH_STEP, 'code ' + v);
  assert.equal(f[2 * n + 8], [...a][0], 'the edge carries the same code'); assert.equal(f[20 * n + 20] && f[0], 0);
});
test('a block that runs over the edge of a square is the same on both sides', () => { const n = 20, g = new Uint8Array(n * n), h = new Uint8Array(n * n); for (let j = 5; j < 9; j++) for (let i = 0; i < 6; i++) { g[j * n + n - 1 - i] = SURF.PLAZA; h[j * n + i] = SURF.PLAZA; } assert.equal(finishes(g, n)[6 * n + n - 1], finishes(h, n)[6 * n]); });
test('the codes stay under the angle of a pavement', () => assert.ok(4 * FINISH_STEP < 64));
test('small plants thin out with distance and never come back', () => { for (const grass of [true, false]) { let last = 1; for (let d = 0; d < 3000; d += 10) { const k = share(d, grass); assert.ok(k <= last && k >= 0); last = k; } } assert.equal(share(0, true), 1); assert.equal(share(80, false), 1); assert.equal(share(900, true), 0); assert.ok(share(2000, false) > 0); });
test('parks and open plots get the new places, and none takes a square over', () => {
  const seen = {}; for (const k of ['1_5', '1_4', '-3_5']) { const d = JSON.parse(fs.readFileSync(`data/world/za/capetown/t_${k}.json`)), hf = new HeightField(d), S = rasterizeTile(d, 1000), here = {};
    for (const s of run(layout(d, 'capetown', (x, z) => hf.at(x, z), (x, z) => S.g[Math.floor(z / CELL) * S.n + Math.floor(x / CELL)], () => true)).spots) if (s.q === YARDS[s.q.name] || s.q === LOTS[s.q.name]) here[s.q.name] = (here[s.q.name] || 0) + 1;
    for (const [q, c] of Object.entries(here)) { seen[q] = (seen[q] || 0) + c; const m = (YARDS[q] || LOTS[q]).most; if (/^(skateplaza|lakeside|sportsday|bookmarket|makersyard|townfountain|fitnesstrail|lawnpicnic)$/.test(q)) assert.ok(c <= m, `${k}: ${c} of ${q}`); } }
  for (const q of ['skateplaza', 'lakeside', 'sportsday', 'makersyard', 'fitnesstrail', 'gardensquare', 'lawnpicnic', 'townfountain', 'pines', 'playpods']) assert.ok(seen[q], 'nowhere: ' + q);
});
test('no garden wall runs across the gate of a house that has its own', async () => {
  const { fillStreets } = await import('../projects/templates/open-world/infill.js'); let homes = 0;
  for (const k of ['13_10', '14_9']) { let d = JSON.parse(fs.readFileSync(`data/world/za/capetown/t_${k}.json`)); const hf = new HeightField(d), H = (x, z) => hf.at(x, z); d = fillStreets(d, H, { style: 'capetown' }); const S = rasterizeTile(d, 1000), L = run(layout(d, 'capetown', H, (x, z) => S.g[Math.floor(z / CELL) * S.n + Math.floor(x / CELL)], () => true));
    for (const s of L.spots) { if (!/^home[A-Z]/.test(s.q.name)) continue; homes++; const c = Math.cos(s.yaw), q = Math.sin(s.yaw); for (const i of L.items) { if (!i[7]) continue; const dx = i[1] - s.x, dz = i[3] - s.z, a = dx * c - dz * q, b = dx * q + dz * c; assert.ok(!(Math.abs(a) < s.q.size[0] - .2 && b > -s.q.size[1] + .2 && b < s.q.size[1] + 2.3), `${k} ${s.q.name}: ${i[0]} at ${a.toFixed(1)}, ${b.toFixed(1)}`); } } }
  assert.ok(homes > 5, 'homes ' + homes);
});

test('one street block has one paving, and a small court takes the slabs of its street', async () => {
  const { finishes, corners, CORNER } = await import('../projects/templates/open-world/surface.js'), n = 60, g = new Uint8Array(n * n), P = 8, B = 7, R = 6, W = 4, at = (i, j) => j * n + i;
  for (let j = 3; j < 57; j++) for (let i = 3; i < 57; i++) g[at(i, j)] = (i % 9 < 7 && j % 9 < 7) ? B : P; for (let i = 0; i < n; i++) for (const k of [28, 29, 30]) g[at(k, i)] = R;
  const f = finishes(g, n), l = new Set(), r = new Set(); for (let q = 0; q < n * n; q++) if (g[q] === P) (q % n < 28 ? l : r).add(f[q]); assert.equal(l.size, 1); assert.equal(r.size, 1); assert.ok(!l.has(0)); assert.ok(!g.some((c, q) => c === B && f[q] > 0 && ![1, -1, n, -n, 2, -2, 2 * n, -2 * n, n + 1, n - 1, -n + 1, -n - 1].some(e => g[q + e] === P)));
  const h = new Uint8Array(n * n), dir = new Uint8Array(n * n); for (let i = 0; i < n; i++) { h[at(i, 10)] = W; dir[at(i, 10)] = 200; } for (let j = 11; j < 17; j++) for (let i = 5; i < 10; i++) h[at(i, j)] = P; for (let j = 11; j < 40; j++) for (let i = 30; i < 50; i++) h[at(i, j)] = P; corners(h, n, dir); assert.equal(dir[at(7, 16)], 200); assert.equal(dir[at(40, 30)], 0); assert.ok(CORNER * 4 < 2000);
});
