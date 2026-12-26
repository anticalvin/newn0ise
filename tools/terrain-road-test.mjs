// No ground stands through a road: the drawn ground of real squares against the drawn roads of the same squares.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const W = '../projects/templates/open-world/', { HeightField, landMask, terrainGeometry, press } = await import(W + 'terrain.js'), { layRoads, meetDecks, carveRoads } = await import(W + 'roads.js'), { Decks } = await import(W + 'decks.js');
const top = (P, a, b, c) => (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]);
const under = (city, key) => {
  const d = JSON.parse(readFileSync(new URL(`../data/world/za/${city}/t_${key}.json`, import.meta.url))), hf = new HeightField(d); if (hf.baked) meetDecks(hf, d); else carveRoads(hf, d); const T = d.size, H = (x, z) => hf.at(Math.max(0, Math.min(T, x)), Math.max(0, Math.min(T, z)));
  const geo = terrainGeometry(hf, landMask(d), 1), g = layRoads(d, H, new Set(), new Decks()); let r; do r = g.next(); while (!r.done); const roads = [r.value.major, r.value.minor], edge = [0, 40, hf.drawn.m].map(k => hf.drawn.h[k]); press(geo, hf, roads); assert.deepEqual([0, 40, hf.drawn.m].map(k => hf.drawn.h[k]), edge, 'the shared edge stays');
  { const q = geo.attributes.position; for (let k = 0; k < hf.drawn.h.length; k += 37) assert.equal(q.getY(k), hf.drawn.h[k]); } let n = 0, bad = 0;
  for (const { p: P, i: I } of roads) for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; if (top(P, a, b, c) <= .8) continue; const x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; if (x < 0 || z < 0 || x > T || z > T) continue; n++; const o = hf.seen(x, z) - y; if (o > .05 && o < 1) bad++; } return [n, bad];
};
for (const [city, keys] of [['capetown', ['-3_2', '-3_3', '-2_4']], ['johannesburg', ['0_0', '2_1']], ['durban', ['0_0', '-1_0']]]) test('the ground stays under the roads: ' + city, () => { for (const k of keys) { const [n, bad] = under(city, k); assert.ok(n > 3000, n + ' triangles'); assert.ok(bad / n < .0005, `${k}: ${bad} of ${n} are buried`); } });
test('what is drawn and what is asked for are the same ground, whichever way a square is cut', () => { const hf = new HeightField({ grid: 4, size: 40, heights: Array.from({ length: 25 }, (_, i) => (i * 7919 % 13) / 3) }), g = terrainGeometry(hf, Array(25).fill(''), 1), P = g.attributes.position.array, I = g.index.array; for (let k = 0; k < 32 * 3; k += 3) { const v = [0, 1, 2].map(q => I[k + q] * 3), at = q => v.reduce((s, a) => s + P[a + q], 0) / 3; assert.ok(Math.abs(hf.seen(at(0), at(2)) - at(1)) < 1e-4); assert.ok(top(P, ...v) > 0, 'faces up'); } });
