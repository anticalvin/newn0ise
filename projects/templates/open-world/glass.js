// Windows that break. A round, a fist or a thrown thing that meets glass leaves a hole with a jagged edge and cracks running out of it.
// The walls are drawn by a shader that knows where every pane is (finish.js), so the break is drawn there too and can never lie on bricks. Here is only the list of the last breaks, and the sums that say whether a point on a wall is glass at all.
// A shop window nobody has put a name to can be reached into, once a day. Shops that carry a real name from the map break like any other, and that is all.
import { facadeStyle } from './buildings.js';
import { wallHit, SPARED } from './graffiti.js';
import { haul } from './errands.js';
import { CRACKS, N } from './cracks.js';

export const BAY = 2.95, idHash = id => ((id * 2654435761) >>> 0) / 4294967296;
const hash = idHash;
/* one window, from the middle of its bay and the floor of its storey: [half its width, sill, lintel] */
export const rectOf = (st, sd, H, shop, bay) => shop ? [1.36, .34, H - .98] : st === 0 ? [9, .92, H - .62] : st === 1 ? [9, .72, H] : st === 2 ? [.5 + .12 * sd, .72, Math.min(H - .42, 2.62)] : st === 3 ? [.74 + .22 * sd, .9, 2.42] : st === 4 ? [1.06, .42, H - .4] : st === 5 ? [1.12, .06, 2.38] : st === 6 ? [.62, .92, 2.18] : st === 8 ? [.46 + .1 * sd, 1.55, Math.max(3, Math.min(H - .7, 2.4 + H * .42))] : [bay % 3 ? 0 : .95, H - 1.35, H - .55];
/* The pane at u metres along a wall of length L and y metres above the building's own floor, by the rules the facade shader draws with. null: bricks. */
export function paneAt(b, area, L, u, y, front = true) {
  const h = b.h || 0; if (L < 1.7 || y < 0 || y > h || b.mh) return null; const st = facadeStyle(b, h, area), sd = hash(b.id * 31 + 7), rows = st === 8 ? 1 : Math.max(1, Math.floor(h / 3.25 + .5)), H = h / rows, bays = Math.max(1, Math.round(L / BAY)), c = u / L * bays, bay = Math.min(bays - 1, Math.floor(c)), row = Math.min(rows - 1, Math.floor(y / H)), px = (c - bay - .5) * BAY, py = y - row * H, shop = front && rows >= 3 && row === 0 && st !== 6 && st !== 7;
  const [hw, lo, hi] = rectOf(st, sd, H, shop, bay);
  if (Math.abs(px) > hw - .04 || py < lo + .03 || py > hi - .03 || st !== 1 && h - y < .55) return null; const shut = shop && (sd * 23.1 + bay * .71) % 1 < .16; return { shop, bay, row, shut, size: shop ? .95 : Math.min(.62, hw * .8, (hi - lo) * .45) };
}

