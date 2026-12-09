import test from 'node:test'; import assert from 'node:assert/strict';
import { Wallet, Item, Fuel, PumpSession, Economy, PRODUCTS, fmtMoney } from '../src/core/economy.js';

test('wallet: never negative, repeated tx id charges once', () => {
  const w = new Wallet(30); assert.equal(w.pay(14, 't1').ok, true); assert.equal(w.balance, 16);
  const again = w.pay(14, 't1'); assert.equal(again.ok, true); assert.equal(again.duplicate, true); assert.equal(w.balance, 16);   // a double-tapped Use does not double charge
  const r = w.pay(20, 't2'); assert.equal(r.ok, false); assert.equal(w.balance, 16); assert.match(r.reason, /Not enough money/);
  assert.equal(w.pay(-1).ok, false); assert.equal(w.pay(NaN).ok, false); assert.equal(w.balance, 16);
});
test('wallet serialises and keeps idempotency across a save', () => { const w = new Wallet(100); w.pay(10, 'a'); const w2 = Wallet.from(JSON.parse(JSON.stringify(w))); assert.equal(w2.balance, 90); assert.equal(w2.pay(10, 'a').duplicate, true); assert.equal(w2.balance, 90); });
test('item: buy once, own it; cannot store unpaid; cannot be bought twice', () => {
  const w = new Wallet(50), it = new Item('cola'); assert.equal(it.paid, false); assert.equal(it.pickUp('player').ok, true);
  assert.equal(it.store([]).ok, false); const b = it.buy(w, 'player', 'Engen One Stop'); assert.equal(b.ok, true); assert.equal(w.balance, 50 - PRODUCTS.cola.price); assert.equal(it.owner, 'player');
  assert.equal(it.buy(w, 'player').ok, false); assert.equal(w.balance, 50 - PRODUCTS.cola.price);
  const poor = new Wallet(1), it2 = new Item('chips'); assert.equal(it2.buy(poor, 'player').ok, false); assert.equal(it2.paid, false); assert.equal(poor.balance, 1);
});
test('item: drinking empties it in sips and it stays as an empty can; drop and throw hand it to the world', () => {
  const it = new Item('cola', { paid: true, owner: 'player' }); assert.equal(it.use().ok, false, 'must hold first'); it.pickUp('player');
  let n = 0; while (!it.empty) { const r = it.use(); assert.equal(r.ok, true); n++; } assert.equal(n, PRODUCTS.cola.sips); assert.equal(it.name, 'Empty can'); assert.equal(it.use().ok, false);
  assert.equal(it.where, 'held'); const t = it.throw(); assert.equal(t.ok, true); assert.equal(it.where, 'world'); assert.equal(it.holder, null); assert.equal(it.drop().ok, false);
});
test('item: two things cannot both occupy one free hand', () => { const a = new Item('cola'), b = new Item('water'); assert.equal(a.pickUp('p', { free: 1 }).ok, true); assert.equal(b.pickUp('p', { free: 0 }).ok, false); assert.equal(b.where, 'shelf'); });
test('fuel: consumption follows speed, throttle and idling; empty stops propulsion; disabled worlds never burn', () => {
  const f = new Fuel({ capacity: 50, level: 50, l100: 8, idle: 1 }); let t = 0; while (t < 3600) { f.burn(1, { speed: 25, throttle: 0.5 }); t++; }   // an hour at 90 km/h
  assert.ok(f.used > 6 && f.used < 11, 'about 8 L/100km over 90 km: ' + f.used);
  const idle = new Fuel({ capacity: 50, level: 50, idle: 0.9 }); for (let i = 0; i < 3600; i++) idle.burn(1, { speed: 0, throttle: 0 }); assert.ok(Math.abs(idle.used - 0.9) < 0.02);
  const fast = new Fuel({ level: 50 }), slow = new Fuel({ level: 50 }); for (let i = 0; i < 600; i++) { fast.burn(1, { speed: 40, throttle: 1 }); slow.burn(1, { speed: 14, throttle: 0.3 }); } assert.ok(fast.used / 40 > slow.used / 14, 'fast driving costs more per metre');
  const e = new Fuel({ capacity: 5, level: 0.01 }); e.burn(60, { speed: 20, throttle: 1 }); assert.equal(e.empty, true); assert.equal(e.level, 0); assert.equal(e.burn(1, { speed: 20, throttle: 1 }), 0);
  const off = new Fuel({ enabled: false, level: 0 }); assert.equal(off.empty, false); assert.equal(off.burn(10, { speed: 30, throttle: 1 }), 0);
  const low = new Fuel({ capacity: 40, level: 3 }); assert.equal(low.low, true); assert.equal(new Fuel({ capacity: 40, level: 30 }).low, false); assert.equal(new Fuel({ engineOn: false }).burn(5, { engineOn: false, speed: 10 }), 0);
});
test('pump: quantity, price and charge agree; charged exactly once; stops when full or when the money runs out', () => {
  const w = new Wallet(1000), f = new Fuel({ capacity: 50, level: 10 }), s = new PumpSession({ id: 'p1', fuel: f, wallet: w, pricePerL: 20, flow: 1 });
  for (let i = 0; i < 10; i++) s.tick(1); assert.equal(+s.litres.toFixed(3), 10); assert.equal(s.cost, 200); assert.equal(w.balance, 1000, 'nothing charged until the session ends');
  const c = s.finish('Stopped'); assert.equal(c.cost, 200); assert.equal(w.balance, 800); assert.equal(f.level, 20); assert.equal(s.finish().cost, 200); assert.equal(w.balance, 800, 'finish twice charges once');
  const f2 = new Fuel({ capacity: 50, level: 47 }), w2 = new Wallet(1000), s2 = new PumpSession({ id: 'p2', fuel: f2, wallet: w2, pricePerL: 20, flow: 2 }); for (let i = 0; i < 10 && !s2.done; i++) s2.tick(1);
  assert.equal(s2.done, true); assert.equal(s2.stop, 'Tank full'); assert.equal(f2.level, 50); assert.equal(w2.balance, 1000 - 60);
  const f3 = new Fuel({ capacity: 60, level: 0 }), w3 = new Wallet(50), s3 = new PumpSession({ id: 'p3', fuel: f3, wallet: w3, pricePerL: 20, flow: 1 }); for (let i = 0; i < 20 && !s3.done; i++) s3.tick(1);
  assert.equal(s3.done, true); assert.equal(s3.stop, 'Out of money'); assert.ok(w3.balance >= 0 && w3.balance < 0.05, 'spent what it had, never negative: ' + w3.balance); assert.ok(Math.abs(f3.level - 2.5) < 0.05);
});
test('economy: save and load keeps wallet and owned items, not the shelf', () => {
  const e = new Economy({ start: 100 }); const it = new Item('water', { paid: true, owner: 'player', where: 'stored' }); e.items.set(it.id, it); const shelf = new Item('cola'); e.items.set(shelf.id, shelf); e.wallet.pay(12, 'x');
  const e2 = new Economy(JSON.parse(JSON.stringify(e))); assert.equal(e2.wallet.balance, 88); assert.equal(e2.items.size, 1); assert.equal([...e2.items.values()][0].product, 'water'); assert.equal(fmtMoney(88), 'R88'); assert.equal(fmtMoney(23.5), 'R23.50');
});
