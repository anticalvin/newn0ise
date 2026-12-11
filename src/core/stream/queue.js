// Prioritised, time-budgeted load queue (pure). Jobs are {key, kind, prio, run}: lowest prio first, so the sector closest to a focus (or ahead of travel) goes first. `run` may
// return a generator: each step is a small slice of work, the queue stops stepping when the frame's millisecond budget is spent, and resumes next frame, so a sector that costs
// 40 ms to build is spread over many frames instead of being a hitch. Re-planning only changes priorities (and cancels jobs nobody wants any more).
export class LoadQueue {
  constructor() { this.jobs = new Map(); this.active = null; this.done = 0; this.cancelled = 0; this.stepsRun = 0; this.maxStepMs = 0; }
  get length() { return this.jobs.size + (this.active ? 1 : 0); }
  has(key, kind) { return this.jobs.has(kind + '|' + key) || (this.active && this.active.key === key && this.active.kind === kind); }
  add(job) { const id = job.kind + '|' + job.key; const cur = this.jobs.get(id); if (cur) { cur.prio = job.prio; return cur; } if (this.active && this.active.kind === job.kind && this.active.key === job.key) { this.active.prio = job.prio; return this.active; } this.jobs.set(id, job); return job; }
  cancel(key, kind) { const id = kind + '|' + key; if (this.jobs.delete(id)) { this.cancelled++; return true; } if (this.active && this.active.key === key && this.active.kind === kind) { this.active.cancelled = true; return true; } return false; }
  // unloads are cheap and free memory: they go before any load at equal budget
  next() { let best = null; for (const j of this.jobs.values()) if (!best || (j.kind === 'unload') > (best.kind === 'unload') || (((j.kind === 'unload') === (best.kind === 'unload')) && j.prio < best.prio)) best = j; return best; }
  pump(budgetMs, now = () => performance.now()) {
    const t0 = now(); let ran = 0;
    for (;;) {
      if (!this.active) { const j = this.next(); if (!j) break; this.jobs.delete(j.kind + '|' + j.key); this.active = j; j.it = null; j.started = false; }
      const j = this.active;
      if (j.cancelled) { this.active = null; j.onCancel && j.onCancel(); this.cancelled++; continue; }
      const s0 = now(); let fin = false;
      if (!j.it) { const r = j.run(); if (r && typeof r.next === 'function') j.it = r; else fin = true; } else { const r = j.it.next(); fin = !!r.done; }
      const ms = now() - s0; this.stepsRun++; if (ms > this.maxStepMs) this.maxStepMs = ms; ran++;
      if (fin) { this.active = null; this.done++; j.onDone && j.onDone(); }
      if (now() - t0 >= budgetMs) break;
    }
    return ran;
  }
}
// Spatially coherent bundles: sectors are packed into B x B groups, ordered along a Z-order curve, so one fetch brings in a whole neighbourhood and consecutive fetches are
// neighbours (few, sequential requests). Shared props can be duplicated into each bundle by the packer: a bundle then never needs a second request.
export const morton = (x, z) => { let r = 0; x = (x + 32768) | 0; z = (z + 32768) | 0; for (let i = 0; i < 16; i++) r |= ((x >> i) & 1) << (2 * i) | ((z >> i) & 1) << (2 * i + 1); return r >>> 0; };
export const bundleOf = (sx, sz, B = 4) => Math.floor(sx / B) + ',' + Math.floor(sz / B);
export class BundleCache {
  constructor({ fetch, B = 4, concurrency = 1, maxResident = 12 } = {}) { this.fetch = fetch; this.B = B; this.conc = concurrency; this.max = maxResident; this.res = new Map(); this.pending = new Map(); this.wait = []; this.tick = 0; this.inflight = 0; this.requests = 0; this.hits = 0; this.order = []; }
  // returns a promise of the bundle's data; prio decides which waiting bundle is fetched next
  get(id, prio = 0) {
    const r = this.res.get(id); if (r) { this.hits++; r.t = ++this.tick; return Promise.resolve(r.data); }
    let p = this.pending.get(id); if (p) { p.prio = Math.min(p.prio, prio); return p.promise; }
    p = { id, prio }; p.promise = new Promise((ok, no) => { p.ok = ok; p.no = no; }); this.pending.set(id, p); this.wait.push(p); this.drain(); return p.promise;
  }
  drain() {
    while (this.inflight < this.conc && this.wait.length) {
      this.wait.sort((a, b) => a.prio - b.prio); const p = this.wait.shift(); this.inflight++; this.requests++; this.order.push(p.id);
      Promise.resolve().then(() => this.fetch(p.id)).then(data => { this.res.set(p.id, { data, t: ++this.tick }); this.evict(); p.ok(data); }, e => p.no(e)).finally(() => { this.pending.delete(p.id); this.inflight--; this.drain(); });
    }
  }
  evict() { while (this.res.size > this.max) { let old = null; for (const [k, v] of this.res) if (!old || v.t < old[1].t) old = [k, v]; this.res.delete(old[0]); } }
}
