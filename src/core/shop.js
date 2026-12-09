// Shops: the glue between a store (prefabs/retail.js: shelves, counter, door), the shared catalogue and wallet (economy.js) and the interaction runtime (interact.js).
// Taking a product puts a REAL item in the player's hand (an `interact.product` entity, carried, drinkable, droppable, throwable). It is unpaid and cannot be used or stored until
// it is bought at the counter, which charges the wallet once. Nothing here is specific to one store or to one world: any `retail.*` prefab that exposes nearestProduct and a counter works.
import * as THREE from 'three';
import { Item, PRODUCTS, SHELF_TO_PRODUCT, fmtMoney } from './economy.js';

export function createShop(app) {
  const V = new THREE.Vector3(), rtime = () => app.lv && app.lv.rt, ix = () => { const r = rtime(); return r && r.interact; };
  const heldId = () => { const w = ix(); if (!w || !app.player) return null; const c = w.state(app.player).carrying; return c ? c.id : null; };
  const heldItem = () => { const id = heldId(); return id && app.economy.items.get(id) || null; };
  const stores = () => { const out = []; app.entities.rt.forEach((rt, id) => { if (rt.nearestProduct && rt.L) out.push({ id, rt }); }); return out; };
  const counterWorld = rt => rt.object.localToWorld(V.set(rt.L.counter.c[0], 0, rt.L.counter.c[2]).clone());
  const nearestStore = (pos, within = 16) => { let best = null, bd = within; for (const s of stores()) { const d = s.rt.object.position.distanceTo(pos); if (d < bd) { bd = d; best = s; } } return best; };
  const nearCounter = (s, pos, reach = 2.6) => { const c = counterWorld(s.rt); return Math.hypot(c.x - pos.x, c.z - pos.z) < reach; };
  // keep the saved record's state in step with the Item, so a save taken now remembers what is left in the can and whether it is paid for
  const sync = id => { const it = app.economy.items.get(id), rec = app.entities.recs.get(id); if (it && rec) rec.state = { ...(rec.state || {}), left: it.left, paid: it.paid }; };
  const S = {
    heldItem, nearestStore,
    handsFull() { const w = ix(); return !!(w && app.player && w.state(app.player).carrying); },
    // the player took a product off a shelf: make the physical item and put it in their hand
    afterTake(storeId, shelfType) {
      const w = ix(), core = app.core, pl = app.player; if (!w || !pl) return null;
      const product = SHELF_TO_PRODUCT[shelfType] || 'cola', yaw = pl.yaw, pos = [pl.pos.x + Math.sin(yaw) * 0.35, pl.pos.y + 1.0, pl.pos.z + Math.cos(yaw) * 0.35];
      const was = core.muted; core.muted = true; let r; try { r = core.exec({ cmd: 'entity.create', prefab: 'interact.product', position: pos, rotation: [0, yaw, 0], parameters: { product }, state: { left: 1, paid: false }, tags: ['item'] }); } finally { core.muted = was; }
      if (!r || !r.ok) return null;
      const E = app.entities, rec = E.recs.get(r.id), def = E.prefabs.get(rec.prefab), rt = E.rt.get(r.id); w.add(rec, def, rt);
      const it = new Item(product, { id: r.id, where: 'held', holder: 'player', owner: 'shop:' + storeId, paid: false }); app.economy.items.set(r.id, it);
      const c = w.perform(pl, r.id, 'carry'); if (!c.ok) { app.ui && app.ui.toast(c.msg); }
      return { id: r.id, item: it };
    },
    // F at the till with something unpaid in hand
    pay() {
      const it = heldItem(); if (!it || it.paid || !app.player) return false;
      const s = nearestStore(app.player.pos, 12); if (!s || !nearCounter(s, app.player.pos)) return false;
      const r = it.buy(app.economy.wallet, 'player', 'store', 'buy:' + it.id);
      if (!r.ok) { app.ui && app.ui.toast(r.reason); app.hap && app.hap('fail'); return true; }
      sync(it.id); app.events && app.events.emit('shop.purchased', { item: it.id, product: it.product, price: r.price, balance: r.balance }); app.ui && app.ui.toast(`Bought ${it.name} · ${fmtMoney(r.price)}`); return true;
    },
    // return an unpaid item to the shelf (put it back by the till), so it is never lost
    hint(pl) {
      const it = heldItem(); const s = nearestStore(pl.pos, 14);
      if (it && !it.paid) return s && nearCounter(s, pl.pos) ? `F  Pay ${fmtMoney(it.price)} · ${it.name}` : `Take it to the counter · ${fmtMoney(it.price)}`;
      if (!s || it) return null;
      const probe = new THREE.Vector3(pl.pos.x + Math.sin(pl.yaw) * 0.5, pl.pos.y + 1.2, pl.pos.z + Math.cos(pl.yaw) * 0.5), hit = s.rt.nearestProduct(probe, 1.3);
      return hit ? `F  Take · ${PRODUCTS[SHELF_TO_PRODUCT[hit.type]].name} · ${fmtMoney(PRODUCTS[SHELF_TO_PRODUCT[hit.type]].price)}` : null;
    },
    sync,
  };
  const ev = app.events; if (ev) for (const t of ['interaction.consumed', 'interaction.emptied', 'interaction.placed', 'interaction.landed']) ev.on(t, d => d && d.entity && sync(d.entity));
  return S;
}
