// n0ise modeling kit, layer 8b: materials with a surface. One procedural source feeds the preview renderer, GLB textures and the 3D page,
// so a look is the same everywhere and nothing is downloaded.
//   LOOKS                    the material library (colour, metal, roughness, coat, glass, sheen and an optional pattern)
//   PATTERNS                 what a pattern is called and what it does
//   sample(kind, u, v)       one point of a tileable pattern -> {k, s, r, h}: k mixes colour 1 to 2, s shades, r adds roughness, h is height 0..1
//   bake(material, size)     colour, roughness/metal and normal maps as plain pixels
//   boxUV(mesh, unit, spec)  texture coordinates in real size, grain along the part
const fr = v => v - Math.floor(v), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (i, n) => ((i % n) + n) % n;
function vn(x, y, px, py, s) { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => hash(wrap(i, px), wrap(j, py), s); return mix(mix(h(xi, yi), h(xi + 1, yi), u), mix(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
const fbm = (u, v, fx, fy, oct = 4, s = 0) => { let a = 0.5, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * vn(u * fx, v * fy, fx, fy, s + i * 17); n += a; a *= 0.5; fx *= 2; fy *= 2; } return t / n; };
function cells(u, v, nx, ny, s, jitter = 1) { const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = wrap(xi + i, nx), cy = wrap(yi + j, ny), px = xi + i + 0.5 + (hash(cx, cy, s) - 0.5) * jitter, py = yi + j + 0.5 + (hash(cx, cy, s + 9) - 0.5) * jitter, d = Math.hypot(px - x, py - y); if (d < a) { b = a; a = d; id = hash(cx, cy, s + 21); } else if (d < b) b = d; } return { a, b, id }; }
const P = (k = 0, s = 1, r = 0, h = 0.5) => ({ k, s, r, h });
const woodAt = (u, v, seed = 0) => { const w = fbm(u, v, 3, 1, 3, seed) + 0.12 * fbm(u, v, 14, 2, 3, seed + 5), ring = Math.abs(fr(w * 7) * 2 - 1), fine = fbm(u, v, 90, 3, 3, seed + 9), pore = sm(0.62, 0.8, fbm(u, v, 140, 6, 2, seed + 13)); return P(cl(ring * 0.65 + (fine - 0.5) * 0.7), 1 - pore * 0.16 + (fine - 0.5) * 0.1, (fine - 0.5) * 0.12 + pore * 0.08, 0.6 - pore * 0.5 - ring * 0.08); };
const brickAt = (u, v, nx, ny, gap, off = 0.5) => { const row = Math.floor(v * ny), x = u * nx + (row % 2) * off, bx = wrap(Math.floor(x), nx), a = fr(x), b = fr(v * ny), e = Math.min(Math.min(a, 1 - a) * ny / nx * (nx / ny) / gap[0], Math.min(b, 1 - b) / gap[1]); return { e, id: hash(bx, row, 3), id2: hash(bx, row, 8), a, b }; };

const DEFS = {
  plain: ['Unpatterned base for layered weathering', () => P()],
  flake: ['Fine metallic paint flakes; a polished coat stays separate', (u, v) => { const c = cells(u, v, 168, 168, 19), fleck = 1 - sm(0.08, 0.20, c.a); return P(fleck * 0.18, 0.995 + fleck * 0.03, (0.5 - fleck) * 0.045, 0.5 + 0.10 * fleck); }],
  zinc: ['Mottled crystalline galvanised steel', (u, v) => { const c = cells(u, v, 14, 14, 45), e = sm(0.02, 0.10, c.b - c.a), g = fbm(u, v, 32, 32, 3, 17); return P(c.id * 0.85, 0.91 + 0.13 * c.id + (g - 0.5) * 0.09, (g - 0.5) * 0.12 + (1 - e) * 0.04, 0.43 + 0.25 * e + 0.1 * g); }],
  rubbergrain: ['Pebbled moulded rubber and tyre sidewalls', (u, v) => { const c = cells(u, v, 48, 48, 26), e = sm(0.03, 0.34, c.b - c.a), n = fbm(u, v, 32, 32, 3, 32); return P(0.2 + c.id * 0.32, 0.94 + 0.08 * n, (n - 0.5) * 0.12, 0.28 + 0.62 * e); }],
  vinylgrain: ['Embossed fine vinyl grain', (u, v) => { const c = cells(u, v, 44, 44, 7), e = sm(0.025, 0.18, c.b - c.a), n = fbm(u, v, 8, 8, 4, 50); return P(0.08 + 0.16 * n, 0.96 + 0.05 * e, (n - 0.5) * 0.05, 0.3 + 0.6 * e); }],
  wood: ['Timber grain, along the part', (u, v) => woodAt(u, v)],
  planks: ['Boards with thin joints', (u, v) => { const n = 4, i = Math.floor(u * n), a = fr(u * n), o = hash(i, 2, 4), j = Math.floor(fr(v + o) * 2), g = woodAt(fr(u * 0.5 + hash(i, j, 6)), fr(v + o), 3), e = Math.min(a, 1 - a) / 0.018, e2 = Math.abs(fr(fr(v + o) * 2 + 0.5) - 0.5) / 0.004, m = sm(0, 1, Math.min(e, e2)); return P(g.k, g.s * mix(0.35, 0.86 + 0.24 * hash(i, j, 11), m), g.r, g.h * 0.3 + 0.7 * m); }],
  parquet: ['Small blocks laid in a basket weave', (u, v) => { const n = 4, x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), t = (i + j) % 2, a = fr(x), b = fr(y), p = t ? a : b, q = t ? b : a, s = Math.floor(p * 4), g = woodAt(fr(p * 0.25 + hash(i, j, s)), fr(q * 0.25 + hash(i, j, s + 5)), 7), e = Math.min(Math.min(fr(p * 4), 1 - fr(p * 4)) / 0.05, Math.min(q, 1 - q) / 0.0125), m = sm(0, 1, e); return P(g.k, g.s * mix(0.45, 0.82 + 0.3 * hash(i * 5 + s, j, 12), m), g.r, 0.3 * g.h + 0.7 * m); }],
  brushed: ['Fine lines from a brushing wheel', (u, v) => { const n = fbm(u, v, 220, 2, 3, 1); return P(0, 0.93 + n * 0.14, (n - 0.5) * 0.3, n); }],
  concrete: ['Cast concrete with small pores', (u, v) => { const n = fbm(u, v, 4, 4, 5, 2), c = cells(u, v, 22, 22, 5), hole = 1 - sm(0.06, 0.13, c.a + (c.id < 0.75 ? 1 : 0)); return P(cl((n - 0.35) * 1.6), 1 - hole * 0.4, (n - 0.5) * 0.15, 0.7 + (n - 0.5) * 0.3 - hole * 0.6); }],
  brick: ['Bricks in running bond, colour 2 is mortar', (u, v) => { const b = brickAt(u, v, 4, 12, [0.045, 0.12]), m = sm(0.75, 1.1, b.e + (fbm(u, v, 40, 40, 3, 4) - 0.5) * 0.5), n = fbm(u, v, 30, 30, 4, 6); return P(1 - m, mix(0.92 + n * 0.16, 0.7 + b.id * 0.42 + (n - 0.5) * 0.3, m), 0.05 * n, m * (0.72 + n * 0.28)); }],
  tiles: ['Square tiles, colour 2 is grout', (u, v) => { const n = 4, a = fr(u * n), b = fr(v * n), e = Math.min(a, 1 - a, b, 1 - b), m = sm(0.02, 0.035, e), id = hash(Math.floor(u * n), Math.floor(v * n), 4); return P(1 - m, mix(1, 0.94 + id * 0.1, m), (1 - m) * 0.6, m * (0.9 + 0.1 * sm(0.03, 0.12, e))); }],
  subway: ['Long glazed tiles in running bond, colour 2 is grout', (u, v) => { const b = brickAt(u, v, 4, 8, [0.02, 0.04]), m = sm(0.8, 1.2, b.e); return P(1 - m, mix(1, 0.95 + b.id * 0.08, m), (1 - m) * 0.6, m * (0.8 + 0.2 * sm(1, 4, b.e))); }],
  hexagons: ['Hexagon tiles, colour 2 is grout', (u, v) => { const nx = 6, ny = 4, x = u * nx, y = v * ny * 1.7320508, h = (px, py) => { const qx = Math.abs(px), qy = Math.abs(py); return Math.max(qx, qx * 0.5 + qy * 0.8660254); }, a = [fr(x) - 0.5, (y / 1.7320508 - Math.floor(y / 1.7320508) - 0.5) * 1.7320508], b = [fr(x + 0.5) - 0.5, (y / 1.7320508 + 0.5 - Math.floor(y / 1.7320508 + 0.5) - 0.5) * 1.7320508], A = h(...a), B = h(...b), d = Math.min(A, B), m = 1 - sm(0.455, 0.475, d), id = A < B ? hash(Math.floor(x), Math.floor(y / 1.7320508), 1) : hash(wrap(Math.floor(x + 0.5), nx), wrap(Math.floor(y / 1.7320508 + 0.5), ny), 2); return P(1 - m, mix(1, 0.93 + id * 0.12, m), (1 - m) * 0.5, m); }],
  checker: ['Checks in two colours', (u, v) => P((Math.floor(u * 8) + Math.floor(v * 8)) % 2, 1, 0, 0.5)],
  stripes: ['Stripes in two colours', (u, v) => P(fr(u * 8) < 0.5 ? 0 : 1, 1, 0, 0.5)],
  dots: ['Dots of colour 2', (u, v) => { const n = 8, d = Math.hypot(fr(u * n) - 0.5, fr(v * n) - 0.5); return P(1 - sm(0.27, 0.29, d), 1, 0, 0.5); }],
  leather: ['Creased hide', (u, v) => { const c = cells(u + (fbm(u, v, 6, 6, 2, 3) - 0.5) * 0.02, v, 34, 34, 2), e = sm(0.02, 0.3, c.b - c.a), n = fbm(u, v, 5, 5, 4, 8); return P(cl(n * 0.8), 0.82 + 0.2 * e, 0.12 * (1 - e), e * 0.85 + 0.15 * c.id); }],
  weave: ['Plain woven cloth, colour 2 is the crossing thread', (u, v) => { const n = 40, x = u * n, y = v * n, t = (Math.floor(x) + Math.floor(y)) % 2, a = fr(x) - 0.5, b = fr(y) - 0.5, h = t ? Math.cos(a * Math.PI) * (0.6 + 0.4 * Math.cos(b * Math.PI)) : Math.cos(b * Math.PI) * (0.6 + 0.4 * Math.cos(a * Math.PI)); return P(t, 0.68 + 0.36 * h, 0, h); }],
  denim: ['Twill with a pale cross thread', (u, v) => { const n = 60, x = u * n, y = v * n, t = wrap(Math.floor(x) + Math.floor(y), 3) === 0 ? 1 : 0, h = Math.cos((fr(x) - 0.5) * 2.4) * Math.cos((fr(y) - 0.5) * 2), f = fbm(u, v, 60, 4, 3, 2); return P(t * 0.75 + (f - 0.5) * 0.3, 0.75 + 0.3 * h, 0, h); }],
  knit: ['Knitted stitches', (u, v) => { const nx = 16, ny = 20, x = fr(u * nx), y = v * ny, s = x < 0.5 ? x * 2 : 2 - x * 2, l = fr(y + s * 0.55) - 0.5, h = Math.max(0, 1 - Math.pow(Math.abs(l) * 2.1, 2.2)) * sm(0, 0.25, Math.min(s, 1.08 - s)); return P(0, 0.55 + 0.5 * h, 0, h); }],
  carbon: ['2 by 2 twill carbon fibre', (u, v) => { const n = 16, x = u * n, y = v * n, t = wrap(Math.floor(x) + Math.floor(y), 4) < 2, a = t ? fr(x) : fr(y), f = Math.abs(fr((t ? x : y) * 8) - 0.5), h = Math.sin(a * Math.PI); return P(t ? 0 : 1, 0.85 + 0.2 * h - f * 0.1, t ? 0 : 0.12, h * 0.6 + 0.2); }],
  marble: ['Veined stone, colour 2 is the vein', (u, v) => { const w = fbm(u, v, 3, 3, 5, 4), a = Math.abs(fr(u + 2 * v + w * 1.8) * 2 - 1), b = Math.abs(fr(2 * u - v + fbm(u, v, 4, 4, 5, 31) * 2.2) * 2 - 1), n = fbm(u, v, 5, 5, 5, 40), k = Math.pow(1 - a, 14) * 0.95 + Math.pow(1 - b, 26) * 0.6 + sm(0.55, 0.9, n) * 0.25; return P(cl(k), 1, 0, 0.5); }],
  terrazzo: ['Stone chips in cement, colour 2 tints the chips', (u, v) => { const c = cells(u, v, 13, 13, 6), f = cells(u, v, 34, 34, 16), big = sm(0.05, 0.1, c.b - c.a) * (c.id > 0.35 ? 1 : 0) * (1 - sm(0.32, 0.4, c.a)), small = f.id > 0.7 ? 1 - sm(0.2, 0.28, f.a) : 0, m = Math.max(big, small), id = big > small ? c.id : f.id; return P(m * (0.35 + 0.65 * fr(id * 7)), mix(1, 0.6 + 0.6 * fr(id * 13), m), -0.05 * m, 0.5); }],
  granite: ['Speckled stone', (u, v) => { const a = cells(u, v, 60, 60, 3), b = cells(u, v, 28, 28, 13), n = fbm(u, v, 8, 8, 4, 3); return P(cl(a.id * 0.75 + (b.id > 0.7 ? 0.45 : 0) - 0.2), 0.7 + 0.45 * fr(a.id * 9) + (n - 0.5) * 0.2, 0, 0.5); }],
  stone: ['Rough natural rock', (u, v) => { const n = fbm(u, v, 5, 5, 6, 2), c = cells(u + n * 0.1, v + n * 0.1, 7, 7, 4), e = sm(0, 0.25, c.b - c.a); return P(cl(n * 1.2 - 0.2), 0.72 + 0.4 * n, 0, cl(n * 0.7 + e * 0.3)); }],
  cobble: ['Rounded paving stones, colour 2 is the joint', (u, v) => { const c = cells(u, v, 7, 7, 9, 0.75), e = c.b - c.a, m = sm(0.05, 0.2, e), n = fbm(u, v, 30, 30, 4, 2); return P(1 - m, mix(0.8, 0.72 + c.id * 0.4 + (n - 0.5) * 0.3, m), 0, cl(sm(0, 0.6, e) * 0.9 + n * 0.1)); }],
  rust: ['Metal with rust, colour 2 is the rust', (u, v) => { const n = fbm(u, v, 4, 4, 6, 7), k = sm(0.42, 0.56, n), f = fbm(u, v, 40, 40, 3, 9); return { ...P(k, 0.8 + f * 0.4, k * 0.45, 0.4 + k * (0.2 + f * 0.4)), m: 1 - k }; }],
  hammered: ['Small round dents', (u, v) => { const c = cells(u, v, 14, 14, 5, 0.8); return P(0, 0.96 + c.id * 0.06, 0, cl(c.a * 1.25)); }],
  tread: ['Raised diamond tread plate', (u, v) => { const n = 8, x = u * n, y = v * n, t = (Math.floor(x) + Math.floor(y)) % 2, a = fr(x) - 0.5, b = fr(y) - 0.5, p = t ? a + b : a - b, q = t ? a - b : a + b, h = 1 - sm(0.75, 1, Math.hypot(p / 0.62, q / 0.17)); return P(0, 0.94 + 0.08 * h, -0.08 * h, h); }],
  corrugated: ['Rolled sheet waves', (u, v) => { const h = 0.5 + 0.5 * Math.cos(u * 10 * Math.PI * 2); return P(0, 0.88 + 0.12 * h, 0, h); }],
  perforated: ['Round holes punched in a sheet, colour 2 shows through', (u, v) => { const n = 12, y = v * n, x = u * n + (Math.floor(y) % 2) * 0.5, d = Math.hypot(fr(x) - 0.5, fr(y) - 0.5), k = 1 - sm(0.27, 0.31, d); return P(k, 1, k * 0.5, 1 - k); }],
  panels: ['Machine panel lines, colour 2 is the seam', (u, v) => { let x0 = 0, y0 = 0, w = 1, h = 1, s = 1; for (let i = 0; i < 5; i++) { const r = hash(s, i, 3); if (i > 2 && r < 0.3) break; if (w > h || (w === h && r > 0.5)) { w /= 2; s = s * 2 + (u >= x0 + w ? 1 : 0); if (u >= x0 + w) x0 += w; } else { h /= 2; s = s * 2 + (v >= y0 + h ? 1 : 0); if (v >= y0 + h) y0 += h; } } const e = Math.min(u - x0, x0 + w - u, v - y0, y0 + h - v), m = sm(0.003, 0.007, e), bx = Math.min(Math.abs(u - x0 - 0.02), Math.abs(x0 + w - u - 0.02)), by = Math.min(Math.abs(v - y0 - 0.02), Math.abs(y0 + h - v - 0.02)), bolt = 1 - sm(0.004, 0.006, Math.hypot(bx, by)); return P(1 - m, 0.9 + 0.16 * hash(s, 1, 2) - bolt * 0.25, 0.1 * hash(s, 2, 2), m - bolt * 0.4); }],
  scales: ['Overlapping scales or shingles', (u, v) => { const n = 8, m = 16, y = v * m, top = Math.floor(y) + 1; for (let j = top; j >= top - 1; j--) { const x = u * n + (wrap(j, 2) ? 0.5 : 0), a = fr(x) - 0.5, b = (y - j) * 0.5, d = b < 0 ? Math.hypot(a, b) : Math.abs(a); if (d > 0.5) continue; const e = sm(0, 0.05, 0.5 - d), id = hash(wrap(Math.floor(x), n), wrap(j, m), 4); return P(1 - e, 0.72 + id * 0.3 - Math.max(0, b) * 0.35, 0, cl(0.8 - b * 0.9) * e); } return P(1); }],
  bark: ['Deep vertical cracks', (u, v) => { const w = (fbm(u, v, 4, 4, 3, 3) - 0.5) * 0.12, c = cells(u + w, v, 11, 4, 5), e = sm(0.02, 0.3, c.b - c.a), n = fbm(u, v, 40, 12, 4, 6); return P(1 - e, 0.7 + 0.35 * n, 0, cl(e * 0.8 + n * 0.25)); }],
  cracked: ['Dry cracked ground, colour 2 is the crack', (u, v) => { const n = fbm(u, v, 8, 8, 4, 2), c = cells(u + n * 0.04, v + n * 0.04, 8, 8, 3), m = sm(0.015, 0.06, c.b - c.a); return P(1 - m, 0.86 + c.id * 0.16 + (n - 0.5) * 0.25, 0, m * (0.85 + n * 0.15)); }],
  grain: ['Fine even grain: sand, stipple, powder coat', (u, v) => { const n = vn(u * 150, v * 150, 150, 150, 3), m = fbm(u, v, 5, 5, 4, 8); return P(cl(n * 0.6 + (m - 0.5) * 0.7), 0.95 + n * 0.08, 0, n); }],
  grass: ['Short blades seen from above', (u, v) => { const a = fbm(u, v, 90, 14, 3, 1), b = fbm(u, v, 16, 80, 3, 5), n = fbm(u, v, 5, 5, 4, 7), t = Math.max(a, b); return P(cl((t - 0.4) * 1.6 + (n - 0.5) * 0.5), 0.6 + 0.6 * t, 0, t); }],
  plaster: ['Hand trowelled wall', (u, v) => { const n = fbm(u, v, 5, 7, 6, 3), w = Math.abs(fr(n * 3) - 0.5) * 2; return P(cl((n - 0.4) * 0.8), 0.97 + (n - 0.5) * 0.08, 0, 0.6 * n + 0.4 * w); }]
};
export const PATTERNS = Object.fromEntries(Object.entries(DEFS).map(([k, v]) => [k, v[0]]));
export const sample = (kind, u, v) => (DEFS[kind] || DEFS.grain)[1](fr(u), fr(v));

