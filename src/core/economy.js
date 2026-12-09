// Economy: the pure rules behind money, products and fuel. No three.js, no DOM, so every rule is unit-tested (tools/economy-test.mjs) and every world shares it.
//   Wallet      one balance, an append-only ledger, idempotent transactions (a repeated event with the same tx id never charges twice), never negative
//   PRODUCTS    the reusable product catalogue: price, size, grip, sips, what is left behind when it is used up. Shops, vending and pickups all read this one table.
//   Item        one physical thing and where it is: shop shelf -> held -> dropped/thrown -> stored. Ownership changes only through a purchase.
//   Fuel        a tank with consumption that follows speed, throttle and idling; empty means no propulsion
//   PumpSession fuel flowing into a tank over time at a price per litre, charged once when the session ends
// Money is whole rand (ZAR) because the shipped world is Cape Town; the catalogue is data, so another game can change currency and prices.

export const CURRENCY = { code: 'ZAR', symbol: 'R' };
export const fmtMoney = n => CURRENCY.symbol + (Math.round(n * 100) / 100).toFixed(Math.abs(n % 1) < 1e-9 ? 0 : 2);

// kind = what it is, empty = the visual left when used up, sips = portions in one container
export const PRODUCTS = {
  cola:   { name: 'Cola can',       price: 14, kind: 'can',    sips: 5, mass: 0.37, size: [0.066, 0.122], hands: 1, color: '#b5302a', empty: 'Empty can',    stack: 24 },
  water:  { name: 'Water bottle',   price: 12, kind: 'bottle', sips: 6, mass: 0.52, size: [0.065, 0.22],  hands: 1, color: '#8fc4dc', empty: 'Empty bottle', stack: 12 },
  apple:  { name: 'Apple',          price: 6,  kind: 'apple',  sips: 3, mass: 0.18, size: [0.075, 0.075], hands: 1, color: '#b4382c', empty: 'Apple core',   stack: 12, eat: true },
  chips:  { name: 'Packet of chips', price: 18, kind: 'packet', sips: 6, mass: 0.1,  size: [0.18, 0.26],   hands: 1, color: '#d6a640', empty: 'Empty packet', stack: 12, eat: true },
};
// the store prefab stocks three physical shapes; each maps to a product so the shelf you see is the shelf you buy from
export const SHELF_TO_PRODUCT = { can: 'cola', bottle: 'water', box: 'chips' };

export class Wallet {
  constructor(balance = 0) { this.balance = Math.max(0, +balance || 0); this.ledger = []; this.seen = new Set(); }
  // returns {ok, reason, balance}. `tx` makes it idempotent: the same tx id is applied once, repeat calls report ok with duplicate:true and change nothing.
  pay(amount, tx, memo = '') {
    amount = +amount; if (!(amount >= 0) || !isFinite(amount)) return { ok: false, reason: 'Invalid amount.', balance: this.balance };
    if (tx != null && this.seen.has(tx)) return { ok: true, duplicate: true, balance: this.balance };
    if (amount > this.balance + 1e-9) return { ok: false, reason: `Not enough money: ${fmtMoney(amount)} needed, you have ${fmtMoney(this.balance)}.`, balance: this.balance };
    this.balance = Math.round((this.balance - amount) * 100) / 100; this.log(-amount, tx, memo); return { ok: true, balance: this.balance };
  }
  credit(amount, tx, memo = '') {
    amount = +amount; if (!(amount >= 0) || !isFinite(amount)) return { ok: false, reason: 'Invalid amount.', balance: this.balance };
    if (tx != null && this.seen.has(tx)) return { ok: true, duplicate: true, balance: this.balance };
    this.balance = Math.round((this.balance + amount) * 100) / 100; this.log(amount, tx, memo); return { ok: true, balance: this.balance };
  }
  log(delta, tx, memo) { if (tx != null) this.seen.add(tx); this.ledger.push({ tx, delta, memo, balance: this.balance }); if (this.ledger.length > 200) this.ledger.shift(); }
  toJSON() { return { balance: this.balance, ledger: this.ledger.slice(-50), seen: [...this.seen].slice(-400) }; }
  static from(o) { const w = new Wallet(o && o.balance); if (o) { w.ledger = Array.isArray(o.ledger) ? o.ledger.slice(-200) : []; w.seen = new Set(Array.isArray(o.seen) ? o.seen : []); } return w; }
}

