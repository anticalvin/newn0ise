// Streamed terrain: per-tile height grids that share their edge samples (so seams are exact), three mesh LODs with skirts, a coarse national fallback.
import * as THREE from 'three';

export function decodeHM(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Int16Array(u.buffer); }

/* the largest stride <= want that divides the tile grid, so any grid resolution gets clean LODs */
export function lodStride(grid, want) { let s = want; while (s > 1 && grid % s) s--; return s; }

export class HeightField {
  constructor(tile) {
    this.n = tile.grid + 1; this.size = tile.size; this.step = tile.size / tile.grid;
    if (tile.heights) { this.h = Float32Array.from(tile.heights); this.baked = true; return; }   // a country tile (country.js) arrives with its ground already shaped
    const raw = decodeHM(tile.hm); this.h = new Float32Array(raw.length); for (let i = 0; i < raw.length; i++) this.h[i] = raw[i] / 10;
    // `hc`: roads baked into the ground region-wide (tools/world/bake_roads.mjs), centimetre offsets from the raw DEM. Baked tiles are never carved at runtime.
    this.baked = !!tile.hc; if (tile.hc) { const c = decodeHM(tile.hc); for (let i = 0; i < c.length && i < this.h.length; i++) this.h[i] += c[i] / 100; }
    if (tile.seaDepth) {
      const depth=atob(tile.seaDepth);
      for(let i=0;i<depth.length;i++) if(depth.charCodeAt(i)) this.h[i]=Math.min(this.h[i],-depth.charCodeAt(i)/10);
    }
  }
  /* local metres inside the tile (0..size). Clamped, so samples on the shared edge match the neighbour exactly. */
  at(x, z) {
    const n = this.n, fx = Math.min(n - 1.0001, Math.max(0, x / this.step)), fz = Math.min(n - 1.0001, Math.max(0, z / this.step));
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j, h = this.h;
    const b = (h[j * n + i] * (1 - tx) + h[j * n + i + 1] * tx) * (1 - tz) + (h[(j + 1) * n + i] * (1 - tx) + h[(j + 1) * n + i + 1] * tx) * tz;
    if (this.det) { const e = Math.min(x, z, this.size - x, this.size - z); if (e <= 0) return b; const sl = Math.hypot(h[j * n + i + 1] - h[j * n + i], h[(j + 1) * n + i] - h[j * n + i]) / this.step; return b + this.det(this.ox + x, this.oz + z, b, sl) * smooth(0, this.fade || 8, e); }   // fades to zero at the tile edge so neighbouring tiles still agree exactly   // synthesised rock detail: see mountainDetail
    return b;
  }
  /* the ground as it is drawn up close: the same triangles, with the bit they are let down under roads. What stands on open ground stands on this. */
  seen(x, z) {
    const D = this.drawn; if (!D) return this.at(x, z);
    const n = D.m + 1, fx = Math.min(D.m - 1e-4, Math.max(0, x / D.step)), fz = Math.min(D.m - 1e-4, Math.max(0, z / D.step)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, h = D.h, b = h[j * n + i + 1], c = h[(j + 1) * n + i];
    if (D.flip?.[j * D.m + i]) { const a = h[j * n + i], d = h[(j + 1) * n + i + 1]; return u >= v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v; }
    if (u + v <= 1) { const a = h[j * n + i]; return a + (b - a) * u + (c - a) * v; } const d = h[(j + 1) * n + i + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  /** Lower bound of terrain vertices that can support a complete footprint
   * at the selected LODs. Unlike a centre/edge height sample this accounts
   * for the deliberately lowered coarse terrain and its different triangles.
   * The extra margin on fine raw samples covers paved depression and road
   * pressing while a tile's final near triangles are still being built. */
  foundationUnder(xs, zs, tiers = [1, 3]) {
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),grid=this.n-1;
    let low=Infinity;
    for(const tier of tiers) {
      const stride=lodStride(grid,tier),d=this.step*stride,m=grid/stride,q=d*.5;
      const a=Math.max(0,Math.min(m,Math.floor(x0/d))),b=Math.max(0,Math.min(m,Math.ceil(x1/d))),c=Math.max(0,Math.min(m,Math.floor(z0/d))),e=Math.max(0,Math.min(m,Math.ceil(z1/d)));
      for(let j=c;j<=e;j++)for(let i=a;i<=b;i++){
        const x=i*d,z=j*d,h=this.at(x,z);let y=h;
        if(stride>1){
          if(i>0&&i<m)y=Math.min(y,this.at(x-q,z),this.at(x+q,z));
          if(j>0&&j<m)y=Math.min(y,this.at(x,z-q),this.at(x,z+q));
          if(this.det)y=Math.max(y,h-1.5);
        }else y-=1.2;
        low=Math.min(low,y);
      }
    }
    if(this.drawn){
      const {m,step,h}=this.drawn,n=m+1,clamp=v=>Math.max(0,Math.min(m,v));
      for(let j=clamp(Math.floor(z0/step));j<=clamp(Math.ceil(z1/step));j++)
        for(let i=clamp(Math.floor(x0/step));i<=clamp(Math.ceil(x1/step));i++)low=Math.min(low,h[j*n+i]);
    }
    return low;
  }
  /* turn on detail synthesis for a tile that has high ground (set ox, oz = the tile origin in region metres). Returns whether it applies. */
  enableDetail(ox, oz, det) { let mx = -1e9; for (let i = 0; i < this.h.length; i += 7) if (this.h[i] > mx) mx = this.h[i]; if (mx < 150) return false; this.ox = ox; this.oz = oz; this.det = det; this.detailed = true; return true; }
  baseAt(x, z) { const d = this.det; this.det = null; const v = this.at(x, z); this.det = d; return v; }
}

const C = c => new THREE.Color(c);
const DRYB = C(0xa3926a), LUSH = C(0x56703d), SEA = C(0x2c3a40), SAND = C(0xefce9f), DRY = C(0x8f8d63), GREEN = C(0x6f8656), ROCK = C(0x8c8579), HIGH = C(0xa89c88), PARK = C(0x5f8148), WOOD = C(0x4a6a3c), CITY = C(0x77746c);
/* ---- mountains: sandstone strata, fynbos, forest in the kloofs. Deterministic in region metres, so tiles and LODs agree. ---- */
const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* Detail synthesis on top of the surveyed grid (about 10 m spacing): ridged rock relief and sandstone terraces, strongest on steep ground above 150 m.
   Amplitude is a few metres against ~1000 m of relief, so the identifiable shape stays the surveyed one; the added part is labelled as synthesised in docs/SUMMIT.md.
   `calm(x, z)` (optional) returns 0..1: how much to suppress detail, used to keep the hiking trail's tread smooth. */
export function mountainDetail(calm = null) {
  return (x, z, h, slope) => {
    const gate = smooth(110, 380, h); if (gate <= 0) return 0;
    const steep = smooth(0.14, 0.7, slope), amp = gate * (0.3 + 0.7 * steep);
    const r1 = 1 - Math.abs(2 * vn(x / 41, z / 41 + 7) - 1), r2 = 1 - Math.abs(2 * vn(x / 17 + 3, z / 17) - 1);
    let d = (r1 - 0.55) * 3.4 + (r2 - 0.55) * 1.5 + (vn(x / 6.3, z / 6.3) - 0.5) * 0.9 + (vn(x / 2.3 + 9, z / 2.3) - 0.5) * 0.35;
    const t = h / 6.5, band = (t - Math.floor(t) - 0.5);   // sandstone beds: horizontal terraces that show on steep faces
    d += band * 1.1 * smooth(0.45, 1.0, slope);
    d *= amp; if (calm) d *= 1 - calm(x, z);
    return d;
  };
}
const SS_PALE = C(0xa8977c), SS_WARM = C(0x9a6e48), SS_DARK = C(0x4e483d), LICHEN = C(0x7a7d58), FYNBOS = C(0x6f7340), FYNBOS2 = C(0x8a8650), FOREST = C(0x3b5a34), SCRUB = C(0x55663a), PLATEAU = C(0xc2b295);
const tmp2 = new THREE.Color();
function mountainTint(out, h, slope, x, z) {
  const k = smooth(110, 300, h); if (k <= 0) return;
  const n1 = vn(x / 23, z / 23), n2 = vn(x / 7 + 5, z / 7), n3 = vn(x / 90, z / 90 + 3);
  const strata = Math.sin(h / 6.5 * 6.283 + n1 * 2) * 0.5 + 0.5;
  tmp2.copy(SS_PALE).lerp(SS_WARM, 0.25 + strata * 0.5 * smooth(0.3, 0.8, slope)).lerp(SS_DARK, n2 * 0.25 + smooth(0.8, 1.4, slope) * 0.3);   // bare sandstone
  const veg = (1 - smooth(0.42, 0.78, slope)) * (0.45 + n3 * 0.55), plateau = smooth(900, 1000, h) * (1 - smooth(0.12, 0.3, slope));
  const lowForest = (1 - smooth(450, 700, h)) * smooth(0.12, 0.35, slope) * (1 - smooth(0.55, 0.75, slope)) * smooth(0.5, 0.7, n3 + n1 * 0.3);
  let v = veg * (1 - plateau * 0.65);
  tmp2.lerp(n2 > 0.5 ? FYNBOS : FYNBOS2, clamp01(v * 0.78)).lerp(LICHEN, n1 * 0.12 * v);
  if (lowForest > 0.01) tmp2.lerp(FOREST, clamp01(lowForest * 1.4));
  if (plateau > 0) { tmp2.lerp(PLATEAU, plateau * 0.35); if (n2 > 0.62 && slope < 0.3) tmp2.lerp(SCRUB, 0.55 * plateau); }
  out.lerp(tmp2, 0.92 * k);
}
const clamp01 = v => Math.max(0, Math.min(1, v));
/** The ground colours of the region being streamed (identity.js). Call before its tiles are built. */
/* the rock and what grows on it: Cape sandstone and fynbos, Drakensberg basalt over pale cave sandstone under green grass, the reddish quartzite of the northern escarpment */
const ROCKS = { cape: [0xa8977c, 0x9a6e48, 0x4e483d, 0x7a7d58, 0x6f7340, 0x8a8650, 0x3b5a34, 0x55663a, 0xc2b295], berg: [0x8d8573, 0x776853, 0x3d3b37, 0x6f7648, 0x6e8038, 0x8c8b45, 0x3a5a30, 0x5d7236, 0x8f9250], escarp: [0xa38a74, 0xa1603f, 0x54443a, 0x7a7d4c, 0x5f7a38, 0x7f8544, 0x2f5a2c, 0x4d6c33, 0x9c8a62] };
export const rockOf = (lat, lon) => lon > 27.3 && lat < -27.8 ? 'berg' : lon > 26.5 && lat >= -27 ? 'escarp' : 'cape';
export function setRock(k) { [SS_PALE, SS_WARM, SS_DARK, LICHEN, FYNBOS, FYNBOS2, FOREST, SCRUB, PLATEAU].forEach((c, i) => c.set(ROCKS[k][i])); }
export function setLand(g) { DRY.set(g.dry); GREEN.set(g.green); PARK.set(g.park); WOOD.set(g.wood); DRYB.set(g.dryb); LUSH.set(g.lush); }
const CROP = { crop0: C(0xb49a55), crop1: C(0x6f8a3c), crop2: C(0x8a6a48), crop3: C(0x9aa04e), vineyard: C(0x8f7c55), orchard: C(0x7c7a4a), wetland: C(0x5d6f45) };   // stubble, green maize, ploughed earth, young wheat
const tmp = new THREE.Color(), mix5 = new THREE.Color(), ROAD_GROUND = C(0x4d4e50);
export function landColor(h, slope, kind, out = tmp, wx = NaN, wz = NaN) {
  if (h < -0.5) return out.copy(SEA).lerp(SAND, Math.min(1, (h + 40) / 60) * 0.4);
  if (kind === 'water') return out.copy(SEA);
  if (h < 3.5) out.copy(SAND).lerp(DRY, Math.max(0, (h - 1.5) / 2));
  else out.copy(DRY).lerp(GREEN, Math.min(1, (h - 3) / 60));
  if (kind === 'park') out.lerp(PARK, 0.8); else if (kind === 'wood') out.lerp(WOOD, 0.85); else if (kind === 'beach') out.copy(SAND); else if (kind === 'dry') out.lerp(DRYB, 0.75); else if (kind === 'lush') out.lerp(LUSH, 0.6);
  else if (CROP[kind]) out.lerp(CROP[kind], 0.72);
  else if (kind === 'residential' || kind === 'commercial' || kind === 'industrial') out.lerp(CITY, 0.5);
  const alt = Math.min(1, Math.max(0, (h - 250) / 500));
  out.lerp(HIGH, alt * 0.7);
  if (slope > 0.5) out.lerp(ROCK, Math.min(1, (slope - 0.5) * 2.2));
  if (wx === wx && h > 110 && kind !== 'residential' && kind !== 'commercial' && kind !== 'industrial' && kind !== 'park') mountainTint(out, h, slope, wx, wz);
  return out;
}

function pip(px, pz, poly) { let inside = false; for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) { const xi = poly[i], zi = poly[i + 1], xj = poly[j], zj = poly[j + 1]; if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) inside = !inside; } return inside; }

