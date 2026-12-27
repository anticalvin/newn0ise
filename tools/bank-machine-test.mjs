// EishBank's money and where its machines go, and which shops are the second-hand chain. node --test tools/bank-machine-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { move, steps, hosts } from '../projects/templates/open-world/bank.js'; import { dub, chained, CHAIN } from '../projects/templates/open-world/invented.js';
test('money only moves when all of it can, and never twice for one slip', () => {
  const r = { credits: 250 }; assert.ok(move(r, 100, 1).ok); assert.deepEqual([r.credits, r.bank], [150, 100]); assert.ok(!move(r, 100, 1).ok); assert.ok(move(r, -40, 2).ok); assert.deepEqual([r.credits, r.bank], [190, 60]);
  for (const n of [0, 191, -61, 1.5, NaN, Infinity, '20', undefined]) assert.ok(!move(r, n, 3).ok, String(n)); assert.deepEqual([r.credits, r.bank], [190, 60]); assert.ok(!move(null, 5).ok);
});
test('the buttons are amounts you have', () => { assert.deepEqual(steps(0), []); assert.deepEqual(steps(15), [15]); for (const m of [21, 250, 999, 123456]) { const l = steps(m); assert.equal(l.at(-1), m); assert.ok(l.length < 6 && l.every((v, i) => v <= m && (!i || v > l[i - 1]))); } });
for (const city of ['capetown', 'johannesburg', 'durban']) test(city + ' has machines and second-hand shops all over', () => {
  const dir = new URL(`../data/world/za/${city}/`, import.meta.url); let atm = 0, shops = []; for (const f of fs.readdirSync(dir)) if (/^t_.*json$/.test(f)) for (const p of JSON.parse(fs.readFileSync(new URL(f, dir))).pois || []) { const q = { ...p, ...dub(p.k, p.n || '') }; if (hosts(q)) atm++; if (chained(q.n)) { shops.push(q); assert.equal(q.k, 'shop:second_hand'); } assert.ok(!/cash (crusaders|converters)/i.test(q.n)); }
  assert.ok(atm > 150, atm + ' machines'); assert.ok(shops.length >= 4, shops.length + ' shops'); console.log(city, atm, shops.length);
});
test('the same shop has the same name on every map', () => { for (const n of ['Cash Crusaders', 'Anything Goes']) { const a = dub('shop:pawnbroker', n); assert.ok(a.n.startsWith(CHAIN)); assert.deepEqual(dub(a.k, a.n), a); } assert.equal(dub('shop:supermarket', 'Elite Cash n Carry').n, 'Elite Cash n Carry'); });
