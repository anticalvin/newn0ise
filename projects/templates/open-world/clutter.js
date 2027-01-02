// What fills a street: cars parked along the kerb, power poles with their wires, trees in the pavement, bins, benches and bollards, billboards for brands that do not exist, and painted gables.
// Where things may stand comes from the mapped roads (roads.js) and the surface raster (surface.js); which thing stands there is worked out from the OSM id, so a street is the same every visit.
// plan() is pure and node can test it. Everything is drawn in 200 m cells: full models close by, simple ones further off, nothing beyond that.
import { parkPose, parkTurn } from './stand.js';
import { shortLead, cellDistance, corridorDistance } from './lead.js';
import { doorway } from './homeplan.js';
import { BRANDS, BRAND_BASE_COUNT } from './brands.js';
import { stallShape } from './market.js';
import * as THREE from 'three';
import { pierce } from './ground.js';
import {applySurfaceDetail} from '../../../src/core/surface-detail.js';
import { h1, kit } from './stalls.js';
import { CLASSES, carriageWidth, parkingOffset } from './roads.js';
import { facadeStyle } from './buildings.js';
import { clearStreetParking } from './driveway.js';
import { bodies, fleetModel } from './traffic-models.js';
import { PLANTING } from './foliage.js';
import { MARKS, marks, lightMarks } from './marquee.js';
import { BARS, PLOT, SOLID, taverns, lightTaverns } from './taverns.js';
import { MOTELS, LOT, WALLS, SIGN, motels, rooms, floorOf, lightMotels } from './motels.js';

export const CELL = 100, FULL = 90, SIMPLE = 430, SMALL = 170;
export const PAINTS = [0xe9e9e6, 0xf2f1ec, 0xd8dadb, 0xa9adb0, 0x6d7276, 0x2a2c2f, 0x1c1d20, 0x8e1f1c, 0xb8352a, 0x1f3a63, 0x3d6b94, 0x2f4d3c, 0xb9a27c, 0x7a5236, 0xd9b23c];
const MINIBUS = [0xf3eee1, 0xeceae4, 0xf3eee1, 0xb9bcbe, 0xe7dfc8, 0x7b1f26, 0x9fb4c4];   // most minibus taxis are white, some silver, sand, maroon or pale blue
const MODELS = [['sedan', 2], ['metro', 3], ['hatch', 4], ['citi', 3], ['cross', 3], ['suv', 3], ['estate', 1], ['mpv', 2], ['exec', 1], ['bakkie', 2], ['dcab', 2], ['taxi', 1]], MW = MODELS.reduce((a, m) => a + m[1], 0);
export const modelFor = r => { let q = r * MW; for (const [m, w] of MODELS) if ((q -= w) <= 0) return m; return 'sedan'; };
/* how busy the kerbs are and what stands on the pavement, by place */
const PLACE = { capetown: { cars: .62, trees: .30, poles: .55 }, johannesburg: { cars: .5, trees: .5, poles: .6 }, durban: { cars: .52, trees: .5, poles: .6 }, other: { cars: .3, trees: .22, poles: .8 } };

