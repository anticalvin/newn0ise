import {gameStorage} from '../../../src/core/game-storage.js';
// Paint on walls. Two halves share one aerosol: tags, throw-ups and pieces that were here before you (one atlas, one mesh per tile), and the can in your own hand.
// Letters are strokes, not a typeface: a word is a set of hand movements, drawn thin for a tag, fat and outlined for a throw-up. Every name on a wall is invented.
// walls(), wallHit() and cellsOf() are pure, so node can test them.
import * as THREE from 'three';
import {softPointMap} from './soft-point.js';
import { h1 } from './stalls.js';
import { glassOf } from './buildings.js';
import { clipWallArt } from './wallart.js';

const G = Object.fromEntries(Object.entries({
  A: '0,1 .5,0 1,1|.2,.64 .82,.6', B: '.1,0 .1,1|.1,0 .82,.08 .8,.42 .15,.48 .98,.58 .9,.95 .1,1', C: '.95,.15 .5,0 .05,.3 .05,.7 .5,1 .95,.85', D: '.1,0 .1,1|.1,0 .7,.06 1,.5 .7,.94 .1,1', E: '.95,0 .1,.02 .08,.98 .95,1|.1,.5 .75,.48',
  F: '.95,0 .1,.03 .1,1|.1,.48 .75,.46', G: '.95,.15 .5,0 .05,.3 .05,.7 .5,1 .95,.85 .95,.55 .55,.55', H: '.08,0 .1,1|.92,0 .9,1|.1,.52 .9,.48', I: '.5,0 .5,1', J: '.8,0 .82,.8 .45,1 .08,.8', K: '.1,0 .1,1|.92,0 .15,.5 .95,1', L: '.1,0 .1,.98 .92,1',
  M: '.02,1 .15,0 .5,.6 .85,0 .98,1', N: '.08,1 .1,0 .9,1 .92,0', O: '.5,0 .05,.3 .05,.7 .5,1 .95,.7 .95,.3 .5,0', P: '.1,1 .1,0 .85,.05 .92,.4 .12,.54', R: '.1,1 .1,0 .85,.05 .9,.4 .15,.52 .95,1', S: '.92,.12 .45,0 .08,.22 .5,.48 .95,.72 .5,1 .05,.86', T: '0,.02 1,0|.5,.02 .5,1',
  U: '.08,0 .08,.75 .5,1 .92,.75 .92,0', V: '0,0 .5,1 1,0', W: '0,0 .22,1 .5,.35 .78,1 1,0', X: '0,0 1,1|1,0 0,1', Y: '0,0 .5,.5 1,0|.5,.5 .48,1', Z: '.02,.02 .95,0 .05,.98 1,1', 0: '.5,0 .05,.3 .05,.7 .5,1 .95,.7 .95,.3 .5,0', 1: '.2,.2 .55,0 .55,1', 3: '.1,.08 .85,.08 .5,.45 .95,.72 .5,1 .05,.9', 7: '0,0 1,0 .4,1'
}).map(([k, s]) => [k, s.split('|').map(l => l.split(' ').map(p => p.split(',').map(Number)))]));
export const WORDS = ['SKELM', 'EISH', 'DALA', 'MOJA', 'KIFF', 'STOEP', 'GROOVE', 'VONK', 'ZEBU', 'KAPOW', 'NAGS', 'WINDY', 'LAAIT', 'SONIK', 'BOKKO', 'DUIKER', 'TWAK', 'AWEH', 'RUIS', 'JOZI7', 'HAAI', 'ZULA', 'OROK', 'FYNBO', 'GOGGA', 'SHWEET', 'TJOP', 'MZANZI', 'VLAM', 'YEBO', 'KOEKS', 'NAAF', 'DRIFT', 'HOEK', 'LEKKA', 'SKRIK', 'MANTIS', 'BRAKA', 'NOVA3', 'STORM'];
export const PAINT = ['#f4f1ea', '#111214', '#d7263d', '#f28a1e', '#f5cf2e', '#3fa648', '#1c9fb5', '#2852c8', '#7a3fb0', '#e65a9c'];
const COLS = 4, ROWS = 12, CW = 512, CH = 256, CELLS = COLS * ROWS;

