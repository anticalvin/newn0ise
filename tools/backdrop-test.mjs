import test from 'node:test';
import assert from 'node:assert/strict';
import { covered, insist } from '../projects/templates/open-world/backdrop.js';
const tile = f => ({ terrain: {}, mTerrain: { userData: { u: { uFade: { value: f } } } } });
const grid = (n, skip = []) => { const m = new Map(); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (!skip.includes(i + '_' + j)) m.set(i + '_' + j, tile(1)); return m; };
test('the far hills are cut away only where finished ground is drawn', () => {
  assert.equal(covered(new Map(), 500, 500), 0);
  assert.equal(covered(grid(0), 500, 500), 500);
  assert.equal(covered(grid(1), 500, 500), 1500);
  assert.equal(covered(grid(1), 200, 500), 1200);
  assert.equal(covered(grid(2, ['1_0']), 500, 500), 500);
  assert.equal(covered(grid(9), 500, 500), 4400);
  const m = grid(1); m.set('0_0', tile(.4)); assert.equal(covered(m, 500, 500), 0);
});
test('a dropped connection is tried again, and a real failure is still reported', async () => {
  let n = 0; assert.equal(await insist(async () => { if (++n < 3) throw Error('offline'); return 'hills'; }, 3, async () => {}), 'hills');
  n = 0; await assert.rejects(insist(async () => { n++; throw Error('gone'); }, 3, async () => {}), /gone/); assert.equal(n, 3);
});
