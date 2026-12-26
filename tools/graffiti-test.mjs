import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import { walls, roadside, yardWalls, wallHit, cellsOf, SQ, WORDS, boxWalls, spreadAt, vary, REACH } from '../projects/templates/open-world/graffiti.js';
import { BuildingIndex, glassOf } from '../projects/templates/open-world/buildings.js';
const tile = f => JSON.parse(fs.readFileSync(new URL('../data/world/za/' + f, import.meta.url)));
const setup = t => { const bi = new BuildingIndex(); bi.addTile('a', t, 0, 0); return walls(t, () => 5, (x, z) => !bi.inside(x, z)); };
test('a city tile gets a share of painted walls, all outside buildings and off the ground', () => {
  const t = tile('capetown/t_-2_4.json'), l = setup(t); assert.ok(l.length > 15 && l.length <= 560, l.length);
  for (const [x, y, z, yaw, w, h, c] of l) { assert.ok([x, y, z, yaw, w, h].every(Number.isFinite)); assert.ok(y > 5 && w >= 1.1 && w < 6 && Math.abs(h - w / 2) < 1e-9); assert.ok(c >= 0 && c < 32 && Number.isInteger(c)); }
  assert.deepEqual(l, setup(t));
});
test('places of worship, schools, hospitals and homes of memory are never painted', () => {
  const p = [0, 0, 300, 0, 300, 200, 0, 200].map(v => v + 1000); for (const k of ['church', 'mosque', 'school', 'hospital', 'museum', 'memorial']) assert.equal(walls({ buildings: Array.from({ length: 40 }, (_, i) => ({ id: i, k, h: 6, p })) }, () => 0, () => true).length, 0, k);
});
test('a ray finds the near wall, the point along it, and a normal facing you', () => {
  const r = [{ id: 1, pts: [0, 0, 10, 0, 10, 6, 0, 6] }], h = wallHit(r, { x: 4, y: 1.6, z: -3 }, { x: 0, y: .1, z: 1 }); assert.ok(Math.abs(h.d - 3) < 1e-9 && Math.abs(h.y - 1.9) < 1e-9); assert.ok(h.nz < 0); assert.ok(Math.abs(Math.hypot(h.x - h.ax, h.z - h.az) - h.u) < 1e-9); assert.equal(wallHit(r, { x: 4, y: 1, z: -3 }, { x: 0, y: 0, z: -1 }), null);
});
test('paint near a join lands on both squares', () => { assert.deepEqual(cellsOf(1, .05), [0]); assert.deepEqual(cellsOf(SQ.w - .01, .05), [0, 1]); assert.ok(WORDS.every(w => /^[A-Z0-9]+$/.test(w))); });
test('highway barriers and ramp walls get tagged, a share of them, the same ones every time, and never past the limit', () => {
  const sides = Array.from({ length: 60 }, (_, i) => [i * 12, 40, i * 12 + 12, 40, 3, 7.5, 0]), a = roadside({ sides }, .55), b = roadside({ sides }, .55); assert.ok(a.length > 5, a.length); assert.deepEqual(a, b); const paint = [Array.from({ length: 300 }, (_, i) => [i * 3, 500, 4])]; assert.ok(roadside({ paint }, .1).length < roadside({ paint }, .8).length);
  for (const [x, y, z, yaw, w, h] of a) { assert.ok([x, y, z, yaw, w, h].every(Number.isFinite)); assert.ok(y > 3 && y < 7.5, 'on the wall: ' + y); } assert.ok(roadside({ sides: Array.from({ length: 20 }, () => sides).flat() }, 1, 50).length <= 51); assert.deepEqual(roadside({}, 1), []); assert.deepEqual(yardWalls([]), []);
});