// ---------- the aerosol ----------
const path = (x, p) => { x.beginPath(); x.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) { const m = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; x.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); } if (p.length === 2) x.lineTo(...p[1]); };
/* one movement of the can: a wet middle, a soft edge and specks beyond it */
function spray(x, p, w, c, r, soft = 1) {
  x.save(); x.strokeStyle = x.fillStyle = c; x.lineCap = x.lineJoin = 'round'; for (const [k, a] of [[1 + .9 * soft, .1], [1 + .5 * soft, .22], [1 + .2 * soft, .5], [.92, .95]]) { x.globalAlpha = a; x.lineWidth = w * k; path(x, p); x.stroke(); }
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.min(70, L * .5); for (let k = 0; k < n; k++) { const u = r(), a = r() * 6.28, d = w * (.5 + r() * r() * 1.5), s = .6 + r() * 1.5; x.globalAlpha = .12 + r() * .4; x.fillRect(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u + Math.cos(a) * d, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u + Math.sin(a) * d, s, s); } }
  x.restore();
}
function drip(x, X, Y, len, w, c) { x.save(); x.strokeStyle = x.fillStyle = c; x.globalAlpha = .9; x.lineCap = 'round'; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + w * .3, Y + len); x.stroke(); x.beginPath(); x.ellipse(X + w * .3, Y + len, w * .75, w, 0, 0, 7); x.fill(); x.restore(); }
/* a word as strokes in a w × h box at (X, Y) */
function word(s, X, Y, w, h, r, { lean = 0, jump = .1, tight = .16 } = {}) { const n = s.length, cw = w / (n + (n - 1) * -tight), out = []; for (let i = 0; i < n; i++) { const x0 = X + i * cw * (1 - tight), k = 1 + (r() - .5) * jump * 2, y0 = Y + h * (r() - .5) * jump, t = (r() - .5) * jump; for (const l of G[s[i]] || G.O) out.push(l.map(([a, b]) => { const px = a * cw * .94, py = b * h * k; return [x0 + px + (h - py) * lean - py * t, y0 + py + px * t]; })); } return out; }
const seeded = n => { let k = 1 + n * 7919; return () => (k = k * 16807 % 2147483647) / 2147483647; };
/* which of the 48 drawings a painted spot shows. walls() picks from the first 32; a third of them take one of the later sixteen of the same sort instead */
export const vary = (c, r) => r > .34 ? c : c < 15 ? 32 + c % 7 : c < 26 ? 39 + c % 5 : 44 + c % 4;
/* one cell of the atlas: 0-14 and 32-38 tags, 15-25 and 39-43 throw-ups, 26-31 and 44-47 full pieces */
function cell(x, n) {
  const r = seeded(n + 11), W = CW, H = CH, s = WORDS[(n * 7 + 3) % WORDS.length], pick = a => a[Math.floor(r() * a.length)];
  if (n < 15 || n > 31 && n < 39) {
    const c = pick(['#111214', '#111214', '#f4f1ea', '#d7263d', '#2852c8', '#1c9fb5', '#7a3fb0']), w = 7 + r() * 6, st = word(s, 58, 62, 380, 118, r, { lean: .12 + r() * .22, jump: .18, tight: .22 }); for (const p of st) spray(x, p, w, c, r);
    const e = r(); if (e < .4) spray(x, [[60, 206], [250, 186 + r() * 20], [450, 204]], w * .8, c, r); else if (e < .7) spray(x, [[44, 40], [30, 130], [60, 214], [260, 226], [468, 200], [484, 90], [440, 34]], w * .7, c, r); if (r() > .45) { const X = 70 + r() * 340; spray(x, [[X, 46], [X + 8, 20], [X + 22, 40], [X + 34, 16], [X + 46, 40], [X + 60, 20], [X + 66, 46]], w * .55, c, r); }
    for (let i = 0; i < 4; i++) if (r() > .4) { const p = pick(pick(st) ? st : st), q = p[p.length - 1]; drip(x, q[0], q[1], 14 + r() * 44, 2.4 + r() * 1.6, c); } return;
  }
  const big = n >= 26 && n < 32 || n > 43, two = [['#f4f1ea', '#111214'], ['#f5cf2e', '#2852c8'], ['#e65a9c', '#111214'], ['#1c9fb5', '#111214'], ['#f28a1e', '#7a3fb0'], ['#3fa648', '#111214'], ['#d7263d', '#f4f1ea']], [fill, line] = two[n % two.length], fat = big ? 32 : 37, st = word(s.slice(0, 5), 66, big ? 70 : 66, 372, big ? 116 : 126, r, { lean: big ? .1 : .04, jump: big ? .12 : .16, tight: big ? .1 : .06 });
  if (big) { const bg = PAINT[4 + (n * 3) % 6]; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, X = 256 + Math.cos(a) * 178, Y = 132 + Math.sin(a) * 74; spray(x, [[X, Y], [X + 6, Y + 3]], 62, bg, r, .5); } spray(x, [[90, 132], [256, 126], [420, 136]], 120, bg, r, .3); }
  const all = (w, c, dx = 0, dy = 0) => { x.save(); x.translate(dx, dy); x.strokeStyle = c; x.lineCap = x.lineJoin = 'round'; x.lineWidth = w; for (const p of st) { path(x, p); x.stroke(); } x.restore(); };
  if (big) for (let i = 9; i > 0; i--) all(fat + 11, line === '#f4f1ea' ? '#111214' : line, -i * 1.5, i * 1.5); for (const p of st) spray(x, p, fat + 9, line, r, .16); all(fat, fill);
  // the inside is sprayed too: cloudy, with a second colour low down
  x.save(); x.globalCompositeOperation = 'source-atop'; for (const p of st) for (const q of p) { x.globalAlpha = .16; x.fillStyle = r() > .5 ? '#ffffff' : '#000000'; x.beginPath(); x.arc(q[0] + (r() - .5) * 26, q[1] + (r() - .5) * 26, 9 + r() * 9, 0, 7); x.fill(); } x.restore();
  if (big) { const c2 = PAINT[2 + (n * 5) % 8]; for (const p of st) { const lo = p.filter(q => q[1] > 128); if (lo.length > 1) spray(x, lo, fat * .42, c2, r, .8); } }
  for (const p of st) { const a = p[0], b = p[1], u = .18, v = .5; x.save(); x.globalAlpha = .9; x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(a[0] + (b[0] - a[0]) * u - fat * .2, a[1] + (b[1] - a[1]) * u - fat * .2); x.lineTo(a[0] + (b[0] - a[0]) * v - fat * .2, a[1] + (b[1] - a[1]) * v - fat * .2); x.stroke(); x.restore(); }
  if (big) for (let i = 0; i < 3; i++) { const X = 70 + r() * 370, Y = 40 + r() * 40; spray(x, [[X - 11, Y], [X + 11, Y]], 3, '#ffffff', r); spray(x, [[X, Y - 14], [X, Y + 14]], 3, '#ffffff', r); }
  for (let i = 0; i < 3; i++) { const p = pick(st), q = p[p.length - 1]; drip(x, q[0] + (r() - .5) * 14, q[1] + fat * .5, 10 + r() * 28, 3, line); }
}
/* weather takes a little off everything */
function wear(x, n) { const r = seeded(n + 900); x.save(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.globalAlpha = .15 + r() * .5; const s = 1 + r() * r() * 7; x.fillRect(r() * CW, r() * CH, s, s * (.4 + r())); } x.restore(); }

