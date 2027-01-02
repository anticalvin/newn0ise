import {periodSaloon,periodWheelParts} from './period-wheel.js';
// Present-day car bodies for traffic and parked rows: one curved skin from sill to roof, so panels catch the light the way pressed steel does.
// A shape is a centre line (nose to tail), a waist line and a few zones for glass. Original shapes; no makers' names, badges or logos.
// Same output as trafficGeometry in carmodel.js: `color` plus `paintMask` (1 where the instance colour paints it), wheels on the ground at y = 0, +z forward.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { surface, taxi, policeVan } from './carlivery.js';

const GLASS = 0x1a242c, BLACK = 0x15171a, LAMP = 0xf1f3ea, RED = 0xb3241b, ALLOY = 0xa9adad;
/* [fraction of half length, metres up]; screen and rear: where the glass runs along the centre line; side: the side windows; posts: pillars between them */
export const MODERN = {
  metro: { top: [[1, .56], [.985, .66], [.94, .735], [.8, .82], [.6, .895], [.42, .955], [.03, 1.37], [-.1, 1.43], [-.28, 1.44], [-.45, 1.385], [-.76, 1.09], [-.85, 1.055], [-.975, 1.035], [-1, .93]], waist: [.9, .985], screen: [.42, .05], rear: [-.45, -.75], side: [.33, -.63], posts: [-.13], trim: false },
  hatch: { top: [[1, .56], [.98, .69], [.93, .78], [.78, .87], [.6, .93], [.47, .985], [.06, 1.38], [-.08, 1.45], [-.4, 1.455], [-.74, 1.4], [-.8, 1.36], [-.95, 1.0], [-.985, .9], [-1, .74]], waist: [.93, 1.01], screen: [.47, .08], rear: [-.8, -.94], side: [.37, -.78], posts: [-.16, -.62], trim: false, gate: true },
  suv: { top: [[1, .7], [.985, .84], [.94, .93], [.78, 1.0], [.6, 1.045], [.45, 1.085], [.1, 1.56], [-.05, 1.655], [-.4, 1.67], [-.78, 1.61], [-.84, 1.57], [-.96, 1.14], [-.985, 1.02], [-1, .84]], waist: [1.03, 1.12], screen: [.45, .12], rear: [-.84, -.95], side: [.36, -.82], posts: [-.12, -.58], trim: true, rack: true, gate: true },
  panelvan: { top: [[1, .64], [.985, .84], [.95, .98], [.86, 1.1], [.74, 1.21], [.67, 1.29], [.44, 2.12], [.36, 2.29], [.2, 2.36], [-.3, 2.39], [-.9, 2.37], [-.975, 2.31], [-1, 2.12]], waist: [1.2, 1.24], screen: [.66, .43], rear: [-.985, -.99], side: [.52, .16], posts: [.17], trim: true, gate: true, roof: .9, tail: 1.12 },
  /* wave 14: proportions measured from the asset library's passenger cars and working fleet. The little square hatch that taught the country to drive; an estate; a crossover; a people carrier; a long saloon; a double cab; a tall courier van */
  citi: { top: [[1, .62], [.988, .76], [.955, .82], [.75, .875], [.55, .915], [.44, .95], [.17, 1.33], [.08, 1.385], [-.1, 1.405], [-.6, 1.385], [-.72, 1.34], [-.93, .96], [-.985, .88], [-1, .72]], waist: [.875, .925], screen: [.435, .18], rear: [-.72, -.91], side: [.36, -.7], posts: [-.13], trim: false, gate: true, roof: .74, tail: .74, bow: .04, retro: true, two: true },
  estate: { top: [[1, .56], [.985, .67], [.94, .75], [.8, .835], [.6, .905], [.44, .965], [.06, 1.395], [-.08, 1.465], [-.4, 1.49], [-.78, 1.455], [-.85, 1.41], [-.96, 1.03], [-.985, .95], [-1, .8]], waist: [.915, .985], screen: [.44, .08], rear: [-.85, -.95], side: [.35, -.83], posts: [-.09, -.5], trim: false, rack: true, gate: true },
  cross: { top: [[1, .64], [.985, .79], [.94, .875], [.79, .95], [.6, 1.0], [.45, 1.045], [.09, 1.5], [-.06, 1.585], [-.34, 1.6], [-.68, 1.53], [-.78, 1.47], [-.94, 1.1], [-.985, .98], [-1, .8]], waist: [.98, 1.09], screen: [.45, .11], rear: [-.78, -.93], side: [.36, -.74], posts: [-.13, -.58], trim: true, gate: true, roof: .68 },
  mpv: { top: [[1, .62], [.985, .78], [.94, .88], [.82, .98], [.68, 1.06], [.57, 1.12], [.18, 1.62], [.02, 1.72], [-.3, 1.75], [-.78, 1.69], [-.87, 1.63], [-.965, 1.12], [-.985, 1.0], [-1, .82]], waist: [.985, 1.05], screen: [.565, .2], rear: [-.87, -.955], side: [.44, -.85], posts: [-.02, -.46], trim: false, gate: true, roof: .74 },
  exec: { top: [[1, .56], [.985, .68], [.94, .755], [.8, .835], [.6, .9], [.38, .955], [.02, 1.37], [-.1, 1.43], [-.28, 1.45], [-.46, 1.395], [-.72, 1.1], [-.8, 1.06], [-.965, 1.03], [-1, .92]], waist: [.905, .99], screen: [.38, .04], rear: [-.46, -.71], side: [.3, -.62], posts: [-.14], trim: false, bow: .18 },
  dcab: { top: [[1, .76], [.985, .93], [.94, 1.015], [.8, 1.07], [.62, 1.105], [.5, 1.135], [.26, 1.66], [.17, 1.765], [.02, 1.81], [-.2, 1.785], [-.262, 1.71], [-.285, 1.13], [-.97, 1.12], [-1, 1.06]], waist: [1.05, 1.075], screen: [.495, .28], rear: [-.267, -.28], side: [.4, -.225], posts: [.075], trim: true, roof: .76, tail: .82, tub: -.3 },
  courier: { top: [[1, .66], [.985, .88], [.95, 1.03], [.87, 1.15], [.77, 1.26], [.7, 1.35], [.5, 2.16], [.42, 2.38], [.28, 2.5], [-.2, 2.56], [-.9, 2.54], [-.975, 2.47], [-1, 2.24]], waist: [1.24, 1.28], screen: [.69, .49], rear: [-.985, -.99], side: [.57, .25], posts: [.26], trim: true, gate: true, roof: .9, tail: 1.16 },
  /* the square-shouldered saloon of the late eighties: flat bonnet, upright glass, a proper boot, four round lamps */
  saloon: { top: [[1, .62], [.988, .77], [.96, .835], [.72, .885], [.5, .915], [.38, .945], [.12, 1.315], [.05, 1.36], [-.08, 1.385], [-.26, 1.38], [-.35, 1.335], [-.55, .985], [-.6, .955], [-.95, .925], [-.985, .87], [-1, .74]], waist: [.875, .915], screen: [.37, .13], rear: [-.36, -.54], side: [.31, -.47], posts: [-.09], trim: false, roof: .72, tail: .72, bow: .04, retro: true },
  /* three old ones, all made up. A long-nosed fastback, a round little car with its engine behind, and a big-finned saloon of the early sixties. */
  fastback: { top: [[1, .56], [.988, .7], [.96, .77], [.78, .85], [.55, .895], [.24, .935], [.02, 1.2], [-.06, 1.245], [-.2, 1.25], [-.36, 1.2], [-.78, .99], [-.93, .945], [-.985, .87], [-1, .72]], waist: [.86, .905], screen: [.235, .03], rear: [-.38, -.72], side: [.18, -.44], posts: [-.2], trim: false, roof: .64, tail: .76, bow: .06, retro: true, two: true },
  beetle: { top: [[1, .5], [.985, .62], [.93, .74], [.8, .87], [.62, .965], [.48, 1.02], [.3, 1.36], [.18, 1.465], [0, 1.5], [-.2, 1.475], [-.42, 1.36], [-.64, 1.16], [-.84, .9], [-.96, .68], [-1, .52]], waist: [.86, .98], screen: [.475, .3], rear: [-.36, -.58], side: [.4, -.4], posts: [-.06], trim: true, roof: .7, tail: .7, bow: .24, retro: true, two: true },
  finned: { top: [[1, .6], [.988, .78], [.96, .86], [.7, .92], [.45, .95], [.36, .98], [.14, 1.35], [.06, 1.41], [-.1, 1.43], [-.3, 1.42], [-.4, 1.37], [-.52, 1.04], [-.6, 1.01], [-.93, 1.03], [-.985, .98], [-1, .72]], waist: [.9, .95], screen: [.355, .15], rear: [-.41, -.51], side: [.31, -.47], posts: [-.08], trim: true, roof: .74, tail: .84, bow: .05, retro: true },
  /* the minibus taxi: a sloped nose running straight into a tall screen, a row of windows to the tail */
  minibus: { top: [[1, .6], [.988, .76], [.96, .9], [.9, 1.02], [.8, 1.13], [.72, 1.215], [.47, 1.9], [.4, 2.03], [.3, 2.12], [.12, 2.22], [-.12, 2.285], [-.5, 2.3], [-.86, 2.275], [-.96, 2.19], [-1, 1.98]], waist: [1.12, 1.15], screen: [.715, .455], rear: [-.985, -.99], side: [.5, -.93], posts: [.17, -.14, -.44, -.71], trim: true, gate: true, roof: .86, tail: 1.02, bow: .12, taxi: true, pane: [1.3, .56, 1.62] },
  /* the police double-cab: four doors, then a tall canopy over the bed */
  policevan: { top: [[1, .74], [.985, .88], [.95, .945], [.8, 1.0], [.62, 1.04], [.5, 1.075], [.25, 1.63], [.16, 1.73], [.02, 1.765], [-.2, 1.755], [-.262, 1.72], [-.28, 1.955], [-.35, 1.985], [-.95, 1.98], [-.985, 1.95], [-1, 1.88]], waist: [1.03, 1.05], screen: [.495, .27], rear: [-.985, -.99], side: [.4, -.235], posts: [.075], trim: true, gate: true, roof: .76, tail: .9, bow: .07, canopy: -.27 },
  /* the bakkie: a cab with an open load bed behind it; `tub` is where the bed starts, and its tailgate folds down */
  bakkie: { top: [[1, .74], [.985, .9], [.94, .985], [.8, 1.035], [.6, 1.07], [.46, 1.1], [.17, 1.65], [.08, 1.74], [-.08, 1.78], [-.19, 1.765], [-.245, 1.69], [-.262, 1.1], [-.97, 1.09], [-1, 1.04]], waist: [1.02, 1.04], screen: [.455, .19], rear: [-.25, -.257], side: [.35, -.2], posts: [-.215], trim: true, roof: .74, tail: .8, tub: -.28 },
  /* the cash van: an armoured cab and a tall steel box */
  cashvan: { top: [[1, .82], [.985, 1.02], [.94, 1.11], [.8, 1.18], [.6, 1.23], [.545, 1.26], [.35, 1.87], [.26, 1.97], [.1, 2.0], [.03, 1.95], [.012, 1.08], [-1, 1.06]], waist: [1.15, 1.16], screen: [.54, .37], rear: [-.985, -.99], side: [.42, .08], posts: [.095], trim: true, gate: true, roof: .8, tail: .84, bed: .02, cargo: 2.36, bands: [[1.42, .22, 0xe0a020], [1.24, .07, 0x23282b]] },
  /* the sports coupe: a long low nose, the cabin set back and the roof falling in one line to the tail */
  sports: { top: [[1, .5], [.985, .6], [.94, .675], [.8, .765], [.6, .845], [.42, .895], [.3, .93], [-.06, 1.195], [-.16, 1.24], [-.3, 1.235], [-.5, 1.15], [-.8, .975], [-.95, .935], [-.985, .88], [-1, .76]], waist: [.82, .89], screen: [.31, -.04], rear: [-.36, -.76], side: [.23, -.52], posts: [-.25], trim: false, roof: .62, tail: .79, lip: true, two: true },
  /* a light truck: a short-nosed cab on a chassis with a box behind it; `bed` is where the cab ends and the bare frame starts */
  boxtruck: { top: [[1, .75], [.985, 1.05], [.95, 1.28], [.86, 1.44], [.8, 1.54], [.665, 2.4], [.6, 2.56], [.32, 2.6], [.275, 2.5], [.262, 1.02], [-1, 1.0]], waist: [1.5, 1.5], screen: [.79, .67], rear: [-.985, -.99], side: [.633, .3], posts: [.318], trim: true, gate: true, roof: .86, tail: .82, bed: .27, cargo: 3.1 }
};
const PERIOD_TOP=[[1,.69],[.988,.795],[.96,.85],[.72,.895],[.5,.925],[.38,.945],[.12,1.335],[.05,1.37],[-.08,1.385],[-.26,1.375],[-.35,1.33],[-.55,.975],[-.6,.96],[-.95,.935],[-.985,.89],[-1,.8]];
const styleFor=(p,shape)=>periodSaloon(p)&&shape==='saloon'?{...MODERN[shape],top:PERIOD_TOP,roof:.78,bow:.024}:MODERN[shape];
const curve = (P, f) => { for (let i = 1; i < P.length; i++) if (f >= P[i][0]) { const m = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0] || 1); }, [a, ya] = P[i - 1], [b, yb] = P[i], h = b - a, t = (f - a) / h, d = (yb - ya) / h, lim = v => d === 0 || v * d < 0 ? 0 : Math.sign(d) * Math.min(Math.abs(v), 3 * Math.abs(d)), m0 = lim(m(i - 1)), m1 = lim(m(i)), t2 = t * t, t3 = t2 * t; return ya * (2 * t3 - 3 * t2 + 1) + m0 * h * (t3 - 2 * t2 + t) + yb * (3 * t2 - 2 * t3) + m1 * h * (t3 - t2); } return P.at(-1)[1]; };