/* the way down to the water, or any way where the ground is flat */
function seaward(H, x, z, r) { const dx = H(x - 6, z) - H(x + 6, z), dz = H(x, z - 6) - H(x, z + 6); return Math.hypot(dx, dz) < .05 ? r * 6.28 : Math.atan2(dx, dz); }
/* is a point on a plot [x, y, z, yaw]? half: its half width and half depth */
export const inPlot = (b, half, x, z, pad = 0) => Math.abs((x - b[0]) * Math.cos(b[3]) - (z - b[2]) * Math.sin(b[3])) < half[0] + pad && Math.abs((x - b[0]) * Math.sin(b[3]) + (z - b[2]) * Math.cos(b[3])) < half[1] + pad;
/* Everything one tile gets, in tile metres. near(x,z,id): distance beyond the kerb of the closest other road. ok(x,z): a clear, dry spot off the carriageway and out of buildings. */
export function plan(...a) { const g = planning(...a); let r; do r = g.next(); while (!r.done); return r.value; }
/* the same, road by road */
export function* planning(tile, region, H, near, ok) {
  const P = PLACE[region] || PLACE.other, out = { cars: [], poles: [], wires: [], trees: [], small: [], boards: [], signs: [], bars: [], inns: [] }, S = tile.size || 1000, on = (x, z) => x > 1 && z > 1 && x < S - 1 && z < S - 1;
  let turn = 0; for (const r of tile.roads) {
    if (++turn % 12 === 0) yield; const cls = CLASSES[r.c]; if (!cls?.car || r.p.length < 4 || r.tunnel === 'yes' || r.dirt || r.deck || (r.bridge && r.bridge !== 'no') || /motorway|trunk|_link|track|service/.test(r.c)) continue;
    const open = tile.country && !tile.town && !/residential|living_street/.test(r.c); if (open && !/primary|secondary/.test(r.c)) continue; const hw = carriageWidth(r) / 2, park = parkingOffset(r), home = /residential|living_street/.test(r.c), main = /primary|secondary/.test(r.c), seed = r.id % 1000003;
    let at = 0; const pts = []; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i] / 10, z = r.p[i + 1] / 10; if (i) at += Math.hypot(x - pts[pts.length - 1][0], z - pts[pts.length - 1][1]); pts.push([x, z, at]); } if (at < 24) continue;
    let k = 0; const pos = s => { while (k < pts.length - 2 && pts[k + 1][2] < s) k++; while (k > 0 && pts[k][2] > s) k--; const a = pts[k], b = pts[k + 1], L = b[2] - a[2] || 1, u = (s - a[2]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, dx, dz }; };
    const side = (p, o) => [p.x - p.dz * o, p.z + p.dx * o];
    // a motel by a main road out of town, one in a square kilometre at most
    if ((main || r.c === 'tertiary' && region !== 'other' && !tile.country) && at > 90) for (let s = 40 + 60 * h1(seed, 191), n = 0; s < at - 30 && out.inns.length < (tile.country || region === 'other' ? 1 : 2); s += 46, n++) { if (h1(seed, n, 193) > .55 || out.inns.length && Math.hypot(out.inns[0][0] - pos(s).x, out.inns[0][2] - pos(s).z) < 340) continue; for (const sd of [1, -1]) { const p = pos(s), [x, z] = side(p, (hw + 3 + LOT[1]) * sd), nx = p.dz * sd, nz = -p.dx * sd; if (!on(x, z) || near(x, z, r.id) < LOT[1] + 3 || out.bars.some(b => Math.hypot(b[0] - x, b[2] - z) < 60)) continue;
      let lo = 1e9, hi = -1e9, fit = true; for (let a = -4; a <= 4 && fit; a++) for (let b = -3; b <= 3 && fit; b++) { const X = x + p.dx * a / 4 * LOT[0] + nx * b / 3 * LOT[1], Z = z + p.dz * a / 4 * LOT[0] + nz * b / 3 * LOT[1], y = H(X, Z); lo = Math.min(lo, y); hi = Math.max(hi, y); fit = on(X, Z) && hi - lo < 1.1 && ok(X, Z, false, 1.4) && near(X, Z, r.id) > .5; } if (!fit) continue; out.inns.push([x, hi, z, Math.atan2(nx, nz), Math.floor(h1(seed, n, 197) * MOTELS.length)]); break; } }
    if (open) continue;   // the rest is for streets
    if (park != null) for (const sd of [-1, 1]) { const bias = .55 + .9 * h1(seed, sd, 3); for (let s = 9, n = 0; s < at - 8; s += 5.9, n++) { const q = h1(seed, n, 11 + sd); if (q > P.cars * bias * (home ? .72 : 1)) continue; const p = pos(s), [x, z] = side(p, park * sd); if (!on(x, z) || near(x, z, r.id) < 5.5) continue;
      const m = modelFor(h1(seed, n, 17 + sd)), flip = r.oneway === 'yes' || h1(seed, n, 19) > .12 ? sd : -sd; if (!ok(x + -p.dz * sd * .7, z + p.dx * sd * .7, true, .5, Math.atan2(p.dx, p.dz))) continue;
      out.cars.push([x, H(x, z), z, Math.atan2(p.dx, p.dz) + (flip < 0 && r.oneway !== 'yes' ? 0 : flip > 0 && r.oneway !== 'yes' ? Math.PI : 0) + (h1(seed, n, 23) - .5) * .07, m, PAINTS[Math.floor(h1(seed, n, 29) * PAINTS.length)]]); } }
    // wires run down one side of a street; the city centre has them underground
    const sdP = h1(seed, 5) > .5 ? 1 : -1; if (h1(seed, 7) < P.poles * (home ? 1 : main ? .35 : .6)) { let last = null; for (let s = 6; s < at - 3; s += 42) { const p = pos(s), [x, z] = side(p, (hw + 1.62) * sdP); if (!on(x, z) || near(x, z, r.id) < .8 || !ok(x, z)) { last = null; continue; } const y = H(x, z), yaw = Math.atan2(p.dx, p.dz), c = [x, y, z, yaw]; out.poles.push(c); if (last && Math.hypot(last[0] - x, last[2] - z) < 48) out.wires.push([last, c]); last = c; } }
    const sdT = -sdP; if (h1(seed, 13) < P.trees * (home ? 1.3 : 1.1)) for (let s = 14, n = 0; s < at - 12; s += home ? 19 : 15, n++) { if (h1(seed, n, 43) > .74) continue; for (const sd of home ? [sdT] : [-1, 1]) { const p = pos(s), [x, z] = side(p, (hw + 1.42) * sd); if (on(x, z) && near(x, z, r.id) > 3 && ok(x, z, false, 1.5)) out.trees.push([x, H(x, z), z, .78 + .4 * h1(seed, n, 47), seed % 7]); } }
    if (!home || h1(seed, 53) > .7) for (let s = 11, n = 0; s < at - 9; s += home ? 38 : 21, n++) { const q = h1(seed, n, 59), sd = h1(seed, n, 61) > .5 ? 1 : -1, p = pos(s), kind = (main || r.c === 'tertiary') && region !== 'other' && h1(seed, n, 127) < .2 ? (h1(seed, n, 131) < .6 ? 'fruit' : 'clothes') : q < .3 ? 'bin' : q < .45 ? 'bench' : q < .56 ? 'box' : q < .68 ? 'hydrant' : q < .86 ? 'bollards' : 'sign', [x, z] = side(p, (hw + (kind === 'bollards' || kind === 'sign' ? .34 : 1.5)) * sd); if (on(x, z) && near(x, z, r.id) > 1.5 && ok(x, z)) out.small.push([x, H(x, z), z, Math.atan2(p.dz * sd, -p.dx * sd), kind]); }
    // pedestrian railings along the kerb of a busy city road, close to a junction but never across the corner itself
    if (main && region !== 'other' && region) for (const sd of [-1, 1]) for (let s = 5, n = 0; s < at - 4; s += 2.04, n++) { const p = pos(s), [x, z] = side(p, (hw + .32) * sd); if (!on(x, z) || h1(seed, Math.floor(s / 40), 167 + sd) > .6) continue; const q = near(x, z, r.id); if (q > 3.4 && q < 13 && ok(x, z)) out.small.push([x, H(x, z), z, Math.atan2(p.dz * sd, -p.dx * sd), 'rail']); }
    // a tavern where a main road passes an open, level plot; at most two in a square kilometre
    if ((main || r.c === 'tertiary') && at > 60) for (let s = 34 + 40 * h1(seed, 83), n = 0; s < at - 16 && out.bars.length < 2; s += 46, n++) { if (h1(seed, n, 89) > .4) continue; for (const sd of [1, -1]) { const p = pos(s), [x, z] = side(p, (hw + 2.6 + PLOT[1]) * sd), nx = p.dz * sd, nz = -p.dx * sd; if (!on(x, z) || near(x, z, r.id) < PLOT[1] + 2 || out.bars.some(b => Math.hypot(b[0] - x, b[2] - z) < 260) || out.inns.some(b => Math.hypot(b[0] - x, b[2] - z) < 60)) continue;
      const y = H(x, z); let fit = true; for (let a = -2; a <= 2 && fit; a++) for (let b = -2; b <= 2 && fit; b++) { const X = x + p.dx * a / 2 * PLOT[0] + nx * b / 2 * PLOT[1], Z = z + p.dz * a / 2 * PLOT[0] + nz * b / 2 * PLOT[1]; fit = on(X, Z) && Math.abs(H(X, Z) - y) < .5 && ok(X, Z, false, 1.4) && near(X, Z, r.id) > .5; } if (!fit) continue; out.bars.push([x, y, z, Math.atan2(nx, nz), Math.floor(h1(seed, n, 97) * BARS.length)]); break; } }
    if (main || r.c === 'tertiary') for (let s = 60 + 90 * h1(seed, 67), n = 0; s < at - 20; s += 190, n++) { const sd = h1(seed, n, 71) > .5 ? 1 : -1, p = pos(s), [x, z] = side(p, (hw + 4.6) * sd); if (on(x, z) && near(x, z, r.id) > 4 && [[0, 0], [2.6, 0], [-2.6, 0]].every(([a]) => ok(x + p.dx * a, z + p.dz * a))) { const sign = h1(seed, n, 79) < .42; out[sign ? 'signs' : 'boards'].push([x, H(x, z), z, Math.atan2(-p.dx, -p.dz) + sd * .22, sign ? Math.floor(h1(seed, n, 73) * MARKS.length) : (h1(seed,n,1187) < .25 ? BRAND_BASE_COUNT+Math.floor(h1(seed,n,1189)*(ADS.length-BRAND_BASE_COUNT)) : Math.floor(h1(seed,n,73)*BRAND_BASE_COUNT))]); } }
  }
  if (out.bars.length) for (const k of ['cars', 'small', 'boards', 'signs', 'trees', 'poles']) out[k] = out[k].filter(c => !out.bars.some(b => Math.abs((c[0] - b[0]) * Math.cos(b[3]) - (c[2] - b[2]) * Math.sin(b[3])) < PLOT[0] + .6 && Math.abs((c[0] - b[0]) * Math.sin(b[3]) + (c[2] - b[2]) * Math.cos(b[3])) < PLOT[1] + .3));
  if (out.inns.length) { for (const k of ['cars', 'small', 'boards', 'signs', 'trees', 'poles']) out[k] = out[k].filter(c => !out.inns.some(b => inPlot(b, LOT, c[0], c[2], .6))); for (const [x, y, z, a, i] of out.inns) { out.signs.push([x + SIGN[0] * Math.cos(a) + SIGN[1] * Math.sin(a), y, z - SIGN[0] * Math.sin(a) + SIGN[1] * Math.cos(a), a + Math.PI / 2 - .35, SIGN[2][i]]); } }
  // parks get picnic tables; real sea beaches get umbrellas and a lifeguard hut. Spots are drawn from the shape's OSM id.
  for (const a of tile.areas || []) {
    const park = a.k === 'park', beach = a.k === 'beach' && region !== 'johannesburg'; if (!park && !beach) continue; const p = a.p, n = p.length / 2; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, A = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { const x = p[i * 2] / 10, z = p[i * 2 + 1] / 10; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); A += p[j * 2] / 10 * z - x * p[j * 2 + 1] / 10; } A = Math.abs(A / 2); if (A < 900) continue;
    const inside = (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, bx = p[j * 2] / 10, bz = p[j * 2 + 1] / 10; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
    const cap = park ? Math.min(14, Math.ceil(A / 2600)) : Math.min(90, Math.ceil(A / 210)), id = a.id % 1000003; let got = 0, huts = 0;
    for (let k = 0; k < cap * 6 && got < cap; k++) { const x = x0 + (x1 - x0) * h1(id, k, 137), z = z0 + (z1 - z0) * h1(id, k, 139); if (!on(x, z) || !inside(x, z) || !ok(x, z, false, 1.6)) continue; const y = H(x, z); if (beach && (y < .9 || y > 6)) continue; if (Math.abs(H(x + 1.2, z) - y) + Math.abs(H(x, z + 1.2) - y) > (park ? .22 : .4)) continue; got++;
      const hut = beach && A > 5000 && huts < 1 + A / 60000 && y > 1.5; if (hut) huts++; out.small.push([x, y, z, beach && !hut ? h1(id, k, 149) * 6.28 : seaward(H, x, z, h1(id, k, 151)), hut ? 'guard' : park ? 'picnic' : 'shade' + Math.floor(h1(id, k, 157) * 3)]); }
  }
  return out;
}

