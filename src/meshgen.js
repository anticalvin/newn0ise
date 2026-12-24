/* Shapes made from numbers, words and drawings, in the same mesh form as modstack.js. Pure: the page passes in `raster` (text to pixels) and `cap`
   (triangulate an outline with holes). Every shape keeps its settings, so it can be changed after it is made. */
import {fbm, rng} from './modstack.js';
const F = Float64Array, TAU = Math.PI * 2, num = (k, label, min, max, step, def) => ({k, label, type: 'num', min, max, step, def});
const pack = (P, T, U = null) => ({P: F.from(P), T: Uint32Array.from(T), U: U ? Float32Array.from(U) : null, G: null});

/* ---------- pixels to outlines: marching squares with the edge placed between pixels, then the straight runs are thinned ---------- */
export function trace(a, w, h, {level = .5, tolerance = .35, min = 6} = {}) {
  const v = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x], next = new Map(), pts = new Map(), K = 4;
  const edge = (x, y, d) => { const k = ((y + 1) * (w + 2) + x + 1) * K + d; if (!pts.has(k)) { const p = v(x, y), q = d ? v(x, y + 1) : v(x + 1, y), t = Math.abs(q - p) < 1e-9 ? .5 : (level - p) / (q - p); pts.set(k, d ? [x + .5, y + .5 + t] : [x + .5 + t, y + .5]); } return k; };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const p = v(x, y), q = v(x + 1, y), r = v(x + 1, y + 1), s = v(x, y + 1), c = (p > level ? 1 : 0) | (q > level ? 2 : 0) | (r > level ? 4 : 0) | (s > level ? 8 : 0); if (!c || c === 15) continue;
    const T = () => edge(x, y, 0), R = () => edge(x + 1, y, 1), B = () => edge(x, y + 1, 0), L = () => edge(x, y, 1), go = (f, t) => next.set(f, t);
    /* the filled side stays on the same hand all the way round, so holes run the other way */
    switch (c) { case 1: go(L(), T()); break; case 2: go(T(), R()); break; case 3: go(L(), R()); break; case 4: go(R(), B()); break; case 6: go(T(), B()); break; case 7: go(L(), B()); break; case 8: go(B(), L()); break; case 9: go(B(), T()); break; case 11: go(B(), R()); break; case 12: go(R(), L()); break; case 13: go(R(), T()); break; case 14: go(T(), L()); break;
      case 5: if ((p + q + r + s) / 4 > level) { go(L(), B()); go(R(), T()); } else { go(L(), T()); go(R(), B()); } break; case 10: if ((p + q + r + s) / 4 > level) { go(T(), L()); go(B(), R()); } else { go(T(), R()); go(B(), L()); } break; }
  }
  const out = []; while (next.size) { const s = next.keys().next().value, ring = []; let k = s; while (next.has(k)) { ring.push(pts.get(k)); const n = next.get(k); next.delete(k); k = n; } if (ring.length > 3 && Math.abs(area(ring)) >= min) { const t = thin(ring, tolerance); if (t.length > 2) out.push(t); } }
  return out;
}
export const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };
function thin(r, tol) {
  const keep = new Uint8Array(r.length), far = (i, j) => { const n = r.length, a = r[i], b = r[j % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); let m = 0, at = -1; for (let k = i + 1; k < j; k++) { const p = r[k % n], d = l < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l; if (d > m) { m = d; at = k; } } return [m, at]; };
  let opp = 0, d = 0; r.forEach((p, i) => { const q = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (q > d) { d = q; opp = i; } }); keep[0] = keep[opp] = 1; const st = [[0, opp], [opp, r.length]];
  while (st.length) { const [i, j] = st.pop(), [m, at] = far(i, j); if (m > tol) { keep[at % r.length] = 1; st.push([i, at], [at, j]); } }
  return r.filter((_, i) => keep[i]);
}
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/* outlines to solids with a rounded edge. `rings` have y down, as pixels do. */
export function extrude(rings, {depth, bevel = 0, steps = 3, height = 1, cap}) {
  if (!rings.length) throw new Error('there is nothing to make solid. Try other words or a picture with a clear shape.');
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = height / (y1 - y0 || 1), R = rings.map(r => r.map(([x, y]) => [(x - (x0 + x1) / 2) * s, (y1 - y) * s])), A = R.map(area), big = A.reduce((m, a) => Math.abs(a) > Math.abs(m) ? a : m, 0), sign = Math.sign(big), P = [], T = [], b = Math.min(bevel, depth / 2 - 1e-5);
  const solids = [], holes = []; R.forEach((r, i) => { if (Math.sign(A[i]) === sign) solids.push({r: sign > 0 ? r : [...r].reverse(), a: Math.abs(A[i]), h: []}); else holes.push(sign > 0 ? r : [...r].reverse()); });
  for (const h of holes) { const o = solids.filter(q => q.a > Math.abs(area(h)) && inside(h[0], q.r)).sort((p, q) => p.a - q.a)[0]; if (o) o.h.push(h); }
  /* inward normal of each corner, mitred; an outline is anticlockwise and a hole clockwise, so "left" is always into the solid */
  const inward = r => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], c = r[(i + 1) % r.length], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, n = [-u[1] / lu, u[0] / lu], m = [-v[1] / lv, v[0] / lv], k = Math.max(.35, 1 + n[0] * m[0] + n[1] * m[1]); return [(n[0] + m[0]) / k, (n[1] + m[1]) / k]; });
  const prof = [[b, 0]]; if (b > 0) { for (let i = 1; i <= steps; i++) { const t = i / steps * Math.PI / 2; prof.push([b * (1 - Math.sin(t)), b * (1 - Math.cos(t))]); } } else prof[0] = [0, 0];
  const levels = [...prof, ...prof.map(([i, z]) => [i, depth - z]).reverse()];
  for (const o of solids) {
    const loops = [o.r, ...o.h], start = P.length / 3; let n = 0; for (const r of loops) n += r.length;
    const dirs = loops.map(inward); for (const [i, z] of levels) loops.forEach((r, l) => r.forEach((p, k) => P.push(p[0] + dirs[l][k][0] * i, p[1] + dirs[l][k][1] * i, z - depth / 2)));
    for (let L = 0; L + 1 < levels.length; L++) { let at = start + L * n; for (const r of loops) { for (let k = 0; k < r.length; k++) { const a = at + k, c = at + (k + 1) % r.length; T.push(a, c, c + n, a, c + n, a + n); } at += r.length; } }
    const last = start + (levels.length - 1) * n; for (const [a, c, d] of cap(o.r, o.h)) { T.push(start + a, start + d, start + c, last + a, last + c, last + d); }
  }
  return pack(P, T);
}

