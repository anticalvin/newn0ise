// The rest of South Africa: country-scale ground outside the detailed regions. Ground comes from the national DEM (about 1.3 km grid, and 55 to 110 m in the mountains: relief.js) plus deterministic fractal detail
// that is tied to latitude and longitude (so it never changes when the frame moves), trunk and primary roads come from OSM, towns become small settlements sized by population.
// Everything here is generated, not surveyed: it makes the whole country walkable and drivable at true scale while only the detailed regions have real streets and buildings.
import { bedAt } from './lakes.js';
import * as THREE from 'three';
import { buildTown, setNight } from './dorp.js';
import { clipLine } from './country.js';
import { terrainGeometry, HeightField } from './terrain.js';
import { needsWildTerrain } from './terrain-seam.js';
import { CLASSES, ribbon, bank, resample, acc, toGeometry, finish, FINISH } from './roads.js';
import { tileMaterial } from './buildings.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const dashedLine = (a, pts, ys, w, col, lift, off = 0) => { let d = 0; for (let i = 0; i < pts.length - 1; i++) { const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (Math.floor(d / 6) % 2 === 0) ribbon(a, [pts[i], pts[i + 1]], [ys[i], ys[i + 1]], w, off, col, lift); d += L; } };

const S = 1000, G = 40, STEP = S / G;            // 25 m ground grid (was 50 m): roads can be cut into it cleanly
const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lerp(lerp(h2(xi, zi), h2(xi + 1, zi), u), lerp(h2(xi, zi + 1), h2(xi + 1, zi + 1), u), v); };
const fbm = (x, z) => { let a = 1, f = 1 / 700, s = 0, n = 0; for (let i = 0; i < 5; i++) { s += a * (vn(x * f, z * f) - 0.5); n += a; a *= 0.5; f *= 2.07; } return s / n * 2; };
const oct1 = (x, z) => (vn(x / 700, z / 700) - 0.5) / 1.9375 * 2;   // the first (700 m) octave of fbm only: the gentle rolling a road follows
export const LOAD = 6500, KEEP = 8200;

/* a plain grid with the same bilinear lookup as a region tile */
class GridField { constructor(h) { this.n = G + 1; this.size = S; this.step = STEP; this.h = h; } }
GridField.prototype.at = HeightField.prototype.at;

