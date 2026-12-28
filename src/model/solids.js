// n0ise modeling kit, layer 5c: the bigger tools. Pure mesh functions, no DOM, wired into the language in eval.js.
//   letters lettering     3D text from a built-in stroke font, one watertight solid per glyph
//   svgSolid              any SVG path (holes included) given depth
//   hull                  convex hull of points or solids
//   field tools           blend (smooth union/cut), blob (metaballs), remesh, offset: solids go through a distance field and come back as one closed skin
//   thread knurl          screw threads and grips
//   rbox superquad surface heightfield deform     shapes from numbers and functions
//   scatterOn wire        copies on a surface, struts along edges
//   relax decimate        smooth without shrinking, fewer triangles with the same silhouette
import { triCount, vtx, sub, add, mul, dot, cross, norm, len, dist, lerp, bbox, cleanSoup, orient, mergeMeshes, transformMesh, triNormal, analyze } from './geom.js';
import { gridMesh, ear } from './shapes.js';
import { sharpEdges } from './select.js';
import { svgPoints } from './inserts.js';
import { rng, LibError } from './lib.js';
import { detailedGlyphLoops } from './letter-detail.js';

const TAU = Math.PI * 2, soupOf = () => ({ p: [], m: [] }), tri = (s, a, b, c, m = 0) => { s.p.push(...a, ...b, ...c); s.m.push(m); };

// ---- flat outlines with holes ----
const signed = L => { let a = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const within = (L, x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// loops (even-odd) -> [{outer, holes}] with outer counter-clockwise and holes clockwise
export function nest(loops) {
  const Ls = loops.filter(l => l.length > 2 && Math.abs(signed(l)) > 1e-12), depth = Ls.map((l, i) => Ls.reduce((n, o, j) => n + (i !== j && within(o, (l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2) ? 1 : 0), 0)), out = [];
  Ls.forEach((l, i) => { if (depth[i] % 2 === 0) out.push({ i, outer: signed(l) > 0 ? l : l.slice().reverse(), holes: [] }); });
  Ls.forEach((l, i) => { if (depth[i] % 2) { const o = out.filter(r => depth[r.i] === depth[i] - 1 && within(r.outer, l[0][0], l[0][1]))[0]; if (o) o.holes.push(signed(l) < 0 ? l : l.slice().reverse()); } });
  return out;
}
// one outline with its holes joined to it by a hairline bridge, ready for ear clipping
function bridged({ outer, holes }) {
  let P = outer.slice();
  for (const h of holes.slice().sort((a, b) => Math.max(...b.map(p => p[0])) - Math.max(...a.map(p => p[0])))) {
    let hi = 0; h.forEach((p, i) => { if (p[0] > h[hi][0]) hi = i; }); const H = h[hi];
    const crosses = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return d1 * d2 < -1e-18 && d3 * d4 < -1e-18; };
    const order = P.map((p, i) => i).sort((a, b) => Math.hypot(P[a][0] - H[0], P[a][1] - H[1]) - Math.hypot(P[b][0] - H[0], P[b][1] - H[1]));
    const all = [P, h], ok = i => { for (const L of all) for (let k = 0; k < L.length; k++) if (crosses(H, P[i], L[k], L[(k + 1) % L.length])) return false; const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], cr = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
      return cr(a, b, c) >= 0 ? cr(a, b, H) >= -1e-15 && cr(b, c, H) >= -1e-15 : !(cr(a, b, H) < 0 && cr(b, c, H) < 0); };   /* the bridge must leave the corner through the inside */
    const at = order.find(ok) ?? order[0]; P = [...P.slice(0, at + 1), ...h.slice(hi), ...h.slice(0, hi + 1), ...P.slice(at)];
  }
  return P;
}
// outlines in X/Y given a thickness along Z, centred on z = 0
export function extrudeLoops(loops, depth) {
  const s = soupOf(), z = depth / 2, f = (p, k) => [p[0], p[1], k];
  for (const r of nest(loops)) {
    const P = bridged(r); for (const [a, b, c] of ear(P)) { tri(s, f(P[a], z), f(P[b], z), f(P[c], z)); tri(s, f(P[a], -z), f(P[c], -z), f(P[b], -z)); }
    for (const L of [r.outer, ...r.holes]) L.forEach((p, i) => { const q = L[(i + 1) % L.length]; tri(s, f(p, -z), f(q, -z), f(q, z)); tri(s, f(p, -z), f(q, z), f(p, z)); });
  }
  if (!s.m.length) throw new LibError('that outline has no area.', 'Close the path with Z and give it at least three points.');
  return orient(cleanSoup(s));
}
export function svgSolid(d, size, depth) {
  const subs = String(d).split(/(?=[Mm])/).filter(x => /[0-9]/.test(x)); if (subs.length > 200) throw new LibError('svg_solid(): that path has too many pieces.', 'Split it into several shapes.');
  if (subs.slice(1).some(x => x[0] === 'm')) throw new LibError('svg_solid(): use absolute M commands between pieces.', 'Replace the lower-case m with M and absolute numbers.');
  const loops = subs.map(x => svgPoints(x, null)).filter(l => l && l.length > 2).map(l => { const o = []; for (const p of l) if (!o.length || Math.hypot(p[0] - o.at(-1)[0], p[1] - o.at(-1)[1]) > 1e-9) o.push([p[0], p[1]]); if (o.length > 1 && Math.hypot(o[0][0] - o.at(-1)[0], o[0][1] - o.at(-1)[1]) < 1e-9) o.pop(); return o; });
  if (!loops.length) throw new LibError('svg_solid(): there is no closed shape in that path.', 'Give path data such as "M0 0 L10 0 L10 10 Z".');
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const l of loops) for (const [x, y] of l) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = size / Math.max(x1 - x0, y1 - y0); return extrudeLoops(loops.map(l => l.map(([x, y]) => [(x - (x0 + x1) / 2) * k, -(y - (y0 + y1) / 2) * k])), depth);
}

