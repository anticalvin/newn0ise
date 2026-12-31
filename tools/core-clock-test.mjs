import test from 'node:test';
import assert from 'node:assert/strict';
import { gameplayClock } from '../src/core/engine/clock.js';

for (const fps of [15,20,24,30,60,144]) test('10s at '+fps+' FPS', () => {
  let calls = 0;
  const clock = gameplayClock(() => calls++);
  for (let i=0; i<10*fps; i++) clock.advance(1/fps);
  assert.equal(calls,600);
  assert.equal(clock.dropped,0);
  assert.equal(clock.advance(0).steps,0);
  assert.equal(clock.advance(.5).steps,4);
  assert.equal(clock.dropped,26);
});