/* ---------- a profile spun around the middle. `profile` is [radius, height] from the bottom up ---------- */
export function lathe(profile, {segments = 48, arc = 360, wall = 0} = {}) {
  let p = profile.map(([r, y]) => [Math.max(0, r), y]); if (p.length < 2) throw new Error('draw a longer line for the shape.');
  if (wall > 0) { const n = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * wall, q[1] + (b[0] - a[0]) / l * wall]; }); p = [...p, ...n.reverse().map(q => [Math.max(0, q[0]), q[1]])]; if (p[0][0] < 1e-6 && p[p.length - 1][0] > 1e-6) p[p.length - 1][0] = 0; p.push([...p[0]]); }
  const full = arc >= 360, cols = full ? segments : segments + 1, P = [], T = [], id = p.map(() => []), closed = wall > 0;
  p.forEach(([r, y], i) => { if (closed && i === p.length - 1) { id[i] = id[0]; return; } if (r < 1e-6) { const v = P.length / 3; P.push(0, y, 0); id[i] = Array(cols).fill(v); return; } for (let k = 0; k < cols; k++) { const a = arc / 360 * TAU * k / segments; id[i].push(P.length / 3); P.push(Math.cos(a) * r, y, -Math.sin(a) * r); } });
  const tri = (a, b, c) => { if (a !== b && b !== c && a !== c) T.push(a, b, c); };
  for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < segments; k++) { const j = full ? (k + 1) % cols : k + 1, a = id[i][k], b = id[i][j], c = id[i + 1][j], d = id[i + 1][k]; tri(a, b, c); tri(a, c, d); }
  if (!closed) for (const [i, up] of [[0, false], [p.length - 1, true]]) if (p[i][0] > 1e-6 && full) { const v = P.length / 3; P.push(0, p[i][1], 0); for (let k = 0; k < cols; k++) { const j = (k + 1) % cols; up ? tri(v, id[i][k], id[i][j]) : tri(v, id[i][j], id[i][k]); } }
  return pack(P, T);
}
/* ---------- a tube along points; frames are carried along so it never twists on itself ---------- */
export function tube(pts, {radius = .1, sides = 12, closed = false, taper = 0} = {}) {
  const n = pts.length, P = [], T = [], sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const tan = pts.map((_, i) => unit(sub(pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)]))), U = []; let u = unit(cross(tan[0], Math.abs(tan[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0])); for (const t of tan) { u = unit(sub(u, t.map(x => x * dot(u, t)))); U.push(u); }
  let spin = 0; if (closed) { const e = unit(sub(u, tan[0].map(x => x * dot(u, tan[0])))); spin = Math.atan2(dot(cross(e, U[0]), tan[0]), dot(e, U[0])); }
  pts.forEach((p, i) => { const v = cross(tan[i], U[i]), r = radius * Math.max(.02, 1 - taper * i / (n - 1)), s = spin * i / n; for (let k = 0; k < sides; k++) { const a = k / sides * TAU + s, c = Math.cos(a) * r, q = Math.sin(a) * r; P.push(p[0] + U[i][0] * c + v[0] * q, p[1] + U[i][1] * c + v[1] * q, p[2] + U[i][2] * c + v[2] * q); } });
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = i * sides, b = (i + 1) % n * sides; for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; T.push(a + k, a + j, b + j, a + k, b + j, b + k); } }
  if (!closed) { const o = P.length / 3, e = (n - 1) * sides; P.push(...pts[0], ...pts[n - 1]); for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; T.push(o, j, k, o + 1, e + k, e + j); } }
  return pack(P, T);
}