// ---- lettering: strokes on a 4 x 6 grid (baseline 0, x-height 4, capitals 6, descenders to -2). Curves are quadratic: "x y" points, "~x y x y" a curve ----
const FONT = {
  A: '0 0 2 6 4 0|.7 2 3.3 2', B: '0 0 0 6 2.2 6~3.7 6 3.7 4.6~3.7 3.2 2.2 3.2 0 3.2|2.2 3.2~4 3.2 4 1.6~4 0 2.2 0 0 0', C: '4 4.8~3.500 6 2 6~0 6 0 3~0 0 2 0~3.500 0 4 1.2', D: '0 0 0 6 1.700 6~4 6 4 3~4 0 1.700 0 0 0', E: '3.700 6 0 6 0 0 3.700 0|0 3.1 3 3.1', F: '3.700 6 0 6 0 0|0 3.1 3 3.1',
  G: '3.900 4.900~3.400 6 2 6~0 6 0 3~0 0 2 0~4 0 4 2.700 2.300 2.700', H: '0 0 0 6|4 0 4 6|0 3.1 4 3.1', I: '1 0 1 6', J: '3 6 3 1.800~3 0 1.500 0~0 0 0 1.500', K: '0 0 0 6|3.900 6 0 2.300|1.400 3.600 4 0', L: '0 6 0 0 3.500 0', M: '0 0 0 6 2.500 2 5 6 5 0', N: '0 0 0 6 4 0 4 6',
  O: '2 6~4.200 6 4.200 3~4.200 0 2 0~-.200 0 -.200 3~-.200 6 2 6', P: '0 0 0 6 2.200 6~4 6 4 4.300~4 2.600 2.200 2.600 0 2.600', Q: '2 6~4.200 6 4.200 3~4.200 0 2 0~-.200 0 -.200 3~-.200 6 2 6|2.500 1.500 4.200 -.400', R: '0 0 0 6 2.200 6~4 6 4 4.400~4 2.800 2.200 2.800 0 2.800|2.200 2.800 4 0',
  S: '3.800 4.900~3.300 6 1.900 6~.100 6 .100 4.600~.100 3.400 2 3.100~4 2.800 4 1.500~4 0 2 0~.400 0 0 1.200', T: '2 0 2 6|0 6 4 6', U: '0 6 0 2~0 0 2 0~4 0 4 2 4 6', V: '0 6 2 0 4 6', W: '0 6 1.400 0 2.700 4.600 4 0 5.400 6', X: '0 0 4 6|0 6 4 0', Y: '0 6 2 2.900 4 6|2 2.900 2 0', Z: '0 6 4 6 0 0 4 0',
  a: '3 4 3 0|3 2~3 4 1.500 4~0 4 0 2~0 0 1.500 0~3 0 3 2', b: '0 6 0 0|0 2~0 4 1.600 4~3.200 4 3.200 2~3.200 0 1.600 0~0 0 0 2', c: '3 3.200~2.600 4 1.600 4~0 4 0 2~0 0 1.600 0~2.600 0 3 .800', d: '3.200 6 3.200 0|3.200 2~3.200 4 1.600 4~0 4 0 2~0 0 1.600 0~3.200 0 3.200 2',
  e: '0 2.100 3.200 2.100~3.200 4 1.600 4~0 4 0 2~0 0 1.700 0~2.700 0 3.100 .900', f: '2.200 5.900~.800 6.300 .800 4.600 .800 0|0 3.900 2 3.900', g: '3.200 4 3.200 -.300~3.200 -2 1.600 -2~.600 -2 .200 -1.300|3.200 2~3.200 4 1.600 4~0 4 0 2~0 0 1.600 0~3.200 0 3.200 2', h: '0 6 0 0|0 2.300~0 4 1.600 4~3 4 3 2.400 3 0',
  i: '.500 0 .500 4|.500 5.600 .500 5.650', j: '1 4 1 -.700~1 -2 -.200 -1.900|1 5.600 1 5.650', k: '0 6 0 0|2.900 4 0 1.500|1.100 2.400 3.100 0', l: '.500 6 .500 0', m: '0 4 0 0|0 2.400~0 4 1.300 4~2.500 4 2.500 2.500 2.500 0|2.500 2.400~2.500 4 3.800 4~5 4 5 2.500 5 0', n: '0 4 0 0|0 2.300~0 4 1.600 4~3 4 3 2.400 3 0',
  o: '1.600 4~3.300 4 3.300 2~3.300 0 1.600 0~-.100 0 -.100 2~-.100 4 1.600 4', p: '0 4 0 -2|0 2~0 4 1.600 4~3.200 4 3.200 2~3.200 0 1.600 0~0 0 0 2', q: '3.200 4 3.200 -2|3.200 2~3.200 4 1.600 4~0 4 0 2~0 0 1.600 0~3.200 0 3.200 2', r: '0 4 0 0|0 2.300~.200 4 2 3.900',
  s: '2.700 3.300~2.300 4 1.400 4~.100 4 .100 3.100~.100 2.300 1.400 2.100~2.900 1.900 2.900 1~2.900 0 1.500 0~.400 0 0 .800', t: '.900 5.400 .900 1.300~.900 -.200 2.300 .100|0 4 2.200 4', u: '0 4 0 1.600~0 0 1.500 0~3 0 3 1.800|3 4 3 0', v: '0 4 1.500 0 3 4', w: '0 4 1.100 0 2.200 3.200 3.300 0 4.400 4', x: '0 0 3 4|0 4 3 0', y: '0 4 1.600 .200|3.200 4 1.200 -1.200~.900 -2 0 -1.900', z: '0 4 2.900 4 0 0 2.900 0',
  0: '2 6~4 6 4 3~4 0 2 0~0 0 0 3~0 6 2 6', 1: '.300 4.800 1.700 6 1.700 0', 2: '.100 4.500~.200 6 2 6~3.800 6 3.800 4.400~3.800 3.200 2.400 2.100 0 0 4 0', 3: '.200 5~.700 6 2 6~3.700 6 3.700 4.600~3.700 3.200 1.700 3.200|1.700 3.200~4 3.200 4 1.600~4 0 2 0~.500 0 0 1.100', 4: '3 0 3 6 0 1.600 4 1.600', 5: '3.600 6 .600 6 .300 3.300~1 3.900 2 3.900~4 3.900 4 2~4 0 2 0~.600 0 0 1', 6: '3.500 5.400~2.900 6 2.200 6~0 6 0 2.300~0 0 2 0~4 0 4 1.900~4 3.700 2.100 3.700~.500 3.700 0 2.300', 7: '0 6 4 6 1.400 0', 8: '2 3.200~.300 3.200 .300 4.600~.300 6 2 6~3.700 6 3.700 4.600~3.700 3.200 2 3.200~4 3.200 4 1.600~4 0 2 0~0 0 0 1.600~0 3.200 2 3.200', 9: '.500 .600~1.100 0 1.800 0~4 0 4 3.700~4 6 2 6~0 6 0 4.100~0 2.300 1.900 2.300~3.500 2.300 4 3.700',
  '.': '.400 0 .400 .050', ',': '.600 .200 .200 -.900', ':': '.400 0 .400 .050|.400 3 .400 3.050', ';': '.600 .200 .200 -.900|.600 3 .600 3.050', '!': '.400 6 .400 1.700|.400 0 .400 .050', '?': '0 4.700~.200 6 1.700 6~3.400 6 3.400 4.600~3.400 3.400 1.700 2.800 1.700 1.700|1.700 0 1.700 .050', '-': '0 2.600 2.400 2.600', '+': '0 2.800 3.200 2.800|1.600 1.200 1.600 4.400', '=': '0 2 3 2|0 3.700 3 3.700', '/': '0 -.500 2.400 6.300', '\\': '0 6.300 2.400 -.500', '_': '0 -.800 3.600 -.800',
  "'": '.300 6 .300 4.600', '"': '.300 6 .300 4.600|1.500 6 1.500 4.600', '(': '1.300 6.600~-.700 2.900 1.300 -.900', ')': '0 6.600~2 2.900 0 -.900', '[': '1.300 6.600 0 6.600 0 -.900 1.300 -.900', ']': '0 6.600 1.300 6.600 1.300 -.900 0 -.900', '<': '2.800 4.700 0 2.700 2.800 .700', '>': '0 4.700 2.800 2.700 0 .700', '#': '1 0 1.700 6|2.700 0 3.400 6|0 2 4 2|.400 4 4.400 4', '*': '1.500 6 1.500 3|.200 5.300 2.800 3.700|2.800 5.300 .200 3.700', '&': '4 0 .900 4.200~.300 6 1.700 6~3 6 2.700 4.700~2.400 3.700 .900 3~-.500 1.800 .400 .700~2 -.900 3.500 1.300 4 2.500', '%': '.300 0 3.900 6|1 6~2 6 2 5~2 4 1 4~0 4 0 5~0 6 1 6|3.200 2~4.200 2 4.200 1~4.200 0 3.200 0~2.200 0 2.200 1~2.200 2 3.200 2', '@': '3.300 2~3.300 4 2.200 4~1 4 1 2.500~1 1.200 2.100 1.200~3.300 1.200 3.300 2.500|3.300 2.500~3.300 1 4.200 1.300~5 1.600 5 3~5 6 2.500 6~-.300 6 -.300 2.500~-.300 -1 3 -.900', '$': '3.800 4.700~3.300 5.600 1.900 5.600~.100 5.600 .100 4.400~.100 3.300 2 3~4 2.700 4 1.600~4 .400 2 .400~.400 .400 0 1.400|2 6.600 2 -.600', '·': '.400 2.700 .400 2.750', '°': '.900 6.200~1.800 6.200 1.800 5.300~1.800 4.400 .900 4.400~0 4.400 0 5.300~0 6.200 .900 6.200'
};
export const GLYPHS = Object.keys(FONT).join('');
const strokesOf = ch => (FONT[ch] || '').split('|').filter(Boolean).map(st => { const pts = []; st.split('~').forEach((part, i) => { const n = part.trim().split(/\s+/).map(Number); let k = 0; if (i) { const a = pts.at(-1), b = [n[0], n[1]], c = [n[2], n[3]]; for (let q = 1; q <= 9; q++) { const t = q / 9, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } k = 4; } for (; k < n.length; k += 2) pts.push([n[k], n[k + 1]]); }); return pts; });
const OUTLINES = new Map();
// a glyph's outline at a weight: distance to its strokes, contoured. Cached, so a long line of text costs little
function glyphLoops(ch, w, square) {
  const key = ch + w.toFixed(3) + square; if (OUTLINES.has(key)) return OUTLINES.get(key);
  const st = strokesOf(ch), r = w / 2, c = Math.min(0.16, Math.max(0.07, r / 3)), all = st.flat(), x0 = Math.min(...all.map(p => p[0])) - r - 2.37 * c, x1 = Math.max(...all.map(p => p[0])) + r + 2 * c, y0 = Math.min(...all.map(p => p[1])) - r - 2.61 * c, y1 = Math.max(...all.map(p => p[1])) + r + 2 * c, W = Math.ceil((x1 - x0) / c) + 1, H = Math.ceil((y1 - y0) / c) + 1, F = new Float64Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + i * c, y = y0 + j * c; let d = Infinity; for (const s of st) for (let k = 0; k < s.length - 1; k++) { const a = s[k], b = s[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0, ex = x - a[0] - dx * t, ey = y - a[1] - dy * t; d = Math.min(d, square ? Math.max(Math.abs(ex), Math.abs(ey)) : Math.hypot(ex, ey)); } F[j * W + i] = d - r || 1e-9; }
  const loops = contour(F, W, H).map(l => thin(l.map(([x, y]) => [x0 + x * c, y0 + y * c]), 0.012)); OUTLINES.set(key, loops); if (OUTLINES.size > 400) OUTLINES.delete(OUTLINES.keys().next().value); return loops;
}
// marching squares: closed loops around the negative area
function contour(F, W, H) {
  const next = new Map(), pt = new Map(), at = (i, j) => F[j * W + i], id = (i, j, v) => (j * W + i) * 2 + v;   // v: 0 = the edge to the right, 1 = the edge upward
  const cutH = (i, j) => { const k = id(i, j, 0); if (!pt.has(k)) { const a = at(i, j), b = at(i + 1, j); pt.set(k, [i + a / (a - b), j]); } return k; }, cutV = (i, j) => { const k = id(i, j, 1); if (!pt.has(k)) { const a = at(i, j), b = at(i, j + 1); pt.set(k, [i, j + a / (a - b)]); } return k; };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = at(i, j) < 0, b = at(i + 1, j) < 0, c = at(i + 1, j + 1) < 0, d = at(i, j + 1) < 0; if (a === b && b === c && c === d) continue; const B = () => cutH(i, j), R = () => cutV(i + 1, j), T = () => cutH(i, j + 1), L = () => cutV(i, j), link = (f, t) => next.set(f, t);
    const code = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0); switch (code) { case 1: link(B(), L()); break; case 2: link(R(), B()); break; case 3: link(R(), L()); break; case 4: link(T(), R()); break; case 5: link(B(), L()); link(T(), R()); break; case 6: link(T(), B()); break; case 7: link(T(), L()); break; case 8: link(L(), T()); break; case 9: link(B(), T()); break; case 10: link(R(), B()); link(L(), T()); break; case 11: link(R(), T()); break; case 12: link(L(), R()); break; case 13: link(B(), R()); break; case 14: link(L(), B()); break; }
  }
  const out = []; while (next.size) { const s = next.keys().next().value, l = []; let k = s; while (next.has(k)) { l.push(pt.get(k)); const n = next.get(k); next.delete(k); k = n; } if (l.length > 2) out.push(l); } return out;
}
function thin(l, eps) {   // drop points that sit on the line between their neighbours
  const keep = (a, b) => { let m = 0, mi = -1; const A = l[a], B = l[b % l.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; for (let i = a + 1; i < b; i++) { const d = Math.abs(dx * (A[1] - l[i][1]) - (A[0] - l[i][0]) * dy) / L; if (d > m) { m = d; mi = i; } } return m > eps ? [...keep(a, mi), mi, ...keep(mi, b)] : []; };
  let far = 0, fd = 0; l.forEach((p, i) => { const d = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (d > fd) { fd = d; far = i; } }); const ids = [0, ...keep(0, far), far, ...keep(far, l.length)]; return ids.length > 2 ? ids.map(i => l[i]) : l;
}
export function lettering(text, size, depth, o = {}) {
  const w = Math.max(0.25, Math.min(1.9, (o.weight ?? 0.16) * 6)), k = size / 6, gap = 0.75 + (o.tracking || 0) * 6, lead = 8.6 * (o.leading || 1), lines = String(text).split('\n'), s = [], wide = [];
  const quality=o.quality??1,maxTris=o.maxTris??400000;let estimated=0;
  if(!Number.isInteger(quality)||quality<1||quality>4)throw new LibError('text3d(): quality must be 1–4.');
  if (!String(text).trim()) throw new LibError('text3d(): there is no text.', 'Write text3d("HELLO", 1, 0.2).'); if (String(text).length > 400) throw new LibError('text3d(): that is more than 400 characters.', 'Split it into several parts.');
  const missing = [...new Set([...String(text)].filter(c => !/\s/.test(c) && !FONT[c]))]; if (missing.length) throw new LibError(`text3d(): the built-in lettering has no "${missing.join('')}".`, 'It covers A-Z a-z 0-9 and common punctuation.');
  lines.forEach((line, li) => { let x = 0; const row = []; for (const ch of line) { if (/\s/.test(ch)) { x += 2.6 + gap - 0.75; continue; } const L = quality===1?glyphLoops(ch,w,o.style==='block'):detailedGlyphLoops(ch,FONT[ch],w,o.style==='block',quality), a = Math.min(...L.flat().map(p => p[0])), b = Math.max(...L.flat().map(p => p[0])); if(quality>1){estimated+=4*L.reduce((sum,l)=>sum+l.length,0)+4*L.length;if(estimated>maxTris)throw new LibError('text3d(): high-detail outlines exceed the triangle budget.','Use shorter labels or a lower quality.');o.check?.();} row.push([L, x - a, ch]); x += b - a + gap; } wide[li] = x - (row.length ? gap : 0); s.push(row); });
  const W = Math.max(...wide), align = { left: 0, center: 0.5, right: 1 }[o.align || 'center'] ?? 0.5, parts = []; let actual=0;
  s.forEach((row, li) => { for (const [L, dx, ch] of row) { const m=extrudeLoops(L.map(l => l.map(([x, y]) => [(x + dx + (W - wide[li]) * align - W / 2) * k, (y - 3 - li * lead + (lines.length - 1) * lead / 2) * k])), depth); if(quality>1){actual+=triCount(m);const st=analyze(m);if(!st.watertight||st.inverted||!st.triangles)throw new LibError('text3d(): detailed glyph '+JSON.stringify(ch)+' could not form a closed solid at this size.','Try larger local units, a different weight or lower quality.');if(actual>maxTris)throw new LibError('text3d(): high-detail lettering exceeds the triangle budget.');o.check?.();} parts.push(m); } });
  return mergeMeshes(parts);
}

// ---- convex hull ----
export function hull(points, mat = 0) {
  const seen = new Set(), P = points.filter(p => { const k = p.map(v => Math.round(v * 1e7)).join(); return !seen.has(k) && seen.add(k); }); if (P.length > 20000) throw new LibError('hull(): that is more than 20,000 points.', 'Use coarser shapes.');
  const b = bbox({ pos: Float64Array.from(P.flat()) }), eps = Math.max(...b.size, 1e-9) * 1e-9, flat = () => { throw new LibError('hull(): the points lie on one plane, so there is no volume.', 'Give shapes at different heights, or use extrude().'); };
  let i0 = 0, i1 = 0; P.forEach((p, i) => { if (p[0] < P[i0][0]) i0 = i; }); P.forEach((p, i) => { if (dist(p, P[i0]) > dist(P[i1], P[i0])) i1 = i; }); if (i0 === i1) flat(); const ab = sub(P[i1], P[i0]); let i2 = -1, m = eps; P.forEach((p, i) => { const d = len(cross(ab, sub(p, P[i0]))) / len(ab); if (d > m) { m = d; i2 = i; } }); if (i2 < 0) flat();
  const n0 = norm(cross(ab, sub(P[i2], P[i0]))); let i3 = -1; m = eps * 10; P.forEach((p, i) => { const d = Math.abs(dot(n0, sub(p, P[i0]))); if (d > m) { m = d; i3 = i; } }); if (i3 < 0) flat();
  const c = mul(add(add(P[i0], P[i1]), add(P[i2], P[i3])), 0.25), faces = new Set(), mk = (a, b2, d) => { let n = norm(cross(sub(P[b2], P[a]), sub(P[d], P[a]))), v = [a, b2, d]; if (dot(n, sub(P[a], c)) < 0) { n = mul(n, -1); v = [a, d, b2]; } const f = { v, n, o: dot(n, P[a]), out: [], far: 0 }; faces.add(f); return f; };
  const give = (f, list) => { for (const i of list) { const d = dot(f.n, P[i]) - f.o; if (d > eps * 5) { if (!f.out.length || d > f.far) { f.far = d; f.out.unshift(i); } else f.out.push(i); } } };
  const share = (fs, list) => { for (const i of list) { let best = null, bd = eps * 5; for (const f of fs) { const d = dot(f.n, P[i]) - f.o; if (d > bd) { bd = d; best = f; } } if (best) { if (bd > best.far) { best.far = bd; best.out.unshift(i); } else best.out.push(i); } } }; void give;
  const first = [mk(i0, i1, i2), mk(i0, i1, i3), mk(i0, i2, i3), mk(i1, i2, i3)]; share(first, P.map((_, i) => i)); let guard = 0;
  for (;;) {
    let f = null; for (const g of faces) if (g.out.length) { f = g; break; } if (!f || guard++ > 60000) break; const p = f.out[0], vis = [], edges = new Map(), loose = []; for (const g of faces) if (dot(g.n, P[p]) - g.o > eps) vis.push(g);
    for (const g of vis) { faces.delete(g); loose.push(...g.out); for (let k = 0; k < 3; k++) { const a = g.v[k], b2 = g.v[(k + 1) % 3], r = b2 + ',' + a; if (edges.has(r)) edges.delete(r); else edges.set(a + ',' + b2, [a, b2]); } }
    const fresh = [...edges.values()].map(([a, b2]) => mk(a, b2, p)); share(fresh, loose.filter(i => i !== p));
  }
  const s = soupOf(); for (const f of faces) tri(s, P[f.v[0]], P[f.v[1]], P[f.v[2]], mat); return orient(cleanSoup(s));
}
export const pointsOf = m => { const o = []; for (let i = 0; i < m.pos.length; i += 3) o.push([m.pos[i], m.pos[i + 1], m.pos[i + 2]]); return o; };

// ---- distance fields: a grid of signed distances (negative inside) ----
function pointTri(p, a, b, c) {   // squared distance to a triangle (Ericson)
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap), q = v => { const e = sub(p, v); return dot(e, e); }; if (d1 <= 0 && d2 <= 0) return q(a);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return q(b); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return q(add(a, mul(ab, d1 / (d1 - d3))));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return q(c); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return q(add(a, mul(ac, d2 / (d2 - d6))));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return q(lerp(b, c, (d4 - d3) / (d4 - d3 + d5 - d6))); const k = 1 / (va + vb + vc); return q(add(a, add(mul(ab, vb * k), mul(ac, vc * k))));
}
export function gridFor(boxes, cell, pad) {
  const mn = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])) - pad), mx = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])) + pad); let size = sub(mx, mn), c = cell || Math.max(...size) / 56;
  const count = () => size.reduce((n, s) => n * (Math.ceil(s / c) + 2), 1); if (cell && count() > 3.5e6) throw new LibError('that detail needs too fine a grid for this size.', `Use a detail of about ${(c * Math.cbrt(count() / 2.5e6)).toPrecision(2)} or more.`); while (count() > 2.5e6) c *= 1.1;
  const n = size.map(s => Math.ceil(s / c) + 2); return { o: mn.map((v, k) => v - c * 0.5137 - k * c * 0.0071), c, n, count: n[0] * n[1] * n[2] };   // a small odd offset keeps flat faces off the grid planes
}
export function meshField(m, g, band) {
  const F = new Float32Array(g.count).fill(band * band), own = new Uint16Array(g.count), [nx, ny, nz] = g.n, c = g.c, at = (i, k) => (i - g.o[k]) / c, hits = new Map();
  for (let t = 0; t < triCount(m); t++) {
    const T = [0, 1, 2].map(k => vtx(m, m.idx[t * 3 + k])), lo = [0, 1, 2].map(k => Math.min(T[0][k], T[1][k], T[2][k])), hi = [0, 1, 2].map(k => Math.max(T[0][k], T[1][k], T[2][k])), r = k => [Math.max(0, Math.ceil(at(lo[k] - band, k))), Math.min(g.n[k] - 1, Math.floor(at(hi[k] + band, k)))], [x0, x1] = r(0), [y0, y1] = r(1), [z0, z1] = r(2);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (z * ny + y) * nx + x, d = pointTri([g.o[0] + x * c, g.o[1] + y * c, g.o[2] + z * c], T[0], T[1], T[2]); if (d < F[i]) { F[i] = d; own[i] = m.mat[t]; } }
    const [a, b, d] = T, den = (b[1] - a[1]) * (d[2] - a[2]) - (d[1] - a[1]) * (b[2] - a[2]); if (Math.abs(den) < 1e-300) continue;   // crossings of the +x rows, for inside or outside
    for (let z = Math.max(0, Math.ceil(at(lo[2], 2))); z <= Math.min(nz - 1, Math.floor(at(hi[2], 2))); z++) for (let y = Math.max(0, Math.ceil(at(lo[1], 1))); y <= Math.min(ny - 1, Math.floor(at(hi[1], 1))); y++) { const py = g.o[1] + y * c, pz = g.o[2] + z * c, u = ((py - a[1]) * (d[2] - a[2]) - (d[1] - a[1]) * (pz - a[2])) / den, v = ((b[1] - a[1]) * (pz - a[2]) - (py - a[1]) * (b[2] - a[2])) / den; if (u < 0 || v < 0 || u + v > 1) continue; const k = z * ny + y, l = hits.get(k), h = a[0] + u * (b[0] - a[0]) + v * (d[0] - a[0]); if (l) l.push([h, Math.sign(den)]); else hits.set(k, [[h, Math.sign(den)]]); }
  }
  for (let i = 0; i < g.count; i++) F[i] = Math.sqrt(F[i]);
  for (const [k, l] of hits) { l.sort((p, q) => p[0] - q[0]); let w = 0, j = 0; for (let x = 0; x < nx; x++) { const px = g.o[0] + x * c; while (j < l.length && l[j][0] <= px) w += l[j++][1]; if (w !== 0) F[k * nx + x] *= -1; } }
  return { F, own };
}
const T6 = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]], C8 = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
// zero surface of a field: marching tetrahedra, so the skin is always closed and never pinched
export function skin(F, g, matAt, maxTris = 400000) {
  const [nx, ny, nz] = g.n, pos = [], idx = [], mat = [], cut = new Map(), off = C8.map(([x, y, z]) => (z * ny + y) * nx + x), N = g.count;
  const P = i => [g.o[0] + (i % nx) * g.c, g.o[1] + (Math.floor(i / nx) % ny) * g.c, g.o[2] + Math.floor(i / nx / ny) * g.c], vert = (a, b) => { const k = a < b ? a * N + b : b * N + a; let v = cut.get(k); if (v === undefined) { const t = Math.max(0.06, Math.min(0.94, F[a] / (F[a] - F[b]))), p = lerp(P(a), P(b), t); v = pos.length / 3; pos.push(...p); cut.set(k, v); } return v; };
  const put = (a, b, c, inside) => { const A = pos.slice(a * 3, a * 3 + 3), n = cross(sub(pos.slice(b * 3, b * 3 + 3), A), sub(pos.slice(c * 3, c * 3 + 3), A)); if (dot(n, sub(A, P(inside))) < 0) [b, c] = [c, b]; idx.push(a, b, c); mat.push(matAt ? matAt(inside) : 0); };
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = (z * ny + y) * nx + x; let neg = 0; for (let k = 0; k < 8; k++) if (F[o + off[k]] < 0) neg++; if (!neg || neg === 8) continue;
    for (const T of T6) { const v = T.map(k => o + off[k]), I = v.filter(i => F[i] < 0), O = v.filter(i => !(F[i] < 0)); if (!I.length || !O.length) continue; if (I.length === 1) put(vert(I[0], O[0]), vert(I[0], O[1]), vert(I[0], O[2]), I[0]); else if (O.length === 1) put(vert(I[0], O[0]), vert(I[1], O[0]), vert(I[2], O[0]), I[0]); else { const a = vert(I[0], O[0]), b = vert(I[0], O[1]), c = vert(I[1], O[1]), d = vert(I[1], O[0]); put(a, b, c, I[0]); put(a, c, d, I[0]); } }
    if (mat.length > maxTris * 4) throw new LibError('that detail makes too many triangles.', 'Use a larger detail value.');
  }
  if (!mat.length) throw new LibError('nothing is left of that shape at this detail.', 'Use a smaller detail value, or a smaller offset.');
  return orient({ pos: Float64Array.from(pos), idx: Uint32Array.from(idx), mat: Uint16Array.from(mat) });
}
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const finish = (m, g, keep) => { const r = relax(m, 3); return keep ? r : decimate(r, Math.max(300, Math.round(triCount(r) * 0.04)), g.c * 0.1); };
export function blend(op, meshes, radius, detail) {
  const g = gridFor(meshes.map(bbox), detail, radius + 1e-6), band = Math.max(radius * 1.1, g.c * 2.5), A = meshField(meshes[0], g, band), own = A.own; let F = A.F;
  for (const m of meshes.slice(1)) { const B = meshField(m, g, band); for (let i = 0; i < F.length; i++) { const a = F[i], b = B.F[i]; if (op === 'union') { if (b < a) own[i] = B.own[i]; F[i] = smin(a, b, radius); } else if (op === 'cut') { F[i] = -smin(-a, b, radius); } else { if (b > a) own[i] = B.own[i]; F[i] = -smin(-a, -b, radius); } } }
  return finish(skin(F, g, i => own[i]), g);
}
export function blob(balls, k, detail) {
  if (!balls.length || !balls.every(b => b.length === 4 && b[3] > 0)) throw new LibError('blob(): give a list of [x, y, z, radius].', 'blob([[0,0,0,0.5],[0.6,0.2,0,0.35]])'); if (balls.length > 600) throw new LibError('blob(): that is more than 600 balls.', 'Use fewer.');
  const g = gridFor(balls.map(([x, y, z, r]) => ({ min: [x - r, y - r, z - r], max: [x + r, y + r, z + r] })), detail, k * 0.6), F = new Float32Array(g.count).fill(1e3), R = k * 1.5 + g.c * 2;
  for (const [bx, by, bz, r] of balls) { const lo = [bx, by, bz].map((v, i) => Math.max(0, Math.floor((v - r - R - g.o[i]) / g.c))), hi = [bx, by, bz].map((v, i) => Math.min(g.n[i] - 1, Math.ceil((v + r + R - g.o[i]) / g.c))); for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) { const i = (z * g.n[1] + y) * g.n[0] + x; F[i] = smin(F[i], Math.hypot(g.o[0] + x * g.c - bx, g.o[1] + y * g.c - by, g.o[2] + z * g.c - bz) - r, k); } }
  return finish(skin(F, g), g);
}
export function offsetMesh(m, d, detail) { const g = gridFor([bbox(m)], detail, Math.max(d, 0) + 1e-6), f = meshField(m, g, Math.abs(d) + g.c * 2.5); for (let i = 0; i < f.F.length; i++) f.F[i] -= d; return finish(skin(f.F, g, i => f.own[i]), g); }
export function remesh(m, detail) { const g = gridFor([bbox(m)], detail, 1e-6), f = meshField(m, g, g.c * 2.5); return relax(skin(f.F, g, i => f.own[i]), 3); }
// a solid straight from a formula: f(x, y, z) below zero is inside
export function implicit(f, size, detail) { const h = size.map(v => v / 2), g = gridFor([{ min: h.map(v => -v), max: h }], detail, 0), F = new Float32Array(g.count); let i = 0; for (let z = 0; z < g.n[2]; z++) for (let y = 0; y < g.n[1]; y++) for (let x = 0; x < g.n[0]; x++) { const p = [g.o[0] + x * g.c, g.o[1] + y * g.c, g.o[2] + z * g.c], v = f(...p), b = Math.max(Math.abs(p[0]) - h[0], Math.abs(p[1]) - h[1], Math.abs(p[2]) - h[2]); F[i++] = Math.max(v, b + g.c * 0.6) || 1e-9; } edgeOut(F, g); return finish(skin(F, g), g); }
function edgeOut(F, g) { const [nx, ny, nz] = g.n; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (!x || !y || !z || x === nx - 1 || y === ny - 1 || z === nz - 1) { const i = (z * ny + y) * nx + x; if (F[i] < 0) F[i] = g.c * 0.1; } }

