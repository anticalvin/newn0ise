// Nobody piles up, wounds add up, and there is always somebody firing: node --test tools/crowd-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { GAP, PRESS, apart, ranks, round } from '../projects/templates/open-world/crowd.js';
import { stays, verdict } from '../projects/templates/open-world/vitals.js';
import { COVERING, Tempo, firing } from '../projects/templates/open-world/tempo.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), worst = l => { let m = 9; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) m = Math.min(m, Math.abs(wrap(l[i] - l[j]))); return m; };
test('places round you are never next to each other, and nobody crosses over', () => {
  for (const l of [[0, 0, 0, 0, 0, 0], [.1, .12, .14], [3.1, -3.1, 3.14, 3], [1, 2, 3], [0]]) { const q = round(l); assert.equal(q.length, l.length); if (l.length > 1) assert.ok(worst(q) > GAP - .03, l + ' → ' + q); }
  const many = round(Array.from({ length: 14 }, () => .5)); assert.ok(worst(many) > .4); const q = round([.1, .2, .3]); assert.ok(q[0] < q[1] && q[1] < q[2]); assert.deepEqual(round([1, 2, 3]), [1, 2, 3]);
});
test('six people running at one spot do not become one heap', () => {
  const men = Array.from({ length: 6 }, (_, i) => ({ x: i * .4, z: -14 - i * .3, s: i % 2 ? 1 : -1 })); let min = 9; for (let t = 0; t < 6; t += 1 / 30) { for (const m of men) { const d = Math.hypot(m.x, m.z) || 1, go = d > 3 ? 1 : 0, [x, z] = apart(m.x, m.z, -m.x / d * go, -m.z / d * go, men.filter(o => o !== m), 1.9, m.s); m.x += x * 5 / 30; m.z += z * 5 / 30; } if (t > 1.5) for (const a of men) for (const b of men) if (a !== b) min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z)); }
  assert.ok(min > .9, 'closest ' + min.toFixed(2)); assert.ok(men.every(m => Math.hypot(m.x, m.z) < 6), 'and they still get there');
});
test('standing people do not shuffle about, and nobody gets faster from being pushed', () => { assert.deepEqual(apart(0, 0, 0, 0, [{ x: 1.7, z: 0 }], 1.9), [0, 0]); const [x, z] = apart(0, 0, 0, 1, [{ x: .2, z: .5 }, { x: -.3, z: .6 }], 1.9); assert.ok(Math.hypot(x, z) <= 1.0001); });
test('two come close, the same two until somebody is a good deal nearer', () => { assert.equal(ranks([{ d: 2 }, { d: 3 }, { d: 4 }, { d: 5 }]).filter(Boolean).length, PRESS); assert.deepEqual(ranks([{ d: 2 }, { d: 3, in: true }, { d: 2.5 }]), [true, true, false]); });
test('nobody gets up from being shot down twice, or stands after four rounds', () => {
  assert.ok(!stays({ floored: 0, wounds: 1, falls: true })); assert.ok(stays({ floored: 1, wounds: 2, falls: true })); assert.ok(!stays({ floored: 1, wounds: 2, falls: false })); assert.ok(stays({ floored: 0, wounds: 4 }));
  for (let run = 0; run < 200; run++) { let floored = 0, n = 0, end = false; while (!end) { n++; const falls = Math.random() < verdict('legL', 20).fell; end = stays({ floored, wounds: n, falls }); if (falls) floored++; } assert.ok(n <= 4); }
});
test('the fight never goes quiet: the ones without a turn fire past you, a few at a time', () => {
  assert.equal(firing(1), 1); assert.equal(firing(2), 1); assert.equal(firing(3), 2); assert.equal(firing(8), 3); const T = new Tempo(() => .5), on = new Set(); let last = 0, quiet = 0, most = 0;
  for (let t = 0; t < 30; t += .05) for (let i = 0; i < 6; i++) { const k = 'm' + i; if (on.has(k)) { if (t > T['e' + i]) { on.delete(k); T.spent(k); T['n' + i] = t + 1.8; } continue; } if (t > (T['n' + i] || 0) && T.loose(k, t)) { on.add(k); T['e' + i] = t + 1; quiet = Math.max(quiet, t - last); last = t; } most = Math.max(most, on.size); }
  assert.ok(most <= COVERING); assert.ok(quiet < 2, 'quiet for ' + quiet.toFixed(1));
});