// name: [group, colour, metal, roughness, {pattern, color2, scale (metres per repeat), bump (millimetres deep), coat, coat_rough, glass, ior, sheen, iridescence, emit, opacity}]
export const LOOKS = {
  oak: ['Wood', '#c79a62', 0, .55, { pattern: 'wood', color2: '#a87643', scale: .5, bump: .25 }], walnut: ['Wood', '#6f4a30', 0, .5, { pattern: 'wood', color2: '#472b1b', scale: .5, bump: .25 }], pine: ['Wood', '#dfb981', 0, .6, { pattern: 'wood', color2: '#c4935a', scale: .45, bump: .2 }], ebony: ['Wood', '#2b211c', 0, .38, { pattern: 'wood', color2: '#171210', scale: .4, bump: .15 }], cherry: ['Wood', '#a55a38', 0, .45, { pattern: 'wood', color2: '#7d3d24', scale: .5, bump: .15 }], 'lacquered wood': ['Wood', '#8a4e2c', 0, .5, { pattern: 'wood', color2: '#5d2f18', scale: .5, bump: .05, coat: 1, coat_rough: .06 }], floorboards: ['Wood', '#b78a5b', 0, .5, { pattern: 'planks', color2: '#94683d', scale: .8, bump: 1.5 }], parquet: ['Wood', '#b98852', 0, .4, { pattern: 'parquet', color2: '#8f6035', scale: 1.2, bump: .8 }], bark: ['Wood', '#6d5745', 0, .95, { pattern: 'bark', color2: '#2f251d', scale: .5, bump: 14 }],
  steel: ['Metal', '#b9bec4', 1, .32], 'brushed steel': ['Metal', '#c3c7cc', 1, .36, { pattern: 'brushed', scale: .3, bump: .03 }], 'dark steel': ['Metal', '#4b4f55', 1, .42], chrome: ['Metal', '#eef0f2', 1, .05], gold: ['Metal', '#f0c060', 1, .22], 'brushed gold': ['Metal', '#e6b45a', 1, .36, { pattern: 'brushed', scale: .3, bump: .03 }], 'rose gold': ['Metal', '#e7a894', 1, .24], silver: ['Metal', '#e4e6e9', 1, .2], copper: ['Metal', '#d08058', 1, .28], brass: ['Metal', '#cda24a', 1, .3], bronze: ['Metal', '#8c6239', 1, .4], titanium: ['Metal', '#8f8c88', 1, .42], 'cast iron': ['Metal', '#3a3b3d', .9, .7, { pattern: 'grain', color2: '#2c2d2f', scale: .15, bump: .3 }], 'hammered copper': ['Metal', '#cf7d52', 1, .26, { pattern: 'hammered', scale: .25, bump: 2 }], 'tread plate': ['Metal', '#a4a8ad', 1, .4, { pattern: 'tread', scale: .3, bump: 1.8 }], corrugated: ['Metal', '#a9adb2', 1, .45, { pattern: 'corrugated', scale: .76, bump: 18 }], perforated: ['Metal', '#b4b8bd', 1, .4, { pattern: 'perforated', color2: '#101113', scale: .12, bump: 1 }], 'rusty steel': ['Metal', '#767a7e', 1, .45, { pattern: 'rust', color2: '#8a4522', scale: 1, bump: .6 }], 'anodised blue': ['Metal', '#2f62c9', 1, .32], 'hull panels': ['Metal', '#8f959c', .85, .42, { pattern: 'panels', color2: '#22252a', scale: 2, bump: 3 }],
  marble: ['Stone', '#ece9e4', 0, .22, { pattern: 'marble', color2: '#7d7f86', scale: 1.2, coat: .4, coat_rough: .06 }], 'black marble': ['Stone', '#17181b', 0, .2, { pattern: 'marble', color2: '#cfc4ad', scale: 1.2, coat: .5, coat_rough: .05 }], granite: ['Stone', '#9b9793', 0, .4, { pattern: 'granite', color2: '#3c3b3d', scale: .4 }], terrazzo: ['Stone', '#e5dfd4', 0, .35, { pattern: 'terrazzo', color2: '#a9553d', scale: .6 }], concrete: ['Stone', '#a5a39e', 0, .85, { pattern: 'concrete', color2: '#8d8b87', scale: 1, bump: 1.2 }], 'dark concrete': ['Stone', '#5a5a5b', 0, .85, { pattern: 'concrete', color2: '#444446', scale: 1, bump: 1.2 }], rock: ['Stone', '#8a847b', 0, .92, { pattern: 'stone', color2: '#5a554e', scale: 1.5, bump: 40 }], cobbles: ['Stone', '#857f78', 0, .8, { pattern: 'cobble', color2: '#3d3934', scale: 1, bump: 22 }], slate: ['Stone', '#454b52', 0, .6, { pattern: 'stone', color2: '#343a41', scale: .8, bump: 5 }], 'cracked earth': ['Stone', '#a98763', 0, .95, { pattern: 'cracked', color2: '#4d3826', scale: 1.5, bump: 20 }],
  brick: ['Building', '#a4533a', 0, .88, { pattern: 'brick', color2: '#c0b7aa', scale: .9, bump: 8 }], 'white brick': ['Building', '#e2dfd8', 0, .8, { pattern: 'brick', color2: '#cfcbc2', scale: .9, bump: 8 }], plaster: ['Building', '#e9e5dc', 0, .92, { pattern: 'plaster', color2: '#dcd6ca', scale: 1.4, bump: 2 }], 'white tiles': ['Building', '#f0efeb', 0, .14, { pattern: 'tiles', color2: '#b9b5ad', scale: .6, bump: 1.6 }], 'subway tiles': ['Building', '#f1f0ec', 0, .1, { pattern: 'subway', color2: '#a7a39b', scale: .8, bump: 2 }], 'hex tiles': ['Building', '#2f3a40', 0, .25, { pattern: 'hexagons', color2: '#c9c5bc', scale: .4, bump: 1.4 }], 'checker floor': ['Building', '#f0eee9', 0, .2, { pattern: 'checker', color2: '#1a1a1c', scale: 2.4 }], shingles: ['Building', '#5b5e63', 0, .85, { pattern: 'scales', color2: '#2f3135', scale: 2, bump: 12 }], asphalt: ['Building', '#4a4a4c', 0, .95, { pattern: 'granite', color2: '#29292b', scale: .5, bump: 2 }], 'terracotta tiles': ['Building', '#b9643f', 0, .75, { pattern: 'tiles', color2: '#8d7a68', scale: 1.2, bump: 3 }],
  'plastic white': ['Plastic', '#efefed', 0, .38], 'plastic black': ['Plastic', '#1b1b1d', 0, .4], 'plastic red': ['Plastic', '#c5281f', 0, .36], 'plastic blue': ['Plastic', '#2458b8', 0, .36], 'plastic yellow': ['Plastic', '#efb71f', 0, .36], 'textured plastic': ['Plastic', '#2a2b2e', 0, .6, { pattern: 'grain', color2: '#242528', scale: .1, bump: .15 }], rubber: ['Plastic', '#1d1d1e', 0, .9], silicone: ['Plastic', '#d9dadb', 0, .55, { sheen: .4 }], 'carbon fibre': ['Plastic', '#1c1d20', .35, .38, { pattern: 'carbon', color2: '#34363b', scale: .08, bump: .1, coat: 1, coat_rough: .04 }],
  'car paint': ['Gloss', '#b3121b', .55, .38, { coat: 1, coat_rough: .03 }], 'car paint black': ['Gloss', '#0c0c0e', .5, .35, { coat: 1, coat_rough: .03 }], ceramic: ['Gloss', '#f3f2ee', 0, .24, { coat: 1, coat_rough: .04 }], porcelain: ['Gloss', '#f7f6f2', 0, .12, { coat: 1, coat_rough: .02 }], 'piano black': ['Gloss', '#060607', 0, .12, { coat: 1, coat_rough: .01 }], pearl: ['Gloss', '#f2ece4', 0, .3, { iridescence: 1, coat: .6 }],
  glass: ['Glass', '#ffffff', 0, .02, { glass: 1, ior: 1.5 }], 'frosted glass': ['Glass', '#ffffff', 0, .45, { glass: 1, ior: 1.5 }], 'smoked glass': ['Glass', '#6d7178', 0, .04, { glass: 1, ior: 1.5 }], 'green glass': ['Glass', '#7fc79a', 0, .04, { glass: 1, ior: 1.5 }], 'amber glass': ['Glass', '#e79a3a', 0, .06, { glass: .92, ior: 1.52 }], water: ['Glass', '#cfe6ea', 0, .03, { glass: 1, ior: 1.33 }], ice: ['Glass', '#d6f1ff', 0, .2, { glass: .95, ior: 1.31 }],
  leather: ['Fabric', '#7c4a2c', 0, .55, { pattern: 'leather', color2: '#5e341d', scale: .15, bump: .5 }], 'black leather': ['Fabric', '#201d1c', 0, .48, { pattern: 'leather', color2: '#141212', scale: .15, bump: .5 }], linen: ['Fabric', '#d9cfbd', 0, .95, { pattern: 'weave', color2: '#c9bda7', scale: .06, bump: .4, sheen: .3 }], canvas: ['Fabric', '#b7a98d', 0, .95, { pattern: 'weave', color2: '#a39474', scale: .08, bump: .5 }], denim: ['Fabric', '#2f4a73', 0, .92, { pattern: 'denim', color2: '#93a7c2', scale: .06, bump: .3, sheen: .2 }], wool: ['Fabric', '#c9bfae', 0, 1, { pattern: 'knit', scale: .12, bump: 2, sheen: .6 }], velvet: ['Fabric', '#5a1030', 0, .95, { sheen: 1 }], paper: ['Fabric', '#f1ede4', 0, .95, { pattern: 'grain', color2: '#e9e4d8', scale: .1, bump: .05 }], cardboard: ['Fabric', '#b98f61', 0, .95, { pattern: 'grain', color2: '#a97f52', scale: .2, bump: .1 }],
  grass: ['Nature', '#5f8a3a', 0, .95, { pattern: 'grass', color2: '#8fb455', scale: .5, bump: 12 }], sand: ['Nature', '#d9c296', 0, .97, { pattern: 'grain', color2: '#c6ab7a', scale: .3, bump: .8 }], soil: ['Nature', '#5b4230', 0, .98, { pattern: 'stone', color2: '#38281c', scale: .6, bump: 14 }], snow: ['Nature', '#f4f7fa', 0, .85, { pattern: 'grain', color2: '#e6edf4', scale: .5, bump: 1, sheen: .3 }], leaf: ['Nature', '#4b7a34', 0, .55, { sheen: .2 }], bone: ['Nature', '#e6dcc4', 0, .6], skin: ['Nature', '#c98f6f', 0, .55, { sheen: .25 }], scales: ['Nature', '#3f6d55', .2, .4, { pattern: 'scales', color2: '#1d3a2c', scale: .25, bump: 3 }], clay: ['Nature', '#b9735a', 0, .95], wax: ['Nature', '#efe2c0', 0, .45, { coat: .2, coat_rough: .4 }],
  lamp: ['Glow', '#fff1d6', 0, .5, { emit: 1 }], 'screen glow': ['Glow', '#8fc7ff', 0, .4, { emit: .9 }], ember: ['Glow', '#ff5a1f', 0, .7, { emit: 1 }]
};
// Layered weathering remains opt-in: these presets add distinct base surfaces, not weather.
Object.assign(LOOKS, {
  'fleet paint': ['Gloss', '#3f6977', 0.38, 0.31, { pattern: 'flake', color2: '#547b87', scale: 0.45, bump: 0.015, coat: 0.9, coat_rough: 0.06 }],
  'galvanised steel': ['Metal', '#a5adb0', 1, 0.45, { pattern: 'zinc', color2: '#737e86', scale: 0.35, bump: 0.065 }],
  'moulded rubber': ['Plastic', '#212225', 0, 0.85, { pattern: 'rubbergrain', color2: '#313237', scale: 0.16, bump: 0.25 }],
  'embossed vinyl': ['Plastic', '#5c605d', 0, 0.49, { pattern: 'vinylgrain', color2: '#777a76', scale: 0.14, bump: 0.12, coat: 0.12, coat_rough: 0.2 }]
});
export const lookNames = () => Object.keys(LOOKS);
export const findLook = n => LOOKS[String(n).toLowerCase().replace(/[_-]+/g, ' ').trim()] || null;
export const hasPattern = m => !!(m && m.pattern && DEFS[m.pattern.kind]);
// Non-patterned directional materials still need a local tangent projection, not a baked uniform map.
export const projectionPattern = m => hasPattern(m) ? m.pattern : m?.anisotropy > 0 ? {scale:1,grain:m.anisotropyGrain} : null;
export const isRich = m => !!(m && (m.pattern || m.coat || m.glass || m.sheen || m.iridescence || m.anisotropy));