// ---------- brands that do not exist, and murals ----------
export const ADS = BRANDS;
// Preserve most pre-existing ad choices; the new catalog is an explicit, deterministic 25% variation.
const pickAd = id => h1(id, 1187) < .25 && ADS.length > BRAND_BASE_COUNT ? BRAND_BASE_COUNT + Math.floor(h1(id, 1189) * (ADS.length - BRAND_BASE_COUNT)) : Math.floor(h1(id,179) * BRAND_BASE_COUNT);
const backAd = ad => ad < BRAND_BASE_COUNT ? (ad + 5) % BRAND_BASE_COUNT : BRAND_BASE_COUNT + (ad - BRAND_BASE_COUNT + 5) % (ADS.length - BRAND_BASE_COUNT);
const COLS = 4, ROWS = Math.ceil(ADS.length / COLS) + Math.ceil(8 / COLS);   // the posters, then eight murals
const INKS = [['#d8572a', '#f0c04a', '#1f5f6b', '#f5ead2', '#20242a'], ['#2b6f8f', '#e9a23b', '#d9493a', '#f2e6cf', '#19313d'], ['#6b8f3c', '#f3d06a', '#b5402f', '#fbf3df', '#22301f'], ['#b8447a', '#f2b632', '#2a8c82', '#f8efdc', '#2a1f2b']];
function mural(x, n, w, h) {
  const c = INKS[n % 4], R = k => h1(n, k, 83), f = i => { x.fillStyle = c[i % 5]; }; f(3 + (n > 3 ? 1 : 0)); x.fillRect(0, 0, w, h);
  if (n % 4 === 0) { for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const s = w / 7, X = i * s, Y = j * h / 4; f(i + j); x.beginPath(); x.moveTo(X, Y + h / 4); x.lineTo(X + s / 2, Y); x.lineTo(X + s, Y + h / 4); x.fill(); f(i + j + 2); x.beginPath(); x.moveTo(X + s * .25, Y + h / 4); x.lineTo(X + s / 2, Y + h / 8); x.lineTo(X + s * .75, Y + h / 4); x.fill(); } }
  else if (n % 4 === 1) { f(1); x.beginPath(); x.arc(w * .7, h * .45, h * .3, 0, 7); x.fill(); for (let i = 0; i < 4; i++) { f(i ? i + 1 : 0); x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 12; k++) x.lineTo(w * k / 12, h * (.5 + i * .13) - Math.abs(Math.sin(k * .9 + i * 2)) * h * .2); x.lineTo(w, h); x.fill(); } }
  else if (n % 4 === 2) { for (let i = 0; i < 9; i++) { f(i); x.beginPath(); x.ellipse(w * (.08 + R(i) * .84), h * (.2 + R(i + 20) * .6), h * (.1 + R(i + 40) * .16), h * .07, R(i + 60) * 3, 0, 7); x.fill(); } x.lineWidth = h * .035; x.strokeStyle = c[4 - (n > 3 ? 1 : 0)]; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(w * R(i + 70), h); x.bezierCurveTo(w * R(i + 71), h * .6, w * R(i + 72), h * .5, w * R(i + 73), h * .1); x.stroke(); } }
  else { for (let i = 0; i < 6; i++) { f(i); const r = h * (.62 - i * .1); x.beginPath(); x.arc(w * .3, h * .62, r, 0, 7); x.fill(); } for (let i = 0; i < 6; i++) { f(i + 2); x.fillRect(w * (.6 + i * .065), h * .12, w * .045, h * (.35 + R(i) * .5)); } }
}
let _atlas; function atlas() {
  if (_atlas) return _atlas; const W = 512, Hh = 256, cv = document.createElement('canvas'); cv.width = W * COLS; cv.height = Hh * ROWS; const x = cv.getContext('2d');
  for (let i = 0; i < COLS * ROWS; i++) { x.save(); x.translate(i % COLS * W, Math.floor(i / COLS) * Hh); x.beginPath(); x.rect(0, 0, W, Hh); x.clip(); if (i < ADS.length) { const [n, , bg, fg] = ADS[i]; x.fillStyle = bg; x.fillRect(0, 0, W, Hh); x.fillStyle = fg; x.textBaseline = 'middle'; x.font = '800 62px "Helvetica Neue", Arial, sans-serif'; x.fillText(n, 34, Hh / 2, W - 68); } else mural(x, i - ADS.length, W, Hh); x.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const art = new Image(); art.onload = () => { x.drawImage(art, 0, 0); t.needsUpdate = true; }; art.src = new URL('assets/world/brands.webp', document.baseURI).href;
  // Append complete new 512×256 rows without re-encoding or shifting the previous brand artwork.
  const extra = new Image(); const extraRows = (ADS.length - BRAND_BASE_COUNT) / COLS;
  extra.onload = () => { if (Number.isInteger(extraRows) && extra.naturalWidth === W * COLS && extra.naturalHeight === Hh * extraRows) { x.drawImage(extra, 0, Math.ceil(BRAND_BASE_COUNT / COLS) * Hh); t.needsUpdate = true; } };
  extra.src = new URL('assets/world/brands-extra.png', document.baseURI).href;
  return _atlas = t;
}
/* one mesh of textured rectangles: [x, y, z, yaw, w, h, cell]; y is the bottom edge */
function posters(list, mat) {
  const p = [], n = [], u = [], ix = []; for (const [x, y, z, yaw, w, h, c, crop] of list) { const q = p.length / 3, ax = Math.cos(yaw) * w / 2, az = -Math.sin(yaw) * w / 2, u0 = (c % COLS) / COLS, v1 = 1 - Math.floor(c / COLS) / ROWS, v0 = v1 - 1 / ROWS, uw = crop == null ? 1 : Math.min(1, w / h / 2), ua = u0 + (1 - uw) * (crop || 0) / COLS, ub = ua + uw / COLS; p.push(x - ax, y, z - az, x + ax, y, z + az, x + ax, y + h, z + az, x - ax, y + h, z - az); for (let k = 0; k < 4; k++) n.push(Math.sin(yaw), 0, Math.cos(yaw)); u.push(ua + .002, v0 + .002, ub - .002, v0 + .002, ub - .002, v1 - .002, ua + .002, v1 - .002); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
let _g; function shapes() {
  if (_g) return _g; const G = _g = {}, wood = 0x5b4a3a, pole = kit(); pole.cyl(0, 4.3, 0, .13, 8.6, wood, 0, 8); pole.box(0, 8.05, 0, 1.9, .12, .1, 0x4b3d31); pole.box(0, 7.45, 0, 1.3, .1, .09, 0x4b3d31); for (const x of [-.85, -.3, .3, .85]) pole.cyl(x, 8.2, 0, .045, .18, 0xd6d8d2, 0, 6); pole.cyl(.3, 6.7, 0, .19, .62, 0x74797a, 0, 8); G.pole = pole.done();
  const b = kit(); b.cyl(0, .5, 0, .27, .86, 0x2e4a3a, 0, 12); b.cyl(0, .96, 0, .3, .08, 0x20342a, 0, 12); b.box(0, .8, .27, .3, .12, .03, 0x101512); G.bin = b.done();
  { const w = kit(); w.box(0, .55, 0, .56, .9, .6, 0x2f5a3c); w.box(0, 1.03, .02, .62, .07, .7, 0x23402c); w.box(0, .98, -.34, .5, .05, .06, 0x1b2f21); for (const s of [-.24, .24]) w.cyl(s, .11, -.26, .11, .07, 0x17181a, Math.PI / 2, 10); w.box(0, .62, .305, .3, .16, .01, 0xd9d2c0); G.wheelie = w.done(); }
  { const w = kit(); for (const [x, y, z, r, k] of [[0, .24, 0, .3, 0x17181a], [.46, .2, .1, .25, 0x222427], [-.4, .19, .14, .23, 0x17181a], [.18, .52, -.02, .22, 0x26282b], [.75, .13, -.05, .16, 0xc9b98a]]) { w.ball(x, y, z, r, k); w.box(x, y + r * .95, z, .07, .1, .07, k); } G.bags = w.done(); }
  { const w = kit(); w.box(0, .2, 0, .6, .4, .45, 0xa8804c, .1); w.box(.03, .56, .02, .5, .32, .4, 0x8f6b3e, -.12); w.box(.62, .15, .06, .46, .3, .4, 0xb8925c, .35); w.box(0, .405, 0, .62, .012, .08, 0xd9c79a); for (let i = 0; i < 4; i++) w.box(-.62, .06 + i * .1, 0, .5, .03, .5, 0x7a5a3a); w.box(-.62, .2, 0, .46, .4, .06, 0x6a4d30); G.cartons = w.done(); }
  const c = kit(); for (let i = 0; i < 4; i++) c.box(0, .45, -.2 + i * .13, 1.7, .04, .1, 0x8a6238); for (let i = 0; i < 3; i++) c.box(0, .62 + i * .14, -.27, 1.7, .1, .04, 0x8a6238); for (const s of [-.7, .7]) { c.box(s, .22, 0, .06, .44, .46, 0x2c2f31); c.box(s, .66, -.3, .06, .5, .05, 0x2c2f31); } G.bench = c.done();
  const d = kit(); d.box(0, .62, 0, .92, 1.24, .42, 0x71827a); d.box(0, 1.27, 0, 1, .07, .5, 0x5f6f68); d.box(0, .62, .215, .02, 1.05, .01, 0x43504b); d.box(.2, .86, .216, .2, .16, .01, 0xe3b62b); G.box = d.done();
  const e = kit(); e.cyl(0, .36, 0, .1, .72, 0xc23a22, 0, 10); e.cyl(0, .76, 0, .13, .1, 0xc23a22, 0, 10); e.cyl(0, .5, 0, .055, .4, 0xd8c9a0, Math.PI / 2, 8); G.hydrant = e.done();
  const f = kit(); for (let i = -2; i <= 2; i++) { f.cyl(i * 1.35, .45, 0, .075, .9, 0x2b2d2f, 0, 10); f.cyl(i * 1.35, .78, 0, .079, .08, 0xe5e2d8, 0, 10); } G.bollards = f.done();
  const s = kit(); s.cyl(0, 1.25, 0, .035, 2.5, 0x8b9093, 0, 6); s.box(0, 2.25, .04, .46, .46, .02, 0x1e4f93); s.box(-.05, 2.27, .055, .06, .28, .01, 0xf4f4f0); s.box(.04, 2.36, .055, .14, .06, .01, 0xf4f4f0); s.box(.04, 2.25, .055, .14, .06, .01, 0xf4f4f0); s.box(.1, 2.305, .055, .05, .12, .01, 0xf4f4f0); G.sign = s.done();
  { const q = kit(), steel = 0x8f979b; for (const x of [-1, 1]) q.box(x, .54, 0, .055, 1.08, .055, steel); q.box(0, 1.06, 0, 2, .05, .05, steel); q.box(0, .2, 0, 2, .035, .035, steel); for (let i = -6; i <= 6; i++) q.box(i * .15, .63, 0, .018, .84, .018, steel); G.rail = q.done(); }
  { const q = kit(), steel = 0x4d5356; for (const x of [-3.6, -1.2, 1.2, 3.6]) { q.box(x, 2.5, 0, .11, 6.2, .11, steel); q.box(x, 1.15, -1.1, .08, 3.4, .08, steel, 0, .74); } for (const y of [1.0, 3.2, 5.5]) q.box(0, y, 0, 9, .1, .1, steel); q.box(0, 3.3, .1, 9.2, 4.6, .12, 0x3b4043); q.box(0, .92, .5, 9.2, .05, .8, 0x6d7275); for (const x of [-3, 0, 3]) q.box(x, .86, 1.05, .4, .14, .22, 0x2f3335); G.roof = q.done(); }
  street(G); const h = kit(); for (const x of [-2.1, 2.1]) h.cyl(x, 2.05, 0, .12, 4.1, 0x6d7275, 0, 8); h.box(0, 5.55, -.12, 6.4, 3.3, .18, 0x54595c); h.box(0, 3.78, .25, 6.4, .05, .7, 0x6d7275); for (const x of [-2, 0, 2]) h.box(x, 3.72, .72, .3, .12, .2, 0x2f3335); G.board = h.done(); return G;
}

/* the backs of buildings: bins, bags and boxes along walls that face another wall within a few metres. [x, y, z, yaw, kind] */
export function alleys(tile, H, open, free, max = 130) {
  const out = []; if (tile.country && !tile.town) return out; for (const b of tile.buildings) { if (b.h < 2.8 || b.mh) continue; const p = b.p, n = p.length / 2, id = b.id % 1000003; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } const s = A > 0 ? 1 : -1; if (Math.abs(A) / 200 < 70) continue;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, dx = p[j * 2] / 10 - ax, dz = p[j * 2 + 1] / 10 - az, L = Math.hypot(dx, dz); if (L < 4) continue; const nx = s * dz / L, nz = -s * dx / L; for (let u = 2 + h1(id, i, 301) * 5, k = 0; u < L - 1.2; u += 5 + h1(id, i * 9 + k, 303) * 11, k++) { const x = ax + dx * u / L + nx * .62, z = az + dz * u / L + nz * .62; if (x < 2 || z < 2 || x > 998 || z > 998 || !open(x, z) || !open(x + nx * 1.2, z + nz * 1.2) || open(x + nx * 5, z + nz * 5) && open(x + nx * 3, z + nz * 3) || !free(x + nx * .1, z + nz * .1)) continue; const q = h1(id, i * 13 + k, 307); out.push([x, H(x, z), z, Math.atan2(nx, nz) + (h1(id, i * 17 + k, 311) - .5) * .25, q < .45 ? 'wheelie' : q < .75 ? 'bags' : 'cartons']); if (out.length >= max) return out; } } }
  return out;
}
/* half extents of the bigger things people set out, for the walker and the car */
const TALL = { fruit: [1.05, .42], clothes: [1.1, .45], picnic: [.9, .75], guard: [1.2, 1.2] };
/* what people set out in a street, a park and on a beach. The working side faces +z. */
function street(G) {
  const canopy = (k, y, r, a, b) => { for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; k.box(Math.sin(t) * r * .52, y - .12, Math.cos(t) * r * .52, r * .8, .03, r * 1.02, i & 1 ? a : b, .3, t); } };
  G.fruit = stallShape('fruit'); G.clothes = stallShape('clothes');
  const p = kit(); for (let i = 0; i < 5; i++) p.box(0, .74, -.3 + i * .15, 1.8, .045, .13, 0x86643f); for (const s of [-1, 1]) { p.box(0, .44, s * .72, 1.8, .045, .26, 0x86643f); p.box(s * .62, .38, 0, .07, .07, 1.6, 0x6a4d30); for (const z of [-1, 1]) p.box(s * .62, .37, z * .34, .07, .82, .07, 0x6a4d30, z * .35); } G.picnic = p.done();
  for (const [n, a, b] of [['shade0', 0xd8452f, 0xf4ecda], ['shade1', 0x2a6f8f, 0xf4ecda], ['shade2', 0xe8b93a, 0xd8572a]]) { const u = kit(); u.cyl(0, 1.05, 0, .022, 2.1, 0xe5e2d8, 0, 6); canopy(u, 2.02, 1.1, a, b); u.box(.55, .025, .7, .75, .03, 1.7, b); u.box(.55, .045, .1, .75, .03, .22, a); u.box(-.6, .025, .7, .75, .03, 1.7, a); u.box(-.9, .17, -.3, .42, .3, .3, 0xe9ecec); u.box(-.9, .34, -.3, .44, .06, .32, 0xb8342c); G[n] = u.done(); }
  const g = kit(); for (const x of [-.95, .95]) for (const z of [-.95, .95]) g.box(x, .85, z, .12, 1.9, .12, 0xe9e4d6); g.box(0, 1.8, 0, 2.9, .1, 2.9, 0xcfc4a8); g.box(0, 2.3, -.95, 2.1, .95, .07, 0xd8452f); for (const s of [-1, 1]) g.box(s * 1, 2.3, 0, .07, .95, 1.9, 0xd8452f); g.box(0, 2.2, .95, 2.1, .7, .07, 0xf2ecdc); for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x, 3, z, .08, 1.3, .08, 0xf2ecdc); g.box(0, 3.72, 0, 2.8, .1, 2.8, 0xf2ecdc, .08); for (let i = 0; i < 6; i++) g.box(0, .28 + i * .27, 1.6 + (5 - i) * .16, .9, .05, .2, 0xcfc4a8); g.cyl(1.35, 3.9, 1.35, .025, 2.2, 0xe9e4d6, 0, 6); g.box(1.35, 4.75, 1.7, .02, .24, .66, 0xd8452f); g.box(1.35, 4.52, 1.7, .02, .24, .66, 0xe8b93a); G.guard = g.done();
}

