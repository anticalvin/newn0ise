// Road graph + procedural road meshes from OSM centrelines. The graph is vertex level: every OSM vertex is a node, keyed by its exact decimetre position,
// so tile pieces cut at a tile edge share their end node and the network is continuous across tiles. Lane layouts are inferred unless OSM maps them.
import * as THREE from 'three';
import { crossings, zones, layCrossings } from './junctions.js';
import { HeightField } from './terrain.js';

export const CLASSES = {
  motorway: { w: 14, speed: 30, col: 0x605d58, car: 1 }, trunk: { w: 12, speed: 24, col: 0x63605b, car: 1 }, primary: { w: 11, speed: 19, col: 0x66635d, car: 1 },
  secondary: { w: 9, speed: 16, col: 0x686560, car: 1 }, tertiary: { w: 8, speed: 14, col: 0x6b6760, car: 1 }, unclassified: { w: 6.5, speed: 12, col: 0x6e6a62, car: 1 },
  residential: { w: 6, speed: 10, col: 0x706b63, car: 1 }, living_street: { w: 5, speed: 6, col: 0x726e66, car: 1 }, service: { w: 4, speed: 6, col: 0x746f66, car: 1 },
  motorway_link: { w: 6, speed: 18, col: 0x605d58, car: 1 }, trunk_link: { w: 6, speed: 16, col: 0x63605b, car: 1 }, primary_link: { w: 6, speed: 14, col: 0x66635d, car: 1 }, secondary_link: { w: 6, speed: 12, col: 0x686560, car: 1 }, tertiary_link: { w: 6, speed: 12, col: 0x6b6760, car: 1 },
  pedestrian: { w: 4, speed: 1.5, col: 0x8d887d, car: 0 }, footway: { w: 2, speed: 1.5, col: 0x8d887d, car: 0 }, path: { w: 1.6, speed: 1.5, col: 0x7d7566, car: 0 }, cycleway: { w: 2.4, speed: 4, col: 0x7a6f66, car: 0 }, steps: { w: 2, speed: 1, col: 0x8d887d, car: 0 }, track: { w: 3, speed: 5, col: 0x7d7152, car: 1 }
};
export const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link']);
const SIDEWALK = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street']);

export const direction=r=>r.oneway==='-1' ? -1 : r.oneway==='yes'||(r.oneway!=='no'&&/^motorway/.test(r.c)) ? 1 : 0;
export function laneInfo(r) {
  const cls = CLASSES[r.c] || CLASSES.residential, oneway = !!direction(r);
  const mapped = r.lanes != null && /^\d+$/.test(String(r.lanes));
  if (!cls.car) return { lanes: 0, source: 'n/a', oneway: false, speed: cls.speed, speedSource: 'inferred', sidewalk: 'none' };
  const lanes = mapped ? +r.lanes : oneway ? (cls.w >= 9 ? 2 : 1) : (cls.w >= 8 ? 4 : 2);
  return { lanes, source: mapped ? 'mapped' : 'inferred', oneway, speed: r.maxspeed && parseFloat(r.maxspeed) ? parseFloat(r.maxspeed) / 3.6 : cls.speed, speedSource: r.maxspeed ? 'mapped' : 'inferred', sidewalk: ['none','no','separate'].includes(r.sidewalk)?'none':r.sidewalk ? 'mapped' : SIDEWALK.has(r.c) && r.c !== 'living_street' ? 'inferred' : 'none' };
}

const key = (gx, gz) => gx + ',' + gz;
/* Curves are drawn with a point every metre or so. A driver needs far fewer: a point goes when the line without it stays within a hand's breadth, unless another street meets there or it is at the edge of the tile. */
const meetings = tile => { const seen = new Set(), out = new Set(); for (const r of [...tile.roads, ...tile.near || []]) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1]; if (seen.has(k)) out.add(k); else seen.add(k); } return out; };
function spare(p, a, i, size = 1000) {
  const x = p[i], z = p[i + 1], T = size * 10; if (x < 30 || z < 30 || x > T - 30 || z > T - 30) return false; const b = i + 2, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], L = Math.hypot(dx, dz); if (L > 75 || L < 1) return false;
  for (let k = a + 2; k < b; k += 2) if (Math.abs((p[k] - p[a]) * dz - (p[k + 1] - p[a + 1]) * dx) / L > 2.6) return false; return true;
}
export class RoadGraph {
  constructor() { this.nodes = new Map(); this.byTile = new Map(); this.cells = new Map(); this.closed = new Set(); }
  /* tile: parsed tile json, ox/oz: tile origin in region metres. Edges are indexed in 64 m cells for nearest queries. */
  addTile(tk, tile, ox, oz) {
    const edges = []; let met = null;
    for (const r of tile.roads) {
      const cls = CLASSES[r.c]; if (!cls) continue;
      let prev = null, last = 0; const fine = cls.car && r.p.length > 8;
      for (let i = 0; i < r.p.length; i += 2) {
        if (fine && i && i < r.p.length - 2 && !(met ||= meetings(tile)).has(r.p[i] + ',' + r.p[i + 1]) && spare(r.p, last, i, tile.size)) continue; last = i;
        const gx = Math.round(ox * 10 + r.p[i]), gz = Math.round(oz * 10 + r.p[i + 1]), k = key(gx, gz);
        let n = this.nodes.get(k); if (!n) { n = { k, x: gx / 10, z: gz / 10, edges: new Set() }; this.nodes.set(k, n); }
        if (prev && prev !== n) {
          const e = { a: prev, b: n, len: Math.hypot(n.x - prev.x, n.z - prev.z), way: r.id, c: r.c, cls, r, tile: tk };
          prev.edges.add(e); n.edges.add(e); edges.push(e);
          e.cellKeys = []; for (let cx = Math.floor(Math.min(prev.x, n.x) / 128); cx <= Math.floor(Math.max(prev.x, n.x) / 128); cx++) for (let cz = Math.floor(Math.min(prev.z, n.z) / 128); cz <= Math.floor(Math.max(prev.z, n.z) / 128); cz++) { const ck = cx + ',' + cz; let cell = this.cells.get(ck); if (!cell) this.cells.set(ck, cell = new Set()); cell.add(e); e.cellKeys.push(ck); }
        }
        prev = n;
      }
    }
    this.byTile.set(tk, edges);
  }
  removeTile(tk) {
    const edges = this.byTile.get(tk); if (!edges) return;
    for (const e of edges) { e.a.edges.delete(e); e.b.edges.delete(e); if (!e.a.edges.size) this.nodes.delete(e.a.k); if (!e.b.edges.size) this.nodes.delete(e.b.k); for (const ck of e.cellKeys || []) { const c = this.cells.get(ck); if (c) { c.delete(e); if (!c.size) this.cells.delete(ck); } } }
    this.byTile.delete(tk);
  }
  get edgeCount() { let n = 0; for (const e of this.byTile.values()) n += e.length; return n; }
  /* nearest drivable-or-not edge within radius; returns {edge, t, x, z, d} */
  /* no road within pad metres of its kerb. Every edge is listed in each cell it runs through, so only cells within reach of the widest road can matter */
  clearOfRoads(x,z,pad){
    const R=WIDEST+pad,x1=Math.floor((x+R)/128),z0=Math.floor((z-R)/128),z1=Math.floor((z+R)/128);
    for(let i=Math.floor((x-R)/128);i<=x1;i++)for(let j=z0;j<=z1;j++){
      const cell=this.cells.get(i+','+j);if(!cell)continue;
      for(const e of cell){
        if(!e.cls.car)continue;
        const ax=e.a.x,az=e.a.z,bx=e.b.x,bz=e.b.z;
        if(ax<bx?x<ax-R||x>bx+R:x<bx-R||x>ax+R)continue;
        if(az<bz?z<az-R||z>bz+R:z<bz-R||z>az+R)continue;
        const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(e.len*e.len))),d=(x-ax-t*dx)**2+(z-az-t*dz)**2;
        if(d>=R*R)continue;
        const width=carriageWidth(e.r);
        if(d<(width/2+pad)**2)return false;
      }
    }
    return true;
  }
  nearest(x, z, radius = 40, carOnly = false) {
    let best = null; const r = Math.ceil(radius / 128);
    const cx = Math.floor(x / 128), cz = Math.floor(z / 128);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const cell = this.cells.get((cx + i) + ',' + (cz + j)); if (!cell) continue;
      for (const e of cell) {
        if (carOnly && !e.cls.car) continue;
        const ax = e.a.x, az = e.a.z, dx = e.b.x - ax, dz = e.b.z - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (d < radius && (!best || d < best.d)) best = { edge: e, t, x: px, z: pz, d };
      }
    }
    return best;
  }
  /* A* over loaded edges (cars only unless walk). Returns [{x,z}] or null. */
  route(from, to, { walk = false, maxNodes = 24000 } = {}) {
    const a = this.nearest(from.x, from.z, 180, !walk), b = this.nearest(to.x, to.z, 180, !walk);
    if (!a || !b) return null;
    const start = a.t < 0.5 ? a.edge.a : a.edge.b, goal = b.t < 0.5 ? b.edge.a : b.edge.b;
    /* the open ends, cheapest first, in a binary heap. A node reached again more cheaply goes in twice; the dearer one is skipped when it comes up */
    const heap = [], best = new Map([[start.k, 0]]), closed = new Set(); let count = 0;
    const put = o => { let i = heap.length; heap.push(o); while (i) { const p = (i - 1) >> 1; if (heap[p].f <= o.f) break; heap[i] = heap[p]; i = p; } heap[i] = o; };
    const take = () => { const top = heap[0], o = heap.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= o.f) break; heap[i] = heap[c]; i = c; } heap[i] = o; } return top; };
    put({ n: start, g: 0, f: 0, from: null });
    while (heap.length && count < maxNodes) {
      const cur = take(); if (closed.has(cur.n.k)) continue; count++;
      if (cur.n === goal) { const out = []; for (let o = cur; o; o = o.from) out.push({ x: o.n.x, z: o.n.z }); return out.reverse(); }
      closed.add(cur.n.k);
      for (const e of cur.n.edges) {
        if (!walk && !e.cls.car) continue; if (this.closed.has(e.way)) continue;
        if (!walk && direction(e.r) * (e.a === cur.n ? 1 : -1) < 0) continue;
        const nb = e.a === cur.n ? e.b : e.a; if (closed.has(nb.k)) continue;
        const g = cur.g + e.len / (walk ? 1.5 : e.cls.speed), had = best.get(nb.k);
        if (had === undefined || g < had) { best.set(nb.k, g); put({ n: nb, g, f: g + Math.hypot(nb.x - goal.x, nb.z - goal.z) / (walk ? 1.5 : 30), from: cur }); }
      }
    }
    return null;
  }
}

/* Carve roads INTO the ground. A road is part of the terrain, not a ribbon laid over it: the tile's height grid is flattened to the road's own smoothed profile across the
   road, its pavements and one grid cell of margin, then blended back into the land over about 16 m. Everything that reads the ground (the terrain mesh at every LOD,
   walking, driving, buildings, street props) sees the same carved heights, and the road ribbons below are draped on those same heights, so they sit flush.
   The profile is the original terrain smoothed along the road; its ends keep the original height exactly so a road that crosses a tile edge meets its other half. */
