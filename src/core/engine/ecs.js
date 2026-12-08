// ECS: components registered with schemas, plain-JSON entity records, and a dense SoA store for hot numeric data.
// Records stay the source of truth for authored data (rec.components.<name>, see components.js). The Store below is for runtime state that
// a system touches every step (positions, velocities, timers): typed columns, one row per entity, swap-remove, no per-entity objects.
// The Rust/WASM store (n0-scene, Phase M2) keeps this same column interface.
import { DATA_COMPONENTS } from '../components.js';

export class ComponentRegistry {
  constructor() { this.owner = new Map(); }
  // register(name, { label, schema }): the schema is the same field list the details panel and `describe` already use
  register(name, def, owner = 'engine') {
    if (DATA_COMPONENTS[name] && this.owner.get(name) !== owner && !this.owner.has(name)) throw new Error('component "' + name + '" is built in');
    if (this.owner.has(name) && this.owner.get(name) !== owner) throw new Error('component "' + name + '" already registered by ' + this.owner.get(name));
    DATA_COMPONENTS[name] = { label: def.label || name, schema: def.schema || [] }; this.owner.set(name, owner); return name;
  }
  unregister(owner) { for (const [n, o] of [...this.owner]) if (o === owner) { delete DATA_COMPONENTS[n]; this.owner.delete(n); } }
  has(name) { return Object.prototype.hasOwnProperty.call(DATA_COMPONENTS, name); }
  names() { return Object.keys(DATA_COMPONENTS); }
}

const TYPES = { f32: Float32Array, i32: Int32Array, u8: Uint8Array, u16: Uint16Array, u32: Uint32Array, f64: Float64Array };
export class Store {
  // new Store({ x: 'f32', y: 'f32', hp: 'i32' }, 1024): columns grow by doubling
  constructor(spec, cap = 256) { this.spec = spec; this.cap = cap; this.n = 0; this.ids = new Int32Array(cap); this.col = {}; this.row = new Map(); for (const k in spec) this.col[k] = new TYPES[spec[k]](cap); }
  grow() { const c = this.cap * 2; const ids = new Int32Array(c); ids.set(this.ids); this.ids = ids; for (const k in this.spec) { const a = new TYPES[this.spec[k]](c); a.set(this.col[k]); this.col[k] = a; } this.cap = c; }
  add(id, init = {}) { if (this.row.has(id)) return this.row.get(id); if (this.n === this.cap) this.grow(); const r = this.n++; this.ids[r] = id; this.row.set(id, r); for (const k in this.spec) this.col[k][r] = init[k] || 0; return r; }
  remove(id) { const r = this.row.get(id); if (r === undefined) return false; const last = --this.n; if (r !== last) { const lid = this.ids[last]; this.ids[r] = lid; this.row.set(lid, r); for (const k in this.spec) this.col[k][r] = this.col[k][last]; } this.row.delete(id); return true; }
  has(id) { return this.row.has(id); }
  get(id, k) { const r = this.row.get(id); return r === undefined ? undefined : this.col[k][r]; }
  set(id, k, v) { const r = this.row.get(id); if (r !== undefined) this.col[k][r] = v; }
  clear() { this.n = 0; this.row.clear(); }
}

// World: the runtime view over the entity registry plus named stores. query('health', 'ai') yields records that carry every named component.
export class World {
  constructor(app) { this.app = app; this.stores = new Map(); }
  store(name, spec, cap) { let s = this.stores.get(name); if (!s) this.stores.set(name, s = new Store(spec, cap)); return s; }
  *query(...names) { const recs = this.app.entities && this.app.entities.recs ? this.app.entities.recs.values() : []; for (const rec of recs) { const c = rec.components; if (c && names.every(n => c[n])) yield rec; } }
  clear() { for (const s of this.stores.values()) s.clear(); }
}
