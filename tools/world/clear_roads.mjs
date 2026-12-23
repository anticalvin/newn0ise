// Keep every street open: where a mapped building stands across a drivable road, cut the road's width out of the footprint; where its roof reaches into a flyover, lower the roof or cut it too. Walls that lean into a lane are moved back behind the kerb.
// Only streets, main roads and highways count. Tunnels, covered passages and service lanes are left alone: those do run through and under buildings.
//   node tools/world/clear_roads.mjs [--region X] [--check]     run after bake_decks.mjs (it needs the deck heights). A cut building carries cut:1; running it again changes nothing.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { carriageWidth, deckVerts } from '../../projects/templates/open-world/roads.js';
import { HeightField } from '../../projects/templates/open-world/terrain.js';
const STREET = /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street)/, SIDE = 1.4, HEAD = 1.4;
export const area = p => { let a = 0; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) a += p[2 * j] * p[2 * i + 1] - p[2 * i] * p[2 * j + 1]; return Math.abs(a / 2); };
export const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) if ((p[2 * i + 1] > z) !== (p[2 * j + 1] > z) && x < (p[2 * j] - p[2 * i]) * (z - p[2 * i + 1]) / (p[2 * j + 1] - p[2 * i + 1]) + p[2 * i]) c = !c; return c; };
/* the part of p on the side of a line where (point - a) . n >= off */
export function half(p, ax, az, nx, nz, off) { const out = [], n = p.length / 2, d = i => (p[2 * i] - ax) * nx + (p[2 * i + 1] - az) * nz - off; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = d(i), b = d(j); if (a >= 0) out.push(p[2 * i], p[2 * i + 1]); if ((a >= 0) !== (b >= 0)) { const u = a / (a - b); out.push(Math.round(p[2 * i] + (p[2 * j] - p[2 * i]) * u), Math.round(p[2 * i + 1] + (p[2 * j + 1] - p[2 * i + 1]) * u)); } } return out; }
/* where a road runs through a footprint: straight strips [ax, az, bx, bz] in decimetres, one if the run is nearly straight, else one per segment; with the middle of each run */
export function runs(road, p) {
  const out = []; let cur = null; const q = road.p, end = () => { if (cur && cur.L > 4) out.push(cur); cur = null; };
  for (let i = 0; i + 3 < q.length; i += 2) { const L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), k = Math.max(1, Math.ceil(L / 5)); for (let j = 0; j < k; j++) { const u = (j + .5) / k, x = q[i] + (q[i + 2] - q[i]) * u, z = q[i + 1] + (q[i + 3] - q[i + 1]) * u; if (inside(p, x, z)) { cur ||= { pts: [], L: 0 }; cur.pts.push([x, z, i, u]); cur.L += L / k; } else end(); } } end(); return out;
}
const strips = (run, q) => { const a = run.pts[0], b = run.pts.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const off = Math.max(...run.pts.map(p => Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L)); if (L > 1 && off < 12) return [[a[0], a[1], b[0], b[1]]]; return [...new Set(run.pts.map(p => p[2]))].map(i => [q[i], q[i + 1], q[i + 2], q[i + 3]]); };
/* cut the strips out of a building: the pieces worth keeping, largest first */
export function cut(b, list) {
  let P = [{ p: b.p, parts: b.parts }]; for (const [ax, az, bx, bz, hw] of list) { const L = Math.hypot(bx - ax, bz - az); if (L < .5) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L; P = P.flatMap(q => [1, -1].map(s => ({ p: half(q.p, ax, az, nx * s, nz * s, hw), parts: q.parts?.map(r => ({ ...r, p: half(r.p, ax, az, nx * s, nz * s, hw) })).filter(r => r.p.length >= 6 && area(r.p) > 600) }))).filter(q => q.p.length >= 6 && area(q.p) > 1800); }
  return P.sort((u, v) => area(v.p) - area(u.p)).map((q, i) => { const o = { ...b, p: q.p, cut: 1 }; delete o.parts; if (q.parts?.length) o.parts = q.parts; if (i) { o.id = -(b.id * 8 + i); delete o.n; delete o.shop; } return o; });
}
/* move every corner that stands in a lane straight back until it is behind the kerb. segs: [ax, az, bx, bz, half width] in decimetres. Returns the new outline, or null if nothing had to move. */
export function pushBack(p, segs, slack = 3, clear = 5) {
  let q = null; for (let pass = 0; pass < 3; pass++) { let moved = false; for (let i = 0; i < p.length; i += 2) for (const [ax, az, bx, bz, w] of segs) { const P = q || p, dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((P[i] - ax) * dx + (P[i + 1] - az) * dz) / (dx * dx + dz * dz || 1))), ex = P[i] - ax - dx * u, ez = P[i + 1] - az - dz * u, d = Math.hypot(ex, ez); if (d > w - slack || d < .5) continue; q ||= [...p]; q[i] = Math.round(P[i] + ex / d * (w + clear - d)); q[i + 1] = Math.round(P[i + 1] + ez / d * (w + clear - d)); moved = true; } if (!moved) break; } return q;
}
export function clearTile(t) {
  const hf = new HeightField(t), size = t.size * 250 || 1000, H = (x, z) => hf.at(Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, z))), R = (t.roads || []).filter(r => STREET.test(r.c) && !r.tunnel && !r.covered).map(r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.p.length; i += 2) { a = Math.min(a, r.p[i]); c = Math.max(c, r.p[i]); b = Math.min(b, r.p[i + 1]); d = Math.max(d, r.p[i + 1]); } return { r, a, b, c, d }; }), S = { cut: 0, lowered: 0, gone: 0, back: 0 }, out = []; void size;
  for (const b of t.buildings || []) {
    let a = 1e9, z0 = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < b.p.length; i += 2) { a = Math.min(a, b.p[i]); c = Math.max(c, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); d = Math.max(d, b.p[i + 1]); } const list = []; let roof = Infinity, base = null;
    for (const q of R) { if (q.c < a || q.a > c || q.d < z0 || q.b > d) continue; for (const run of runs(q.r, b.p)) {
      if (q.r.deck || (q.r.bridge && q.r.bridge !== 'no')) { const ys = deckVerts(q.r); if (!ys) continue; base ??= Math.min(...Array.from({ length: b.p.length / 2 }, (_, i) => H(b.p[2 * i] / 10, b.p[2 * i + 1] / 10))); const low = Math.min(...run.pts.map(p => ys[p[2] / 2] + (ys[p[2] / 2 + 1] - ys[p[2] / 2]) * p[3])), room = low - HEAD - base, ground = Math.min(...run.pts.map(p => ys[p[2] / 2] + (ys[p[2] / 2 + 1] - ys[p[2] / 2]) * p[3] - H(p[0] / 10, p[1] / 10))); if (b.h <= room) continue; if (ground > 4 && room >= 3 && b.h <= 10 && !b.parts) { roof = Math.min(roof, room); continue; } }
      else if (b.mh >= 4.5) continue;
      for (const s of strips(run, q.r.p)) list.push([...s, (carriageWidth(q.r) / 2 + SIDE) * 10]); } }
    if (!list.length && roof === Infinity) { out.push(b); continue; } const o = roof < b.h ? { ...b, h: Math.floor(roof * 10) / 10, cut: 1 } : b; if (o !== b) S.lowered++; if (!list.length) { out.push(o); continue; } const P = cut(o, list); if (P.length) S.cut++; else S.gone++; out.push(...P);
  }
  // walls that lean into a lane without crossing it: the drawn street is wider than the gap that was mapped
  const cells = new Map(); for (const { r } of R) { if (r.deck || (r.bridge && r.bridge !== 'no')) continue; const w = carriageWidth(r) * 5; for (let i = 0; i + 3 < r.p.length; i += 2) { const g = [r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3], w]; for (let x = Math.floor((Math.min(g[0], g[2]) - w) / 500); x <= Math.floor((Math.max(g[0], g[2]) + w) / 500); x++) for (let z = Math.floor((Math.min(g[1], g[3]) - w) / 500); z <= Math.floor((Math.max(g[1], g[3]) + w) / 500); z++) { const k = x + ',' + z; (cells.get(k) || cells.set(k, []).get(k)).push(g); } } }
  const kept = []; for (const b of out) { const near = new Set(); for (let i = 0; i < b.p.length; i += 2) for (const g of cells.get(Math.floor(b.p[i] / 500) + ',' + Math.floor(b.p[i + 1] / 500)) || []) near.add(g); const p = near.size && b.mh !== undefined && b.mh >= 4.5 ? null : near.size ? pushBack(b.p, [...near]) : null; if (!p) { kept.push(b); continue; } if (area(p) < 1000 || area(p) < area(b.p) * .3) { S.gone++; continue; } S.back++; kept.push({ ...b, p, cut: 1, ...(b.parts ? { parts: b.parts.map(q => ({ ...q, p: pushBack(q.p, [...near]) || q.p })) } : {}) }); }
  if (S.cut + S.lowered + S.gone + S.back) t.buildings = kept; return S;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), mp = path.join(root, 'data/world/za/manifest.json'), man = JSON.parse(fs.readFileSync(mp)), check = process.argv.includes('--check'), i = process.argv.indexOf('--region'); let left = 0;
  for (const region of i < 0 ? ['capetown', 'durban', 'johannesburg'] : [process.argv[i + 1]]) { const T = { cut: 0, lowered: 0, gone: 0, back: 0 }; for (const e of Object.values(man.regions[region].tiles)) { const f = path.join(root, 'data/world/za', e.file), t = JSON.parse(fs.readFileSync(f)), S = clearTile(t); if (!(S.cut + S.lowered + S.gone + S.back)) continue; for (const k in S) T[k] += S[k]; if (check) continue; const b = Buffer.from(JSON.stringify(t)); fs.writeFileSync(f, b); e.bytes = b.length; e.sha256 = crypto.createHash('sha256').update(b).digest('hex'); } left += T.cut + T.lowered + T.gone + T.back; console.log(region, JSON.stringify(T)); }
  if (check) process.exit(left ? 1 : 0); fs.writeFileSync(mp, JSON.stringify(man, null, 1));
}
