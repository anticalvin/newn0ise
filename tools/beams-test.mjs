// node --test tools/beams-test.mjs : light in the air (projects/templates/open-world/beams.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { air, lampsOf, lampBeams, beamMaterial } from '../projects/templates/open-world/beams.js';
test('nothing by day, more in rain than on a clear night', () => { assert.equal(air(0), 0); assert.equal(air(.5, 3, 1), 0); assert.ok(air(1, 1, 1) > air(1, 1, 0) && air(1) > 0); assert.ok(air(1, 9, 1) <= 1); });
test('a cone reaches from the lamp to the ground', () => { for (const k of [0, 1, 2]) { const [x, y, z, len, r] = lampsOf([[10, 50, 20, 0, k]])[0]; assert.equal(x, 10); assert.ok(z > 20); assert.ok(y - len < 50 && y - len > 49); assert.ok(r > 2 && r < 10); } });
test('one mesh for all lamps of a tile', () => { const m = lampBeams([[0, 0, 0, 0, 0], [100, 5, 40, 1, 2]], beamMaterial()); assert.equal(m.geometry.instanceCount, 2); assert.ok(m.geometry.boundingSphere.radius > 50); });
