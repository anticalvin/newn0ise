import { test } from 'node:test'; import assert from 'node:assert/strict'; import { path, lasts } from '../projects/templates/open-world/travel.js';
test('the way across starts here, ends there, and rises high enough to see both', () => {
  for (const d of [.02, .5, 4, 14]) { const P = path(d, .012), a = P.at(0), b = P.at(1); assert.ok(Math.abs(a[0]) < 1e-6 && Math.abs(a[1] - .012) < 1e-6, 'start'); assert.ok(Math.abs(b[0] - 1) < 1e-3 && Math.abs(b[1] - .012) < 1e-4, 'end ' + b); let top = 0, u = 0, far = 0; for (let i = 0; i <= 200; i++) { const [x, w] = P.at(i / 200); assert.ok(x >= u - 1e-9, 'never back'); far = Math.max(far, (x - u) * d / w); u = x; top = Math.max(top, w); } assert.ok(top > d * .5, 'wide enough'); assert.ok(far < .25, 'never jumps more than a quarter of the picture: ' + far); }
  const h = path(0, .012); assert.equal(h.at(0)[1], .012); assert.ok(h.at(.5)[1] > .025);
});
test('a hop is quick, the whole country is not long', () => { assert.ok(lasts(1) < 1.8); assert.ok(lasts(1400) <= 3.1 && lasts(1400) > lasts(30)); });
