// The stone panel: the one asset kind that travels 3D -> Core / Studio. Pure typed-array code (no three, no DOM), so every page and the tests share it.
// A panel is a slab (top grid + four walls + base). The top grid and the wall tops carry a displacement direction (up); the base carries none.
// The height map is a Float32Array of samples in 0..1; the displacement kernel (Rust/WASM in a worker, or the JS fallback) lifts the top by amount * sample.
export const PANEL = { kind: 'height-panel', size: 1, thickness: 0.06, res: 96, mapN: 256, heightMax: 0.25, heightDefault: 0.08, seedDefault: 7 };

const h2 = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = t => t * t * (3 - 2 * t);
/** flagstone height map: jittered cells (slabs) with cracked edges, plus fine grain. n x n samples in 0..1, deterministic from the seed. */
export function heightMap(seed = PANEL.seedDefault, n = PANEL.mapN, cells = 6) {
  const out = new Float32Array(n * n), pts = [];
  for (let cy = -1; cy <= cells; cy++) for (let cx = -1; cx <= cells; cx++) pts.push([cx + 0.15 + 0.7 * h2(cx, cy, seed), cy + 0.15 + 0.7 * h2(cx, cy, seed + 101), h2(cx, cy, seed + 202)]);
  const grain = (x, y) => { let v = 0, a = 0.5, f = 8; for (let o = 0; o < 4; o++, a *= 0.5, f *= 2) { const X = x * f, Y = y * f, ix = Math.floor(X), iy = Math.floor(Y), fx = sm(X - ix), fy = sm(Y - iy); const a0 = h2(ix, iy, seed + o), b0 = h2(ix + 1, iy, seed + o), c0 = h2(ix, iy + 1, seed + o), d0 = h2(ix + 1, iy + 1, seed + o); v += a * (a0 + (b0 - a0) * fx + ((c0 + (d0 - c0) * fx) - (a0 + (b0 - a0) * fx)) * fy); } return v / 0.9375; };
  let lo = 1e9, hi = -1e9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / (n - 1), v = j / (n - 1), x = u * cells, y = v * cells; let d1 = 1e9, d2 = 1e9, r = 0;
    for (const p of pts) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < d1) { d2 = d1; d1 = d; r = p[2]; } else if (d < d2) d2 = d; }
    const edge = sm(Math.min(1, (d2 - d1) / 0.22)), bevel = sm(Math.min(1, Math.min(u, v, 1 - u, 1 - v) / 0.05));
    const val = (edge * (0.62 + 0.38 * r) * 0.82 + grain(u, v) * 0.18) * (0.35 + 0.65 * bevel);
    out[j * n + i] = val; if (val < lo) lo = val; if (val > hi) hi = val;
  }
  const k = 1 / (hi - lo || 1); for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) * k;
  return out;
}

/** The panel mesh before displacement: {pos, dir, uv, idx} with 3 / 3 / 2 / 3 numbers per vertex / vertex / vertex / triangle. */
export function panelMesh(res = PANEL.res, size = PANEL.size, thick = PANEL.thickness) {
  const n = res + 1, P = [], D = [], U = [], I = [];
  const vert = (x, y, z, up, u, v) => { P.push(x, y, z); D.push(0, up, 0); U.push(u, v); return P.length / 3 - 1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) vert((i / res - 0.5) * size, 0, (j / res - 0.5) * size, 1, i / res, j / res);
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I.push(a, c, b, b, c, d); }
  const tri = (a, b, c, out) => { // wind (a,b,c) so its geometric normal faces `out`
    const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (nx * out[0] + ny * out[1] + nz * out[2] >= 0) I.push(a, b, c); else I.push(a, c, b);
  };
  const wall = (pt, out) => { // pt(k) -> [x,z,u,v] along one edge
    const t = [], b = [];
    for (let k = 0; k <= res; k++) { const [x, z, u, v] = pt(k); t.push(vert(x, 0, z, 1, u, v)); b.push(vert(x, -thick, z, 0, u, v)); }
    for (let k = 0; k < res; k++) { tri(t[k], b[k], t[k + 1], out); tri(t[k + 1], b[k], b[k + 1], out); }
  };
  const e = size / 2;
  wall(k => [-e + k / res * size, -e, k / res, 0], [0, 0, -1]); wall(k => [-e + k / res * size, e, k / res, 1], [0, 0, 1]);
  wall(k => [-e, -e + k / res * size, 0, k / res], [-1, 0, 0]);
  wall(k => [e, -e + k / res * size, 1, k / res], [1, 0, 0]);
  const b0 = vert(-e, -thick, -e, 0, 0, 0), b1 = vert(e, -thick, -e, 0, 1, 0), b2 = vert(-e, -thick, e, 0, 0, 1), b3 = vert(e, -thick, e, 0, 1, 1);
  tri(b0, b1, b2, [0, -1, 0]); tri(b1, b3, b2, [0, -1, 0]);
  return { pos: new Float32Array(P), dir: new Float32Array(D), uv: new Float32Array(U), idx: new Uint32Array(I) };
}