// Optional wear masks layer a second physical surface over a base colour or pattern.
// All masks are periodic (same projection/repeat as the base), seeded, and monotonic in amount.
// They describe VISUAL surface finish, not structural damage or changes to the model mesh.
export const WEATHER = {
  chips: { description: 'Lost paint exposes metallic substrate', color: '#888d92', depth: 0.00020 },
  scuffs: { description: 'Fine crossing abrasion strips gloss and flake', color: '#b2b1ad', depth: 0.00006 },
  dust: { description: 'Dry, matte dust collects in irregular patches', color: '#a49177', depth: 0.00006 },
  runoff: { description: 'Directional aged streaks or rain residue', color: '#58534b', depth: 0.00008 },
};
function wearAt(w, u, v, amount = w.amount) {
  u = fr(u); v = fr(v);
  const s = w.seed, mode = w.kind;
  if (amount <= 0) return 0;
  if (amount >= 1) return 1;
  let n;
  if (mode === 'chips') {
    const broad = fbm(u, v, 5, 5, 3, s), edge = fbm(u, v, 31, 31, 3, s + 23);
    n = 0.61 * broad + 0.39 * edge;
  } else if (mode === 'scuffs') {
    const a = vn(fr(u + v) * 97, v * 5, 97, 5, s), b = vn(fr(u - v) * 67, v * 3, 67, 3, s + 17);
    const fine = Math.max(sm(0.64, 0.96, a), sm(0.80, 0.99, b)), broad = fbm(u, v, 6, 6, 3, s + 45);
    n = fine * (0.42 + 0.58 * sm(0.25, 0.78, broad));
  } else if (mode === 'runoff') {
    const broad = fbm(u, v, 9, 2, 3, s), fine = fbm(u, v, 41, 5, 3, s + 17);
    n = 0.65 * broad + 0.35 * fine;
  } else { // dust
    const broad = fbm(u, v, 4, 4, 4, s), fine = fbm(u, v, 22, 22, 2, s + 30);
    n = 0.75 * broad + 0.25 * fine;
  }
  const score = mode === 'scuffs' ? sm(0.04, 0.77, n) : sm(0.22, 0.79, n);
  const e = mode === 'dust' ? 0.30 : mode === 'runoff' ? 0.20 : 0.055;
  return mix(sm(1 - amount - e, 1 - amount + e, score) * sm(0, 0.12, amount), 1, sm(0.88, 1, amount));
}
// Absolute sRGB, roughness, metallic, physical height (metres), relative clearcoat mask,
// and absolute clearcoat roughness. Used by both procedural texture baking and headless photography.
export function sampleWeathered(m, u, v) {
  const p = m.pattern, w = p.weather, a = w.atlas;
  // Keep the old tiled material calculation bit-identical when no atlas is selected.
  // The base pattern maintains its physical repeat size inside the atlas; only the
  // wear mask is art-directed, and UVs at the atlas boundary stay clamped.
  let mask = 1;
  if (a) { u = cl(u); v = cl(v); mask = zoneMask(w, u, v); u = (u - 0.5) * a[0] / p.scale; v = (v - 0.5) * a[1] / p.scale; }
  // Chip/scuff density thins towards the edge instead of fading a solid grey
  // substrate through the coating. Dry dust/runoff can blend softly.
  const discrete = a && (w.kind === 'chips' || w.kind === 'scuffs');
  const q = sample(p.kind, u, v), k = discrete ? wearAt(w, u, v, w.amount * mask) : wearAt(w, u, v) * mask, base = p.color2 || m.color;
  const c = m.color.map((v, i) => cl(mix(v, base[i], cl(q.k)) * q.s));
  const mode = w.kind, recess = mode === 'chips' || mode === 'scuffs';
  // The exposed substrate can be metal (chips) or the same base under a dull abrasion (scuffs).
  // Dirt/residue are dielectric. A real clearcoat map makes worn areas stop acting freshly lacquered.
  const targetMetal = mode === 'chips' ? w.metallic : mode === 'scuffs' ? m.metallic * (q.m == null ? 1 : q.m) : 0;
  const micro = vn(fr(u) * 128, fr(v) * 128, 128, 128, w.seed + 91) - 0.5;
  const targetRough = mode === 'chips' ? 0.63 : mode === 'scuffs' ? 0.76 : 0.92;
  return {
    color: c.map((v, i) => mix(v, cl(w.color[i] * (1 + micro * (mode === 'chips' ? 0.09 : 0.06))), k)),
    roughness: cl(mix(Math.max(0.04, m.roughness + q.r), targetRough, k), 0.04, 1),
    metallic: cl(mix(m.metallic * (q.m == null ? 1 : q.m), targetMetal, k)),
    height: q.h * p.bump + (recess ? -1 : 1) * w.depth * k,
    coatMask: 1 - k * (mode === 'chips' ? 1 : mode === 'scuffs' ? 0.75 : 0.92),
    coatRoughness: mix(m.coatRoughness || 0, 0.82, k),
  };
}