export class Glass {
  constructor(world) { this.w = world; this.list = []; this.stats = { broken: 0, taken: 0 }; this.alarm = null; }
  floor(rec) { if (rec.floor !== undefined) return rec.floor; const w = this.w, p = rec.pts, n = p.length; let g = -1e9, A = 0; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, k = Math.max(1, Math.ceil(Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) / 4)); A += p[i] * p[j + 1] - p[j] * p[i + 1]; for (let s = 0; s < k; s++) g = Math.max(g, w.heightAt(p[i] + (p[j] - p[i]) * s / k, p[i + 1] + (p[j + 1] - p[i + 1]) * s / k)); } rec.area = Math.abs(A) / 2; return rec.floor = rec.b.gy ?? g; }
  /* is what the ray met (graffiti.js wallHit) a window? */
  pane(q) {
    if (!q?.rec?.b || SPARED.test(q.rec.b.k || '')) return null; const w = this.w, t = w.tileAt(q.x, q.z), f = t?.doors?.find(d => d.w && Math.abs((q.x - d.x) * Math.cos(d.yaw) - (q.z - d.z) * Math.sin(d.yaw)) < d.w / 2 - .2 && Math.hypot(q.x - d.x, q.z - d.z) < d.w / 2 + 2), g = f && w.heightAt(f.x, f.z);
    if (f && q.y > g + .5 && q.y < g + 3) return { shop: true, named: true, size: .9 }; if (f && q.y < g + 3.9) return null;
    const base = this.floor(q.rec), street = [2.5, 4.5, 7].some(d => w.streetAt?.(q.x + q.nx * d, q.z + q.nz * d)); return paneAt(q.rec.b, q.rec.area, q.L, q.u, q.y - base, street);
  }
  /* true if there was glass there and it went. d: the way the blow was going */
  hit(q, d, loud = false) {
    const o = this.pane(q); if (!o || o.shut) return false; const w = this.w, near = this.list.find(c => Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) < c.r * .8); if (near) return true;
    const r = o.size * (loud ? .75 : 1) * (.85 + Math.random() * .3), c = { x: q.x, y: q.y, z: q.z, nx: q.nx, nz: q.nz, r, shop: o.shop && !o.named, seed: Math.abs(q.rec.id % 99991) * 31 + (o.bay || 0), key: 'pane' + q.rec.id + '_' + (o.bay ?? '') }; this.list.push(c); if (this.list.length > N) this.list.shift(); this.sync(); this.stats.broken++;
    w.smash?.burst(q.x + q.nx * .15, q.y - .5, q.z + q.nz * .15, 9, .07, [0xcfe6ee, 0xa8c8d4, 0xe6f2f5], q.nx * 1.6 + d.x * .4, q.nz * 1.6 + d.z * .4, 1.6, true); w.a.fx?.play?.('glass', .8, { x: q.x - w.origin.x, y: q.y, z: q.z - w.origin.z });
    if (!loud) { w.a.hap?.(); w.brawl.report('hazard', q.x, q.z, .7, 32, 14); } if (c.shop) this.alarm = { x: q.x, z: q.z, y: q.y, t: 0, on: 1.2, n: 0 }; return true;
  }
  /* your fist, boot or bat at the wall in front of you */
  strike() { const w = this.w, p = w.walker, d = { x: Math.sin(p.yaw), y: 0, z: Math.cos(p.yaw) }, q = wallHit(w.bi.near(p.x, p.z, 2), { x: p.x, y: p.y + 1.25, z: p.z }, d, 1.35); return !!q && this.hit(q, d); }
  aim() { const w = this.w, me = w.walker; if (w.driving || w.home) return null; const c = this.list.find(c => c.shop && !c.done && Math.hypot(c.x + c.nx * .7 - me.x, c.z + c.nz * .7 - me.z) < 1.5 && Math.abs(c.y - me.y - 1.2) < 1.3), log = w.life.daily.errands.log; if (!c || log.done[c.key]) return null; return { kind: 'pane', c, text: 'Reach in and take what is there' }; }
  take(c) { const w = this.w, E = w.life.daily.errands; if (c.done || E.log.done[c.key]) return; c.done = true; E.log.done[c.key] = 1; const h = haul(c.seed, E.log.day, 'crack'); h.cash = 0; E.gain(h, 'took'); w.life.event = 'loot'; w.brawl.report('theft', c.x, c.z, .5, 45, 18); this.stats.taken++; w.life.save(); }
  sync() { const o = this.w.origin, U = CRACKS.uCrack.value; this.ox = o.x; this.oz = o.z; this.list.forEach((c, i) => U[i].set(c.x - o.x, c.y, c.z - o.z, c.r)); CRACKS.uCracks.value = this.list.length; }
  update(dt) {
    const w = this.w; if (this.list.length && (this.ox !== w.origin.x || this.oz !== w.origin.z)) this.sync(); const A = this.alarm; if (!A) return;
    A.t += dt; if (A.t > 24 || Math.hypot(A.x - w.walker.x, A.z - w.walker.z) > 130) { this.alarm = null; return; } if (A.t > A.on) { A.on += .62; w.a.fx?.play?.('shopAlarm', .5, { x: A.x - w.origin.x, y: A.y + 1.5, z: A.z - w.origin.z }); if (++A.n === 9) w.brawl.report('hazard', A.x, A.z, .5, 50, 10); }
  }
}