/* A kind-per-vertex grid from the area polygons (metres, tile-local). */
export function landMask(tile) {
  const n = tile.grid + 1, step = tile.size / tile.grid, mask = new Array(n * n).fill('');
  for (const a of tile.areas || []) {
    const p = a.p.map(v => v / 10); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    for (let j = Math.max(0, Math.floor(z0 / step)); j <= Math.min(n - 1, Math.ceil(z1 / step)); j++) for (let i = Math.max(0, Math.floor(x0 / step)); i <= Math.min(n - 1, Math.ceil(x1 / step)); i++)
      if (pip(i * step, j * step, p) && mask[j*n+i] !== 'beach') mask[j*n+i] = a.k==='sand' ? 'beach' : a.k;
  }
  return mask;
}

/* The ground as drawn never stands through a road, a ramp or the end of a bridge: wherever a road triangle runs under it, the corners of that bit of ground go down until it does not.
   roads: [{ p, i }], positions and triangles in tile metres. What lies deeper than a metre is meant to (an underpass, a cutting); the edge of a tile is shared with the next one and stays. */
export function press(...a) { const g = pressing(...a); let r; do r = g.next(); while (!r.done); return r.value; }
/* the same, a few thousand triangles at a time, for the loader */
export function* pressing(geo, hf, roads, gap = .02) {
  const D = hf.drawn; if (!D) return 0; const { m, step, h, flip } = D, n = m + 1, T = m * step; let hit = 0; const low = new Float32Array(h.length);
  const spot = (x, y, z) => {
    if (x <= 0 || z <= 0 || x >= T || z >= T) return; const fx = x / step, fz = z / step, i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = j * n + i, b = a + 1, c = a + n, d = c + 1; let p, q, r, wp, wq, wr;
    if (flip[j * m + i]) { p = a; r = d; if (u >= v) { q = b; wp = 1 - u; wq = u - v; wr = v; } else { q = c; wp = 1 - v; wq = v - u; wr = u; } } else if (u + v <= 1) { p = a; q = b; r = c; wp = 1 - u - v; wq = u; wr = v; } else { p = d; q = b; r = c; wp = u + v - 1; wq = 1 - v; wr = 1 - u; }
    const o = h[p] * wp + h[q] * wq + h[r] * wr - y + gap; if (o <= 0 || o > 1) return; let sum = 0; const free = k => { const e = k % n; return e > 0 && e < m && k >= n && k < m * n && low[k] < 1.2; };
    const fp = free(p), fq = free(q), fr = free(r); if (fp) sum += wp * wp; if (fq) sum += wq * wq; if (fr) sum += wr * wr; if (sum < .02) return; const k = o / sum; hit++; if (fp) { h[p] -= k * wp; low[p] += k * wp; } if (fq) { h[q] -= k * wq; low[q] += k * wq; } if (fr) { h[r] -= k * wr; low[r] += k * wr; }
  };
  for (let pass = 0; pass < 2; pass++) { const was = hit; for (const { p: P, i: I } of roads) for (let k = 0; k < I.length; k += 3) { if (k % 24000 === 23997) yield; const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], up = uz * vx - ux * vz; if (up <= .4 * Math.hypot(uy * vz - uz * vy, up, ux * vy - uy * vx)) continue;   /* tops only: not the sides and the underside of a bridge */ const L = Math.max(Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]), Math.hypot(P[c] - P[a], P[c + 2] - P[a + 2])), N = Math.max(1, Math.min(4, Math.ceil(L / 2.2)));
    for (let s = 0; s <= N; s++) for (let t = 0; t <= N - s; t++) { const u = s / N, v = t / N, w = 1 - u - v; spot(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v); } } if (hit === was) break; }
  if (hit && geo) { const q = geo.attributes.position, N = geo.attributes.normal, was = N.array.slice(); for (let k = 0; k < h.length; k++) if (low[k]) q.setY(k, h[k]); q.needsUpdate = true; geo.computeVertexNormals(); N.array.set(was.subarray(h.length * 3), h.length * 3); for (let e = 0; e < n; e++) for (const k of [e, m * n + e, e * n, e * n + m]) for (let a = 0; a < 3; a++) N.array[k * 3 + a] = was[k * 3 + a]; N.needsUpdate = true; }   // the edge keeps the shading it shares with the next tile
  return hit;
}