// ---- smoothing and thinning ----
function neighbours(m) { const n = m.pos.length / 3, N = Array.from({ length: n }, () => new Set()); for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [m.idx[t], m.idx[t + 1], m.idx[t + 2]]; N[a].add(b).add(c); N[b].add(a).add(c); N[c].add(a).add(b); } return N; }
export function relax(m, rounds = 3) {   // Taubin: in with one step, back out with the next, so round things stay their size
  const N = neighbours(m).map(s => [...s]); let pos = Float64Array.from(m.pos); for (let r = 0; r < rounds * 2; r++) { const w = r % 2 ? -0.53 : 0.5, out = Float64Array.from(pos); for (let v = 0; v < N.length; v++) { if (!N[v].length) continue; for (let k = 0; k < 3; k++) { let s = 0; for (const u of N[v]) s += pos[u * 3 + k]; out[v * 3 + k] += w * (s / N[v].length - pos[v * 3 + k]); } } pos = out; }
  return { pos, idx: m.idx, mat: m.mat };
}
// quadric edge collapse. Stops at `target` triangles, or when the next collapse would move the surface more than maxErr.
export function decimate(m, target, maxErr = Infinity) {
  const nv = m.pos.length / 3, nt = triCount(m); if (nt <= target) return m; const P = Array.from({ length: nv }, (_, i) => vtx(m, i)), tris = Array.from({ length: nt }, (_, t) => [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]]), alive = new Uint8Array(nt).fill(1), at = Array.from({ length: nv }, () => new Set()), Q = Array.from({ length: nv }, () => new Float64Array(10)), ver = new Uint32Array(nv), gone = new Uint8Array(nv);
  const plane = (q, n, d, w) => { const v = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d]; for (let i = 0; i < 10; i++) q[i] += v[i] * w; }, edges = new Map();
  tris.forEach((T, t) => { const c = cross(sub(P[T[1]], P[T[0]]), sub(P[T[2]], P[T[0]])), l = len(c), n = l > 0 ? mul(c, 1 / l) : [0, 0, 0]; for (let k = 0; k < 3; k++) { at[T[k]].add(t); plane(Q[T[k]], n, -dot(n, P[T[0]]), 1); const a = T[k], b = T[(k + 1) % 3], key = Math.min(a, b) * nv + Math.max(a, b), e = edges.get(key); if (e) { e.n++; if (m.mat[e.t] !== m.mat[t]) e.seam = true; } else edges.set(key, { a, b, t, n: 1, nrm: n }); } });
  for (const e of edges.values()) if (e.n !== 2 || e.seam) { const d = sub(P[e.b], P[e.a]), n = norm(cross(d, e.nrm)); for (const v of [e.a, e.b]) plane(Q[v], n, -dot(n, P[e.a]), 30); }   // rims and colour borders hold their line
  const err = (q, p) => { const [x, y, z] = p; return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; };
  const best = (a, b) => { const q = Q[a].map((v, i) => v + Q[b][i]), A = [q[0], q[1], q[2]], B = [q[1], q[4], q[5]], C = [q[2], q[5], q[7]], det = dot(A, cross(B, C)); let p = null; if (Math.abs(det) > 1e-7) { const r = [-q[3], -q[6], -q[8]], c1 = cross(B, C), c2 = cross(C, A), c3 = cross(A, B); p = mul(add(add(mul(c1, r[0]), mul(c2, r[1])), mul(c3, r[2])), 1 / det); if (dist(p, P[a]) > 2 * dist(P[a], P[b])) p = null; } const o = [P[a], P[b], lerp(P[a], P[b], 0.5)]; if (p) o.push(p); let bp = o[0], be = Infinity; for (const c of o) { const e = err(q, c); if (e < be) { be = e; bp = c; } } return [Math.max(0, be), bp]; };
  const heap = [], up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p].e <= heap[i].e) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, push = (a, b) => { const [e, p] = best(a, b), L = dist(P[a], P[b]); heap.push({ e: e + 1e-9 * L * L, d: e, a, b, p, va: ver[a], vb: ver[b] }); up(heap.length - 1); }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].e < heap[c].e) c++; if (heap[i].e <= heap[c].e) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  for (const e of edges.values()) push(e.a, e.b); let left = nt; const cap = maxErr * maxErr, ring = v => { const s = new Set(); for (const t of at[v]) for (const u of tris[t]) if (u !== v) s.add(u); return s; };
  while (left > target && heap.length) {
    const h = pop(); if (gone[h.a] || gone[h.b] || ver[h.a] !== h.va || ver[h.b] !== h.vb) continue; if (h.d > cap) break; const { a, b, p } = h, both = [...at[a]].filter(t => at[b].has(t)), ra = ring(a), shared = [...ring(b)].filter(v => ra.has(v)); if (shared.length !== both.length) continue;   // would pinch the skin
    let bad = false; for (const v of [a, b]) for (const t of at[v]) { if (both.includes(t)) continue; const T = tris[t], n0 = cross(sub(P[T[1]], P[T[0]]), sub(P[T[2]], P[T[0]])), R = T.map(u => u === v ? p : P[u]), n1 = cross(sub(R[1], R[0]), sub(R[2], R[0])), l1 = len(n1), l = Math.max(dist(R[0], R[1]), dist(R[1], R[2]), dist(R[2], R[0])); if (l1 < 1e-3 * l * l || dot(n0, n1) < 0.2 * len(n0) * l1) { bad = true; break; } } if (bad) continue;
    for (const t of both) { alive[t] = 0; left--; for (const u of tris[t]) at[u].delete(t); } for (const t of at[b]) { tris[t] = tris[t].map(u => u === b ? a : u); at[a].add(t); } at[b].clear(); gone[b] = 1; P[a] = p; for (let i = 0; i < 10; i++) Q[a][i] += Q[b][i]; ver[a]++; for (const v of ring(a)) push(a, v);
  }
  const map = new Int32Array(nv).fill(-1), pos = [], idx = [], mat = []; tris.forEach((T, t) => { if (!alive[t]) return; for (const v of T) { if (map[v] < 0) { map[v] = pos.length / 3; pos.push(...P[v]); } idx.push(map[v]); } mat.push(m.mat[t]); }); return { pos: Float64Array.from(pos), idx: Uint32Array.from(idx), mat: Uint16Array.from(mat) };
}

