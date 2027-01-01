// The quick lookup gives the same answer as walking the whole list.
import test from 'node:test'; import assert from 'node:assert/strict'; import { nearby } from '../projects/templates/open-world/nearby.js';
test('a spot is answered as if the whole list had been walked, edges and negative ground included', () => {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, L = Array.from({ length: 900 }, () => [r() * 1100 - 50, r() * 1100 - 50]);
  for (const [w, cell] of [[2, 8], [.9, 8], [18, 32]]) { const N = nearby(L, q => q, () => w, cell); let yes = 0; for (let i = 0; i < 20000; i++) { const x = r() * 1100 - 50, z = r() * 1100 - 50, f = q => Math.abs(q[0] - x) < w && Math.abs(q[1] - z) < w, a = L.some(f); assert.equal(N.any(x, z, f), a); yes += a; } assert.ok(yes > 20); }
});
test('an empty list has nothing near', () => assert.equal(nearby([], q => q, () => 2).any(5, 5, () => true), false));
