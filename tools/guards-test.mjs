import test from 'node:test'; import assert from 'node:assert/strict'; import { invent, BANKS } from '../projects/templates/open-world/invented.js'; import { posts, issue, answer, need } from '../projects/templates/open-world/guards.js';
test('a bank always has a guard, a park never, and no two stand on top of each other', () => {
  assert.equal(need('amenity:bank'), 1); assert.equal(need('leisure:park'), 0); const l = []; for (let i = 0; i < 400; i++) l.push({ x: (i % 20) * 15, z: Math.floor(i / 20) * 15, yaw: 0, k: i % 9 ? 'shop:supermarket' : 'amenity:bank' });
  const p = posts(l); assert.ok(p.length > 3 && p.length <= 22); for (const a of p) for (const b of p) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 42); assert.deepEqual(posts(l).map(q => q.id), p.map(q => q.id)); assert.deepEqual(posts([{ x: 1, z: 1, k: 'leisure:park' }]), []);
});
test('they carry different guns and a bank pays for better', () => { const of = k => new Set(Array.from({ length: 60 }, (_, i) => issue(k, i / 60))); assert.ok(of('amenity:bank').size >= 4); assert.ok(!of('shop:supermarket').has('rifle') && of('shop:supermarket').size >= 3); });
test('from behind and close they kneel, from far off or with friends they shoot', () => {
  assert.equal(answer(3, Math.PI, 0, 1.1), 'kneel'); assert.equal(answer(3, 0, 0, .5), 'kneel'); assert.equal(answer(3, 0, 0, 1.05), 'shoot'); assert.equal(answer(20, Math.PI, 0, .1), 'shoot'); assert.equal(answer(9, 0, 2, .5), 'shoot');
});
test('no bank keeps a real name, the same one is always the same, and nothing else is renamed', () => { for (const n of ['ABSA', 'Capitec Bank', 'Nedbank', 'FNB', 'Standard Bank']) { const v = invent('amenity:bank', n); assert.ok(BANKS.includes(v)); assert.equal(invent('amenity:bank', v), v); } assert.equal(invent('amenity:bank', 'Absa'), invent('amenity:bank', 'ABSA')); assert.equal(invent('shop:bakery', 'Olympia'), 'Olympia'); });
