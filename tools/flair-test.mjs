// Driving with style: what pays, what is lost, what a boost costs, and that a slide can be held and let go. Run: node tools/flair-test.mjs
import assert from 'node:assert';
import { Run, seen, holds, BANK } from '../projects/templates/open-world/flair.js';
import { Car } from '../projects/templates/open-world/vehicle.js';
let n = 0; const test = (name, f) => { f(); n++; console.log('  ok  ' + name); }, D = 1 / 60, go = (r, secs, s) => { let pay = 0, lost = 0; for (let i = 0; i < secs * 60; i++) { const o = r.step(D, s); pay += o.pay; lost += o.lost; } return { pay, lost }; };
test('a slide earns, then pays once when you settle', () => { const r = new Run(); go(r, 2, { speed: 16, slip: .4 }); assert(r.pts > 80, r.pts); const q = r.pts, o = go(r, BANK + 1.5, { speed: 14, slip: 0 }); assert(o.pay >= Math.floor(q / 10) && o.pay < 60, o.pay); assert.equal(r.pts, 0); assert.equal(go(r, 6, { speed: 14, slip: 0 }).pay, 0); });
test('a crash takes all of it', () => { const r = new Run(); go(r, 2, { speed: 16, slip: .4 }); const o = r.step(D, { speed: 3, slip: 0, crash: true }); assert(o.lost > 0 && !o.pay); assert.equal(go(r, 5, { speed: 3, slip: 0 }).pay, 0); });
test('ordinary driving pays nothing', () => { const r = new Run(); assert.equal(go(r, 120, { speed: 22, slip: .06 }).pay, 0); assert(!holds(.2, 20, false) && holds(.2, 20, true)); });
test('different things together multiply', () => { const r = new Run(); for (let i = 0; i < 6; i++) r.step(D, { speed: 24, slip: 0, near: [{ on: i % 2 }] }); assert.equal(r.mult, 4); });
test('the boost burns down, stops, and fills again', () => { const r = new Run(); r.meter = 1; let on = 0; for (let i = 0; i < 600; i++) on += r.step(D, { speed: 20, slip: 0, burn: true }).boost * D; assert(on > 3 && on < 4.2, on); assert(r.meter < .1); go(r, 2, { speed: 20, slip: 0 }); r.step(D, { speed: 24, slip: 0, near: [{ on: true }] }); assert(r.meter > .1); });
test('a near miss is a car passed close and fast, once, and never one that is wide or slow', () => {
  const pass = (side, v, other = { yaw: Math.PI, v: 10 }) => { const memo = new Map(); let k = 0; for (let i = 0; i < 240; i++) k += seen({ x: 0, z: i * v * D, yaw: 0, vx: 0, vz: v }, [{ id: 'a', x: side, z: 20 - i * other.v * D * (Math.cos(other.yaw) < 0 ? 1 : -1), ...other }], memo, i * D).length; return k; };
  assert.equal(pass(2.3, 20), 1); assert.equal(pass(3.6, 20), 0); assert.equal(pass(2.3, 3, { yaw: Math.PI, v: 2 }), 0); assert.equal(pass(2.3, 20, { yaw: 0, v: 0 }), 1);
});
const world = () => ({ roadAt: () => ({ d: 0, edge: { c: 'primary', r: { surface: 'asphalt' }, cls: { w: 60, speed: 22 } } }), groundAt: () => 0, resolve: (x, z) => ({ x, z, moved: false }) }), drive = (c, w, secs, t, s, b, f) => { for (let i = 0; i < secs * 60; i++) { c.update(D, t, s, b, w); f?.(c); } };
test('the handbrake starts a slide, the throttle holds it, letting go ends it', () => {
  const c = new Car({ physicsOnly: true }), w = world(); drive(c, w, 5, 1, 0, false); drive(c, w, .5, 1, 1, true); let low = 9, sum = 0; drive(c, w, 2.5, 1, 1, false, q => { low = Math.min(low, q.slip); sum += q.slip / 150; }); assert(sum > .2 && sum < .9, 'mean slip ' + sum); assert(c.speed > 7, 'speed ' + c.speed); drive(c, w, 1.4, 0, 0, false); assert(c.slip < .05, 'still sliding ' + c.slip);
});
test('steering without the handbrake never starts one', () => { const c = new Car({ physicsOnly: true }), w = world(); let top = 0; drive(c, w, 5, 1, 0, false); drive(c, w, 3, 1, 1, false, q => { top = Math.max(top, q.slip); }); assert(top < .16, top); });
test('a boost is quicker and faster, and wears off', () => { const f = push => { const c = new Car({ physicsOnly: true }); c.push = push; drive(c, world(), 6, 1, 0, false); return c.speed; }, a = f(0), b = f(1); assert(b > a * 1.12, a + ' ' + b); });
console.log(n + ' passed');
