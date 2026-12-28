// Petrol stations put together from what is mapped: the real canopy outline, the building beside it as the shop, and pump islands only where the mapped
// lanes leave room. Nothing is levelled: every part stands on the ground under it. Where the map has a pump and nothing else, a canopy and a small shop are
// added beside the road, only on open ground (records marked `made`). Worked out when a tile loads and never saved. Pure: no three.js, node tests it.
import { roadIndex } from './roads.js';
import { stationBusinessLabels } from './business-display.js';

const inRing = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i] / 10, zi = p[i + 1] / 10, xj = p[j] / 10, zj = p[j + 1] / 10; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const areaOf = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a) / 200; };
/* the smallest box round a ring (decimetres in, metres out): centre, half sizes hx >= hz, and the yaw whose local x is the long side */
export function ringBox(p) {
  let best = null; const n = p.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = Math.atan2(p[j * 2 + 1] - p[i * 2 + 1], p[j * 2] - p[i * 2]), c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let k = 0; k < n; k++) { const u = (p[k * 2] * c + p[k * 2 + 1] * s) / 10, v = (p[k * 2 + 1] * c - p[k * 2] * s) / 10; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A - .01) best = { A, a, u: (u0 + u1) / 2, v: (v0 + v1) / 2, hu: (u1 - u0) / 2, hv: (v1 - v0) / 2 }; }
  const c = Math.cos(best.a), s = Math.sin(best.a), long = best.hu >= best.hv;
  return { x: best.u * c - best.v * s, z: best.u * s + best.v * c, hx: long ? best.hu : best.hv, hz: long ? best.hv : best.hu, yaw: -(long ? best.a : best.a + Math.PI / 2) };
}
/* local (lx, lz) of a site to tile metres */
export const spot = (q, lx, lz) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.x + lx * c + lz * s, q.z - lx * s + lz * c]; };
export const ringOf = q => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => spot(q, a * q.hx, b * q.hz).map(v => Math.round(v * 10)));
const SHOP = /^(yes|retail|shop|commercial|kiosk|service|supermarket|undefined)$/;

/* rows of pumps under a canopy: islands stand across it (or along it when it is narrow), wherever no mapped lane runs */
export function islands(q, blocked) {
  let best = [];
  for (const across of [true, false]) {
    const len = Math.min(4.8, (across ? q.hz : q.hx) * 2 - 1.6), span = (across ? q.hx : q.hz) - 1.1, step = across ? 6.6 : 7; if (len < 2.6 || span < 0) continue;
    for (let ph = 0; ph < step; ph += .55) { const row = [];
      for (let u = -span + ph; u <= span + .01; u += step) for (const v of across || q.hx < 8 ? [0] : [-q.hx / 2, q.hx / 2]) { const l = across ? [u, v] : [v, u]; let ok = true; for (let k = -1; k <= 1.01 && ok; k += .5) for (const e of [-.6, .6]) { const [x, z] = spot(q, l[0] + (across ? e : k * len / 2), l[1] + (across ? k * len / 2 : e)); if (blocked(x, z)) { ok = false; break; } } if (ok) row.push({ x: l[0], z: l[1], len, across }); }
      const mid = r => Math.abs(r.reduce((a, b) => a + b.x + b.z, 0)); if (row.length > best.length || row.length && row.length === best.length && mid(row) < mid(best) - .01) best = row; }
    if (best.length > 1) break;
  }
  return best;
}

