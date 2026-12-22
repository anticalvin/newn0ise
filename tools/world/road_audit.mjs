// What a driver would call broken, counted over a whole region (no browser):
//   clearance  a bridge or deck passing over another road with less than 4.8 m of air (a truck would not fit, and from the street it looks like a slab on your head)
//   step       a height jump where a deck meets the road it continues into (>25 cm: a wall or a ledge for the wheels)
//   steep      deck grade over 12 %
//   stub       a drivable road that simply ends: no other road, not the edge of the mapped area, and how it ends (houses, turning circle, nothing)
// Usage: node tools/world/road_audit.mjs --region capetown [--json] [--list 20]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HeightField } from '../../projects/templates/open-world/terrain.js';
import { carveRoads, CLASSES, resample, carriageWidth } from '../../projects/templates/open-world/roads.js';

export function loadRegion(root, region) {
  const dir = path.join(root, 'data/world/za', region), tiles = new Map();
  for (const f of fs.readdirSync(dir)) {
    const m = /^t_(-?\d+)_(-?\d+)\.json$/.exec(f); if (!m) continue;
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), tx = +m[1], tz = +m[2], hf = new HeightField(data); if (!hf.baked) carveRoads(hf, data);
    tiles.set(tx + '_' + tz, { tx, tz, ox: tx * 1000, oz: tz * 1000, data, hf, file: path.join(dir, f) });
  }
  return tiles;
}
export const isBridge = r => !!(r.bridge && r.bridge !== 'no'), isTunnel = r => r.tunnel === 'yes' || r.tunnel === 'building_passage';
/** Heights a road piece is drawn at, the same way roadGeometries does it. */
export function profile(r, hf) {
  const cls = CLASSES[r.c], pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]);
  const sub = resample(pts, r.deck || !cls.car ? 5 : 3); if (sub.length < 2) return null;
  if (r.deck?.length === sub.length) return { sub, ys: r.deck.map(v => v / 100 + 0.03), deck: true };
  const g = sub.map(p => hf.at(p[0], p[1])); if (!isBridge(r)) return { sub, ys: g.map(v => v + 0.03), deck: false };
  const n = sub.length - 1, ys = sub.map((_, i) => Math.max(g[0] + (g[n] - g[0]) * i / n + 0.4, g[i] + 0.3)); for (let i = 1; i <= n; i++) ys[i] = Math.max(ys[i], ys[i - 1] - 0.5);
  return { sub, ys, deck: true };
}
export function audit(tiles) {
  const cells = new Map(), C = 20, ends = new Map(), segs = [], out = { clearance: [], step: [], steep: [], stub: [], km: 0, deckKm: 0, unbaked: 0 };
  const xs = [...tiles.values()].map(t => t.tx), zs = [...tiles.values()].map(t => t.tz), has = (x, z) => tiles.has(Math.floor(x / 1000) + '_' + Math.floor(z / 1000));
  for (const t of tiles.values()) for (const r of t.data.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || isTunnel(r)) continue; const pr = profile(r, t.hf); if (!pr) continue;
    if (isBridge(r) && !r.deck) out.unbaked++;
    const hw = carriageWidth(r) / 2, n = pr.sub.length;
    for (let i = 0; i < n; i++) {
      const x = pr.sub[i][0] + t.ox, z = pr.sub[i][1] + t.oz, k = Math.round(x * 10) + ',' + Math.round(z * 10);
      if (i === 0 || i === n - 1 || r.p.length > 4) (ends.get(k) || ends.set(k, []).get(k)).push({ r, y: pr.ys[i], deck: pr.deck, end: i === 0 || i === n - 1, x, z });
      if (!i) continue; const ax = pr.sub[i - 1][0] + t.ox, az = pr.sub[i - 1][1] + t.oz, L = Math.hypot(x - ax, z - az); if (L < 0.01) continue;
      const s = { ax, az, bx: x, bz: z, ya: pr.ys[i - 1], yb: pr.ys[i], hw, r, deck: pr.deck }; out.km += L / 1000; if (pr.deck) { out.deckKm += L / 1000; const g = Math.abs(s.yb - s.ya) / L; if (g > 0.12 && L > 1.5) out.steep.push({ x, z, v: g, name: r.name || r.ref || r.c, id: r.id }); }
      segs.push(s); for (let cx = Math.floor(Math.min(ax, x) / C); cx <= Math.floor(Math.max(ax, x) / C); cx++) for (let cz = Math.floor(Math.min(az, z) / C); cz <= Math.floor(Math.max(az, z) / C); cz++) { const q = cx * 100003 + cz; (cells.get(q) || cells.set(q, []).get(q)).push(s); }
    }
  }
  // crossings: centre lines that cross in plan without sharing a vertex
  const seen = new Set(); let crossings = 0;
  for (const s of segs) { if (!s.deck) continue; for (const o of cells.get(Math.floor((s.ax + s.bx) / 2 / C) * 100003 + Math.floor((s.az + s.bz) / 2 / C)) || []) {
    if (o === s || o.r.id === s.r.id) continue; const rx = s.bx - s.ax, rz = s.bz - s.az, qx = o.bx - o.ax, qz = o.bz - o.az, det = rx * qz - rz * qx; if (Math.abs(det) < 1e-3) continue;
    const t = ((o.ax - s.ax) * qz - (o.az - s.az) * qx) / det, u = ((o.ax - s.ax) * rz - (o.az - s.az) * rx) / det; if (t <= 0.02 || t >= 0.98 || u <= 0.02 || u >= 0.98) continue;
    const key = [s.r.id, o.r.id].sort().join('|') + '|' + Math.round((s.ax + rx * t) / 12); if (seen.has(key)) continue; seen.add(key); crossings++;
    const dy = Math.abs(s.ya + (s.yb - s.ya) * t - (o.ya + (o.yb - o.ya) * u)); if (dy < 4.8) out.clearance.push({ x: s.ax + rx * t, z: s.az + rz * t, v: dy, name: (s.r.name || s.r.ref || s.r.c) + ' over ' + (o.r.name || o.r.ref || o.r.c), id: s.r.id });
  } }
  out.crossings = crossings;
  for (const [, l] of ends) { if (l.length < 2 || !l.some(e => e.deck)) continue; const ys = l.map(e => e.y), d = Math.max(...ys) - Math.min(...ys); if (d > 0.25) out.step.push({ x: l[0].x, z: l[0].z, v: d, name: l[0].r.name || l[0].r.ref || l[0].r.c, id: l[0].r.id }); }
  for (const [, l] of ends) {
    if (l.length !== 1 || !l[0].end) continue; const e = l[0]; if (![[-12, 0], [12, 0], [0, -12], [0, 12]].every(([a, b]) => has(e.x + a, e.z + b))) continue;
    out.stub.push({ x: e.x, z: e.z, v: CLASSES[e.r.c].w, c: e.r.c, name: e.r.name || e.r.ref || e.r.c, id: e.r.id });
  }
  void xs; void zs; return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  for (const region of (arg('--region') || 'capetown,johannesburg,durban').split(',')) {
    const a = audit(loadRegion(root, region)), by = {}; for (const s of a.stub) by[s.c] = (by[s.c] || 0) + 1;
    console.log(`${region}: ${a.km.toFixed(0)} km drivable, ${a.deckKm.toFixed(1)} km on decks, ${a.unbaked} bridges without a baked deck\n  crossings ${a.crossings}, too low ${a.clearance.length} (under 2 m: ${a.clearance.filter(c => c.v < 2).length})\n  steps over 25 cm ${a.step.length} (over 1 m: ${a.step.filter(c => c.v > 1).length})\n  steep deck pieces ${a.steep.length}\n  dead ends ${a.stub.length} ${JSON.stringify(by)}`);
    const n = +(arg('--list') || 0); for (const k of ['clearance', 'step', 'stub']) for (const e of a[k].sort((p, q) => (k === 'clearance' ? p.v - q.v : q.v - p.v)).slice(0, n)) console.log('   ', k, e.v.toFixed(2), e.name, Math.round(e.x), Math.round(e.z), e.id);
    if (process.argv.includes('--check')) { const bad = []; if (a.unbaked) bad.push(a.unbaked + ' bridges without a deck'); if (a.clearance.length > 8) bad.push(a.clearance.length + ' low crossings'); if (a.step.some(e => e.v > 1)) bad.push('a step over 1 m'); if (bad.length) { console.log('  FAIL', bad.join(', ')); process.exitCode = 1; } else console.log('  ok'); }
  }
}
