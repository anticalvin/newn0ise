import { test } from 'node:test'; import assert from 'node:assert/strict'; import { Skin, Climb, GAP, Roofs } from '../projects/templates/open-world/climb.js'; import { Walker, PACE } from '../projects/templates/open-world/walker.js';
const box = (x0, x1, y0, y1, z0, z1) => { const q = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], v = (x, y, z) => [x, y, z]; return [...q(v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0)), ...q(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)), ...q(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0)), ...q(v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0)), ...q(v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1))]; };
const make = (...b) => new Skin(Float32Array.from(b.flat())), dt = 1 / 60;
/* a small world with one building in it */
const world = s => ({ near: () => [], groundAt: (x, z, y) => Math.max(0, y > 1 ? s.floor(x, z, y + .45) : 0), resolve: (x, z) => { let moved = false; if (W.y < s.top - .4 && z > 9.62 && z < 20 && x > -10.4 && x < 10.4) { z = 9.62; moved = true; } return { x, z, moved }; }, clear: () => true, high: w => w.y - Math.max(0, s.floor(w.x, w.z, w.y + .45)), grip: (x, y, z, dx, dz, r) => { const h = s.ray(x, y + 1.3, z, dx, 0, dz, r); return h ? new Climb(s, h, x, y, z) : null; } });
let W; const start = (s, x = 0, z = 9.3) => { W = new Walker(); W.x = x; W.z = z; W.y = 0; W.pad = { x: 0, y: 0 }; return [W, world(s)]; };
const go = (w, o, px, py, n, jump = false, run = false) => { for (let i = 0; i < n; i++) { w.pad = { x: px, y: py }; w.update(dt, -px, py, run, jump && !i, o); } };
test('jump at a wall, hold up, and you are standing on the roof', () => { const s = make(box(-10, 10, 0, 9, 10, 20)), [w, o] = start(s); go(w, o, 0, 1, 1, true); assert.ok(w.c, 'on the wall'); let steps = 0; while (steps++ < 900 && !(w.onGround && w.y > 8.9)) go(w, o, 0, 1, 1); assert.ok(w.onGround && Math.abs(w.y - 9) < .05, 'up there: ' + w.y); assert.ok(w.z > 10.2); assert.ok(steps / 60 > 2 && steps / 60 < 7, 'takes ' + steps / 60 + ' s'); });
test('running up is quicker, and nothing ever jerks', () => { for (const run of [false, true]) { const s = make(box(-10, 10, 0, 9, 10, 20)), [w, o] = start(s); go(w, o, 0, 1, 1, true, run); let px = w.x, py = w.y, pz = w.z, worst = 0; for (let i = 0; i < 420; i++) { go(w, o, 0, 1, 1, false, run); worst = Math.max(worst, Math.hypot(w.x - px, w.y - py, w.z - pz)); if (w.onGround && w.y > 8) break; px = w.x; py = w.y; pz = w.z; } assert.ok(worst < .2, 'biggest step ' + worst); } });
test('along the wall and round both kinds of corner', () => { const s = make(box(-10, 10, 0, 12, 10, 20)), [w, o] = start(s, 9); go(w, o, 0, 1, 90, true); assert.ok(w.c); const n0 = w.c.nz; go(w, o, -1, 0, 200); assert.ok(w.c, 'still on'); assert.ok(n0 < -.9); assert.ok(Math.abs(w.c.nx) > .9, 'round the corner: ' + w.c.nx + ',' + w.c.nz);
  const L = make(box(-10, 10, 0, 12, 10, 20), box(3, 10, 0, 12, 2, 10)), [v, q] = start(L, 1); go(v, q, 0, 1, 90, true); go(v, q, -1, 0, 260); assert.ok(v.c && v.c.nx < -.9, 'onto the other wall: ' + v.c?.nx); });
