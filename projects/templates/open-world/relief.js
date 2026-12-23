// Finer ground for the mountains and rocky coasts: quarter-degree grids of real elevation (tools/world/relief.py) laid over the national one.
// Every cell knows from the index which neighbours exist, so it fades back to the national grid only along edges that have nothing beside them.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), FADE = .022, key = (r, c) => (r + 400) * 1000 + c;

/* undo the predictor of relief.py: zigzagged v - (left + up - upleft), low bytes first */
export function unpack(u8, n) {
  const w = n + 1, N = w * w, h = new Int16Array(N); if (u8.length !== N * 2) throw new Error('relief cell has ' + u8.length + ' bytes, not ' + N * 2);
  for (let j = 0, k = 0; j < w; j++) for (let i = 0; i < w; i++, k++) { const z = u8[k] | u8[N + k] << 8, r = z & 1 ? -(z + 1) / 2 : z / 2; h[k] = r + (i ? h[k - 1] : 0) + (j ? h[k - w] : 0) - (i && j ? h[k - w - 1] : 0); }
  return h;
}
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export class Relief {
  constructor(base) { this.base = base; this.cells = new Map(); this.bytes = 0; this.gen = 0; this.last = null; this.lastKey = -1; }
  use(index, stamp = '') {
    this.stamp = stamp; this.cells.clear(); this.last = null; this.lastKey = -1; const has = (r, c) => !!index.cells[r + '_' + c];
    for (const [k, [n]] of Object.entries(index.cells)) { const [r, c] = k.split('_').map(Number); this.cells.set(key(r, c), { k, r, c, n, h: null, wait: null, open: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([a, b]) => !has(r + a, c + b)) }); }
  }
  async open() { try { const r = await fetch(this.base + 'relief/index.json?v=1'); if (r.ok) { const j = await r.json(); this.use(j, j.bytes); } } catch (e) { console.warn('No fine relief', e.message); } }
  cell(lat, lon) { const r = Math.floor(lat * 4), c = Math.floor(lon * 4), k = key(r, c); if (k !== this.lastKey) { this.lastKey = k; this.last = this.cells.get(k) || null; } return this.last; }
  near(lat, lon, km) { const a = km / 111, b = a / Math.cos(lat * Math.PI / 180), out = []; for (let r = Math.floor((lat - a) * 4); r <= Math.floor((lat + a) * 4); r++) for (let c = Math.floor((lon - b) * 4); c <= Math.floor((lon + b) * 4); c++) { const q = this.cells.get(key(r, c)); if (q) out.push(q); } return out; }
  ready(lat, lon, km = 1.5) { return this.near(lat, lon, km).every(q => q.h || q.failed); }
  /* fetch every cell within km; resolves to how many are new */
  async load(lat, lon, km = 22) {
    const want = this.near(lat, lon, km); let fresh = 0;
    await Promise.all(want.map(q => q.h || q.failed ? null : q.wait ||= (async () => {
      try { const r = await fetch(this.base + 'relief/' + q.k + '.n0r?v=' + this.stamp); if (!r.ok) throw new Error(r.status); let u = new Uint8Array(await r.arrayBuffer()); this.bytes += u.length; if (u[0] === 0x1f && u[1] === 0x8b) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); q.h = unpack(u, q.n); fresh++; this.gen++; }
      catch (e) { q.failed = true; console.warn('relief ' + q.k, e.message); } q.wait = null; })()));
    const held = [...this.cells.values()].filter(q => q.h); if (held.length > 40) { const d = q => Math.hypot(q.r / 4 - lat, q.c / 4 - lon); held.sort((a, b) => d(b) - d(a)); for (const q of held.slice(0, held.length - 40)) q.h = null; }
    return fresh;
  }
  /* 0 where only the national grid speaks, 1 where this one does */
  weight(lat, lon) {
    const q = this.cell(lat, lon); if (!q || !q.h) return 0; let w = 1; const v = lat - q.r / 4, u = lon - q.c / 4;
    for (const [a, b] of q.open) { const dy = a > 0 ? .25 - v : a < 0 ? v : 0, dx = b > 0 ? .25 - u : b < 0 ? u : 0, d = Math.max(dy, dx); if (d < FADE) w = Math.min(w, ease(d / FADE)); } return w;
  }
  at(lat, lon, coarse) {
    const w = this.weight(lat, lon); if (w <= 0) return coarse; const q = this.last, n = q.n, W = n + 1, h = q.h, fx = clamp((lon - q.c / 4) * 4 * n, 0, n), fy = clamp(((q.r + 1) / 4 - lat) * 4 * n, 0, n), i = Math.min(n - 1, fx | 0), j = Math.min(n - 1, fy | 0), t = fx - i, s = fy - j, a = Math.max(0, i - 1), b = Math.min(n, i + 2);
    const row = y => { const o = clamp(y, 0, n) * W; return cr(h[o + a], h[o + i], h[o + i + 1], h[o + b], t); }; const v = cr(row(j - 1), row(j), row(j + 1), row(j + 2), s); return coarse + (v - coarse) * w;
  }
}