// ---- shapes from numbers and functions ----
export function rbox(w, h, d, r, segs = 5) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H.map(v => v * 0.9999)); if (!(r > 0)) throw new LibError('rbox(): the radius should be more than 0.', 'Use box() for sharp corners.'); const T = Array.from({ length: segs + 1 }, (_, i) => Math.tan((i / segs) * Math.PI / 4)), U = [...T.slice().reverse().map(v => [-v, -1]), ...T.map(v => [v, 1])], s = soupOf();
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, P = (i, j) => { const q = [0, 0, 0]; q[ax] = sg; q[u] = U[i][0]; q[v] = U[j][0]; const n = norm(q), o = [0, 0, 0]; o[ax] = sg * (H[ax] - r) + n[ax] * r; o[u] = U[i][1] * (H[u] - r) + n[u] * r; o[v] = U[j][1] * (H[v] - r) + n[v] * r; return o; }; for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < U.length - 1; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1); tri(s, a, b, c); tri(s, a, c, e); } }
  return orient(cleanSoup(s));
}
export function superquad(w, h, d, e1, e2, segs = 32) { const p = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), n = Math.max(4, Math.round(segs / 2)), rings = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, c = i && i < n ? p(Math.cos(a), e1) : 0, y = i ? i < n ? p(Math.sin(a), e1) : 1 : -1; rings.push(Array.from({ length: segs }, (_, j) => { const b = TAU * j / segs; return [w / 2 * c * p(Math.cos(b), e2), h / 2 * y, d / 2 * c * p(Math.sin(b), e2)]; })); } return gridMesh(rings); }
export function turned(rAt, h, segs, rows) { const rings = Array.from({ length: rows + 1 }, (_, i) => { const y = h * i / rows; return Array.from({ length: segs }, (_, j) => { const a = TAU * j / segs, r = rAt(a, y); return [Math.cos(a) * r, y - h / 2, Math.sin(a) * r]; }); }); return gridMesh(rings, { capStart: true, capEnd: true }); }
export function thread(r, length, pitch, depth, segs = 36, left = false) {
  if (length / pitch > 120) throw new LibError('thread(): that is more than 120 turns.', 'Use a larger pitch or a shorter length.'); const frac = v => v - Math.floor(v), sg = left ? 1 : -1;
  return turned((a, y) => { const f = frac(y / pitch + sg * a / TAU), ridge = Math.max(0, Math.min(1, (0.5 - Math.abs(f - 0.5)) * 2 * 1.45 - 0.2)), end = Math.min(1, y / (pitch * 0.8), (length - y) / (pitch * 0.8)); return r - depth + depth * ridge * Math.max(0, end); }, length, segs, Math.max(4, Math.round(length / pitch * 10)));
}
export function knurl(r, h, count, depth, segsPer = 6) { const frac = v => v - Math.floor(v), saw = v => 1 - Math.abs(frac(v) * 2 - 1), k = count / (TAU * r); return turned((a, y) => { const u = a / TAU * count, v = y * k, e = Math.min(1, y / (h * 0.04 + 1e-9), (h - y) / (h * 0.04 + 1e-9)); return r - depth + depth * Math.min(1, 1.6 * Math.min(saw((u + v) / 1), saw((u - v) / 1))) * Math.max(0, e); }, h, Math.min(480, count * segsPer), Math.max(4, Math.min(300, Math.round(h * k * segsPer)))); }
export function surface(f, nu, nv, wrapU, wrapV) {   // f(u, v) with u and v from 0 to 1 gives [x, y, z]
  const R = Array.from({ length: nu + (wrapU ? 0 : 1) }, (_, i) => Array.from({ length: nv + (wrapV ? 0 : 1) }, (_, j) => { const p = f(i / nu, j / nv); if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) throw new LibError('surface(): the function should give [x, y, z].', 'fn dome(u, v) = [cos(u*360)*v, 1 - v*v, sin(u*360)*v]'); return p; }));
  return gridMesh(R, { closedI: wrapU, closedJ: wrapV, open: !(wrapU && wrapV) });
}
export function heightfield(f, w, d, nx, nz, base) {
  const y = (i, j) => { const v = f((i / nx - 0.5) * w, (j / nz - 0.5) * d); if (!Number.isFinite(v)) throw new LibError('terrain(): the function should give one number, the height.', 'fn hill(x, z) = noise(x, z) * 0.4'); return v; }, Y = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => y(i, j))), low = Math.min(...Y.map(r => Math.min(...r))) - base, P = (i, j) => [(i / nx - 0.5) * w, Y[i][j], (j / nz - 0.5) * d], B = (i, j) => [(i / nx - 0.5) * w, low, (j / nz - 0.5) * d], s = soupOf(), q = (a, b, c, e) => { tri(s, a, b, c); tri(s, a, c, e); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) q(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)); for (let i = 0; i < nx; i++) { q(B(i, 0), P(i, 0), P(i + 1, 0), B(i + 1, 0)); q(B(i + 1, nz), P(i + 1, nz), P(i, nz), B(i, nz)); } for (let j = 0; j < nz; j++) { q(B(0, j + 1), P(0, j + 1), P(0, j), B(0, j)); q(B(nx, j), P(nx, j), P(nx, j + 1), B(nx, j + 1)); }
  const rim = [...Array.from({ length: nx }, (_, i) => B(i, 0)), ...Array.from({ length: nz }, (_, j) => B(nx, j)), ...Array.from({ length: nx }, (_, i) => B(nx - i, nz)), ...Array.from({ length: nz }, (_, j) => B(0, nz - j))], c = [0, low, 0]; rim.forEach((p, i) => tri(s, c, rim[(i + 1) % rim.length], p)); return orient(cleanSoup(s));
}
export function deform(m, f) { const pos = new Float64Array(m.pos.length); for (let i = 0; i < pos.length; i += 3) { const p = f(m.pos[i], m.pos[i + 1], m.pos[i + 2]); if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) throw new LibError('deform(): the function should give [x, y, z].', 'fn wave(x, y, z) = [x, y + sin(x * 180) * 0.1, z]'); pos.set(p, i); } return { pos, idx: m.idx, mat: m.mat }; }