// ---------- where it goes ----------
export const SPARED = /church|cathedral|chapel|mosque|temple|synagogue|shrine|monastery|school|kindergarten|college|university|hospital|clinic|museum|memorial|monument|embassy|police|fire_station|government|courthouse|townhall|greenhouse|roof|carport|shed|hut|stadium|grandstand/;
export const PLAIN = /industrial|warehouse|retail|commercial|parking|garage|service|supermarket|construction|train_station|transportation/;
/* Is there really a wall here, and no door in it? A building drawn in parts can stand back from its outline, or hang over the street; paint belongs on what is drawn. door: where people go in (yards.js ways), tile metres */
export function held(b, door = null) {
  const E = []; for (const q of b.parts || []) { if (q.mh > .4) continue; for (let i = 0, n = q.p.length; i < n; i += 2) E.push([q.p[i] / 10, q.p[i + 1] / 10, q.p[(i + 2) % n] / 10, q.p[(i + 3) % n] / 10, q.h || b.h]); }
  const on = (x, z, top) => E.some(([ax, az, bx, bz, h]) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return h >= top && Math.hypot(ax + dx * u - x, az + dz * u - z) < .12; });
  return (x, z, w, yaw, top = 2) => { if (door && Math.abs(door.x - x) < w / 2 + 1.2 && Math.hypot(door.x - x, door.z - z) < w / 2 + 1.2) return false; if (!b.parts?.length) return true; const c = Math.cos(yaw) * w * .48, s = -Math.sin(yaw) * w * .48; return on(x, z, top) && on(x - c, z - s, top) && on(x + c, z + s, top); };
}
/* walls worth painting in a tile: [x, y, z, yaw, width, height, cell]. `open(x, z)` is true where nothing is built; alleys and blank commercial sides get most of it. */
export function walls(tile, H, open, spared = () => false, max = 560) {
  const out = []; for (const b of tile.buildings) {
    if (b.h < 2.8 || b.mh || SPARED.test(b.k || '') || spared(b.id)) continue; const p = b.p, n = p.length / 2, plain = PLAIN.test(b.k || ''), id = b.id % 1000003; let A = 0, made = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } const s = A > 0 ? 1 : -1; if (Math.abs(A) / 200 < 45) continue; const G = glassOf(b, b.h, Math.abs(A) / 200), ok = held(b, tile.ways?.get(b.id)?.f); let long = 0, enter = -1; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); if (l > long) { long = l; enter = i; } }
    for (let i = 0; i < n && made < 5; i++) {
      const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, dx = p[j * 2] / 10 - ax, dz = p[j * 2 + 1] / 10 - az, L = Math.hypot(dx, dz); if (L < 3.4) continue; const nx = s * dz / L, nz = -s * dx / L, mx = ax + dx / 2, mz = az + dz / 2; if (mx < 2 || mz < 2 || mx > 998 || mz > 998 || !open(mx + nx * .7, mz + nz * .7)) continue;
      const alley = !open(mx + nx * 5.5, mz + nz * 5.5) || !open(mx + nx * 3.2, mz + nz * 3.2), want = alley ? .92 : plain ? .72 : b.h > 9 ? .3 : .13; if (h1(id, i, 211) > want) continue;
      const k = Math.min(alley || plain ? 4 : 2, Math.floor(L / 4.5) || 1); for (let q = 0; q < k; q++) {
        const r = t => h1(id, i * 7 + q, t), kind = r(223), c = kind < .62 ? Math.floor(r(227) * 15) : kind < .9 ? 15 + Math.floor(r(227) * 11) : 26 + Math.floor(r(227) * 6); let w = Math.min(L / k - .3, c < 15 ? 1.3 + r(229) * 1.5 : c < 26 ? 2.4 + r(229) * 1.4 : 4.2 + r(229) * 1.6); if (w < 1.1) continue;
        /* never over a window or a door: small enough to go under the sill, or on the bare wall between two windows */
        const bays = Math.max(1, Math.round(L / 2.95)), bw = L / bays; let u = (q + .5) / k + (r(233) - .5) * Math.max(0, L / k - w - .3) / L, low = false; if (G.sill > .75) { w = Math.min(w, (G.sill - .16) * 2); low = true; } else if (G.pier > .95) { w = Math.min(w, G.pier); u = Math.max(1, Math.min(bays - 1, Math.round(u * bays))) / bays; if (bays < 2) continue; } else continue;
        if (w < 1.1) continue; if (i === enter && Math.abs(u * L - (Math.floor(bays / 2) + .5) * bw) < w / 2 + 1.05) continue; const h = w / 2, x = ax + dx * u, z = az + dz * u, e = w / 2 / L;
        const g = [-1, 0, 1].map(t => H(ax + dx * (u + e * t) + nx * .3, az + dz * (u + e * t) + nz * .3)), top = Math.max(...g); if (top - Math.min(...g) > .5 || !open(x + nx * .7, z + nz * .7)) continue; const y = low ? top + .1 + r(239) * Math.max(0, G.sill - h - .14) : top + (c < 15 ? .5 + r(239) * .8 : .12 + r(239) * .25); if (y + h > top + b.h - .3 || !ok(x, z, w, Math.atan2(nx, nz), y + h - top)) continue; out.push([x + nx * .045, y, z + nz * .045, Math.atan2(nx, nz), w, h, c]); made++;
      }
    }
    if (out.length >= max) break;
  } return out.slice(0, max);
}
/* the wall a ray meets: footprints are vertical, so this is a flat sum. records are BuildingIndex rows ({pts, b}). Returns { d, x, y, z, ax, az, bx, bz, u (metres along), L, nx, nz } or null. */
export function wallHit(records, o, d, max = 6) {
  let best = null; for (const rec of records) { const p = rec.pts; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], az = p[j + 1], ex = p[i] - ax, ez = p[i + 1] - az, det = d.x * ez - d.z * ex; if (Math.abs(det) < 1e-6) continue; const qx = ax - o.x, qz = az - o.z, t = (qx * ez - qz * ex) / det, u = (qx * d.z - qz * d.x) / det; if (t <= .05 || t > max || u < 0 || u > 1 || (best && t >= best.d) || o.y + d.y * t > (rec.top ?? Infinity)) continue; const L = Math.hypot(ex, ez); if (L < .4) continue; let nx = ez / L, nz = -ex / L; if (nx * d.x + nz * d.z > 0) { nx = -nx; nz = -nz; } best = { d: t, x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, ax, az, bx: p[i], bz: p[i + 1], u: u * L, L, nx, nz, rec }; } } return best;
}
/* yard walls, containers and spaza shacks as records wallHit can read. boxes: stage.js solids { c, h, q, of } */
const FLAT = /container|SPAZA|backyard-room/;
export function boxWalls(boxes) { const out = []; for (const o of boxes) { const q = o.of; if (!q || o.gone || !(q[7] || FLAT.test(q[0])) || o.h[1] < .45) continue; const X = o.h[0] / .95, Z = o.h[2] / .92, s = Math.sin(q[4]), c = Math.cos(q[4]); out.push({ top: o.c[1] + o.h[1], pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [o.c[0] + a * X * c + b * Z * s, o.c[2] - a * X * s + b * Z * c]) }); } return out; }
/* the three caps, and how much wider the paint lands from further off (in steps, so a stroke stays one record) */
export const CAPS = [['skinny', .03], ['fat', .085], ['roller', .19]], REACH = 5.2;
export const spreadAt = (cap, d) => CAPS[cap][1] * (1 + Math.round(Math.max(0, d - 1.4) * 2) * .11);
/* a wall is painted in squares of canvas this big, so a long wall costs only what you cover */
export const SQ = { w: 4.4, h: 3.3, px: 232 };
// User paint survives a missing host in storage but is never displayed as a floating board.
// Three samples along the actual section verify a real face at the saved location.
export function livePaintSupported(q,records) {
  const s=q.s,tx=(s.b[0]-s.a[0])/s.L,tz=(s.b[1]-s.a[1])/s.L;
  if(!Number.isFinite(tx+tz)||!(q.w>0))return false;
  for(const offset of [-.43,0,.43]) {
    const x=q.wx+tx*q.w*offset,z=q.wz+tz*q.w*offset,d={x:-s.n[0],y:0,z:-s.n[1]},o={x:x+s.n[0]*.22,y:s.y+Math.min(SQ.h*.5,1.1),z:z+s.n[1]*.22};
    const hit=wallHit(records,o,d,.42);
    if(!hit||hit.d<.12||Math.abs(hit.nx*s.n[0]+hit.nz*s.n[1])<.97)return false;
  }
  return true;
}
export const cellsOf = (u, r) => { const a = Math.floor((u - r) / SQ.w), b = Math.floor((u + r) / SQ.w); return a === b ? [a] : [a, b]; };

