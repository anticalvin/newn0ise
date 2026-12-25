// Building KINDS for the city generator: what a shop, hair salon, restaurant, cafe, home, office or warehouse looks like from the street and (when enterable)
// from inside. Pure box generators in a building's local frame (centre x/z, y = 0 ground, front = +z), shared by genBuilding (closed, honest facades) and
// genEnterable (hollow, door, furnished). `S` is a BoxSet (add(x, bottomY, z, w, h, d, mat, solid)); `rand` is the building's own seeded stream, so the same seed
// always draws the same building. No behaviour lives here: signage is iconography built from boxes (comb, fork and knife, cup, bags, house plate), not lettering.

export const KINDS = {
  shop:       { label: 'Shop',        commercial: true,  sign: 'signAmber', awn: ['awnRed', 'awnCream'],   enterable: true },
  salon:      { label: 'Hair salon',  commercial: true,  sign: 'signBlue',  awn: ['awnBlue', 'awnCream'],  enterable: true },
  restaurant: { label: 'Restaurant',  commercial: true,  sign: 'signRed',   awn: ['awnRed', 'awnCream'],   enterable: true },
  cafe:       { label: 'Cafe',        commercial: true,  sign: 'signGreen', awn: ['awnGreen', 'awnCream'], enterable: true },
  home:       { label: 'Home',        commercial: false, sign: null,        awn: null,                     enterable: true },
  flats:      { label: 'Flats',       commercial: false, sign: null,        awn: null,                     enterable: false },
  office:     { label: 'Office',      commercial: false, sign: 'signBlack', awn: null,                     enterable: false },
  warehouse:  { label: 'Warehouse',   commercial: false, sign: null,        awn: null,                     enterable: false },
};
export const KIND_IDS = Object.keys(KINDS);
export const ROOFS = ['flat', 'tanks', 'units', 'garden', 'pitched', 'stepped'];
export const FACADES = ['plain', 'banded', 'pilasters', 'arcade'];

const pick = (rand, a) => a[Math.floor(rand() * a.length) % a.length];
// facade parameters drawn from the seed: window size and rhythm, bands, pilasters, balcony chance, trim and accent colours
export function styleFor(rand, kind) {
  const res = !KINDS[kind].commercial && kind !== 'office';
  return { winW: pick(rand, [1.25, 1.45, 1.65, 1.9]), pitch: pick(rand, [2.4, 2.8, 3.1, 3.5]), facade: pick(rand, FACADES), balcony: res ? rand() * .7 : rand() * .15, trim: pick(rand, ['concrete', 'cream', 'stucco2']),
    accent: pick(rand, ['stucco1', 'stucco2', 'stucco3', 'brick', 'brickDark', 'cream', 'ochre', 'sage', 'terracotta']), roof: pick(rand, ROOFS), shutters: rand() < .45, lit: .1 + rand() * .3 };
}
export const wallFor = (rand, kind) => pick(rand, KINDS[kind].commercial ? ['brick', 'brickDark', 'stucco1', 'cream', 'ochre', 'sage'] : kind === 'warehouse' ? ['concrete', 'stucco2', 'brickDark'] : kind === 'office' ? ['concrete', 'stucco2', 'stucco3'] : ['stucco1', 'stucco2', 'stucco3', 'brick', 'cream', 'terracotta', 'sage', 'ochre']);

