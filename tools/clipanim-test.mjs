// Pure node test for ClipLoco: weights, phase, finite poses on the baked Quaternius clips. Run: node --test tools/clipanim-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ClipLib, ClipLoco } from '../src/core/clipanim.js';
const lib = new ClipLib(JSON.parse(readFileSync(new URL('../assets/core/clips/ual.json', import.meta.url))));
const st = o => ({ speed: 0, vf: 0, onGround: true, depth: 0, crouch: false, ...o });
test('library holds the locomotion clips with positive native speeds', () => {
  for (const n of ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Idle_Loop', 'Crouch_Fwd_Loop']) assert.ok(lib.has(n), n);
  const s = ['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'].map(n => lib.clips[n].speed);
  assert.ok(s[0] > 0 && s[0] < s[1] && s[1] < s[2], JSON.stringify(s));
});
test('every state yields finite, bounded poses over a long run', () => {
  const states = [st({}), st({ speed: 1.4 }), st({ speed: 3.6 }), st({ speed: 6.2 }), st({ speed: 1, crouch: true }), st({ speed: 3, onGround: false }), st({ speed: 1.6, onGround: false, depth: 1.2 }), st({ speed: 2, vf: -2 })];
  for (const s of states) { const c = new ClipLoco(lib); for (let i = 0; i < 600; i++) { c.update(1 / 60, s); for (const v of c.pose) { assert.ok(Number.isFinite(v) && Math.abs(v) < 6, JSON.stringify(s) + ' ' + v); } } }
});
test('deterministic: identical inputs give identical poses', () => {
  const run = () => { const c = new ClipLoco(lib); let h = 0; for (let i = 0; i < 300; i++) { c.update(1 / 60, st({ speed: 1 + (i % 120) / 30 })); h += c.pose.reduce((a, b) => a + b, 0); } return h; };
  assert.equal(run(), run());
});
test('pose is continuous across the walk to jog blend (no frame to frame jump beyond the clips own fast shin swings)', () => {
  const c = new ClipLoco(lib); let prev = null, worst = 0;
  for (let i = 0; i < 480; i++) { c.update(1 / 60, st({ speed: 0.5 + i * 0.012 })); if (prev) for (let k = 0; k < c.pose.length; k++) worst = Math.max(worst, Math.abs(c.pose[k] - prev[k])); prev = Float32Array.from(c.pose); }
  assert.ok(worst < 0.8, 'worst per-frame joint change ' + worst);
});
test('walking fires alternating footsteps at a plausible cadence', () => {
  const c = new ClipLoco(lib); const sides = []; for (let i = 0; i < 600; i++) for (const e of c.update(1 / 60, st({ speed: 1.4 }))) sides.push(e.side);
  assert.ok(sides.length >= 8 && sides.length <= 30, 'steps in 10 s: ' + sides.length);
  for (let i = 1; i < sides.length; i++) assert.notEqual(sides[i], sides[i - 1]);
});
