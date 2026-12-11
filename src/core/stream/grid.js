// Sector grid and the moving window (pure, no three.js). The world is cut into square sectors; every frame-ish the window is re-planned around SEVERAL foci (the camera, the
// player, and a point ahead of whichever is moving) and each sector is told what it should be: 'full' (real models), 'proxy' (cheap impostor only) or 'none' (unloaded).
// Hysteresis keeps a sector that is on a ring edge from loading and unloading every time you step over the line.
export const sectorKey = (sx, sz) => sx + ',' + sz;
export const parseKey = k => { const i = k.indexOf(','); return [+k.slice(0, i), +k.slice(i + 1)]; };
export class SectorGrid {
  constructor({ size = 64, bounds = null } = {}) { this.size = size; this.bounds = bounds; }   // bounds: [minX, minZ, maxX, maxZ] in metres, or null for an endless world
  at(x, z) { return [Math.floor(x / this.size), Math.floor(z / this.size)]; }
  centre(sx, sz) { return [(sx + 0.5) * this.size, (sz + 0.5) * this.size]; }
  inside(sx, sz) { const b = this.bounds; if (!b) return true; const s = this.size; return (sx + 1) * s > b[0] && sx * s < b[2] && (sz + 1) * s > b[1] && sz * s < b[3]; }
  // distance from a point to the sector's square (0 inside it)
  dist(sx, sz, x, z) { const s = this.size, dx = Math.max(sx * s - x, 0, x - (sx + 1) * s), dz = Math.max(sz * s - z, 0, z - (sz + 1) * s); return Math.hypot(dx, dz); }
}
// Profiles per hardware class: radii in metres. `full` is where real models live, `proxy` where only big structures exist as impostors, `pad` is the hysteresis.
export const PROFILES = {
  phone: { full: 110, proxy: 380, pad: 24, budgetMs: 2.0, maxFull: 14, maxProxy: 60, fade: 0.45 },
  laptop: { full: 170, proxy: 600, pad: 32, budgetMs: 3.5, maxFull: 30, maxProxy: 120, fade: 0.55 },
  eager: { full: 1e7, proxy: 1e7, pad: 0, budgetMs: 1e7, maxFull: 1e6, maxProxy: 1e6, fade: 0.0001 },   // the naive loader the benchmark compares against: build everything, never unload
  desktop: { full: 260, proxy: 900, pad: 48, budgetMs: 5.0, maxFull: 60, maxProxy: 220, fade: 0.65 },
};
export function pickProfile({ mobile = false, memGB = 8, cores = 8 } = {}) { return mobile || memGB <= 4 || cores <= 4 ? PROFILES.phone : memGB <= 8 && cores <= 8 ? PROFILES.laptop : PROFILES.desktop; }
// foci: [{x, z, vx?, vz?, radiusScale?}]. A focus that moves also asks for a point `lookT` seconds ahead, with a slightly smaller radius, so travel direction loads first.
export function planWindow(grid, foci, prof, prev = null, lookT = 2.5) {
  const pts = []; for (const f of foci) { pts.push({ x: f.x, z: f.z, k: f.radiusScale ?? 1, pri: 0 }); const sp = Math.hypot(f.vx || 0, f.vz || 0); if (sp > 4) pts.push({ x: f.x + f.vx * lookT, z: f.z + f.vz * lookT, k: 0.8, pri: -1 }); }
  const reach = Math.max(prof.proxy, prof.full) + prof.pad, plan = new Map();
  const consider = (sx, sz) => {
    if (!grid.inside(sx, sz)) return; const key = sectorKey(sx, sz); if (plan.has(key)) return;
    let d = Infinity, bonus = 0; for (const p of pts) { const dd = grid.dist(sx, sz, p.x, p.z) / p.k; if (dd < d) { d = dd; bonus = p.pri; } }
    const was = prev && prev.get(key), wasFull = was && was.want === 'full', wasProxy = was && (was.want === 'proxy' || wasFull);
    const fullR = prof.full + (wasFull ? prof.pad : 0), proxyR = prof.proxy + (wasProxy ? prof.pad : 0);
    const want = d <= fullR ? 'full' : d <= proxyR ? 'proxy' : 'none';
    plan.set(key, { sx, sz, want, d, prio: d + bonus * 40 });
  };
  const s = grid.size, r = Math.ceil(reach / s) + 1;
  for (const p of pts) {
    let [cx, cz] = grid.at(p.x, p.z), x0 = cx - r, x1 = cx + r, z0 = cz - r, z1 = cz + r; const b = grid.bounds; if (b) { x0 = Math.max(x0, Math.floor(b[0] / s)); x1 = Math.min(x1, Math.ceil(b[2] / s) - 1); z0 = Math.max(z0, Math.floor(b[1] / s)); z1 = Math.min(z1, Math.ceil(b[3] / s) - 1); }
    for (let sz = z0; sz <= z1; sz++) for (let sx = x0; sx <= x1; sx++) consider(sx, sz);
  }
  return plan;
}
// Caps the number of full / proxy sectors: the farthest over the cap are demoted one step. Returns the same Map.
export function capPlan(plan, prof) {
  const list = [...plan.values()].sort((a, b) => a.d - b.d); let full = 0, proxy = 0;
  for (const s of list) {
    if (s.want === 'full') { if (full >= prof.maxFull) s.want = 'proxy'; else { full++; continue; } }
    if (s.want === 'proxy') { if (proxy >= prof.maxProxy) s.want = 'none'; else proxy++; }
  }
  return plan;
}