// The optional clearcoat micro-normal is independent of the base pigment,
// roughness, normal and wear maps. Two staggered periodic gradient-noise fields
// suppress aligned cell-grid artifacts, with smooth wrap at repeat boundaries.
const G8=[[1,0],[0,1],[-1,0],[0,-1],[Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,-Math.SQRT1_2],[Math.SQRT1_2,-Math.SQRT1_2]];
function microGradient(x,y,nx,ny,seed) {
  const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy,
    at=(i,j)=>G8[Math.floor(hash(wrap(ix+i,nx),wrap(iy+j,ny),seed)*8)],
    g00=at(0,0),g10=at(1,0),g01=at(0,1),g11=at(1,1),
    d00=g00[0]*a+g00[1]*b,d10=g10[0]*(a-1)+g10[1]*b,
    d01=g01[0]*a+g01[1]*(b-1),d11=g11[0]*(a-1)+g11[1]*(b-1),
    f=z=>z*z*z*(z*(z*6-15)+10),df=z=>30*z*z*(z-1)*(z-1),
    s=f(a),t=f(b),lo=mix(d00,d10,s),hi=mix(d01,d11,s);
  return [mix(mix(g00[0],g10[0],s)+(d10-d00)*df(a),mix(g01[0],g11[0],s)+(d11-d01)*df(a),t),
    mix(mix(g00[1],g10[1],s),mix(g01[1],g11[1],s),t)+(hi-lo)*df(b)];
}
export function coatMicroNormal(pattern,u,v,foot=[0,0]) {
  const m=pattern.coatMicro, [nx,ny]=m.cells, dims=pattern.weather?.atlas||[pattern.scale,pattern.scale];
  const x=fr(u)*nx,y=fr(v)*ny,g=microGradient(x,y,nx,ny,m.seed),q=microGradient(x+.37,y+.61,nx,ny,m.seed+1729);
  // Suppress sub-pixel detail in analytic CPU photography. Baked maps use the
  // unfiltered slope, and their ordinary texture mipmaps in 3D consumers.
  const fade=1-sm(.20,.50,Math.max(Math.abs(foot[0])*nx,Math.abs(foot[1])*ny)),
    dx=mix(g[0],q[0],.36)*nx*m.depth/dims[0]*fade,
    dy=mix(g[1],q[1],.36)*ny*m.depth/dims[1]*fade,
    l=Math.hypot(dx,dy,1);
  return [-dx/l,-dy/l,1/l];
}
export function checkCoatMicroSize(m,size) {
  const micro=m?.pattern?.coatMicro;
  if (micro && (!Number.isInteger(size)||size<4*Math.max(...micro.cells))) throw new Error('Clearcoat microtexture on "'+m.name+'" needs at least '+(4*Math.max(...micro.cells))+' texture pixels (4 per cell). Raise bake size or reduce coat_micro counts.');
}
function withCoatMicro(b,m) {
  if (!m.pattern.coatMicro) return b;
  const N=b.size, coatNormal=new Uint8Array(N*N*3), by=v=>Math.round(cl(v*.5+.5)*255);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const n=coatMicroNormal(m.pattern,(x+.5)/N,1-(y+.5)/N),i=(y*N+x)*3;
    coatNormal[i]=by(n[0]);coatNormal[i+1]=by(n[1]);coatNormal[i+2]=by(n[2]);
  }
  return {...b,coatNormal};
}

