// How people react: node tools/wits-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { nerve, ducks, away, yields, apart, glance } from '../projects/templates/open-world/wits.js';
import { LIVELY } from '../projects/templates/open-world/sim.js';
const folk = Array.from({ length: 400 }, (_, i) => ({ hue: (i + .5) / 400 }));
test('most put their hands up, some run, and the same person always does the same', () => { const n = folk.filter(a => nerve(a) === 'hands').length; assert.ok(n > 260 && n < 360, String(n)); for (const a of folk) assert.equal(nerve(a), nerve({ ...a })); });
test('a shot close by puts some on the ground and nobody far away', () => { const n = folk.filter(a => ducks(a, 5)).length; assert.ok(n > 120 && n < 240, String(n)); assert.ok(!folk.some(a => ducks(a, 30))); });
test('they run away from it, and not past it to a street that ends farther off', () => {
  const from = { x: 0, z: 0 }, here = { x: 10, z: 0 }; assert.equal(away(from, here, [{ x: -80, z: 0 }, { x: 60, z: 0 }]), 1); assert.equal(away(from, here, [{ x: 5, z: 0 }, { x: 10, z: 50 }]), 1); assert.equal(away(from, here, [{ x: -10, z: 0 }]), 0); assert.equal(away(from, here, []), -1);
});
test('people step out of the way of somebody running at them, to the side they are already on', () => {
  const c = { x: 0, z: 0, vx: 0, vz: 6 }; const r = yields(c, { x: .3, z: 3 }), l = yields(c, { x: -.3, z: 3 }); assert.ok(r.x > .5 && Math.abs(r.z) < 1e-9); assert.ok(l.x < -.5); assert.equal(yields(c, { x: 2, z: 3 }), null); assert.equal(yields(c, { x: 0, z: -2 }), null); assert.equal(yields({ ...c, vz: 1.4 }, { x: 0, z: 1 }), null);
});
test('two walking at each other pass without touching', () => {
  const a = { x: 0, z: 0, yaw: 0 }, b = { x: .05, z: 5, yaw: Math.PI }; let near = 9; for (let i = 0; i < 240; i++) { const dt = 1 / 60; a.z += 1.3 * dt; b.z -= 1.3 * dt; const m = apart(a, b, dt); if (m) { a.x += m[0]; a.z += m[1]; b.x += m[2]; b.z += m[3]; } near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); } assert.ok(near > .45, 'closest ' + near.toFixed(2)); assert.ok(b.z < a.z, 'they got past');
});
test('two on the same spot come apart, and two walking together are left alone', () => { const a = { x: 0, z: 0, yaw: 0 }, b = { x: 0, z: 0, yaw: 0 }; for (let i = 0; i < 120; i++) { const m = apart(a, b, 1 / 60); if (m) { a.x += m[0]; a.z += m[1]; b.x += m[2]; b.z += m[3]; } } assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .55); assert.equal(apart({ x: 0, z: 0, yaw: 0 }, { x: .8, z: 0, yaw: 0 }, .016), null); });
test('a head turns to you, not right round', () => { const a = { x: 0, z: 0, yaw: 0 }; assert.ok(glance(a, 2, 2) > .7); assert.ok(glance(a, -2, 2) < -.7); assert.equal(glance(a, 0, -3), 0); assert.ok(glance(a, 3, -.5) <= 1.05); });
test('hands up and head down are poses both kinds of figure know', () => { for (const k of ['hands', 'cower']) { const l = LIVELY[k].limbs(1, .4); assert.equal(l.length, 8); assert.ok(l.every(Number.isFinite)); } assert.ok(LIVELY.hands.limbs(1, .4)[4] < -2); });
import { rooted } from '../projects/templates/open-world/wits.js';
test('a seller or somebody in a scene takes fright where they are; a sleeper is left alone', () => { assert.ok(rooted({ still: { role: 'clerk', pose: 'stand' } })); assert.ok(rooted({ still: { stay: true, pose: 'sit' } })); assert.ok(!rooted({ still: { stay: true, pose: 'lie' } })); assert.ok(!rooted({ still: { pose: 'stand' } })); assert.ok(!rooted({})); });
import { reacts } from '../projects/templates/open-world/wits.js';
test('a shot in a street: some run, some drop, some only look, and never all at once', () => {
  const far = [], near = []; for (let i = 0; i < 400; i++) { const a = { hue: Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1 }; near.push(reacts(a, 12)); far.push(reacts(a, 70)); }
  const n = (l, k) => l.filter(q => q.how === k).length / l.length; assert.ok(n(near, 'run') > .4 && n(near, 'cower') > .2); assert.equal(n(near, 'stare'), 0); assert.ok(n(far, 'run') < .4 && n(far, 'stare') > .6);
  const w = near.map(q => q.wait); assert.ok(Math.min(...w) > .1 && Math.max(...w) - Math.min(...w) > .9, 'they start over about a second');
});
