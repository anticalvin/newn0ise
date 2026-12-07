// Navigation grid with a flow field. The world is a plane cut into square cells; boxes mark cells blocked (grown by an agent radius), and one
// Dijkstra pass from a target gives every cell a distance, so any number of agents can steer downhill with a single lookup each.
// Gates are cells that cost extra instead of being blocked (a boarded window): agents path through them and the game decides when they may pass.
// Honest limits: one agent size, no dynamic obstacles besides gates, 2D only (no stairs or levels).
export class NavGrid {
  constructor(minX, minZ, maxX, maxZ, cell = 0.5) {
    this.minX = minX; this.minZ = minZ; this.cell = cell; this.w = Math.ceil((maxX - minX) / cell); this.h = Math.ceil((maxZ - minZ) / cell);
    this.n = this.w * this.h; this.blocked = new Uint8Array(this.n); this.extra = new Float32Array(this.n); this.dist = new Float32Array(this.n).fill(Infinity);
    this.heap = new Int32Array(this.n * 4 + 8); this.hd = new Float32Array(this.n * 4 + 8); this.hs = 0; this.target = -1;
  }
  idx(x, z) { const i = Math.floor((x - this.minX) / this.cell), j = Math.floor((z - this.minZ) / this.cell); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  center(k, o = {}) { o.x = this.minX + ((k % this.w) + 0.5) * this.cell; o.z = this.minZ + (Math.floor(k / this.w) + 0.5) * this.cell; return o; }
  // mark a box (centre x,z, half sizes) blocked, grown by `grow` metres
  addBox(cx, cz, hx, hz, grow = 0) {
    const x0 = Math.floor((cx - hx - grow - this.minX) / this.cell), x1 = Math.floor((cx + hx + grow - this.minX) / this.cell), z0 = Math.floor((cz - hz - grow - this.minZ) / this.cell), z1 = Math.floor((cz + hz + grow - this.minZ) / this.cell);
    for (let j = Math.max(0, z0); j <= Math.min(this.h - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(this.w - 1, x1); i++) this.blocked[j * this.w + i] = 1;
  }
  // un-block a box (a window opening cut into a wall) and optionally add a crossing cost
  openBox(cx, cz, hx, hz, cost = 0) {
    const x0 = Math.floor((cx - hx - this.minX) / this.cell), x1 = Math.floor((cx + hx - this.minX) / this.cell), z0 = Math.floor((cz - hz - this.minZ) / this.cell), z1 = Math.floor((cz + hz - this.minZ) / this.cell);
    for (let j = Math.max(0, z0); j <= Math.min(this.h - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(this.w - 1, x1); i++) { this.blocked[j * this.w + i] = 0; this.extra[j * this.w + i] = cost; }
  }
  isBlocked(x, z) { const k = this.idx(x, z); return k < 0 || this.blocked[k] === 1; }
  _push(k, d) { let i = this.hs++; const H = this.heap, D = this.hd; while (i > 0) { const p = (i - 1) >> 1; if (D[p] <= d) break; H[i] = H[p]; D[i] = D[p]; i = p; } H[i] = k; D[i] = d; }
  _pop() { const H = this.heap, D = this.hd, top = H[0], k = H[--this.hs], d = D[this.hs]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= this.hs) break; if (c + 1 < this.hs && D[c + 1] < D[c]) c++; if (D[c] >= d) break; H[i] = H[c]; D[i] = D[c]; i = c; } H[i] = k; D[i] = d; return top; }
  // distance field from (tx,tz): every walkable cell gets the path length to the target in metres (plus gate costs)
  flow(tx, tz) {
    let t = this.idx(tx, tz); this.dist.fill(Infinity); this.hs = 0;
    if (t < 0) return false;
    if (this.blocked[t]) { t = this.nearestFree(t); if (t < 0) return false; }
    this.target = t; this.dist[t] = 0; this._push(t, 0); const W = this.w, c = this.cell, D = this.dist, B = this.blocked, X = this.extra;
    while (this.hs) {
      const k = this._pop(), d = D[k], i = k % W, j = (k / W) | 0; if (d > D[k] + 1e-6) continue;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= this.h) continue; const nk = nj * W + ni; if (B[nk]) continue;
        if (di && dj && (B[j * W + ni] || B[nj * W + i])) continue;      // no cutting corners
        const nd = d + (di && dj ? 1.4142 : 1) * c + X[nk]; if (nd < D[nk]) { D[nk] = nd; this._push(nk, nd); }
      }
    }
    return true;
  }
  nearestFree(k) { const W = this.w, i0 = k % W, j0 = (k / W) | 0; for (let r = 1; r < 12; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= W || j >= this.h) continue; if (!this.blocked[j * W + i]) return j * W + i; } return -1; }
  // unit direction to walk from (x,z) toward the target, written to out {x,z}; returns the remaining distance or Infinity when unreachable
  dir(x, z, out) {
    const k = this.idx(x, z); out.x = out.z = 0; if (k < 0) return Infinity;
    const here = this.dist[k]; if (!isFinite(here)) return Infinity;
    const W = this.w, i0 = k % W, j0 = (k / W) | 0; let sx = 0, sz = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= W || j >= this.h) continue; const d = this.dist[j * W + i]; if (!isFinite(d)) continue;
      const gain = here - d; if (gain <= 0) continue; const l = Math.hypot(di, dj); sx += di / l * gain; sz += dj / l * gain;
    }
    const m = Math.hypot(sx, sz); if (m > 1e-6) { out.x = sx / m; out.z = sz / m; }
    return here;
  }
  // true when the straight segment crosses no blocked cell (gates count as blocked when `gates` is false)
  clear(x0, z0, x1, z1, gates = false) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (this.cell * 0.5)));
    for (let s = 0; s <= n; s++) { const k = this.idx(x0 + (x1 - x0) * s / n, z0 + (z1 - z0) * s / n); if (k < 0 || this.blocked[k] || (!gates && this.extra[k] > 0)) return false; }
    return true;
  }
}