// colour, rough/metal and normal maps for one repeat. `depth` is in metres and scale in metres, so relief has the true slope.
export function bake(m, size = 512) {
  const p = m.pattern;
  checkCoatMicroSize(m,size);
  if (p.weather) return withCoatMicro(bakeWeathered(m, size),m);
  const N = size, color = new Uint8Array(N * N * 3), orm = new Uint8Array(N * N * 3), normal = new Uint8Array(N * N * 3), H = new Float32Array(N * N), a = m.color, b = p.color2 || m.color, by = v => Math.round(cl(v) * 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, q = sample(p.kind, (x + 0.5) / N, 1 - (y + 0.5) / N); H[i] = q.h; for (let k = 0; k < 3; k++) color[i * 3 + k] = by(mix(a[k], b[k], cl(q.k)) * q.s); orm[i * 3] = 255; orm[i * 3 + 1] = by(Math.max(0.04, m.roughness + q.r)); orm[i * 3 + 2] = by(m.metallic * (q.m == null ? 1 : q.m)); }
  const g = p.bump / p.scale * N / 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * g, dy = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * g, l = Math.hypot(dx, dy, 1); normal[i * 3] = by(-dx / l * 0.5 + 0.5); normal[i * 3 + 1] = by(-dy / l * 0.5 + 0.5); normal[i * 3 + 2] = by(1 / l * 0.5 + 0.5); }
  return withCoatMicro({ size: N, color, orm, normal: p.bump > 0 ? normal : null },m);
}
function bakeWeathered(m, N) {
  const p = m.pattern, color = new Uint8Array(N * N * 3), orm = new Uint8Array(N * N * 3), normal = new Uint8Array(N * N * 3), coat = m.coat ? new Uint8Array(N * N * 3) : null, H = new Float32Array(N * N), by = v => Math.round(cl(v) * 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, q = sampleWeathered(m, (x + 0.5) / N, 1 - (y + 0.5) / N);
    H[i] = q.height; for (let k = 0; k < 3; k++) color[i * 3 + k] = by(q.color[k]);
    orm[i * 3] = 255; orm[i * 3 + 1] = by(q.roughness); orm[i * 3 + 2] = by(q.metallic);
    if (coat) { coat[i * 3] = by(q.coatMask); coat[i * 3 + 1] = by(q.coatRoughness); coat[i * 3 + 2] = 255; }
  }
  const g = N / (2 * p.scale), a = p.weather.atlas;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    let dx, dy;
    if (a) {
      const l = Math.max(0, x - 1), r = Math.min(N - 1, x + 1), up = Math.max(0, y - 1), down = Math.min(N - 1, y + 1);
      dx = (H[y * N + r] - H[y * N + l]) * N / (a[0] * Math.max(1, r - l));
      dy = (H[up * N + x] - H[down * N + x]) * N / (a[1] * Math.max(1, down - up));
    } else { dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * g; dy = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * g; }
    const l = Math.hypot(dx, dy, 1);
    normal[i * 3] = by(-dx / l * 0.5 + 0.5); normal[i * 3 + 1] = by(-dy / l * 0.5 + 0.5); normal[i * 3 + 2] = by(1 / l * 0.5 + 0.5);
  }
  return { size: N, color, orm, normal: p.bump > 0 || p.weather.depth > 0 ? normal : null, ...(coat ? { coat } : {}) };
}
// which way a face looks, for box projection: 0 = x, 1 = y, 2 = z, +3 when it faces the negative way
export const faceAxis = n => { const a = Math.abs(n[0]), b = Math.abs(n[1]), c = Math.abs(n[2]); return b >= a - 1e-6 && b >= c - 1e-6 ? (n[1] < 0 ? 4 : 1) : a >= c ? (n[0] < 0 ? 3 : 0) : (n[2] < 0 ? 5 : 2); };
export const longAxis = b => b[1] >= b[0] * 1.02 && b[1] >= b[2] * 1.02 ? 1 : b[0] >= b[2] ? 0 : 2;
// position in metres on a face -> [u, v] in metres. v follows the part's long side, so timber grain runs along a plank.
export function uvAt(p, axis, long) { const s = axis > 2 ? -1 : 1; if (axis % 3 === 1) return long === 0 ? [p[2], p[0] * s] : [p[0], -p[2] * s]; if (axis % 3 === 0) return long === 2 ? [p[1], p[2] * s] : [-p[2] * s, p[1]]; return long === 0 ? [p[1], -p[0] * s] : [p[0] * s, p[1]]; }

// An atlas is centered on the part's projected local bounding box center. Its
// dimensions and all projected positions are in metres; its mask never repeats.
export function projectedUV(pattern, point, axis, grain, center) {
  const uv = uvAt(point, axis, grain), a = pattern.weather?.atlas;
  if (!a) return [uv[0] / pattern.scale, uv[1] / pattern.scale];
  const c = uvAt(center, axis, grain);
  return [(uv[0] - c[0]) / a[0] + 0.5, (uv[1] - c[1]) / a[1] + 0.5];
}
// Localized art direction: overlapping masks max-combine, never multiply or
// wrap. Radii and centers are normalized in the non-repeating atlas.
export function zoneMask(weather, u, v) {
  if (!weather.atlas) return 1;
  if (u < 0 || u > 1 || v < 0 || v > 1) return 0;
  let mask = 0;
  for (const [x, y, rx, ry, strength] of weather.zones) {
    const d = Math.hypot((u - x) / rx, (v - y) / ry);
    mask = Math.max(mask, strength * (1 - sm(0.38, 1, d)));
  }
  return mask;
}