// ---------- exterior ----------
// striped awning in three steps (a slope drawn from boxes), centred on x, hanging from y at the wall plane z
export function awning(S, { x, w, y, z, mats, depth = 1.15 }) {
  const n = Math.max(2, Math.round(w / .5)), cw = w / n;
  for (let i = 0; i < n; i++) { const m = mats[i % 2], cx = x - w / 2 + cw * (i + .5);
    S.add(cx, y, z + .15, cw, .06, .4, m); S.add(cx, y - .12, z + .5, cw, .06, .4, m); S.add(cx, y - .24, z + .85, cw, .06, .4, m); S.add(cx, y - .4, z + depth - .1, cw, .16, .06, m); }
  for (const s of [-1, 1]) S.add(x + s * (w / 2 - .03), y - .26, z + .5, .04, .04, .8, 'metal');
}
// the sign fascia over a shopfront and the icon of what is sold, plus a blade sign hanging out over the pavement
export function signage(S, { kind, x, w, y, z, rand, bladeX }) {
  const K = KINDS[kind]; if (!K || !K.sign) return;
  const fw = Math.max(2.4, w);
  S.add(x, y, z + .05, fw, .62, .16, K.sign); S.add(x, y - .03, z + .02, fw + .12, .05, .2, 'dark'); S.add(x, y + .62, z + .02, fw + .12, .05, .2, 'dark');
  const ic = (cx, cy) => icon(S, kind, cx, cy, z + .15, rand);
  if (fw > 4.5) { ic(x - fw * .32, y + .08); ic(x + fw * .32, y + .08); }
  ic(x, y + .08);
  // blade sign on a bracket
  const bx = bladeX ?? x + fw / 2 + .25;
  S.add(bx, y + .35, z + .3, .05, .05, .6, 'metal');
  if (kind === 'salon') { for (let i = 0; i < 7; i++) S.add(bx, y - .85 + i * .17, z + .62, .2, .17, .2, ['barberRed', 'tileWhite', 'barberBlue'][i % 3]); S.add(bx, y + .34, z + .62, .26, .06, .26, 'chrome'); S.add(bx, y - .91, z + .62, .26, .06, .26, 'chrome'); }
  else { S.add(bx, y - .5, z + .62, .07, .8, .62, K.sign); S.add(bx, y - .47, z + .62, .09, .5, .48, 'signCream'); icon(S, kind, bx, y - .5, z + .62, rand, true); }
}
function icon(S, kind, x, y, z, rand, side = false) {
  const put = (dx, dy, w, h, m = 'signCream') => side ? S.add(x + .06, y + dy, z + dx, .03, h, w, m) : S.add(x + dx, y + dy, z, w, h, .03, m);
  if (kind === 'shop') { for (const [dx, h] of [[-.28, .34], [0, .44], [.28, .3]]) { put(dx, .08, .22, h); put(dx, .08 + h, .12, .06, 'dark'); } }
  else if (kind === 'salon') { put(0, .14, .6, .07); for (let i = 0; i < 6; i++) put(-.26 + i * .105, .0, .045, .16); }
  else if (kind === 'restaurant') { put(-.2, .02, .05, .42); for (const t of [-.08, 0, .08]) put(-.2 + t, .26, .02, .18); put(.2, .02, .05, .42); put(.2, .2, .13, .26); }
  else if (kind === 'cafe') { put(0, .1, .3, .24); put(.22, .16, .1, .12, 'signCream'); put(.22, .2, .04, .05, K_SIGN.cafe); put(0, .06, .46, .04); }
  else if (kind === 'office') { put(0, .08, .3, .38, 'signCream'); }
}
const K_SIGN = { cafe: 'signGreen' };
// a closed building's ground floor, honestly closed: rolled shutters, or display windows behind glass, with NO door drawn
export function closedFront(S, { w, d, kind, rand, style, DH = 2.35 }) {
  const z = d / 2 + .06, K = KINDS[kind];
  // every building has a front door, even the ones you cannot walk into: frame, leaf, handle, step and a lamp over it that glows at night
  { const dx = Math.min(w / 2 - 1.1, Math.max(-(w / 2 - 1.1), rand() < .5 ? -w * .22 : w * .22)); S.add(dx, 0, z + .08, 1.4, 2.35, .1, 'dark'); S.add(dx, 0, z + .14, 1.1, 2.2, .06, rand() < .5 ? 'wood' : 'signRed'); S.add(dx + .4, 1.0, z + .2, .06, .06, .06, 'metal'); S.add(dx, 0, z + .5, 1.7, .1, .9, 'concrete'); S.add(dx, 2.55, z + .2, .3, .14, .2, 'lamp'); }
  if (!K.commercial) { if (kind === 'warehouse') { for (let i = 0; i < 3; i++) S.add(-w / 4 + i * w / 4, .1, z, w / 4.5, 3.4, .1, 'shutter'); for (let i = 0; i < 3; i++) for (let j = 0; j < 18; j++) S.add(-w / 4 + i * w / 4, .1 + j * .19, z + .06, w / 4.5, .03, .04, 'dark'); } return; }
  const shuttered = rand() < .5, bays = Math.max(1, Math.floor((w - 1.2) / 3.4)), bw = (w - 1.2) / bays;
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + .6 + bw * (i + .5);
    if (shuttered) { S.add(x, .2, z, bw - .35, 2.5, .1, 'shutter'); for (let j = 0; j < 14; j++) S.add(x, .2 + j * .18, z + .06, bw - .35, .03, .04, 'dark'); S.add(x, 2.72, z, bw - .2, .22, .14, 'dark'); }
    else { S.add(x, .55, z, bw - .35, 2.0, .1, 'dark'); S.add(x, .62, z + .06, bw - .5, 1.85, .04, rand() < .3 ? 'windowlit' : 'window'); S.add(x, .5, z + .1, bw - .2, .1, .2, K.sign || 'concrete'); }
  }
  S.add(0, .02, z + .05, w - .4, .5, .12, K.sign ? 'dark' : 'concrete');   // plinth
}
// roof variants (all boxes). y0 = top of the cornice
export function roofTop(S, { w, d, y0, kind, roof, rand, minX = null }) {
  const x0 = minX == null ? -w / 2 : minX;   // enterable roofs keep equipment right of minX: the stair hatch and its headroom stay clear
  if (roof === 'tanks') { for (const [x, z] of [[x0 + (w / 2 - x0) * .3, -d * .2], [x0 + (w / 2 - x0) * .72, -d * .15]]) { S.add(x, y0 + 1.1, z, 1.7, 1.9, 1.7, 'metal', true); S.add(x, y0 + 3.0, z, 1.9, .2, 1.9, 'dark'); for (const [a, b] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) S.add(x + a, y0, z + b, .1, 1.1, .1, 'rail'); } }
  else if (roof === 'units') { const n = Math.max(1, Math.floor((w / 2 - x0) / 3)); for (let i = 0; i < n; i++) { const ux = x0 + 1.4 + i * (w / 2 - x0 - 2.8) / Math.max(1, n - 1); S.add(ux, y0, -d * .2, 1.3, .9 + rand() * .5, 1.0, 'metal', true); S.add(ux, y0 + .95, -d * .2, .8, .08, .8, 'dark'); } }
  else if (roof === 'garden') { for (let i = 0; i < 3; i++) { S.add(-w / 3 + i * w / 3, y0, d * .15, w / 4, .5, 1.1, 'wood', true); S.add(-w / 3 + i * w / 3, y0 + .5, d * .15, w / 4 - .15, .22, .95, 'plant'); } S.add(0, y0, d / 2 - .1, w - .3, .9, .06, 'rail'); S.add(0, y0, -d / 2 + .1, w - .3, .9, .06, 'rail'); }
  else if (roof === 'pitched') { const L = 5; for (let i = 0; i < L; i++) { const inset = i * Math.min(d * .09, 1.1), hh = .5; S.add(0, y0 + i * hh, 0, w + .5 - i * .25, hh, d + .4 - inset * 2, 'tileRoof', true); } S.add(w * .22, y0 + L * .5 - .1, 0, .9, 1.6, .9, 'brickDark'); }
  else if (roof === 'stepped') { for (let i = 0; i < 3; i++) S.add(0, y0 + i * .9, 0, w * (.82 - i * .22), .9, d * (.82 - i * .22), i % 2 ? 'concrete' : 'stucco2', true); }
  // flat: just the cornice (drawn by the caller), plus a roof door box so it never reads as nothing
  else S.add(-w * .3, y0, d * .1, 1.5, 1.9, 1.5, 'concrete', true);
}
// extra façade rhythm drawn over the base wall: pilasters, bands and corner quoins from the style
export function facadeExtras(S, { w, h, d, style, floors, fh, door = false }) {
  const z = d / 2 + .05, ok = x => !door || Math.abs(x) > 1.5;   // nothing stands in front of a doorway
  if (style.facade === 'pilasters') { const n = Math.max(2, Math.floor(w / 3.4)); for (let i = 0; i <= n; i++) { const x = -w / 2 + .25 + i * (w - .5) / n; if (ok(x)) S.add(x, 0, z, .42, h, .12, style.trim); } }
  else if (style.facade === 'banded') { for (let f = 1; f < floors; f++) S.add(0, f * fh - .12, z, w + .1, .3, .16, style.accent); if (door) { const L = w / 2 + .05 - 1.5; if (L > .2) { S.add(-(1.5 + L / 2), .0, z, L, .9, .12, style.accent); S.add(1.5 + L / 2, .0, z, L, .9, .12, style.accent); } } else S.add(0, .0, z, w + .1, .9, .12, style.accent); }   // the plinth band stops at the doorway
  else if (style.facade === 'arcade') { const n = Math.max(2, Math.floor(w / 3)); for (let i = 0; i <= n; i++) { const x = -w / 2 + .3 + i * (w - .6) / n; if (ok(x)) S.add(x, 0, z + .22, .38, 3.2, .38, style.trim, true); } S.add(0, 3.2, z + .22, w - .2, .3, .45, style.accent); }
}