const lerp = (a, b, t) => a + (b - a) * t, sat = v => Math.max(0, Math.min(1, v)), lowOf = M => M.trim ? .28 : .2;
/* the front door: from just ahead of the first pillar to just behind the screen. The single source for the panel that swings and the hole it leaves. */
export function modernDoor(p, shape) { const M = styleFor(p,shape), hl = p.L / 2; return { z0: M.posts[0] * hl - .045, z1: M.side[0] * hl - .16, y0: lowOf(M) + .13, y1: Math.min(M.waist[0], p.belt - .12) }; }
/* the skin as loose faces: fn(corner, corner, corner, colour or null for paint, 1 or -1 for that side's front door, 2 for the boot lid or tailgate, 3 for the bonnet, else 0) */
function ringOf(p, shape) {
  const M = styleFor(p,shape), hl = p.L / 2, W2 = p.W / 2, R = p.wr + .05, low = lowOf(M);
  const width = widthOf(p), bowed = z => (z > 0 ? -1 : 1) * (M.bow ?? .15) * sat(1 - (hl - Math.abs(z)) / .5);
  return z => {
    const f = z / hl, w = width(z), yc = curve(M.top, f), waist = lerp(M.waist[1], M.waist[0], sat((f + .8) / 1.25)), belt = Math.min(waist, yc - .045), up = sat((yc - belt - .05) / .34); let yb = low + .07 * (1 - sat((hl - Math.abs(z)) / .3)) ** 2; for (const c of [p.wb / 2, -p.wb / 2]) { const d = z - c; if (Math.abs(d) < R) yb = Math.max(yb, p.wr + Math.sqrt(R * R - d * d)); } yb = Math.min(yb, belt - .16);
    const xb = w - .045, xe = lerp(w - .13, W2 * (M.canopy && z / hl < M.canopy ? .93 : M.roof || .655), up), ye = yc - lerp(.02, .055, up), L = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], A = [xb, belt], E = [xe, ye], s1 = Math.max(yb + .05, Math.min(low + .13, belt - .12)), s2 = Math.max(s1 + .02, lerp(low, belt, .52)), s3 = Math.max(s2 + .02, belt - .085), G5 = L(A, E, .07), G6 = L(A, E, .9); G5[0] += .012 * up; G6[0] += .02 * up;
    return [[w - .055, yb], [w - .012, s1], [w, s2], [w - .006, s3], A, G5, G6, E, [xe * .56, yc - .012], [0, yc]].map(([x, y]) => [x, y, z + bowed(z) * (x / W2) ** 2]);
  };
}
function skin(p, shape, fn, distant = false) {
  const M = styleFor(p,shape), hl = p.L / 2, R = p.wr + .05, door = modernDoor(p, shape), ring = ringOf(p, shape);
  const zs = new Set(distant ? [hl,-hl] : [hl, hl - .03, hl - .08, hl - .16, hl - .3, -hl, -hl + .03, -hl + .08, -hl + .18]), gz = []; for (const f of [...M.screen, ...M.rear, ...M.side, ...M.top.map(q => q[0])]) zs.add(f * hl); if(!distant){zs.add(door.z1);for (const f of M.posts) { zs.add(f * hl + .045); zs.add(f * hl - .045); gz.push(f * hl); }}
  const archSteps = distant ? 2 : 9; for (const c of [p.wb / 2, -p.wb / 2]) for (let i = 0; i <= archSteps; i++) zs.add(c - Math.cos(Math.PI * i / archSteps) * R); const Z = [...zs].filter(z => Math.abs(z) <= hl).sort((a, b) => b - a).filter((z, i, a) => !i || a[i - 1] - z > .012);
  const face = (a, b, c, d, k, s) => { fn(a, b, c, k, s); fn(a, c, d, k, s); }, flip = v => [-v[0], v[1], v[2]]; let prev = null, pz = 0;
  for (const z of Z) { const cur = ring(z); if (prev) { const m = (z + pz) / 2, f = m / hl, side = f < M.side[0] && f > M.side[1], post = gz.some(q => Math.abs(m - q) < .046), pane = f < M.screen[0] && f > M.screen[1] || f < M.rear[0] && f > M.rear[1];
      for (const [k,j] of (distant?[[0,2],[2,4],[4,5],[5,6],[6,7],[7,9]]:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9]])) { if (k > 6 && M.tub && f < M.tub && f > -.965) continue; const c = M.bed && f < M.bed && (k < 7 || f > M.rear[0]) || k === 0 && M.trim ? BLACK : k === 4 && side ? BLACK : k === 5 && side ? (post ? BLACK : GLASS) : k >= 7 && pane ? GLASS : null, a = prev[k], b = prev[j], d = cur[j], e = cur[k], s = k > 0 && k < 6 && m < door.z1 && m > door.z0 ? 1 : 0, t = M.tub && f < M.rear[0] ? 0 : k > 6 && (M.gate ? f < M.rear[0] : f < M.rear[1] && f > -.96) ? 2 : k > 6 && f > M.screen[0] && f < .94 ? 3 : 0; face(a, e, d, b, c, t || s); face(flip(a), flip(b), flip(d), flip(e), c, t || -s); } } prev = cur; pz = z; }
  for (const [z, s] of [[Z[0], 1], [Z.at(-1), -1]]) { const r = ring(z), pts = [...r, ...r.slice(0, 9).reverse().map(flip)], c = [0, (r[0][1] + r[9][1]) / 2, z]; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; s > 0 ? fn(c, a, b, null, 0) : fn(c, b, a, null, M.tub ? 2 : 0); }); }
}
const widthOf = p => z => { const hl = p.L / 2, e = sat((hl - Math.abs(z)) / (z > 0 ? .62 : .46)), t = z / hl; return p.W / 2 * (1 - (z > 0 ? .2 : .13) * (1 - Math.sqrt(1 - (1 - e) ** 2)) - .02 * t * t); };
// Mirrors are an extremal silhouette landmark, not a decorative detail. If
// omitted at distance, bounding-box alignment inflates the whole body to their
// former width. Preserve the same stem and shell; skip only the tiny mirror glass.
function mirrorFittings(p,M,box,s,distant=false){const W2=p.W/2,hl=p.L/2,tall=M.taxi||M.canopy?.1:0;
  box(.2,.03,.05,s*(W2-.01),M.waist[0]+.035,M.side[0]*hl-.2,BLACK,0,'mirror');
  box(.17,.11+tall,.09,s*(W2+.05),M.waist[0]+.085+tall/2,M.side[0]*hl-.2,tall?BLACK:null,0,'mirror');
  if(!distant)box(.13,.08+tall,.012,s*(W2+.055),M.waist[0]+.085+tall/2,M.side[0]*hl-.25,0x8f989c,0,'mirror');}
