// The door and engine games: node tools/theft-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { LOCKS, crank, newLock, newStart, tryLock, turn } = await import('../projects/templates/open-world/theft.js');
const rnd = () => .5;
test('pressing in the gap opens every kind of lock', () => { for (const k of Object.keys(LOCKS)) { const L = newLock(k); let r = '', n = 0; for (let i = 0; i < 20000 && r !== 'open'; i++) { turn(L, 1 / 60); const d = Math.abs(((L.at - L.gapAt + 1.5) % 1) - .5); if (d < L.gap * .4) { r = tryLock(L, rnd); n++; } } assert.equal(r, 'open'); assert.equal(n, LOCKS[k][0]); assert.equal(L.miss, 0); } });
test('three misses set off the alarm, wherever they fall', () => { const L = newLock('sedan'); L.at = 0; L.gapAt = .5; assert.deepEqual([tryLock(L), tryLock(L), tryLock(L)], ['miss', 'miss', 'alarm']); });
test('the gap works across the top of the ring', () => { const L = newLock('sedan'); L.gapAt = .99; L.at = .02; assert.equal(tryLock(L, rnd), 'hit'); });
test('a dear car is harder and practice helps', () => { assert.ok(newLock('sports').n > newLock('sedan').n && newLock('sports').gap < newLock('sedan').gap); assert.ok(newLock('suv', 20).gap > newLock('suv').gap && newLock('suv', 500).gap === newLock('suv', 20).gap); });
const play = (f, T = 20) => { const E = newStart(), out = []; for (let t = 0; t < T; t += 1 / 60) { const r = crank(E, f(E), 1 / 60, rnd); if (r) out.push(r); if (r === 'runs') break; } return out; };
test('letting go in the band twice starts it', () => assert.deepEqual(play(E => E.v < E.lo + E.w / 2), ['caught', 'runs']));
test('holding on floods it and never starts it', () => { const r = play(() => true); assert.ok(r.length > 3 && r.every(x => x === 'flood')); });
test('letting go early does nothing but cost time', () => assert.ok(play(E => E.v < E.lo * .6).every(x => x === 'weak')));
test('leaving it alone does nothing', () => assert.deepEqual(play(() => false), []));