const RING = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 1], [-1, 2], [-2, -1], [1, -2]], clampi = (v, n) => v < 0 ? 0 : v >= n ? n - 1 : v;
/* stride 1 = full grid, 2 and 4 = coarser. Skirts hang 40 m below the edge so tiles of different LOD never show a crack. */
export function terrainGeometry(hf, mask, stride, paved = null, sub = 1) {
  const f = sub | 0 || 1, g = (hf.n - 1) * f, m = g / stride | 0, step = hf.step / f, hstep = hf.step;
  // Exactly one fixed allocation for each stream. Keep positions in double
  // precision until diagonal selection, as before; colours already end as F32.
  const grid=(m+1)*(m+1),edgeSize=4*(m+1),vertices=grid+edgeSize;
  const pos=new Float64Array(vertices*3),col=new Float32Array(vertices*3);
  const idx=new (vertices>=65536?Uint32Array:Uint16Array)(m*m*6+m*24);
  const edge=new Int32Array(edgeSize);let p=0,ii=0,ei=0;
  const put=(a,b,c,d,e,f)=>{idx[ii++]=a;idx[ii++]=b;idx[ii++]=c;idx[ii++]=d;idx[ii++]=e;idx[ii++]=f;};
  for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) {
    const x = i * stride * step, z = j * stride * step; const base=hf.at(x,z);let h=base;
    const border = i === 0 || j === 0 || i === m || j === m;
    if (stride > 1) { const q = stride * step / 2, across = i > 0 && i < m, along = j > 0 && j < m; if (across) h = Math.min(h, hf.at(x - q, z), hf.at(x + q, z)); if (along) h = Math.min(h, hf.at(x, z - q), hf.at(x, z + q)); if (hf.det) h = Math.max(h, base - 1.5); }   // coarse ground sits low so roads and buildings are never buried. The edge of a square too, or a road that runs over it goes under there: asked only along the edge, so both squares give the same answer, and a corner, which four squares share, stays where it is
    const dx = hf.at(x + hstep, z) - hf.at(Math.max(0, x - hstep), z), dz = hf.at(x, z + hstep) - hf.at(x, Math.max(0, z - hstep));
    const slope = Math.hypot(dx, dz) / (2 * hstep);
    { const mi = Math.round(i * stride / f), mj = Math.round(j * stride / f), at = (a, b) => mask[clampi(mj + b, hf.n) * hf.n + clampi(mi + a, hf.n)], k0 = at(0, 0), hh = hf.metro ? Math.min(h, 95) : h, wx = hf.det ? hf.ox + x : NaN, wz = hf.det ? hf.oz + z : NaN;
      landColor(hh, slope, k0, tmp, wx, wz); if (stride === 1) { mix5.copy(tmp); let w = 1; for (const [a, b] of RING) { const k = at(a, b); if (k === k0) { w++; continue; } mix5.multiplyScalar(w); landColor(hh, slope, k, tmp, wx, wz); mix5.add(tmp).multiplyScalar(1 / ++w); } tmp.copy(mix5); } }
    if (paved) { const f = paved(x, z, stride * step * 0.5); if (f > 0) { tmp.lerp(ROAD_GROUND, Math.min(0.95, f * 1.8)); if(stride===1&&!border)h-=Math.min(.17,f*.42); } }   // ground under and beside roads, pavements and buildings is never green: if it shows through, it shows grey
    pos[p]=x;pos[p+1]=h;pos[p+2]=z;col[p]=tmp.r;col[p+1]=tmp.g;col[p+2]=tmp.b;p+=3;
  }
  /* four corners are rarely flat, and a square can be cut in two ways: the cut that dips runs under the smooth surface the roads are laid on, the other one stands up through the tar */
  const Y = k => pos[k * 3 + 1], flip = new Uint8Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; if (stride === 1 && Y(b) + Y(c) > Y(a) + Y(d)) { flip[j * m + i] = 1; put(a, c, d, a, d, b); } else put(a, c, b, b, c, d); }
  const face=ii;   // skirt: duplicate border vertices lower down
  const add=(i,j)=>{const k=j*(m+1)+i,q=k*3;pos[p]=pos[q];pos[p+1]=pos[q+1]-40;pos[p+2]=pos[q+2];col[p]=col[q];col[p+1]=col[q+1];col[p+2]=col[q+2];p+=3;edge[ei++]=k;return grid+ei-1;};
  if (stride === 1) { const l = new Float32Array(grid); for (let k = 0; k < grid; k++) l[k] = pos[k * 3 + 1]; hf.drawn = { h: l, m, step, flip }; }
  const top = [], bottom = [], left = [], right = [];
  for (let i = 0; i <= m; i++) { top.push(add(i, 0)); bottom.push(add(i, m)); }
  for (let j = 0; j <= m; j++) { left.push(add(0, j)); right.push(add(m, j)); }
  for (let i = 0; i < m; i++) { put(i, top[i], i + 1, i + 1, top[i], top[i + 1]); const o = m * (m + 1); put(o + i + 1, bottom[i], o + i, o + i + 1, bottom[i + 1], bottom[i]); }
  for (let j = 0; j < m; j++) { const a = j * (m + 1), b = (j + 1) * (m + 1); put(a, left[j], b, b, left[j], left[j + 1]); put(b + m, right[j], a + m, b + m, right[j + 1], right[j]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setIndex(new THREE.BufferAttribute(idx.subarray(0,face),1));geo.computeVertexNormals();
  const no = geo.attributes.normal.array; edge.forEach((k, i) => { for (let a = 0; a < 3; a++) no[(grid + i) * 3 + a] = no[k * 3 + a]; }); geo.setIndex(new THREE.BufferAttribute(idx,1));   // the skirts take the shading of the ground above them, and lend it none of theirs
  return geo;
}