export const PROFILES = {
  Vase: [[0, 0], [.34, 0], [.38, .04], [.5, .35], [.52, .6], [.4, .95], [.22, 1.25], [.2, 1.4], [.3, 1.55]], Bowl: [[0, 0], [.3, 0], [.32, .05], [.6, .2], [.82, .45], [.9, .7]], Bottle: [[0, 0], [.36, 0], [.4, .05], [.4, .95], [.34, 1.12], [.14, 1.3], [.12, 1.6], [.15, 1.62], [.15, 1.7]],
  Goblet: [[0, 0], [.42, 0], [.42, .04], [.08, .12], [.06, .55], [.1, .65], [.38, .85], [.46, 1.15], [.42, 1.5]], Pawn: [[0, 0], [.45, 0], [.46, .12], [.34, .2], [.2, .38], [.15, .8], [.28, .86], [.28, .92], [.15, .96], [.26, 1.1], [.28, 1.24], [.2, 1.4], [0, 1.48]], Lamp: [[.14, 0], [.5, .1], [.62, .4], [.58, .62], [.3, .95], [.08, 1.05]],
};
export const FONTS = {Grotesk: '800 {s}px Inter, "Helvetica Neue", Arial, sans-serif', Black: '900 {s}px "Arial Black", Impact, Inter, sans-serif', Narrow: '700 {s}px "Arial Narrow", "Roboto Condensed", Impact, sans-serif', Serif: '700 {s}px Georgia, "Times New Roman", serif', Slab: '700 {s}px Rockwell, "Courier New", serif', Mono: '700 {s}px ui-monospace, Menlo, Consolas, monospace', Rounded: '800 {s}px ui-rounded, "Arial Rounded MT Bold", Nunito, sans-serif', Script: '700 {s}px "Snell Roundhand", "Brush Script MT", cursive'};
/* points from a drawing or a file, kept to a sane size */
const line = (v, def) => Array.isArray(v) && v.length > 1 && v.length <= 400 && v.every(p => Array.isArray(p) && p.length > 1 && p.slice(0, 3).every(Number.isFinite)) ? v.map(p => p.slice(0, 3).map(x => Math.max(-100, Math.min(100, x)))) : def;
const flat = [num('depth', 'Depth', .02, 2, .01, .3), num('bevel', 'Round edge', 0, .12, .001, .02), num('height', 'Size', .1, 6, .01, 1)];
export const GENS = {
  text: {label: 'Text', hint: 'Any words, any font', params: [{k: 'text', label: 'Words', type: 'text', def: 'n0ise', max: 60}, {k: 'font', label: 'Font', type: 'pick', options: Object.keys(FONTS), def: 'Grotesk'}, ...flat, num('spacing', 'Spacing', -.1, .6, .01, 0)],
    build(p, e) { const r = e.raster(p.text, FONTS[p.font], p.spacing); return extrude(trace(r.a, r.w, r.h), {...p, height: p.height * r.lines, cap: e.cap}); }},
  logo: {label: 'Picture', hint: 'A logo or cut-out, made solid', needs: 'rings', params: [...flat], build(p, e) { return extrude(p.rings, {...p, cap: e.cap}); }},
  lathe: {label: 'Lathe', hint: 'Draw half, spin it round', params: [{k: 'profile', label: 'Shape', type: 'pick', options: Object.keys(PROFILES), def: 'Vase'}, num('segments', 'Smoothness', 3, 128, 1, 64), num('arc', 'Arc', 20, 360, 1, 360), num('wall', 'Hollow', 0, .2, .002, .03), num('height', 'Size', .1, 6, .01, 1)],
    build(p) { const src = line(p.points, PROFILES[p.profile]), q = p.points ? src : curve(src, 6), h = Math.max(...q.map(v => v[1])) - Math.min(...q.map(v => v[1])) || 1, s = p.height * 1.5 / h; return lathe(q.map(([r, y]) => [r * s, y * s]), p); }},
  coil: {label: 'Coil', hint: 'Springs, cables and horns', params: [num('turns', 'Turns', .25, 20, .25, 5), num('radius', 'Width', .05, 3, .01, .5), num('height', 'Height', 0, 5, .01, 1.4), num('thick', 'Thickness', .01, .6, .005, .09), num('narrow', 'Narrow the top', -1, 1, .01, 0), num('taper', 'Taper', 0, 1, .01, 0), num('sides', 'Sides', 3, 24, 1, 12)],
    build(p) { const n = Math.ceil(p.turns * 40) + 1, pts = Array.from({length: n}, (_, i) => { const t = i / (n - 1), a = t * p.turns * TAU, r = p.radius * (1 - p.narrow * t); return [Math.cos(a) * r, t * p.height + p.thick, Math.sin(a) * r]; }); return tube(pts, {radius: p.thick, sides: p.sides, taper: p.taper}); }},
  loop: {label: 'Weave', hint: 'Endless woven loops', params: [num('p', 'Around', 1, 9, 1, 3), num('q', 'Through', 1, 9, 1, 2), num('radius', 'Size', .1, 3, .01, .6), num('wide', 'Weave', .05, 1, .01, .42), num('thick', 'Thickness', .01, .5, .005, .12), num('sides', 'Sides', 3, 24, 1, 14)],
    build(p) { const n = 60 * Math.max(p.p, p.q), pts = Array.from({length: n}, (_, i) => { const a = i / n * TAU, r = p.radius * (1 + p.wide * Math.cos(p.q * a)); return [r * Math.cos(p.p * a), p.radius * (p.wide * Math.sin(p.q * a) + 1), r * Math.sin(p.p * a)]; }); return tube(pts, {radius: p.thick, sides: p.sides, closed: true}); }},
  path: {label: 'Tube', hint: 'A pipe along points', needs: 'points', params: [num('thick', 'Thickness', .005, 1, .005, .08), num('taper', 'Taper', 0, 1, .01, 0), num('sides', 'Sides', 3, 24, 1, 12), {k: 'closed', label: 'Join the ends', type: 'bool', def: false}], build(p) { const q = line(p.points, null); if (!q) throw new Error('a tube needs points: [[x,y,z], …].'); return tube(curve(q.map(v => [v[0], v[1], v[2] || 0]), 8, p.closed), {radius: p.thick, sides: p.sides, closed: p.closed, taper: p.taper}); }},
  terrain: {label: 'Terrain', hint: 'Hills, islands and mountains', params: [num('size', 'Width', .5, 40, .1, 4), num('height', 'Height', 0, 4, .01, .9), num('scale', 'Hills', .5, 10, .05, 2.4), num('rough', 'Roughness', 1, 7, 1, 5), num('island', 'Island', 0, 1, .01, .7), num('steps', 'Terraces', 0, 14, 1, 0), num('detail', 'Detail', 8, 180, 1, 90), num('seed', 'Seed', 0, 99, 1, 7)],
    build(p) { const n = p.detail, P = [], T = [], U = [], uv = [], b = -p.size * .04, H = (x, z) => { const u = x * p.scale + 9.3, v = z * p.scale + 4.1; let h = fbm(u, v, .5, p.seed, p.rough) * .5 + .5; h = h * .55 + (1 - Math.abs(fbm(u * .8, v * .8, 7.5, p.seed + 40, p.rough)) * 2.2) * .45; const d = Math.max(Math.abs(x), Math.abs(z)) * 2, r = Math.hypot(x, z) * 2, f = 1 - p.island * smooth(.35, 1, Math.max(r, d * .9)); h = Math.max(0, h * f - p.island * .12); if (p.steps) h = Math.round(h * p.steps) / p.steps * .8 + h * .2; return h * p.height; };
      const tri = (...v) => { T.push(...v); for (const i of v) U.push(...uv[i]); }, put = (x, y, z) => { P.push(x * p.size, y, z * p.size); uv.push([x + .5, .5 - z]); return P.length / 3 - 1; };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n - .5, z = j / n - .5; put(x, H(x, z), z); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + n + 1; tri(a, c, a + 1); tri(a + 1, c, c + 1); }
      const ring = []; for (let i = 0; i < n; i++) ring.push(i); for (let j = 0; j < n; j++) ring.push(j * (n + 1) + n); for (let i = n; i > 0; i--) ring.push(n * (n + 1) + i); for (let j = n; j > 0; j--) ring.push(j * (n + 1));
      const low = ring.map(v => put(P[v * 3] / p.size, b, P[v * 3 + 2] / p.size)), mid = put(0, b, 0); ring.forEach((v, i) => { const k = (i + 1) % ring.length; tri(v, ring[k], low[k]); tri(v, low[k], low[i]); tri(mid, low[i], low[k]); }); return pack(P, T, U); }},
  rock: {label: 'Rock', hint: 'A new stone every seed', params: [num('size', 'Size', .1, 5, .01, 1), num('rough', 'Roughness', 0, 1, .01, .5), num('flat', 'Flat faces', 0, 24, 1, 12), num('squash', 'Squash', .3, 1.5, .01, .8), num('seed', 'Seed', 0, 99, 1, 3)],
    build(p) { const n = 34, P = [], T = [], r = rng(p.seed + 5), cut = Array.from({length: p.flat}, () => { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, z, Math.sin(a) * s, .62 + r() * .3]; }), R = (x, y, z) => { let d = 1; for (const c of cut) { const k = x * c[0] + y * c[1] + z * c[2]; if (k > 0) d = Math.min(d, c[3] / k); } return d * (1 + fbm(x * 2.2, y * 2.2, z * 2.2, p.seed, 5) * p.rough * .5) * p.size / 2; };
      const put = (x, y, z) => { const d = R(x, y, z); P.push(x * d, (y * d) * p.squash + p.size * .4 * p.squash, z * d); }; put(0, -1, 0); for (let j = 1; j < n; j++) for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, b = j / n * Math.PI; put(Math.cos(a) * Math.sin(b), -Math.cos(b), -Math.sin(a) * Math.sin(b)); } put(0, 1, 0);
      const w = n * 2, at = (j, i) => 1 + (j - 1) * w + i % w, top = P.length / 3 - 1; for (let i = 0; i < w; i++) { T.push(0, at(1, i + 1), at(1, i), top, at(n - 1, i), at(n - 1, i + 1)); for (let j = 1; j < n - 1; j++) T.push(at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j + 1, i)); } return pack(P, T); }},
};
/* words to coverage, in the page */
export function raster(text, font, gap) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently: true}), lines = text.split('\n').slice(0, 6); let s = 200; const f = () => { g.font = font.replace('{s}', s); }, wide = t => gap ? [...t].reduce((w, x) => w + g.measureText(x).width + gap * s, 0) : g.measureText(t).width;
  f(); let W = Math.max(1, ...lines.map(wide)); if (W > 2600) { s = Math.max(24, Math.floor(s * 2600 / W)); f(); W = Math.max(...lines.map(wide)); }
  cv.width = Math.ceil(W + s * .8); cv.height = Math.ceil(s * 1.15 * lines.length + s * .5); f(); g.textBaseline = 'alphabetic'; lines.forEach((t, i) => { let x = (cv.width - wide(t)) / 2; const y = s * (1.1 + 1.15 * i); if (!gap) return g.fillText(t, x, y); for (const q of t) { g.fillText(q, x, y); x += g.measureText(q).width + gap * s; } });
  const d = g.getImageData(0, 0, cv.width, cv.height).data, a = new Float32Array(cv.width * cv.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; return {a, w: cv.width, h: cv.height, lines: lines.length};
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* Catmull-Rom through the points */
export function curve(p, k = 6, closed = false) { const n = p.length, out = [], g = i => closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]; for (let i = 0; i < (closed ? n : n - 1); i++) for (let s = 0; s < k; s++) { const t = s / k; out.push(p[0].map((_, q) => { const [a, b, c, d] = [g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); } if (!closed) out.push([...p[n - 1]]); return out; }
/* settings from a file, a link or an agent, kept in range */
export function cleanGen(g) {
  if (!g || !Object.hasOwn(GENS, g.t)) return null; const src = g.p || {}, p = {};
  for (const d of GENS[g.t].params) { const v = src[d.k]; p[d.k] = d.type === 'num' ? (v !== null && v !== '' && Number.isFinite(+v) ? Math.min(d.max, Math.max(d.min, d.step >= 1 ? Math.round(+v) : +v)) : d.def) : d.type === 'pick' ? (d.options.includes(v) ? v : d.def) : d.type === 'text' ? (typeof v === 'string' && v.trim() ? v.slice(0, d.max) : d.def) : typeof v === 'boolean' ? v : d.def; }
  if ((g.t === 'lathe' || g.t === 'path') && line(src.points, null)) p.points = line(src.points, null);
  if (g.t === 'logo') p.rings = (Array.isArray(src.rings) ? src.rings : []).slice(0, 300).filter(r => Array.isArray(r) && r.length > 2 && r.length < 4000 && r.every(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])));
  return {t: g.t, p};
}
export const build = (g, env) => GENS[g.t].build(g.p, env);
