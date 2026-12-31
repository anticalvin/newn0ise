// Where a street or a flyover shares its place on the map with a building. The map is right about both; what it does not say is how they pass each other.
// Under a deck, the building stops below it. On the ground, the street gets a way through: open to the sky if the building is low, an archway if there are floors to carry over it.
// Records keep their id and footprint; `solids` (ground walls), `top` (roof height when capped) and `parts` are worked out here at load and never saved.
import { CLASSES, carriageWidth, deckVerts } from './roads.js';
import { ringDistance } from './footprint-distance.js';

export const ARCH = 5.4, SLAB = 1.5, LOW = 2.4;   // metres: clear height of an archway, deck depth plus a gap, least building worth keeping under a deck
const area = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
export const within = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

/* the part of a simple ring where (q - a) · n >= 0, as rings: walk each chain on that side, then join chain ends in the order they meet the line */
export function half(p, ax, ay, nx, ny) {
  const n = p.length / 2, d = i => (p[i * 2] - ax) * nx + (p[i * 2 + 1] - ay) * ny, on = i => d(i) >= 0; let s = -1; for (let i = 0; i < n; i++) if (!on(i) && on((i + 1) % n)) { s = i; break; }
  if (s < 0) return on(0) ? [p] : [];
  const cut = (i, j) => { const a = d(i), b = d(j), t = a / (a - b); return [p[i * 2] + (p[j * 2] - p[i * 2]) * t, p[i * 2 + 1] + (p[j * 2 + 1] - p[i * 2 + 1]) * t]; }, chains = []; let c = null;
  for (let k = 0; k < n; k++) { const i = (s + k) % n, j = (i + 1) % n; if (on(i) && c) c.push([p[i * 2], p[i * 2 + 1]]); if (!on(i) && on(j)) c = [cut(i, j)]; else if (on(i) && !on(j)) { c.push(cut(i, j)); chains.push(c); c = null; } }
  const at = q => (q[0] - ax) * -ny + (q[1] - ay) * nx, ends = []; chains.forEach((q, i) => { ends.push({ i, head: true, t: at(q[0]) }, { i, head: false, t: at(q.at(-1)) }); }); ends.sort((a, b) => a.t - b.t);
  const mate = new Map(); for (let i = 0; i + 1 < ends.length; i += 2) { mate.set(ends[i], ends[i + 1]); mate.set(ends[i + 1], ends[i]); }
  const out = [], used = new Set(); for (let i = 0; i < chains.length; i++) { if (used.has(i)) continue; const ring = []; let k = i; for (let g = 0; g <= chains.length && !used.has(k); g++) { used.add(k); ring.push(...chains[k].flat()); const m = mate.get(ends.find(e => e.i === k && !e.head)); if (!m || !m.head) break; k = m.i; } out.push(ring); }
  return out;
}
/* rings with a convex quad taken out of them */
export function without(rings, quad) {
  const sgn = area(quad) > 0 ? 1 : -1, out = []; let left = rings;
  for (let i = 0; i < 8; i += 2) { const j = (i + 2) % 8, nx = (quad[j + 1] - quad[i + 1]) * sgn, ny = -(quad[j] - quad[i]) * sgn, next = []; for (const r of left) { out.push(...half(r, quad[i], quad[i + 1], nx, ny)); next.push(...half(r, quad[i], quad[i + 1], -nx, -ny)); } left = next; }
  return out.filter(r => r.length >= 6 && Math.abs(area(r)) > 400);   // slivers under 4 m2 go (decimetres)
}
const groundUnder = (p, height) => { let m = -1e9; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const n = Math.max(1, Math.ceil(Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]) / 40)); for (let k = 0; k < n; k++) m = Math.max(m, height((p[j] + (p[i] - p[j]) * k / n) / 10, (p[j + 1] + (p[i + 1] - p[j + 1]) * k / n) / 10)); } return m; };

