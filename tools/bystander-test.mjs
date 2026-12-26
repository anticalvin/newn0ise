// The camera and people standing in its way: node tools/bystander-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { past } = await import('../projects/templates/open-world/contact.js');
const g = (people, up = 1) => past(0, 1.45, 0, 0, 1.45 + up, 5, people);
test('nobody there: the whole arm', () => { assert.equal(g([]), 1); assert.equal(g([{ x: 1, z: 3, y: 0 }]), 1, 'beside it'); assert.equal(g([{ x: 0, z: 7, y: 0 }]), 1, 'behind the camera'); assert.equal(g([{ x: 0, z: .3, y: 0 }]), 1, 'touching you'); });
test('somebody in the way: the view stops on your side of them', () => { for (const z of [2.6, 3.5, 4.8, 5.3]) { const k = g([{ x: .1, z, y: 0 }], .3); assert.ok(k < 1 && k * 5 < z - .4, z + ' ' + k); } });
test('it never ends up in your own head, and looks over people from high up', () => { assert.ok(g([{ x: 0, z: 1, y: 0 }]) * 5 >= 1.6); assert.equal(g([{ x: 0, z: 4, y: 0 }], 3), 1); });
test('the nearest one counts', () => { const a = [{ x: 0, z: 4.5, y: 0 }, { x: 0, z: 2.8, y: 0 }]; assert.equal(g(a), g([a[1]])); });
test('back to a wall the camera climbs, and only then', async () => {
  const { overhead, raised } = await import('../projects/templates/open-world/contact.js'); const wall = back => p => { const h = Math.cos(p); let d = 5.4; for (const k of [0, 1]) d = Math.min(d, (back + k * .4 * Math.min(1, Math.max(0, p - .12))) / h); return Math.min(d, 5.4); };
  assert.equal(overhead(() => 5.4, .12, 5.4), 0); assert.equal(overhead(wall(3), .12, 5.4), 0); for (const b of [.45, .7, 1]) { const up = overhead(wall(b), .12, 5.4); assert.ok(up > .3 && .12 + up <= 1.25, b + ' ' + up); }
  assert.equal(overhead(() => .3, .12, 5.4), 0, 'under a low roof it stays where it is'); assert.equal(overhead(wall(.7), -.4, 5.4), 0, 'you are looking up'); assert.ok(raised(5.4, 0) === 5.4 && Math.abs(raised(5.4, 1) - 1.8) < 1e-9);
  assert.equal(overhead(wall(2.05), .12, 5.4, 0), 0); assert.ok(overhead(wall(2.05), .12, 5.4, .5) > 0, 'it does not flicker at the edge');
});
test('no method of the world is written over by a value of the same name', async () => { const { readFileSync } = await import('node:fs'), s = readFileSync(new URL('../projects/templates/open-world/manager.js', import.meta.url), 'utf8'), methods = new Set([...s.matchAll(/\n  (?:async |\*)?([a-zA-Z]\w*)\([^)]*\) ?\{/g)].map(m => m[1])), fields = [...s.matchAll(/this\.(\w+) (?:=|\|\|=|\+=)(?!=)/g)].map(m => m[1]); assert.deepEqual(fields.filter(f => methods.has(f)), []); });