// ---------- interiors: ground floor by kind, upper floors by use ----------
// room = {x0, x1, zb, zf, y, fh}: the open floor right of the stairwell. The door is at x = 0 on the front wall (zf), so the strip in front of it stays clear.
const YAW = { 'z+': 0, 'z-': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 };   // the models face +z
const chair = (S, x, y, z, dir, m = 'wood') => S.group(() => { if (S.models && m === 'wood') { S.add(x, y, z, .44, .46, .44, 'hidden', true); S.mdl('chair', x, y, z, YAW[dir] || 0, .92); return; } const bx = dir === 'x+' ? -.22 : dir === 'x-' ? .22 : 0, bz = dir === 'z+' ? -.22 : dir === 'z-' ? .22 : 0;
  S.add(x, y, z, .44, .46, .44, m, true); S.add(x + bx, y + .46, z + bz, bx ? .05 : .44, .42, bz ? .05 : .44, m); });
const table = (S, x, y, z, w, d, cloth) => S.group(() => { if (S.models && !cloth) { S.add(x, y + .72, z, w, .05, d, 'hidden', true); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.add(x + a * (w / 2 - .06), y, z + b * (d / 2 - .06), .06, .72, .06, 'hidden', true); S.mdl('table', x, y, z, 0, Math.max(.6, Math.min(.8, w / 2.41 * 1.2))); return; } S.add(x, y + .72, z, w, .05, d, cloth ? 'tableCloth' : 'wood', true); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.add(x + a * (w / 2 - .06), y, z + b * (d / 2 - .06), .06, .72, .06, 'wood', true); });
const mirror = (S, x, y, z, w, dir) => S.group(() => { const th = .05; if (dir === 'x-') { S.add(x, y + .95, z, th + .04, 1.15, w + .1, 'dark'); S.add(x + .03, y + 1.0, z, th, 1.05, w, 'mirror'); } else { S.add(x, y + .95, z, w + .1, 1.15, th + .04, 'dark'); S.add(x, y + 1.0, z + (dir === 'z+' ? -.03 : .03), w, 1.05, th, 'mirror'); } });
// partition wall along x at z = zp with a doorway (offset from the wall centre); height up to the ceiling
const partition = (S, { y, fh, x0, x1, zp, gap = 1.0, c, report }) => { const H = fh - .3; if (report) report.push({ f: Math.round(y / fh), x: c, z: zp, w: gap }); S.add((x0 + c - gap / 2) / 2, y, zp, c - gap / 2 - x0, H, .12, 'plaster', true); S.add((x1 + c + gap / 2) / 2, y, zp, x1 - c - gap / 2, H, .12, 'plaster', true); S.add(c, y + 2.15, zp, gap, H - 2.15, .12, 'plaster', true); };
const bed = (S, x, y, z, rot) => S.group(() => { S.add(x, y, z, 1.5, .45, 2.0, 'wood', true); S.add(x, y + .45, z, 1.42, .22, 1.92, 'linen'); S.add(x, y + .67, z - .75, 1.3, .14, .5, 'duvet'); S.add(x, y, z - 1.05, 1.6, 1.0, .08, 'wood', true); });
const sofa = (S, x, y, z, w) => S.group(() => { if (S.models) { S.add(x, y, z, w, .45, .9, 'hidden', true); S.add(x, y + .45, z - .38, w, .45, .14, 'hidden', true); for (const s of [-1, 1]) S.add(x + s * (w / 2 - .1), y + .45, z, .2, .25, .9, 'hidden', true); S.mdl('sofa', x, y, z, 0, w / 1.81); return; } S.add(x, y, z, w, .45, .9, 'fabric', true); S.add(x, y + .45, z - .38, w, .45, .14, 'fabric', true); for (const s of [-1, 1]) S.add(x + s * (w / 2 - .1), y + .45, z, .2, .25, .9, 'fabric', true); });

/** Wraps a BoxSet so furniture keeps out of the reserved clearance rects {x0,z0,x1,z1}: a SOLID box that would stand in one is dropped, and `group(fn)` is atomic (an object whose
 *  collider would touch a zone is left out whole, never half-drawn). Boxes below step height or above head height never block a walker. */
export function guarded(S, zones, y) {
  let rec = null;
  const hit = a => { if (a[0] === 'M') return false; const [x, by, z, w, h, d, , solid] = a; if (!solid || by + h <= y + 0.3 || by >= y + 1.8) return false; return zones.some(q => x + w / 2 > q.x0 && x - w / 2 < q.x1 && z + d / 2 > q.z0 && z - d / 2 < q.z1); };
  const put = a => a[0] === 'M' ? S.mdl(...a.slice(1)) : S.add(...a);
  return { zones, get models() { return S.models; }, mdl(...a) { if (rec) rec.push(['M', ...a]); else S.mdl(...a); return this; }, add(...a) { if (rec) rec.push(a); else if (!hit(a)) S.add(...a); return this; },
    group(fn) { const prev = rec; rec = []; fn(); const g = rec; rec = prev; if (prev) prev.push(...g); else if (!g.some(hit)) for (const a of g) put(a); return this; }, get list() { return S.list; } };
}


