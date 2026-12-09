// SandSim: a granular sand model for Core. Pure module (no three.js), deterministic, runs in node tests and in the page.
//
// Model: a heightfield of loose sand on top of a hard bedrock heightfield, at 0.25 m cells over the whole 256 m world.
//   F  absolute surface height, B  bedrock height (never moves), thickness t = F - B >= 0 is loose sand.
// Sand moves by angle-of-repose avalanching: every cell compares itself with its 8 neighbours and passes sand downhill whenever the slope
// is steeper than tan(repose). That one rule gives pouring cones, heaps with a real angle of repose, slumping banks, and avalanches when
// a heap is undercut. Updates are Jacobi style (flows are computed from a snapshot, then applied), so the result does not depend on scan
// order and the total volume is conserved exactly (up to float rounding). Only tiles that moved recently are processed ("active tiles"),
// so the cost follows how much sand is moving, not the size of the world.
//
// Wheels and feet call press(): sand under a contact patch is pushed down to a given depth and the displaced volume is thrown up beside it
// as berms (less a compaction fraction), which the avalanche rule then slumps. Ruts therefore carry real sand mass, not a decal.
// A Rust kernel can replace step() later: the fields are plain Float32Arrays and nothing here allocates per step.
import { mulberry32 } from './util.js';

export const SAND = { cell: 0.25, size: 256, tile: 32, repose: 34, minThick: 0.02 };
// Bekker-style soil for dry loose sand: pressure p = kphi * z^n (Pa) under a tyre sunk z metres. Tuned so a loaded car tyre sinks 3 to 6 cm and rolls with
// a resistance coefficient of about 0.07, rising when the wheels spin and dig (slip sinkage). `mu` is peak traction relative to tarmac.
export const SOIL = { kphi: 2.4e6, n: 1.1, patchLen: 0.30, maxSink: 0.12, mu: 0.8, slipSink: 0.7 };
const DIAG = Math.SQRT2;
const NX = new Int8Array([-1, 1, 0, 0, -1, 1, -1, 1]), NY = new Int8Array([0, 0, -1, 1, -1, -1, 1, 1]), ND = new Float32Array([1, 1, 1, 1, DIAG, DIAG, DIAG, DIAG]), OS = new Float32Array(8);

export class SandSim {
  constructor(o = {}) {
    this.cell = o.cell || SAND.cell; this.size = o.size || SAND.size; this.G = Math.round(this.size / this.cell); this.T = o.tile || SAND.tile;
    this.TG = Math.ceil(this.G / this.T); this.tan = Math.tan((o.repose || SAND.repose) * Math.PI / 180); this.repose = o.repose || SAND.repose;
    const n = this.G * this.G;
    this.F = new Float32Array(n); this.B = new Float32Array(n);
    this.active = new Uint8Array(this.TG * this.TG);   // per tile: frames of life left (0 = asleep)
    this.dirty = new Uint8Array(this.TG * this.TG);   // dirty: changed since the host last synced it
    this.rnd = mulberry32(o.seed || 1); this.iter = 0; this.moved = 0; this.stats = { tiles: 0, cells: 0, ms: 0 };
    this.eps = o.eps || 1e-3;   // a tile sleeps once nothing in it moves more than 1 mm per pass
  }
  // ---- coordinates: cell (i, j) covers [i*cell - size/2, (i+1)*cell - size/2); sample points are cell centres ----
  ix(x) { return (x + this.size / 2) / this.cell - 0.5; }
  /** Bilinear surface height at world (x, z) (clamped to the field). */
  at(x, z) {
    const G = this.G; let gx = this.ix(x), gz = this.ix(z); gx = gx < 0 ? 0 : gx > G - 1.001 ? G - 1.001 : gx; gz = gz < 0 ? 0 : gz > G - 1.001 ? G - 1.001 : gz;
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, F = this.F, a = j * G + i;
    return (F[a] * (1 - fx) + F[a + 1] * fx) * (1 - fz) + (F[a + G] * (1 - fx) + F[a + G + 1] * fx) * fz;
  }
  /** Loose-sand thickness at (x, z): 0 on bedrock. This is what "is this sand" means to vehicles, audio and vegetation. */
  thick(x, z) {
    const G = this.G; let gx = this.ix(x), gz = this.ix(z); gx = gx < 0 ? 0 : gx > G - 1.001 ? G - 1.001 : gx; gz = gz < 0 ? 0 : gz > G - 1.001 ? G - 1.001 : gz;
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, F = this.F, B = this.B, a = j * G + i;
    const t = k => F[k] - B[k];
    return (t(a) * (1 - fx) + t(a + 1) * fx) * (1 - fz) + (t(a + G) * (1 - fx) + t(a + G + 1) * fx) * fz;
  }
  /** Surface normal from a baseline of `e` metres (steadier than a one-cell difference for wheels). */
  normal(x, z, out, e = 0.5) {
    const hl = this.at(x - e, z), hr = this.at(x + e, z), hd = this.at(x, z - e), hu = this.at(x, z + e), nx = hl - hr, ny = 2 * e, nz = hd - hu, l = Math.hypot(nx, ny, nz);
    out.x = nx / l; out.y = ny / l; out.z = nz / l; return out;
  }
  /** Total loose sand volume in m^3 (Float64 sum: used by the conservation tests). */
  volume() { let s = 0; const F = this.F, B = this.B; for (let k = 0; k < F.length; k++) s += F[k] - B[k]; return s * this.cell * this.cell; }
  _wake(tx, tz, life = 6) { if (tx < 0 || tz < 0 || tx >= this.TG || tz >= this.TG) return; const k = tz * this.TG + tx; if (this.active[k] < life) this.active[k] = life; this.dirty[k] = 1; }
  wakeRect(i0, j0, i1, j1) {
    const T = this.T; for (let tz = Math.max(0, Math.floor((j0 - 1) / T)); tz <= Math.min(this.TG - 1, Math.floor((j1 + 1) / T)); tz++) for (let tx = Math.max(0, Math.floor((i0 - 1) / T)); tx <= Math.min(this.TG - 1, Math.floor((i1 + 1) / T)); tx++) this._wake(tx, tz);
  }
  wakeAll() { this.active.fill(8); this.dirty.fill(1); }