const smooth01 = t => t * t * (3 - 2 * t);
export function carveRoads(hf, tile) {
  const n = hf.n, step = hf.step, src = Object.create(hf); src.h = hf.h.slice();   // `src.at` reads the original terrain while we write the carved one
  const bestW = new Float32Array(n * n), bestY = new Float32Array(n * n);
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || cls.w < 3 || r.tunnel === 'yes' || r.tunnel === 'building_passage' || (r.bridge && r.bridge !== 'no')) continue;
    const info = laneInfo(r), width = carriageWidth(r), flat = width / 2 + (cls.car && cls.w >= 4 ? 2.6 : 0.4) + step * 0.8, blend = step * 1.6;
    const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]);
    const sub = resample(pts, 4); if (sub.length < 2) continue;
    const y0 = sub.map(p => src.at(p[0], p[1])), m = sub.length; let ys = y0;
    for (let pass = 0; pass < 2; pass++) ys = ys.map((_, i) => { const k = Math.min(4, i, m - 1 - i); let sum = 0; for (let j = i - k; j <= i + k; j++) sum += ys[j]; return sum / (2 * k + 1); });
    for (let s = 0; s < m - 1; s++) {
      const [ax, az] = sub[s], [bx, bz] = sub[s + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, reach = flat + blend;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) / step)), i1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + reach) / step));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach) / step)), j1 = Math.min(n - 1, Math.ceil((Math.max(az, bz) + reach) / step));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * step, z = j * step, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - (ax + dx * t), z - (az + dz * t)); if (d >= reach) continue;
        const w = d <= flat ? 1 : 1 - smooth01((d - flat) / blend), y = ys[s] + (ys[s + 1] - ys[s]) * t, k = j * n + i;
        if (w > bestW[k] + 1e-3) { bestW[k] = w; bestY[k] = y; } else if (Math.abs(w - bestW[k]) <= 1e-3 && w > 0) bestY[k] = (bestY[k] + y) / 2;   // a junction: meet in the middle
      }
    }
  }
  // the border samples are shared with the neighbouring tile and must stay exactly as the data has them, so the ground is never carved on the edge row or column (the cell next to it takes the ramp)
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (bestW[k] > 0) hf.h[k] = src.h[k] + (bestY[k] - src.h[k]) * bestW[k]; }
  meetDecks(hf, tile);
}
/* Where a street runs onto a bridge or ramp, the land meets the end of that deck exactly: the four samples round the joint move together, the ones further out ease back over 34 m.
   A few passes settle joints that share samples (a dual carriageway). The tile border stays untouched. */
export function meetDecks(hf, tile) {
  const n = hf.n, step = hf.step, size = (n - 1) * step, ends = new Map();
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue;
    for (const i of [0, r.p.length - 2]) { const k = r.p[i] + ',' + r.p[i + 1], e = ends.get(k) || { x: r.p[i] / 10, z: r.p[i + 1] / 10, y: null, street: false }; if (r.deck) e.y = (i ? r.deck.at(-1) : r.deck[0]) / 100; else e.street = true; ends.set(k, e); }
  }
  const joints = [...ends.values()].filter(e => e.street && e.y !== null && e.x > step && e.z > step && e.x < size - step && e.z < size - step && Math.abs(hf.at(e.x, e.z) - e.y) < 3);
  for (let pass = 0; pass < 6; pass++) for (const e of joints) {
    const d = e.y - hf.at(e.x, e.z); if (Math.abs(d) < 0.004) continue; const near = step * 1.45, far = near + 20;
    for (let j = Math.max(1, Math.floor((e.z - far) / step)); j <= Math.min(n - 2, Math.ceil((e.z + far) / step)); j++) for (let i = Math.max(1, Math.floor((e.x - far) / step)); i <= Math.min(n - 2, Math.ceil((e.x + far) / step)); i++) {
      const q = Math.hypot(i * step - e.x, j * step - e.z); if (q < far) hf.h[j * n + i] += d * (q <= near ? 1 : 1 - smooth01((q - near) / (far - near)));
    }
  }
}


/* Earthworks. Land that pokes up through a raised road is dug away under it, and a low approach stands on a bank of earth with its sides sloping off, not on a wall of concrete.
   Ground that carries a street of its own, and the border a tile shares with its neighbour, stay as they are. */
export const BANK = 2.6, BATTER = .45;
export function earthworks(hf, tile) {
  const n = hf.n, step = hf.step, cut = new Float32Array(n * n).fill(1e9), fill = new Float32Array(n * n).fill(-1e9), street = new Uint8Array(n * n); let any = false;
  const each = (pts, reach, f) => { for (let s = 0; s < pts.length - 1; s++) { const [ax, az] = pts[s], [bx, bz] = pts[s + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(1, Math.floor((Math.min(az, bz) - reach) / step)); j <= Math.min(n - 2, Math.ceil((Math.max(az, bz) + reach) / step)); j++) for (let i = Math.max(1, Math.floor((Math.min(ax, bx) - reach) / step)); i <= Math.min(n - 2, Math.ceil((Math.max(ax, bx) + reach) / step)); i++) { const x = i * step - ax, z = j * step - az, t = Math.max(0, Math.min(1, (x * dx + z * dz) / L2)), d = Math.hypot(x - dx * t, z - dz * t); if (d < reach) f(j * n + i, d, s, t); } } };
  for (const r of tile.near?.length ? [...tile.roads, ...tile.near] : tile.roads) {
    const cls = CLASSES[r.c]; if (!cls?.car || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue; const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]); const sub = resample(pts, 5), half = carriageWidth(r) / 2, bridge = r.bridge && r.bridge !== 'no';
    if (r.deck?.length !== sub.length) { if (!bridge) each(pts, half + step, k => { street[k] = 1; }); continue; } any = true;
    const over = sub.map((p, i) => r.deck[i] / 100), low = sub.map((p, i) => over[i] - hf.at(Math.max(0, Math.min(1000, p[0])), Math.max(0, Math.min(1000, p[1])))); r.air = low;   // how high it stands: no tar is painted on the ground beneath (surface.js)
    each(sub, half + step * 1.1, (k, d, s, t) => { cut[k] = Math.min(cut[k], over[s] + (over[s + 1] - over[s]) * t - .12); });
    if (!bridge) each(sub, half + 1 + BANK / BATTER, (k, d, s, t) => { const u = low[s] + (low[s + 1] - low[s]) * t; if (u > BANK || u < .05) return; fill[k] = Math.max(fill[k], over[s] + (over[s + 1] - over[s]) * t - .14 - Math.max(0, d - half - 1.2) * BATTER); });
  }
  if (!any) return 0; let moved = 0; for (let k = 0; k < n * n; k++) { let y = hf.h[k]; if (street[k]) continue; if (fill[k] > y) y = Math.min(fill[k], cut[k]); if (cut[k] < y && y - cut[k] < 6) y = cut[k]; if (y !== hf.h[k]) { hf.h[k] = y; moved++; } } return moved;
}

/* The stretches of a line that are clear, looked at every `step` metres and not only at its corners: [points, levels] each. The corners in between are kept, so no triangles are added. ok(point, corner index, level) */
export function clearRuns(sub, ys, ok, step = 2) {
  const out = []; let run = null; const put = (p, y) => { if (!run) run = [[], []]; const l = run[0].at(-1); if (l && Math.hypot(l[0] - p[0], l[1] - p[1]) < .05) return; run[0].push(p); run[1].push(y); }, end = () => { if (run && run[0].length > 1) out.push(run); run = null; }; let last = null, bad = false;
  for (let i = 0; i < sub.length - 1; i++) {
    const A = sub[i], B = sub[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.ceil(L / step));
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, p = k === 0 ? A : k === n ? B : [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], y = ys[i] + (ys[i + 1] - ys[i]) * t; const at = u => [[A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], ys[i] + (ys[i + 1] - ys[i]) * u], edge = (u, v) => { for (let e = 0; e < 6; e++) { const h = (u + v) / 2, [q, w] = at(h); if (ok(q, h > .5 ? i + 1 : i, w)) u = h; else v = h; } return at(u); };   /* the very spot where it stops being clear, to a few centimetres */
      if (!ok(p, t > .5 ? i + 1 : i, y)) { if (last && run) { const [q, w] = k ? edge((k - 1) / n, t) : last; put(q, w); } end(); last = null; bad = true; continue; } if (!run && bad && k) { const [q, w] = edge(t, (k - 1) / n); put(q, w); } if (!run || k === n) put(p, y); last = [p, y]; bad = false; }
  }
  end(); return out;
}
/* Where is carriageway? One index per tile, used to keep pavements and street lamps off every road except their own. cover(x, z, margin, skipId) is true when (x, z) lies within
   half a carriageway (plus margin) of any drivable road segment that is not `skipId`. Cells are 24 m. */
