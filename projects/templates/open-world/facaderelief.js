// Depth on the walls of bigger buildings and a stoep on houses: bays that stand out from the front with the real windows on them, piers between the windows, a band at every floor, and a covered porch at the door.
// Only walls that look on a street get any, and a tower all round. The footprint, the doors and what blocks your way stay as mapped. ledge: the box builder of buildings.js
import { FIXTURE } from './fixture-surface.js';
const FACE = { 2: FIXTURE.PLASTER, 3: FIXTURE.BRICK };
/* which bays of a wall stand out: [[first, how many]], never over the door and never at the very end of a wall */
export function outBays(bays, sd, entrance) { if (bays < 5) return []; const wide = sd > .5 ? 2 : 1, step = wide + (sd * 13 % 1 > .5 ? 2 : 1) + (bays > 12 ? 1 : 0), door = entrance ? Math.floor(bays / 2) : -9, o = [], used = Math.floor((bays - 2 - wide) / step) * step + wide; for (let b = Math.max(1, Math.floor((bays - used) / 2)); b + wide <= bays - 1; b += step) if (door < b || door >= b + wide) o.push([b, wide]); return o; }
export function relief(S, ledge, walls, { style, sd, wc, gmin, street, tower, low = -1e9, cap = 620 }) {
  if (style > 5) return 0; const from = S.idx.length, mark = FACE[style] || FIXTURE.MASONRY, trim = wc.clone().multiplyScalar(style === 1 ? 1.7 : .9), light = wc.clone().multiplyScalar(1.06), room = n => (S.idx.length - from) / 3 + n < cap; let made = 0;
  for (const w of walls) {
    const { ax, az, tx, tz, nx, nz, L, bays, gb, h, flag } = w; if (L < 6 || bays < 2) continue; const sees = [.25, .5, .75].some(u => [1.5, 3.5].some(d => street(ax + tx * L * u + nx * d, az + tz * L * u + nz * d))); if (!sees && !tower) continue;
    const rows = Math.max(1, Math.floor(h / 3.25 + .5)), H = h / rows, bw = L / bays; if (rows < 3) continue; const bar = (a, b, d, y0, y1, c = trim, m = mark) => (y0 = Math.max(y0, low + .05)) < y1 - .04 && ledge(S, ax + tx * a, az + tz * a, ax + tx * b, az + tz * b, nx, nz, d, y0, y1, c, gmin, m);
    const outs = sees && low < gb + .3 && style >= 2 && style <= 4 && sd * 29 % 1 < .72 ? outBays(bays, sd * 17 % 1, flag > 0) : [], deep = .5 + .35 * (sd * 41 % 1), y0 = gb + H, y1 = gb + h - .5, hit = b => outs.some(([o, n]) => b >= o && b <= o + n);
    for (const [b, n] of outs) { if (!room(34)) break; const a = b * bw, e = a + n * bw, q = S.pos.length / 3; bar(a, e, deep, y0, y1, wc);
      const f = S.facade, k = q * 4, v = [y0 - gb, y0 - gb, y1 - gb, y1 - gb], u = [b, b + n, b + n, b]; for (let i = 0; i < 4; i++) { f[k + i * 4] = u[i]; f[k + i * 4 + 1] = v[i]; f[k + i * 4 + 2] = h; f[k + i * 4 + 3] = -Math.abs(flag); }   // its front carries on the same windows as the wall behind it
      bar(a - .07, e + .07, deep + .09, y1, y1 + .16, light); bar(a + .05, e - .05, deep - .12, y0 - .2, y0, trim); made++; }
    const every = style === 1 ? 1 : 2, thick = style === 1 ? .05 : style === 0 ? .1 : .19, d = style === 1 ? .2 : style === 0 ? .26 : .15; if (style !== 2 && style !== 5) for (let b = 0, k = 0; b <= bays && k < 18 && room(10); b += every) { if (hit(b)) continue; const u = Math.max(thick, Math.min(L - thick, b * bw)); bar(u - thick, u + thick, d, style === 1 ? gb + .1 : rows > 2 && style !== 3 ? gb + H : gb - .1, gb + h - .22); k++; made++; }
    if (style >= 2 && style < 5) for (let r = Math.max(1, Math.ceil((low - gb) / H)); r < Math.min(rows, 12) && room(10); r++) { bar(.02, L - .02, r === 1 ? .17 : .075, gb + r * H - .06, gb + r * H + (r === 1 ? .16 : .07), light); made++; }
  }
  return made;
}
/* a covered stoep at the front door of a house. ground(x, z), street(x, z) */
export function porch(S, ledge, walls, { sd, roof, board, gmin, ground, street }) {
  const w = walls.find(q => q.flag > 0); if (!w || w.L < 4.2 || w.h < 2.9 || sd * 61 % 1 > .7) return false; const { ax, az, tx, tz, nx, nz, L, bays, gb } = w, deep = 1.5 + .5 * (sd * 19 % 1), mid = (Math.floor(bays / 2) + .5) * L / bays, half = Math.min(1.3 + 1.6 * (sd * 31 % 1), mid - .15, L - mid - .15); if (half < .9) return false;
  const at = (u, d) => [ax + tx * u + nx * d, az + tz * u + nz * d]; for (const u of [mid - half, mid, mid + half]) for (const d of [deep, deep + .7]) { const [x, z] = at(u, d); if (street?.(x, z) || Math.abs(ground(x, z) - gb) > .55) return false; }
  const bar = (a, b, d0, d1, y0, y1, c, m) => { const p = at(a, d0), q = at(b, d0); ledge(S, p[0], p[1], q[0], q[1], nx, nz, d1 - d0, y0, y1, c, gmin, m, true); }, hi = gb + Math.min(2.86, w.h - .1), lo = hi - .36;
  bar(mid - half, mid + half, 0, deep, gb - .7, gb + .03, board, FIXTURE.MASONRY); bar(mid - half - .15, mid + half + .15, deep - .02, deep + .16, lo - .14, lo + .02, board, FIXTURE.PAINT); const n = half > 1.9 ? 3 : 2; for (let i = 0; i < n; i++) { const u = mid - half + .05 + (2 * half - .2) * i / (n - 1); bar(u, u + .1, deep - .12, deep - .02, gb, lo - .1, board, FIXTURE.PAINT); }
  const q = S.pos.length / 3, A = at(mid - half - .15, 0), B = at(mid + half + .15, 0), C = at(mid + half + .15, deep + .18), D = at(mid - half - .15, deep + .18), s = (hi - lo) / (deep + .18), l = Math.hypot(1, s), N = [nx * s / l, 1 / l, nz * s / l];
  for (const [p, y] of [[A, hi], [B, hi], [C, lo], [D, lo]]) { S.pos.push(p[0], y, p[1]); S.nor.push(...N); S.col.push(roof.r, roof.g, roof.b); S.base.push(gmin); S.facade.push(0, 0, 0, 0); } const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); cr > 0 ? S.idx.push(q, q + 2, q + 1, q, q + 3, q + 2) : S.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); return true;
}
