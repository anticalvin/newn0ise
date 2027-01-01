// The quick lookup gives the same answer as walking the whole list.
import test from 'node:test'; import assert from 'node:assert/strict'; import { nearby } from '../projects/templates/open-world/nearby.js';
test('a spot is answered as if the whole list had been walked, edges and negative ground included', () => {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, L = Array.from({ length: 900 }, () => [r() * 1100 - 50, r() * 1100 - 50]);
  for (const [w, cell] of [[2, 8], [.9, 8], [18, 32]]) { const N = nearby(L, q => q, () => w, cell); let yes = 0; for (let i = 0; i < 20000; i++) { const x = r() * 1100 - 50, z = r() * 1100 - 50, f = q => Math.abs(q[0] - x) < w && Math.abs(q[1] - z) < w, a = L.some(f); assert.equal(N.any(x, z, f), a); yes += a; } assert.ok(yes > 20); }
});
test('an empty list has nothing near', () => assert.equal(nearby([], q => q, () => 2).any(5, 5, () => true), false));
import * as THREE from 'three'; import { Squares } from '../projects/templates/open-world/nearby.js'; import { StreetFloor } from '../projects/templates/open-world/decks.js';
test('the remembered square is never an old one', () => {
  const S = new Squares(); assert.equal(S.cell(1, -2), undefined); S.set('1_-2', 'a'); assert.equal(S.cell(1, -2), 'a'); S.set('1_-2', 'b'); assert.equal(S.cell(1, -2), 'b'); assert.equal(S.cell(0, 0), undefined); assert.equal(S.cell(1, -2), 'b'); S.delete('1_-2'); assert.equal(S.cell(1, -2), undefined); S.set('1_-2', 'c'); assert.equal(S.cell(1, -2), 'c'); S.clear(); assert.equal(S.cell(1, -2), undefined); assert.equal(new Squares([['3_4', 'd']]).cell(3, 4), 'd');
});
test('the pavement is as high as when every triangle is asked', () => {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, p = [], ix = []; for (let k = 0; k < 3000; k++) { const x = r() * 1000, z = r() * 1000, y = 5 + r(); for (let c = 0; c < 3; c++) { p.push(x + (r() - .5) * 22, y + r() * .2, z + (r() - .5) * 22); ix.push(k * 3 + c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const F = new StreetFloor(g), A = { xyz: F.xyz, indices: F.indices, cells: { get: () => every } }, every = ix.map((_, i) => i).filter(i => i % 3 === 0); let hit = 0;
  for (let k = 0; k < 3000; k++) { const x = r() * 1000, z = r() * 1000, a = F.at(x, z, 5.4, 4), b = StreetFloor.prototype.at.call(A, x, z, 5.4, 4); assert.equal(a, b); hit += b > 4; } assert.ok(hit > 100, hit + ' on a pavement');
});