/* metres past the kerb of the nearest car road that is not `id`, at most 99. A road whose box is already further away than the best so far is not worth the sums: this is asked ten thousand times a square. */
export function roadGap(cells, x, z, id) {
  const cx = Math.floor(x / 128), cz = Math.floor(z / 128); let d = 99;
  for (const [i, j] of ROUND) for (const e of cells.get((cx + i) + ',' + (cz + j)) || []) {
    if (!e.cls.car || e.way === id) continue; const a = e.a, b = e.b, hw = e.half ??= carriageWidth(e.r) / 2, far = d + hw;
    if (a.x - x > far && b.x - x > far || x - a.x > far && x - b.x > far || a.z - z > far && b.z - z > far || z - a.z > far && z - b.z > far) continue;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (e.len * e.len || 1))); d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - hw); }
  return d;
}
const ROUND = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];   // your own square first: the nearest road is usually in it

export class Clutter {
  constructor(world) { this.w = world; this.sets = new Map(); this.t = 0; this.stats = { cars: 0, poles: 0, trees: 0 }; }
  mats() { if (this.m) return; this.m = pierce(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })); this.railMat=pierce(applySurfaceDetail(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.36}),'brushed')); this.wire = new THREE.LineBasicMaterial({ color: 0x23262a, transparent: true, opacity: .8 }); const a = atlas(); this.ads = new THREE.MeshStandardMaterial({ map: a, emissiveMap: a, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6 }); this.art = new THREE.MeshStandardMaterial({ map: a, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.fleet = {}; for (const [k] of MODELS) this.fleet[k] = fleetModel(k); this.fleet.sports = fleetModel('sports'); this.far = Object.fromEntries(Object.keys(this.fleet).map(k=>[k,fleetModel(k,false,true,this.fleet[k].geometry)])); for (const f of [...Object.values(this.fleet), ...Object.values(this.far)]) { f.material.roughness = .24; f.material.metalness = .35; } }
  /* distance past the kerb of the nearest car road that is not `id` */
  gap(x, z, id) { return roadGap(this.w.graph.cells, x, z, id); }
  build(t, H) { const g = this.lay(t, H); let r; do r = g.next(); while (!r.done); return r.value; }
  /* the same a little at a time, for the loader */
  *lay(t, H) {
    this.mats(); const owner=t.props, w = this.w, ox = t.ox, oz = t.oz, doors = (t.places?.userData?.fronts || []), lamps = t.lampPoints || [], car = w.car;
    /* the whole car has to fit, nose, tail and doors, not only its middle */
    const fits = (X, Z, yaw, y) => { const s = Math.sin(yaw), c = Math.cos(yaw); for (const v of [-2.35, -1.1, 0, 1.1, 2.35]) for (const u of [-.98, .98]) if (w.bi.resolve(X + u * c + v * s, Z - u * s + v * c, .08, null, y).moved) return false; return true; };
    const free = (x, z, veh, r = .5, yaw = null) => { const X = x + ox, Z = z + oz; if (veh && yaw !== null && !fits(X, Z, yaw)) return false; if (doorway(X, Z, .4) || w.stage?.taken(t, x, z, veh ? .2 : .6) || w.bi.resolve(X, Z, veh ? .25 : r).moved || (w.surfaceOn && w.surface.classAt(X, Z) === 2) || w.life.stalls.near(X, Z, veh ? 4.5 : 3.4)) return false; if (!veh && lamps.some(l => Math.abs(l[0] - x) < 1.1 && Math.abs(l[2] - z) < 1.1)) return false; void doors; return true; };
    const L = yield* planning(t.data, w.regionKey, H, (x, z, id) => this.gap(x + ox, z + oz, id), free), S = { t, group: new THREE.Group(), cells: new Map(), boxes: [], own: [] }; S.group.name = 'clutter';
    // Street parking respects generated access openings. Do this before
    // appending private yard / car-park vehicles, and before making meshes
    // or collision records; there is never a hidden blocking box.
    L.cars = clearStreetParking(L.cars, w.stage?.sets.get(t.key)?.L.land?.lots, bodies);
    /* no car stands through somebody's fence: the whole length of it is looked at, and a car that would touch one is not there */
    { const st = w.stage, walls = st ? c => st.boxes(c[0] + ox, c[2] + oz, 3.6).filter(q => q.wall || q.of?.[7]) : null, hits = (c, l) => { const n = Math.sin(c[3]), k = Math.cos(c[3]); return l.some(q => { const a = 2 * Math.atan2(q.q[1], q.q[3]), hl = Math.max(q.h[0], q.h[2]), y = q.h[0] >= q.h[2] ? a : a + Math.PI / 2; for (let t = -1; t <= 1; t += .25) { const X = q.c[0] + Math.cos(y) * hl * t - ox - c[0], Z = q.c[2] - Math.sin(y) * hl * t - oz - c[2]; if (Math.abs(X * k - Z * n) < 1.12 && Math.abs(X * n + Z * k) < 2.3) return true; } return false; }); }; if (walls) L.cars = L.cars.filter(c => { const l = walls(c); return !l.length || !hits(c, l); }); }
    yield; L.small.push(...alleys(t.data, H, (x, z) => !w.bi.inside(x + ox, z + oz), (x, z) => free(x, z, false, .35) && this.gap(x + ox, z + oz, null) > .5));
    yield; for (const [x, z, k, s] of w.stage?.sets.get(t.key)?.L.trees || []) L.trees.push([x, H(x, z), z, k, s]);
    for (const [x, z, yaw, m, r, up = 0] of w.stage?.sets.get(t.key)?.L.cars || []) { if (!up && !fits(x + ox, z + oz, yaw)) continue; const model = this.fleet?.[m] ? m : modelFor(r), P = model === 'taxi' ? MINIBUS : PAINTS; const c = [x, H(x, z) + up, z, yaw, model, P[Math.floor(r * 977 % 1 * P.length)]]; if (up) c.deck = true; L.cars.push(c); }   // car parks, ranks and the car wash
    L.cars = L.cars.filter(c => !car || Math.hypot(c[0] + ox - car.x, c[2] + oz - car.z) > 6.5);
    const cell = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = S.cells.get(k); if (!c) S.cells.set(k, c = { x: (Math.floor(x / CELL) + .5) * CELL + ox, z: (Math.floor(z / CELL) + .5) * CELL + oz, cars: [], small: [], full: new THREE.Group(), far: new THREE.Group(), bits: new THREE.Group() }); return c; };
    for (const c of L.cars) cell(c[0], c[2]).cars.push(c); for (const c of L.small) cell(c[0], c[2]).small.push(c);
    for (const c of L.cars) {
      // Use the same ground source as the car that will replace this proxy.
      // F includes decorative curb/pavement tops for pedestrians; that
      // previously tilted only the parked proxy before entry.
      const p=c.deck?{y:c[1],pitch:0,roll:0,q:parkTurn(c[3],0,0)}:
        parkPose((x,z)=>w.groundAt?.(x+ox,z+oz,c[1])??H(x,z),c[0],c[2],c[3]);
      c.park=p;c.lean=p.q;c[1]=p.y;
    }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color(), G = shapes(), inst = (geo, mat, list, colour, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.userData.shared = true; list.forEach((c, i) => { m.setMatrixAt(i, (c.lean ? M.makeRotationFromQuaternion(Q.fromArray(c.lean)) : M.makeRotationY(c[3])).setPosition(c[0], c[1], c[2])); if (colour) m.setColorAt(i, col.setHex(c[5])); }); m.castShadow = shadow; m.receiveShadow = true; return m; };
    let done = 0; for (const c of S.cells.values()) { if (++done % 6 === 0) yield; if (c.cars.length) { const by = {}; for (const q of c.cars) (by[q[4]] ||= []).push(q); for (const [k, l] of Object.entries(by)) { const near=inst(this.fleet[k].geometry,this.fleet[k].material,l,true), far=inst(this.far[k].geometry,this.far[k].material,l,true,false); c.full.add(near); c.far.add(far); l.forEach((q,i)=>{ q.slots=[[near,i],[far,i]]; }); } }
      const by = {}; for (const q of c.small) (by[q[4]] ||= []).push(q); for (const [k, l] of Object.entries(by)) { const m = inst(G[k], k==='rail'?this.railMat:this.m, l); c.bits.add(m); l.forEach((q, i) => { q[6] = m; q[7] = i; }); } c.full.visible = c.far.visible = c.bits.visible = false; S.group.add(c.full, c.far, c.bits); }
    yield; if (L.poles.length) S.group.add(inst(G.pole, this.m, L.poles)); if (L.wires.length) { const p = this.drops(t, L.poles), N = 7; for (const [a, b] of L.wires) for (let i = 0; i < N; i++) for (const u of [i / N, (i + 1) / N]) p.push(a[0] + (b[0] - a[0]) * u + Math.cos(a[3]) * .15, a[1] + 6.1 + (b[1] - a[1]) * u - 4 * 1.05 * u * (1 - u), a[2] + (b[2] - a[2]) * u - Math.sin(a[3]) * .15); for (const [a, b] of L.wires) for (const o of [-.85, -.3, .3, .85]) { const A = [a[0] + Math.cos(a[3]) * o, a[1] + 8.28, a[2] - Math.sin(a[3]) * o], B = [b[0] + Math.cos(b[3]) * o, b[1] + 8.28, b[2] - Math.sin(b[3]) * o], at = u => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - 4 * .85 * u * (1 - u), A[2] + (B[2] - A[2]) * u]; for (let i = 0; i < N; i++) p.push(...at(i / N), ...at((i + 1) / N)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.LineSegments(g, this.wire); S.own.push(g); S.group.add(m); }
    yield; if (L.trees.length) { const street = PLANTING[w.look?.trees || 'cape'].street, by = {}; for (const v of L.trees) (by[street[v[4] % street.length]] ||= []).push(v); for (const [sp, l] of Object.entries(by)) { const m = new THREE.InstancedMesh(w.flora.S[sp].geo, w.flora.mat, l.length), s = new THREE.Matrix4(); m.userData.shared = true; l.forEach(([x, y, z, k], i) => { const f = .6 * k; m.setMatrixAt(i, M.makeRotationY(x * 3.7 + z).multiply(s.makeScale(f, f, f)).setPosition(x, y, z)); const v = .86 + (i * .37 % 1) * .26; m.setColorAt(i, col.setRGB(v, v, v)); }); m.castShadow = true; w.flora.light(m, sp); S.group.add(m); } }
    if (L.boards.length) { S.group.add(inst(G.board, this.m, L.boards)); const m = posters(L.boards.flatMap(([x, y, z, yaw, ad]) => [[x + Math.sin(yaw) * -.02, y + 4, z + Math.cos(yaw) * -.02, yaw, 6.2, 3.1, ad], [x - Math.sin(yaw) * .22, y + 4, z - Math.cos(yaw) * .22, yaw + Math.PI, 6.2, 3.1, backAd(ad)]]), this.ads); S.own.push(m.geometry); S.group.add(m); }
    yield; const roofs = this.roofs(t, H); if (roofs.length) { S.group.add(inst(G.roof, this.m, roofs)); const m = posters(roofs.map(([x, y, z, yaw, ad]) => [x + Math.sin(yaw) * .18, y + 1.06, z + Math.cos(yaw) * .18, yaw, 8.9, 4.45, ad]), this.ads); S.own.push(m.geometry); S.group.add(m); }
    if (L.signs.length) S.group.add(marks(L.signs, S.own)); if (L.bars.length) S.group.add(taverns(L.bars)); if (L.inns.length) S.group.add(motels(L.inns)); S.taken = (x, z) => L.bars.some(b => inPlot(b, PLOT, x, z, 1)) || L.inns.some(b => inPlot(b, LOT, x, z, 1));
    yield; const walls = [...this.gables(t, H), ...this.columns(t)]; if (walls.length) { const m = posters(walls, this.art); S.own.push(m.geometry); S.group.add(m); }
    const solid = (x, y, z, yaw, hx, hy, hz) => S.boxes.push({ c: [x + ox, y + hy, z + oz], h: [hx, hy, hz], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }); for (const c of L.cars) { solid(c[0], c[1], c[2], c[3], .86, .75, c[4] === 'taxi' || c[4] === 'bakkie' ? 2.55 : 2.1); c.box = S.boxes.at(-1); if (c.lean) c.box.q = c.lean; } for (const c of L.signs) solid(c[0], c[1], c[2], c[3], 1.6, 1.2, .3); for (const [x, y, z, a] of L.bars) for (const [bx, bz, hx, hy, hz] of SOLID) solid(x + bx * Math.cos(a) + bz * Math.sin(a), y, z - bx * Math.sin(a) + bz * Math.cos(a), a, hx, hy, hz); for (const [x, y, z, a] of L.inns) for (const [bx, bz, hx, hy, hz] of WALLS) solid(x + bx * Math.cos(a) + bz * Math.sin(a), y, z - bx * Math.sin(a) + bz * Math.cos(a), a, hx, hy, hz); for (const c of L.poles) solid(c[0], c[1], c[2], c[3], .13, 4, .13); for (const c of L.small) if (c[4] === 'wheelie' || c[4] === 'box' || c[4] === 'bin' || c[4] === 'bench' || c[4] === 'rail' || TALL[c[4]]) solid(c[0], c[1], c[2], c[3], TALL[c[4]]?.[0] ?? (c[4] === 'rail' ? 1.02 : c[4] === 'bench' ? .85 : c[4] === 'box' ? .46 : .27), .6, TALL[c[4]]?.[1] ?? (c[4] === 'rail' ? .05 : .27));
    S.inns = L.inns.map(([x, y, z, a]) => [x + ox, y, z + oz, a]); S.rooms = L.inns.flatMap(([x, y, z, a]) => rooms([x + ox, y, z + oz, a])); S.cars = L.cars; S.count = { cars: L.cars.length, poles: L.poles.length, trees: L.trees.length, small: L.small.length, boards: L.boards.length, bars: L.bars.length, inns: L.inns.length, roofs: roofs.length, murals: walls.length }; if(t.props!==owner||!owner){for(const g of S.own)g.dispose();S.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});return null;}owner.add(S.group); this.sets.set(t.key, S); this.updateCells(S,w.focus?.()); this.t = 9; return S;
  }
  /* the paving of a motel under a point, or null */
  floorAt(x, z) { for (const S of this.sets.values()) for (const m of S.inns || []) if (Math.abs(x - m[0]) < 21 && Math.abs(z - m[2]) < 21) { const y = floorOf(m, x, z); if (y !== null) return y; } return null; }
  /* the line from a street pole to the houses beside it: to the nearest corner, just under the roof */
  drops(t, poles) {
    const out = [], cells = new Map(); for (const b of t.data.buildings) { if (b.h > 9 || b.mh) continue; const p = b.p, k = Math.floor(p[0] / 400) + ',' + Math.floor(p[1] / 400); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(b); }
    for (const [x, y, z] of poles) { const near = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of cells.get((Math.floor(x / 40) + i) + ',' + (Math.floor(z / 40) + j)) || []) { let best = null; for (let q = 0; q < b.p.length; q += 2) { const d = Math.hypot(b.p[q] / 10 - x, b.p[q + 1] / 10 - z); if (!best || d < best[0]) best = [d, b.p[q] / 10, b.p[q + 1] / 10, b]; } if (best && best[0] > 4 && best[0] < 24) near.push(best); }
      near.sort((a, b) => a[0] - b[0]); for (const [, X, Z, b] of near.slice(0, 2)) { const Y = t.hf.at(Math.max(0, Math.min(1000, X)), Math.max(0, Math.min(1000, Z))) + Math.max(2.3, Math.min(b.h, 7) * .8), N = 4; for (let i = 0; i < N; i++) for (const u of [i / N, (i + 1) / N]) out.push(x + (X - x) * u, y + 7.4 + (Y - y - 7.4) * u - 4 * .45 * u * (1 - u), z + (Z - z) * u); } } return out;
  }
  /* billboards on flat city roofs, standing back from the edge that faces a street */
  roofs(t, H) {
    const out = [], w = this.w, d = t.data; if (d.country || !w.regionKey) return out;
    for (const b of d.buildings) { const id = b.id % 1000003; if (b.h < 13 || b.h > 46 || b.mh || b.parts?.length || h1(id, 173) > .09 || (b.rs && b.rs !== 'flat') || w.landmarks?.has?.(b.id) || /church|cathedral|mosque|temple|synagogue|chapel|school|hospital|museum/.test(b.k)) continue; const p = b.p, n = p.length / 2; let A = 0, best = null, top = -1e9;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; top = Math.max(top, H(p[i * 2] / 10, p[i * 2 + 1] / 10)); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, bx = p[j * 2] / 10, bz = p[j * 2 + 1] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 12 || (best && L <= best.L)) continue; const s = A > 0 ? 1 : -1, nx = s * (bz - az) / L, nz = -s * (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2, tx = (bx - ax) / L, tz = (bz - az) / L, on = (u, v) => w.bi.inside(mx + tx * u - nx * v + t.ox, mz + tz * u - nz * v + t.oz)?.id === b.id; if (![-4.8, 0, 4.8].every(u => on(u, 1) && on(u, 4.2)) || w.bi.inside(mx + nx * 9 + t.ox, mz + nz * 9 + t.oz)) continue; const r = w.graph.nearest(mx + nx * 10 + t.ox, mz + nz * 10 + t.oz, 22, true); if (!r) continue; best = { L, x: mx - nx * 1.7, z: mz - nz * 1.7, yaw: Math.atan2(nx, nz) }; }
      if (best && best.x > 1 && best.z > 1 && best.x < 999 && best.z < 999 && !out.some(o => Math.hypot(o[0] - best.x, o[2] - best.z) < 70)) out.push([best.x, top + b.h - .1, best.z, best.yaw, pickAd(id)]); } return out;
  }
  /* bridge columns in town, painted from the ground up on all four sides; every column of a bridge shares its palette */
  columns(t) { const out = [], d = t.data; if (d.country && !d.town) return out; for (const [x, y, z, yaw, h] of t.decks?.columns || []) { const n = Math.floor(h1(Math.round(x / 130), Math.round(z / 130), 107) * 8), q = h1(Math.round(x * 3), Math.round(z * 3), 109); if (h < 2.2 || h1(Math.round(x / 130), Math.round(z / 130), 113) > .6) continue; const H = Math.min(h - .1, 3.6); for (let i = 0; i < 4; i++) { const a = yaw + i * Math.PI / 2; out.push([x + Math.sin(a) * .49, y, z + Math.cos(a) * .49, a, .95, H, ADS.length + n, (q + i * .23) % 1]); } } return out; }
  /* painted gables: the blind side wall of a low building, seen from the street. A few in every hundred. */
  gables(t, H) {
    const out = [], w = this.w; for (const b of t.data.buildings) { if (b.h < 5 || b.h > 15 || h1(b.id % 1000003, 101) > .06 || (b.parts && b.parts.length)) continue; const p = b.p, n = p.length / 2, st = facadeStyle(b, b.h, 200); if (st === 1 || st === 6 || st === 8) continue; let best = null, A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, bx = p[j * 2] / 10, bz = p[j * 2 + 1] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 7 || L > 26) continue; const s = A > 0 ? 1 : -1, nx = s * (bz - az) / L, nz = -s * (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2; if (w.bi.inside(mx + nx * 5 + t.ox, mz + nz * 5 + t.oz) || w.bi.inside(mx + nx * 1.2 + t.ox, mz + nz * 1.2 + t.oz)) continue; const r = w.graph.nearest(mx + nx * 6 + t.ox, mz + nz * 6 + t.oz, 34, true); if (!r) continue; const e = r.edge, facing = Math.abs(((e.b.x - e.a.x) * nx + (e.b.z - e.a.z) * nz) / e.len); if (facing < .6) continue; if (!best || L > best.L) best = { L, nx, nz, mx, mz }; }
      if (!best) continue; const hgt = Math.min(b.h - 1, best.L * .55), wd = Math.min(best.L - .8, hgt * 2.2), y = Math.max(H(best.mx, best.mz), H(best.mx + best.nx, best.mz + best.nz)); out.push([best.mx + best.nx * .07, y + .35, best.mz + best.nz * .07, Math.atan2(best.nx, best.nz), wd, hgt, ADS.length + Math.floor(h1(b.id % 1000003, 103) * 8)]); } return out;
  }
  /* the parked cars round a spot, over the edge of a tile too: [x, z, yaw, half length, half width] in region metres */
  carsNear(x, z, r = 7) {
    const out = [], T = 1000, w = this.w; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const t = w.tileAt(x + a, z + b), S = t && this.sets.get(t.key); if (!S || out.S?.includes(S)) continue; (out.S ||= []).push(S); if (S.carsOf !== S.cars) { S.carsOf = S.cars; S.lanes = new Map(); for (const c of S.cars) { const k = Math.floor(c[0] / 12) * 4096 + Math.floor(c[2] / 12), l = S.lanes.get(k); const q = [c[0] + t.ox, c[2] + t.oz, c[3], c[4] === 'taxi' || c[4] === 'bakkie' ? 2.6 : 2.2, .92]; if (l) l.push(q); else S.lanes.set(k, [q]); } }
      const X = x - t.ox, Z = z - t.oz; for (let i = Math.floor((X - r) / 12); i <= Math.floor((X + r) / 12); i++) for (let j = Math.floor((Z - r) / 12); j <= Math.floor((Z + r) / 12); j++) for (const q of S.lanes.get(i * 4096 + j) || []) if (Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r) out.push(q); } void T; return out;
  }
  boxes(x, z, r = 10) { const t = this.w.tileAt(x, z), S = t && this.sets.get(t.key); return S ? S.boxes.filter(b => Math.abs(b.c[0] - x) < r && Math.abs(b.c[2] - z) < r) : []; }
  /* one thing of the street plan is gone: drawn no more, and no longer in anyone's way */
  hide(S, q) { q[6]?.setMatrixAt(q[7], new THREE.Matrix4().makeScale(0, 0, 0)); if (q[6]) q[6].instanceMatrix.needsUpdate = true; const x = q[0] + S.t.ox, z = q[2] + S.t.oz; S.boxes = S.boxes.filter(b => Math.abs(b.c[0] - x) > .02 || Math.abs(b.c[2] - z) > .02); }
  drop(t) { const S = this.sets.get(t.key); if (!S) return; this.sets.delete(t.key); for (const g of S.own) g.dispose(); }
  /* after a jump your own car lands on a parking space: whoever was parked there has gone */
  // Retire only the selected physical record and its exact two render slots.
  // Matching X alone erased whole parking rows while leaving their colliders.
  removeCars(S, records) {
    const gone = new Set(records); if(!gone.size)return;
    const boxes=new Set([...gone].map(c=>c.box)),zero=new THREE.Matrix4().makeScale(0,0,0);
    S.boxes=S.boxes.filter(b=>!boxes.has(b));
    for(const q of gone)for(const [mesh,i] of q.slots||[]){mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true;}
    S.cars=S.cars.filter(c=>!gone.has(c));
  }
  clearAt(x,z,r=6.5){ for(const S of this.sets.values())this.removeCars(S,S.cars.filter(c=>Math.hypot(c[0]+S.t.ox-x,c[2]+S.t.oz-z)<r)); }
  // Collision probes overlap neighbouring streamed cells, including a tile corner.
  collisionCars(x,z,r=9){const sets=new Set(),out=[];for(const dx of [-r,0,r])for(const dz of [-r,0,r]){
    const t=this.w.tileAt(x+dx,z+dz),S=t&&this.sets.get(t.key);if(!S||sets.has(S))continue;sets.add(S);
    for(const q of S.cars){const X=q[0]+S.t.ox,Z=q[2]+S.t.oz;if(Math.abs(X-x)<r&&Math.abs(Z-z)<r)out.push({S,q,x:X,z:Z});}
  }return out;}
  update(dt) {
    const car = this.w.car; if (car && this.last && Math.hypot(car.x - this.last[0], car.z - this.last[1]) > Math.max(25, Math.abs(car.speed || 0) * dt + 12)) this.clearAt(car.x, car.z); if (car) this.last = [car.x, car.z]; // teleport/relocation only, not ordinary drive
    const f=this.w.focus(),v=Math.abs(this.w.leadV||0);if(!f)return;
    this.t+=dt;
    if (this.t<.3&&!(v>12&&this.at&&Math.hypot(f.x-this.at.x,f.z-this.at.z)>4)) return;
    this.t=0;this.at={x:f.x,z:f.z};{ const dark = Math.max(0, Math.min(1, (.5 - this.w.a.env.day) * 3)); if (this.ads) this.ads.emissiveIntensity = dark * .75; lightMarks(dark); lightTaverns(dark); lightMotels(dark); }
    for (const S of this.sets.values()) this.updateCells(S,f);
  }
  updateCells(S,f){
    if(!f)return;const h=CELL/2,aim=shortLead(f,this.w.leadV||0,2.2,110);
    for(const c of S.cells.values()){
      const d=cellDistance(f,c.x,c.z,h),ahead=Math.min(d,corridorDistance(f,aim,c.x,c.z,h));
      c.nearCars=c.nearCars?d<FULL+12:d<FULL-8;c.full.visible=c.nearCars;
      // Already-authored proxies and small fixtures enter the viewing corridor
      // early; never change the close model, colour, collision or instance slots.
      c.far.visible=!c.nearCars&&(ahead<SIMPLE||c.far.visible&&d<SIMPLE+32);
      c.bits.visible=ahead<SMALL||c.bits.visible&&d<SMALL+28;
    }
  }
  clear() { for (const S of [...this.sets.values()]) this.drop(S.t); }
}