let ITEM_SEQ = 0;
// An item is one physical thing. `where`: 'shelf' | 'held' | 'world' | 'stored'. `owner`: 'shop:<id>' until bought, then the buyer's id.
// Money moves exactly once: buy() charges the wallet and flips ownership; nothing else can make an item the player's.
export class Item {
  constructor(product, o = {}) { const d = PRODUCTS[product]; if (!d) throw new Error('Unknown product ' + product); this.id = o.id || 'item' + (++ITEM_SEQ); this.product = product; this.def = d; this.left = o.left ?? 1; this.where = o.where || 'shelf'; this.owner = o.owner || 'shop'; this.holder = o.holder || null; this.paid = o.paid ?? (this.owner !== 'shop' && !String(this.owner).startsWith('shop')); }
  get name() { return this.left <= 0 ? this.def.empty : this.def.name; }
  get empty() { return this.left <= 1e-6; }
  get price() { return this.def.price; }
  buy(wallet, buyer, shop = 'shop', tx) {
    if (this.paid) return { ok: false, reason: 'You already own this.' };
    const r = wallet.pay(this.price, tx || `buy:${this.id}`, `${this.name} at ${shop}`); if (!r.ok) return r;
    if (!r.duplicate) { this.paid = true; this.owner = buyer; } return { ok: true, price: this.price, duplicate: !!r.duplicate, balance: r.balance };
  }
  pickUp(who, hands = { free: 1 }) { if (this.where === 'held') return { ok: false, reason: 'Already in hand.' }; if (!hands.free) return { ok: false, reason: 'Your hands are full.' }; this.where = 'held'; this.holder = who; return { ok: true }; }
  // one sip/bite. A used-up item stays in the world as its empty form; it never vanishes.
  use() { if (this.where !== 'held') return { ok: false, reason: 'Hold it first.' }; if (this.empty) return { ok: false, reason: this.def.eat ? 'Nothing left to eat.' : 'It is empty.' }; this.left = Math.max(0, +(this.left - 1 / this.def.sips).toFixed(6)); if (this.left < 1e-6) this.left = 0; return { ok: true, left: this.left, emptied: this.left === 0 }; }
  drop() { if (this.where !== 'held') return { ok: false, reason: 'Not holding it.' }; this.where = 'world'; this.holder = null; return { ok: true }; }
  throw() { const r = this.drop(); if (r.ok) r.thrown = true; return r; }
  store(inv) { if (this.where !== 'held') return { ok: false, reason: 'Not holding it.' }; if (!this.paid) return { ok: false, reason: 'Pay for it first.' }; this.where = 'stored'; this.holder = null; inv && inv.push(this.id); return { ok: true }; }
  toJSON() { return { id: this.id, product: this.product, left: this.left, where: this.where, owner: this.owner, paid: this.paid }; }
  static from(o) { return new Item(o.product, o); }
}