export function assembleStations(data, H, skip = () => false, nameResolver) {
  const fuel = (data.pois || []).filter(p => p.k === 'amenity:fuel'); if (!fuel.length) return { data, sites: [] };
  const T = data.size, ix = roadIndex(data, H), sites = [], gone = new Set(), swap = new Map(), more = [], pois = [];
  const boxes = data.buildings.map(b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } return { b, x0: x0 / 10, x1: x1 / 10, z0: z0 / 10, z1: z1 / 10 }; });
  const near = (x, z, r) => boxes.filter(q => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r);
  const hits = (q, pad, list) => { const nx = Math.ceil((q.hx + pad) / 1.5), nz = Math.ceil((q.hz + pad) / 1.5); for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) { const [x, z] = spot(q, i / nx * (q.hx + pad), j / nz * (q.hz + pad)); if (x < 3 || z < 3 || x > T - 3 || z > T - 3 || ix.cover(x, z, .9)) return true; for (const c of list) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && inRing(x, z, c.b.p)) return true; } return false; };
  const flat = (q, most) => { let lo = 1e9, hi = -1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [x, z] = spot(q, a * q.hx, b * q.hz), h = H(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo <= most && lo > .6; };
  const overlap = (q, l) => l.some(o => Math.hypot(o.x - q.x, o.z - q.z) < Math.min(o.hx + q.hz, o.hz + q.hx) + 1.5);
  const roadBy = (x, z) => { let best = null; for (const r of data.roads) { if (!/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street)/.test(r.c) || r.deck || r.tunnel === 'yes') continue; for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, dx = r.p[i + 2] / 10 - ax, dz = r.p[i + 3] / 10 - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < 90 && (!best || d < best.d)) best = { d, x: ax + dx * t, z: az + dz * t, a: Math.atan2(dz, dx) }; } } return best; };
  for (const poi of fuel) {
    const px = poi.x / 10, pz = poi.z / 10; if (sites.some(s => Math.hypot(s.x - px, s.z - pz) < 26)) continue;   // two pumps mapped at one garage
    const by = near(px, pz, 60), road = roadBy(px, pz); let q = null, made = false;
    const roof = by.filter(c => c.b.k === 'roof' && !skip(c.b)).map(c => ({ c, q: ringBox(c.b.p), a: areaOf(c.b.p) })).filter(r => r.a > 24 && r.a < 1400 && r.q.hx > 2.5 && (inRing(px, pz, r.c.b.p) || Math.hypot(r.q.x - px, r.q.z - pz) < 22)).sort((a, b) => Math.hypot(a.q.x - px, a.q.z - pz) - Math.hypot(b.q.x - px, b.q.z - pz))[0];
    if (roof) { q = { ...roof.q, top: Math.max(4.7, Math.min(6.4, roof.c.b.h || 5)), of: roof.c.b.id }; gone.add(roof.c.b.id); }
    else if (road) { made = true; const yaw = -road.a, sd = Math.sign(-(px - road.x) * Math.sin(road.a) + (pz - road.z) * Math.cos(road.a)) || 1;   // beside the road, on the side it is mapped
      find: for (const s of [sd, -sd]) for (const off of [15, 18, 22, 27, 33]) for (const sl of [0, 9, -9, 18, -18, 28, -28]) { const c = { x: road.x - Math.sin(road.a) * s * off + Math.cos(road.a) * sl, z: road.z + Math.cos(road.a) * s * off + Math.sin(road.a) * sl, hx: 7.5, hz: 4.6, yaw, top: 5 }; if (!hits(c, 2.5, by) && flat(c, 1.6)) { q = c; break find; } } }
    if (!q) continue;
    const cap = by.filter(c => c.b.id !== q.of), {brand, label}=stationBusinessLabels(poi,null,nameResolver);
    const site = { id: poi.id, name: brand || 'the petrol station', made, ...q, islands: islands(q, (x, z) => ix.cover(x, z, .55)), shop: null };
    // the shop: the closest suitable mapped building, else a small one of our own on open ground with its door towards the pumps
    const real = cap.filter(c => c.b.k !== 'roof' && !c.b.parts?.length && !skip(c.b) && SHOP.test(String(c.b.k)) && (c.b.h || 4) < 9).map(c => ({ c, q: ringBox(c.b.p), a: areaOf(c.b.p) })).filter(r => r.a >= 60 && r.a < 700 && r.q.hz > 2.9).map(r => ({ ...r, d: Math.hypot(r.q.x - q.x, r.q.z - q.z) - r.q.hz - q.hz })).filter(r => r.d < 24 && !sites.some(s => s.shop?.id === r.c.b.id)).sort((a, b) => a.d - b.d)[0];
    if (real) { const b = real.c.b, own = (data.pois || []).some(p => p !== poi && p.n && /^(shop:|amenity:(cafe|fast_food|restaurant))/.test(p.k) && inRing(p.x / 10, p.z / 10, b.p)); swap.set(b.id, { ...b, shop: b.shop || 'convenience', n: b.n || label, station: poi.id }); site.shop = { id: b.id, ...real.q }; if (!own) pois.push({ id: -poi.id, k: 'shop:convenience', n: stationBusinessLabels(poi,b,nameResolver).label, x: Math.round(real.q.x * 10), z: Math.round(real.q.z * 10) }); }
    else { const away = road ? Math.sign((q.x - road.x) * Math.sin(q.yaw) + (q.z - road.z) * Math.cos(q.yaw)) || 1 : 1;
      place: for (const gap of [7.5, 10, 13]) for (const [ax, az] of [[0, away], [1, 0], [-1, 0], [0, -away]]) for (const sl of [0, 5, -5, 10, -10]) for (const [hx, hz] of [[7, 4.4], [5.6, 4]]) { const [x, z] = ax ? spot(q, ax * (q.hx + gap + hz), sl) : spot(q, sl, az * (q.hz + gap + hz)), s = { x, z, hx, hz, yaw: ax ? q.yaw + Math.PI / 2 : q.yaw }; if (hits(s, 1.2, cap) || !flat(s, 1.5) || overlap(s, sites) || overlap(s, sites.map(o => o.shop).filter(Boolean))) continue;
        const id = -Math.abs(poi.id) * 2 - 1; more.push({ id, k: 'retail', shop: 'convenience', n: label, h: 4.2, hs: 'made', col: '#e9e5da', p: ringOf(s), made: true, station: poi.id }); pois.push({ id: -poi.id, k: 'shop:convenience', n: label, x: Math.round(x * 10), z: Math.round(z * 10) }); site.shop = { id, ...s, made: true }; break place; } }
    // the price board: on the road side, off every lane
    if (road) { const w = Math.atan2(road.x - q.x, road.z - q.z); for (const r of [road.d + 40]) for (let k = 1; k < 12; k++) { const x = road.x - Math.sin(w) * k * 1.2 + Math.cos(w) * (q.hx + 3), z = road.z - Math.cos(w) * k * 1.2 - Math.sin(w) * (q.hx + 3); if (r && x > 2 && z > 2 && x < T - 2 && z < T - 2 && !ix.cover(x, z, 1.9) && !cap.some(c => inRing(x, z, c.b.p))) { site.board = { x, z, yaw: -road.a + Math.PI / 2 }; break; } } }
    sites.push(site);
  }
  if (!sites.length) return { data, sites };
  // hard standing under the canopy, round the shop, and between the two
  const hard = { bands: [...(data.hard?.bands || [])], polys: [...(data.hard?.polys || [])] };
  for (const s of sites) { hard.polys.push(ringOf({ ...s, hx: s.hx + 5, hz: s.hz + 5 }).map(v => v / 10)); if (s.shop) { hard.polys.push(ringOf({ ...s.shop, hx: s.shop.hx + 2.4, hz: s.shop.hz + 2.4 }).map(v => v / 10)); hard.bands.push({ p: [[s.x, s.z], [s.shop.x, s.shop.z]], w: Math.min(s.shop.hx, 6) }); } }
  return { sites, data: { ...data, hard, pois: [...data.pois, ...pois], buildings: [...data.buildings.filter(b => !gone.has(b.id)).map(b => swap.get(b.id) || b), ...more] } };
}
