// Unit tests for src/core/engine/ecs.js (pure, no browser). Run: node --test tools/engine-ecs-test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Store, ComponentRegistry } from '../src/core/engine/ecs.js';
import { defineModule } from '../src/core/engine/module.js';
test('store add, get, set, swap-remove keeps rows dense', () => {
  const s = new Store({ x: 'f32', hp: 'i32' }, 2); s.add(10, { x: 1, hp: 5 }); s.add(11, { x: 2, hp: 6 }); s.add(12, { x: 3, hp: 7 });   // grows past cap 2
  assert.equal(s.n, 3); assert.equal(s.cap, 4); s.remove(10); assert.equal(s.n, 2); assert.equal(s.get(12, 'x'), 3); assert.equal(s.get(11, 'hp'), 6); assert.equal(s.has(10), false);
  s.set(12, 'hp', 99); assert.equal(s.get(12, 'hp'), 99); assert.equal(s.add(12), s.row.get(12));
});
test('registry registers a schema once and refuses a clash', () => {
  const r = new ComponentRegistry(); r.register('t_lives', { label: 'Lives', schema: [] }, 'a'); assert.ok(r.has('t_lives'));
  assert.throws(() => r.register('t_lives', {}, 'b'), /already registered/); assert.throws(() => r.register('health', {}, 'a'), /built in/);
  r.unregister('a'); assert.equal(r.has('t_lives'), false);
});
test('defineModule needs a name and setup', () => {
  assert.throws(() => defineModule({}), /name/); assert.throws(() => defineModule({ name: 'x' }), /setup/);
  const m = defineModule({ name: 'x', setup: () => ({}) }); assert.deepEqual(m.routes, []); assert.equal(m.captures, false);
});
