// The shape of the Open City, as numbers. A harbour with a tower in it, five streets rising behind it like the seats of a theatre, stairs between them and the open sea to the south.
// Nothing here draws anything: the builder, the walls you cannot walk through, the camera, the crowd and the tests all ask this one file. The plan is fixed, so the city is the same
// city for everybody; which page stands on which lot changes with the day (web.js).
// Angles run from the sea: 0 is +z. A point is [sin a * r, cos a * r]. Every wall in the city runs along a ring or straight out from the middle, which is what lets a body slide along it.
import { dice, hash } from './symbols.js';
const PI = Math.PI, TAU = PI * 2, { sin, cos, max, min, abs, floor, hypot, atan2, round } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const WATER = 0, QUAY = [57, 72], R = [82, 124, 168, 214, 262], L = [1.4, 10, 20, 31, 43], HALF = 6.5, GAP = 0.74, RIM = 304;
export const AVENUES = [0.98, 1.68, 2.42, PI, TAU - 2.42, TAU - 1.68, TAU - 0.98], AVE = 5;
export const TOWER = { island: 13.5, y: L[0], r0: 6.2, r1: 9.8, turn: 13, turns: 7, top: L[0] + 91, deck: 12.5, shaft: 3.1 };
export const BRIDGES = [0, PI], BRIDGE = 2.7;
export const polar = (r, a) => [sin(a) * r, cos(a) * r], bearing = (x, z) => { const a = atan2(x, z); return a < 0 ? a + TAU : a; };
const off = (a, b) => { let d = a - b; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
/** Which stair a point is on, or -1. */
export function avenueAt(r, a) { for (let i = 0; i < AVENUES.length; i++) if (abs(sin(off(a, AVENUES[i])) * r) < AVE && cos(off(a, AVENUES[i])) > 0) return i; return -1; }
export const inGap = a => a < GAP || a > TAU - GAP;
/** The stone under a point. A stair is a slope to the feet and steps to the eye. */
export function ground(x, z) {
  const r = hypot(x, z), a = bearing(x, z);
  if (r < TOWER.island) return L[0];
  if (r < QUAY[0]) { for (const b of BRIDGES) if (abs(sin(off(a, b)) * r) < BRIDGE && cos(off(a, b)) > 0) return L[0]; return avenueAt(r, a) >= 0 && r > QUAY[0] - 7 ? L[0] - (QUAY[0] - r) * 0.42 : -6; }
  if (inGap(a)) return r < QUAY[1] ? L[0] : -6;
  if (r < R[0] + HALF) return L[0]; if (r > RIM) return L[4] + 26 + (r - RIM) * 1.1;
  for (let i = 0; i < 4; i++) { const from = R[i] + HALF, to = R[i + 1] - HALF; if (r <= from) return L[i]; if (r < to) return avenueAt(r, a) >= 0 ? L[i] + (L[i + 1] - L[i]) * clamp((r - from - 1) / (to - from - 2), 0, 1) : L[i]; }
  return L[4];
}
// ---------- lots ----------
export const DEPTH = 24;
/** Every lot: {n, ring, a, r (its front), w, d, y, [x,z] the doorstep, yaw facing in from the street}. The best places come first: the lots you see from the water. */
export const LOTS = (() => {
  const r = dice(20772077), out = []; for (let i = 0; i < 5; i++) { const front = R[i] + HALF, edges = [GAP + 3 / front, ...AVENUES.flatMap(a => [a - (AVE + 0.6) / front, a + (AVE + 0.6) / front]), TAU - GAP - 3 / front]; for (let k = 0; k < edges.length; k += 2) { const span = (edges[k + 1] - edges[k]) * front, count = max(1, round(span / (i ? 21.5 : 19.5))), ws = [...Array(count)].map(() => r.range(0.72, 1.3)), sum = ws.reduce((x, y) => x + y, 0); let u = edges[k] * front; for (const q of ws) { const w = q / sum * span, a = (u + w / 2) / front; u += w; const [x, z] = polar(front - 0.9, a); out.push({ ring: i, a, r: front, w: w - 0.5, d: DEPTH - (i ? r.range(0, 3) : 0), y: L[i], at: [x, z], yaw: bearing(x, z), seed: r.int(1, 99999) }); } } }
  // near the water and near the middle of the bowl first, but not in a row: neighbours should not be neighbours on the list
  const rank = l => l.ring * 26 + abs(off(l.a, PI)) * 16 + (hash('lot', l.seed) % 100) * 0.42; return out.sort((a, b) => rank(a) - rank(b)).map((l, n) => ({ ...l, n }));
})();
const cells = LOTS.map(l => ({ l, sa: sin(l.a), ca: cos(l.a) })), byRing = [0, 1, 2, 3, 4].map(i => cells.filter(c => c.l.ring === i));
/** How high a building is, by how many people read it yesterday: a quiet page is three floors, the busiest one is a landmark. */
export const heightFor = (views, most, seed = 1) => round(9 + 47 * Math.sqrt(clamp(views / max(1, most), 0, 1)) + (seed % 7) * 0.8);
export class Bowl {
  constructor() { this.h = LOTS.map(l => 9 + l.seed % 6); this.extra = []; }
  /** Everything solid in the column over a point: calls f(low, high). `pad` is how much wider a body makes the walls. */
  spans(x, z, pad, f) {
    const r = hypot(x, z), a = bearing(x, z); f(-40, ground(x, z)); if (r < 16) { const T = TOWER; if (r > T.r0 - pad && r < T.r1 + pad) { const p = a / TAU; for (let k = 0; k < T.turns; k++) { const y = T.y + T.turn * (p + k); if (k || p > 0.12) f(y - 0.5, y); } } if (r < T.deck + pad && r > T.shaft - pad) f(T.top - 0.6, T.top); if (r > 4.1 - pad && r < 5.1 + pad) { const c = abs(((a / TAU * 8) % 1) - 0.5) * TAU / 8 * r; if (c < 0.42 + pad) f(0, T.top + 9); } return; }
    // retaining walls: the ground a body's edge would be in
    if (pad) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = ground(x + (x / r * i + z / r * j) * pad, z + (z / r * i - x / r * j) * pad); if (g > ground(x, z) + 0.5) f(-40, g); }
    for (let i = 0; i < 5; i++) { if (r < R[i] + HALF - 1 || r > R[i] + HALF + DEPTH + 3) continue; for (const c of byRing[i]) { const l = c.l; if (abs(off(a, l.a)) * r > l.w / 2 + 4) continue; const d = x * c.sa + z * c.ca - l.r, u = x * c.ca - z * c.sa; if (d > -pad && d < l.d + pad && abs(u) < l.w / 2 + pad) f(l.y - 1, l.y + this.h[l.n]); } }
    for (const e of this.extra) { const dx = x - e.x, dz = z - e.z; if (e.r ? hypot(dx, dz) < e.r + pad : abs(dx * e.c - dz * e.s) < e.w + pad && abs(dx * e.s + dz * e.c) < e.d + pad) f(e.y, e.y + e.h); }
  }
}
/** Which way the air is going: up the middle of the tower, and over any building somebody is changing. */
export function lift(x, y, z, warm) { const r = hypot(x, z); if (r < TOWER.shaft + 0.4) return y < TOWER.top + 7 ? 15 : 0; let v = 0; for (const w of warm) { const d = hypot(x - w.x, z - w.z); if (d < 14 && y < w.y + 60) v = max(v, 9 * (1 - d / 14)); } return v; }