/* a mapped roof is a slab on posts, not a block: posts stand in from the corners and along the long sides, and keep off any street that runs under it */
function canopy(b, cuts, gy) {
  const top = Math.max(cuts.length ? ARCH + .5 : 3, b.h), mh = top - .45, p = b.p, n = p.length, s = area(p) > 0 ? 1 : -1, posts = [], put = (x, y) => { if (within(p, x, y) && !cuts.some(q => within(q, x, y)) && !posts.some(o => Math.hypot(o[0] - x, o[1] - y) < 25)) posts.push([x, y]); };
  for (let i = 0; i < n && posts.length < 40; i += 2) { const j = (i + 2) % n, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], L = Math.hypot(dx, dy); if (L < 20) continue; const k = Math.max(1, Math.round(L / 80)), nx = -dy / L * 6 * s, ny = dx / L * 6 * s; for (let q = 0; q <= k; q++) { const t = Math.min(L - 7, Math.max(7, L * q / k)) / L; put(p[i] + dx * t + nx, p[i + 1] + dy * t + ny); } }
  const rings = posts.map(([x, y]) => [x - 1.6, y - 1.6, x + 1.6, y - 1.6, x + 1.6, y + 1.6, x - 1.6, y + 1.6]); return { ...b, parts: [{ id: b.id, p, h: top, mh, gy, hs: b.hs, rs: 'flat' }, ...rings.map(p => ({ id: b.id, p, h: mh, gy, post: true, rs: 'flat' }))], solids: rings };
}
export function clearRoads(data, height, skip = () => false) {
  const cells = new Map(), box = b => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); y0 = Math.min(y0, b.p[i + 1]); y1 = Math.max(y1, b.p[i + 1]); } return { b, x0, x1, y0, y1 }; };
  for (const b of data.buildings) { if (skip(b)) continue; const q = box(b); for (let i = Math.floor(q.x0 / 500); i <= Math.floor(q.x1 / 500); i++) for (let j = Math.floor(q.y0 / 500); j <= Math.floor(q.y1 / 500); j++) { const k = i + ',' + j; (cells.get(k) || cells.set(k, []).get(k)).push(q); } }
  const hits = new Map(), sides = new Map();
  for (const r of data.near?.length ? [...data.roads, ...data.near] : data.roads) {
    const cls = CLASSES[r.c]; if (!cls || !cls.car || r.c === 'service' || r.c === 'track' || r.tunnel === 'yes') continue;
    const p = r.p, dv = deckVerts(r), over = !!dv || (r.bridge && r.bridge !== 'no'), hw = (carriageWidth(r) / 2 + (over ? .8 : 1.2)) * 10;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], ay = p[i + 1], dx = p[i + 2] - ax, dy = p[i + 3] - ay, L = Math.hypot(dx, dy); if (L < 1) continue; const n = Math.max(1, Math.ceil(L / 15)), ux = dx / L, uy = dy / L, seen = new Map();
      for (let k = 0; k <= n; k++) { const x = ax + dx * k / n, y = ay + dy * k / n; for (const q of cells.get(Math.floor(x / 500) + ',' + Math.floor(y / 500)) || []) { if (x <= q.x0 || x >= q.x1 || y <= q.y0 || y >= q.y1 || !within(q.b.p, x, y)) continue; const e = seen.get(q.b) || { lo: k, hi: k }; e.hi = k; seen.set(q.b, e); } }
      /* a wall that stands in a lane without reaching the middle of the road: the building keeps its floors and gives up that strip */
      const edge = carriageWidth(r) / 2; if (L > 8 && (!over || dv)) for (const off of [edge - .3, edge * .55, -edge * .55, .3 - edge]) for (let k = 0; k <= n; k++) {
        const x = ax + dx * k / n - uy * off * 10, y = ay + dy * k / n + ux * off * 10; for (const q of cells.get(Math.floor(x / 500) + ',' + Math.floor(y / 500)) || []) { const b = q.b; if (x <= q.x0 || x >= q.x1 || y <= q.y0 || y >= q.y1 || seen.has(b) || b.k === 'roof' || !within(b.p, x, y)) continue; const w = sides.get(b) || { cuts: new Map(), g: null }; sides.set(b, w); if (over) { w.g ??= groundUnder(b.p, height); if (w.g + b.h < dv[i / 2] + (dv[i / 2 + 1] - dv[i / 2]) * k / n - SLAB) continue; }
          const o = 6, h = edge * 10 + 4; w.cuts.set(r.id + '/' + i, [ax - ux * o - uy * h, ay - uy * o + ux * h, ax + dx + ux * o - uy * h, ay + dy + uy * o + ux * h, ax + dx + ux * o + uy * h, ay + dy + uy * o - ux * h, ax - ux * o + uy * h, ay - uy * o - ux * h]); } }
      // An earlier baked road cut can leave a very short corner between the sampled
      // lane probes. Check only these known cut, simple ground-level footprints.
      // This preserves mapped stations, bridges, named landmarks and untouched outlines.
      if (!over && L > 8) {
        const w = edge * 10, nearby = new Set();
        for (let x = Math.floor((Math.min(ax, ax+dx)-w)/500); x <= Math.floor((Math.max(ax, ax+dx)+w)/500); x++)
          for (let y = Math.floor((Math.min(ay, ay+dy)-w)/500); y <= Math.floor((Math.max(ay, ay+dy)+w)/500); y++)
            for (const q of cells.get(x+','+y)||[]) nearby.add(q.b);
        for (const b of nearby) {
          if (!b.cut || b.k === 'roof' || b.k === 'train_station' || b.parts?.length || b.mh || seen.has(b)) continue;
          const d = ringDistance(b.p, ax, ay, ax+dx, ay+dy);
          if (d < .1 || d >= w-.5) continue;
          const o=6,h=w+4, quad=[ax-ux*o-uy*h,ay-uy*o+ux*h,ax+dx+ux*o-uy*h,ay+dy+uy*o+ux*h,ax+dx+ux*o+uy*h,ay+dy+uy*o-ux*h,ax-ux*o+uy*h,ay-uy*o-ux*h];
          // The finite rectangle (not a rounded segment end) must truly clip the polygon,
          // and only a residual corner: at least 90% of its area must remain.
          const v=sides.get(b)||{cuts:new Map()}, all=[...v.cuts.values(),quad], rem=all.reduce((rings,q)=>without(rings,q),[b.p]),A=Math.abs(area(b.p)),remain=rem.reduce((sum,p)=>sum+Math.abs(area(p)),0);
          if(remain>=A*.9 && remain<A-1){sides.set(b,v);v.cuts.set(r.id+'/'+i,quad);}
        }
      }
      for (const [b, e] of seen) {
        const h = hits.get(b) || { len: 0, deck: Infinity, cuts: [] }; hits.set(b, h); h.len += (e.hi - e.lo + 1) * L / n / 10;
        if (over) { if (dv) h.deck = Math.min(h.deck, dv[i / 2] + (dv[i / 2 + 1] - dv[i / 2]) * e.lo / n, dv[i / 2] + (dv[i / 2 + 1] - dv[i / 2]) * e.hi / n); continue; }
        const o = 12, x0 = ax - ux * o, y0 = ay - uy * o, x1 = ax + dx + ux * o, y1 = ay + dy + uy * o; h.cuts.push([x0 - uy * hw, y0 + ux * hw, x1 - uy * hw, y1 + ux * hw, x1 + uy * hw, y1 - ux * hw, x0 + uy * hw, y0 - ux * hw]);
      }
    }
  }
  const swap = new Map(); for (const b of data.buildings) if (b.k === 'roof' && !b.parts?.length && !skip(b) && !hits.has(b)) swap.set(b, canopy(b, [], groundUnder(b.p, height)));
  for (const [b, h] of hits) {
    if (h.len < 3) { if (h.cuts.length && b.k !== 'roof') { const w = sides.get(b) || { cuts: new Map() }; sides.set(b, w); h.cuts.forEach((q, i) => w.cuts.set('c' + i, q)); } continue; }   // a corner touching the centre line is a drawing error of a metre or so, not a crossing: it loses the corner
    const o = { ...b }, g = groundUnder(b.p, height); if (b.k === 'roof' && !b.parts?.length) { const cap = h.deck - SLAB - g; if (cap < LOW) swap.set(b, null); else swap.set(b, canopy({ ...b, h: Math.min(b.h, cap) }, h.cuts, g)); continue; } const all = b.parts?.length ? b.parts : [{ id: b.id, p: b.p, h: b.h, mh: b.mh, hs: b.hs }];
    if (h.deck < Infinity) { const cap = h.deck - SLAB - g; if (cap < LOW) { swap.set(b, null); continue; } if (cap < b.h) { o.h = +cap.toFixed(1); o.hs = 'below the bridge'; if (b.parts) o.parts = all.filter(q => (q.mh || 0) < cap - 1).map(q => ({ ...q, h: Math.min(q.h, o.h) })); } o.top = g + o.h; }
    if (h.cuts.length) {
      const open = rings => h.cuts.reduce((r, q) => without(r, q), rings), parts = [];
      for (const q of o.parts?.length ? o.parts : [{ ...all[0], h: o.h }]) { if ((q.mh || 0) >= ARCH - .4) { parts.push(q); continue; } for (const p of open([q.p])) parts.push({ ...q, p, h: q.h > ARCH + 2 ? ARCH : q.h }); if (q.h > ARCH + 2) parts.push({ ...q, mh: ARCH }); }
      o.parts = parts; o.solids = open([b.p]); if (!parts.length) { swap.set(b, null); continue; }
    }
    swap.set(b, o);
  }
  for (const [b, { cuts }] of sides) {
    if (!cuts.size) continue; const o = swap.has(b) ? swap.get(b) : b; if (!o) continue; const open = rings => [...cuts.values()].reduce((r, q) => without(r, q), rings);
    if (!o.parts?.length && !o.solids) { const r = open([o.p]); if (!r.length) swap.set(b, null); else if (r.length === 1) swap.set(b, { ...o, p: r[0].map(v => Math.round(v * 10) / 10) }); else swap.set(b, { ...o, solids: r, parts: r.map(p => ({ id: b.id, p, h: o.h, mh: o.mh, hs: o.hs })) }); continue; }
    const parts = (o.parts?.length ? o.parts : [{ id: b.id, p: o.p, h: o.h, mh: o.mh, hs: o.hs }]).flatMap(q => open([q.p]).map(p => ({ ...q, p }))); swap.set(b, parts.length ? { ...o, parts, solids: open(o.solids || [o.p]) } : null);
  }
  return swap.size ? { ...data, buildings: data.buildings.map(b => swap.has(b) ? swap.get(b) : b).filter(Boolean) } : data;
}
