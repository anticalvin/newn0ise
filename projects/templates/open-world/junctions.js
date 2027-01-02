// Where streets meet. A crossing is one designed surface, not a heap of strips: from every street that comes in, the outline of the tar is worked out, its inner corners are rounded the way a kerb
// layer rounds them, and tar, kerb stone and pavement are all cut from that one outline. Any number of streets, any angle, two crossings close together: the same rule.
//   d    distance to the nearest edge of tar, negative on it. Exact, from the middle lines and widths of the streets
//   c    the same after closing: grown by R and shrunk again. Straight kerbs stay where they were, inner corners get an arc of radius R, slots and wedges too narrow for a kerb are filled
// Everything is pure and per tile (tools/junctions-test.mjs). The strips of roads.js stop where a crossing begins (outside()).
import * as THREE from 'three';
import { CLASSES, MAJOR, FINISH, carriageWidth, laneInfo, deckVerts, finish } from './roads.js';

const S = 1.5, WALK = 1.7, LIFT = .068, DIRT = 0x9c7e59;
const drives = r => { const c = CLASSES[r.c]; return !!c && !!c.car && c.w >= 4 && r.tunnel !== 'yes' && r.tunnel !== 'building_passage'; };
const bare = r => r.bridge && r.bridge !== 'no' && !r.deck;   // a bridge without a surveyed deck: it meets the street, but its height is its own
/* The crossings of a tile. Roads of the next tile count as arms, so a corner at the edge of a square is as whole as any other; the tile a crossing stands in draws it. */
export function crossings(tile, size = tile.size || 1000, height=null) {
  const m = new Map();
  for (const [l, near] of [[tile.roads, 0], [tile.near || [], 1]]) for (const r of l) {
    if (!drives(r)) continue; const dv = deckVerts(r), w = carriageWidth(r), n = r.p.length;
    for (let i = 0; i < n; i += 2) {
      const k=r.p[i]+','+r.p[i+1],x=r.p[i]/10,z=r.p[i+1]/10,level=dv?.[i/2]??height?.(x,z);
      const list=m.get(k)||m.set(k,[]).get(k);
      // Projected nodes on genuinely separate levels are not one junction.
      // Adjacent road pieces of one at-grade connector share their surveyed
      // node height (baked decks or the actual local ground).
      let q=list.find(q=>level===undefined||q.level===undefined||Math.abs(level-q.level)<.9);
      if(!q){q={x,z,level,deg:0,w:0,small:99,street:false,dirt:true,walk:false,dirs:new Set(),members:new Set(),own:false};list.push(q);}
      if(q.level===undefined)q.level=level;
      q.members.add(r.id); q.own ||= !near; q.bridge ||= !!bare(r); q.roundabout ||= r.junction==='roundabout'||r.junction==='circular';
      for (const j of [i - 2, i + 2]) if (j >= 0 && j < n) { const a = Math.round(Math.atan2(r.p[j + 1] - r.p[i + 1], r.p[j] - r.p[i]) * 20); if (!q.dirs.has(a)) { q.dirs.add(a); q.deg++; } }
      if (/^(trunk|primary|secondary|tertiary)$/.test(r.c)) { q.big = (q.big || 0) + 1; if (r.c !== 'tertiary') q.lead = true; }
      q.dirt &&= !!r.dirt; q.street ||= !/^(motorway|trunk)(_link)?$/.test(r.c); q.w = Math.max(q.w, w); q.small = Math.min(q.small, w); if (laneInfo(r).sidewalk !== 'none') q.walk = true; if (dv) q.y = Math.max(q.y ?? -1e9, dv[i / 2]);
    }
  }
  // Motorway/trunk forks already have the exact cross-section merge fans
  // in roads.js. Rounded local-street aprons at these nodes fill mapped
  // gores/medians and can invent phantom deck triangles. Real mapped circular
  // roads and mixed local-street junctions retain their own geometry.
  const out = []; for (const list of m.values()) for(const q of list) { if (q.deg < 3 || !q.own || (!q.street&&!q.roundabout) || q.x < 0 || q.z < 0 || q.x > size || q.z > size) continue; q.R = q.small < 5 ? 2.2 : Math.min(5, 2.2 + q.w * .16); q.rho = q.w * .5 + q.R + 1.6; q.lit = q.big >= 2 && !!q.lead; out.push(q); }
  return out;
}
/* which part of a tile belongs to crossings: outside(x, z) is how far a spot is from the nearest one, below zero inside. */
export function zones(list) {
  const C = 32, cells = new Map(); for (const q of list) for (let i = Math.floor((q.x - q.rho - 2) / C); i <= Math.floor((q.x + q.rho + 2) / C); i++) for (let j = Math.floor((q.z - q.rho - 2) / C); j <= Math.floor((q.z + q.rho + 2) / C); j++) { const k = i * 4096 + j; (cells.get(k) || cells.set(k, []).get(k)).push(q); }
  return { outside(x, z) { let b = 9; for (const q of cells.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) || []) b = Math.min(b, Math.hypot(q.x - x, q.z - z) - q.rho); return b; } };
}
/* crossings that touch are one: [[crossing, …], …] */
export function clusters(list) {
  const left = new Set(list), out = [], C = 40, cells = new Map(), key = (x, z) => Math.floor(x / C) * 4096 + Math.floor(z / C); for (const q of list) { const k = key(q.x, q.z); (cells.get(k) || cells.set(k, []).get(k)).push(q); }
  for (const s of list) { if (!left.has(s)) continue; left.delete(s); const g = [s]; for (let i = 0; i < g.length; i++) { const a = g[i]; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const b of cells.get(key(a.x, a.z) + u * 4096 + v) || []) if (left.has(b) && Math.hypot(a.x - b.x, a.z - b.z) < a.rho + b.rho + S && Math.abs((a.y ?? a.g ?? 0) - (b.y ?? b.g ?? 0)) < 2) { left.delete(b); g.push(b); } } out.push(g); }
  return out;
}
/* every piece of street near a crossing, as plain segments */
function pieces(tile, g, height) {
  const out = [], pad = 24, x0 = Math.min(...g.map(q => q.x - q.rho)) - pad, x1 = Math.max(...g.map(q => q.x + q.rho)) + pad, z0 = Math.min(...g.map(q => q.z - q.rho)) - pad, z1 = Math.max(...g.map(q => q.z + q.rho)) + pad;
  for (const l of [tile.roads, tile.near || []]) for (const r of l) {
    if (!drives(r) || bare(r)) continue; let hw = 0, dv, walk, col;
    for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, bx = r.p[i + 2] / 10, bz = r.p[i + 3] / 10; if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
      if (!hw) { hw = carriageWidth(r) / 2; dv = deckVerts(r); walk = laneInfo(r).sidewalk !== 'none'; col = new THREE.Color(r.dirt ? DIRT : CLASSES[r.c].col); }
      const ya = dv?.[i / 2], yb = dv?.[i / 2 + 1],dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;if(L2<.01)continue;
      if(height&&!g.some(q=>{
        const t=Math.max(0,Math.min(1,((q.x-ax)*dx+(q.z-az)*dz)/L2)),x=ax+t*dx,z=az+t*dz;
        if(Math.hypot(x-q.x,z-q.z)>q.rho+hw+4)return false;
        const y=ya===undefined?height(x,z):ya+(yb-ya)*t;
        return Math.abs(y-(q.y??q.g))<(q.members?.has(r.id)?2.5:1.8);
      }))continue; // evaluate the actual grade at the crossing, not either distant road endpoint
       out.push({ ax, az, dx, dz, L2, hw, walk, col, ya, yb, r }); } }
  return out;
}
/* the edge of tar at a spot: { d, w: distance to a street with a pavement, o: to one without, s: the nearest piece, t } */
export function edgeAt(segs, x, z) { let d = 1e9, w = 1e9, o = 1e9, s = null, T = 0; for (const g of segs) { const t = Math.max(0, Math.min(1, ((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.L2)), e = Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t) - g.hw; if (e < d) { d = e; s = g; T = t; } if (g.walk) { if (e < w) w = e; } else if (e < o) o = e; } return { d, w, o, s, t: T }; }
/* the outline of {d < R} as short straight pieces, from a grid of values: where each square is cut */
function outline(P, nx, nz, R, put) {
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = P[j * nx + i], b = P[j * nx + i + 1], c = P[(j + 1) * nx + i], e = P[(j + 1) * nx + i + 1]; if (!a || !b || !c || !e) continue; if (Math.min(a.d, b.d, c.d, e.d) >= R || Math.max(a.d, b.d, c.d, e.d) < R) continue;
    for (const [p, q, r] of [[a, b, c], [b, e, c]]) { const on = []; for (const [u, v] of [[p, q], [q, r], [r, p]]) if ((u.d < R) !== (v.d < R)) { const t = (R - u.d) / (v.d - u.d); on.push(u.x + (v.x - u.x) * t, u.z + (v.z - u.z) * t); } if (on.length === 4) put(on); } }
}
/* one crossing, or a few that touch, on a grid: each point knows d, c, how far inside the crossing it lies (m), and whether a pavement belongs there (k > 0) */
export function field(...a) { const s = fieldSteps(...a); let r; do r = s.next(); while (!r.done); return r.value; }
function* fieldSteps(tile, g, height = null) {
  let mark = performance.now(), n = 0;
  const segs = pieces(tile, g, height), R = Math.max(...g.map(q => q.R)), pad = 2 * R + 2 * S, x0 = Math.floor((Math.min(...g.map(q => q.x - q.rho)) - pad) / S), z0 = Math.floor((Math.min(...g.map(q => q.z - q.rho)) - pad) / S), nx = Math.ceil((Math.max(...g.map(q => q.x + q.rho)) + pad) / S) - x0 + 1, nz = Math.ceil((Math.max(...g.map(q => q.z + q.rho)) + pad) / S) - z0 + 1, P = new Array(nx * nz);
  for (let j = 0; j < nz; j++) { if (performance.now() - mark > 3) { yield; mark = performance.now(); } for (let i = 0; i < nx; i++) { const x = (x0 + i) * S, z = (z0 + j) * S; let m = -1e9; for (const q of g) m = Math.max(m, q.rho - Math.hypot(q.x - x, q.z - z)); if (m < -pad) continue; const e = edgeAt(segs, x, z); P[j * nx + i] = { x, z, m, d: e.d, c: e.d, k: e.o - e.w, s: e.s, t: e.t }; } }
  const C = 6, cut = new Map(); outline(P, nx, nz, R, l => { const k = Math.floor((l[0] + l[2]) / 2 / C) * 8192 + Math.floor((l[1] + l[3]) / 2 / C); (cut.get(k) || cut.set(k, []).get(k)).push(l); });
  const reach = Math.ceil((R + 3) / C); for (const p of P) { if ((++n & 31) === 0 && performance.now() - mark > 3) { yield; mark = performance.now(); } if (!p || p.d < -R * .5 - 1 && p.d < -2.5 || p.d >= R || p.m < -2 * S) continue; let best = 1e9; const a = Math.floor(p.x / C), b = Math.floor(p.z / C);
    for (let i = a - reach; i <= a + reach; i++) for (let j = b - reach; j <= b + reach; j++) for (const [ax, az, bx, bz] of cut.get(i * 8192 + j) || []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), h = (p.x - ax - dx * t) ** 2 + (p.z - az - dz * t) ** 2; if (h < best) best = h; }
    p.c = Math.min(p.d, best > 1e8 ? p.d : R - Math.sqrt(best)); }
  return { P, nx, nz, segs, R };
}
/* a polygon of points, cut where f falls below zero; everything a point knows is carried along the cut */
export function clip(poly, f) {
  const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], u = f(a), v = f(b); if (u >= 0) out.push(a); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, m: a.m + (b.m - a.m) * t, d: a.d + (b.d - a.d) * t, c: a.c + (b.c - a.c) * t, k: a.k + (b.k - a.k) * t, s: a.s, t: a.t, y: a.y !== undefined && b.y !== undefined ? a.y + (b.y - a.y) * t : undefined, col: a.col && b.col ? a.col.clone().lerp(b.col, t) : a.col }); } }
  return out.length > 2 ? out : null;
}
const KERB = new THREE.Color(0xa5a297), PAVE = new THREE.Color(0x8e8a80), FACE = new THREE.Color(0x77746b);
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i].x * q.z - q.x * p[i].z; } return a; };
// A temporary index of the actual raised-junction tar triangles, used solely
// to align participating road ribbons to the one visible/contact surface.
// Tiles do not retain this construction index after laying the roads.
class JunctionPatches{
  constructor(){this.cells=new Map();}
  add(a,start,ids){
    for(let i=start;i<a.i.length;i+=3){
      const [A,B,C]=a.i.slice(i,i+3).map(q=>a.p.slice(q*3,q*3+3)),dx=B[0]-A[0],dz=B[2]-A[2],ex=C[0]-A[0],ez=C[2]-A[2],det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-7)continue;
      const f={A,B,C,dx,dz,ex,ez,det,ids},xs=[A[0],B[0],C[0]],zs=[A[2],B[2],C[2]];
      for(let x=Math.floor(Math.min(...xs)/16);x<=Math.floor(Math.max(...xs)/16);x++)for(let z=Math.floor(Math.min(...zs)/16);z<=Math.floor(Math.max(...zs)/16);z++){
        const k=x+','+z;(this.cells.get(k)||this.cells.set(k,[]).get(k)).push(f);
      }
    }
  }
  at(x,z,y,id){
    let h=null,best=.88;
    for(const {A,B,C,dx,dz,ex,ez,det,ids} of this.cells.get(Math.floor(x/16)+','+Math.floor(z/16))||[]){
      if(!ids.has(id))continue;
      const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;
      if(u<-.001||v<-.001||u+v>1.001)continue;
      const Y=A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]),d=Math.abs(Y-y);
      if(d<best){best=d;h=Y;}
    }
    return h;
  }
}
/* lay the crossings of a tile into `out`. height(x, z): the ground; decks: what cars stand on where the road is raised */
export function* layCrossings(tile, height, out, decks, list = crossings(tile)) {
  for (const q of list) q.g = height(q.x, q.z); let mark = performance.now(); const due = () => performance.now() - mark > 3, stats = { crossings: list.length, tris: 0, patches:new JunctionPatches() };
  for (const g of clusters(list)) {
    if (due()) { yield; mark = performance.now(); } const big = g.some(q => q.w >= 9), a = big ? out.major : out.minor, dirt = g.every(q => q.dirt), F = yield* fieldSteps(tile, g, height), { P, nx, nz, segs } = F, up = segs.some(s => s.ya !== undefined); if (!segs.length) continue;
    /* the colour of the tar runs over from one street into the other, and so does the height of a raised one */
    const mix = p => { if (p.col) return; let w = 0, y = 0, r = 0, G = 0, b = 0; for (const s of segs) { const t = Math.max(0, Math.min(1, ((p.x - s.ax) * s.dx + (p.z - s.az) * s.dz) / s.L2)), e = Math.max(.0, Math.hypot(p.x - s.ax - s.dx * t, p.z - s.az - s.dz * t) - s.hw * .5), k = 1 / (.25 + e * e) ** 2; w += k; r += s.col.r * k; G += s.col.g * k; b += s.col.b * k; if (up) y += (s.ya === undefined ? height(p.x, p.z) : s.ya + (s.yb - s.ya) * t) * k; } p.col = new THREE.Color(r / w, G / w, b / w); if (up) p.y = y / w; };
    let uv = null; const put = (poly, lift, col, kind) => { if (area(poly) < 0) poly = [...poly].reverse(); const b = a.p.length / 3, s = uv && poly[0].s, L = s && Math.sqrt(s.L2); for (const p of poly) { if (uv) uv.push(((p.x - s.ax) * s.dx + (p.z - s.az) * s.dz) / L, p.c); const c = col || p.col, fall = kind === FINISH.paver ? .065 * Math.max(0, Math.min(1, (p.c - .1) / 1.6)) : 0; a.p.push(p.x, (p.y !== undefined ? p.y : height(p.x, p.z)) + .03 + lift - fall, p.z); a.c.push(c.r, c.g, c.b); } for (let i = 1; i < poly.length - 1; i++) { a.i.push(b, b + i + 1, b + i); stats.tris++; } };
    const quads = [], first = a.i.length; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = [P[j * nx + i], P[j * nx + i + 1], P[(j + 1) * nx + i + 1], P[(j + 1) * nx + i]]; if (q.some(p => !p) || q.every(p => p.m < 0)) continue; if ((quads.length & 15) === 0 && due()) { yield; mark = performance.now(); } q.forEach(mix); quads.push([q, i, j]); }
    /* whole squares of tar go down three by three; only the edge is cut fine */
    const whole = new Set(quads.filter(([q]) => q.every(p => p.m >= 0 && p.c < -.05)).map(([, i, j]) => j * nx + i)), done = new Set(); finish(a, dirt ? FINISH.gravel : FINISH.tar, () => {
      for (const [q, i, j] of quads) { const k = j * nx + i; if (done.has(k)) continue; if (whole.has(k)) { let n = 1; if (!up) grow: for (; n < 3; n++) for (let e = 0; e <= n; e++) if (!whole.has((j + n) * nx + i + e) || !whole.has((j + e) * nx + i + n) || done.has((j + n) * nx + i + e) || done.has((j + e) * nx + i + n)) break grow; for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) done.add((j + v) * nx + i + u); put([P[j * nx + i], P[j * nx + i + n], P[(j + n) * nx + i + n], P[(j + n) * nx + i]], LIFT, null, 0); continue; }
        for (const t of [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]) { let p = clip(t, o => o.m); p &&= clip(p, o => .1 - o.c); if (p) put(p, LIFT, null, 0); } } });
    if (up) { const ids=new Set(g.flatMap(q=>[...q.members]));stats.patches.add(a,first,ids);decks?.add(a,first,{id:ids.values().next().value??segs[0].r.id,ids:[...ids],junction:true}); } if (due()) { yield; mark = performance.now(); }
    if (dirt || !g.some(q => q.walk)) continue;
    const band = (from, to, lift, col, kind) => { const firstBand=a.i.length;uv = []; finish(a, kind, () => { for (const [q] of quads) { let lo = 1e9, hi = -1e9; for (const p of q) { lo = Math.min(lo, p.c); hi = Math.max(hi, p.c); } if (hi < from || lo > to) continue; for (const t of [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]) { let p = clip(t, o => o.m); p &&= clip(p, o => o.k); p &&= clip(p, o => o.c - from); p &&= clip(p, o => to - o.c); if (p) put(p, lift, col, kind); } } }); if (up)decks?.add(a,firstBand,{id:segs[0].r.id,pavement:true});if (uv.length) a.bands.at(-1).uv = uv; uv = null; };
    band(.1, WALK, .1, PAVE, FINISH.paver); if (due()) { yield; mark = performance.now(); } band(.05, .23, .118, KERB, FINISH.kerb);
    /* the face of the kerb, down into the tar */
    uv = []; finish(a, FINISH.kerb, () => { for (const [q] of quads) for (const t of [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]) { let p = clip(t, o => o.m); p &&= clip(p, o => o.k); if (!p) continue; const on = []; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; if ((u.c < .055) !== (v.c < .055)) { const s = (.055 - u.c) / (v.c - u.c); on.push([u.x + (v.x - u.x) * s, u.z + (v.z - u.z) * s, u.y !== undefined ? u.y + (v.y - u.y) * s : null]); } } if (on.length !== 2) continue;
      let [u, v] = on; const mid = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], inn = p.reduce((b, o) => o.c < b.c ? o : b), side = (v[0] - u[0]) * (inn.z - mid[1]) - (v[1] - u[1]) * (inn.x - mid[0]); if (side < 0) [u, v] = [v, u]; const b = a.p.length / 3; for (const o of [u, v]) { const y = (o[2] ?? height(o[0], o[1])) + .148; a.p.push(o[0], y, o[1], o[0], y - .19, o[1]); { const s = p[0].s, l = ((o[0] - s.ax) * s.dx + (o[1] - s.az) * s.dz) / Math.sqrt(s.L2); uv.push(l, 0, l, 0); } a.c.push(FACE.r, FACE.g, FACE.b, FACE.r, FACE.g, FACE.b); } a.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b, b + 2, b + 1, b + 1, b + 2, b + 3); stats.tris += 4; } }); if (uv.length) a.bands.at(-1).uv = uv;
  }
  return stats;
}