// ---------- more furniture: used by the ground-floor layouts below ----------
const plant = (S, x, y, z) => S.group(() => { S.add(x, y, z, .42, .34, .42, 'terracotta', true); S.add(x, y + .34, z, .5, .7, .5, 'sage'); });
const picture = (S, x, y, z, ax, w = .8, h = .6) => S.add(x, y, z, ax ? w : .05, h, ax ? .05 : w, ['signAmber', 'signBlue', 'signCream', 'signGreen'][Math.abs(Math.round(x * 7 + z * 3)) % 4]);   // framed print on a wall (no collision)
const desk = (S, x, y, z, w = 1.4) => S.group(() => { S.add(x, y + .72, z, w, .05, .75, 'wood', true); for (const a of [-1, 1]) S.add(x + a * (w / 2 - .06), y, z, .06, .72, .65, 'dark', true); S.add(x, y + .77, z - .15, .45, .32, .05, 'screen'); S.add(x + .45, y + .77, z + .1, .3, .02, .12, 'dark'); });
/* open shelving: ends, boards and a thin back, with the goods standing in front of it where you can see them. One plain box does the colliding. sides: 1 against a wall, 2 in the middle of the floor */
const rack = (S, x, y, z, w, hgt = 2.0, mats = ['package1', 'package2', 'package3', 'package4'], sides = 2, face = 1) => S.group(() => {
  const D = .5, rows = Math.max(2, Math.floor((hgt - .15) / .42)), seed = Math.abs(Math.round(x * 13 + z * 7)); S.add(x, y, z, w, hgt, D, 'hidden', true); S.add(x, y, z - (sides === 1 ? face * (D / 2 - .02) : 0), w, hgt, .03, 'cream');
  for (const a of [-1, 1]) S.add(x + a * (w / 2 - .02), y, z, .04, hgt, D, 'metal'); S.add(x, y + hgt - .04, z, w, .04, D, 'metal'); S.add(x, y, z, w - .06, .1, D, 'dark');
  for (let k = 0; k < rows; k++) { const Y = y + .12 + k * .42; if (k) S.add(x, Y - .03, z, w - .06, .03, D - .02, 'metal');
    for (const s of sides === 1 ? [face] : [-1, 1]) for (let i = 0, X = -w / 2 + .1; X < w / 2 - .25 && i < 9; i++) { const q = (seed + k * 5 + i * 3 + (s > 0 ? 0 : 7)) % 11, W = .2 + (q % 4) * .06; if (q !== 10 && X + W < w / 2 - .05) S.add(x + X + W / 2, Y, z + s * (sides === 1 ? .04 : .13), W - .03, .14 + (q % 5) * .035, sides === 1 ? .34 : .18, mats[q % mats.length]); X += W; } }
});
const clothesRail = (S, x, y, z, w, rr) => S.group(() => { S.add(x, y + 1.4, z, w, .04, .04, 'chrome', true); for (const a of [-1, 1]) S.add(x + a * (w / 2 - .05), y, z, .05, 1.4, .05, 'chrome'); for (let i = 0; i < Math.floor(w / .16); i++) S.add(x - w / 2 + .15 + i * .16, y + .55, z, .05, .85, .4, ['signBlue', 'signRed', 'signCream', 'signGreen', 'dark', 'duvet'][Math.floor(rr() * 6)]); });
const counter = (S, x, y, z, w) => S.group(() => { S.add(x, y, z, w, .95, .85, 'wood', true); S.add(x, y + .95, z, w + .1, .05, .95, 'dark'); S.add(x + w * .3, y + 1.0, z, .4, .3, .35, 'screen'); });
const pallet = (S, x, y, z, rr) => S.group(() => { S.add(x, y, z, 1.2, .14, 1.0, 'wood', true); const n = 1 + Math.floor(rr() * 3); for (let i = 0; i < n; i++) S.add(x, y + .14 + i * .45, z, 1.1, .45, .9, 'package' + (1 + Math.floor(rr() * 4)), i === 0); });
const board = (S, x, y, z, w, ax) => { S.add(x, y, z, ax ? w : .06, .5, ax ? .06 : w, 'signBlack'); S.add(x, y + .19, z + (ax ? .035 : 0), ax ? w * .72 : .04, .12, ax ? .04 : w * .72, 'signCream'); };   // a sign: a dark board with a pale bar of "lettering"

