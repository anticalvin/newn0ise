import test from 'node:test';
import assert from 'node:assert/strict';
import { groundInk, roadRank, INK } from '../projects/templates/open-world/mapink.js';
test('sea is blue, land is not, and deeper water is darker', () => { const sea = groundInk(-1, 0), deep = groundInk(-20, 0), land = groundInk(20, 0); assert.ok(sea[2] > sea[0] * 1.5 && land[2] <= land[1]); assert.ok(deep[1] < sea[1]); });
test('a slope facing the light is brighter than one turned away', () => assert.ok(groundInk(200, -.3)[1] > groundInk(200, .3)[1]));
test('main roads outrank streets', () => { assert.deepEqual(['motorway', 'primary_link', 'tertiary', 'residential', undefined].map(roadRank), [2, 2, 1, 0, 0]); });
test('the route stands out from every road and ground colour', () => { const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), r = v(INK.route); for (const k of ['sea', 'land', 'green', 'sand', 'minor', 'mid', 'major']) assert.ok(Math.hypot(...v(INK[k]).map((x, i) => x - r[i])) > 90, k); });