test('yard walls take paint on the side you stand on, and a ray over the top of one reaches what is behind', () => {
  const o = { c: [10, 1, 5], h: [1.4, 1, .1], q: [0, 0, 0, 1], of: ['plaster', 10, 0, 5, 0, 0, 0, 1] }, [r] = boxWalls([o, { ...o, of: ['bench', 10, 0, 5, 0, 0, 0, 0] }]); assert.equal(boxWalls([{ ...o, gone: true }]).length, 0);
  const eye = { x: 10, y: 1.6, z: 2 }, back = { id: 2, pts: [0, 9, 20, 9, 20, 12, 0, 12], top: 8 }, a = wallHit([r, back], eye, { x: 0, y: -.05, z: 1 }, 13), b = wallHit([r, back], eye, { x: 0, y: .3, z: 1 }, 13); assert.ok(a.z < 5 && a.nz < 0); assert.ok(Math.abs(b.z - 9) < 1e-9); assert.equal(b.rec, back);
});
test('paint spreads with distance in steps, and every spot has a drawing', () => { assert.equal(spreadAt(0, 1), spreadAt(0, 1.4)); assert.ok(spreadAt(1, REACH) > spreadAt(1, 1) * 1.5 && spreadAt(1, REACH) < spreadAt(1, 1) * 2.2); for (let c = 0; c < 32; c++) for (const r of [0, .2, .9]) assert.ok(vary(c, r) >= 0 && vary(c, r) < 48); });

test('paint keeps off the glass: under the sill or on the bare wall between two windows, and never on the front door', () => {
  const t = tile('capetown/t_1_5.json'), l = setup(t); assert.ok(l.length > 200); let seen = 0;
  for (const [x, y, z, , w, h] of l) {
    let hit = null; for (const b of t.buildings) { const p = b.p; let A = 0, far = -1, long = 0; for (let i = 0, m = p.length / 2; i < m; i++) { const j = (i + 1) % m, L = Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; if (L > long) { long = L; far = i; } }
      for (let i = 0, m = p.length / 2; i < m; i++) { const j = (i + 1) % m, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, dx = p[j * 2] / 10 - ax, dz = p[j * 2 + 1] / 10 - az, L = Math.hypot(dx, dz); if (L < 3.4) continue; const u = ((x - ax) * dx + (z - az) * dz) / L / L; if (u < 0 || u > 1) continue; if (Math.abs(Math.hypot(ax + dx * u - x, az + dz * u - z) - .045) < 1e-3) hit = { b, u: u * L, L, front: i === far, G: glassOf(b, b.h, Math.abs(A) / 200) }; } }
    if (!hit) continue; seen++; const bays = Math.max(1, Math.round(hit.L / 2.95)), bw = hit.L / bays, off = hit.u / bw % 1, gap = Math.min(off, 1 - off) * bw;
    assert.ok(y - 5 + h <= hit.G.sill + .05 || w / 2 + gap <= hit.G.pier / 2 + .2, JSON.stringify([hit.b.id, y - 5, h, hit.G, gap, w])); if (hit.front) assert.ok(Math.abs(hit.u - (Math.floor(bays / 2) + .5) * bw) >= w / 2 + 1);
  } assert.ok(seen > 200);
});
test('paint needs a wall that is drawn, and never covers a door', async () => { const { held } = await import('../projects/templates/open-world/graffiti.js'); const box = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1].map(v => v * 10), b = { h: 9, p: box(0, 0, 20, 10), parts: [{ p: box(0, 2, 20, 10), h: 9 }, { p: box(0, 0, 20, 2), h: 9, mh: 4 }] }; assert.equal(held(b)(10, 0, 2, Math.PI), false, 'a canopy over the street is no wall'); assert.equal(held(b)(10, 10, 2, 0), true); assert.equal(held(b)(19.8, 10, 2, 0), false, 'off the corner'); assert.equal(held(b)(10, 10, 2, 0, 12), false, 'over the top'); const plain = { h: 9, p: b.p }; assert.equal(held(plain, { x: 10, z: 0 })(10.5, 0, 2, Math.PI), false); assert.equal(held(plain, { x: 10, z: 0 })(15, 0, 2, Math.PI), true); });
