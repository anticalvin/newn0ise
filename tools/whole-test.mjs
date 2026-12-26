// A mapped building in parts has no holes, no wall stands in bits, and a gun shop is level with the street.   node tools/whole-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { whole, covered } from '../projects/templates/open-world/whole.js'; import { armoury, VARIANTS } from '../projects/templates/open-world/variants.js';
const sq = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
test('the part of an outline that no part covers is filled in, once, and no higher than the lowest part', () => {
  const b = { id: 1, k: 'office', h: 60, p: sq(0, 0, 400, 400), parts: [{ id: 2, p: sq(0, 0, 200, 400), h: 60 }, { id: 3, p: sq(300, 0, 100, 400), h: 12 }] }, t = { buildings: [b] };
  assert.ok(covered(b) < .8); whole(t); whole(t); assert.equal(b.parts.length, 3); assert.equal(covered(b), 1); const f = b.parts[2]; assert.ok(f.fill && f.h < 12 && f.h > 11.5); assert.ok(Math.min(...f.p) > 0 && Math.max(...f.p) < 400, 'it lies inside the outline, so no two walls share a plane');
});
test('a canopy on posts stays open, and a building that is whole is left alone', () => {
  const c = { id: 1, k: 'roof', h: 5, p: sq(0, 0, 100, 100), parts: [{ p: sq(0, 0, 100, 100), h: 5, mh: 4.6 }] }, o = { id: 2, k: 'yes', h: 9, p: sq(0, 0, 100, 100), parts: [{ p: sq(0, 0, 100, 100), h: 9 }] }; whole({ buildings: [c, o] }); assert.equal(c.parts.length, 1); assert.equal(o.parts.length, 1);
});
for (const r of ['capetown', 'johannesburg', 'durban']) test(r + ': next to no mapped building has a hole you can see through', () => {
  let was = 0, now = 0; for (const f of fs.readdirSync('data/world/za/' + r).filter(f => /^t_/.test(f))) { const txt = fs.readFileSync(`data/world/za/${r}/${f}`, 'utf8'); if (!txt.includes('"parts"')) continue; const L = JSON.parse(txt).buildings.filter(b => b.parts?.length && !/^(roof|carport)$/.test(b.k)); was += L.filter(b => covered(b) < .8).length; whole({ buildings: L }); now += L.filter(b => covered(b) < .8).length; } assert.ok(was > 20 && now <= 3, was + ' -> ' + now);
});
test('two pistols are two guns to go through', () => { const L = armoury(['pistol', 'rifle'], { pistol: { models: [VARIANTS.pistol[1].id], model: 'std' }, rifle: { models: [], model: 'std' } }); assert.equal(L.filter(q => q[0] === 'pistol').length, 2); assert.equal(L.filter(q => q[0] === 'rifle').length, 1); });