/* The road's own concrete: names all along the safety barriers of a highway, on both faces, and big letters on the walls that hold up a ramp. Same records as walls(). paint: lines of [x, z, foot]; sides: [ax, az, bx, bz, foot, top, yaw]. */
export function roadside({ paint = [], sides = [] } = {}, share = .55, max = 260) {
  const out = [], tag = r => Math.floor(r * 15);
  for (const l of paint) { let run = 0; for (let i = 1; i < l.length && out.length < max; i++) { const [ax, az, ay] = l[i - 1], [bx, bz, by] = l[i], L = Math.hypot(bx - ax, bz - az); run += L; if (run < 9 || L < 1.6) continue; run = 0; const k = Math.round(ax * 7), m = Math.round(az * 7), dx = (bx - ax) / L, dz = (bz - az) / L; if (h1(k, m, 301) > share) continue;
    for (const s of [1, -1]) { if (h1(k, m, 303 + s) > .6) continue; const w = .84 + h1(k, m, 307 + s) * .1, u = (w / 2 + .1 + h1(k, m, 311 + s) * Math.max(0, L - w - .2)) / L, nx = -dz * s, nz = dx * s, x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (x < 1 || z < 1 || x > 999 || z > 999) continue; out.push([x + nx * .14, ay + (by - ay) * u + .33, z + nz * .14, Math.atan2(nx, nz), w, w / 2, tag(h1(k, m, 313 + s))]); } } }
  let last = null; for (const [ax, az, bx, bz, foot, top, yaw] of sides) { if (out.length >= max) break; const L = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, H = top - foot, k = Math.round(x * 7), m = Math.round(z * 7); if (L < 2 || last && Math.hypot(last[0] - x, last[1] - z) < last[2] || x < 3 || z < 3 || x > 997 || z > 997 || h1(k, m, 321) > .75) continue;
    const big = H > 2.5, w = Math.min(L * (big ? .96 : .8), (H - .45) * 2, big ? 5.4 : 3); if (w < 1.1) continue; const r = h1(k, m, 323), c = w < 1.9 ? tag(r) : big && r > .45 ? 26 + Math.floor((r - .45) / .551 * 6) : 15 + Math.floor(r * 11); last = [x, z, w + 1.2 + h1(k, m, 327) * 5]; out.push([x + Math.sin(yaw) * .05, foot + .2, z + Math.cos(yaw) * .05, yaw, w, w / 2, c]); }
  return out;
}
/* garden and yard walls get a name now and then. items: [kind, x, y, z, yaw, …] as stage.js lays them */
export const SOLID = { vibracrete: [.105, .22, 2], facebrick: [.155, .1, 1.7], plaster: [.13, .1, 1.7] };
export function yardWalls(items, max = 260) { const out = []; for (const [kind, x, y, z, yaw, , , wall] of items) { const S = wall && SOLID[kind]; if (!S || out.length >= max) continue; const k = Math.round(x * 5), m = Math.round(z * 5); if (h1(k, m, 331) > .19) continue; const w = 1.3 + h1(k, m, 333) * 1.2, s = h1(k, m, 335) > .35 ? 1 : -1, a = yaw + (s < 0 ? Math.PI : 0), r = h1(k, m, 337); out.push([x + Math.sin(a) * S[0], y + S[1] + h1(k, m, 339) * Math.max(0, S[2] - w / 2 - S[1] - .1), z + Math.cos(a) * S[0], a, w, w / 2, w > 2.1 ? 15 + Math.floor(r * 11) : Math.floor(r * 15)]); } return out; }

