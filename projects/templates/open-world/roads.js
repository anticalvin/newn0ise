// Road graph + procedural road meshes from OSM centrelines. The graph is vertex level: every OSM vertex is a node, keyed by its exact decimetre position,
// so tile pieces cut at a tile edge share their end node and the network is continuous across tiles. Lane layouts are inferred unless OSM maps them.
import * as THREE from 'three';

export const CLASSES = {
  motorway: { w: 14, speed: 30, col: 0x38393b, car: 1 }, trunk: { w: 12, speed: 24, col: 0x3a3b3d, car: 1 }, primary: { w: 11, speed: 19, col: 0x3c3d3f, car: 1 },
  secondary: { w: 9, speed: 16, col: 0x3e3f41, car: 1 }, tertiary: { w: 8, speed: 14, col: 0x404143, car: 1 }, unclassified: { w: 6.5, speed: 12, col: 0x444547, car: 1 },
  residential: { w: 6, speed: 10, col: 0x464749, car: 1 }, living_street: { w: 5, speed: 6, col: 0x4a4b4c, car: 1 }, service: { w: 4, speed: 6, col: 0x4c4d4e, car: 1 },
  motorway_link: { w: 6, speed: 18, col: 0x38393b, car: 1 }, trunk_link: { w: 6, speed: 16, col: 0x3a3b3d, car: 1 }, primary_link: { w: 6, speed: 14, col: 0x3c3d3f, car: 1 }, secondary_link: { w: 6, speed: 12, col: 0x3e3f41, car: 1 }, tertiary_link: { w: 6, speed: 12, col: 0x404143, car: 1 },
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
export class RoadGraph {
  constructor() { this.nodes = new Map(); this.byTile = new Map(); this.cells = new Map(); this.closed = new Set(); }
  /* tile: parsed tile json, ox/oz: tile origin in region metres. Edges are indexed in 64 m cells for nearest queries. */
  addTile(tk, tile, ox, oz) {
    const edges = [];
    for (const r of tile.roads) {
      const cls = CLASSES[r.c]; if (!cls) continue;
      let prev = null;
      for (let i = 0; i < r.p.length; i += 2) {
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
  clearOfRoads(x,z,pad){
    const cx=Math.floor(x/128),cz=Math.floor(z/128);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
      for(const e of this.cells.get(i+','+j)||[]){
        if(!e.cls.car)continue;
        const dx=e.b.x-e.a.x,dz=e.b.z-e.a.z;
        const t=Math.max(0,Math.min(1,((x-e.a.x)*dx+(z-e.a.z)*dz)/(e.len*e.len)));
        const width=e.cls.w+(laneInfo(e.r).lanes>=4&&e.cls.w<11?2:0);
        if((x-e.a.x-t*dx)**2+(z-e.a.z-t*dz)**2<(width/2+pad)**2)return false;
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
  route(from, to, { walk = false, maxNodes = 8000 } = {}) {
    const a = this.nearest(from.x, from.z, 180, !walk), b = this.nearest(to.x, to.z, 180, !walk);
    if (!a || !b) return null;
    const start = a.t < 0.5 ? a.edge.a : a.edge.b, goal = b.t < 0.5 ? b.edge.a : b.edge.b;
    const open = new Map([[start.k, { n: start, g: 0, f: 0, from: null }]]), closed = new Set(); let count = 0;
    while (open.size && count++ < maxNodes) {
      let cur = null; for (const o of open.values()) if (!cur || o.f < cur.f) cur = o;
      if (cur.n === goal) { const out = []; for (let o = cur; o; o = o.from) out.push({ x: o.n.x, z: o.n.z }); return out.reverse(); }
      open.delete(cur.n.k); closed.add(cur.n.k);
      for (const e of cur.n.edges) {
        if (!walk && !e.cls.car) continue; if (this.closed.has(e.way)) continue;
        if (!walk && direction(e.r) * (e.a === cur.n ? 1 : -1) < 0) continue;
        const nb = e.a === cur.n ? e.b : e.a; if (closed.has(nb.k)) continue;
        const g = cur.g + e.len / (walk ? 1.5 : e.cls.speed), prev = open.get(nb.k);
        if (!prev || g < prev.g) open.set(nb.k, { n: nb, g, f: g + Math.hypot(nb.x - goal.x, nb.z - goal.z) / (walk ? 1.5 : 30), from: cur });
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
    const info = laneInfo(r), width = (info.lanes >= 4 && cls.w < 11 ? cls.w + 2 : cls.w), flat = width / 2 + (cls.car && cls.w >= 4 ? 2.6 : 0.4) + step * 0.8, blend = step * 1.6;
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
}


/* Where is carriageway? One index per tile, used to keep pavements and street lamps off every road except their own. cover(x, z, margin, skipId) is true when (x, z) lies within
   half a carriageway (plus margin) of any drivable road segment that is not `skipId`. Cells are 24 m. */
export const carriageWidth = r => { const cls = CLASSES[r.c]; if (!cls) return 0; const info = laneInfo(r); return info.lanes >= 4 && cls.w < 11 ? cls.w + 2 : cls.w; };
export function roadIndex(tile) {
  const cells = new Map(), C = 24;
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue;
    const hw = carriageWidth(r) / 2, bridge = r.bridge && r.bridge !== 'no';
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const sg = { ax: r.p[i] / 10, az: r.p[i + 1] / 10, bx: r.p[i + 2] / 10, bz: r.p[i + 3] / 10, hw, id: r.id, bridge, lyr: Number(r.layer) || (bridge || r.deck ? 1 : 0) };
      for (let cx = Math.floor((Math.min(sg.ax, sg.bx) - hw - 3) / C); cx <= Math.floor((Math.max(sg.ax, sg.bx) + hw + 3) / C); cx++) for (let cz = Math.floor((Math.min(sg.az, sg.bz) - hw - 3) / C); cz <= Math.floor((Math.max(sg.az, sg.bz) + hw + 3) / C); cz++) { const k = cx + ',' + cz; (cells.get(k) || cells.set(k, []).get(k)).push(sg); }
    }
  }
  return {
  outward(x,z,nx,nz){
    for(let d=1;d<=21;d+=2){
      const u=x+nx*d,v=z+nz*d;
      if(this.cover(u,v,1))return d;
    }
    return Infinity;
  },
  /* is (x, z) inside another carriageway on the SAME level (bridges and decks count; a road passing above or below does not)? Used to stop paint and barriers where two roads merge or overlap. */
  coverSame(x, z, margin, skipId, lyr) {
    const l = cells.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!l) return false;
    for (const g of l) { if (g.id === skipId || Math.abs(g.lyr - lyr) >= 1) continue; const dx = g.bx - g.ax, dz = g.bz - g.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / L2)); if (Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + margin) return true; }
    return false;
  },
  cover(x, z, margin = 0, skipId = null) {
    const l = cells.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!l) return false;
    for (const g of l) { if (g.id === skipId || g.bridge) continue; const dx = g.bx - g.ax, dz = g.bz - g.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / L2)); if (Math.hypot(x - (g.ax + dx * t), z - (g.az + dz * t)) < g.hw + margin) return true; }
    return false;
  } };
}

/* Road, sidewalk and centre-line ribbons for one tile, draped on `height(x,z)` (tile-local metres), which already contains the carved roads: ribbons just lie on it. */
export function roadGeometries(tile, height, closed, decks) {
  const out = { major: acc(), minor: acc() }, ix = roadIndex(tile);
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || r.tunnel === 'yes' || r.tunnel === 'building_passage') continue;
    const a = (MAJOR.has(r.c) ? out.major : out.minor), info = laneInfo(r), width = (info.lanes >= 4 && cls.w < 11 ? cls.w + 2 : cls.w);
    const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] / 10, r.p[i + 1] / 10]);
    const sub = resample(pts, r.deck || !cls.car ? 5 : 3); if (sub.length < 2) continue;
    const deck = r.deck?.length===sub.length;
    const bridge = r.bridge && r.bridge !== 'no', carved = !bridge && !deck && cls.w >= 3;
    const h0 = height(sub[0][0], sub[0][1]), h1 = height(sub.at(-1)[0], sub.at(-1)[1]);
    const ys = sub.map((p, i) => {
      if (deck) return r.deck[i]/100+.03;
      if (bridge) { let g = height(p[0], p[1]); return Math.max(h0 + (h1 - h0) * (i / (sub.length - 1)) + 0.4, g + 0.3); }   // a bridge spans low ground but never dives into a rise
      return height(p[0], p[1]) + (carved ? 0.03 : 0.12);
    });
    if(!deck) for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] - (carved ? 9 : 0.5));
    const H = carved ? height : null;   // carved roads follow the ground exactly, edge by edge; bridges and tiny paths use the centre profile
    const col = new THREE.Color(closed.has(r.id) ? 0x7a2e2a : cls.col);
    const floor = !deck && (bridge || !carved) ? (x, z) => height(x, z) + (bridge ? 0.3 : 0.05) : null;   // a deck or a path edge is never below the ground beside it
    const up = MAJOR.has(r.c) ? 0.02 : 0;   // where two roads lie on top of each other the bigger one wins, instead of both flickering
    if (!cls.car && !bridge) {
      // paths, footways and cycleways: never laid over a carriageway (OSM maps crossings and pavements as separate ways that run across and along the asphalt), so only the runs on open ground are drawn
      if (r.footway === 'crossing' || r.crossing) {      // a marked crossing becomes zebra bars across the carriageway; unmarked ones are left bare
        if (r.crossing === 'unmarked' || pts.length < 2) continue;
        const [x0, z0] = pts[0], [x1, z1] = pts.at(-1), Lc = Math.hypot(x1 - x0, z1 - z0); if (Lc < 3 || Lc > 40) continue;
        const dx = (x1 - x0) / Lc, dz = (z1 - z0) / Lc, white = new THREE.Color(0xe9e6da);
        for (let t = 0.7; t < Lc - 0.5; t += 0.95) { const cx = x0 + dx * t, cz = z0 + dz * t, A = [cx - dz * 1.6, cz + dx * 1.6], B = [cx + dz * 1.6, cz - dx * 1.6]; ribbon(out.minor, [A, B], [height(A[0], A[1]), height(B[0], B[1])], 0.45, 0, white, 0.09, height); }
        continue;
      }
      const ok = sub.map(q => !ix.cover(q[0], q[1], 0.3, null));
      for (let i = 0; i < sub.length - 1;) { if (!ok[i] || !ok[i + 1]) { i++; continue; } let j = i + 1; while (j + 1 < sub.length && ok[j + 1]) j++; ribbon(a, sub.slice(i, j + 1), ys.slice(i, j + 1), width, 0, col, 0.06, H, floor); i = j + 1; }
      continue;
    }
    const start = a.p.length, firstIndex=a.i.length;
    // Narrower strips follow the crossfall instead of cutting through a crown.
    const strips=H&&cls.car ? Math.ceil(width/4.5) : 1;
    for(let i=0;i<strips;i++) ribbon(a,sub,ys,width/strips,width*((i+.5)/strips-.5),col,.04+up,H,floor);
    const cobble = ['sett','cobblestone','paving_stones'].includes(r.surface);
    (a.bands ||= []).push([start,a.p.length,Math.max(1,info.lanes),Number(cobble),strips]);
    if(deck) {
      decks?.add(a,firstIndex,r);
      if(bridge) {
        const base=start/3, bottom=a.p.length/3;
        for(let j=0;j<sub.length*2;j++){
          const v=start+j*3;
          a.p.push(a.p[v],a.p[v+1]-.54,a.p[v+2]);a.c.push(.13,.12,.105);
          if(j%2 || j<2)continue;
          const l=base+j,b=bottom+j;
          a.i.push(b-2,b,b-1,b-1,b,b+1,l-2,l,b-2,b-2,l,b,l-1,b-1,l+1,b-1,b+1,l+1);
        }
      }
    }
    if (cls.car && cls.w >= 4) {
      // pavements only where no other carriageway crosses them, so a side street never has a grey strip across its asphalt
      if (info.sidewalk !== 'none' && !bridge && !deck) { const sc = new THREE.Color(0x8e8a80), off = width / 2 + 0.9;
        for (const side of [1, -1]) {
          const ok = sub.map((q, i) => { const p0 = sub[Math.max(0, i - 1)], p1 = sub[Math.min(sub.length - 1, i + 1)]; let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
            return [0, 0.8, -0.8].every(w => { const x = q[0] - dz * off * side + (-dz) * 0 + dx * 0, z = q[1] + dx * off * side; return !ix.cover(x + (-dz) * w * side, z + dx * w * side, 0.15, r.id); }); });
          for (let i = 0; i < sub.length - 1;) { if (!ok[i] || !ok[i + 1]) { i++; continue; } let j = i + 1; while (j + 1 < sub.length && ok[j + 1]) j++; if (j > i) {
            const run=sub.slice(i,j+1), levels=ys.slice(i,j+1);
            ribbon(a,run,levels,1.6,off*side,sc,.1+up,H);
            ribbon(a,run,levels,.18,(off-.76)*side,new THREE.Color(0xd1d0c9),.118+up,H);
          } i = j + 1; }
        }
      }
      // paint and barriers are laid in runs and stop where another carriageway on the same level overlaps (a slip road merging, two ways sharing a bridge), so lines never cross each other
      const lyr = Number(r.layer) || (bridge || deck ? 1 : 0);
      const clipped = (off, fn) => {
        const ok = sub.map((q, i) => { const p0 = sub[Math.max(0, i - 1)], p1 = sub[Math.min(sub.length - 1, i + 1)]; let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; return !ix.coverSame(q[0] - dz * off, q[1] + dx * off, -0.2, r.id, lyr); });
        for (let i = 0; i < sub.length - 1;) { if (!ok[i] || !ok[i + 1]) { i++; continue; } let j = i + 1; while (j + 1 < sub.length && ok[j + 1]) j++; fn(sub.slice(i, j + 1), ys.slice(i, j + 1)); i = j + 1; }
      };
      if (/^(motorway|trunk)(_link)?$/.test(r.c)) {
        for (const side of [-1,1]) clipped(side*(width/2-.37), (sb, yb) => ribbon(a,sb,yb,.15,side*(width/2-.37),
          new THREE.Color(side===-direction(r) || !info.oneway ? 0xffc936 : 0xfff9e9),.072+up,H,floor));
        if (bridge || r.c==='motorway') {
          for(const side of [-1,1]) clipped(side*width/2, (sb, yb) => barrier(a,sb,yb,side*width/2,H,floor));
        }
        for(let lane=1;lane<Math.min(info.lanes,7);lane++) { const off = width*(lane/info.lanes-.5);
          clipped(off, (sb, yb) => dashed(a,sb,yb,.19,new THREE.Color(0xfffdf8),.095+up,H,off,floor)); }
      } else if(cls.w>=6 && !cobble){
        const arterial=MAJOR.has(r.c)||r.c==='tertiary';
        const lanes=info.source==='mapped'?info.lanes:info.oneway?info.lanes:2;
        if(arterial){
          for(const side of [-1,1]){
            const off=side*(width/2-.24);
            clipped(off,(sb,yb)=>ribbon(a,sb,yb,.12,off,new THREE.Color(0xece9de),.082+up,H,floor));
          }
        }
        for(let lane=1;lane<Math.min(7,lanes);lane++){
          const off=width*(lane/lanes-.5);
          clipped(off,(sb,yb)=>dashed(a,sb,yb,arterial?.16:.105,new THREE.Color(arterial?0xfffdf4:0xc7c5b9),.086+up,H,off,floor));
        }
      }
    }
  }
  junctionPatches(tile, height, out, closed);
  return out;
}
/* A junction is a vertex shared by three or more drivable road segments (counting both sides of a through road). Square ribbon ends leave wedge gaps at the corners, so each junction gets a
   round asphalt patch as wide as its widest road, lying on the same carved ground. Derived from the tile records every time; nothing stored. */