export const laneWidth = r => { const cls = CLASSES[r.c]; if (!cls) return 0; const info = laneInfo(r); return info.lanes >= 4 && cls.w < 11 ? cls.w + 2 : cls.w; };
/* The tar from kerb to kerb: the lanes, and beside them a bay for parked cars wherever people may park. Kerbs, pavements, lamps and stalls all count from here. */
export const bayWidth = r => { if (r.tight) return 0; const p = parkingOffset(r); return p == null ? 0 : Math.max(0, p + .92 - laneWidth(r) / 2); };
export const carriageWidth = r => laneWidth(r) + 2 * bayWidth(r);
const WIDEST = 24;   /* metres from the middle of the widest road to its kerb, with room to spare (tools/roads-test.mjs) */
/* Old narrow streets, where a wall stands right behind the pavement, get no bay: cars stand half on the kerb there, as they do. Marks those roads of a tile (r.tight). */
export function markTight(tile) {
  const C = 12, grid = new Map(), put = (x, z) => { const k = Math.floor(x / C) * 4096 + Math.floor(z / C), l = grid.get(k); l ? l.push(x, z) : grid.set(k, [x, z]); }; if (!(tile.buildings || []).length) return tile;
  for (const b of tile.buildings) { const p = b.p, n = p.length; for (let i = 0; i < n; i += 2) { const ax = p[i] / 10, az = p[i + 1] / 10, bx = p[(i + 2) % n] / 10, bz = p[(i + 3) % n] / 10, m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3)); for (let k = 0; k < m; k++) put(ax + (bx - ax) * k / m, az + (bz - az) * k / m); } }
  for (const r of tile.roads || []) {
    if (parkingOffset(r) == null) continue; const reach = laneWidth(r) / 2 + 2.5; let all = 0, near = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, dx = r.p[i + 2] / 10 - ax, dz = r.p[i + 3] / 10 - az, L = Math.hypot(dx, dz); for (let s = Math.min(6, L / 2); s < L; s += 12) { const x = ax + dx * s / L, z = az + dz * s / L; all++; let hit = false; for (let a = Math.floor((x - reach) / C); a <= Math.floor((x + reach) / C) && !hit; a++) for (let c = Math.floor((z - reach) / C); c <= Math.floor((z + reach) / C) && !hit; c++) { const l = grid.get(a * 4096 + c); if (l) for (let q = 0; q < l.length; q += 2) if ((l[q] - x) ** 2 + (l[q + 1] - z) ** 2 < reach * reach) { hit = true; break; } } if (hit) near++; } }
    if (near > all * .25) r.tight = 1; else delete r.tight;
  } return tile;
}
/** Height of a way at each of its own vertices when it runs on a deck, else null. */
/* Where a parked car's middle stands, in metres from the centre line, or null where nobody may park: it must leave the driving lanes clear and room to walk past on the pavement. */
export function parkingOffset(r) {
  if (!/^(primary|secondary|tertiary|residential|unclassified|living_street)$/.test(r.c) || r.deck || (r.bridge && r.bridge !== 'no') || r.tunnel === 'yes') return null; const hw = laneWidth(r) / 2, info = laneInfo(r); if (info.sidewalk === 'none' && r.c !== 'living_street') return null;
  return info.lanes >= 3 ? hw - (info.lanes > 3 ? .3 : .05) : hw / Math.max(1, info.lanes) >= 1.45 ? hw + (hw / info.lanes >= 1.75 ? .02 : .24) : null;   // on wide streets the outer lane is the parking lane, as on Long Street
}
export function deckVerts(r) {
  if (!r.deck) return null; const out = [r.deck[0] / 100]; let n = 0;
  for (let i = 2; i < r.p.length; i += 2) { n += Math.max(1, Math.ceil(Math.hypot(r.p[i] / 10 - r.p[i - 2] / 10, r.p[i + 1] / 10 - r.p[i - 1] / 10) / 5)); out.push((r.deck[n] ?? r.deck.at(-1)) / 100); }
  return out;
}
export function roadIndex(tile, height) { const g=roadIndexSteps(tile,height);let r;while(!(r=g.next()).done){}return r.value; }
export function* roadIndexSteps(tile, height) {
  const cells = new Map(), C = 24;let work=0;
  for (const r of tile.near?.length ? [...tile.roads, ...tile.near] : tile.roads) {
    if(++work%48===0)yield;
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue;
    const hw = carriageWidth(r) / 2, bridge = r.bridge && r.bridge !== 'no', dv = height ? deckVerts(r) : null, vy = i => dv ? dv[i / 2] : height ? height(r.p[i] / 10, r.p[i + 1] / 10) : 0;
    /* a raised road is known every five metres: between two far apart points on the map its deck rises and sinks, and a straight line from one to the other is metres off */
    let P = r.p, Y = vy; if (r.deck && height) { const q = []; for (let i = 0; i < r.p.length; i += 2) q.push([r.p[i] / 10, r.p[i + 1] / 10]); const st = resample(q, 5); if (st.length === r.deck.length) { P = st.flatMap(p => [p[0] * 10, p[1] * 10]); Y = i => r.deck[i / 2] / 100; } }
    for (let i = 0; i + 3 < P.length; i += 2) {
      if(++work%48===0)yield;
      const sg = { ax: P[i] / 10, az: P[i + 1] / 10, bx: P[i + 2] / 10, bz: P[i + 3] / 10, hw, id: r.id, r, aEnd:i===0, bEnd:i+4===P.length, bridge, ya: Y(i), yb: Y(i + 2), lyr: Number(r.layer) || (bridge || r.deck ? 1 : 0), walk: !bridge && laneInfo(r).sidewalk !== 'none' };
      for (let cx = Math.floor((Math.min(sg.ax, sg.bx) - hw - 3) / C); cx <= Math.floor((Math.max(sg.ax, sg.bx) + hw + 3) / C); cx++) for (let cz = Math.floor((Math.min(sg.az, sg.bz) - hw - 3) / C); cz <= Math.floor((Math.max(sg.az, sg.bz) + hw + 3) / C); cz++) { const k = (cx + 4096) * 8192 + cz + 4096; (cells.get(k) || cells.set(k, []).get(k)).push(sg); }
    }
  }
  return {
  /* Synthetic turnaround cap: clearance to any other same-level carriageway.
     Read neighbouring tile road fragments too. A genuine separated deck
     belongs above/below the cap, not in the cap's plan-space conflict set. */
  endConflict(owner,x,z,radius) {
    const checked=new Set();
    for(let i=Math.floor((x-radius)/C);i<=Math.floor((x+radius)/C);i++)
      for(let j=Math.floor((z-radius)/C);j<=Math.floor((z+radius)/C);j++)
        for(const g of cells.get((i+4096)*8192+j+4096)||[]){
          if(checked.has(g))continue;checked.add(g);
          if(g.r===owner)continue;
          const dx=g.bx-g.ax,dz=g.bz-g.az,L2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-g.ax)*dx+(z-g.az)*dz)/L2));
          const px=g.ax+dx*t,pz=g.az+dz*t,dist=Math.hypot(x-px,z-pz);
          if(dist>=g.hw+radius)continue;
          // The cap is draped on the terrain. Compare at the closest road
          // point, not at the cap centre on a potentially steep street.
          if(height&&(g.r.deck||g.bridge)){
            const ground=height(px,pz);let level=g.ya+(g.yb-g.ya)*t;
            if(g.bridge&&!g.r.deck)level=Math.max(level+.4,ground+.3);
            if(Math.abs(level-ground)>=2.35)continue;
          }
          // Do not confuse a duplicate packed fragment with a separate
          // road; a true neighbouring continuation at the endpoint still
          // retires an obsolete terminal.
          if(g.id===owner.id&&dist>.12)continue;
          return true;
        }
    return false;
  },
  outward(x,z,nx,nz){
    for(let d=1;d<=21;d+=2){
      const u=x+nx*d,v=z+nz*d;
      if(this.cover(u,v,1))return d;
    }
    return Infinity;
  },
  /* is (x, z) inside another carriageway on the SAME level (bridges and decks count; a road passing above or below does not)? Used to stop paint and barriers where two roads merge or overlap. */
  coverSame(x, z, margin, skipId, lyr, y, continuation = null) {
    const l = cells.get((Math.floor(x / C) + 4096) * 8192 + Math.floor(z / C) + 4096); if (!l) return false;
    for (const g of l) { if (g.id === skipId || (y === undefined && Math.abs(g.lyr - lyr) >= 1)) continue; const dx = g.bx - g.ax, dz = g.bz - g.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / L2)); let clearance=1.6;
      // A fork with a common, co-height motorway node is one envelope
      // until the ribbons physically separate. The baked heights may
      // differ before the two plan footprints stop overlapping; do not
      // place an isolated high-side rail across the still-joining ramp.
      if(continuation&&/^(motorway|trunk)(_link)?$/.test(continuation.c)&&/^(motorway|trunk)(_link)?$/.test(g.r.c)){
        const p=continuation.p,q=g.r.p;
        for(const i of [0,p.length-2])for(const j of [0,q.length-2]){
          if(Math.abs(p[i]-q[j])+Math.abs(p[i+1]-q[j+1])>.01||Math.hypot(x-p[i]/10,z-p[i+1]/10)>90)continue;
          const h=(r,k)=>r.deck?(k?r.deck.at(-1):r.deck[0])/100:height?height(r.p[k]/10,r.p[k+1]/10):0;
          if(Math.abs(h(continuation,i)-h(g.r,j))<.35)clearance=2.4;
        }
      }
      const gap = y === undefined ? 0 : y - (g.ya+(g.yb-g.ya)*t); if (gap > (continuation ? Math.max(clearance, 2.2) : clearance) || gap < -clearance) continue;   // a rail whose foot hangs at bumper height over somebody's lane stands in that lane
      let m=margin;
      // A same-width, straight-through continuation ends at the same node.
      // Its rounded coverage cap must not clear a gap in both border rails.
      // Only relax the artificial margin; actual asphalt still clips a rail.
      if(continuation&&Math.abs(g.hw-carriageWidth(continuation)/2)<.36){
        const p=continuation.p,last=p.length-2;
        for(const [X,Z,live,gx,gz] of [[p[0],p[1],g.aEnd,g.ax,g.az],[p[0],p[1],g.bEnd,g.bx,g.bz],[p[last],p[last+1],g.aEnd,g.ax,g.az],[p[last],p[last+1],g.bEnd,g.bx,g.bz]]){
          if(!live||Math.abs(X/10-gx)+Math.abs(Z/10-gz)>.015)continue;
          const j=X===p[0]&&Z===p[1]?2:last-2,ux=p[j]/10-gx,uz=p[j+1]/10-gz,vx=g.aEnd&&gx===g.ax&&gz===g.az?dx:-dx,vz=g.aEnd&&gx===g.ax&&gz===g.az?dz:-dz;
          if((ux*vx+uz*vz)/Math.max(1e-5,Math.hypot(ux,uz)*Math.sqrt(L2))<-.94){m=Math.min(m,.03);break;}
        }
      }
      if (Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + m) return true; }
    return false;
  },
  /* does a carriageway run here with its surface between these two heights? */
  between(x, z, margin, lo, hi, skipId = null) { for (const g of cells.get((Math.floor(x / C) + 4096) * 8192 + Math.floor(z / C) + 4096) || []) { if (g.id === skipId) continue; const dx = g.bx - g.ax, dz = g.bz - g.az, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (dx * dx + dz * dz || 1))), y = g.ya + (g.yb - g.ya) * t; if (y > lo && y < hi && Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + margin) return true; } return false; },
  /* is there a carriageway over (x, z) lower than y? */
  below(x, z, margin, y) {
    const l = cells.get((Math.floor(x / C) + 4096) * 8192 + Math.floor(z / C) + 4096); if (!l) return false;
    for (const g of l) { const dx = g.bx - g.ax, dz = g.bz - g.az, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (dx * dx + dz * dz || 1))); if (g.ya + (g.yb - g.ya) * t < y && Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + margin) return true; }
    return false;
  },
  /* on the pavement strip of a street, or right behind it? */
  kerbside(x, z, margin) { for (const g of cells.get((Math.floor(x / C) + 4096) * 8192 + Math.floor(z / C) + 4096) || []) { if (!g.walk) continue; const dx = g.bx - g.ax, dz = g.bz - g.az, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + margin) return true; } return false; },
  cover(x, z, margin = 0, skipId = null) {
    const l = cells.get((Math.floor(x / C) + 4096) * 8192 + Math.floor(z / C) + 4096); if (!l) return false;
    for (const g of l) { if (g.id === skipId || g.bridge) continue; const dx = g.bx - g.ax, dz = g.bz - g.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / L2)); if (Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + margin) return true; }
    return false;
  } };
}

/* A decoded end record is an inferred fixture, not a mapped road. Check it
   against the current tile topology before either mesh or surface raster
   consumes it. Keep real isolated cul-de-sacs; never put a circle/kerb on a
   through road, an overlapping highway, or a mapped roundabout. */
export function roadEndCaps(tile,height=null,index=null) {
  const E=tile.ends||[];if(!E.length)return E;
  if(!height&&(tile.hm||tile.heights)){const hf=new HeightField(tile);height=(x,z)=>hf.at(x,z);}
  const ix=index||roadIndex(tile,height),terminals=new Map();
  for(const r of tile.roads||[]){
    if(!CLASSES[r.c]?.car||r.tunnel==='yes'||r.tunnel==='building_passage')continue;
    for(const i of [0,r.p.length-2]){
      const j=i?i-2:2,dx=r.p[i]-r.p[j],dz=r.p[i+1]-r.p[j+1],L=Math.hypot(dx,dz);
      if(!L)continue;
      const k=r.p[i]+','+r.p[i+1];(terminals.get(k)||terminals.set(k,[]).get(k)).push({r,i,dx:dx/L,dz:dz/L});
    }
  }
  const out=[];
  for(let i=0;i+6<E.length;i+=7){
    const [X,Z,DX,DZ,HW,R,kind]=E.slice(i,i+7);
    if(kind!==0){out.push(...E.slice(i,i+7));continue;}
    const end=(terminals.get(X+','+Z)||[]).find(o=>o.dx*DX+o.dz*DZ>76);
    if(!end||end.r.junction==='roundabout'||end.r.junction==='circular')continue;
    const x=X/10,z=Z/10,radius=Math.max(R/10,HW/10)+2.4;
    // This synthetic circle is always on the ground, so it is not a
    // valid terminal fixture for a raised carriageway.
    const deck=end.r.deck,ey=deck?(end.i?deck.at(-1):deck[0])/100:null;
    if(height&&ey!==null&&Math.abs(ey-height(x,z))>.55)continue;
    if(!ix.endConflict(end.r,x,z,radius))out.push(...E.slice(i,i+7));
  }
  return out.length===E.length?E:out;
}