const KEY = 'n0ise-za-spray1', LIMIT = 60000;
/* the mark on the wall: a ring in the can's own colour, as big as the paint will land */
export const nib = (colour, px, on) => { const r = Math.max(3, Math.min(60, px)).toFixed(1), c = PAINT[colour]; return `<svg viewBox="-70 -70 140 140" width="140" height="140" fill="none"><circle r="${r}" stroke="#000" stroke-opacity=".4" stroke-width="4"/><circle r="${r}" stroke="${on ? c : '#fff'}" stroke-opacity="${on ? 1 : .55}" stroke-width="2"${on ? '' : ' stroke-dasharray="3 5"'}/><circle r="1.6" fill="${on ? c : '#fff'}" stroke="#000" stroke-opacity=".35"/></svg>`; };
export class Graffiti {
  constructor(world) { this.w = world; this.sets = new Map(); this.next = 0; this.group = new THREE.Group(); this.group.name = 'spray'; this.live = new Map(); this.colour = 2; this.cap = 0; this.last = null; this.dwell = 0; this.t = 0; try { this.saved = JSON.parse(gameStorage.getItem(KEY)) || {}; } catch { this.saved = {}; } }
  // ---------- what was here before you ----------
  mats() {
    if (this.mat) return; const cv = this.cv = document.createElement('canvas'); cv.width = CW * COLS; cv.height = CH * ROWS; this.cx = cv.getContext('2d'); this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  }
  /* the atlas is painted a few cells a frame, so arriving in a city never waits for it */
  paintAtlas(n = 2) { if (!this.mat || this.next >= CELLS) return; const x = this.cx; for (; n-- && this.next < CELLS; this.next++) { x.save(); x.translate((this.next % COLS) * CW, Math.floor(this.next / COLS) * CH); x.beginPath(); x.rect(0, 0, CW, CH); x.clip(); cell(x, this.next); x.restore(); } if (this.next >= CELLS) { for (let i = 0; i < CELLS; i++) { x.save(); x.translate((i % COLS) * CW, Math.floor(i / COLS) * CH); wear(x, i); x.restore(); } this.tex.needsUpdate = true; for (const m of this.sets.values()) m.visible = true; } }
  get done() { return this.next >= CELLS; }
  /* on buildings and on the road's own concrete: stands as long as they do (wallart.js) */
  wall(t, H) { const w = this.w, bush = t.data.country && !t.data.town; return this.mesh([...bush ? [] : walls({ buildings: t.data.buildings, ways: t.lots?.ways }, H, (x, z) => !w.bi.inside(x + t.ox, z + t.oz), id => !!w.landmarks?.has?.(id)), ...roadside(t.decks, bush ? .14 : .8)]); }
  /* on garden walls, which come and go with the street */
  build(t) { if (this.sets.has(t.key) || t.data.country && !t.data.town) return; const m = this.mesh(yardWalls(this.w.stage?.sets.get(t.key)?.L.items || [])); if (!m) return; t.props.add(m); this.sets.set(t.key, m); }
  mesh(l) {
    if (!l.length) return null; this.mats();
    const p = [], n = [], u = [], ix = []; for (const [x, y, z, yaw, W, h, c0] of l) { const c = vary(c0, h1(Math.round(x * 5), Math.round(z * 5), 341)), q = p.length / 3, ax = Math.cos(yaw) * W / 2, az = -Math.sin(yaw) * W / 2, u0 = (c % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(c / COLS) / ROWS, v0 = v1 - 1 / ROWS; p.push(x - ax, y, z - az, x + ax, y, z + az, x + ax, y + h, z + az, x - ax, y + h, z - az); for (let k = 0; k < 4; k++) n.push(Math.sin(yaw), 0, Math.cos(yaw)); u.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, this.mat); m.name = 'graffiti'; m.receiveShadow = true; m.renderOrder = 1; m.visible = this.next >= CELLS; m.userData.shared = true; m.userData.count = l.length; return m;
  }
  drop(t) { const m = this.sets.get(t.key); if (m) { m.geometry.dispose(); this.sets.delete(t.key); } }
  // ---------- the can in your hand ----------
  get on() { return this.w.brawl.weapon === 'spray'; }
  can() {
    const g = new THREE.Group(), M = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), cyl = (a, b, h, y, mat) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 16), mat); o.rotation.x = Math.PI / 2; o.position.z = y; g.add(o); }; this.band = M(PAINT[this.colour], .4);
    cyl(.033, .033, .15, 0, M(0x24262a, .35, .6)); cyl(.0336, .0336, .07, -.01, this.band); cyl(.016, .033, .018, .084, M(0xb8bcc4, .25, .9)); cyl(.013, .013, .02, .102, this.band); return g;
  }
  /* what aim.js draws in the middle of the screen */
  nib(fov) { const n = this.near, d = n ? n.d : 4, px = spreadAt(this.cap, n?.far || 0) / d * innerHeight / 2 / Math.tan(fov * Math.PI / 360); return { key: this.colour + '|' + px.toFixed(0) + !!n, svg: () => nib(this.colour, px, !!n) }; }
  say() { const n = ['White', 'Black', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple', 'Pink'][this.colour]; return `Spray can · ${n} · ${CAPS[this.cap][0]} cap`; }
  key(k) { if (k === 'r') { this.colour = (this.colour + 1) % PAINT.length; this.band?.color.set(PAINT[this.colour]); this.noise('rattle'); } else if (k === '[' || k === ']') this.cap = Math.max(0, Math.min(2, this.cap + (k === ']' ? 1 : -1))); else if (k === 'backspace') return this.undo(); else return false; this.w.say(this.say(), 1400); return true; }
  noise(kind) {
    const fx = this.w.a.fx, c = fx?.sound && fx.audio?.state === 'running' ? fx.audio : null; if (!c) return; const t = c.currentTime, out = fx.out;
    if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (kind === 'rattle') { for (let i = 0; i < 5; i++) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 1500 + Math.random() * 900; g.gain.setValueAtTime(.05, t + i * .085); g.gain.exponentialRampToValueAtTime(.0005, t + i * .085 + .05); o.connect(g).connect(out); o.start(t + i * .085); o.stop(t + i * .085 + .06); } return; }
    if (kind && !this.hiss) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'highpass'; f.frequency.value = 3400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .03); s.connect(f).connect(g).connect(out); s.start(); this.hiss = { s, g }; }
    else if (!kind && this.hiss) { const h = this.hiss; this.hiss = null; h.g.gain.setTargetAtTime(0, t, .03); h.s.stop(t + .2); }
  }
  /* the square of canvas at (wall, column): made or fetched, its saved strokes replayed once */
  square(key, s) {
    let q = this.live.get(key); if (q) return q; const cv = document.createElement('canvas'), w = Math.min(SQ.w, s.L - s.c * SQ.w); cv.width = Math.max(8, Math.round(w * SQ.px)); cv.height = SQ.h * SQ.px; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, SQ.h), clipWallArt(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), this.w.homes?.hole)); m.renderOrder = 2; m.receiveShadow = true;
    const tx = (s.b[0] - s.a[0]) / s.L, tz = (s.b[1] - s.a[1]) / s.L, mid = s.c * SQ.w + w / 2; q = { s, cv, x: cv.getContext('2d'), tex, m, wx: s.a[0] + tx * mid + s.n[0] * .06, wz: s.a[1] + tz * mid + s.n[1] * .06, flip: tx * s.n[1] - tz * s.n[0] > 0, w }; m.rotation.y = Math.atan2(s.n[0], s.n[1]); m.visible=false; this.group.add(m); this.live.set(key, q); this.redraw(q); return q;
  }
  redraw(q) { q.x.clearRect(0, 0, q.cv.width, q.cv.height); for (const o of q.s.o) for (let i = 3; i < o.length; i += 2) this.dab(q, o[0], o[1], o[2] + i, o[i], o[i + 1]); q.tex.needsUpdate = true; }
  dab(q, c, R, seed, X, Y) {
    const x = q.x, r = seeded(seed % 99991), col = PAINT[c] || PAINT[0]; if (R < 0) return drip(x, X, Y, -R, 3.4, col); const g = x.createRadialGradient(X, Y, 0, X, Y, R * 1.5); g.addColorStop(0, col + 'd0'); g.addColorStop(.5, col + '96'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(X - R * 1.5, Y - R * 1.5, R * 3, R * 3); x.fillStyle = col; for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = R * (.8 + r() * r() * 2); x.globalAlpha = .2 + r() * .5; const s = .8 + r() * 1.8; x.fillRect(X + Math.cos(a) * d, Y + Math.sin(a) * d, s, s); } x.globalAlpha = 1;
  }
  /* put paint at a hit; strokes are joined up while the can keeps moving on one wall */
  put(hit, dt) {
    const w = this.w, R = spreadAt(this.cap, hit.far || 0), wall = [w.regionKey, Math.round((hit.ax + hit.bx) * 5), Math.round((hit.az + hit.bz) * 5)].join(), L = this.last; let pts = [[hit.u, hit.y]]; const join = L && L.wall === wall && performance.now() - L.t < 160;
    if (join) { const d = Math.hypot(hit.u - L.u, hit.y - L.y), n = Math.min(80, Math.floor(d / (R * .4))); if (!n) { this.dwell += dt; if (this.dwell > .5) { this.dwell = .12; this.stamp(wall, hit, hit.u + (Math.random() - .5) * R, hit.y - R * .4, R, true); } L.t = performance.now(); return; } this.dwell = 0; pts = []; for (let i = 1; i <= n; i++) pts.push([L.u + (hit.u - L.u) * i / n, L.y + (hit.y - L.y) * i / n]); } else { const go = L && performance.now() - L.t < 160 && L.nx * hit.nx + L.nz * hit.nz > .97, tx = (hit.bx - hit.ax) / hit.L, tz = (hit.bz - hit.az) / hit.L, u0 = go ? (L.x - hit.ax) * tx + (L.z - hit.az) * tz : 0;   /* straight on from one panel of a wall to the next */
      if (go && Math.abs(u0 - hit.u) < 1.6 && Math.abs((L.x - hit.ax) * hit.nx + (L.z - hit.az) * hit.nz) < .3) { const n = Math.min(80, Math.ceil(Math.hypot(hit.u - u0, hit.y - L.y) / (R * .4))); pts = []; for (let i = 1; i <= n; i++) pts.push([u0 + (hit.u - u0) * i / n, L.y + (hit.y - L.y) * i / n]); } else this.stroke = (this.stroke || 0) + 1; }
    for (const [u, y] of pts) this.stamp(wall, hit, u, y, R, false); const e = pts[pts.length - 1]; this.last = { wall, u: e[0], y: e[1], x: hit.x, z: hit.z, nx: hit.nx, nz: hit.nz, t: performance.now() };
  }
  stamp(wall, hit, u, y, R, run) {
    for (const c of cellsOf(u, R)) { if (c < 0 || c * SQ.w >= hit.L) continue; const key = wall + '|' + c; let s = this.saved[key]; if (!s) { const m = Math.min(hit.L, (c + .5) * SQ.w) / hit.L; s = this.saved[key] = { r: this.w.regionKey, a: [hit.ax, hit.az].map(v => +v.toFixed(2)), b: [hit.bx, hit.bz].map(v => +v.toFixed(2)), n: [+hit.nx.toFixed(4), +hit.nz.toFixed(4)], L: +hit.L.toFixed(2), y: +(this.w.heightAt(hit.ax + (hit.bx - hit.ax) * m + hit.nx * .3, hit.az + (hit.bz - hit.az) * m + hit.nz * .3)).toFixed(2), c, o: [] }; }
      const q = this.square(key, s), across = u - c * SQ.w, X = Math.round((q.flip ? q.w - across : across) * SQ.px), Y = Math.round((SQ.h - (y - s.y)) * SQ.px); if (Y < 0 || Y > q.cv.height) continue; const rad = run ? -Math.round(30 + Math.random() * 110) : Math.round(R * SQ.px); let o = s.o[s.o.length - 1]; if (!o || o.n !== this.stroke || o[1] !== rad || o[0] !== this.colour) { o = [this.colour, rad, Math.floor(Math.random() * 90000)]; Object.defineProperty(o, 'n', { value: this.stroke }); s.o.push(o); }
      o.push(X, Y); this.dab(q, o[0], o[1], o[2] + o.length - 2, X, Y); q.tex.needsUpdate = true; q.m.visible=true; this.dirty = true; }
  }
  undo() { const n = this.stroke; if (!n) return true; let hit = false; for (const [k, s] of Object.entries(this.saved)) { const k0 = s.o.length; s.o = s.o.filter(o => o.n !== n); if (s.o.length !== k0) { hit = true; const q = this.live.get(k); if (q) this.redraw(q); if (!s.o.length) delete this.saved[k]; } } this.stroke = hit ? n - 1 : 0; this.last = null; this.dirty = true; return true; }
  save() { if (!this.dirty) return; this.dirty = false; const ks = Object.keys(this.saved); let n = ks.reduce((a, k) => a + this.saved[k].o.reduce((b, o) => b + o.length, 0), 0); for (const k of ks) { if (n < LIMIT) break; if (this.live.has(k)) continue; n -= this.saved[k].o.reduce((b, o) => b + o.length, 0); delete this.saved[k]; } try { gameStorage.setItem(KEY, JSON.stringify(this.saved)); } catch { /* full or private: the paint stays for this visit */ } }
  mist(a, b) {
    if (!this.dots) { this.dl = new Float32Array(120); this.dv = new Float32Array(360); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(360).fill(-9999), 3)); this.dots = new THREE.Points(g, new THREE.PointsMaterial({ map:softPointMap(), size: .014, transparent: true, opacity: .55, depthWrite: false })); this.dots.frustumCulled = false; this.di = 0; this.group.add(this.dots); }
    this.dots.material.color.set(PAINT[this.colour]); const P = this.dots.geometry.attributes.position; for (let k = 0; k < 5; k++) { const i = this.di++ % 120, T = .1 + Math.random() * .07; P.setXYZ(i, a.x, a.y, a.z); this.dl[i] = T; for (const [j, e] of ['x', 'y', 'z'].entries()) this.dv[i * 3 + j] = (b[e] - a[e] + (Math.random() - .5) * .12) / T; }
  }
  update(dt) {
    const w = this.w; this.paintAtlas(); if (!this.group.parent) w.group.add(this.group); const ox = w.origin.x, oz = w.origin.z; let spraying = false;
    if (this.on) {
      if (!w.brawl.canAttack() || w.home || w.inStore()) { if (w.driving || w.home) w.brawl.holster(); } else {
        const ch = w.a.character; if (ch?.gun && !ch.gun.userData.can) { ch.setGunModel(this.can(), .2, -1); ch.gun.userData.can = true; }
        const cam = w.a.camera, d = cam.getWorldDirection(this.dir ||= new THREE.Vector3()), o = { x: cam.position.x + ox, y: cam.position.y, z: cam.position.z + oz }, p = w.walker, hit = wallHit([...w.bi.near(p.x, p.z, REACH + 1), ...boxWalls(w.stage?.boxes(p.x, p.z, REACH + 2) || [])], o, d, 13), far = hit ? Math.hypot(hit.x - p.x, hit.z - p.z) : 99, near = far < REACH && hit.y > p.y - .2 && hit.y < p.y + 3.2 ? hit : null; if (near) near.far = far;
        this.near = near; if (hit && far < 13 && (w.brawl.held || w.brawl.mdown)) p.yaw += Math.atan2(Math.sin(Math.atan2(hit.x - p.x, hit.z - p.z) - p.yaw), Math.cos(Math.atan2(hit.x - p.x, hit.z - p.z) - p.yaw)) * Math.min(1, dt * 14);   /* the can points where the paint goes */
        w.brawl.aiming = !!(w.brawl.held || w.brawl.mdown || w.aim.r); if (near && (w.brawl.held || w.brawl.mdown)) { spraying = true; this.put(near, dt); if ((this.sprayed = (this.sprayed || 0) + dt) > 4) { this.sprayed = 0; w.life.event = 'paint'; } const from = ch?.gun ? ch.muzzleWorld(this.from ||= new THREE.Vector3()) : this.from; if (from) this.mist(from, { x: near.x - ox, y: near.y, z: near.z - oz }); }
        else if (w.brawl.held && !near && (this.hint || 0) < performance.now()) { this.hint = performance.now() + 4000; w.say('Point it at a wall within five metres', 1800); }
      }
    }
    if (spraying !== !!this.was) { this.was = spraying; this.noise(spraying ? 'hiss' : ''); if (!spraying) { this.last = null; this.save(); } }
    if (this.dots) { const P = this.dots.geometry.attributes.position; for (let i = 0; i < 120; i++) if (this.dl[i] > 0) { this.dl[i] -= dt; if (this.dl[i] <= 0) P.setXYZ(i, 0, -9999, 0); else P.setXYZ(i, P.getX(i) + this.dv[i * 3] * dt, P.getY(i) + this.dv[i * 3 + 1] * dt, P.getZ(i) + this.dv[i * 3 + 2] * dt); } P.needsUpdate = true; }
    for (const q of this.live.values()) q.m.position.set(q.wx - ox, q.s.y + SQ.h / 2, q.wz - oz);
    if ((this.t -= dt) > 0) return; this.t = .7; const f = w.focus(); if (w.regionKey) for (const [k, s] of Object.entries(this.saved)) if (s.r === w.regionKey && !this.live.has(k) && this.live.size < 36 && Math.hypot(s.a[0] - f.x, s.a[1] - f.z) < 120) this.square(k, s);
    for (const q of this.live.values()) { const radius=q.w/2+1; q.m.visible=q.s.r===w.regionKey && livePaintSupported(q,[...w.bi.near(q.wx,q.wz,radius),...boxWalls(w.stage?.boxes(q.wx,q.wz,radius)||[])]); }
    for (const [k, q] of this.live) if (q.s.r !== w.regionKey || Math.hypot(q.wx - f.x, q.wz - f.z) > 160) { this.group.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); q.tex.dispose(); this.live.delete(k); }
  }
  clear() { this.save(); this.noise(''); for (const k of [...this.sets.keys()]) this.drop({ key: k }); for (const q of this.live.values()) { this.group.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); q.tex.dispose(); } this.live.clear(); this.group.removeFromParent(); }
}
