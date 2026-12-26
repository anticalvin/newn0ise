// Who has an umbrella up, and when: node tools/umbrellas-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.document ||= { createElement: () => ({ getContext: () => null, style: {} }) };
const { owns, wants, ease } = await import('../projects/templates/open-world/umbrellas.js');
const ped = (seed, o = {}) => ({ kind: 'ped', seed, ...o });
test('about six in ten own one, and it is always the same people', () => { let n = 0; for (let i = 0; i < 997; i++) { assert.equal(owns(ped(i)), owns(ped(i))); n += owns(ped(i)); } assert.ok(n > 560 && n < 640, n); });
test('it is up in the rain, and down for anyone who runs, lies, sits, is indoors or is fighting', () => { const a = o => wants(ped(5, o), .6, 100); assert.ok(a()); assert.ok(!wants(ped(5), .05, 100)); for (const o of [{ panic: 104 }, { down: 103 }, { inside: 130 }, { dead: true }, { still: { pose: 'sit' } }, { injured: 'leg' }, { rig: { fall: {}, state: 'free' } }, { rig: { state: 'hit' } }]) assert.ok(!a(o), JSON.stringify(o)); assert.ok(a({ still: { pose: 'stand' } })); assert.ok(a({ panic: 90 })); });
test('it opens and folds, never at once', () => { let v = 0, n = 0; while (v < 1) { const u = ease(v, true, 1 / 60); assert.ok(u > v && u - v < .05); v = u; n++; } assert.ok(n > 25 && n < 45); while (v > 0) { const u = ease(v, false, 1 / 60); assert.ok(v - u < .07); v = u; } });
