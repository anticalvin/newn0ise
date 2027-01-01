// The land that belongs to a highway: a strip on either side of every fast road, and whatever its slip roads close in where nobody lives and no street runs.
// Nobody has a pool, a shed or a garden there. Returns (x, z) => true for such land, in metres from the tile's corner.
import { CLASSES, carriageWidth } from './roads.js';
const C = 4, FAST = /^(motorway|trunk)(_link)?$/;
export function highwayReserve(tile) {
  const T = tile.size || 1000, N = Math.ceil(T / C), m = new Uint8Array(N * N), open = r => r.p.length > 3 && !(r.tunnel && r.tunnel !== 'no'); let any = false;
  const band = (r, w, f) => { for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, dx = r.p[i + 2] / 10 - ax, dz = r.p[i + 3] / 10 - az, L2 = dx * dx + dz * dz || 1, lo = (a, d) => Math.max(0, Math.floor((Math.min(a, a + d) - w) / C)), hi = (a, d) => Math.min(N - 1, Math.floor((Math.max(a, a + d) + w) / C));
    for (let z = lo(az, dz); z <= hi(az, dz); z++) for (let x = lo(ax, dx); x <= hi(ax, dx); x++) { const px = (x + .5) * C - ax, pz = (z + .5) * C - az, t = Math.max(0, Math.min(1, (px * dx + pz * dz) / L2)); if (Math.hypot(px - dx * t, pz - dz * t) <= w) f(z * N + x); } } };
  const all = [...tile.roads || [], ...tile.near || []]; for (const r of all) if (FAST.test(r.c) && open(r)) { any = true; band(r, carriageWidth(r) / 2 + (/_link$/.test(r.c) ? 7 : 11), k => { m[k] = 1; }); }
  if (!any) return () => false;
  const lived = new Uint8Array(N * N); for (const b of tile.buildings || []) { let x = 0, z = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } x = Math.floor(x / n / 10 / C); z = Math.floor(z / n / 10 / C); if (x >= 0 && z >= 0 && x < N && z < N) lived[z * N + x] = 1; }
  for (const r of all) if (CLASSES[r.c]?.car && !FAST.test(r.c) && open(r) && !(r.bridge && r.bridge !== 'no')) band(r, C * .75, k => { lived[k] = 1; });
  const seen = new Uint8Array(N * N); for (let s = 0; s < N * N; s++) { if (m[s] || seen[s]) continue; const l = [s]; let home = false; seen[s] = 1; for (let i = 0; i < l.length; i++) { const k = l[i], x = k % N; home ||= !!lived[k]; for (const j of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N]) if (j >= 0 && j < N * N && !seen[j] && !m[j]) { seen[j] = 1; l.push(j); } } if (!home) for (const k of l) m[k] = 2; }
  return (x, z) => x >= 0 && z >= 0 && x < T && z < T && m[Math.floor(z / C) * N + Math.floor(x / C)] > 0;
}
