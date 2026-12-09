// Persistent environmental state (gate 06, foundation): pure, deterministic, no three.js.
// A compact record store for things the player changes in the world (opened doors, broken windows, footprints/tracks, wetness, scorch, moved props) with
// a hard BUDGET, per-kind EXPIRY and spatial lookup, plus rain wetness / puddle accumulation and wind. Save/restore is plain JSON.
// Eviction: expired first, then lowest priority, then oldest. Nothing here renders; callers read `near()` and `wetness()`.

export const KINDS = {   // ttl seconds (Infinity = until budget evicts), priority: higher survives longer
  door:   { ttl: Infinity, prio: 5 },
  window: { ttl: Infinity, prio: 6 },
  track:  { ttl: 180,      prio: 1 },
  scorch: { ttl: 900,      prio: 3 },
  prop:   { ttl: 1200,     prio: 4 },
  wet:    { ttl: 600,      prio: 2 },
};

export class EnvState {
  constructor({ budget = 2000, cell = 16 } = {}) { this.budget = budget; this.cell = cell; this.recs = new Map(); this.t = 0; this.id = 0; this.rain = 0; this.wind = { x: 0, z: 0, gust: 0 }; this.puddle = new Map(); this.evicted = 0; }
  _ck(x, z) { return Math.floor(x / this.cell) + ',' + Math.floor(z / this.cell); }
  add(kind, x, z, data = null, id = null) {   // id lets the same thing (door #12) overwrite its own record instead of growing
    const k = KINDS[kind]; if (!k) throw new Error('unknown kind ' + kind);
    const key = id ? kind + ':' + id : kind + '#' + (++this.id);
    this.recs.set(key, { kind, x, z, data, t: this.t, expires: this.t + k.ttl, prio: k.prio });
    if (this.recs.size > this.budget) this._evict();
    return key;
  }
  remove(key) { return this.recs.delete(key); }
  _evict() {
    for (const [k, r] of this.recs) if (r.expires <= this.t) { this.recs.delete(k); this.evicted++; }
    if (this.recs.size <= this.budget) return;
    const order = [...this.recs.entries()].sort((a, b) => a[1].prio - b[1].prio || a[1].t - b[1].t);
    for (let i = 0; this.recs.size > this.budget && i < order.length; i++) { this.recs.delete(order[i][0]); this.evicted++; }
  }
  near(x, z, r, kind = null) { const out = []; for (const r2 of this.recs.values()) if ((!kind || r2.kind === kind) && (r2.x - x) ** 2 + (r2.z - z) ** 2 <= r * r) out.push(r2); return out; }
  setWeather({ rain = this.rain, windX = this.wind.x, windZ = this.wind.z, gust = this.wind.gust } = {}) { this.rain = rain; this.wind = { x: windX, z: windZ, gust }; }
  // rain wets the ground per cell (0..1); under cover (covered(x,z) true) it stays dry; it dries slowly; puddles form once a cell is saturated and last longer than wetness
  step(dt, { covered = () => false, cells = [] } = {}) {
    this.t += dt;
    for (const [x, z] of cells) {
      const c = this._ck(x, z), p = this.puddle.get(c) || { wet: 0, pud: 0 };
      if (this.rain > 0.05 && !covered(x, z)) { p.wet = Math.min(1, p.wet + this.rain * dt / 90); if (p.wet >= 1) p.pud = Math.min(1, p.pud + this.rain * dt / 240); }
      else { p.wet = Math.max(0, p.wet - dt / 420); p.pud = Math.max(0, p.pud - dt / 1500); }
      this.puddle.set(c, p);
    }
    if (this.t % 5 < dt) this._evict();
  }
  wetness(x, z) { const p = this.puddle.get(this._ck(x, z)); return p ? p.wet : 0; }
  puddles(x, z) { const p = this.puddle.get(this._ck(x, z)); return p ? p.pud : 0; }
  // footsteps leave tracks only on wet ground or soft surfaces; sparse so the budget is not eaten
  footstep(x, z, soft = false) { if (soft || this.wetness(x, z) > 0.5) return this.add('track', Math.round(x * 4) / 4, Math.round(z * 4) / 4, { soft }); return null; }
  serialize() { return JSON.stringify({ t: this.t, rain: this.rain, recs: [...this.recs].filter(([, r]) => r.expires === Infinity || r.expires > this.t), puddle: [...this.puddle].filter(([, p]) => p.wet > 0.01 || p.pud > 0.01) }); }
  static restore(json, opts) { const s = JSON.parse(json), e = new EnvState(opts); e.t = s.t; e.rain = s.rain; e.recs = new Map(s.recs); e.puddle = new Map(s.puddle); e.id = e.recs.size; return e; }
}
