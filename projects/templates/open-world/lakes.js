// Fresh water with a bed under it: how deep a dam or vlei is at a distance from its shore, and which water stands over a spot. The city beds are dug by tools/world/lakes.mjs, the country ones by wilds.js, both with bedAt().
export const DEEP = 6;
/* the ground d metres in from the shore of water standing at y: ankle deep at the edge, over your head after about eight metres */
export const bedAt = (y, d) => y - .3 - Math.min(DEEP - .3, d * .19);
const C = 250;
/* every lake of one city, found by where you stand. list: [[y, x, z, x, z, …]] in region metres */
export class Lakes {
  constructor(list = []) { this.cells = new Map(); this.n = list.length; for (const l of list) { const q = { y: l[0], p: l, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (let i = 1; i < l.length; i += 2) { q.x0 = Math.min(q.x0, l[i]); q.x1 = Math.max(q.x1, l[i]); q.z0 = Math.min(q.z0, l[i + 1]); q.z1 = Math.max(q.z1, l[i + 1]); } for (let a = Math.floor(q.x0 / C); a <= Math.floor(q.x1 / C); a++) for (let b = Math.floor(q.z0 / C); b <= Math.floor(q.z1 / C); b++) { const k = a + ',' + b; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(q); } } }
  /* the level of the water over a spot, or null on dry land */
  at(x, z) {
    const l = this.cells.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!l) return null; let top = null;
    for (const q of l) { if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; const p = q.p; let c = false; for (let a = 1, b = p.length - 2; a < p.length; b = a, a += 2) if ((p[a + 1] > z) !== (p[b + 1] > z) && x < (p[b] - p[a]) * (z - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) c = !c; if (c) top = Math.max(top ?? -1e9, q.y); }
    return top;
  }
}