/* The survey stops at the water: the sea is 0 m everywhere, level with the waves, and its sand showed through. Below one metre the ground now falls away six times as fast, so there is a beach and then real water. */
/* how much deeper the middle of a river is than its edges */
export const RIVER = 1.5;
export const seabed = h => h >= 1 ? h : Math.max(-30, 1 - (1 - h) * 6);
export class Wilds {
  constructor(world) {
    this.w = world; this.group = new THREE.Group(); this.group.name = 'wilds'; world.group.add(this.group); this.chunks = new Map(); this.roads = null; this.queue = [];
    this.mat=tileMaterial({side:THREE.DoubleSide,rough:1,org:world.grainU});
    this.mat.userData.u.uFade.value=1;
    this.rmat = tileMaterial({ polygonOffset: 3 }); this.rmat.userData.u.uFade.value = 1;   // the same asphalt shader as the city roads: grain, wheel tracks, worn edges
    this.initProps();
    // Colours live on instances. The unit box has no vertex colour attribute.
    this.hmat = new THREE.MeshStandardMaterial({ roughness: .77 });
    this.hmat.onBeforeCompile = sh => {
      const vary = 'varying vec2 vTown; varying float vWall;\n';
      sh.vertexShader = vary + sh.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 sizeM = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vTown = vec2(uv.x*mix(sizeM.x,sizeM.z,abs(normal.x)),uv.y*sizeM.y);
        vWall = 1.-abs(normal.y);`);
      sh.fragmentShader = vary + sh.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        if(vWall>.5) {
          vec2 cell = fract(vTown/vec2(2.55,3.3));
          vec2 edge = abs(cell-.5);
          float pane = (1.-smoothstep(.31,.34,edge.x))*(1.-smoothstep(.23,.26,edge.y));
          vec3 glass = mix(vec3(.031,.063,.08),vec3(.23,.39,.53),cell.y);
          diffuseColor.rgb = mix(diffuseColor.rgb,glass,pane);
          diffuseColor.rgb *= .68+.32*smoothstep(0.,.13,cell.y);
        } else diffuseColor.rgb *= .53;`);
    };
    const tr = new THREE.ConeGeometry(2.1, 6.5, 6); tr.translate(0, 3.9, 0); this.treeGeo = tr; this.treeMat = new THREE.MeshStandardMaterial({ color: 0x4c6a3a, roughness: 1 });
    this.houseGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.stats = { chunks: 0, built: 0, made: 0, freed: 0 };
  }
  async ensureRoads() {
    if (this.roads) return; const nat = this.w.provider.national; if (!nat) return;
    this.roads = nat.roads.map(r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [lo, la] of r.p) { a = Math.min(a, la); b = Math.min(b, lo); c = Math.max(c, la); d = Math.max(d, lo); } return { c: r.c, n: r.n, p: r.p, s: a, w: b, nn: c, e: d }; });
    this.places = [...nat.places, ...(this.w.provider.localities || []).filter(p=>p.k==='village')];
  }
  // Limit projection and road carving to the current tenth-degree cells.
  nearby(s,w,n,e){
    if(!this.roads)return [];
    if(!this.index){
      this.index=new Map();
      for(const r of this.roads){
        for(let j=Math.floor(r.s*10);j<=Math.floor(r.nn*10);j++){
          for(let i=Math.floor(r.w*10);i<=Math.floor(r.e*10);i++){
            const key=i+','+j;
            if(!this.index.has(key))this.index.set(key,[]);
            this.index.get(key).push(r);
          }
        }
      }
    }
    const result=new Set();
    for(let j=Math.floor(s*10);j<=Math.floor(n*10);j++)
      for(let i=Math.floor(w*10);i<=Math.floor(e*10);i++)
        for(const r of this.index.get(i+','+j)||[])result.add(r);
    return result;
  }
  reset() { for (const k of [...this.chunks.keys()]) this.drop(k); this.queue.length = 0; }
  key(tx, tz) { return tx + '_' + tz; }
  /* ground height at region metres if its chunk is built, else undefined */
  at(x, z) { const c = this.chunks.get(this.key(Math.floor(x / S), Math.floor(z / S))); return c && c.hf ? c.hf.at(x - c.ox, z - c.oz) : undefined; }
  roadAt(x, z, rad = 30) {
    let best = null;
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const c = this.chunks.get(this.key(Math.floor(x / S) + dx, Math.floor(z / S) + dz)); if (!c || !c.segs) continue;
      for (const s of c.segs) { const ax = s[0], az = s[1], bx = s[2], bz = s[3], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (d < rad && (!best || d < best.d)) best = { d, x: px, z: pz, edge: { cls: CLASSES[s[4]], r: { name: s[5] || '' }, a: { x: ax, z: az }, b: { x: bx, z: bz } } }; }
    }
    return best;
  }
  relief(lat, lon) {                                    // DEM height and the amplitude of the fractal detail there
    const P = this.w.provider, d0 = P.demAt(lat, lon); if (d0 <= 1) return { d0: seabed(d0), raw: Math.max(d0, -30), amp: 0 };
    const gx = P.coarseAt(lat, lon + 0.03) - P.coarseAt(lat, lon - 0.03), gz = P.coarseAt(lat + 0.03, lon) - P.coarseAt(lat - 0.03, lon);
    const rough = Math.min(1, Math.hypot(gx, gz) / 260), fine = P.relief.weight(lat, lon); return { d0, raw: d0, amp: lerp(6 + 46 * rough, 2 + 7 * rough, fine) * sm(0, 60, d0) };   // real relief needs little invented on top
  }
  height(lat, lon) {                                     // the one ground function: DEM plus fractal detail, identical for every chunk edge
    const r = this.relief(lat, lon); return r.amp ? r.d0 + fbm(lon * 96000, lat * 111000) * r.amp : r.d0;
  }
  /* The road profile: the same relief without the short fractal octaves, so a national road rolls with the land (grades of a few percent) instead of
     riding every 40 m bump. A pure function of position: every chunk, the ribbon, the carve and the ground query agree on it exactly. */
  // Feather national relief into the baked elevation at the metro perimeter.
  border(x,z,y){
    const w=this.w,b=w.metroBounds;
    if(!b)return y;
    const X=Math.min(b.e-.001,Math.max(b.w+.001,x)), Z=Math.min(b.s-.001,Math.max(b.n+.001,z));
    const d=Math.hypot(X-x,Z-z);
    if(d>=850)return y;
    const t=w.tileAt(X,Z);
    const h=t?.hf?t.hf.at(X-t.ox,Z-t.oz):w.horizon?.height(X,Z);
    return h==null?y:lerp(h,y,sm(0,850,d));
  }
  /* A road is on land, whatever a coarse relief grid makes of the coastline there. */
  roadY(x, z) { const h = this.w.horizon?.height(x, z); return Math.max(2.6, h === undefined ? this.graded(x, z) : this.level(x, z, h)) + 0.12; }
  /* airfields are level (airfields.js) */
  level(x, z, h) { const a = this.w.provider.airfields; if (!a) return h; a.use(this.w.frame); return a.at(x, z, h); }
  /* in fine relief a road is graded: the mean of the ground round it, so it cuts through spurs and fills gullies instead of riding them */
  graded(x, z) { const p = this.w.frame.toLatLon(x, z); if (!(this.w.provider.relief.weight(p.lat, p.lon) > 0)) return this.smooth(x, z); let y = this.smooth(x, z) * 2; for (const [a, b] of [[80, 0], [-80, 0], [0, 80], [0, -80], [57, 57], [-57, 57], [57, -57], [-57, -57]]) y += this.smooth(x + a, z + b); return y / 10; }
  /* drivable lines near a rectangle in region metres: { c, n, bridge, tunnel, p: [x, z, ...] }. The whole mapped network where country cells are here, the national roads alone otherwise. */
  linesIn(x0, z0, x1, z1, major = false) {
    const land = this.w.land, f = this.w.frame; if (land?.on) return land.lines(x0, z0, x1, z1, major ? k => k < 2 || k > 11 && k < 15 : k => k < 15);
    const lo = [f.toLatLon(x0, z0), f.toLatLon(x1, z0), f.toLatLon(x0, z1), f.toLatLon(x1, z1)], s0 = Math.min(...lo.map(p => p.lat)), n0 = Math.max(...lo.map(p => p.lat)), w0 = Math.min(...lo.map(p => p.lon)), e0 = Math.max(...lo.map(p => p.lon)), out = [];
    for (const r of this.nearby(s0, w0, n0, e0)) { if (r.s > n0 || r.nn < s0 || r.w > e0 || r.e < w0 || !CLASSES[r.c]) continue; if (r.f !== f) { r.f = f; r.q = new Float64Array(r.p.length * 2); r.p.forEach(([lon, la], i) => { const q = f.toLocal(la, lon); r.q[i * 2] = q.x; r.q[i * 2 + 1] = q.z; }); } out.push({ c: r.c, n: r.n, ref: '', p: r.q }); }
    return out;
  }
  segsNear(c, margin) {
    const out = [], x0 = c.ox - margin, x1 = c.ox + S + margin, z0 = c.oz - margin, z1 = c.oz + S + margin;
    for (const r of this.linesIn(x0, z0, x1, z1)) { if (r.bridge || r.tunnel) continue; const w = CLASSES[r.c].w, p = r.p; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3]; if (Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1 && Math.max(az, bz) > z0 && Math.min(az, bz) < z1) out.push([ax, az, bx, bz, w]); } }
    return out;
  }
  /* visit every grid vertex within `reach` of a segment: fn(index, distance, nearest x, nearest z) */
  stamp(ox, oz, n, segs, reach, fn) {
    const st = S / n; for (const s of segs) { const ex = s[2] - s[0], ez = s[3] - s[1], L2 = ex * ex + ez * ez || 1, R = reach + (s[4] || 0) / 2, i0 = Math.max(0, Math.ceil((Math.min(s[0], s[2]) - R - ox) / st)), i1 = Math.min(n, Math.floor((Math.max(s[0], s[2]) + R - ox) / st)), j0 = Math.max(0, Math.ceil((Math.min(s[1], s[3]) - R - oz) / st)), j1 = Math.min(n, Math.floor((Math.max(s[1], s[3]) + R - oz) / st));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = ox + i * st, z = oz + j * st, t = Math.max(0, Math.min(1, ((x - s[0]) * ex + (z - s[1]) * ez) / L2)), px = s[0] + ex * t, pz = s[1] + ez * t, d = Math.hypot(x - px, z - pz) - (s[4] || 0) / 2; if (d < reach) fn(j * (n + 1) + i, d, px, pz); } }
  }
  /* Shape the ground of one square for what is mapped on it: river channels, dams lying level, then the road corridors. Every vertex near a road moves to just under that road's profile (full
     within the half width plus about one grid step, eased out over 35 m), so the land never pokes through the asphalt and no road floats over a dip. */
  carve(c, v, n = G) {
    const land = this.w.land; if (!this.roads && !land?.on) return false; c.carved = true; const N = (n + 1) * (n + 1), ox = c.ox, oz = c.oz, st = S / n;
    if (land?.on) {
      const riv = land.lines(ox - 60, oz - 60, ox + S + 60, oz + S + 60, k => k === 15), segs = []; for (const r of riv) if (!r.tunnel) for (let i = 0; i + 3 < r.p.length; i += 2) segs.push([r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3], 0]);
      if (segs.length) { const best = new Float32Array(N).fill(1e9), y = new Float32Array(N); this.stamp(ox, oz, n, segs, 42, (k, d, x, z) => { if (d < best[k]) { best[k] = d; y[k] = this.riverY(x, z) - 1.2; } }); for (let k = 0; k < N; k++) if (best[k] < 1e8) v[k] = lerp(Math.min(v[k], y[k]) - RIVER * sm(10, 2, best[k]), v[k], sm(11, 42, best[k])); }   // a bank, then a channel over your head
      for (const w of land.water(ox - 40, oz - 40, ox + S + 40, oz + S + 40)) { const y = this.waterY(w), i0 = Math.max(0, Math.floor((w.box[0] - 40 - ox) / st)), i1 = Math.min(n, Math.ceil((w.box[2] + 40 - ox) / st)), j0 = Math.max(0, Math.floor((w.box[1] - 40 - oz) / st)), j1 = Math.min(n, Math.ceil((w.box[3] + 40 - oz) / st));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = ox + i * st, z = oz + j * st, k = j * (n + 1) + i; let ins = false, d = 1e9; const p = w.p; for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) { if ((p[a + 1] > z) !== (p[b + 1] > z) && x < (p[b] - p[a]) * (z - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) ins = !ins; const ex = p[a] - p[b], ez = p[a + 1] - p[b + 1], t = Math.max(0, Math.min(1, ((x - p[b]) * ex + (z - p[b + 1]) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x - p[b] - ex * t, z - p[b + 1] - ez * t)); }
          if (ins) v[k] = bedAt(y, d); else if (d < 40) v[k] = lerp(Math.max(v[k], y + 0.35) > y + 3 ? lerp(y + 0.35, v[k], d / 40) : Math.max(v[k], y + 0.35), v[k], sm(14, 40, d)); } }
    }
    if (land?.on && v.some(y => y < 1.3)) {   // a building is on land, whatever the survey says of the water's edge
      const low = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [q, t] of land.parts(Math.floor(ox / S) + a, Math.floor(oz / S) + b)) for (const i of t.blds) { const x = q.blds.p[i * 2], z = q.blds.p[i * 2 + 1]; if (x < ox - 45 || z < oz - 45 || x > ox + S + 45 || z > oz + S + 45 || this.smooth(x, z) > 1.5) continue; low.push([x, z, x + .01, z, 24]); }
      if (low.length) { const near = new Float32Array(N).fill(1e9); this.stamp(ox, oz, n, low, 30, (k, d) => { if (d < near[k]) near[k] = d; }); for (let k = 0; k < N; k++) if (near[k] < 1e8 && v[k] < 1.8) v[k] = lerp(1.8, v[k], sm(3, 30, near[k])); }
    }
    const segs = this.segsNear(c, 130); if (!segs.length) return true; const best = v.far = new Float32Array(N).fill(1e9), bx = new Float64Array(N), bz = new Float64Array(N), flat = STEP * 0.8;
    this.stamp(ox, oz, n, segs, flat + 35, (k, d, x, z) => { if (d < best[k]) { best[k] = d; bx[k] = x; bz[k] = z; } });
    for (let k = 0; k < N; k++) if (best[k] < 1e8) v[k] = lerp(this.roadY(bx[k], bz[k]) - 0.3, v[k], sm(flat, flat + 35, best[k]));
    return true;
  }
  smooth(x, z) { const p = this.w.frame.toLatLon(x, z), r = this.relief(p.lat, p.lon); return this.level(x, z, this.border(x, z, r.amp ? r.d0 + oct1(p.lon * 96000, p.lat * 111000) * r.amp : r.raw)); }
  riverY(x, z) { return Math.max(-0.3, this.smooth(x, z) - 1.6); }
  waterY(w) { if (w.f !== this.w.frame) { w.f = this.w.frame; const p = w.p, n = p.length / 2, step = Math.max(1, Math.floor(n / 48)), Y = [this.smooth(w.x, w.z)]; if (n > 5) { Y.length = 0; for (let i = 0; i < n; i += step) Y.push(this.smooth(p[i * 2], p[i * 2 + 1])); } Y.sort((a, b) => a - b); w.y = Math.max(0.1, Y[Math.floor(Y.length * .3)] - 0.6); }   // the shoreline is at the water by definition; the middle of a crooked dam can be a hill
    return w.y; }
  /* the top of the river or dam over a point, or null on dry land; same shapes and levels countryside.js draws */
  freshAt(x, z) {
    const land = this.w.land; if (!land?.on) return null; let top = null;
    for (const p of land.water(x - 1, z - 1, x + 1, z + 1)) { const q = p.p; let c = false; for (let a = 0, b = q.length - 2; a < q.length; b = a, a += 2) if ((q[a + 1] > z) !== (q[b + 1] > z) && x < (q[b] - q[a]) * (z - q[a + 1]) / (q[b + 1] - q[a + 1]) + q[a]) c = !c; if (c) top = Math.max(top ?? -1e9, this.waterY(p)); }
    for (const r of land.lines(x - 10, z - 10, x + 10, z + 10, k => k === 15)) { if (r.tunnel) continue; const q = r.p; for (let i = 0; i + 3 < q.length; i += 2) { const ex = q[i + 2] - q[i], ez = q[i + 3] - q[i + 1], t = Math.max(0, Math.min(1, ((x - q[i]) * ex + (z - q[i + 1]) * ez) / (ex * ex + ez * ez || 1))), px = q[i] + ex * t, pz = q[i + 1] + ez * t; if (Math.hypot(x - px, z - pz) < 10) top = Math.max(top ?? -1e9, this.riverY(px, pz) - .45); } }
    return top;
  }
  /* ground of one country tile on an n x n grid: the same land as the wild chunks, sampled finer so streets and river banks are crisp */
  field(ox, oz, n = 80) {
    const b = new Float32Array((G + 1) ** 2), hz = this.w.horizon; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const x = ox + i * STEP, z = oz + j * STEP, p = this.w.frame.toLatLon(x, z); b[j * (G + 1) + i] = hz?.height(x, z) ?? this.border(x, z, this.height(p.lat, p.lon)); }
    this.w.provider.airfields?.grade(b, G, ox, oz, S, this.w.frame); const v = new Float32Array((n + 1) ** 2), f = new GridField(b); { const q = this.w.frame.toLatLon(ox + 500, oz + 500); v.fine = this.w.provider.relief.weight(q.lat, q.lon) > .5; } for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v[j * (n + 1) + i] = f.at(i * S / n, j * S / n); this.carve({ ox, oz }, v, n); return v;
  }
  /* the drivable surface of a national road at (x, z), or undefined off the asphalt: the ground query uses it so wheels and feet sit on the ribbon */
  surface(x, z) {
    const cx = Math.floor(x / S), cz = Math.floor(z / S); let best = null, bd = 1e9;
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) { const c = this.chunks.get(this.key(cx + dx, cz + dz)); if (!c || !c.segs) continue;
      for (const s of c.segs) { const cls = CLASSES[s[4]], ex = s[2] - s[0], ez = s[3] - s[1], L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * ex + (z - s[1]) * ez) / L2)), px = s[0] + ex * t, pz = s[1] + ez * t, d = Math.hypot(x - px, z - pz) - (cls ? cls.w / 2 : 3); if (d < bd) { bd = d; best = [px, pz]; } } }
    return best && bd < 0.4 ? this.roadY(best[0], best[1]) : undefined;
  }
  build(c) {
    const w = this.w, f = w.frame, v = new Float32Array((G + 1) * (G + 1)), mask = [];
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      const p = f.toLatLon(c.ox + i * STEP, c.oz + j * STEP), h = this.border(c.ox+i*STEP,c.oz+j*STEP,this.height(p.lat,p.lon)); v[j * (G + 1) + i] = h;
      let kind = '';
      if (p.lat > -33 && p.lon < 25 && p.lat < -27.5) kind = 'dry'; else if (p.lon > 28.2 && p.lat < -24) kind = 'lush'; else if (p.lat > -30 && p.lon < 22) kind = 'dry';
      mask[j * (G + 1) + i] = kind;
    }
    w.provider.airfields?.grade(v, G, c.ox, c.oz, S, f); this.carve(c, v); c.hf = new GridField(v); if (this.fineAt(c.ox + 500, c.oz + 500)) this.crag(c.hf, v, c.ox, c.oz);
    // Highveld grassland sits as high as the Cape peaks but is not bare rock.
    c.hf.metro=!c.hf.det && f.toLatLon(c.ox,c.oz).lon>28 && v[0]<2000; c.mask = mask; c.terr = {}; w.heightGen++;
    c.group = new THREE.Group(); c.group.position.set(c.ox - w.origin.x, 0, c.oz - w.origin.z); this.group.add(c.group);
    this.mesh(c, 1);
    this.stats.built++;
  }
  fineAt(x, z) { const q = this.w.frame.toLatLon(x, z); return this.w.provider.relief.weight(q.lat, q.lon) > .5; }
  /* rock on steep fine ground: the synthesised beds and ribs of terrain.js, kept off everything a road was graded into. `hf.far` is each vertex's distance to the nearest road. */
  crag(hf, v, ox, oz) {
    let lo = 1e9, hi = -1e9; for (let i = 0; i < v.length; i += 5) { lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); } if (hi - lo < 70) return false; const d = v.far, n = hf.n, st = hf.step, rock = this.w.summit.detail;
    hf.ox = ox; hf.oz = oz; hf.fade = 90; hf.det = (x, z, h, s) => { const k = sm(.3, .8, s); if (k <= 0) return 0; let c = 1; if (d) c = sm(26, 70, d[Math.max(0, Math.min(n - 1, Math.round((z - oz) / st))) * n + Math.max(0, Math.min(n - 1, Math.round((x - ox) / st)))]); return c && rock(x, z, Math.max(h, 400), s) * k * c * 1.5; }; hf.detailed = true; return true;
  }
  mesh(c, stride) {
    if (!c.terr[stride]) { c.terr[stride] = terrainGeometry(c.hf, c.mask, stride, null, stride === 1 && c.hf.det ? 2 : 1); this.stats.made++; }
    if (!c.terrain) { c.terrain = new THREE.Mesh(c.terr[stride], this.mat); c.terrain.receiveShadow = true; c.group.add(c.terrain); } else c.terrain.geometry = c.terr[stride];
    c.stride = stride;
  }
  /* roadside furniture for national roads: reflective delineator posts every 40 m, green route signs every ~1.3 km; instanced / cached, built per chunk */
  initProps() {
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    this.postGeo = mergeGeometries([box(0.09, 1.0, 0.09, 0, 0.5, 0), box(0.1, 0.16, 0.1, 0, 0.82, 0.0)].map(g => g.toNonIndexed())); this.postMat = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.7 });
    this.signs = new Map(); this.signPost = new THREE.MeshStandardMaterial({ color: 0x55575a, roughness: 0.6, metalness: 0.5 });
    this.signGeo = new THREE.BoxGeometry(2.6, 1.3, 0.06).translate(0, 3.0, 0); this.signPostGeo = mergeGeometries([box(0.1, 3.2, 0.1, -1.0, 1.6, -0.06), box(0.1, 3.2, 0.1, 1.0, 1.6, -0.06)].map(g => g.toNonIndexed()));
  }
  signMat(label) {
    let m = this.signs.get(label); if (m) return m;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = /^N\d/.test(label) ? '#1f5a36' : /^M\d/.test(label) ? '#17487e' : '#1f5a36'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#f4f4ee'; x.lineWidth = 6; x.strokeRect(7, 7, 242, 114);
    x.fillStyle = '#f4f4ee'; x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label.slice(0, 9), 128, 66);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); this.signs.set(label, m); return m;
  }
  buildProps(c) {
    const P = c.roadProps; if (!P || (!P.posts.length && !P.signs.length)) return; const g = new THREE.Group(); g.name = 'road-props';
    if (P.posts.length) { const im = new THREE.InstancedMesh(this.postGeo, this.postMat, P.posts.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
      P.posts.forEach(([x, y, z, yaw], i) => im.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), s1))); im.castShadow = false; im.frustumCulled = false; g.add(im); c.postMesh = im; }
    for (const [x, y, z, yaw, label] of P.signs) { const m = new THREE.Mesh(this.signGeo, this.signMat(label)), pm = new THREE.Mesh(this.signPostGeo, this.signPost), grp = new THREE.Group(); grp.add(m, pm); grp.position.set(x, y, z); grp.rotation.y = yaw; grp.traverse(o => { o.castShadow = true; }); g.add(grp); }
    c.group.add(g); c.propGroup = g;
  }
  details(c) {
    const w = this.w, f = w.frame, H = (x, z) => c.hf.at(Math.max(0, Math.min(S, x)), Math.max(0, Math.min(S, z)));
    const lo = [f.toLatLon(c.ox, c.oz), f.toLatLon(c.ox + S, c.oz), f.toLatLon(c.ox, c.oz + S), f.toLatLon(c.ox + S, c.oz + S)], s0 = Math.min(...lo.map(p => p.lat)) - 0.003, n0 = Math.max(...lo.map(p => p.lat)) + 0.003, w0 = Math.min(...lo.map(p => p.lon)) - 0.003, e0 = Math.max(...lo.map(p => p.lon)) + 0.003;
    if (!c.carved && (this.roads || w.land?.on)) { const v = c.hf.h; this.carve(c, v); Object.values(c.terr).forEach(g => g.dispose()); c.terr = {}; const st = c.stride; c.stride = 0; this.mesh(c, st || 1); w.heightGen++; }   // roads arrived after the ground was built
    c.segs = []; const a = acc(); c.roadProps = { posts: [], signs: [] };
    for (const r of this.linesIn(c.ox - 5, c.oz - 5, c.ox + S + 5, c.oz + S + 5, true)) {
      const cls = CLASSES[r.c]; if (!cls || r.tunnel) continue; const label = r.ref || r.n || '';
      for (const q of clipLine(r.p, 0, r.p.length / 2, c.ox, c.oz)) { const run = []; for (let i = 0; i < q.length; i += 2) { run.push([q[i] / 10, q[i + 1] / 10]); if (i) c.segs.push([run.at(-2)[0] + c.ox, run.at(-2)[1] + c.oz, run.at(-1)[0] + c.ox, run.at(-1)[1] + c.oz, r.c, label]); } this.strip(a, run, cls, c, { c: r.c, n: /^[NRM]\d/.test(label) ? label : '' }); }
    }
    const g = toGeometry(a); if (g) { this.stats.made++; const m = new THREE.Mesh(g, this.rmat); m.receiveShadow = true; c.group.add(m); c.road = m; }
    this.buildProps(c);
    // flora (flora.js): bushes, tufts, rocks and scattered trees by rough climate, never on the asphalt
    const mid = c.mask[Math.floor((G + 1) * (G + 1) / 2)], dryness = mid === 'dry' ? 2 : mid === 'lush' ? 0.7 : 1;
    const nearRoad = (x, z, clearance = 4) => { const X = x + c.ox, Z = z + c.oz; for (const s of c.segs) { const ex = s[2] - s[0], ez = s[3] - s[1], L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((X - s[0]) * ex + (Z - s[1]) * ez) / L2)); if (Math.hypot(X - s[0] - ex * t, Z - s[1] - ez * t) < (CLASSES[s[4]] ? CLASSES[s[4]].w / 2 : 4) + clearance) return true; } return false; };
    c.town = w.land?.on ? null : this.town(c, H);   // real streets and buildings arrive with the country tiles; designed villages only stand in when there is no country data
    c.floraArgs = [H, c.town ? (x, z, m) => nearRoad(x, z, m) || c.town.busy(x, z, Math.max(1, (m || 4) - 3)) : nearRoad, dryness]; c.floraD = 0;   // built by distance in update(): full near, trees and rocks only further out
    // settlements: a town or city centred in this chunk becomes a cluster of simple buildings sized by population
    const houses = [];
    for (const pl of w.land?.on ? [] : this.places || []) {
      if (pl.k !== 'city') continue;   // towns and villages are laid out by dorp.js
      if (pl.lat < s0 || pl.lat > n0 || pl.lon < w0 || pl.lon > e0) continue; const q = f.toLocal(pl.lat, pl.lon), cx = q.x - c.ox, cz = q.z - c.oz; if (cx < 0 || cx >= S || cz < 0 || cz >= S) continue;
      const n = Math.max(8, Math.min(220, Math.round((pl.pop || 4000) / 3500))), R = Math.sqrt(n) * 24;
      for (let i = 0; i < n; i++) { const ang = h2(pl.id + i, 5) * 6.283, d = Math.sqrt(h2(pl.id + i, 6)) * R, x = cx + Math.cos(ang) * d, z = cz + Math.sin(ang) * d; if (x < 0 || x >= S || z < 0 || z >= S) continue; const wd = 9 + h2(pl.id + i, 7) * 14, hh = (pl.k === 'city' && d < R * 0.4 ? 14 : 3.2) + h2(pl.id + i, 8) * (pl.k === 'city' ? 22 : 4); const depth = 8 + h2(pl.id + i, 9) * 10;
        const radius = Math.hypot(wd,depth)*.5;
        if (H(x,z)<.5 || nearRoad(x,z,radius+2) ||
            houses.some(h=>Math.hypot(x-h[0],z-h[2])<radius+Math.hypot(h[3],h[5])*.5)) continue;
        houses.push([x, H(x, z), z, wd, hh, depth, h2(pl.id + i, 10) * 6.283, h2(pl.id + i, 11)]); }
    }
    if (houses.length) { const im = new THREE.InstancedMesh(this.houseGeo, this.hmat, houses.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
      houses.forEach((h, i) => { im.setMatrixAt(i, M.compose(p.set(h[0], h[1] - 0.2, h[2]), q.setFromAxisAngle(up, h[6]), s.set(h[3], h[4], h[5]))); im.setColorAt(i, col.setHSL(0.08 + h[7] * 0.05, 0.12 + h[7] * 0.15, 0.62 + h[7] * 0.22)); }); im.castShadow = true; im.receiveShadow = true; c.group.add(im); c.houses = im; }
    c.detail = true;
  }
  /* the part of any small town that falls in this chunk. The anchor comes from the place and the national road alone, so neighbouring chunks agree. */
  town(c, H) {
    const f = this.w.frame, M = 620, segs = this.segsNear(c, 60), near = (x, z, m) => { const X = x + c.ox, Z = z + c.oz; return segs.some(s => { const ex = s[2] - s[0], ez = s[3] - s[1], t = Math.max(0, Math.min(1, ((X - s[0]) * ex + (Z - s[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(X - s[0] - ex * t, Z - s[1] - ez * t) < s[4] / 2 + m; }); };
    let out = null; const seen = new Set();
    for (const pl of this.places || []) {
      if (pl.k === 'city' || seen.has(pl.id)) continue; const q = f.toLocal(pl.lat, pl.lon); if (q.x < c.ox - M - 700 || q.x > c.ox + S + M + 700 || q.z < c.oz - M - 700 || q.z > c.oz + S + M + 700) continue; seen.add(pl.id);
      let road = null, bd = 700; for (const r of this.nearby(pl.lat - 0.01, pl.lon - 0.01, pl.lat + 0.01, pl.lon + 0.01)) { if (r.c === 'motorway') continue; let p = null; for (const [lo, la] of r.p) { const n = f.toLocal(la, lo); if (p) { const ex = n.x - p.x, ez = n.z - p.z, L = ex * ex + ez * ez; if (L > 1) { const t = Math.max(0, Math.min(1, ((q.x - p.x) * ex + (q.z - p.z) * ez) / L)), x = p.x + ex * t, z = p.z + ez * t, d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; road = { x: x - c.ox, z: z - c.oz, yaw: Math.atan2(ex, ez) }; } } } p = n; } }
      const o = road ? [road.x, road.z] : [q.x - c.ox, q.z - c.oz]; if (o[0] < -M || o[0] > S + M || o[1] < -M || o[1] > S + M) continue;
      const t = buildTown(pl, c, { S, H, nearRoad: near, road, centre: o, roadMat: this.rmat, dry: pl.lon < 25 && pl.lat < -27.5 && pl.lat > -33.4, maize: pl.lat > -29.2 && pl.lat < -26 && pl.lon > 25 && pl.lon < 30 });
      if (!t.group.children.length) continue; c.group.add(t.group); if (!out) out = t; else { const a = out, b = t; out = { lines: [...a.lines, ...b.lines], solids: [...a.solids, ...b.solids], stalls: [...a.stalls, ...b.stalls], corners: [...a.corners, ...b.corners], busy: (x, z, m) => a.busy(x, z, m) || b.busy(x, z, m) }; }
    }
    return out;
  }
  strip(a, pts, cls, c, r = {}) {
    const sub = resample(pts, 6); if (sub.length < 2) return; const width = cls.w, big = width >= 11, HW = r.c === 'motorway' || r.c === 'trunk';
    const ys = sub.map(p => this.roadY(p[0] + c.ox, p[1] + c.oz));   // flat across, on the shared road profile: the same height the ground query returns
    const col = new THREE.Color(cls.col), white = new THREE.Color(0xfffbed), yellow = new THREE.Color(0xffc536), gravel = new THREE.Color(HW ? 0x77736b : 0x8a7f66);
    // gravel or tarred shoulder under everything, then the carriageway with its wear bands, then the paint
    finish(a, FINISH.gravel, () => ribbon(a, sub, ys, width + (HW ? 6 : 4.4), 0, gravel, -0.01)); bank(a, sub, ys, width / 2 + (HW ? 3.2 : 2.3), new THREE.Color(0x6c685f));
    if(HW)for(const side of [-1,1])
      finish(a,FINISH.tar,()=>ribbon(a,sub,ys,1.55,side*(width/2+.76),new THREE.Color(0x565558),.006));
    const start = a.p.length; ribbon(a, sub, ys, width, 0, col, 0.015); (a.bands ||= []).push([start, a.p.length, big ? 4 : 2, r.dirt ? FINISH.gravel : 0, 1]);
    finish(a, FINISH.paint, () => { for (const side of [-1, 1]) ribbon(a, sub, ys, 0.19, side * (width / 2 - 0.35), yellow, 0.065);                       // yellow edge lines, as on South African roads
    if (cls.w >= 6) {
      if (big) { for (const o of [-0.14, 0.14]) ribbon(a, sub, ys, 0.12, o, white, 0.035); for (const o of [-width / 4, width / 4]) dashedLine(a, sub, ys, 0.18, white, 0.06, o); }
      else dashedLine(a, sub, ys, 0.17, white, 0.06, 0);
    } });
    if (r.c && cls.car) {   // delineators on both sides, a route sign every ~1.3 km
      const off = width / 2 + (HW ? 3.6 : 2.7); let d = 0, nextSign = 500 + (r.n ? r.n.length : 0) * 37, run = 0;
      for (let i = 0; i < sub.length - 1; i++) {
        const [ax, az] = sub[i], [bx, bz] = sub[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / L, dz = (bz - az) / L, yaw = Math.atan2(dx, dz);
        for (let t = (40 - d % 40) % 40; t < L; t += 40) for (const side of [-1, 1]) { const x = ax + dx * t - dz * off * side, z = az + dz * t + dx * off * side; c.roadProps.posts.push([x, this.roadY(x + c.ox, z + c.oz) - 0.3, z, yaw]); }
        run = d + L; if (r.n && run > nextSign && L > 1) { const x = ax + dx * L / 2 - dz * (off + 1) , z = az + dz * L / 2 + dx * (off + 1); c.roadProps.signs.push([x, this.roadY(x + c.ox, z + c.oz) - 0.3, z, yaw + Math.PI, String(r.n).split(';')[0]]); nextSign += 1300; }
        d += L;
      }
    }
  }
  townBusy(x, z) { const c = this.chunks.get(this.key(Math.floor(x / S), Math.floor(z / S))); return !!c?.town && c.town.busy(x - c.ox, z - c.oz, 0.4); }
  drop(k) {
    const c = this.chunks.get(k); if (!c) return; this.chunks.delete(k); if (c.hf) this.w.heightGen++; if (!c.group) return; this.group.remove(c.group);
    if (c.trees && this.w.flora) this.w.flora.drop(c.trees);
    c.group.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o === c.road) { o.geometry.dispose(); this.stats.freed++; } });
    Object.values(c.terr || {}).forEach(g => { g.dispose(); this.stats.freed++; });
  }
  rebase() { for (const c of this.chunks.values()) if (c.group) c.group.position.set(c.ox - this.w.origin.x, 0, c.oz - this.w.origin.z); }
  /* every few frames: want the chunks around the focus that no detailed region covers, build a few per call, drop the rest */
  update(fx, fz, budget = 2) {
    setNight(Math.max(0, Math.min(1, (0.5 - this.w.a.env.day) * 3)));
    const w = this.w, tx0 = Math.floor(fx / S), tz0 = Math.floor(fz / S), R = Math.ceil(LOAD / S), want = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const tx = tx0 + i, tz = tz0 + j; { const q = w.frame.toLatLon(tx * S + 500, tz * S + 500); if (!w.provider.relief.ready(q.lat, q.lon)) continue; } const d = Math.hypot(Math.max(tx * S - fx, 0, fx - (tx + 1) * S), Math.max(tz * S - fz, 0, fz - (tz + 1) * S)); if (d > LOAD) continue;
      if (!needsWildTerrain(w,tx+'_'+tz)) continue;          // a real region tile is loaded or loading here
      want.push({ tx, tz, d });
    }
    want.sort((a, b) => a.d - b.d); let built = 0;
    for (const t of want) { const k = this.key(t.tx, t.tz); let c = this.chunks.get(k); if (!c) { if (built >= budget) continue; c = { tx: t.tx, tz: t.tz, ox: t.tx * S, oz: t.tz * S }; this.chunks.set(k, c); this.build(c); built++; }
      if (!w.tiles.has(k) && !c.detail && t.d < 3200 && built < budget + 1) { this.details(c); built++; }
      const st = t.d > 2600 ? 2 : 1; if (c.stride !== st) this.mesh(c, st);
      const fd = !c.detail || !w.flora ? 0 : t.d < 1300 ? 1 : t.d < 2400 ? 0.4 : 0;
      if (fd !== c.floraD && (built < budget + 2 || !fd)) { if (c.trees) w.flora.drop(c.trees); c.trees = fd ? w.flora.wild(c, ...c.floraArgs, fd) : null; if (c.trees) c.group.add(c.trees); c.floraD = fd; built++; } }
    for (const [k, c] of [...this.chunks]) if (!needsWildTerrain(w,k) || Math.hypot(Math.max(c.ox - fx, 0, fx - c.ox - S), Math.max(c.oz - fz, 0, fz - c.oz - S)) > KEEP) this.drop(k);
    this.stats.chunks = this.chunks.size;
  }
}
