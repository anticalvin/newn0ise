// The bank: every plan can be walked, the vault is behind a door, and a guard can be talked down with a steady hand.
import test from 'node:test'; import assert from 'node:assert/strict';
import { floorPlan, reach, contents } from '../projects/templates/open-world/insides.js'; import { guardTurn, THINK } from '../projects/templates/open-world/bankjob.js'; import { GOODS } from '../projects/templates/open-world/goods.js';
test('every bank has tellers, a gate, a vault with something in it, and all of it can be reached', () => {
  const looks = new Set(); for (let i = 0; i < 400; i++) { const w = 7.2 + (i % 20) * .34, d = 8.2 + (i % 13) * .4, door = ((i * 7) % 5 - 2) / 2 * (w / 2 - 1), P = floorPlan('bank', { w, d, door }, i * 37 + 5, 0, 4), n = `${i} ${w.toFixed(1)}x${d.toFixed(1)} door ${door.toFixed(1)}`; looks.add(JSON.stringify([P.things.map(t => t.k), P.rooms.map(r => Math.round(r.x0 * 2))]));
    assert.ok(P.things.filter(t => t.k === 'teller').length >= 2, n); assert.ok(P.spots.some(s => s.k === 'vault'), n + ' vault'); assert.ok(P.spots.some(s => s.k === 'cash'), n + ' cash'); assert.ok(P.spots.some(s => s.k === 'drawer'), n + ' drawer'); const V = P.rooms.find(r => r.t === 'vault');
    /* with the vault shut nothing in it can be reached; with it open everything can */
    const shut = reach({ ...P, solid: [...P.solid, [P.vault.x, P.vault.z, P.vault.w / 2, .12]] }, w, d, door, d / 2 - .5); assert.ok(!shut((V.x0 + V.x1) / 2, (V.z0 + V.z1) / 2, .5), n + ' leaks'); assert.ok(shut(P.vault.x, P.vault.z + .62, .6), n + ' to the vault door'); }
  assert.ok(looks.size > 40, 'they differ: ' + looks.size);
});
test('what is inside is real and worth it', () => { for (let i = 0; i < 500; i++) for (const k of ['cash', 'drawer', 'boxes']) { const c = contents(k, i); for (const g of c.goods) assert.ok(GOODS[g], g); assert.ok(k === 'boxes' || c.cash >= 300); } });
test('a guard gives you two seconds, kneels to a gun held on him from close, and shoots if you hesitate', () => {
  assert.equal(guardTurn({ t: .5, on: 0, d: 4, off: 0, mates: 0, nerve: .5 }), 'wait'); assert.equal(guardTurn({ t: THINK + .1, on: 0, d: 4, off: 0, mates: 0, nerve: .5 }), 'shoot'); assert.equal(guardTurn({ t: 1, on: .6, d: 4, off: 0, mates: 0, nerve: .5 }), 'kneel'); assert.equal(guardTurn({ t: 1, on: .6, d: 4, off: 0, mates: 1, nerve: .85 }), 'shoot');
});
