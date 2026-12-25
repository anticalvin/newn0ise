import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { papers, KIND } from '../projects/templates/open-world/papers.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
import { rasterizeTile, CELL, SURF } from '../projects/templates/open-world/surface.js';
const { cells, size } = JSON.parse(fs.readFileSync('assets/world/papers.json', 'utf8')), inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const a = p[i] / 10, b = p[i + 1] / 10, d = p[j] / 10, e = p[j + 1] / 10; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const tile = (r, a, b) => { const d = JSON.parse(fs.readFileSync(`data/world/za/${r}/t_${a}_${b}.json`)), hf = new HeightField(d), S = rasterizeTile(d, 1000), near = new Map(); d.buildings.forEach(q => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < q.p.length; i += 2) { x0 = Math.min(x0, q.p[i] / 10); x1 = Math.max(x1, q.p[i] / 10); z0 = Math.min(z0, q.p[i + 1] / 10); z1 = Math.max(z1, q.p[i + 1] / 10); } for (let i = Math.floor(x0 / 20); i <= x1 / 20; i++) for (let j = Math.floor(z0 / 20); j <= z1 / 20; j++) (near.get(i + ',' + j) || near.set(i + ',' + j, []).get(i + ',' + j)).push(q.p); });
  const H = (x, z) => hf.at(Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, z))), open = (x, z) => !(near.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []).some(p => inside(p, x, z)), cls = (x, z) => S.g[Math.floor(z / CELL) * S.n + Math.floor(x / CELL)]; return { d, H, open, cls, soft: (x, z) => ![SURF.ROAD, SURF.WATER, SURF.BUILDING].includes(cls(x, z)) }; };
test('the picture has 32 posters, 8 murals, 8 stickers and 32 bits of litter, each in its own place', () => {
  assert.equal(cells.length, 80); for (const [k, [from, n]] of Object.entries(KIND)) for (let i = from; i < from + n; i++) assert.equal(cells[i][0], ['poster', 'mural', 'sticker', 'litter'].indexOf(k), k + ' ' + i); for (const c of cells) { assert.ok(c[1] >= 0 && c[4] <= 1 && c[3] > c[1] && c[4] > c[2]); assert.ok(c[5] > .02 && c[5] < 3.6 && c[6] > .02 && c[6] < 2); const px = (c[3] - c[1]) * size[0] / ((c[4] - c[2]) * size[1]); assert.ok(px > .5 && px < 2.1); }
});
const places = [['capetown', 1, 5], ['capetown', -2, 4], ['johannesburg', 0, 0], ['durban', 1, -1]].filter(([r, a, b]) => fs.existsSync(`data/world/za/${r}/t_${a}_${b}.json`));
test('trade walls carry paper, homes and schools do not, and nothing covers a door, floats or lands in the road', () => {
  let any = 0; for (const [r, a, b] of places) {
    const T = tile(r, a, b), l = papers(T.d, T.H, T.open, () => false, T.soft, cells); any += l.length; console.log(r, a, b, l.length, 'pieces,', l.filter(q => q[6] < 32).length, 'posters', l.filter(q => q[6] > 31 && q[6] < 40).length, 'murals', l.filter(q => q[9]).length, 'on the ground'); assert.ok(l.length <= 1100);
    assert.deepEqual(l, papers(T.d, T.H, T.open, () => false, T.soft, cells), 'the same every time');
    for (const q of l) { const [x, y, z, yaw, w, h, c, , , flat] = q; assert.ok([x, y, z, yaw, w, h].every(Number.isFinite)); if (flat) { assert.ok(c >= 48); for (const g of flat) assert.ok(Math.abs(g[1] - T.H(g[0], g[2])) < .02, 'litter floats'); assert.ok(T.soft(x, z), 'litter in the road'); continue; }
      const nx = Math.sin(yaw), nz = Math.cos(yaw); assert.ok(T.open(x + nx * .6, z + nz * .6), 'faces a wall'); assert.ok(!T.open(x - nx * .3, z - nz * .3), 'hangs in the air'); for (const e of [-1, 1]) { const X = x + nz * e * w * .46, Z = z - nx * e * w * .46; assert.ok(!T.open(X - nx * .3, Z - nz * .3), 'round a corner'); assert.ok(y > T.H(X, Z) - .02 && y < T.H(X, Z) + 5.5, 'height ' + (y - T.H(X, Z))); } }
  } assert.ok(any > 300, 'only ' + any);
});
test('only trade walls take part', () => {
  const box = (k, id) => ({ id, h: 7, k, p: [1000, 1000, 1400, 1000, 1400, 1300, 1000, 1300] }), H = () => 0, open = (x, z) => !(x > 100 && x < 140 && z > 100 && z < 130), n = k => { let s = 0; for (let i = 1; i < 60; i++) s += papers({ buildings: [box(k, i * 131)] }, H, open).length; return s; };
  assert.ok(n('warehouse') > 600, 'warehouses ' + n('warehouse')); for (const k of ['house', 'school', 'church', 'mosque', 'hospital', 'residential']) assert.equal(n(k), 0, k);
});
