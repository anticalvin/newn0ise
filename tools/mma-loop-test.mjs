// node --test: the loop state. Payout exactly once, results sticky, rest advances the day, the encounter choice is remembered.
import test from 'node:test'; import assert from 'node:assert/strict';
import { freshLoop, startBout, finishBout, claimPayout, rest, choose, memoryLine, purseFor, normalise } from '../projects/templates/mma/loop.js';
test('payout is granted exactly once, even if claimed again or the result is replayed', () => {
  const s = freshLoop(); let wallet = 250; const pay = n => { wallet += n; };
  const id = startBout(s, 7); finishBout(s, id, { winner: 'mma.fighter.player', method: 'KO' }); const a = claimPayout(s, id, pay), b = claimPayout(s, id, pay); finishBout(s, id, { winner: 'mma.fighter.rival', method: 'KO' }); const c = claimPayout(s, id, pay);
  assert.equal(a.amount, 450); assert.equal(b.repeat, true); assert.equal(c.repeat, true); assert.equal(wallet, 700); assert.equal(s.bouts[id].result.outcome, 'win');
});
test('a bout without a result pays nothing; losing and drawing pay their own purse', () => {
  const s = freshLoop(), id = startBout(s, 1); assert.equal(claimPayout(s, id, () => assert.fail('paid')).ok, false);
  finishBout(s, id, { winner: 'mma.fighter.rival', method: 'Decision' }); assert.equal(purseFor(s.bouts[id]), 120); const t = startBout(s, 2); finishBout(s, t, { winner: 'draw', method: 'Draw' }); assert.equal(purseFor(s.bouts[t]), 200);
});
test('rest moves to the next day; bout ids restart per day and stay unique', () => {
  const s = freshLoop(), a = startBout(s, 1); choose(s, 'delivery', 'helped'); rest(s); assert.ok(s.messages.some(m => /moving again/.test(m.text))); const b = startBout(s, 2); assert.notEqual(a, b); assert.equal(s.day, 2); assert.match(b, /^bout\.2\./);
});
test('the street choice is remembered and survives a round trip through JSON (the save)', () => {
  const s = freshLoop(); assert.equal(memoryLine(s), null); choose(s, 'delivery', 'helped'); const back = normalise(JSON.parse(JSON.stringify(s)));
  assert.equal(back.facts.delivery, 'helped'); assert.match(memoryLine(back), /van is moving again/); choose(back, 'delivery', 'passed'); assert.match(memoryLine(back), /sat dead/);
});
test('normalise repairs a missing or foreign save without losing payouts', () => {
  assert.equal(normalise(null).day, 1); assert.equal(normalise({ v: 9 }).day, 1); const s = freshLoop(); s.payouts.push('bout.1.1'); assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).payouts, ['bout.1.1']);
});
