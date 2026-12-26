// How a back yard is laid out: a patio at the back of the house, planted beds along the walls and stepping stones to the far end. The rest (yardkit.js) is set down round it. All of it lies on the ground and bends with it, so a steep yard gets one too.
// Pure: stage.js draws the strips. A yard is laid out by its size and its house, never by who might live there.
import { h1 } from './stalls.js';
/* what a strip is made of: [paint tins, pattern in the shader of stage.js] */
export const LAY = { slabs: [6, 1], brick: [7, 2], deck: [8, 3], concrete: [10, 4], soil: [9, 5], stones: [11, 6] };
const SEATS = ['stoeptable', 'roundtable', 'patiosofa', 'deckseats', 'patiobraai', 'eggseat'], BED = [['G34', 'G35', 'E39', 'G38'], ['G36', 'G40', 'G38', 'nature.fynbos-shrub'], ['E40-bucket-red-aloe', 'G36', 'nature.fynbos-shrub'], ['G35', 'G34', 'G40'], ['E44', 'E38', 'E42', 'G38']];
const PATIO = ['slabs', 'brick', 'deck', 'concrete', 'slabs', 'brick'];
/* the patio: against the longest back wall of the house, as deep as there is room for. c: { on, behind }. { x, z, nx, nz, w, d, lay } or null. x, z is on the wall, w half the width */
export function patio(l, c) {
  if (l.land < 34) return null; const p = l.b.p, F = l.front; let best = null;
  for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = (p[j] - p[i]) / 10, dz = (p[j + 1] - p[i + 1]) / 10, len = Math.hypot(dx, dz); if (len < 2.6) continue; const nx = dz * l.sign / len, nz = -dx * l.sign / len, x = (p[i] + p[j]) / 20, z = (p[i + 1] + p[j + 1]) / 20; if (F && nx * F.nx + nz * F.nz > .3 || !c.behind(x + nx * 1.4, z + nz * 1.4)) continue;
    let w = Math.min(len / 2 - .1, l.land > 200 ? 4.2 : 3.2), d = 0; for (; w > 1.2; w -= .4) { d = 0; for (let q = .8; q < (l.land > 200 ? 4 : 3); q += .4) { let ok = true; for (let a = -w; a <= w + .01; a += w / 3) if (!c.on(x + nx * q + nz * a, z + nz * q - nx * a)) ok = false; if (!ok) break; d = q; } if (d > 1.5) break; } if (d < 1.6 || w < 1.2) continue;
    const score = w * d * (F ? 1.4 - (nx * F.nx + nz * F.nz) : 1); if (!best || score > best.score) best = { x, z, nx, nz, w, d, score }; }
  if (best) best.lay = PATIO[Math.floor(h1(l.seed, 921) * PATIO.length)]; return best;
}
const strip = (p, w, k) => ({ p, w, tone: LAY[k][0], lay: LAY[k][1] });
/* the strips a patio is drawn with, and what stands on it. set(name, x, z, yaw) puts a scene down if it fits */
export function terrace(l, P, set) {
  const out = [strip([[P.x + P.nx * .06, P.z + P.nz * .06], [P.x + P.nx * P.d, P.z + P.nz * P.d]], P.w, P.lay)], yaw = Math.atan2(P.nx, P.nz), off = P.w > 2.6 ? (h1(l.seed, 923) > .5 ? 1 : -1) * (P.w - 1.8) : 0, n = Math.floor(h1(l.seed, 925) * SEATS.length);
  for (let i = 0; i < SEATS.length; i++) if (set(SEATS[(n + i) % SEATS.length], P.x + P.nx * (P.d / 2 + .25) + P.nz * off, P.z + P.nz * (P.d / 2 + .25) - P.nx * off, yaw)) break; return out;
}
/* beds along the walls, wherever nothing stands yet. edges: walls of the lot, { x0, z0, x1, z1, L, nx, nz } looking in. room(x, z, yaw, w, d): is it free? plant(model, x, z, yaw) */
export function beds(l, edges, c) {
  const out = [], kind = BED[Math.floor(h1(l.seed, 927) * BED.length)], most = l.land < 130 ? 10 : l.land < 320 ? 20 : 32, D = l.land < 130 ? .36 : .52, gates = [l.gate, l.sideGate].filter(Boolean); let n = 0;
  for (const w of edges) { const k = Math.floor(w.L / 1.15); if (k < 2) continue; const ux = (w.x1 - w.x0) / w.L, uz = (w.z1 - w.z0) / w.L, yaw = Math.atan2(w.nx, w.nz), step = w.L / k; let from = -1;
    for (let i = 0; i <= k; i++) { const u = (i + .5) * step, x = w.x0 + ux * u + w.nx * (D + .2), z = w.z0 + uz * u + w.nz * (D + .2), ok = i < k && n < most && c.behind(x, z) && !gates.some(g => Math.hypot(g.x - x, g.z - z) < 1.9) && c.room(x, z, yaw, step / 2, D);
      if (ok) { if (from < 0) from = i; n++; continue; } if (from < 0) continue; if (i - from > 1) { const P = q => [w.x0 + ux * q + w.nx * (D + .2), w.z0 + uz * q + w.nz * (D + .2)]; out.push(strip([P(from * step + .12), P(i * step - .12)], D, 'soil'));
        for (let q = from; q < i; q++) { const [a, b] = P((q + .5) * step + (h1(l.seed, q, 929) - .5) * .3); c.plant(kind[Math.floor(h1(l.seed, q * 3 + i, 931) * kind.length)], a, b, h1(l.seed, q, 933) * 6.28); c.claim?.(a, b); } } from = -1; } }
  return out;
}
/* stones from the edge of the patio down the garden, until something is in the way */
export function stones(l, P, c) {
  if (l.land < 90) return []; const side = (h1(l.seed, 935) - .5) * P.w, bend = (h1(l.seed, 937) - .5) * .5, p = [[P.x + P.nx * (P.d + .05) + P.nz * side, P.z + P.nz * (P.d + .05) - P.nx * side]]; let a = Math.atan2(P.nx, P.nz);
  for (let i = 0; i < 16; i++) { a += bend * .16; const [x, z] = p.at(-1), X = x + Math.sin(a) * .8, Z = z + Math.cos(a) * .8; if (!c.on(X + Math.sin(a) * .8, Z + Math.cos(a) * .8) || !c.room(X, Z, a, .3, .3)) break; p.push([X, Z]); } return p.length > 4 ? [strip(p, .34, 'stones')] : [];
}
/* is a point on one of these strips? */
export function on(strips, x, z, pad = .15) { for (const s of strips || []) for (let i = 1; i < s.p.length; i++) { const [ax, az] = s.p[i - 1], [bx, bz] = s.p[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, u = ((x - ax) * dx + (z - az) * dz) / L, v = ((x - ax) * dz - (z - az) * dx) / L; if (u > -pad && u < L + pad && Math.abs(v) < s.w + pad) return true; } return false; }