test('a balcony is climbed round, not through', () => { const s = make(box(-10, 10, 0, 12, 10, 20), box(-3, 3, 4, 5, 8.8, 10)), [w, o] = start(s); go(w, o, 0, 1, 1, true); let inside = 0; for (let i = 0; i < 700 && !(w.onGround); i++) { go(w, o, 0, 1, 1); if (w.y + 1.2 > 4.1 && w.y + 1.2 < 4.9 && w.z > 9.2) inside++; } assert.ok(inside < 14, 'frames inside it: ' + inside); assert.ok(w.y >= 4.9); });
test('jump with the stick back pushes off; down reaches the street', () => { const s = make(box(-10, 10, 0, 9, 10, 20)), [w, o] = start(s); go(w, o, 0, 1, 100, true); go(w, o, 0, -1, 1, true); assert.ok(!w.c && w.vz < -3, 'off'); for (let i = 0; i < 120 && !w.onGround; i++) w.update(dt, 0, 0, false, false, o); assert.equal(w.y, 0); const [v, q] = start(s); go(v, q, 0, 1, 100, true); go(v, q, 0, -1, 200); assert.ok(!v.c && v.onGround && v.y < .01); });
test('fly into a wall and you catch it; the gap is always kept', () => { const s = make(box(-10, 10, 0, 9, 10, 20)), [w, o] = start(s, 0, 7.6); w.vz = 5; w.speed = 5; for (let i = 0; i < 10; i++) go(w, o, 0, 1, 1, false, true); w.y = 1.2; w.vy = 1; w.onGround = false; for (let i = 0; i < 40 && !w.c; i++) go(w, o, 0, 1, 1, false, true); assert.ok(w.c, 'caught'); go(w, o, 0, 0, 40); assert.ok(Math.abs(10 - w.z - GAP) < .03, 'gap ' + (10 - w.z)); });
test('a run at the wall carries you higher, and leaps run into each other', () => {
  const up = (speed, taps) => { const s = make(box(-10, 10, 0, 30, 10, 20)), [w, o] = start(s); w.speed = speed; w.vz = speed; go(w, o, 0, 1, 1, true, speed > 4); assert.ok(w.c); for (let i = 0; i < 90; i++) go(w, o, 0, 1, 1, taps && i % 12 === 0); return w.y; };
  assert.ok(up(6.5) > up(0) + .5, 'run-up'); assert.ok(up(0, true) > up(0) + 1.2, 'chained');
});
test('low over the edge of a roof: you hang from it, and can climb back or let go down', () => {
  const s = make(box(-10, 10, 0, 9, 10, 20)), [w, o] = start(s); o.brink = Roofs.prototype.brink.bind({ map: new Map([[1, Object.assign(s, { low: 9 })]]) }); w.y = 9; w.z = 10.9; w.onGround = true;
  assert.equal(w.crouch(), 'low'); let worst = 0; for (let i = 0; i < 90 && !w.c; i++) { w.pad = { x: 0, y: 1 }; const y = w.y; w.update(dt, 0, -1, false, false, o); worst = Math.max(worst, Math.abs(w.y - y)); } assert.ok(w.c, 'hanging'); assert.ok(worst < .2, 'no jump: ' + worst);
  for (let i = 0; i < 30; i++) { w.pad = { x: 0, y: 1 }; w.update(dt, 0, -1, false, false, o); } assert.ok(w.c && Math.abs(w.y - 7.08) < .3, 'hands on the edge: ' + w.y); go(w, o, 0, 0, 20); assert.ok(w.c); for (let i = 0; i < 240 && !w.onGround; i++) go(w, o, 0, 1, 1); assert.ok(w.onGround && w.y > 8.9, 'back up: ' + w.y);
});
test('crouch is slow, running gets you up, and out of a run it is a slide that ends', () => {
  const s = make(box(-10, 10, 0, 9, 100, 120)), [w, o] = start(s, -30, 0); assert.equal(w.crouch(), 'low'); w.top = 9; for (let i = 0; i < 60; i++) w.update(dt, 0, 1, false, false, o); assert.ok(w.speed <= PACE.duck + .01 && w.speed > 1.25, 'low speed ' + w.speed); assert.ok(w.low > .5);
  for (let i = 0; i < 120; i++) w.update(dt, 0, 1, true, false, o); assert.ok(!w.duck && w.speed > 4.4); assert.equal(w.crouch(), 'slide'); const z = w.z; let t = 0; while (w.slide && t < 200) { w.update(dt, 0, 1, true, false, o); t++; } assert.ok(t > 40 && t < 100, 'frames ' + t); assert.ok(w.z - z > 3.5 && w.z - z < 8, 'metres ' + (w.z - z)); assert.ok(!w.duck, 'up and running again');
  w.vz = w.speed = 6; w.vx = 0; w.crouch(); for (let i = 0; i < 100; i++) w.update(dt, 0, 0, false, false, o); assert.ok(w.duck && !w.slide && w.speed < .1, 'let go: you stay down');
});

test('streamed walls require a projecting sill or a roof edge within reach',()=>{
  const face=box(-10,10,0,9,10,20), w={sim:{time:1},say(){}};
  const grip=s=>Roofs.prototype.grip.call({w,near:()=>[1],get:()=>s},0,0,9.3,0,1,1);
  assert.equal(grip(make(face)), null);
  const c=grip(make(face,box(-2,2,1.85,2,9.7,10)));
  assert.ok(c?.anchored);
  c.run(3);
  for(let i=0;i<180;i++) c.step(dt,0,1,false,false,()=>0);
  assert.ok(c.y<1,'holding forward cannot scale the rest of a blank facade');
});