/* what sits on the skin: box(w, h, d, x, y, z, colour or null, yaw, role). Roles 'door' and 'mirror' belong to the front doors. */
function fittings(p, shape, box, put) {
  const M = styleFor(p,shape), hl = p.L / 2, W2 = p.W / 2, low = lowOf(M), R = p.wr + .05, width = widthOf(p), gz = M.posts.map(f => f * hl);
  // the face: slim lamps wrapping the corners, a dark mouth, a lamp bar at the back
  const yl = curve(M.top, .955) - .075, yt = M.tail ?? curve(M.top, -.985) - .1, wn = width(hl - .1), wt = width(-hl + .08), high = M.trim ? .1 : 0;
  if (periodSaloon(p)) periodFace(p,box,wn,wt); else if (M.retro) retroFace(p, box, wn, wt); if (put && (M.taxi || M.canopy)) { const on = surface(ringOf(p, shape), hl); (M.taxi ? taxi : policeVan)(p, on, put, modernDoor(p, shape), M.canopy); }
  for (const s of [-1, 1]) {
    if (!M.retro && !M.taxi && !M.canopy) { box(.36, .075, .1, s * (wn - .2), yl, hl - .115, BLACK, s * .42); box(.33, .026, .105, s * (wn - .195), yl + .022, hl - .105, LAMP, s * .42); box(.1, .042, .105, s * (wn - .27), yl - .017, hl - .085, LAMP, s * .42); box(.2, .1, .05, s * (wn - .2), .4 + high, hl - .075, BLACK, s * .3); box(.05, .03, .06, s * (wn - .22), .4 + high, hl - .06, LAMP);
    box(.34, .08, .07, s * (wt - .2), yt, -hl + .085, RED, -s * .34); box(.05, .05, .075, s * (wt - .24), yt, -hl + .065, 0xe3e1d2, -s * .34);
    }
    mirrorFittings(p,M,box,s); /* Articulated panel already meets the shared skin when closed. Do not float a second black shut line at the nominal maximum width. */ for (const q of M.bed || M.two ? [gz[0] + .1] : [gz[0] + .1, gz[0] - .7]) box(.02, .024, .17, s * (W2 + .004), M.waist[0] - .13, q, null, 0, q > gz[0] ? 'door' : '');
    if (M.rack) box(.035, .035, hl * .95, s * W2 * .62, curve(M.top, -.35) - .015, -.36 * hl, BLACK);
  }
  if (M.bed) { const a = M.bed * hl - .12, b = -hl + .04, m = (a + b) / 2, h = M.cargo - 1.06; box(p.W + .04, h, a - b, 0, 1.06 + h / 2, m, 0xe9e7df); for (const s of [-1, 1]) { box(.03, .1, a - b + .02, s * (W2 + .015), 1.1, m, 0x8d9294); box(.03, .08, a - b + .02, s * (W2 + .015), M.cargo - .05, m, 0x8d9294); box(.05, .42, p.wb - 1.3, s * (W2 - .06), .72, 0, 0x8d9294); for (const q of [a, b]) box(.06, h, .06, s * (W2 + .01), 1.06 + h / 2, q, 0x8d9294); box(.05, h - .2, .03, s * .05, 1.06 + h / 2, b - .015, 0x6d7274); } }
  if (M.lip) { box(W2 * 1.5, .028, .13, 0, .955, -hl * .975, null); for (const s of [-1, 1]) { box(.3, .1, .05, s * W2 * .5, low + .13, -hl + .02, BLACK); box(.012, .1, .34, s * (W2 - .004), .52, -.36 * hl, BLACK); } }
  if (M.pane) box(M.pane[0], M.pane[1], .02, 0, M.pane[2], -hl - .004, GLASS);
  if (M.tub) { const a = M.tub * hl, b = -hl + .1, m = (a + b) / 2, q = 0x2a2c2c; box(p.W - .3, .04, a - b, 0, .62, m, q); for (const s of [-1, 1]) { box(.03, .46, a - b, s * (W2 - .16), .84, m, q); box(.09, .04, a - b + .1, s * (W2 - .13), 1.09, m, BLACK); } box(p.W - .3, .48, .03, 0, .85, a, q); box(p.W - .24, .46, .03, 0, .86, -hl + .06, q); for (let i = -3; i <= 3; i++) box(.03, .016, a - b, i * .2, .648, m, 0x3a3d3d); }
  if (M.bands) { const d = modernDoor(p, shape), e = hl * .72; for (const [y, h, c] of M.bands) for (const s of [-1, 1]) for (const [a, b, role] of M.bed ? [[-hl + .06, M.bed * hl - .14, '']] : [[d.z1, e, ''], [d.z0, d.z1, 'door'], [-hl + .3, d.z0, '']]) box(.016, h, b - a - .008, s * (W2 + (M.bed ? .024 : 0)), y, (a + b) / 2, c, 0, role); }
  if (p.livery) { const d = modernDoor(p, shape), e = hl * .72; for (const s of [-1, 1]) for (const [a, b, role] of [[d.z1, e, ''], [d.z0, d.z1, 'door'], [-e, d.z0, '']]) { box(.018, .2, b - a - .008, s * (W2 - .001), .7, (a + b) / 2, 0x17407f, 0, role); box(.018, .045, b - a - .008, s * W2, .825, (a + b) / 2, 0xe7b62a, 0, role); }
    const y = curve(M.top, -.1); box(1.05, .05, .24, 0, y + .02, -.1 * hl, 0x1b1d1f); for (const s of [-1, 1]) box(.42, .11, .2, s * .27, y + .09, -.1 * hl, 0x2a57c4); }
  if (M.taxi || M.canopy) { const z = surface(ringOf(p, shape), hl); for (const s of [1, -1]) box(.46, .11, .014, 0, s > 0 ? .56 : .74, s > 0 ? z.nose(0, .56) + .06 : z.tail(0, .74) - .03, 0xe3e1d2); if (M.canopy) { const y = curve(M.top, .02); box(1.15, .05, .24, 0, y + .03, .02 * hl, 0x1b1d1f); for (const s of [-1, 1]) box(.46, .11, .2, s * .3, y + .1, .02 * hl, 0x2a57c4); } return; }
  if (M.retro) return;
  box(W2 * .98, .1 + high * .6, .05, 0, yl - .17, hl - .022, BLACK); box(W2 * 1.25, .075, .05, 0, low + .15, hl - .03, BLACK); box(W2 * 1.04, .1, .05, 0, low + .1, -hl + .015, BLACK); box(W2 * 1.0, .018, .03, 0, yt + .02, -hl + .01, RED); for (const s of [1, -1]) box(.46, .11, .014, 0, s > 0 ? yl - .28 : yt - .17, s * (hl + .008), 0xe3e1d2);
}
/* black grille between four round lamps, bright-edged bumpers that wrap the corners, a rubbing strip along each side */
function retroFace(p, box, wn, wt) {
  const hl = p.L / 2, W2 = p.W / 2, CH = 0xb9bdbb, d = modernDoor(p, 'saloon'), R = p.wr + .06;
  box(wn * 1.62, .175, .05, 0, .665, hl - .035, BLACK); for (const s of [-1, 1]) { box(.085, .15, .035, s * .055, .67, hl + .005, CH); box(.055, .12, .04, s * .055, .67, hl + .008, BLACK); for (const x of [.235, .4]) { box(.165, .165, .05, s * (wn - x), .665, hl - .012, CH, 0, 'round'); box(.14, .14, .06, s * (wn - x), .665, hl - .01, LAMP, 0, 'round'); } box(.17, .05, .05, s * (wn - .2), .505, hl - .03, 0xe08a24, s * .3); }
  for (const [e, w] of [[1, wn], [-1, wt]]) { box(w * 1.86, .13, .12, 0, .405, e * (hl - .01), BLACK); box(w * 1.86, .022, .126, 0, .455, e * (hl - .01), CH); for (const s of [-1, 1]) { const x = widthOf(p)(e * (hl - .27)) + .012; box(.06, .13, .4, s * x, .405, e * (hl - .25), BLACK, -s * e * .2); box(.064, .022, .4, s * x, .455, e * (hl - .25), CH, -s * e * .2); } }
  for (const s of [-1, 1]) { box(.32, .15, .05, s * (wt - .2), .7, -hl + .012, RED, -s * .1); box(.1, .15, .052, s * (wt - .06), .7, -hl + .035, 0xe08a24, -s * .5); box(.06, .06, .056, s * (wt - .31), .7, -hl + .008, 0xe3e1d2);
    for (const [a, b, role] of [[d.z1, p.wb / 2 - R, ''], [d.z0, d.z1, 'door'], [-p.wb / 2 + R, d.z0, '']]) if (b - a > .05) box(.016, .045, b - a - .01, s * (W2 + .002), .56, (a + b) / 2, BLACK, 0, role); }
  box(.46, .11, .014, 0, .4, hl + .056, 0xe3e1d2); box(.5, .12, .014, 0, .69, -hl - .008, 0xe3e1d2);
}
// Four large separate round optical assemblies, dark slatted single grille, low bumper
// and compartmented rear lamps. Original design, no manufacturer emblem or kidney badge.
function periodFace(p,box,wn,wt){
 const hl=p.L/2,W2=p.W/2,CH=0xb4b9b9,d=modernDoor(p,'saloon'),R=p.wr+.06;
 box(wn*1.92,.235,.07,0,.682,hl-.025,BLACK);
 for(const x of [-.185,0,.185])for(let j=0;j<5;j++)box(.164,.013,.037,x,.602+j*.037,hl+.023,0x3c4348);
 box(.038,.195,.05,0,.681,hl+.015,0x70787c);
 for(const s of [-1,1])for(const [x,r] of [[W2*.69,.096],[W2*.405,.084]]){box(r*2.22,r*2.22,.054,s*x,.686,hl+.001,0x14181b,0,'round');box(r*2.04,r*2.04,.045,s*x,.686,hl+.024,CH,0,'round');box(r*1.79,r*1.79,.035,s*x,.686,hl+.047,LAMP,0,'round');}
 for(const [e,w] of [[1,wn],[-1,wt]]){box(w*1.89,.13,.11,0,.443,e*(hl+.008),BLACK);box(w*1.84,.022,.118,0,.493,e*(hl+.008),CH);for(const s of [-1,1]){const x=widthOf(p)(e*(hl-.23))+.007;box(.055,.13,.36,s*x,.443,e*(hl-.22),BLACK,-s*e*.16);box(.06,.021,.36,s*x,.493,e*(hl-.22),CH,-s*e*.16);}}
 box(wn*1.66,.115,.075,0,.313,hl-.035,null);box(wn*1.22,.042,.075,0,.305,hl-.018,0x22272a);
 for(const s of [-1,1]){box(.17,.064,.06,s*(wn-.15),.435,hl+.035,0xe08a24,s*.15);box(.12,.043,.058,s*(wn-.15),.323,hl+.006,BLACK);box(.065,.026,.063,s*(wn-.15),.324,hl+.01,0xc3ccd1);
  box(.405,.157,.045,s*(wt-.222),.702,-hl+.005,BLACK,-s*.08);
  for(const [x,y,w,h,c] of [[.13,.724,.16,.088,RED],[.292,.724,.15,.088,0xe08a24],[.13,.663,.16,.032,0x9d171c],[.292,.663,.15,.032,0xd3d6cb]])box(w,h,.052,s*(wt-x),y,-hl-.011,c,-s*.08);
  for(const [a,b,role] of [[d.z1,p.wb/2-R,''],[d.z0,d.z1,'door'],[-p.wb/2+R,d.z0,'']])if(b-a>.05){box(.017,.055,b-a-.018,s*(W2+.002),.562,(a+b)/2,BLACK,0,role);box(.019,.009,b-a-.018,s*(W2+.003),.582,(a+b)/2,CH,0,role);}}
 box(.46,.11,.014,0,.42,hl+.078,0xe3e1d2);box(.5,.12,.014,0,.69,-hl-.018,0xe3e1d2);
}
/* the driven car: the same skin split into body, doors and glass, each with its own normals already smoothed across the joins */
export function modernSkin(p, shape) {
  const pos = [], tag = []; skin(p, shape, (a, b, c, k, s) => { pos.push(...a, ...b, ...c); tag.push((k == null ? 'paint' : k === GLASS ? 'glass' : 'black') + s); });
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g = toCreasedNormals(g, .62); const P = g.attributes.position.array, N = g.attributes.normal.array, out = {};
  tag.forEach((t, i) => { const o = out[t] ||= { p: [], n: [] }; for (let j = i * 9; j < i * 9 + 9; j++) { o.p.push(P[j]); o.n.push(N[j]); } });
  const geo = t => { const o = out[t] || { p: [], n: [] }, b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(o.p.length / 3 * 2), 2)); return b; };
  const at = f => [curve(styleFor(p,shape).top, f) - .03, f * p.L / 2];
  const M = styleFor(p,shape), on = M.taxi || M.canopy ? surface(ringOf(p, shape), p.L / 2) : null;
  return { plates: periodSaloon(p)?[[.42,p.L/2+.075],[.69,-p.L/2-.055]]:on && [[.56, on.nose(0, .56) + .066], [.74, on.tail(0, .74) - .036]], paint: s => geo('paint' + s), glass: s => geo('glass' + s), black: s => geo('black' + s), fittings: (box, put) => fittings(p, shape, box, put), boot: MODERN[shape].tub ? [.56, -p.L / 2 + .02] : at(MODERN[shape].rear[MODERN[shape].gate ? 0 : 1]), hood: at(MODERN[shape].screen[0]) };
}
/* four wheels as plain geometry: tyre, dark dish, spokes and a rim edge */
export function trafficWheels(p, put, spokes) {
  for (const s of [-1, 1]) for (const z of [p.wb / 2, -p.wb / 2]) { const x = s * (p.W / 2 - .125), r = p.wr; if(periodSaloon(p)){for(const part of periodWheelParts(r,s,false))put(part.g.translate(s*p.track/2,r,z),part.color);continue;} put(new THREE.CylinderGeometry(r, r, .22, 18).rotateZ(Math.PI / 2).translate(x, r, z), 0x121314); put(new THREE.CylinderGeometry(r * .72, r * .72, .012, 18).rotateZ(Math.PI / 2).translate(x + s * .108, r, z), 0x1d2023);
    for (let i = 0; i < spokes; i++) put(new THREE.BoxGeometry(.016, r * .7, .26 / spokes).translate(0, r * .36, 0).rotateX(i / spokes * Math.PI * 2).translate(x + s * .116, r, z), ALLOY); put(new THREE.TorusGeometry(r * .71, .013, 4, 18).rotateY(Math.PI / 2).translate(x + s * .112, r, z), ALLOY); }
}
/* the light one-piece car for traffic */
export function modernGeometry(p, shape, distant = false) {
  const M = styleFor(p,shape), W2 = p.W / 2, low = lowOf(M), parts = [], tri = [], ink = [];
  const put = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, c = new THREE.Color(hex ?? 0xffffff), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('paintMask', new THREE.BufferAttribute(new Float32Array(n).fill(hex == null ? 1 : 0), 1)); parts.push(g); };
  const box = (w, h, d, x, y, z, c, ry = 0, role = '') => put((role === 'round' ? new THREE.CylinderGeometry(w / 2, w / 2, d, periodSaloon(p)?10:14).rotateX(Math.PI / 2) : role==='mirror'&&!distant&&h>.08&&d>.05?new RoundedBoxGeometry(w,h,d,1,Math.min(.026,d*.3,h*.28)):new THREE.BoxGeometry(w, h, d)).rotateY(ry).translate(x, y, z), c); skin(p, shape, (a, b, c, k) => { tri.push(...a, ...b, ...c); ink.push(k); }, distant);
  { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g = toCreasedNormals(g, .62); const n = ink.length * 3, col = new Float32Array(n * 3), mask = new Float32Array(n), c = new THREE.Color(); ink.forEach((k, i) => { c.set(k ?? 0xffffff); for (let j = 0; j < 3; j++) { c.toArray(col, (i * 3 + j) * 3); mask[i * 3 + j] = k == null ? 1 : 0; } }); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('paintMask', new THREE.BufferAttribute(mask, 1)); parts.push(g); }
  // Same wheel centres, radii and material colours at every distance; only
  // remove the spokes/details that are sub-pixel at the distant tier.
  if (distant) for (const s of [-1, 1]) for (const z of [p.wb / 2, -p.wb / 2]) {
    const x = s * (periodSaloon(p) ? p.track / 2 : p.W / 2 - .125), r = p.wr;
    put(new THREE.CylinderGeometry(r, r, .22, 8).rotateZ(Math.PI / 2).translate(x, r, z), 0x121314);
    put(new THREE.CircleGeometry(r * .71,8).rotateY(s*Math.PI/2).translate(x+s*.125,r,z), ALLOY);
  } else trafficWheels(p, put, 5);
  if(distant){
    // At long range, retain the signature roof, lamps, cargo and major livery
    // blocks, not every screw, spoke and grille slat. Near geometry is unchanged.
    const hl=p.L/2,L=curve(M.top,.955)-.075,T=M.tail??curve(M.top,-.985)-.1;
    for(const d of [-1,1]){
      mirrorFittings(p,M,box,d,true);
      const x=p.W*.34;
      box(.25,.1,.04,d*x,L,hl-.065,LAMP);
      box(M.taxi?.12:.25,M.taxi?.35:.1,.04,d*x,T,-hl+.065,RED);
      if(M.taxi||M.canopy)box(.025,.09,p.L*.78,d*(W2-.025),.9,0,M.taxi?0xe7b62a:0x17407f);
      if(M.taxi)box(.025,.06,p.L*.39,d*(W2-.025),.79,0,0x2a6b45);
      if(p.livery)box(.025,.18,p.L*.7,d*(W2-.025),.72,0,0x17407f);
    }
    // An open pickup cargo bed is not a sub-pixel fitting. The shared
    // skin intentionally omits its upper faces, so the distant tier must
    // retain its real floor, sides and tailgate just like the near tier.
    // Skip only small liner ribs and rail trim.
    if(M.tub){const a=M.tub*hl,b=-hl+.1,m=(a+b)/2,q=0x2a2c2c;box(p.W-.3,.04,a-b,0,.62,m,q);for(const s of [-1,1])box(.03,.46,a-b,s*(W2-.16),.84,m,q);box(p.W-.3,.48,.03,0,.85,a,q);box(p.W-.24,.46,.03,0,.86,-hl+.06,q);}
    if(M.bed){const a=M.bed*hl-.12,b=-hl+.04,h=M.cargo-1.06;box(p.W+.04,h,a-b,0,1.06+h/2,(a+b)/2,0xe9e7df);}
    if(M.canopy||p.livery)box(1.05,.1,.24,0,curve(M.top,.02)+.07,0,0x2a57c4);
    if(M.rack)for(const d of [-1,1])box(.035,.035,hl*.95,d*W2*.62,curve(M.top,-.35)-.015,-.36*hl,BLACK);
  }else fittings(p, shape, box, (t, hex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); put(g, hex); });
  box(p.W - .36, .42, p.L - .5, 0, low + .27, 0, 0x101112); const g = mergeGeometries(parts); g.computeBoundingSphere(); return g;
}
