import test from 'node:test'; import assert from 'node:assert/strict';
import { LOCO, gaitSpeed, targetSpeed } from '../src/core/locomotion.js';
test('gait speeds match human reference ranges', () => { assert.ok(LOCO.walk >= 1.4 && LOCO.walk <= 1.8); assert.ok(LOCO.jog >= 3 && LOCO.jog <= 4); assert.ok(LOCO.run >= 5.5 && LOCO.run <= 7); });
test('keyboard: jog by default, shift sprints, Z walks, no input stands still', () => {
  assert.equal(gaitSpeed({}, 1), LOCO.jog); assert.equal(gaitSpeed({ run: true }, 1), LOCO.run); assert.equal(gaitSpeed({ walk: true }, 1), LOCO.walk); assert.equal(gaitSpeed({}, 0), 0);
});
test('analog magnitude is monotonic from standstill to sprint and passes through each gait', () => {
  let prev = 0; for (let m = 0.05; m <= 1.0001; m += 0.01) { const v = gaitSpeed({ analog: true }, m); assert.ok(v >= prev - 1e-9, 'monotonic at ' + m); prev = v; }
  assert.ok(Math.abs(gaitSpeed({ analog: true }, 0.5) - LOCO.walk) < 1e-9); assert.ok(Math.abs(gaitSpeed({ analog: true }, 0.8) - LOCO.jog) < 1e-9); assert.ok(Math.abs(gaitSpeed({ analog: true }, 1) - LOCO.run) < 1e-9);
});
test('hostile AI keeps its combat pace; civilians use the analog gaits', () => {
  assert.equal(gaitSpeed({ run: false }, 1, false), LOCO.foeWalk); assert.equal(gaitSpeed({ run: true }, 1, false), LOCO.foeRun);
  assert.ok(gaitSpeed({ analog: true }, 0.4, false) < LOCO.walk);
});
test('First Light helper stays in step', () => { assert.equal(targetSpeed(1, false, false), LOCO.jog); assert.equal(targetSpeed(1, true, false), LOCO.run); });