// ---- copies on a surface, struts along edges ----
const frame = n => { const u = norm(cross(Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], n)); return [u, n, cross(u, n)]; };
export function scatterOn(m, base, n, o = {}) {
  if (n < 1 || n > 5000 || n * triCount(m) > 400000) throw new LibError('scatter_on(): that makes too many triangles.', 'Use fewer copies or a simpler piece.'); const R = rng((o.seed || 0) + 17), nt = triCount(base), sum = new Float64Array(nt); let A = 0; for (let t = 0; t < nt; t++) { const c = triNormal(base, t, false), l = len(c); if (l / 2 > 0 && (o.up == null || c[1] / l >= o.up)) A += l / 2; sum[t] = A; } if (!A) throw new LibError('scatter_on(): no face points that way.', 'Lower the up= value.');
  const pick = () => { const x = R() * A; let a = 0, b = nt - 1; while (a < b) { const c = (a + b) >> 1; if (sum[c] < x) a = c + 1; else b = c; } let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const [p, q, r] = [0, 1, 2].map(k => vtx(base, base.idx[a * 3 + k])); return { p: add(p, add(mul(sub(q, p), u), mul(sub(r, p), v))), n: triNormal(base, a) }; };
  const got = [], out = [], sc = o.scale || [1, 1]; for (let i = 0; i < n; i++) { let b = null, bd = -1; for (let k = 0; k < (n > 600 ? 3 : 8); k++) { const c = pick(); let d = Infinity; for (const g of got) d = Math.min(d, dist(g.p, c.p)); if (d > bd) { bd = d; b = c; } } got.push(b); const F = o.align === false ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : frame(b.n), a = o.spin === false ? 0 : R() * TAU, s = sc[0] + (sc[1] - sc[0]) * R(), X = add(mul(F[0], Math.cos(a)), mul(F[2], Math.sin(a))), Z = add(mul(F[0], -Math.sin(a)), mul(F[2], Math.cos(a))), at = add(b.p, mul(b.n, -(o.sink || 0))); out.push(transformMesh(m, [...mul(X, s), 0, ...mul(F[1], s), 0, ...mul(Z, s), 0, ...at, 1])); }
  return mergeMeshes(out);
}
export function wire(m, r, all, sides = 6) {
  const E = all ? (() => { const s = new Map(); for (let t = 0; t < m.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.idx[t + k], b = m.idx[t + (k + 1) % 3]; s.set(Math.min(a, b) + ',' + Math.max(a, b), [a, b]); } return [...s.values()]; })() : sharpEdges(m).map(e => [e.a ?? e[0], e.b ?? e[1]]);
  if (!E.length) throw new LibError('wire(): there are no sharp edges to follow.', 'Use wire(r, all=true).'); if (E.length > 6000) throw new LibError('wire(): that is more than 6,000 edges.', 'Start from a simpler shape, or simplify() first.');
  const out = [], V = new Set(); for (const [a, b] of E) { const A = vtx(m, a), B = vtx(m, b), d = norm(sub(B, A)), [u, , w] = frame(d), ring = P => Array.from({ length: sides }, (_, j) => { const q = TAU * j / sides; return add(P, add(mul(u, Math.cos(q) * r), mul(w, Math.sin(q) * r))); }); out.push(gridMesh([ring(A), ring(B)], { capStart: true, capEnd: true })); V.add(a).add(b); }
  const ball = superquad(r * 2.06, r * 2.06, r * 2.06, 1, 1, Math.max(6, sides)); for (const v of V) out.push(transformMesh(ball, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...vtx(m, v), 1])); return mergeMeshes(out);
}
// a line of text as strokes on the 6-high grid, for labels
export function textStrokes(s) { let x = 0; const strokes = []; for (const ch of String(s)) { if (/\s/.test(ch)) { x += 2.6; continue; } const st = strokesOf(FONT[ch] ? ch : '?'), a = Math.min(...st.flat().map(p => p[0])), b = Math.max(...st.flat().map(p => p[0])); for (const l of st) strokes.push(l.map(([u, v]) => [u - a + x, v])); x += b - a + 1.7; } return { strokes, width: Math.max(0, x - 1.7) }; }