/* Road, sidewalk and centre-line ribbons for one tile, draped on `height(x,z)` (tile-local metres), which already contains the carved roads: ribbons just lie on it. */
const DIRT = 0x9c7e59;
export function roadGeometries(...a) { const g = layRoads(...a); let r; do r = g.next(); while (!r.done); return r.value; }
/* how far a strip sinks, by how deep inside a crossing it is (negative: inside) */
export const under = o => .07 * Math.max(0, Math.min(1, (-o - 1) / 2));
/* the same a few roads at a time, for the loader */
export const STEP_MS = 3;
export function* layRoads(tile, height, closed, decks, paved = null) {
  const out = { major: acc(), minor: acc() }, ix = roadIndex(tile, height), E = roadEndCaps(tile,height,ix), inCircle = (x, z) => { for (let e = 0; e < E.length; e += 7) if (E[e + 6] === 0 && Math.hypot(E[e] / 10 - x, E[e + 1] / 10 - z) < E[e + 5] / 10 + 0.4) return true; return false; };
  const cross = crossings(tile,tile.size||1000,height), zone = zones(cross); yield; const mitre = endMitres(tile), joins = new Map(); yield;
  /* never more than a few milliseconds at a time: this runs between two frames while you drive */
  let mark = performance.now(); const due = () => performance.now() - mark > STEP_MS;
  let pathEnds=null;const raisedJunctionRibbons=[];
  for (const r of tile.roads) {
    if (due()) { yield; mark = performance.now(); }
    const cls = CLASSES[r.c]; if (!cls || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue;
    const a = (MAJOR.has(r.c) ? out.major : out.minor), info = laneInfo(r), width = carriageWidth(r);
    const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]);
    const sub = resample(pts, r.deck ? 5 : cls.car ? 3 : 2.5); if (sub.length < 2) continue; const mt = mitre.get(r); if (mt) { sub.t0 = mt[0]; sub.t1 = mt[1]; }
    const deck = r.deck?.length===sub.length;
    const bridge = r.bridge && r.bridge !== 'no', carved = !bridge && !deck && cls.w >= 3;
    const h0 = height(sub[0][0], sub[0][1]), h1 = height(sub.at(-1)[0], sub.at(-1)[1]);
    const ys = sub.map((p, i) => {
      if (deck) return r.deck[i]/100+.03;
      if (bridge) { let g = height(p[0], p[1]); return Math.max(h0 + (h1 - h0) * (i / (sub.length - 1)) + 0.4, g + 0.3); }   // a bridge spans low ground but never dives into a rise
      return height(p[0], p[1]) + (carved ? 0.03 : 0.12);
    });
    if (bridge && !deck) for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] - 0.5);   // only a bridge may leave the ground: a path goes down a cliff with the cliff
    const H = !bridge && !deck ? height : null;   // roads and paths follow the ground exactly, edge by edge; only bridges and decks keep a profile of their own
    const col = new THREE.Color(closed.has(r.id) ? 0x7a2e2a : r.dirt ? DIRT : cls.col);
    const floor = deck ? (x, z) => height(x, z) + 0.03 : bridge || !carved ? (x, z) => height(x, z) + (bridge ? 0.3 : 0.05) : null;   // no deck, bridge or path edge is ever below the land beside it
    const up = MAJOR.has(r.c) ? 0.02 : 0;   // where two roads lie on top of each other the bigger one wins, instead of both flickering
    if (!cls.car && !bridge) {
      // paths, footways and cycleways: never laid over a carriageway (OSM maps crossings and pavements as separate ways that run across and along the asphalt), so only the runs on open ground are drawn
      if (r.footway === 'crossing' || r.crossing) {      // a marked crossing becomes zebra bars across the carriageway; unmarked ones are left bare
        if (r.crossing === 'unmarked' || pts.length < 2) continue;
        const [x0, z0] = pts[0], [x1, z1] = pts.at(-1), Lc = Math.hypot(x1 - x0, z1 - z0); if (Lc < 3 || Lc > 40) continue;
        if (cross.some(q => q.lit && Math.hypot(q.x - (x0 + x1) / 2, q.z - (z0 + z1) / 2) < q.w / 2 + 12)) continue;   // the lights paint their own (stops.js)
        const dx = (x1 - x0) / Lc, dz = (z1 - z0) / Lc, white = new THREE.Color(0xe9e6da);
        for (let t = 0.7; t < Lc - 0.5; t += 0.95) { const cx = x0 + dx * t, cz = z0 + dz * t, A = [cx - dz * 1.6, cz + dx * 1.6], B = [cx + dz * 1.6, cz - dx * 1.6]; if (![A, B, [cx, cz]].every(q => ix.cover(q[0], q[1], -.3, null))) continue;   /* paint stays on the asphalt, off kerbs and islands */ paint(out.minor, () => ribbon(out.minor, [A, B], [height(A[0], A[1]), height(B[0], B[1])], 0.45, 0, white, 0.09, height)); }
        continue;
      }
      const beside = /^(footway|cycleway)$/.test(r.c) && !tile.country, ok = sub.map(q => !ix.cover(q[0], q[1], Math.max(.3, width / 2 - .2), null) && !(beside && (ix.kerbside(q[0], q[1], 3.2) || paved && !bridge && !deck && paved(q[0], q[1]))));   // a footway mapped along a street is that street's pavement, which is already there
      for (let i = 0; i < sub.length - 1;) { if (!ok[i] || !ok[i + 1]) { i++; continue; } let j = i + 1; while (j + 1 < sub.length && ok[j + 1]) j++; ribbon(a, cut(sub, i, j), ys.slice(i, j + 1), width, 0, col, H ? 0.015 : 0.06, H, floor); i = j + 1;   /* a path is worn into the ground, not laid on top of it */ }
      continue;
    }
    const start = a.p.length, firstIndex=a.i.length;
    // Narrower strips follow the crossfall instead of cutting through a crown.
    const strips=H&&cls.car ? Math.ceil(width/4.5) : 1;
    for(let i=0;i<strips;i++) ribbon(a,sub,ys,width/strips,width*((i+.5)/strips-.5),col,.04+up,H,floor);
    /* a crossing is one surface of its own: the strip that runs on beneath it sinks out of sight, so its worn edges never show through on a slope */
    if (H && cls.w >= 4) for (let v = start; v < a.p.length; v += 3) a.p[v + 1] -= under(zone.outside(a.p[v], a.p[v + 2]));
    // Save actual exterior cross-section corners *after* ribbon/floor and
    // crossing shaping. A merge fan built from estimated centre heights
    // could leave visible cracks or invisible support at an angled join.
    if(deck||bridge||/^(motorway|trunk)(_link)?$/.test(r.c))for(const e of [0,1]){
      const i=e?sub.length-1:0,[x,z]=sub[i],left=start+i*6,right=start+(strips-1)*sub.length*6+i*6+3,c=[a.p.slice(left,left+3),a.p.slice(right,right+3)],y=(c[0][1]+c[1][1])*.5,k=Math.round(x*5)+','+Math.round(z*5);
      (joins.get(k)||joins.set(k,[]).get(k)).push({a,r,x,z,y,col,c});
    }
    const cobble = ['sett','cobblestone','paving_stones'].includes(r.surface);
    (a.bands ||= []).push([start,a.p.length,Math.max(1,info.lanes),r.dirt?FINISH.gravel:Number(cobble),strips]);
    const localDeck=deck&&!bridge&&cross.some(q=>q.members?.has(r.id));
    if(localDeck)raisedJunctionRibbons.push({a,r,start,end:a.p.length,firstIndex,endIndex:a.i.length});
    if(bridge&&!deck)decks?.add(a,firstIndex,r);
    if(bridge&&!deck&&cls.car) {
      // Legacy/unbaked bridge fallback already carries load on its rendered
      // deck. Supply matching visual soffit and fascia, not invented piers.
      for(let i=1;i<sub.length;i++){
        const A=start+(i-1)*6,B=start+i*6,E=v=>a.p.slice(v,v+3),D=v=>[a.p[v],a.p[v+1]-SLAB,a.p[v+2]];
        quad(a,[E(A),E(B),D(B),D(A)],[.40,.39,.37]);
        quad(a,[E(A+3),D(A+3),D(B+3),E(B+3)],[.40,.39,.37]);
        quad(a,[D(A),D(B),D(B+3),D(A+3)],[.34,.33,.31]);
      }
    }
    if(deck) {
      decks?.add(a,firstIndex,r,localDeck);
      if(bridge) {
        /* the underside, whole: a wide deck is laid in several strips, and every one of them has a soffit; the faces at the sides belong to the outer two */
        for(let s=0;s<strips;s++){ const from=start+s*sub.length*6, base=from/3, bottom=a.p.length/3, L=s===0, Q=s===strips-1;
        for(let j=0;j<sub.length*2;j++){
          const v=from+j*3;
          a.p.push(a.p[v],a.p[v+1]-SLAB,a.p[v+2]);a.c.push(.34,.33,.31);
          if(j%2 || j<2)continue;
          const l=base+j,b=bottom+j;
          a.i.push(b-2,b,b-1,b-1,b,b+1); if(L)a.i.push(l-2,l,b-2,b-2,l,b); if(Q)a.i.push(l-1,b-1,l+1,b-1,b+1,l+1);
        } }
        if (cls.car && cls.w >= 4) girders(a, sub, ys, width);
        if (cls.car) piers(a, sub, ys, width, height, ix, decks);
      } else if (cls.car) retaining(a, sub, ys, width / 2 + (info.sidewalk !== 'none' ? 1.72 : 0.12), height, decks, (x, z, y) => ix.between(x, z, -.25, y - 4.6, y + 1.2, r.id));
    }
    // A mapped pedestrian bridge is an elevated walkway, not a bare road ribbon.
    // It always has side rails but an open approach; the rails follow the actual
    // deck edges and never add supports into the road below.
    if (bridge && !cls.car) {
      const edges = [-1, 1].map(side => sub.map((q, i) => {
        const v = start + i * 6 + (side > 0 ? 3 : 0), [dx,dz] = tangent(sub,i);
        return [a.p[v] + dz * side * .075, a.p[v+2] - dx * side * .075, a.p[v+1]];
      }));
      // Unbaked fallback kept its historical walkable top; add only a shallow
      // edge/underside ribbon. Baked decks already have the full soffit above.
      if (!deck) for (let i=1;i<sub.length;i++) {
        const A=start+(i-1)*6, B=start+i*6;
        const E=v=>a.p.slice(v,v+3), D=v=>[a.p[v],a.p[v+1]-.32,a.p[v+2]];
        quad(a,[E(A),E(B),D(B),D(A)],[.40,.39,.37]);
        quad(a,[E(A+3),D(A+3),D(B+3),E(B+3)],[.40,.39,.37]);
        quad(a,[D(A),D(B),D(B+3),D(A+3)],[.31,.30,.29]);
      }
      for (const P of edges) {
        // Side paths joined to an interior mapped node need a real opening.
        const gates = new Set();
        if(!pathEnds){pathEnds=new Map();for(const q of tile.roads){
          if(CLASSES[q.c]?.car||q.tunnel==='yes'||q.p.length<4)continue;
          for(const e of [0,q.p.length-2]){const key=q.p[e]+','+q.p[e+1];(pathEnds.get(key)||pathEnds.set(key,[]).get(key)).push([q,e]);}
        }}
        for(let j=1;j<sub.length-1;j++)for(const [q,e] of pathEnds.get(Math.round(sub[j][0]*10)+','+Math.round(sub[j][1]*10))||[]){
          if(q===r)continue;const x=q.p[e]/10,z=q.p[e+1]/10;
          if(Math.hypot(sub[j][0]-x,sub[j][1]-z)>=.015)continue;
          const k=e?e-2:2, nx=q.p[k]/10-x,nz=q.p[k+1]/10-z, px=P[j][0]-x,pz=P[j][1]-z;
          const len=Math.hypot(nx,nz), reach=Math.hypot(px,pz);
          if(len<.1||reach<.1||(nx*px+nz*pz)/(len*reach)<.6)continue;
          const y=q.deck?(e?q.deck.at(-1):q.deck[0])/100:height(x,z);
          if(Math.abs(P[j][2]-y)>.65)continue;
          for(let k=0;k<P.length;k++)if(Math.hypot(P[k][0]-P[j][0],P[k][1]-P[j][1])<Math.max(1,carriageWidth(q)/2))gates.add(k);
        }
        // Inferred/unbaked approaches are sometimes effectively at grade.
        // Never add a solid rail through a vehicle envelope just because the
        // map says bridge. Existing verified separation remains authoritative.
        const safe=i=>{
          if(gates.has(i)||gates.has(i+1))return false;
          const A=P[i],B=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/.8));
          for(let k=0;k<=n;k++){const t=k/n,x=A[0]+(B[0]-A[0])*t,z=A[1]+(B[1]-A[1])*t,y=A[2]+(B[2]-A[2])*t;
            if(ix.coverSame(x,z,.3,r.id,Number(r.layer)||1,y))return false;}
          return true;
        };
        for(let i=0;i<P.length-1;){
          if(!safe(i)){i++;continue;}
          let j=i+1;while(j+1<P.length&&safe(j))j++;
          const run=P.slice(i,j+1), points=run.map(p=>p.slice(0,2)), levels=run.map(p=>p[2]);
          finish(a,FINISH.guardrail,()=>pedestrianRail(a,run));
          decks?.wall(points,levels,0,null,1.05); i=j;
        }
      }
    }
    if (due()) { yield; mark = performance.now(); }
    if (cls.car && cls.w >= 4) {
      // pavements only where no other carriageway crosses them, so a side street never has a grey strip across its asphalt
      if (info.sidewalk !== 'none' && (!bridge || deck)) { const sc = new THREE.Color(0x8e8a80), off = width / 2 + 0.9;
        /* a crossing ends in an arc, so it is asked at the far side of the pavement and not in the middle of the road: the two meet along the whole width, kerb included */
        for (const side of [1, -1]) {
          if (due()) { yield; mark = performance.now(); }
          const clear = (q, i, y) => { const [dx, dz] = tangent(sub, i);
            return zone.outside(q[0] - dz * (off + .8) * side, q[1] + dx * (off + .8) * side) >= 0 && !inCircle(q[0] - dz * off * side, q[1] + dx * off * side) && [0, 0.8, -0.8].every(w => { const x = q[0] - dz * off * side, z = q[1] + dx * off * side; return deck ? !ix.coverSame(x + (-dz) * w * side, z + dx * w * side, 0.2, r.id, 0, y) : !ix.cover(x + (-dz) * w * side, z + dx * w * side, 0.2, r.id); }); };
          for (const [run, levels] of clearRuns(sub, ys, clear)) {
            const paverIndex=a.i.length;finish(a,FINISH.paver,()=>ribbon(a,run,levels,1.6,off*side,sc,.1+up,H,null,.065)); if(deck)decks?.add(a,paverIndex,{id:r.id,pavement:true}); const own = a.bands?.at(-1); if (own?.[3] === FINISH.paver) { if (side < 0) own[4] = -1; own[5] = run.map((p, i) => { const [dx, dz] = tangent(run, i), o = (off + .8) * side; return ix.cover(p[0] - dz * o, p[1] + dx * o, 1.45, r.id); }); }   /* where it lies over the strip of another street, a traffic island for one, it has no far edge of its own */   /* metres across are counted from the kerb, on either side of the street */
            const kerbStart=a.p.length,kerbIndex=a.i.length; finish(a,FINISH.kerb,()=>ribbon(a,run,levels,.18,(off-.76)*side,new THREE.Color(0xa5a297),.118+up,H)); if(deck)decks?.add(a,kerbIndex,{id:r.id,pavement:true}); if(!deck&&!bridge&&!r.dirt&&!/^(motorway|trunk)/.test(r.c)&&!/_link$/.test(r.c)&&a.p.length>kerbStart)(a.curbBands||=[]).push({start:kerbStart,end:a.p.length,side,way:String(r.id)});
            finish(a,FINISH.kerb,()=>upstand(a,run,levels,(off-.85)*side,(off-.94)*side,.118+up,H));
            /* where a side street cuts it off, the kerb goes round the end */
            if (!deck) for (const e of [0, run.length - 1]) { const end = run[e], tip = e ? sub.at(-1) : sub[0]; if (Math.hypot(end[0] - tip[0], end[1] - tip[1]) < .3 || (([dx, dz]) => zone.outside(end[0] - dz * (off + .8) * side, end[1] + dx * (off + .8) * side))(tangent(run, e)) < .4) continue; const [dx, dz] = tangent(run, e), at = o => [end[0] - dz * o * side, end[1] + dx * o * side]; const tipped = [at(off - .84), at(off + .8)], out = -side * (e ? 1 : -1); ribbon(a, tipped, [levels[e], levels[e]], .18, 0, new THREE.Color(0xb4b1a6), .12 + up, H); upstand(a, tipped, [levels[e], levels[e]], out * .09, out * .17, .12 + up, H); }
          }
        }
      }
      // paint and barriers are laid in runs and stop where another carriageway on the same level overlaps (a slip road merging, two ways sharing a bridge), so lines never cross each other
      const lyr = Number(r.layer) || (bridge || deck ? 1 : 0);
      const free = (x, z, y, m = -.2) => !inCircle(x, z) && !ix.coverSame(x, z, m, r.id, lyr, y, m===SOLID?r:null);
      /* the whole way between two stations is clear, not only its ends: a narrow slip road can lie between them */
      const SOLID = .42, open2 = (i, off, m) => { const p = sub[i], q = sub[i + 1], [dx, dz] = tangent(sub, i), n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6); for (let k = 1; k < n; k++) { const u = k / n; if (!free(p[0] + (q[0] - p[0]) * u - dz * off, p[1] + (q[1] - p[1]) * u + dx * off, ys[i] + (ys[i + 1] - ys[i]) * u, m)) return false; } return true; };
      const clipped = (off, fn, m) => {
        const ok = sub.map((q, i) => { const [dx, dz] = tangent(sub, i); return free(q[0] - dz * off, q[1] + dx * off, ys[i], m); }), go = i => ok[i] && ok[i + 1] && (m === undefined || open2(i, off, m));
        for (let i = 0; i < sub.length - 1;) { if (!go(i)) { i++; continue; } let j = i + 1; while (j + 1 < sub.length && go(j)) j++; fn(cut(sub, i, j), ys.slice(i, j + 1), i); i = j + 1; }
      };
      /* from station i towards its neighbour k, the last place on this edge that is still clear of the other road: a barrier runs right up to where they meet, not to the last whole station */
      const reach = (i, k, off) => {
        if (!sub[k]) return null; const [dx, dz] = tangent(sub, i), at = u => [sub[i][0] + (sub[k][0] - sub[i][0]) * u, sub[i][1] + (sub[k][1] - sub[i][1]) * u, ys[i] + (ys[k] - ys[i]) * u]; let lo = 0;
        const N = Math.max(4, Math.ceil(Math.hypot(sub[k][0] - sub[i][0], sub[k][1] - sub[i][1]) / .8)); for (let n = 1; n <= N; n++) { const p = at(n / N); if (!free(p[0] - dz * off, p[1] + dx * off, p[2], SOLID)) break; lo = n / N; } return lo > .06 ? at(lo) : null;
      };
      if (/^(motorway|trunk)(_link)?$/.test(r.c)) {
        for (const side of [-1,1]) { if (due()) { yield; mark = performance.now(); } clipped(side*(width/2-.37), (sb, yb) => paint(a,()=>ribbon(a,sb,yb,.15,side*(width/2-.37),
          new THREE.Color(side===-direction(r) || !info.oneway ? 0xffc936 : 0xfff9e9),.072+up,H,floor))); }
        for(let lane=1;lane<Math.min(info.lanes,7);lane++) { if (due()) { yield; mark = performance.now(); } const off = width*(lane/info.lanes-.5);
          clipped(off, (sb, yb) => paint(a,()=>dashed(a,sb,yb,.19,new THREE.Color(0xfffdf8),.095+up,H,off,floor))); }
      }
      // Barriers: both sides of every highway, and along any road once it stands more than 1.1 m above the land beside it. They open where another road joins.
      { const fast = r.c === 'motorway' || r.c === 'trunk' && (!tile.country || r.oneway === 'yes' && !tile.town), edge = width / 2 + (info.sidewalk !== 'none' ? 1.66 : 0.28); const passes = cls.car && /^(trunk|primary|secondary|tertiary|unclassified)$/.test(r.c) && !r.dirt;
        for (const side of [-1, 1]) { if (due()) { yield; mark = performance.now(); } const off = side * edge, open = sub.map((q, i) => { if (fast) return false; if (!deck && !passes) return true; const p0 = sub[Math.max(0, i - 1)], p1 = sub[Math.min(sub.length - 1, i + 1)], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, nx = -(p1[1] - p0[1]) / L, nz = (p1[0] - p0[0]) / L; if (deck) return ys[i] - height(q[0] + nx * (off + side), q[1] + nz * (off + side)) < 1.1; return !fallsAway(d => height(q[0] + nx * (off + side * d), q[1] + nz * (off + side * d)), ys[i]); });
          if (!deck && passes) steady(open);
          clipped(off, (sb, yb, i0) => { for (let i = 0; i < sb.length - 1;) { if (open[i0 + i] || open[i0 + i + 1]) { i++; continue; } let j = i + 1; while (j + 1 < sb.length && !open[i0 + j + 1]) j++; const s2 = cut(sb, i, j), y2 = yb.slice(i, j + 1);
            if (i === 0) { const p = reach(i0, i0 - 1, off); if (p) { s2.unshift([p[0], p[1]]); y2.unshift(p[2]); } } if (j === sb.length - 1) { const p = reach(i0 + j, i0 + j + 1, off); if (p) { s2.push([p[0], p[1]]); y2.push(p[2]); } } { let L = 0; for (let m = 1; m < s2.length; m++) L += Math.hypot(s2[m][0] - s2[m - 1][0], s2[m][1] - s2[m - 1][1]); if (L < 4 && !(fast && L > .08 && [s2[0], s2.at(-1)].some(([x,z])=>x===0||z===0||x===(tile.size||1000)||z===(tile.size||1000)))) { i = j; continue; } }   // a stump of barrier on its own guards nothing
            if (r.c === 'motorway' || bridge || r.c === 'motorway_link') { finish(a,FINISH.barrier,()=>barrier(a, s2, y2, off, H, floor)); if (decks) { const F = footing(s2, y2, off, H, floor); (decks.paint ||= []).push(s2.map((q, m) => { const [tx, tz] = tangent(s2, m); return [q[0] - tz * off, q[1] + tx * off, F[m]]; })); } } else finish(a,FINISH.guardrail,()=>guardrail(a, s2, y2, off, H, floor)); decks?.wall(s2, footing(s2,y2,off,H,floor), off, r.c === 'motorway' || bridge || r.c === 'motorway_link' ? [JERSEY[4][0], JERSEY[4][1]] : null); i = j; } }, SOLID); } }
      if (/^(motorway|trunk)(_link)?$/.test(r.c)) { /* painted above */ } else if(cls.w>=6 && !cobble && !r.dirt){
        const arterial=MAJOR.has(r.c)||r.c==='tertiary',lanesW=laneWidth(r),bay=bayWidth(r)>0;
        const lanes=info.source==='mapped'?info.lanes:info.oneway?info.lanes:2;
        if(arterial){
          for(const side of [-1,1]){
            const off=side*(bay?lanesW/2:width/2-.24);
            clipped(off,(sb,yb)=>paint(a,()=>ribbon(a,sb,yb,.12,off,new THREE.Color(0xece9de),.082+up,H,floor)));
          }
        }
        for(let lane=1;lane<Math.min(7,lanes);lane++){
          if (due()) { yield; mark = performance.now(); }
          const off=lanesW*(lane/lanes-.5);
          clipped(off,(sb,yb)=>paint(a,()=>dashed(a,sb,yb,arterial?.16:.105,new THREE.Color(arterial?0xfffdf4:0xc7c5b9),.086+up,H,off,floor)));
        }
      }
    }
  }
  yield; arrows(tile, height, out); yield; const crossingsBuilt=yield* layCrossings(tile,height,out,decks,cross);
  // A raised but locally connected junction has one rendered surface. Fit
  // overlapping road tops only where the actual junction triangle exists at
  // the same grade, leaving unrelated decks/bridge soffits and all other
  // surveyed road profiles untouched. Sync tracked physical triangle Ys.
  let work=0;for(const {a,r,start,end} of raisedJunctionRibbons)for(let v=start;v<end;v+=3){
    if(++work%256===0&&due()){yield;mark=performance.now();}
    const top=crossingsBuilt.patches.at(a.p[v],a.p[v+2],a.p[v+1],r.id);
    if(top!==null)a.p[v+1]=top-.018;
  }
  // Connected ribbons are sampled more coarsely than the junction field.
  // Remove residual interpolation humps under its finer triangles only at
  // covered vertices. Apply one bounded correction per shared vertex;
  // the outside vertices keep their original surveyed boundary.
  for(const {a,r,firstIndex,endIndex} of raisedJunctionRibbons){
    const adjust=new Map();
    for(let i=firstIndex;i<endIndex;i+=3){
      if(++work%192===0&&due()){yield;mark=performance.now();}
      const Q=a.i.slice(i,i+3).map(q=>q*3),P=Q.map(q=>a.p.slice(q,q+3));
      const inside=P.map(p=>crossingsBuilt.patches.at(p[0],p[2],p[1],r.id)!==null);if(!inside.some(Boolean))continue;
      let drop=0;
      for(const w of [[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3],[.5,.25,.25],[.25,.5,.25],[.25,.25,.5]]){
        const weight=w.reduce((sum,v,k)=>sum+(inside[k]?v:0),0);if(weight<.1)continue;
        const x=P[0][0]*w[0]+P[1][0]*w[1]+P[2][0]*w[2],y=P[0][1]*w[0]+P[1][1]*w[1]+P[2][1]*w[2],z=P[0][2]*w[0]+P[1][2]*w[1]+P[2][2]*w[2],top=crossingsBuilt.patches.at(x,z,y,r.id);
        if(top!==null)drop=Math.max(drop,(y-top+.018)/weight);
      }
      if(drop>0)for(let k=0;k<3;k++)if(inside[k])adjust.set(Q[k],Math.max(adjust.get(Q[k])||0,Math.min(.38,drop)));
    }
    for(const [q,drop] of adjust)a.p[q+1]-=drop;
  }
  decks?.syncTracked?.();
  roadEnds(tile, height, out, decks,E);
  // Raised roads meet at every angle and width: a fan of asphalt between the corners of their ends closes the slivers you would see through, or drop through.
  for (const l of joins.values()) for (const top of l) { if (top.done) continue; const g = l.filter(o => !o.done && Math.abs(o.y - top.y) < .5); for (const o of g) o.done = true; if (g.length < 2) continue;
    if(crossingsBuilt.patches.at(top.x,top.z,top.y,top.r.id)!==null)continue;
    const { a, x, z, y, col, r } = top, ring = g.flatMap(o => o.c.map(c => [c[0], c[2], c[1]])).sort((p, q) => Math.atan2(p[1] - z, p[0] - x) - Math.atan2(q[1] - z, q[0] - x)), at = a.p.length / 3, first = a.i.length, start = a.p.length;
    a.p.push(x, y - .012, z); a.c.push(col.r, col.g, col.b); for (const c of ring) { a.p.push(c[0], c[2] - .012, c[1]); a.c.push(col.r, col.g, col.b); }
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], turn = (p[0] - x) * (q[1] - z) - (p[1] - z) * (q[0] - x); if (turn > .02) a.i.push(at, at + 1 + (i + 1) % ring.length, at + 1 + i); }
    if (a.i.length > first) { (a.bands ||= []).push([start, a.p.length, 1, 0, 0]); decks?.add(a, first, {id:r.id,ids:g.map(o=>o.r.id)});
      // A high join fan is part of the same concrete flyover slab. A
      // front-sided triangle rendered from below otherwise vanishes. The
      // inverted underside is VISUAL only; do not register it as road floor.
      if(y-height(x,z)>2.3&&g.some(o=>o.r.deck||o.r.bridge&&o.r.bridge!=='no')){
        const triangles=a.i.slice(first),bottom=a.p.length/3;
        for(let k=start;k<start+(ring.length+1)*3;k+=3){a.p.push(a.p[k],a.p[k+1]-SLAB,a.p[k+2]);a.c.push(.34,.33,.31);}
        for(let k=0;k<triangles.length;k+=3){const [A,B,C]=triangles.slice(k,k+3).map(v=>v-at+bottom);a.i.push(A,C,B);}
      }
    } }
  return out;
}
/* A junction is a vertex shared by three or more drivable road segments (counting both sides of a through road). What is laid there is in junctions.js. */
export function junctionNodes(tile) {
  const m = new Map();
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || r.tunnel === 'yes' || (r.bridge && r.bridge !== 'no' && !r.deck)) continue;
    const dv = deckVerts(r), info = laneInfo(r), w = carriageWidth(r);
    for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1]; let n = m.get(k); if (!n) m.set(k, n = { x: r.p[i] / 10, z: r.p[i + 1] / 10, deg: 0, w: 0, major: false, street: false, dirt: true }); n.dirt = n.dirt && !!r.dirt; n.street = n.street || !/^(motorway|trunk)(_link)?$/.test(r.c); n.deg += (i === 0 || i === r.p.length - 2) ? 1 : 2; n.w = Math.max(n.w, w); if (dv) n.y = Math.max(n.y ?? -1e9, dv[i / 2]); n.major = n.major || MAJOR.has(r.c); }
  }
  return [...m.values()].filter(n => n.deg >= 3 && n.street);   // a merge or diverge between motorways and their links needs no round patch: the ribbons already join
}
/* Lane arrows on the way in to a junction, where there are two lanes or more. The stop lines, signs and STOP on the tar are in stops.js, which knows who has right of way. */
function arrows(tile, height, out) {
  const nodes = junctionNodes(tile), at = new Map(); for (const n of nodes) at.set(Math.round(n.x * 10) + ',' + Math.round(n.z * 10), n);
  const white = new THREE.Color(0xe9e6da);
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 5 || r.dirt || /^(motorway|trunk)/.test(r.c) || r.tunnel === 'yes' || (r.bridge && r.bridge !== 'no') || r.deck || r.p.length < 4) continue;
    const info = laneInfo(r), width = laneWidth(r), n = r.p.length;
    for (const end of [0, 1]) {
      const i = end ? n - 2 : 0, j = end ? n - 4 : 2, n0 = at.get(r.p[i] + ',' + r.p[i + 1]); if (!n0) continue;
      if (info.oneway && !end) continue;
      const px = r.p[i] / 10, pz = r.p[i + 1] / 10, qx = r.p[j] / 10, qz = r.p[j + 1] / 10, L = Math.hypot(qx - px, qz - pz); if (L < n0.w * 0.55 + 6) continue;
      const dx = (qx - px) / L, dz = (qz - pz) / L, D = n0.w * 0.5 * 1.05 + 0.9, lx = -dz, lz = dx;   // outward direction, and the left of a vehicle driving in
      const span = info.oneway ? [-width / 2 + 0.2, width / 2 - 0.2] : [0.15, width / 2 - 0.25];
      const lanes = info.oneway ? info.lanes : Math.floor(info.lanes / 2); if (lanes < 2 || lanes > 4 || L < D + 16) continue;   // two lanes or more: an arrow in each, the kerb lane's also points left
      for (let k = 0; k < lanes; k++) { const s = span[0] + (span[1] - span[0]) * (k + .5) / lanes, x = px + dx * (D + 11) + lx * s, z = pz + dz * (D + 11) + lz * s; paint(out.minor, () => laneArrow(out.minor, x, z, -dx, -dz, k === lanes - 1, height, white)); }
    }
  }
}
/* a lane arrow 4 m long, foot at (x, z), pointing along (dx, dz); `left` adds the branch for the turn */
function laneArrow(a, x, z, dx, dz, left, height, col) {
  const lx = dz, lz = -dx, piece = pts => { const b = a.p.length / 3; for (const [u, v] of pts) { const X = x + dx * u + lx * v, Z = z + dz * u + lz * v; a.p.push(X, height(X, Z) + .115, Z); a.c.push(col.r, col.g, col.b); } for (let i = 1; i < pts.length - 1; i++) { const [p, q, r] = [pts[0], pts[i], pts[i + 1]], up = (q[0] - p[0]) * (r[1] - p[1]) > (q[1] - p[1]) * (r[0] - p[0]); a.i.push(b, b + i + (up ? 0 : 1), b + i + (up ? 1 : 0)); } };
  piece([[0, -.075], [2.7, -.075], [2.7, .075], [0, .075]]); piece([[2.7, -.32], [4, 0], [2.7, .32]]);
  if (left) { piece([[1.05, .05], [1.75, .62], [1.93, .62], [1.3, .05]]); piece([[1.45, .6], [1.84, 1.15], [2.2, .6]]); }
}
const quad = (a, p, col) => { const b = a.p.length / 3; for (const q of p) { a.p.push(...q); a.c.push(...col); } a.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
/** An upright box: centre (x, z), foot y, along (dx, dz). */
export function post(a, x, y, z, dx, dz, along, across, h, col) {
  const nx = -dz, nz = dx, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + dx * along / 2 * u + nx * across / 2 * v, z + dz * along / 2 * u + nz * across / 2 * v]), dark = col.map(v => v * 0.72);
  quad(a, [3, 2, 1, 0].map(i => [c[i][0], y + h, c[i][1]]), col); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; quad(a, [[p[0], y, p[1]], [p[0], y + h, p[1]], [q[0], y + h, q[1]], [q[0], y, q[1]]], i & 1 ? col : dark); }
}
/* a round column of cast concrete, a little thicker at the foot */
export function column(a, x, y0, z, y1, r0, r1, col, n = 12) {
  const b = a.p.length / 3, dark = col.map(v => v * .82); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); a.p.push(x + c * r0, y0, z + s * r0, x + c * r1, y1, z + s * r1); a.c.push(...dark, ...col); }
  for (let i = 0; i < n; i++) { const p = b + i * 2, q = b + (i + 1) % n * 2; a.i.push(p, p + 1, q, q, p + 1, q + 1); }
}
/* the beam across the top of the columns: full depth over them, thinner towards its tips, as they are cast */
function crosshead(a, x, top, z, dx, dz, half, legs, col) {
  const nx = -dz, nz = dx, t = .62, at = [-half, -legs - .55, legs + .55, half], deep = [.42, .85, .85, .42], ring = at.map((o, i) => [[-t, top], [t, top], [t, top - deep[i]], [-t, top - deep[i]]].map(([u, y]) => [x + nx * o + dx * u, y, z + nz * o + dz * u])), dark = col.map(v => v * .78);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) quad(a, [ring[i][k], ring[i][(k + 1) % 4], ring[i + 1][(k + 1) % 4], ring[i + 1][k]], k === 2 ? dark : col); quad(a, [ring[0][3], ring[0][2], ring[0][1], ring[0][0]], col); quad(a, ring[3], col);
}
/* what you see from below: concrete beams running with the road, SLAB under the tar and GIRDER deep */
export const SLAB = .48, GIRDER = .5;
function girders(a, sub, ys, width) {
  const n = Math.max(2, Math.round(width / 2.7)), side = [.43, .42, .39], low = [.3, .29, .27]; for (let g = 0; g < n; g++) { const o = (width - 1.3) * (n > 1 ? g / (n - 1) - .5 : 0), b = a.p.length / 3;
    for (let i = 0; i < sub.length; i++) { const [dx, dz] = tangent(sub, i), y = ys[i] - SLAB + .02; for (const [u, v, c] of [[-.3, 0, side], [-.24, -GIRDER, low], [.24, -GIRDER, low], [.3, 0, side]]) { const q = o + u; a.p.push(sub[i][0] - dz * q, y + v, sub[i][1] + dx * q); a.c.push(...c); } if (i) for (let k = 0; k < 3; k++) { const p = b + (i - 1) * 4 + k, r = b + i * 4 + k; a.i.push(p, p + 1, r, p + 1, r + 1, r); } } }
}
// Bridge supports: a crosshead on round columns every 24 m, wherever the deck is high enough and no road runs through the spot.
function piers(a, sub, ys, width, height, ix, decks) {
  const DEEP = SLAB + GIRDER; let run = 12; for (let i = 1; i < sub.length - 1; i++) {
    const dx0 = sub[i][0] - sub[i - 1][0], dz0 = sub[i][1] - sub[i - 1][1], L = Math.hypot(dx0, dz0) || 1; run += L; if (run < 24) continue; const [x, z] = sub[i], g = height(x, z); if (ys[i] - g < 3.4 || g < -3) continue; const dx = dx0 / L, dz = dz0 / L, half = Math.max(0.1, width * 0.27);
    const feet = (width > 13 ? [-half * 1.15, 0, half * 1.15] : width > 7 ? [-half, half] : [0]).map(o => [x - dz * o, z + dx * o]); if (feet.some(f => ix.below(f[0], f[1], 1.9, ys[i] - 2.4))) continue; if ([-.45, -.3, -.15, 0, .15, .3, .45].some(u => ix.between(x - dz * width * u, z + dx * width * u, .3, ys[i] - DEEP - 5.3, ys[i] - .9))) continue; run = 0;   // clear of every carriageway underneath, bridges included, with room for its kerb and barrier, and air under the beam
    crosshead(a, x, ys[i] - DEEP + .04, z, dx, dz, width * .45, feet.length > 1 ? (feet.length > 2 ? half * 1.15 : half) : .1, [.47, .46, .43]); for (const f of feet) { const y = height(f[0], f[1]), top = ys[i] - DEEP - .7, R = Math.min(.75, .5 + (top - y) * .018); column(a, f[0], y - .5, f[1], top, R * 1.06, R, [.49, .48, .45]); post(a, f[0], y - .5, f[1], dx, dz, R * 2 + .7, R * 2 + .7, .68, [.42, .41, .38]); if (decks) (decks.columns ||= []).push([f[0], y, f[1], Math.atan2(dx, dz), top - y, i]); }
  }
}
/* busy(x, z, y): another carriageway lies here, at this level or not a storey below. Two roads that are one surface have no wall between them, and no wall stands in the lane of the lower one. */
function retaining(a, sub, ys, half, height, decks, busy = () => false) {
  for (const [i, j] of [[0, 1], [sub.length - 1, sub.length - 2]]) {   // the abutment: closes the fill where the bridge takes over
    const [x, z] = sub[i], L = Math.hypot(x - sub[j][0], z - sub[j][1]) || 1, ux = (x - sub[j][0]) / L, uz = (z - sub[j][1]) / L, l = [x - uz * half, z + ux * half], r = [x + uz * half, z - ux * half], foot = Math.min(height(...l), height(...r), height(x, z)); if (ys[i] - foot < 0.4 || [.15, .5, .85].some(t => busy(l[0] + (r[0] - l[0]) * t, l[1] + (r[1] - l[1]) * t, ys[i] - 1.8))) continue;   // a road running through under it keeps its way; the bridge that goes on from here at the same height does not count
    quad(a, [[r[0], foot - 0.4, r[1]], [r[0], ys[i] - 0.02, r[1]], [l[0], ys[i] - 0.02, l[1]], [l[0], foot - 0.4, l[1]]], [0.44, 0.43, 0.4]);
  }
  for (const side of [-1, 1]) { let prev = null;
    for (let i = 0; i < sub.length; i++) { const [tx, tz] = tangent(sub, i), x = sub[i][0] - tz * half * side, z = sub[i][1] + tx * half * side, g = height(x, z), cur = [x, z, ys[i] + 0.06, Math.min(g, ys[i]) - 0.35, ys[i] - g]; if (busy(x, z, ys[i]) || prev && [.25, .5, .75].some(t => busy(prev[0] + (x - prev[0]) * t, prev[1] + (z - prev[1]) * t, ys[i - 1] + (ys[i] - ys[i - 1]) * t))) { prev = busy(x, z, ys[i]) ? null : cur; continue; }
      if (prev && (cur[4] > 0.16 || prev[4] > 0.16)) { const c = 0.47 + (i % 2) * 0.012, q = [[prev[0], prev[2], prev[1]], [cur[0], cur[2], cur[1]], [cur[0], cur[3], cur[1]], [prev[0], prev[3], prev[1]]]; quad(a, side < 0 ? q : q.reverse(), [c, c * 0.97, c * 0.91]); if(decks&&Math.max(cur[4],prev[4])>.48)decks.retain(prev,cur); }
      prev = cur; } }
}
// Where a road ends for good (tools/world/bake_decks.mjs `ends`): a turning circle with a kerb, a yard gate, or a closed road. Never just a cut edge.
function roadEnds(tile, height, out, decks,E) {
  const a = out.minor, kerb = [0.8, 0.79, 0.75], tar = new THREE.Color(0x706b63);
  for (let i = 0; i < E.length; i += 7) { const x = E[i] / 10, z = E[i + 1] / 10, dx = E[i + 2] / 100, dz = E[i + 3] / 100, hw = E[i + 4] / 10, R = E[i + 5] / 10, kind = E[i + 6], nx = -dz, nz = dx, Y = (u, v) => height(u, v);
    if (kind === 0) {
      if (R > hw + 0.6) { const push = R * 0.35, cx = x + dx * push * 0, cz = z + dz * push * 0, base = a.p.length / 3, n = 24; a.p.push(cx, Y(cx, cz) + 0.075, cz); a.c.push(tar.r, tar.g, tar.b);
        for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, u = cx + Math.cos(t) * R, v = cz + Math.sin(t) * R; a.p.push(u, Y(u, v) + 0.075, v); a.c.push(tar.r, tar.g, tar.b); } for (let k = 0; k < n; k++) a.i.push(base, base + 1 + (k + 1) % n, base + 1 + k);
        for (const [r0, r1, lift, c] of [[R, R + 0.2, 0.2, kerb], [R + 0.2, R + 1.7, 0.17, [0.55, 0.54, 0.5]]]) for (let k = 0; k < 40; k++) { const t0 = k / 40 * Math.PI * 2, t1 = (k + 1) / 40 * Math.PI * 2, tm = (t0 + t1) / 2, back = Math.cos(tm) * dx + Math.sin(tm) * dz, sideways = Math.abs(Math.cos(tm) * nx + Math.sin(tm) * nz) * R; if (back < 0 && sideways < hw + 0.5) continue;
          const P = [[t0, r0], [t1, r0], [t1, r1], [t0, r1]].map(([t, r]) => { const u = cx + Math.cos(t) * r, v = cz + Math.sin(t) * r; return [u, Y(u, v) + lift, v]; }); quad(a, P, c); if (r0 === R) quad(a, [[t0, 0], [t1, 0], [t1, 1], [t0, 1]].map(([t, top]) => { const u = cx + Math.cos(t) * R, v = cz + Math.sin(t) * R; return [u, Y(u, v) + (top ? lift : 0.02), v]; }), kerb); }
      } else { for (let o = -hw + 0.1; o < hw; o += 0.8) post(a, x + dx * 0.25 + nx * (o + 0.35), Y(x, z) - 0.05, z + dz * 0.25 + nz * (o + 0.35), nx, nz, 0.78, 0.2, 0.24, kerb); }
    } else if (kind === 1) {
      const gx = x + dx * 0.4, gz = z + dz * 0.4, w = hw + 0.35; for (const s of [-1, 1]) { const u = gx + nx * w * s, v = gz + nz * w * s; post(a, u, Y(u, v) - 0.3, v, nx, nz, 0.42, 0.42, 2.35, [0.62, 0.57, 0.5]); }
      const y0 = Y(gx, gz); for (const h of [0.25, 1.75]) post(a, gx, y0 + h, gz, nx, nz, w * 2 - 0.4, 0.06, 0.07, [0.12, 0.13, 0.13]); for (let o = -w + 0.42; o < w - 0.3; o += 0.32) post(a, gx + nx * o, y0 + 0.1, gz + nz * o, nx, nz, 0.045, 0.045, 1.8, [0.13, 0.14, 0.14]); decks?.wall([[gx - nx * w, gz - nz * w], [gx + nx * w, gz + nz * w]], [y0, y0], 0);
    } else {
      const gx = x - dx * 1.5, gz = z - dz * 1.5, y0 = Y(gx, gz); for (let o = -hw + 0.9; o < hw; o += 2.05) post(a, gx + nx * o, y0 - 0.05, gz + nz * o, nx, nz, 1.95, 0.5, 0.85, [0.66, 0.65, 0.62]);
      const bx = gx + dx * 1.1, bz = gz + dz * 1.1; for (let o = -hw + 0.3, k = 0; o < hw - 0.2; o += 0.6, k++) post(a, bx + nx * (o + 0.3), y0 + 0.95, bz + nz * (o + 0.3), nx, nz, 0.6, 0.08, 0.5, k & 1 ? [0.92, 0.9, 0.86] : [0.68, 0.09, 0.07]); for (const s of [-0.8, 0.8]) post(a, bx + nx * hw * s, y0, bz + nz * hw * s, nx, nz, 0.1, 0.14, 1.5, [0.3, 0.3, 0.3]);
      decks?.wall([[gx - nx * hw, gz - nz * hw], [gx + nx * hw, gz + nz * hw]], [y0, y0], 0);
    } }
}
export const acc = () => ({ p: [], c: [], i: [] });
/* What a stretch of ribbon is made of, for the road shader (finish.js): the third number of aRoad. */
export const FINISH = { tar: 0, cobble: 1, paver: 2, gravel: 3, paint: 4, kerb: 6, barrier: 7, guardrail: 8 };
/* everything `draw` adds to `a` gets this finish; bare tar has no lanes and so no wheel tracks */
export function finish(a, kind, draw) { const s = a.p.length; draw(); if (a.p.length > s) (a.bands ||= []).push([s, a.p.length, kind === FINISH.tar ? .01 : 0, kind, 0]); }
const paint = (a, draw) => finish(a, FINISH.paint, draw);
/* Direction of travel at a point of a centre line. `t0` and `t1` on the line override its two ends, so two pieces that meet at a bend share one cross-cut and leave no wedge between them. */
export function tangent(pts, i) {
  const own = i === 0 ? pts.t0 : i === pts.length - 1 ? pts.t1 : null; if (own) return own;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)], dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) || 1; if (i === 0 || i === pts.length - 1) return [dx / L, dz / L];
  const q = pts[i], u = p1[0] - q[0], v = p1[1] - q[1], k = Math.max(.72, Math.abs(u * dx + v * dz) / (Math.hypot(u, v) * L || 1)), p = q[0] - p0[0], r = q[1] - p0[1], k2 = Math.max(.72, Math.abs(p * dx + r * dz) / (Math.hypot(p, r) * L || 1)), m = Math.min(k, k2) || 1; return [dx / L / m, dz / L / m];   // longer on a bend, so the street keeps its width through it
}
/* points i..j of a line, keeping its end directions */
export function cut(pts, i, j) { const o = pts.slice(i, j + 1); o.t0 = tangent(pts, i); o.t1 = tangent(pts, j); return o; }
/* At every point where pieces of road end, pair the two that continue each other best and give both the bisecting direction. Map: road -> [start direction, end direction]. */
export function endMitres(tile) {
  const at = new Map(), out = new Map();
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || r.tunnel === 'yes' || r.tunnel === 'building_passage' || r.p.length < 4) continue; const n = r.p.length;
    for (const e of [0, 1]) { const i = e ? n - 2 : 0; let j = i; do j += e ? -2 : 2; while (j > 0 && j < n - 2 && r.p[j] === r.p[i] && r.p[j + 1] === r.p[i + 1]); const x = r.p[j] - r.p[i], z = r.p[j + 1] - r.p[i + 1], L = Math.hypot(x, z); if (L < 1) continue; const k = r.p[i] + ',' + r.p[i + 1]; (at.get(k) || at.set(k, []).get(k)).push({ r, e, x: x / L, z: z / L }); }
  }
  for (const l of at.values()) {
    if (l.length < 2) continue; const pairs = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const d = l[i].x * l[j].x + l[i].z * l[j].z; if (d < -0.3 && l[i].r !== l[j].r) pairs.push([d, l[i], l[j]]); }
    pairs.sort((a, b) => a[0] - b[0]); const used = new Set();
    const two = []; for (const [, a, b] of pairs) if (!used.has(a) && !used.has(b)) { used.add(a); used.add(b); two.push([a, b], [b, a]); }
    for (const [, a, b] of pairs) for (const [p, q] of [[a, b], [b, a]]) if (!used.has(p)) { used.add(p); two.push([p, q]); }   // the odd one out at a fork is cut to fit the road it leaves
    {
      for (const [p, q] of two) { const s = p.e ? -1 : 1, x = (p.x - q.x) * s, z = (p.z - q.z) * s, L = Math.hypot(x, z) || 1, k = Math.max(.6, Math.abs(p.x * x + p.z * z) / L); const m = out.get(p.r) || out.set(p.r, [null, null]).get(p.r); m[p.e] = [x / L / k, z / L / k]; } }   // longer on a slant, so the road keeps its width through the cut
  }
  // at the border of a square the other half is not here to pair with: both halves cut along the border itself, and so they meet
  for (const l of at.values()) for (const p of l) { const n = p.r.p.length, i = p.e ? n - 2 : 0, X = p.r.p[i], Z = p.r.p[i + 1], ex = X === 0 || X === 10000, ez = Z === 0 || Z === 10000; if (ex === ez || out.get(p.r)?.[p.e]) continue; const s = p.e ? -1 : 1, c = Math.abs(ex ? p.x : p.z); if (c < .6) continue; const m = out.get(p.r) || out.set(p.r, [null, null]).get(p.r); m[p.e] = ex ? [Math.sign(p.x) * s / c, 0] : [0, Math.sign(p.z) * s / c]; }
  return out;
}
export function resample(pts, maxLen) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / maxLen)); for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
  return out;
}
/* fall: how much lower the side furthest from the middle of the street lies, so that a pavement runs out level with the ground behind it and does not end in a step */
/* The map gives a slip road as a handful of straight pieces, which drew its edge lines with corners in them. The big roads and their ramps are bent round those corners before anything is made of them, so tar, lines, rails, ground
   and traffic all follow the same curve. A point shared with another road stays where it is, nothing moves more than .9 m, and the heights baked every five metres keep their places. */