// a table of folded stacks, a wall of shoes or small goods, framed posters, and what a till needs around it: shops are stocked to their full depth
const INK = ['signBlue', 'signRed', 'signCream', 'signGreen', 'signAmber'];
const folded = (S, x, y, z, w, rr) => S.group(() => { S.add(x, y + .7, z, w, .06, 1.0, 'wood', true); for (const a of [-1, 1]) S.add(x + a * (w / 2 - .08), y, z, .08, .7, .9, 'wood', true); const n = Math.floor(w / .42); for (let i = 0; i < n; i++) for (const b of [-.25, .25]) S.add(x - w / 2 + .3 + i * .42, y + .76, z + b, .32, .1 + rr() * .2, .36, INK[Math.floor(rr() * 5)]); });
const ledges = (S, x, y, z, len, side, rr) => S.group(() => { S.add(x, y + .2, z, .06, 1.9, len, 'wood', true); for (let k = 0; k < 4; k++) { S.add(x + side * .16, y + .45 + k * .44, z, .3, .04, len, 'dark'); for (let j = 0; j < Math.floor(len / .5); j++) if (rr() > .14) S.add(x + side * .16, y + .49 + k * .44, z - len / 2 + .28 + j * .5, .22, .1 + rr() * .1, .28, INK[Math.floor(rr() * 5)]); } });
const till = (S, x, y, z, w, rr) => S.group(() => { S.add(x - w * .32, y + 1.0, z, .34, .22, .26, 'signCream'); S.add(x - w * .32, y + 1.22, z, .3, .03, .22, 'dark'); for (let i = 0; i < 3; i++) S.add(x - w * .08 + i * .2, y + 1.0, z + .25, .14, .16 + rr() * .1, .14, INK[Math.floor(rr() * 5)]); S.add(x + w * .12, y + 1.0, z + .2, .2, .06, .14, 'dark'); });
const posters = (S, x0, x1, y, zb, zf, rr) => { for (let z = zb + 2.4; z < zf - 1.6; z += 3.4) for (const [x, on] of [[x0 + .06, rr() > .35], [x1 - .06, rr() > .35]]) if (on) picture(S, x, y + 2.25, z, false, .9 + rr() * .5, .5); };
// a ground-floor lobby: reception desk across the room, seating by the door, plants, a name board, and (back) whatever the building does behind it
function lobby(S, { x0, x1, zb, zf, y, cx, W, rr, kind }) {
  const dz = zb + (zf - zb) * .48;
  S.group(() => { S.add(cx - .2, y, dz, Math.min(3.6, W - 2.2), 1.05, .75, 'wood', true); S.add(cx - .2, y + 1.05, dz, Math.min(3.6, W - 2.2) + .12, .05, .9, 'dark'); S.add(cx - .9, y + 1.1, dz - .1, .5, .38, .05, 'screen'); S.add(cx + .6, y + 1.1, dz, .16, .1, .2, 'signAmber'); S.add(cx - .2, y + .35, dz + .39, Math.min(3.6, W - 2.2) - .2, .5, .03, 'signBlack'); });   // the reception desk and its front panel
  S.add(cx - .2, y + 1.0, dz - .55, .5, .05, .5, 'dark');   // the clerk's side: a stool
  board(S, cx - .2, y + 2.15, zb + .22, Math.min(3.2, W - 1.5), true);   // "RECEPTION" board on the back wall
  plant(S, x0 + .5, y, zb + .6); plant(S, x1 - .5, y, zb + .6);
  sofa(S, x1 - 1.0, y, zf - 2.4, 1.9); table(S, x1 - 1.0, y, zf - 3.6, .6, .6, false);   // waiting area by the window
  if (kind === 'flats') { for (let i = 0; i < 6; i++) S.add(x0 + .35, y + 1.0 + (i % 3) * .3, zb + 2.2 + Math.floor(i / 3) * .5, .05, .22, .4, 'metal'); S.add(x0 + .3, y + .9, zb + 2.5, .06, 1.0, 1.4, 'chrome'); }   // post boxes
  else { desk(S, x0 + 1.0, y, zb + 2.2, 1.4); desk(S, x0 + 2.8, y, zb + 2.2, 1.4); }   // the first row of the office behind the desk
  picture(S, x0 + .1, y + 1.7, zf - 2.2, false, 1.0, .7);
}

// the half of a wide shop beside the stairs: stocked too, behind the way from the street door to the stair foot, with something in the front window
function west(S, { kind, goods, rr, x0, x1, zb, zf, y, foot }) {
  const paint = INK[Math.floor(rr() * 5)], ax = S.east ?? 0; if (ax) { S.add(ax + .13, y + .02, (zb + zf) / 2, .02, .82, zf - zb, paint); S.add((x0 + ax) / 2, y + .02, zb - .13, ax - x0, .82, .02, paint); }   // a painted band round the room, under the windows
  for (let z = zb + 1.6; z < Math.min(foot - .5, zf - 1); z += 2.6) picture(S, x0 - .46, y + 1.75, z, false, 1.1, .8);   // framed prints on the stair wall
  const W = x1 - x0; if (W < 2.2) return; const eat = kind === 'restaurant' || kind === 'cafe', end = Math.min(foot - .7, zf - 3.2), cx = (x0 + x1) / 2;
  for (let z = zb + 1.3; z < end; z += 2.3) for (let x = x0 + 1.15; x < x1 - .8; x += 2.35) { if (eat) S.group(() => { table(S, x, y, z, .9, .8, kind === 'restaurant'); chair(S, x - .8, y, z, 'x+'); chair(S, x + .8, y, z, 'x-'); }); else if (goods === 'clothes') (Math.round(x + z) % 2 ? clothesRail : folded)(S, x, y, z, 1.9, rr); else rack(S, x, y, z, 1.9, 1.5); }
  if (zf - 1.3 > foot + 1.6) { if (eat) { plant(S, x0 + .5, y, zf - .6); sofa(S, cx, y, zf - .7, Math.min(2, W - .8)); } else { S.group(() => { S.add(cx, y, zf - .6, Math.min(3, W - .6), .4, .8, 'wood', true); for (let i = -1; i < 2; i++) S.add(cx + i * .8, y + .4, zf - .6, .4, .3 + rr() * .5, .4, INK[Math.floor(rr() * 5)]); }); plant(S, x0 + .4, y, zf - .6); } }
}
// ---- ground-floor layouts. Each returns true when it laid the whole floor ----
export const GOODS = ['', 'food', 'clothes', 'tools', 'chemist'];
function groundFloor(S, S0, { kind, rr, x0, x1, zb, zf, y, fh, cx, W, goods, px0, foot }) {
  if (kind === 'shop' && !goods) goods = GOODS[1 + Math.floor(rr() * 4)];
  if (KINDS[kind]?.commercial && foot) west(Object.assign(Object.create(S), { east: x1 }), { kind, goods, rr, x0: px0, x1: -1.1, zb, zf, y, foot });
  if (kind === 'office' || kind === 'flats') { lobby(S, { x0, x1, zb, zf, y, cx, W, rr, kind }); return true; }
  if (kind === 'warehouse') {
    for (let r = 0; r < 3; r++) for (let sx = x0 + .8; sx < x1 - .8; sx += 2.6) { const z = zb + 1.2 + r * 2.6; if (z > zf - 3.4) break; rack(S, sx, y, z, 2.0, 2.4); }
    for (let i = 0; i < 4; i++) pallet(S, x1 - 1.0 - (i % 2) * 1.4, y, zf - 3.4 - Math.floor(i / 2) * 1.4, rr);
    S.group(() => { S.add(x0 + 1.1, y + .15, zf - 1.8, 1.4, 1.0, 2.2, 'signAmber', true); S.add(x0 + 1.1, y + 1.15, zf - 1.8, 1.0, .06, 1.6, 'dark'); S.add(x0 + 1.1, y + 1.15, zf - 1.15, .05, 1.0, .05, 'dark'); });   // a forklift
    board(S, cx, y + 2.2, zb + .15, 2.4, true); return true;
  }
  if (kind === 'shop') {
    const v = GOODS.indexOf(goods) - 1;
    if (v === 0) return false;   // the supermarket / convenience layout, below
    counter(S, cx, y, zf - 2.2, Math.min(3.6, W - 1)); till(S, cx, y, zf - 2.2, Math.min(3.6, W - 1), rr); posters(S, x0, x1, y, zb, zf, rr);
    const deep = Math.min(9, Math.floor((zf - 3.6 - zb - 1.3) / 2.2) + 1);   // rows that fit between the back wall and the till
    if (v === 1) { for (let r = 0; r < deep; r++) { const z = zb + 1.4 + r * 2.2; if (z > zf - 3.6) break; for (const s of [-1, 1]) { const X = s < 0 ? x0 + 1.9 : x1 - 1.9; if (r % 3 === 2) folded(S, X, y, z, 1.9, rr); else clothesRail(S, X, y, z, 2.2, rr); }
        if (W > 10) for (let X = x0 + 5; X < x1 - 4.8; X += 3.4) { if (Math.abs(X - cx) < .5 && r < 2) continue; if ((r + Math.round(X)) % 2) clothesRail(S, X, y, z, 2.0, rr); else folded(S, X, y, z, 1.7, rr); }
        if (r % 2) { ledges(S, x0 + .1, y, z, 1.9, 1, rr); ledges(S, x1 - .1, y, z, 1.9, -1, rr); } }
      S.add(cx, y, (zb + zf) / 2, Math.min(2.2, W * .25), .012, Math.max(2, (zf - zb) * .45), 'rug');
      for (let i = 0; i < 2; i++) S.group(() => { S.add(cx, y, zb + .8 + i * 1.6, .35, 1.7, .3, 'duvet', true); S.add(cx, y + 1.7, zb + .8 + i * 1.6, .2, .24, .2, 'cream'); });   // mannequins
      S.group(() => { S.add(x1 - .5, y, zb + .5, 1.1, 2.2, 1.0, 'plaster', true); S.add(x1 - 1.04, y + .1, zb + .5, .04, 2.0, .8, 'mirror'); }); return true; }   // fitting cubicle
    if (v === 2) { for (let r = 0; r < deep; r++) for (let sx = x0 + .8; sx < x1 - 1.4; sx += 2.4) { const z = zb + 1.3 + r * 2.4; if (z > zf - 3.6) break; rack(S, sx + .6, y, z, 1.9, 1.9, ['package3', 'package4', 'signRed', 'signAmber']); }
      S.group(() => { S.add(x1 - .3, y + .4, zb + 2.2, .12, 1.6, 2.6, 'wood', true); for (let i = 0; i < 6; i++) S.add(x1 - .4, y + .9 + (i % 2) * .6, zb + 1.3 + i * .38, .08, .35, .08, 'metal'); });   // tool wall
      for (let i = 0; i < 5; i++) S.add(x0 + 1 + i * .5, y, zf - 1.4, .4, .4, .4, ['signRed', 'signBlue', 'signGreen', 'signAmber', 'signCream'][i], true); return true; }   // paint tins
    for (let r = 0; r < 2; r++) rack(S, x0 + 1.2 + r * 2.2, y, zb + .5, 2.0, 2.0, ['package1', 'package2', 'signGreen', 'signCream'], 1);
    S.add(cx, y + 2.1, zb + .2, 1.2, 1.2, .06, 'signGreen'); S.add(cx, y + 2.6, zb + .24, .24, .8, .05, 'signCream'); S.add(cx, y + 2.6, zb + .24, .8, .24, .05, 'signCream');   // the green cross
    for (let z = zb + 3.2; z < zf - 3.6; z += 2.4) for (let sx = x0 + .8; sx < x1 - 1.5; sx += 2.4) rack(S, sx + .6, y, z, 1.8, 1.6, ['package2', 'signCream', 'package3', 'signBlue']);
    sofa(S, x0 + 1.2, y, zf - 1.5, 1.5);   // somewhere to wait for a script
    return true;
  }
  return false;
}

