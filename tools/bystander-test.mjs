// The camera and people standing in its way: node tools/bystander-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { past } = await import('../projects/templates/open-world/contact.js');
const g = (people, up = 1) => past(0, 1.45, 0, 0, 1.45 + up, 5, people);
test('nobody there: the whole arm', () => { assert.equal(g([]), 1); assert.equal(g([{ x: 1, z: 3, y: 0 }]), 1, 'beside it'); assert.equal(g([{ x: 0, z: 7, y: 0 }]), 1, 'behind the camera'); assert.equal(g([{ x: 0, z: .3, y: 0 }]), 1, 'touching you'); });
test('somebody in the way: the view stops on your side of them', () => { for (const z of [2.6, 3.5, 4.8, 5.3]) { const k = g([{ x: .1, z, y: 0 }], .3); assert.ok(k < 1 && k * 5 < z - .4, z + ' ' + k); } });
test('it never ends up in your own head, and looks over people from high up', () => { assert.ok(g([{ x: 0, z: 1, y: 0 }]) * 5 >= 1.6); assert.equal(g([{ x: 0, z: 4, y: 0 }], 3), 1); });
test('the nearest one counts', () => { const a = [{ x: 0, z: 4.5, y: 0 }, { x: 0, z: 2.8, y: 0 }]; assert.equal(g(a), g([a[1]])); });
