// Systemic world events. One small, reusable bus: anything (a player's car, a gunshot, a fight) emits an event with a place, a strength and a lifetime; the simulation reads
// the *current* strength, which fades smoothly, so the world drifts back to normal instead of snapping. Pure; no three.js. Consumers (traffic, pedestrians, audio, police) query it.
//   kinds: crash (a collision), shot, fight, hazard (a disabled vehicle). `radius` is where it matters, `ttl` is how long it lasts; strength eases out over the last half.
export class WorldEvents {
  constructor() { this.list = []; this.t = 0; this.listeners = new Set(); this.id = 0; this.stats = { emitted: 0, expired: 0 }; }
  emit(kind, x, z, { strength = 1, radius = 40, ttl = 40, by = null, car = false } = {}) {
    const e = { id: ++this.id, kind, x, z, strength, radius, ttl, t0: this.t, by }; if (car) e.car = true;   /* a car was taken: who saw it is wanted.js's business */
    this.list.push(e); this.stats.emitted++;
    for (const f of this.listeners) f(e); return e;
  }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  /* advance the clock; drop events whose lifetime is over */
  tick(dt) { this.t += dt; const n = this.list.length; this.list = this.list.filter(e => this.t - e.t0 < e.ttl); this.stats.expired += n - this.list.length; }
  /* current strength 0..1 of an event: full for the first half of its life, then a smooth fade */
  level(e) { const k = (this.t - e.t0) / e.ttl; return k < 0.5 ? e.strength : e.strength * (1 - (k - 0.5) * 2) ** 2; }
  /* strongest active event of the given kinds around (x,z): { e, level, d } or null. Level falls off with distance inside the radius. */
  near(x, z, kinds = null) {
    let best = null;
    for (const e of this.list) {
      if (kinds && !kinds.includes(e.kind)) continue; const d = Math.hypot(e.x - x, e.z - z); if (d > e.radius) continue;
      const lv = this.level(e) * (1 - d / e.radius * 0.6); if (!best || lv > best.level) best = { e, level: lv, d };
    }
    return best;
  }
}