function furnishRaw(S0, { kind, f, rand, room, floors, goods }) {
  const { x1, zb, zf, y, fh } = room, S = guarded(S0, room.reserve || [], y), px0 = room.x0, x0 = Math.max(room.x0, room.lane ?? -99), W = x1 - x0, cx = (x0 + x1) / 2, rr = rand;   // furniture keeps out of the lane between the door and the stair foot
  const lamp = (x, z) => S.add(x, y + fh - .25 - .12, z, .5, .12, .5, 'lamp');
  lamp(cx, (zb + zf) / 2); if (zf - zb > 8) { lamp(cx, zb + (zf - zb) * .25); lamp(cx, zb + (zf - zb) * .75); }
  if (f === 0 && groundFloor(S, S0, { kind, rr, x0, x1, zb, zf, y, fh, cx, W, goods, px0, foot: room.foot })) return;
  if (f === 0 && kind === 'salon') {
    for (let i = 0; i < 3; i++) { const z = zb + 1.6 + i * 2.5; if (z > zf - 4) break; const cxs = x1 - 1.9; S.group(() => {   // styling stations along the east wall: counter + mirror, chair facing it
      S.add(x1 - .45, y, z, .5, .85, 1.7, 'tileWhite', true); S.add(x1 - .45, y + .85, z, .56, .05, 1.76, 'dark'); for (let b = 0; b < 4; b++) S.add(x1 - .45, y + .9, z - .6 + b * .4, .1 + rr() * .06, .18 + rr() * .12, .1, ['signBlue', 'signCream', 'signAmber', 'barberRed'][b % 4]);
      mirror(S, x1 - .1, y, z, 1.5, 'x-');
      S.add(cxs, y, z, .62, .1, .62, 'chrome', true); S.add(cxs, y + .1, z, .14, .38, .14, 'chrome'); S.add(cxs, y + .48, z, .62, .16, .62, 'leather', true); S.add(cxs - .26, y + .64, z, .1, .72, .62, 'leather', true); S.add(cxs + .24, y + .5, z - .32, .5, .1, .05, 'dark'); S.add(cxs + .24, y + .5, z + .32, .5, .1, .05, 'dark'); S.add(cxs + .5, y + .06, z, .4, .06, .5, 'chrome'); }); }
    for (let i = 0; i < 2; i++) { const z = zb + 1.1 + i * 1.5; S.group(() => { S.add(x0 + .7, y, z, .9, .85, .9, 'tileWhite', true); S.add(x0 + .7, y + .85, z, .4, .12, .4, 'chrome'); }); }   // basins
    S.group(() => { S.add(cx - 1.2, y, zf - 1.6, 2.0, .95, .7, 'wood', true); S.add(cx - 1.2, y + .95, zf - 1.6, 2.1, .05, .8, 'dark'); }); sofa(S, x0 + 1.3, y, zf - 1.6, 1.8);   // reception desk + waiting sofa
    return; }
  if (f === 0 && kind === 'restaurant') {
    S.group(() => { S.add(cx, y, zb + .6, Math.min(5.5, W - 1), .95, .9, 'wood', true); S.add(cx, y + .95, zb + .6, Math.min(5.5, W - 1) + .1, .05, 1.0, 'dark'); S.add(cx, y + 1.0, zb + .15, Math.min(5.5, W - 1), .1, .35, 'chrome'); for (let i = 0; i < 4; i++) S.add(cx - 1.8 + i * 1.2, y + 1.0, zb + .55, .5, .3 + rr() * .2, .4, 'metal'); });   // pass-through bar with kitchen kit
    S.group(() => { S.add(x1 - .4, y + 1.3, zb + 4, .06, .9, 1.4, 'menu'); S.add(x1 - .4, y + 1.3, zb + 4, .08, .8, 1.3, 'signCream'); });   // menu board
    const cols = Math.max(1, Math.floor(W / 2.4)), rows = Math.max(1, Math.floor((zf - zb - 4.2) / 2.2));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + 1.2 + c * (W - 2.4) / Math.max(1, cols - 1), z = zb + 3.2 + r * 2.2; if (Math.abs(x) < 1 && z > zf - 3) continue; S.group(() => { table(S, x, y, z, 1.0, .8, true); chair(S, x - .85, y, z, 'x+'); chair(S, x + .85, y, z, 'x-'); S.add(x, y + .77, z, .08, .12, .08, 'ceramic'); }); }
    return; }
  if (f === 0 && kind === 'cafe') {
    S.group(() => { S.add(cx + 1, y, zb + 1.2, Math.min(4.6, W - 1.5), .95, .8, 'wood', true); S.add(cx + 1, y + .95, zb + 1.2, Math.min(4.6, W - 1.5) + .1, .05, .9, 'dark'); S.add(cx + .2, y + 1.0, zb + 1.1, .55, .45, .45, 'chrome'); for (let i = 0; i < 3; i++) S.add(cx + 1.8 + i * .45, y + 1.0, zb + 1.2, .3, .16, .3, ['package1', 'package3', 'package4'][i]); });
    S.group(() => { S.add(x1 - .35, y, zb + 4.4, .5, 1.9, 1.6, 'wood', true); for (let r = 0; r < 4; r++) S.add(x1 - .35, y + .3 + r * .45, zb + 4.4, .4, .25, 1.3, ['package1', 'package2', 'package3', 'package4'][r]); });
    const cols = Math.max(2, Math.floor(W / 2.2)), rows = Math.max(1, Math.floor((zf - zb - 5) / 1.9));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + 1.0 + c * (W - 2.0) / Math.max(1, cols - 1), z = zb + 3.6 + r * 1.9; if (Math.abs(x) < 1 && z > zf - 3) continue; S.group(() => { table(S, x, y, z, .7, .7, false); chair(S, x - .6, y, z, 'x+', 'signGreen'); chair(S, x + .6, y, z, 'x-', 'signGreen'); }); }
    return; }
  if (f === 0 && kind === 'shop') {
    const cw = Math.min(4, W - 1); S.group(() => { S.add(cx, y, zf - 2.2, cw, .95, .9, 'wood', true); S.add(cx, y + .95, zf - 2.2, cw + .1, .05, 1.0, 'dark'); S.add(cx + cw * .3, y + 1.0, zf - 2.2, .4, .3, .35, 'screen'); });
    till(S, cx, y, zf - 2.2, cw, rr); posters(S, x0, x1, y, zb, zf, rr);
    for (let sx = x0 + 1; sx < x1 - .9; sx += 2) rack(S, sx, y, zb + .3, 1.9, 2.0, undefined, 1);
    for (let z = zb + 2.6; z < zf - 3.8; z += 2.3) for (let sx = x0 + 1.4; sx < x1 - 1.8; sx += 2.1) rack(S, sx, y, z, 2.0, 1.5, rr() < .3 ? ['signRed', 'signAmber', 'package2', 'signCream'] : undefined);
    for (let z = zb + 2.2; z < zf - 4; z += 1.3) S.group(() => { S.add(x1 - .4, y, z, .7, 2.0, 1.2, 'hidden', true); S.add(x1 - .1, y, z, .08, 2.0, 1.2, 'dark'); S.add(x1 - .4, y, z, .7, .2, 1.2, 'metal'); S.add(x1 - .4, y + 1.9, z, .7, .12, 1.2, 'lamp'); for (let k = 0; k < 4; k++) { S.add(x1 - .4, y + .22 + k * .42, z, .6, .02, 1.1, 'chrome'); for (let i = 0; i < 6; i++) S.add(x1 - .5, y + .24 + k * .42, z - .46 + i * .18, .3, .22 + (i + k) % 2 * .05, .08, INK[(i + k * 2) % 5]); } S.add(x1 - .76, y + .2, z, .02, 1.7, 1.16, 'glass'); });   // cold drinks
    return; }
  // homes and the upper floors of every kind: rooms split by a partition with a doorway, furnished by room
  const zp = (zb + zf) / 2 - .3, upper = f > 0, home = kind === 'home';
  const dc = x0 + (x1 - x0) * (.5 + (rr() - .5) * .3); partition(S0, { y, fh, x0: px0, x1, zp, gap: 1.05, c: dc, report: room.doorways });
  S.zones.push({ x0: dc - .525 - .6, x1: dc + .525 + .6, z0: zp - 1.3, z1: zp + 1.3 });   // the doorway, its swing and the approach stay clear, plus a capsule radius (0.3 m) so a walker fits through
  // homes are drawn from a set of layouts so no two streets feel alike: which rooms, front and back, comes from the building's own seed
  const LAY = f === 0 ? [['kitchen', 'living'], ['dining', 'lounge'], ['kitchen', 'dining'], ['study', 'living'], ['bedroom', 'lounge']] : [['bedroom', 'bath'], ['bedroom', 'bedroom'], ['nursery', 'bath'], ['study', 'bedroom'], ['bedroom', 'living']];
  const lay = LAY[Math.floor(rr() * LAY.length) % LAY.length];
  let back = lay[0], front = lay[1];
  if (!home && !(f === 0)) { back = (f % 2 === 0) ? 'kitchen' : 'bedroom'; front = 'living'; }
  const room_ = (name, za, zb2) => {
    const zc = (za + zb2) / 2;
    if (name === 'kitchen') { S.group(() => { S.add(cx, y, za + .4, W - .8, .9, .6, 'wood', true); S.add(cx, y + .9, za + .4, W - .7, .05, .7, 'dark'); S.add(cx + 1, y + .96, za + .4, .6, .06, .5, 'metal'); }); S.group(() => S.add(x0 + .5, y, za + 1.4, .7, 1.9, .7, 'chrome', true)); table(S, cx, y, zc + .4, 1.4, .9, false); chair(S, cx - 1, y, zc + .4, 'x+'); chair(S, cx + 1, y, zc + .4, 'x-'); }
    else if (name === 'bedroom') { bed(S, x1 - 1.1, y, za + 1.1); S.group(() => S.add(x0 + .6, y, za + .5, 1.0, 2.0, .6, 'wood', true)); S.add(cx - .6, y, zc, 2.6, .012, 2.0, 'rug'); S.group(() => S.add(x1 - 2.3, y, za + .5, .45, .5, .4, 'wood', true)); }
    else if (name === 'bath') { S.group(() => { S.add(x1 - .9, y, zb2 - .6, 1.6, .6, .75, 'ceramic', true); S.add(x1 - .9, y + .6, zb2 - .6, 1.4, .04, .6, 'glass'); }); S.group(() => { S.add(x0 + .6, y, zb2 - .5, .55, .8, .45, 'ceramic', true); S.add(x0 + .6, y + .8, zb2 - .72, .35, .5, .05, 'mirror'); }); S.group(() => S.add(cx, y, zb2 - .45, .4, .4, .6, 'ceramic', true)); }
    else if (name === 'dining') { S.add(cx, y, zc, 3.0, .012, 2.4, 'rug'); table(S, cx, y, zc, 2.0, .95, true); for (const a of [-.7, 0, .7]) { chair(S, cx + a, y, zc - .75, 'z+'); chair(S, cx + a, y, zc + .75, 'z-'); } S.group(() => { S.add(x1 - .35, y, zc, .5, .9, 1.8, 'wood', true); S.add(x1 - .35, y + .9, zc, .55, .04, 1.9, 'dark'); }); picture(S, x0 + .05, y + 1.7, zc, false, 1.0, .7); }
    else if (name === 'study') { desk(S, cx, y, za + .7, 1.6); chair(S, cx, y, za + 1.35, 'z-'); S.group(() => { S.add(x0 + .45, y, zc, .45, 2.0, 2.2, 'wood', true); for (let r = 0; r < 4; r++) S.add(x0 + .45, y + .3 + r * .45, zc, .36, .3, 1.9, 'book'); }); plant(S, x1 - .5, y, za + .6); S.add(cx, y, zc + .6, 2.0, .012, 1.6, 'rug'); }
    else if (name === 'lounge') { S.add(cx, y, zc, 3.4, .012, 2.6, 'rug'); sofa(S, cx, y, zc + 1.0, 2.4); sofa(S, x1 - .9, y, zc - .6, 1.5); table(S, cx, y, zc - .1, 1.1, .6, false); S.group(() => { S.add(x0 + .35, y, zc, .45, .5, 1.5, 'wood', true); S.add(x0 + .3, y + .9, zc, .08, .6, 1.1, 'screen'); }); plant(S, x0 + .5, y, zb2 - .5); picture(S, cx, y + 1.7, za + .05, true, 1.2, .8); }
    else if (name === 'nursery') { S.group(() => { S.add(x1 - .9, y, za + .8, .8, .9, 1.4, 'wood', true); S.add(x1 - .9, y + .9, za + .8, .7, .04, 1.3, 'linen'); }); S.add(cx, y, zc, 2.2, .012, 2.0, 'rug'); for (let i = 0; i < 4; i++) S.add(cx - .6 + i * .45, y + .012, zc + (i % 2) * .3, .22, .22, .22, ['signRed', 'signBlue', 'signAmber', 'signGreen'][i]); S.group(() => S.add(x0 + .6, y, za + .5, 1.0, 1.7, .5, 'wood', true)); }
    else { S.add(cx - .4, y, zc, 3.0, .012, 2.2, 'rug'); table(S, cx - .4, y, zc, 1.3, .7, false); sofa(S, cx - .4, y, zc - 1.5, 2.2); S.group(() => { S.add(x1 - .35, y, zc, .5, 1.1, 1.6, 'wood', true); S.add(x1 - .35, y + 1.1, zc, .08, .7, 1.2, 'screen'); }); S.group(() => { S.add(x0 + .5, y, zb2 - .45, .6, 1.9, .5, 'wood', true); for (let r = 0; r < 4; r++) S.add(x0 + .5, y + .3 + r * .4, zb2 - .45, .5, .3, .4, 'book'); }); }
  };
  room_(back, zb, zp - .06); room_(front, zp + .06, zf);
}

/** Lays out one floor, then drops any box that would stand outside the room (narrow plots, wide racks): furniture never pokes through a wall. */
export function furnish(S0, args) {
  const n0 = S0.list.length; furnishRaw(S0, args);
  const r = args.room, L = S0.list, keep = [];
  for (let i = n0; i < L.length; i++) { const b = L[i], e = b.solid || b.mat === 'screen' || Math.min(b.w, b.d) > .055 ? .02 : .48; if (b.x - b.w / 2 >= r.x0 - e && b.x + b.w / 2 <= r.x1 + e && b.z - b.d / 2 >= r.zb - e && b.z + b.d / 2 <= r.zf + e) keep.push(b); }
  L.length = n0; for (const b of keep) L.push(b);
}
