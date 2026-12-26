// Streets just over the edge of a tile (tools/world/bake_edges.mjs): a pavement at a seam stops for the street next door.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { pieces } from './world/bake_edges.mjs';
import { roadIndex } from '../projects/templates/open-world/roads.js';
const dir = 'data/world/za/', man = JSON.parse(fs.readFileSync(dir + 'manifest.json'));
test('only what lies near the square is kept, in that square\'s own measure', () => {
  assert.deepEqual(pieces([-5000, 500, -3000, 500, -50, 500, 50, 500], 0, 0, 1000), [[-3000, 500, -50, 500, 50, 500]]); assert.deepEqual(pieces([0, 500, 100, 500], -10000, 0, 1000), [[-10000, 500, -9900, 500]].filter(() => false));
});
test('the files belong to the tiles they were made from', () => { execFileSync('node', ['tools/world/bake_edges.mjs', '--check']); });
test('Essex Street knows it ends at Albert Road, which is in the next tile', () => {
  const t = JSON.parse(fs.readFileSync(dir + man.regions.capetown.tiles['1_5'].file)), near = JSON.parse(fs.readFileSync(dir + man.regions.capetown.edges.file))['1_5']; assert.equal(roadIndex(t).cover(497, 1, 0, 8045242), false); assert.equal(roadIndex({ ...t, near }).cover(497, 1, 0, 8045242), true);
});
