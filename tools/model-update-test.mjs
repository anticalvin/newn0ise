// Source updates for a body with attached parts: preview first, nothing moved to make it fit, stable part ids.
//   node --test tools/model-update-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSpec, volumeScript, suspendedIds } from '../src/model/volume.js';
import { planUpdate, applyUpdate } from '../src/model/volupdate.js';
import { evaluate } from '../src/model/eval.js';

const disc = (n, k = 1) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * k, Math.sin(i / n * Math.PI * 2) * 0.8 * k]);
const spec = () => { const s = defaultSpec(disc(64), 'n0body'); s.inserts = [
  { id: 'eye_l', name: 'Eye L', shape: 'circle', mode: 'inset', at: [0.7, 0], size: 0.2, parent: 'cloth' },
  { id: 'plus_l', name: 'Plus L', shape: 'plus', mode: 'raise', at: [0, 0], size: 0.08, parent: 'eye_l' },
  { id: 'eye_r', name: 'Eye R', mirrorOf: 'eye_l', parent: 'cloth' },
  { id: 'dot', name: 'Dot', shape: 'circle', mode: 'conform', at: [0, 0], size: 0.1, parent: 'cloth' }]; return s; };

test('a slightly bigger outline previews as fitting, with the size change', () => {
  const p = planUpdate(spec(), disc(64, 1.05)); assert.ok(p.ok && p.fits); assert.ok(p.after.w > p.before.w); assert.equal(p.inserts.every(r => r.status === 'ok'), true); assert.deepEqual(p.broken, []);
});

test('a smaller outline names exactly which attachments no longer fit, and what hangs on them', () => {
  const p = planUpdate(spec(), disc(64, 0.6)); assert.ok(p.ok && !p.fits);
  const st = Object.fromEntries(p.inserts.map(r => [r.id, r.status])); assert.deepEqual(st, { eye_l: 'misses', plus_l: 'blocked', eye_r: 'blocked', dot: 'ok' });
  assert.match(p.inserts[0].message, /does not sit on the body/); assert.match(p.inserts[1].message, /sits on “Eye L”/);
});

test('applying holds the broken ones out of the build, keeps them and their settings, and moves nothing', () => {
  const s = spec(), pts = disc(64, 0.6), plan = planUpdate(s, pts), a = applyUpdate(s, pts, plan);
  assert.deepEqual([...suspendedIds(a.inserts)].sort(), ['eye_l', 'eye_r', 'plus_l']);
  assert.deepEqual(a.inserts[0].at, [0.7, 0]); assert.equal(a.inserts[0].size, 0.2); assert.match(a.inserts[0].suspendedWhy, /does not sit/);
  const r = evaluate(volumeScript(a)); assert.ok(r.ok, JSON.stringify(r.errors)); assert.deepEqual(r.parts.map(p => p.name), ['n0body.cloth', 'n0body.dot']);
  assert.equal(s.pts[0][0], 1, 'the original spec is untouched, so undo is just putting it back');
});

test('the user fixes a held attachment by moving it, and it builds again', () => {
  const s = spec(), pts = disc(64, 0.6), a = applyUpdate(s, pts, planUpdate(s, pts));
  for (const i of a.inserts) if (i.id === 'eye_l') { i.at = [0.3, 0]; delete i.suspended; }
  const b = a.inserts.find(i => i.id === 'plus_l'); delete b.suspended; a.inserts.find(i => i.id === 'eye_r').suspended = false;
  const r = evaluate(volumeScript(a)); assert.ok(r.ok, JSON.stringify(r.errors)); assert.ok(r.parts.some(p => p.name.endsWith('eye_l')) && r.parts.some(p => p.name.endsWith('plus_l')));
});

test('part ids come from the insert id, not its visible name', () => {
  const s = spec(), names = x => evaluate(volumeScript(x)).parts.map(p => p.name);
  const before = names(s); s.inserts[0].name = '01 Left eye (new)'; s.inserts[3].name = 'Café'; assert.deepEqual(names(s), before);
});

test('an outline that cannot become a body is refused with the reason and no plan to apply', () => {
  const bow = [[0, 0], [1, 1], [1, 0], [0, 1]]; const p = planUpdate(spec(), bow); assert.equal(p.ok, false); assert.match(p.reason, /cross/i);
  assert.equal(planUpdate(spec(), [[0, 0], [1, 0]]).ok, false);
});
