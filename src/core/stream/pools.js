// Fixed-size pools (pure). GTA III kept a handful of vehicle model types resident and recycled them; the same idea here, so nothing is allocated or garbage-collected while you
// drive and memory stays flat.
//   ModelSlots  - N resident model TYPES (car makes, pedestrian variants, prop kinds). Types are requested with a priority; the lowest-priority type nobody is using is evicted.
//                 A request that cannot be satisfied returns a fallback type already resident, never a stall.
//   InstancePool - a free list of reusable instances of one type (create once, reset on reuse, never destroyed until the pool is).
//   Arena       - one typed array cut into equal-sized slots (matrices, colours, per-instance state): no per-object allocation, no fragmentation.
export const PRIO = { player: 100, last: 90, police: 70, taxi: 65, parked: 40, ambient: 10 };
export class ModelSlots {
  constructor({ slots = 6, load, unload, fallback = null } = {}) { this.slots = slots; this.load = load; this.unload = unload; this.fallback = fallback; this.res = new Map(); this.loads = 0; this.evictions = 0; this.misses = 0; this.clock = 0; }
  // use(type, prio): marks the type needed this frame. Returns the type to draw: itself if resident, else the best resident fallback.
  use(type, prio = 0) {
    let r = this.res.get(type); if (r) { r.prio = prio; r.users++; r.seen = ++this.clock; return type; }
    if (this.res.size >= this.slots) { const v = this.victim(prio); if (!v) { this.misses++; return this.pickFallback(type); } this.drop(v); }
    this.res.set(type, r = { prio, users: 1, seen: ++this.clock, data: this.load ? this.load(type) : null }); this.loads++; return type;
  }
  release(type) { const r = this.res.get(type); if (r && r.users > 0) r.users--; }
  // priorities are re-stated every plan; a type nobody asked for decays to ambient
  decay(floor = PRIO.ambient) { for (const r of this.res.values()) { if (r.users === 0) r.prio = Math.max(floor, r.prio * 0.9); } }
  victim(prio) { let v = null; for (const [t, r] of this.res) { if (r.users > 0 || r.pinned) continue; if (r.prio >= prio) continue; if (!v || r.prio < this.res.get(v).prio || (r.prio === this.res.get(v).prio && r.seen < this.res.get(v).seen)) v = t; } return v; }
  drop(t) { const r = this.res.get(t); if (!r) return; this.res.delete(t); this.evictions++; this.unload && this.unload(t, r.data); }
  pin(t) { const r = this.res.get(t); if (r) r.pinned = true; }
  pickFallback(type) { if (this.fallback && this.res.has(this.fallback)) return this.fallback; let best = null; for (const [t, r] of this.res) if (!best || r.prio > this.res.get(best).prio) best = t; return best; }
  data(t) { const r = this.res.get(t); return r ? r.data : null; }
  get resident() { return [...this.res.keys()]; }
}
export class InstancePool {
  constructor({ create, reset = null, max = 64 } = {}) { this.create = create; this.reset = reset; this.max = max; this.free = []; this.used = new Set(); this.created = 0; this.reused = 0; this.denied = 0; }
  acquire(...a) { let o = this.free.pop(); if (o) this.reused++; else if (this.used.size < this.max) { o = this.create(...a); this.created++; } else { this.denied++; return null; } this.reset && this.reset(o, ...a); this.used.add(o); return o; }
  release(o) { if (this.used.delete(o)) this.free.push(o); }
  get inUse() { return this.used.size; }
  dispose(destroy) { for (const o of [...this.free, ...this.used]) destroy && destroy(o); this.free.length = 0; this.used.clear(); }
}
export class Arena {
  constructor(slotSize, slots, Type = Float32Array) { this.slotSize = slotSize; this.slots = slots; this.data = new Type(slotSize * slots); this.views = new Array(slots); this.freeList = []; for (let i = slots - 1; i >= 0; i--) this.freeList.push(i); this.gen = new Uint32Array(slots); }
  alloc() { const i = this.freeList.pop(); if (i === undefined) return -1; this.gen[i]++; return i; }
  free(i) { if (i < 0 || i >= this.slots) return; this.data.fill(0, i * this.slotSize, (i + 1) * this.slotSize); this.freeList.push(i); this.gen[i]++; }
  view(i) { return this.views[i] || (this.views[i] = this.data.subarray(i * this.slotSize, (i + 1) * this.slotSize)); }   // cached: no allocation after the first look
  get used() { return this.slots - this.freeList.length; }
  get bytes() { return this.data.byteLength; }
}
