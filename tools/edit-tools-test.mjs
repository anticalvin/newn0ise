import test from 'node:test'; import assert from 'node:assert/strict';
import { pattern, clip, REPEAT_MAX } from '../src/core/edittools.js'; import { score } from '../src/core/editbar.js';
test('a line, a grid and a circle put copies where they should go', () => {
  assert.deepEqual(pattern({ kind: 'line', count: 4, step: [2, 1, 0] }).map(p => p.at), [[2, 1, 0], [4, 2, 0], [6, 3, 0]]); assert.equal(pattern({ kind: 'grid', count: 3, rows: 2, step: [1, 0, 2] }).length, 5);
  const c = pattern({ kind: 'circle', count: 8, radius: 5 }); assert.equal(c.length, 7); for (const p of c) assert.ok(Math.abs(Math.hypot(p.at[0], p.at[2] + 5) - 5) < 1e-9); assert.ok(pattern({ kind: 'grid', count: 50, rows: 50, step: [1, 0, 1] }).length <= REPEAT_MAX);
});
test('a copy keeps children with their parent, once each, with parents first', () => {
  const R = (id, parent) => ({ id, parent, prefab: 'x', parameters: { id }, components: {}, tags: [], transform: { position: [2, 1, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } }), E = { recs: new Map([R('leg', 'table'), R('table', null), R('cup', 'table'), R('lamp', null)].map(r => [r.id, r])) };
  const c = clip(E, ['leg', 'table', 'lamp']); assert.deepEqual(c.list.map(r => r.old).sort(), ['cup', 'lamp', 'leg', 'table']); const at = n => c.list.findIndex(r => r.old === n); assert.ok(at('table') < at('leg') && at('table') < at('cup')); c.list[at('lamp')].parameters.id = 'changed'; assert.equal(E.recs.get('lamp').parameters.id, 'lamp');
});
test('the finder puts the closest name first', () => { const best = (q, l) => l.slice().sort((a, b) => score(q, b) - score(q, a))[0]; assert.equal(best('dr', ['Undo redraw', 'Drop to ground', 'Wall with door']), 'Drop to ground'); assert.equal(best('door', ['Drop or other', 'Wall with door']), 'Wall with door'); assert.equal(score('zzz', 'Drop'), 0); });