export function soften(tile) {
  const used = new Map(), key = (x, z) => x + ',' + z; for (const l of [tile.roads, tile.near || []]) for (const r of l) for (let i = 0; i < r.p.length; i += 2) { const k = key(r.p[i], r.p[i + 1]); used.set(k, (used.get(k) || 0) + 1); }
  for (const r of tile.roads) {
    if (!/^(motorway|trunk|primary|secondary)(_link)?$/.test(r.c) || r.p.length < 6) continue; const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]);
    let bend = 0; for (let i = 1; i < pts.length - 1; i++) { const ax = pts[i][0] - pts[i - 1][0], az = pts[i][1] - pts[i - 1][1], bx = pts[i + 1][0] - pts[i][0], bz = pts[i + 1][1] - pts[i][1]; bend = Math.max(bend, Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz))); } if (bend < .07) continue;
    const from = resample(pts, 5); let s = from.map(p => [p[0], p[1]]); if (r.deck && r.deck.length !== s.length) continue;
    const hold = from.map((p, i) => !i || i === from.length - 1 || used.get(key(Math.round(p[0] * 10), Math.round(p[1] * 10))) > 1);
    for (let n = 0; n < 7; n++) s = s.map((p, i) => { if (hold[i]) return p; let x = (s[i - 1][0] + 2 * p[0] + s[i + 1][0]) / 4, z = (s[i - 1][1] + 2 * p[1] + s[i + 1][1]) / 4; const dx = x - from[i][0], dz = z - from[i][1], d = Math.hypot(dx, dz); if (d > .9) { x = from[i][0] + dx / d * .9; z = from[i][1] + dz / d * .9; } return [x, z]; });
    if (resample(s, 5).length !== from.length) { /* a hair over five metres would shift every height after it */ for (let i = 1; i < s.length; i++) if (Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]) > 5) s[i - 1] = from[i - 1], s[i] = from[i]; if (resample(s, 5).length !== from.length) continue; }
    r.p = s.flatMap((p, i) => hold[i] ? [Math.round(p[0] * 10), Math.round(p[1] * 10)] : [p[0] * 10, p[1] * 10]);
  }
  return tile;
}
export function ribbon(a, pts, ys, w, offset, col, lift, H, floor, fall = 0) {
  const base = a.p.length / 3;
  for (let i = 0; i < pts.length; i++) {
    const [dx, dz] = tangent(pts, i);
    const nx = -dz, nz = dx, y = ys[i] + lift;
    for (const s of [-1, 1]) { const x = pts[i][0] + nx * (offset + s * w / 2), z = pts[i][1] + nz * (offset + s * w / 2); a.p.push(x, H ? H(x, z) + 0.03 + lift - (s * offset > 0 ? fall : 0) : floor ? Math.max(y, floor(x, z)) : y, z); a.c.push(col.r, col.g, col.b); }
  }
  for (let i = 0; i < pts.length - 1; i++) { const q = base + i * 2; a.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
}
/* the face of a kerb: from its top edge (`from`, metres off the line) down into the tar at `to`. Without it a kerb is a strip in the air, with the soil under the street showing beside it. In its own shade, as faces are. */
const FACE = new THREE.Color(0x77746b);
export function upstand(a, pts, ys, from, to, lift, H, drop = .19) {
  const base = a.p.length / 3; for (let i = 0; i < pts.length; i++) { const [dx, dz] = tangent(pts, i), at = o => [pts[i][0] - dz * o, pts[i][1] + dx * o], t = at(from), top = H ? H(t[0], t[1]) + .03 + lift : ys[i] + lift; for (const o of from < to ? [from, to] : [to, from]) { const q = at(o); a.p.push(q[0], o === from ? top : top - drop, q[1]); a.c.push(FACE.r, FACE.g, FACE.b); } }
  for (let i = 0; i < pts.length - 1; i++) { const q = base + i * 2; a.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
}
/* vertical-ish banks on both sides, going down 1.2 m, so a road on a slope never floats */
export function bank(a, pts, ys, half, col) {
  for (const side of [-1, 1]) {
    const base = a.p.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const [dx, dz] = tangent(pts, i);
      const x = pts[i][0] - dz * half * side, z = pts[i][1] + dx * half * side;
      a.p.push(x, ys[i] + 0.02, z, x - dz * 0.5 * side, ys[i] - 1.2, z + dx * 0.5 * side); a.c.push(col.r, col.g, col.b, col.r * 0.8, col.g * 0.8, col.b * 0.8);
    }
    for (let i = 0; i < pts.length - 1; i++) { const q = base + i * 2; if (side > 0) a.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else a.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
}
// Fold a roadside strip down on both sides. Use the same offset normals as the deck.
const edgeY=(x,z,y,H,floor)=>H?H(x,z)+.03:floor?Math.max(y,floor(x,z)):y;
/* how high a barrier's foot stands at every station. It belongs to the road, so it takes the level of the carriageway just inside it, evened out along the way; the bumps of the land beside it only count once they would bury it. */
export function footing(pts,ys,offset,H,floor){
  if(!H)return pts.map((p,i)=>{const [dx,dz]=tangent(pts,i);return edgeY(p[0]-dz*offset,p[1]+dx*offset,ys[i],H,floor);});
  const e=Math.sign(offset),inner=pts.map((p,i)=>{const [dx,dz]=tangent(pts,i),o=offset-e*1.3;return H(p[0]-dz*o,p[1]+dx*o)+.03;}),W=[.24,.19,.12,.07];
  return pts.map((p,i)=>{let v=0,w=0;for(let k=-3;k<4;k++){const m=Math.min(3,i,pts.length-1-i);if(Math.abs(k)>m)continue;v+=inner[i+k]*W[Math.abs(k)];w+=W[Math.abs(k)];}const [dx,dz]=tangent(pts,i);return Math.max(v/w,H(p[0]-dz*offset,p[1]+dx*offset)-.32);});
}
/* a moulded concrete safety barrier: wide foot, sloped face, narrow top, closed at both ends */
const JERSEY=[[-.29,-.3,.12],[-.29,.09,.2],[-.13,.34,.29],[-.09,.82,.36],[.09,.82,.36],[.13,.34,.29],[.29,.09,.2],[.29,-.3,.12]];
function barrier(a,pts,ys,offset,H,floor){
  const foot=footing(pts,ys,offset,H,floor),base=a.p.length/3,n=JERSEY.length;
  for(let i=0;i<pts.length;i++){
    const [dx,dz]=tangent(pts,i),x=pts[i][0]-dz*offset,z=pts[i][1]+dx*offset,y=foot[i];
    for(const [o,h,c] of JERSEY){a.p.push(x-dz*o,y+h,z+dx*o);a.c.push(c,c*.97,c*.91);}
    if(i)for(let k=0;k<n-1;k++){const p=base+(i-1)*n+k,q=base+i*n+k;a.i.push(p,p+1,q,p+1,q+1,q);}
  }
  for(const e of [0,pts.length-1]){const b=base+e*n;for(let k=1;k<n-1;k++)e?a.i.push(b,b+k,b+k+1):a.i.push(b,b+k+1,b+k);}
}
/* does the land drop off beside a road? `at(d)` is its height d metres past the edge. A bank you would roll down, or the sea. */
export function fallsAway(at, y) { const a = at(3), b = at(7), c = at(13); return y - a > .55 && y - b > 1.5 || y - b > 1.9 || y - c > 3.6 && y - b > 1 || c < .1 && y - c > 1; }
/* a rail is worth putting up for three stations or more; a gap of one or two is closed. `open` is changed in place. */
export function steady(open) { const runs = v => { for (let i = 0; i < open.length;) { let j = i; while (j < open.length && open[j] === open[i]) j++; if (open[i] === v && j - i < 3 && (v ? i > 0 && j < open.length : true)) open.fill(!v, i, j); i = j; } }; runs(true); runs(false); return open; }
/* steel guardrail: a ribbed beam on posts, for ordinary roads */
const BEAM=[[-.05,.43,.42],[-.05,.75,.62],[.05,.75,.66],[.05,.43,.42]];
function guardrail(a,pts,ys,offset,H,floor){
  const foot=footing(pts,ys,offset,H,floor),base=a.p.length/3,n=BEAM.length;let run=9;
  for(let i=0;i<pts.length;i++){
    const [dx,dz]=tangent(pts,i),x=pts[i][0]-dz*offset,z=pts[i][1]+dx*offset,y=foot[i];
    for(const [o,h,c] of BEAM){a.p.push(x-dz*o,y+h,z+dx*o);a.c.push(c,c,c*1.02);}
    if(i)for(let k=0;k<n;k++){const m=(k+1)%n,p=base+(i-1)*n,q=base+i*n;a.i.push(p+k,p+m,q+k,p+m,q+m,q+k);}
  }
  a.i.push(base,base+3,base+2,base,base+2,base+1);const b=base+(pts.length-1)*n;a.i.push(b,b+1,b+2,b,b+2,b+3);
  for(let i=0;i<pts.length;i++){
    if(i)run+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(run<3.8&&i<pts.length-1)continue;run=0;
    const [dx,dz]=tangent(pts,i),x=pts[i][0]-dz*offset,z=pts[i][1]+dx*offset;post(a,x,foot[i]-.4,z,dx,dz,.11,.09,1.2,[.36,.35,.33]);
  }
}

// Three rectangular steel rails and regularly spaced upright posts, all
// dimensioned in metres on the exact rendered deck edge. No end crossbars.
function pedestrianRail(a,P) {
  for(let i=1;i<P.length;i++){
    const A=P[i-1],B=P[i], dx=B[0]-A[0],dz=B[1]-A[1], L=Math.hypot(dx,dz);
    if(L<.01)continue;const tx=dx/L,tz=dz/L,nx=-tz,nz=tx;
    for(const [h,w] of [[.22,.065],[.65,.06],[1.07,.085]]){
      const ring=p=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([s,t])=>[p[0]+nx*s*w/2,p[2]+h+t*w/2,p[1]+nz*s*w/2]);
      const C=ring(A),D=ring(B);for(let k=0;k<4;k++)quad(a,[C[k],C[(k+1)%4],D[(k+1)%4],D[k]],[.40,.42,.43]); if(i===1)quad(a,C,[.38,.39,.40]);if(i===P.length-1)quad(a,D.slice().reverse(),[.38,.39,.40]);
    }
    // Opaque, dimensional posts rather than an alpha-tested fence texture.
    const n=Math.max(1,Math.ceil(L/1.8));for(let k=0;k<n;k++){
      const t=k/n,thick=k===0;
      post(a,A[0]+dx*t,A[2]+(B[2]-A[2])*t,A[1]+dz*t,tx,tz,thick?.09:.07,thick?.09:.07,1.1,[.35,.38,.39]);
    }
    if(i===P.length-1)post(a,B[0],B[2],B[1],tx,tz,.09,.09,1.1,[.35,.38,.39]);
  }
}
// Split on metric dash boundaries instead of rounding to the next vertex.
function dashed(a,pts,ys,w,col,lift,H,offset,floor) {
  let distance=0;
  for(let i=1;i<pts.length;i++) {
    const [x,z]=pts[i-1], dx=pts[i][0]-x, dz=pts[i][1]-z;
    const len=Math.hypot(dx,dz);
    for(let k=Math.floor(distance/9)*9;k<distance+len;k+=9) {
      const lo=Math.max(0,k-distance), hi=Math.min(len,k+3.5-distance);
      if(hi<=lo) continue;
      const f=[lo/len,hi/len];
      ribbon(a,f.map(t=>[x+t*dx,z+t*dz]),f.map(t=>ys[i-1]+t*(ys[i]-ys[i-1])),w,offset,col,lift,H,floor);
    }
    distance+=len;
  }
}
export function toGeometry(a) {
  if (!a.i.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3)); g.setIndex(a.i); g.userData.curbBands=a.curbBands||[];
  const bands = new Float32Array(a.p.length);
  for (const band of a.bands || []) { const [start,end,lanes,cobble,strips,shared] = band;
    if (band.uv) { for (let i = start, k = 0; i < end; i += 3, k += 2) { bands[i] = band.uv[k]; bands[i + 1] = -.02 - Math.max(0, band.uv[k + 1] - .1); bands[i + 2] = cobble; } continue; }   // the corner of a crossing: metres along its street, metres from its kerb
    for (let i=start;i<end;i+=3) {
      if(strips>0) bands[i]=(Math.floor((i-start)*strips/(end-start))+((i-start)%6?1:0))/strips-.5;
      bands[i+1]=lanes; bands[i+2]=cobble;
    }
    /* a pavement strip carries metres along it and, below zero, metres across, so its joints follow the street */
    if (cobble === FINISH.paver || cobble === FINISH.kerb) for (let i = start, s = 0; i + 5 < end; i += 6) { if (i > start) s += Math.hypot((a.p[i] + a.p[i + 3] - a.p[i - 6] - a.p[i - 3]) / 2, (a.p[i + 2] + a.p[i + 5] - a.p[i - 4] - a.p[i - 1]) / 2); const w = Math.hypot(a.p[i + 3] - a.p[i], a.p[i + 5] - a.p[i + 2]) * (shared?.[(i - start) / 6] ? .84 : 1); bands[i] = bands[i + 3] = s; bands[i + 1] = strips < 0 ? -.02 - w : -.02; bands[i + 4] = strips < 0 ? -.02 : -.02 - w; }
  }
  g.setAttribute('aRoad',new THREE.BufferAttribute(bands,3));
  const n = new Float32Array(a.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
}
