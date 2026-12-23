// Spray shop rules: node tools/style-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { PARTS, PAINT_FEE, clean, mend, price } = await import('../projects/templates/open-world/style.js');
const { GSOLID, GDOOR, GHALF, DOOR } = await import('../projects/templates/open-world/garage.js');
const { VEHICLE_CLASSES } = await import('../src/core/vehclasses.js');
test('a damaged save becomes a plain car', () => { const p = clean(null); assert.equal(p.colour, null); assert.equal(p.wrap, 'none'); assert.deepEqual(clean({ colour: 'constructor', wrap: 7, rims: '__proto__', glass: 'dark' }), { ...p, glass: 'dark' }); });
test('nothing changed costs nothing, and only changes are paid for', () => { for (const k of ['finish', 'wrap', 'rims', 'glass']) for (const v of Object.keys(PARTS[k])) { const a = clean({ [k]: v }); assert.equal(price(a, a), 0); if (a[k] !== clean(null)[k]) assert.ok(price(clean(null), a) > 0 && price(a, clean(null)) > 0, k + v); } assert.equal(price(null, { colour: 'red' }), PAINT_FEE); assert.equal(price({ colour: 'red' }, { colour: 'red', second: 'sun' }), 0); });
test('panel beating costs what the crash did', () => { assert.equal(mend(null), 0); assert.equal(mend({ hp: 100, toe: 0 }), 0); assert.ok(mend({ hp: 20, toe: .02 }) > mend({ hp: 80, toe: 0 })); });
test('every car you can drive fits through the door and in the room', () => { for (const [id, c] of Object.entries(VEHICLE_CLASSES)) assert.ok(c.len < GHALF[1] * 2 - 1.2, id); assert.ok(DOOR.w * 2 > 4 && DOOR.h > 3.2); });
test('the walls leave the doorway free and the closed door fills it', () => { const gap = GSOLID.filter(([, z]) => Math.abs(z - DOOR.z) < .3).map(([x, , w]) => Math.abs(x) - w); assert.ok(Math.min(...gap) >= DOOR.w - .01); assert.ok(GDOOR[2] >= DOOR.w && Math.abs(GDOOR[1] - DOOR.z) < .01); });