// ---- fuel ----
export const FUEL_TYPES = { petrol: { name: 'Petrol 95', price: 23.5 }, diesel: { name: 'Diesel 50ppm', price: 22.8 } };
export class Fuel {
  // l100: litres per 100 km at a steady 90 km/h; idle: litres per hour standing with the engine on; capacity in litres
  constructor(o = {}) { this.type = o.type || 'petrol'; this.capacity = o.capacity ?? 50; this.level = Math.min(this.capacity, o.level ?? this.capacity * 0.6); this.l100 = o.l100 ?? 8; this.idle = o.idle ?? 0.9; this.enabled = o.enabled !== false; this.lowAt = o.lowAt ?? 0.12; this.used = 0; }
  get empty() { return this.enabled && this.level <= 1e-6; }
  get low() { return this.enabled && this.level / this.capacity <= this.lowAt; }
  get frac() { return this.capacity > 0 ? this.level / this.capacity : 0; }
  get space() { return Math.max(0, this.capacity - this.level); }
  // speed m/s, throttle 0..1, accel m/s^2 (positive when pulling), load: extra mass fraction (passengers, cargo). Returns litres burnt this step.
  burn(dt, { speed = 0, throttle = 0, accel = 0, engineOn = true, load = 0 } = {}) {
    if (!this.enabled || !engineOn || dt <= 0) return 0;
    const v = Math.abs(speed), perKm = this.l100 / 100 * (0.55 + 0.45 * (v / 25) ** 2) * (1 + load) * (1 + Math.max(0, accel) * 0.06);   // grows with speed (drag) and with hard acceleration
    const moving = v * dt / 1000 * perKm * (0.7 + 0.6 * Math.min(1, Math.max(0, throttle))), idle = this.idle / 3600 * dt * (1 - Math.min(1, v / 3)), want = moving + idle, use = Math.min(this.level, want);
    this.level -= use; this.used += use; return use;
  }
  add(litres) { const n = Math.min(this.space, Math.max(0, litres)); this.level += n; return n; }
  toJSON() { return { type: this.type, capacity: this.capacity, level: +this.level.toFixed(4), used: +this.used.toFixed(3) }; }
}

// fuel into a tank over time. The pump keeps a running quantity and price; money is taken once, when the session ends (or the card/wallet runs dry).
export class PumpSession {
  constructor({ id, fuel, wallet, pricePerL, flow = 0.55, tx }) { this.id = id; this.fuel = fuel; this.wallet = wallet; this.pricePerL = pricePerL ?? (FUEL_TYPES[fuel.type] || FUEL_TYPES.petrol).price; this.flow = flow; this.litres = 0; this.done = false; this.charged = null; this.tx = tx || 'fuel:' + id; this.stop = null; }
  get cost() { return Math.round(this.litres * this.pricePerL * 100) / 100; }
  // returns litres added this step
  tick(dt) {
    if (this.done) return 0;
    const affordable = Math.max(0, (this.wallet.balance - this.cost) / this.pricePerL), n = this.fuel.add(Math.min(this.flow * dt, affordable));
    this.litres += n;
    if (this.fuel.space <= 1e-6) this.finish('Tank full'); else if (affordable <= this.flow * dt + 1e-9 && n < this.flow * dt - 1e-9) this.finish('Out of money');
    return n;
  }
  finish(why = 'Stopped') {
    if (this.done) return this.charged;
    this.done = true; this.stop = why; const cost = this.cost, r = cost > 0 ? this.wallet.pay(cost, this.tx, `Fuel ${this.litres.toFixed(1)} L`) : { ok: true, balance: this.wallet.balance };
    // pay() cannot fail here (we capped the litres by balance), but if rounding ever disagrees, give back what was not paid for rather than keep free fuel
    if (!r.ok) { const back = Math.min(this.litres, this.litres - this.wallet.balance / this.pricePerL); this.fuel.level -= back; this.litres -= back; }
    this.charged = { litres: +this.litres.toFixed(2), cost: this.cost, why }; return this.charged;
  }
}

// the one object a world carries: wallet + config, serialised into saves
export class Economy {
  constructor(o = {}) { this.wallet = Wallet.from(o.wallet || { balance: o.start ?? 250 }); this.cfg = { fuel: o.fuel !== false, shops: o.shops !== false, ...(o.cfg || {}) }; this.items = new Map(); this.home = { ...(o.home || {}) }; this.fuelLevels = new Map(Object.entries(o.fuelLevels || {}));   // litres per car entity id: runtime state of the world, never written into the authored record
    (o.items || []).forEach(i => { const it = Item.from(i); this.items.set(it.id, it); }); }
  toJSON() { return { home: this.home, fuelLevels: Object.fromEntries(this.fuelLevels), wallet: this.wallet.toJSON(), cfg: this.cfg, items: [...this.items.values()].filter(i => i.where !== 'shelf').map(i => i.toJSON()) }; }
}