export function junctionNodes(tile) {
  const m = new Map();
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 4 || r.tunnel === 'yes' || (r.bridge && r.bridge !== 'no')) continue;
    const info = laneInfo(r), w = (info.lanes >= 4 && cls.w < 11 ? cls.w + 2 : cls.w);
    for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1]; let n = m.get(k); if (!n) m.set(k, n = { x: r.p[i] / 10, z: r.p[i + 1] / 10, deg: 0, w: 0, major: false, street: false }); n.street = n.street || !/^(motorway|trunk)(_link)?$/.test(r.c); n.deg += (i === 0 || i === r.p.length - 2) ? 1 : 2; n.w = Math.max(n.w, w); n.major = n.major || MAJOR.has(r.c); }
  }
  return [...m.values()].filter(n => n.deg >= 3 && n.street);   // a merge or diverge between motorways and their links needs no round patch: the ribbons already join
}
function junctionPatches(tile, height, out, closed) {
  for (const n of junctionNodes(tile)) {
    const a = n.major ? out.major : out.minor, base = a.p.length / 3, R = n.w * 0.5 * 1.05, col = new THREE.Color(n.major ? 0x3c3d3f : 0x464749), y = height(n.x, n.z) + 0.07;
    a.p.push(n.x, y, n.z); a.c.push(col.r, col.g, col.b);
    for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2, x = n.x + Math.cos(t) * R, z = n.z + Math.sin(t) * R; a.p.push(x, Math.max(height(x, z) + 0.07, y - 0.4), z); a.c.push(col.r, col.g, col.b); }
    for (let k = 0; k < 16; k++) a.i.push(base, base + 1 + (k + 1) % 16, base + 1 + k);
  }
  stopLines(tile, height, out);
  void closed;
}
/* A white stop line across the incoming lane (we drive on the left) of every street that runs into a junction. One-way streets only get one where they flow into it, and a short
   stub or a motorway link gets none. */