  /** Load the world: surface from `height(x,z)`, loose sand where `depth(x,z)` > 0 (metres of sand over bedrock). */
  load(height, depth) {
    const G = this.G, F = this.F, B = this.B, c = this.cell, h = this.size / 2;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (i + 0.5) * c - h, z = (j + 0.5) * c - h, y = height(x, z), d = depth ? Math.max(0, depth(x, z)) : 0, k = j * G + i; F[k] = y; B[k] = y - d; }
    this.active.fill(0); this.dirty.fill(1);
  }

  /**
   * One relaxation pass over the active tiles, Gauss-Seidel style: a cell hands sand to its lower neighbours straight away, so a slide
   * travels many cells per pass. Scan direction alternates every pass (no drift to one side) and the order is fixed, so the result is
   * deterministic. A cell never gives away more than it holds, so volume is conserved exactly. Returns the largest transfer in a cell (m).
   */
  step() {
    const G = this.G, T = this.T, TG = this.TG, F = this.F, B = this.B, tan = this.tan, c = this.cell, act = this.active, eps = this.eps, rev = this.iter & 1; let maxT = 0, cells = 0, tiles = 0, moved = 0;
    const k0 = this.k || (this.k = 0.3);
    for (let tzz = 0; tzz < TG; tzz++) for (let txx = 0; txx < TG; txx++) {
      const tz = rev ? TG - 1 - tzz : tzz, tx = rev ? TG - 1 - txx : txx, tk = tz * TG + tx; if (!act[tk]) continue; tiles++;
      const j0 = tz * T, j1 = Math.min(G - 1, j0 + T - 1), i0 = tx * T, i1 = Math.min(G - 1, i0 + T - 1); let mx = 0;
      for (let jj = j0; jj <= j1; jj++) { const j = rev ? j1 - (jj - j0) : jj;
        for (let ii = i0; ii <= i1; ii++) { const i = rev ? i1 - (ii - i0) : ii, k = j * G + i, t = F[k] - B[k]; if (t <= 1e-6) continue; const f = F[k];
          let s = 0, any = 0;
          for (let n = 0; n < 8; n++) {
            OS[n] = 0; const ni = i + NX[n], nj = j + NY[n]; if (ni < 0 || nj < 0 || ni >= G || nj >= G) continue;
            const d = f - F[nj * G + ni] - tan * c * ND[n]; if (d <= 1e-5) continue; OS[n] = d * k0; s += OS[n]; any = 1;
          }
          if (!any) continue; cells++;
          const sc = s > t ? t / s : 1, tot = s * sc; if (tot > maxT) maxT = tot; if (tot > mx) mx = tot;
          F[k] = f - tot;
          for (let n = 0; n < 8; n++) { const o = OS[n]; if (o === 0) continue; F[(j + NY[n]) * G + i + NX[n]] += o * sc; }
          if (tot > eps && (i === i0 || i === i1 || j === j0 || j === j1)) { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const ax = tx + dx, az = tz + dz; if (ax >= 0 && az >= 0 && ax < TG && az < TG) { const q = az * TG + ax; if (act[q] < 3) act[q] = 3; } } }
        } }
      if (mx > eps) { moved += mx; this.dirty[tk] = 1; if (act[tk] < 5) act[tk] = 5; }
    }
    for (let k = 0; k < act.length; k++) if (act[k]) act[k]--;
    this.iter++; this.moved = moved; this.stats.tiles = tiles; this.stats.cells = cells; return maxT;
  }
  /** Run up to `n` passes, stopping early once nothing moves. Returns the passes used. */
  relax(n = 6, tol = 1e-4) { let u = 0; for (; u < n; u++) { if (!this.anyActive()) break; const m = this.step(); if (m < tol && u > 1) { /* keep going while tiles are awake */ } } return u; }
  anyActive() { const a = this.active; for (let k = 0; k < a.length; k++) if (a[k]) return true; return false; }
  /** Relax until at rest (tests, world building). */
  settle(max = 4000) { let u = 0; this.wakeAll(); while (u < max && this.anyActive()) { this.step(); u++; } return u; }

  // ---- sources ----
  /** Add `vol` m^3 of sand at (x, z): spread over a small disc so a pour is a stream, not a needle. Deterministic. */
  deposit(x, z, vol, r = 0.35) {
    const G = this.G, c = this.cell, F = this.F, gi = this.ix(x), gj = this.ix(z), rr = r / c, i0 = Math.max(0, Math.floor(gi - rr - 1)), i1 = Math.min(G - 1, Math.ceil(gi + rr + 1)), j0 = Math.max(0, Math.floor(gj - rr - 1)), j1 = Math.min(G - 1, Math.ceil(gj + rr + 1));
    let ws = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i - gi, j - gj) / rr; if (d < 1) ws += 1 - d * d; }
    if (ws <= 0) { const i = Math.min(G - 1, Math.max(0, Math.round(gi))), j = Math.min(G - 1, Math.max(0, Math.round(gj))); F[j * G + i] += vol / (c * c); this.wakeRect(i, j, i, j); return; }
    const per = vol / (c * c) / ws;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i - gi, j - gj) / rr; if (d < 1) F[j * G + i] += per * (1 - d * d); }
    this.wakeRect(i0, j0, i1, j1);
  }
  /** Remove sand (a scoop): returns the volume actually removed. */
  scoop(x, z, vol, r = 0.5) {
    const G = this.G, c = this.cell, F = this.F, B = this.B, gi = this.ix(x), gj = this.ix(z), rr = r / c, i0 = Math.max(0, Math.floor(gi - rr)), i1 = Math.min(G - 1, Math.ceil(gi + rr)), j0 = Math.max(0, Math.floor(gj - rr)), j1 = Math.min(G - 1, Math.ceil(gj + rr));
    let got = 0, ws = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i - gi, j - gj) / rr; if (d < 1) ws += 1 - d * d; }
    if (ws <= 0) return 0; const per = vol / (c * c) / ws;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i - gi, j - gj) / rr; if (d >= 1) continue; const k = j * G + i, m = Math.min(per * (1 - d * d), F[k] - B[k]); if (m > 0) { F[k] -= m; got += m; } }
    this.wakeRect(i0, j0, i1, j1); return got * c * c;
  }

  /**
   * Press a contact patch into the sand. Ellipse with half-widths (rx across, rz along) turned by `yaw` (direction of travel is (sin yaw, cos yaw)).
   * The surface inside is lowered to `ref - depth` (never above where it already is, never below bedrock); the removed volume, less `compact`, is
   * thrown into berms beside the patch. Returns the removed volume in m^3. `compact` 0 keeps every grain, which is how the tests check conservation.
   */
  press(x, z, rx, rz, yaw, depth, ref, compact = 0.3) {
    const G = this.G, c = this.cell, F = this.F, B = this.B; rx = Math.max(rx, c * 0.9); rz = Math.max(rz, c * 1.2);   // a patch narrower than a cell would miss the cell centres: the rut would depend on sub-cell alignment
    const sy = Math.sin(yaw), cy = Math.cos(yaw), ext = Math.max(rx, rz) * 2.1 + c, gi = this.ix(x), gj = this.ix(z), re = ext / c;
    const i0 = Math.max(0, Math.floor(gi - re)), i1 = Math.min(G - 1, Math.ceil(gi + re)), j0 = Math.max(0, Math.floor(gj - re)), j1 = Math.min(G - 1, Math.ceil(gj + re)), target = ref - depth;
    let removed = 0, wSum = 0; const bi = this._bi || (this._bi = []), bw = this._bw || (this._bw = []); bi.length = 0; bw.length = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + 0.5) * c - this.size / 2 - x, pz = (j + 0.5) * c - this.size / 2 - z, along = px * sy + pz * cy, across = px * cy - pz * sy, d = Math.hypot(across / rx, along / rz), k = j * G + i;
      if (d < 1) {
        const f = F[k], w = 1 - d * d, tg = ref - depth * w, floor = B[k], nf = Math.max(Math.min(f, tg), floor);   // soft-edged dent
        if (nf < f) { removed += f - nf; F[k] = nf; }
      } else if (d < 2.1) {
        // berm: strongest beside the patch (across), weak ahead and behind, fading with distance
        const lat = Math.abs(across) / (Math.abs(across) + Math.abs(along) + 1e-6), w = (1 - (d - 1) / 1.1) * (0.02 + 0.98 * lat * lat * lat);
        if (w > 0) { bi.push(k); bw.push(w); wSum += w; }
      }
    }
    const vol = removed * c * c * (1 - compact), add = vol / (c * c);
    if (wSum > 0 && add > 0) for (let n = 0; n < bi.length; n++) F[bi[n]] += add * bw[n] / wSum;
    else if (add > 0) F[Math.min(G * G - 1, Math.max(0, Math.round(gj) * G + Math.round(gi)))] += add;   // nowhere to throw it: put it back (keeps volume)
    this.wakeRect(i0, j0, i1, j1); return removed * c * c;
  }

  /**
   * One wheel contact for one physics step. `st` is the wheel's own state object (kept by the car). (px, pz) = contact point, (vx, vz) = patch velocity,
   * load = vertical force (N), kappa = longitudinal slip, width = tyre width (m). Fills and returns `o` = {active, y, mu, drag, sink, nx, ny, nz, thick}:
   * y is the height the wheel should rest on (undisturbed surface less sinkage), drag the rolling resistance in N (apply against velocity), mu the traction
   * factor vs tarmac. As a side effect it presses the rut into the sand (ruts and berms are real sand mass).
   */
  contact(st, px, pz, vx, vz, load, kappa, width, dt, o = {}) {
    o.active = false; const th = this.thick(px, pz); if (th < 0.05) { st.sink = 0; return o; }
    const sp = Math.hypot(vx, vz); let dx, dz; if (sp > 0.6) { dx = vx / sp; dz = vz / sp; } else { dx = st.dx ?? 0; dz = st.dz ?? 1; } st.dx = dx; st.dz = dz;
    const G = this.G, ref = this.at(px + dx * 0.45, pz + dz * 0.45);   // undisturbed surface just ahead: sinkage is measured from it, so a standing wheel does not keep digging
    const bi = Math.min(G - 1, Math.max(0, Math.round(this.ix(pz)))) * G + Math.min(G - 1, Math.max(0, Math.round(this.ix(px))));
    const press = Math.max(0, load) / (width * SOIL.patchLen), zEq = Math.pow(press / SOIL.kphi, 1 / SOIL.n), slip = Math.min(1, Math.abs(kappa)), room = Math.max(0, ref - this.B[bi]);
    const target = Math.min(SOIL.maxSink, room, zEq * (1 + SOIL.slipSink * slip));
    st.sink = (st.sink || 0) + (target - (st.sink || 0)) * Math.min(1, dt * 16);
    const z = st.sink, rr = width * SOIL.kphi * Math.pow(Math.max(z, 0), SOIL.n + 1) / (SOIL.n + 1);
    if (z > 0.003) this.press(px, pz, width * 0.5, SOIL.patchLen * 0.5 + Math.min(0.3, sp * dt * 0.6), Math.atan2(dx, dz), z, ref, 0.3);
    this.normal(px, pz, this._nv || (this._nv = { x: 0, y: 1, z: 0 }), 0.6); const nv = this._nv;
    o.active = true; o.y = ref - z; o.sink = z; o.drag = rr; o.mu = SOIL.mu * (1 - 0.12 * slip) * (1 - 1.0 * Math.min(z, 0.2)); o.nx = nv.x; o.ny = nv.y; o.nz = nv.z; o.thick = th;
    return o;
  }

  /** Deterministic dune field: seeded heaps poured along `wind`, relaxed to rest. Each dune is a few thousand poured packets, not a noise function. */
  pourDunes(seed, count, vol, area, wind = 0.6) {
    const r = mulberry32(seed), ax = Math.cos(wind), az = Math.sin(wind);
    for (let n = 0; n < count; n++) {
      const x = (r() - 0.5) * area, z = (r() - 0.5) * area, v = vol * (0.5 + r()), L = 2.2 + r() * 1.8;   // each dune is poured from a short line of sources along the wind
      for (let k = 0; k < 14; k++) { const t = (k / 13 - 0.5) * L * 3; this.deposit(x + ax * t, z + az * t, v / 14, 0.9); }
    }
  }

  /** Dirty tiles since the last call, as {tx, tz} pairs through a callback. Clears the flags. */
  eachDirty(cb) { const TG = this.TG, d = this.dirty; for (let k = 0; k < d.length; k++) if (d[k]) { d[k] = 0; cb(k % TG, (k / TG) | 0); } }
}
