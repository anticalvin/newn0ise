import assert from 'node:assert/strict';
import { cone, shotOffset } from '../src/core/shot-pattern.js';
for (const count of [1, 6, 8, 12]) {
  for (let i = 0; i < count; i++) {
    const r = Math.hypot(...shotOffset(i, count, 1.4, () => .99999));
    assert.ok(r <= 1);
    assert.equal(r === 0, count > 1 && i === 0);
  }
}
const spread = (...args) => cone(.01, 0, ...args);
assert.ok(spread(1,true,0,true) < spread(1,true,0));
assert.ok(spread(1,true,0) < spread(0,true,0));
assert.ok(spread(0,true,6) < spread(0,false,6));
assert.ok(cone(.01,.005,0,true,0) > spread(0,true,0));