function stopLines(tile, height, out) {
  const nodes = junctionNodes(tile), at = new Map(); for (const n of nodes) at.set(Math.round(n.x * 10) + ',' + Math.round(n.z * 10), n);
  const white = new THREE.Color(0xe9e6da);
  for (const r of tile.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || cls.w < 5 || /^(motorway|trunk)/.test(r.c) || r.tunnel === 'yes' || (r.bridge && r.bridge !== 'no') || r.p.length < 4) continue;
    const info = laneInfo(r), width = carriageWidth(r), n = r.p.length;
    for (const end of [0, 1]) {
      const i = end ? n - 2 : 0, j = end ? n - 4 : 2, n0 = at.get(r.p[i] + ',' + r.p[i + 1]); if (!n0) continue;
      if (info.oneway && !end) continue;
      const px = r.p[i] / 10, pz = r.p[i + 1] / 10, qx = r.p[j] / 10, qz = r.p[j + 1] / 10, L = Math.hypot(qx - px, qz - pz); if (L < n0.w * 0.55 + 6) continue;
      const dx = (qx - px) / L, dz = (qz - pz) / L, D = n0.w * 0.5 * 1.05 + 0.9, lx = -dz, lz = dx;   // outward direction, and the left of a vehicle driving in
      const c = [px + dx * D, pz + dz * D], span = info.oneway ? [-width / 2 + 0.2, width / 2 - 0.2] : [0.15, width / 2 - 0.25];
      const A = [c[0] + lx * span[0], c[1] + lz * span[0]], B = [c[0] + lx * span[1], c[1] + lz * span[1]];
      ribbon(out.minor, [A, B], [height(A[0], A[1]), height(B[0], B[1])], 0.4, 0, white, 0.085, height);
    }
  }
}
export const acc = () => ({ p: [], c: [], i: [] });
export function resample(pts, maxLen) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / maxLen)); for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
  return out;
}
export function ribbon(a, pts, ys, w, offset, col, lift, H, floor) {
  const base = a.p.length / 3;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)]; let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nx = -dz, nz = dx, y = ys[i] + lift;
    for (const s of [-1, 1]) { const x = pts[i][0] + nx * (offset + s * w / 2), z = pts[i][1] + nz * (offset + s * w / 2); a.p.push(x, H ? H(x, z) + 0.03 + lift : floor ? Math.max(y, floor(x, z)) : y, z); a.c.push(col.r, col.g, col.b); }
  }
  for (let i = 0; i < pts.length - 1; i++) { const q = base + i * 2; a.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
}
/* vertical-ish banks on both sides, going down 1.2 m, so a road on a slope never floats */
export function bank(a, pts, ys, half, col) {
  for (const side of [-1, 1]) {
    const base = a.p.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)]; let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const x = pts[i][0] - dz * half * side, z = pts[i][1] + dx * half * side;
      a.p.push(x, ys[i] + 0.02, z, x - dz * 0.5 * side, ys[i] - 1.2, z + dx * 0.5 * side); a.c.push(col.r, col.g, col.b, col.r * 0.8, col.g * 0.8, col.b * 0.8);
    }
    for (let i = 0; i < pts.length - 1; i++) { const q = base + i * 2; if (side > 0) a.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else a.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
}
// Fold a roadside strip down on both sides. Use the same offset normals as the deck.
function barrier(a,pts,ys,offset,H,floor){
  const top=a.p.length/3;
  ribbon(a,pts,ys,.22,offset,new THREE.Color(0xbbb5a9),.78,H,floor);
  for(let i=0;i<pts.length;i++){
    for(let s=0;s<2;s++){
      const q=top+i*2+s, b=a.p.length/3;
      a.p.push(a.p[3*q],a.p[3*q+1]-.75,a.p[3*q+2]);
      a.c.push(.13,.115,.10);
      if(i){
        if(s) a.i.push(q-2,b-2,q,b-2,b,q);
        else a.i.push(q-2,q,b-2,b-2,q,b);
      }
    }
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
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3)); g.setIndex(a.i);
  const bands = new Float32Array(a.p.length);
  for (const [start,end,lanes,cobble,strips] of a.bands || []) {
    for (let i=start;i<end;i+=3) {
      bands[i]=(Math.floor((i-start)*strips/(end-start))+((i-start)%6?1:0))/strips-.5;
      bands[i+1]=lanes; bands[i+2]=cobble;
    }
  }
  g.setAttribute('aRoad',new THREE.BufferAttribute(bands,3));
  const n = new Float32Array(a.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
}
