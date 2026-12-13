// Flora and ground clutter for the streamed world: fills the open land between roads and buildings with Cape vegetation and rock, so the city and the
// mountain stop reading as bare terrain. Everything is generated (no species survey): placement is deterministic per tile from OSM land use (wood, scrub,
// rock, park, grass, residential, beach), height, slope, distance to the sea and the 2 m surface raster (never on roads, pavements, paths, buildings or water).
// Species are low-poly stand-ins chosen for the region: umbrella stone pines and gums in plantations, oaks and planes in gardens, palms on the coast and in
// suburbs, fynbos shrubs, restios and proteas on the slopes, sandstone and granite boulders, dune grass and beach rocks. One InstancedMesh per species per tile.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.index) { const idx = []; for (let i = 0; i < n; i++) idx.push(i); g.setIndex(idx); } return g; };
/* jitter the vertices of a blob so canopies and rocks are not perfect spheres (deterministic) */
const lumpy = (g, amt, seed) => { const p = g.attributes.position, v = new THREE.Vector3(), map = new Map(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.x.toFixed(3) + v.y.toFixed(3) + v.z.toFixed(3); let f = map.get(k); if (f === undefined) { f = 1 + (h2(i * 7 + seed, map.size * 13 + seed) - 0.5) * amt; map.set(k, f); } p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const M = (...parts) => { const g = mergeGeometries(parts.map(p => p.attributes.uv ? (p.deleteAttribute('uv'), p) : p)); g.computeBoundingSphere(); return g; };

/* species: geometry (origin at the foot), base size, whether it casts a shadow */
function species() {
  const S = {};
  // umbrella stone pine (Pinus pinea): tall bare trunk, flat wide crown — the classic Cape Town skyline tree
  S.pine = { geo: M(paint(new THREE.CylinderGeometry(0.22, 0.38, 8.5, 6).translate(0, 4.25, 0), 0x5a4232), paint(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.35, 3).scale(5.2, 1.9, 5.2).translate(0, 9.4, 0), 0x35512e)), shadow: true };
  // gum / eucalyptus: tall, pale trunk, loose high crown
  S.gum = { geo: M(paint(new THREE.CylinderGeometry(0.2, 0.42, 13, 6).translate(0, 6.5, 0), 0xb9ab95), paint(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.5, 5).scale(3.4, 4.6, 3.4).translate(0, 14.2, 0), 0x5d7351)), shadow: true };
  // oak / plane: broad garden tree (Company's Garden, the avenues)
  S.oak = { geo: M(paint(new THREE.CylinderGeometry(0.25, 0.45, 3.6, 6).translate(0, 1.8, 0), 0x4e3a2a), paint(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.4, 7).scale(3.9, 3.2, 3.9).translate(0, 5.4, 0), 0x4c6b34), paint(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.4, 8).scale(2.6, 2.2, 2.6).translate(1.6, 4.4, 0.8), 0x56763b)), shadow: true };
  // palm: Canary / Washingtonia, coast and suburbs
  const fronds = [];
  for (let i=0;i<12;i++) {
    const leaf=new THREE.PlaneGeometry(1,1,2,6), pos=leaf.attributes.position;
    for(let j=0;j<pos.count;j++){
      const t=.5-pos.getY(j), side=pos.getX(j);
      const width=Math.sin(Math.PI*t)*(.9+.24*Math.cos(6*Math.PI*t));
      pos.setXYZ(j,t*(3.4-i%3*.36),9.15+t*(3.9-i%4*.52)-4.6*t*t-Math.abs(side)*width*.44,side*width);
    }
    leaf.rotateY(i*2.4);
    const indices=[...leaf.index.array];
    leaf.setIndex(indices.concat([...indices].reverse()));
    leaf.computeVertexNormals();
    // Explicit up normals avoid cancellation from the two-sided triangles.
    for(let j=0;j<pos.count;j++) leaf.attributes.normal.setXYZ(j,0,1,0);
    fronds.push(paint(leaf,[0x47652e,0x698439,0x829847][i%3]));
  }
  S.palm = { geo: M(paint(new THREE.CylinderGeometry(0.2, 0.32, 9.4, 6).translate(0, 4.7, 0), 0x7a6650), ...fronds), shadow: true };
  // fynbos shrub (ericas, renosterbos): low irregular clump
  S.shrub = { geo: M(paint(lumpy(new THREE.IcosahedronGeometry(1, 0), 0.45, 11).scale(0.9, 0.6, 0.9).translate(0, 0.45, 0), 0x6f7a4a), paint(lumpy(new THREE.IcosahedronGeometry(1, 0), 0.45, 12).scale(0.6, 0.45, 0.6).translate(0.55, 0.32, 0.3), 0x7c8552)), shadow: false };
  // protea bush: rounder, darker leaves with a pink flower head on top
  S.protea = { geo: M(paint(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.3, 13).scale(1.0, 0.85, 1.0).translate(0, 0.8, 0), 0x4a5e3a), paint(new THREE.IcosahedronGeometry(0.22, 0).translate(0.2, 1.65, 0.1), 0xd4798a), paint(new THREE.IcosahedronGeometry(0.18, 0).translate(-0.35, 1.45, -0.2), 0xe4a0a8)), shadow: false };
  // restio / dune grass tuft: a few thin cones
  const blades = []; for (let i = 0; i < 5; i++) { const b = new THREE.ConeGeometry(0.07, 1.1, 3).translate(0, 0.55, 0).rotateZ((h2(i, 3) - 0.5) * 0.7).rotateX((h2(i, 4) - 0.5) * 0.7).translate((h2(i, 5) - 0.5) * 0.4, 0, (h2(i, 6) - 0.5) * 0.4); blades.push(paint(b, i % 2 ? 0x8f8a52 : 0xa39a5e)); }
  S.tuft = { geo: M(...blades), shadow: false };
  // sandstone boulder (Table Mountain Group): blocky, warm grey
  S.rock = { geo: paint(lumpy(new THREE.DodecahedronGeometry(1, 0), 0.55, 17).scale(1.3, 0.8, 1.1).translate(0, 0.35, 0), 0x8d8578), shadow: true };
  // granite corestone (Clifton, Llandudno, the Atlantic side): rounded, pale
  S.granite = { geo: paint(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.25, 19).scale(1.5, 1.0, 1.3).translate(0, 0.45, 0), 0xa9a39a), shadow: true };
  // dead / burnt tree (fire scars on the slopes, broken pines): trunk with two bare limbs
  S.snag = { geo: M(paint(new THREE.CylinderGeometry(0.1, 0.24, 6, 5).translate(0, 3, 0), 0x3a3530), paint(new THREE.CylinderGeometry(0.05, 0.1, 2.4, 4).rotateZ(0.8).translate(0.8, 4.4, 0), 0x3a3530), paint(new THREE.CylinderGeometry(0.05, 0.09, 1.8, 4).rotateZ(-0.9).translate(-0.6, 3.6, 0), 0x3a3530)), shadow: true };
  return S;
}

const KIND = { open: 0, wood: 1, scrub: 2, rock: 3, park: 4, residential: 5, beach: 6, built: 7, pitch: 8, water: 9 };
const AREA_KIND = { wood: KIND.wood, forest: KIND.wood, scrub: KIND.scrub, heath: KIND.scrub, rock: KIND.rock, bare_rock: KIND.rock, scree: KIND.rock, park: KIND.park, grass: KIND.park, garden: KIND.park, meadow: KIND.park, cemetery: KIND.park, residential: KIND.residential, beach: KIND.beach, sand: KIND.beach, commercial: KIND.built, industrial: KIND.built, retail: KIND.built, pitch: KIND.pitch, water: KIND.water };
const CELL = 8;

/* land-use raster (8 m) for one tile from its OSM areas (polygons in tile-local decimetres) */
function landRaster(data, size) {
  const n = Math.ceil(size / CELL), g = new Uint8Array(n * n);
  for (const a of data.areas || []) {
    const k = AREA_KIND[a.k]; if (k === undefined || !a.p || a.p.length < 6) continue;
    const xs = [], zs = []; for (let i = 0; i < a.p.length; i += 2) { xs.push(a.p[i] / 10); zs.push(a.p[i + 1] / 10); }
    const j0 = Math.max(0, Math.floor(Math.min(...zs) / CELL)), j1 = Math.min(n - 1, Math.floor(Math.max(...zs) / CELL));
    for (let j = j0; j <= j1; j++) {
      const z = (j + 0.5) * CELL, cuts = [];
      for (let i = 0, m = xs.length; i < m; i++) { const i2 = (i + 1) % m, za = zs[i], zb = zs[i2]; if ((za <= z) !== (zb <= z)) cuts.push(xs[i] + (z - za) / (zb - za) * (xs[i2] - xs[i])); }
      cuts.sort((p, q) => p - q);
      for (let c = 0; c + 1 < cuts.length; c += 2) { const i0 = Math.max(0, Math.ceil(cuts[c] / CELL - 0.5)), i1 = Math.min(n - 1, Math.floor(cuts[c + 1] / CELL - 0.5)); for (let i = i0; i <= i1; i++) if (g[j*n+i]!==KIND.beach && (k !== KIND.park || g[j * n + i] === 0)) g[j * n + i] = k; }
    }
  }
  return { n, g };
}

export class Flora {
  constructor() { this.S = species(); this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }); this.stats = { tiles: 0, instances: 0 }; }
  /* Build the clutter of one region tile. H(x,z): tile-local ground height. ok(x,z,r): the surface raster says a plant may stand here (tile-local).
     dense: 1 for near tiles, about 0.5 for mid tiles (shrubs and tufts are skipped there). Returns a Group, or null. */
  build(t, H, ok, dense = 1) {
    const T = t.data.size || 1000, L = landRaster(t.data, T), lists = {}, push = (sp, x, y, z, s, yaw, tint) => (lists[sp] || (lists[sp] = [])).push([x, y, z, s, yaw, tint]);
    const step = dense >= 1 ? 6.5 : 11, seedX = t.data.tx * 977, seedZ = t.data.tz * 613;
    for (let gz = 0; gz < T / step; gz++) for (let gx = 0; gx < T / step; gx++) {
      const r1 = h2(gx + seedX, gz + seedZ), r2 = h2(gx * 3 + seedX + 17, gz * 5 + seedZ + 29), r3 = h2(gx + seedX + 101, gz + seedZ + 211);
      const x = (gx + 0.15 + r1 * 0.7) * step, z = (gz + 0.15 + r2 * 0.7) * step; if (x >= T || z >= T) continue;
      const kind = L.g[Math.min(L.n - 1, Math.floor(z / CELL)) * L.n + Math.min(L.n - 1, Math.floor(x / CELL))];
      if (kind === KIND.built || kind === KIND.pitch || kind === KIND.water) continue;
      const h = H(x, z); if (h < 0.6) continue;
      const sl = Math.hypot(H(x + 4, z) - H(x - 4, z), H(x, z + 4) - H(x, z - 4)) / 8;
      const coast = h < 14 && (H(x + 60, z) < 0.3 || H(x - 60, z) < 0.3 || H(x, z + 60) < 0.3 || H(x, z - 60) < 0.3);
      const mountain = h > 110 && kind !== KIND.residential && kind !== KIND.park, yaw = r3 * 6.283, s = 0.7 + r2 * 0.6;
      let pick = null, rad = 0.6;
      if (kind === KIND.beach) { if (r3 < 0.05) pick = 'granite'; else if (r3 < 0.16) pick = 'tuft'; }
      else if (coast && h<4.5 && kind!==KIND.rock) continue;
      else if (coast && kind === KIND.open) { if (r3 < 0.3) pick = 'tuft'; else if (r3 < 0.42) pick = 'shrub'; else if (r3 < 0.47) pick = h < 5 ? 'granite' : 'palm'; }
      else if (kind === KIND.rock || sl > 1.1) { if (r3 < 0.32) pick = 'rock'; else if (r3 < 0.44) pick = 'shrub'; else if (r3 < 0.5) pick = 'tuft'; }
      else if (kind === KIND.wood) { if (r3 < 0.42) pick = h > 300 ? 'pine' : r1 < 0.5 ? 'pine' : r1 < 0.8 ? 'gum' : 'oak'; else if (r3 < 0.47) pick = 'snag'; else if (r3 < 0.6) pick = 'shrub'; rad = 2.4; }
      else if (kind === KIND.scrub || mountain) { const f = mountain ? Math.min(1, (h - 110) / 200) : 1; if (r3 < 0.34 * f + 0.12) pick = 'shrub'; else if (r3 < 0.5 * f + 0.15) pick = 'tuft'; else if (r3 < 0.56 * f + 0.17) pick = 'protea'; else if (r3 < 0.62 * f + 0.18) pick = 'rock'; else if (r3 < 0.635 * f + 0.185) pick = h < 450 && sl < 0.6 ? 'pine' : 'snag'; }
      else if (kind === KIND.park) { if (r3 < 0.06) pick = r1 < 0.55 ? 'oak' : r1 < 0.85 ? 'pine' : 'palm'; else if (r3 < 0.1) pick = 'shrub'; rad = 2.5; }
      else if (kind === KIND.residential) { if (r3 < 0.035) pick = r1 < 0.5 ? 'oak' : r1 < 0.7 ? 'palm' : 'pine'; else if (r3 < 0.08) pick = 'shrub'; rad = 1.8; }
      else { if (r3 < 0.025) pick = h > 60 ? 'pine' : r1 < 0.7 ? 'oak' : r1 < 0.85 ? 'pine' : 'palm'; else if (r3 < 0.09) pick = 'shrub'; else if (r3 < 0.13) pick = 'tuft'; else if (r3 < 0.145 && sl > 0.25) pick = 'rock'; rad = 1.8; }
      if(!pick && dense>=1 && !coast && sl<.48 && h>3 && (kind===KIND.park || kind===KIND.open || kind===KIND.scrub) && r1<.26){
        for(let j=0;j<3;j++){
          const u=x+j*.48,v=z+j*(r2-.5);
          if(u<T && v>=0 && v<T && (!ok||ok(u,v,.55)))push('tuft',u,H(u,v)-.035,v,.5+r3*.46,yaw+j,.77+r1*.55);
        }
      }
      if (!pick) continue;
      const small = pick === 'shrub' || pick === 'tuft' || pick === 'protea'; if (dense < 1 && small) continue;
      if (pick === 'rock' || pick === 'granite') rad = 1.4;
      if (ok && !ok(x, z, small ? 0.6 : rad)) continue;
      const tint = pick === 'shrub' ? (h > 300 ? 0.82 + r1 * 0.3 : 0.9 + r1 * 0.35) : 0.85 + r1 * 0.3, sc = pick === 'rock' || pick === 'granite' ? 0.5 + r1 * r1 * 2.2 : small ? 0.6 + r2 * 0.9 : s;
      push(pick, x, h - (pick === 'rock' || pick === 'granite' ? 0.15 * sc : 0.05), z, sc, yaw, tint);
    }
    const g = new THREE.Group(); g.name = 'flora'; let n = 0;
    const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    for (const [sp, list] of Object.entries(lists)) {
      const S = this.S[sp], m = new THREE.InstancedMesh(S.geo, this.mat, list.length);
      list.forEach(([x, y, z, s, yaw, tint], i) => { m.setMatrixAt(i, Mx.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), sv.set(s, s * (0.85 + (tint - 0.85) * 0.6), s))); m.setColorAt(i, c.setRGB(tint, tint, tint * 0.96)); });
      m.castShadow = S.shadow && dense >= 1; m.receiveShadow = false; m.frustumCulled = true; m.computeBoundingSphere(); m.userData.species = sp; g.add(m); n += list.length;
    }
    this.stats.tiles++; this.stats.instances += n; g.userData.count = n; g.userData.lists = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.length]));
    return n ? g : null;
  }
  drop(g) { if (!g) return; g.removeFromParent(); g.traverse(o => { if (o.isInstancedMesh) { this.stats.instances -= o.count; o.dispose(); } }); }
  /* clutter for a generated (wilds) chunk: by rough climate, never on a national road; H is chunk-local, nearRoad(x,z) in chunk-local metres */
  wild(c, H, nearRoad, dryness, dense = 1) {
    const lists = {}, push = (sp, a) => (lists[sp] || (lists[sp] = [])).push(a), S = 1000, step = dense >= 1 ? 11 : 16;
    for (let gz = 0; gz < S / step; gz++) for (let gx = 0; gx < S / step; gx++) {
      const r1 = h2(gx + c.tx * 977, gz + c.tz * 613), r2 = h2(gx * 3 + c.tx * 977 + 17, gz * 5 + c.tz * 613 + 29), r3 = h2(gx + c.tx * 977 + 101, gz + c.tz * 613 + 211);
      const x = (gx + 0.15 + r1 * 0.7) * step, z = (gz + 0.15 + r2 * 0.7) * step, h = H(x, z); if (h < 1.5 || h > 2600) continue;
      const sl = Math.hypot(H(x + 6, z) - H(x - 6, z), H(x, z + 6) - H(x, z - 6)) / 12;
      let pick = null; const wet = 1 / dryness;
      if (sl > 0.7) { if (r3 < 0.25) pick = 'rock'; else if (r3 < 0.32) pick = 'shrub'; }
      else if (dryness > 1.5) { if (r3 < 0.07) pick = 'shrub'; else if (r3 < 0.13) pick = 'tuft'; else if (r3 < 0.15) pick = 'rock'; else if (r3 < 0.153) pick = 'snag'; }   // Karoo, Kalahari edge: sparse bushes, stones
      else { if (r3 < 0.012 * wet) pick = h > 1200 ? 'gum' : r1 < 0.6 ? 'oak' : 'gum'; else if (r3 < 0.06 * wet + 0.012) pick = 'shrub'; else if (r3 < 0.14 * wet + 0.012) pick = 'tuft'; else if (r3 < 0.15 * wet + 0.012) pick = 'rock'; }
      if (!pick || (dense < 1 && (pick === 'shrub' || pick === 'tuft')) || nearRoad(x, z)) continue;
      const big = pick === 'oak' || pick === 'gum', sc = pick === 'rock' ? 0.5 + r1 * r1 * 2 : big ? 0.7 + r2 * 0.6 : 0.6 + r2 * 0.9;
      push(pick, [x, h - (pick === 'rock' ? 0.15 * sc : 0.05), z, sc, r3 * 6.283, (dryness > 1.5 ? 0.95 : 0.85) + r1 * 0.3]);
    }
    const g = new THREE.Group(), Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(); let n = 0;
    for (const [sp, list] of Object.entries(lists)) { const m = new THREE.InstancedMesh(this.S[sp].geo, this.mat, list.length); m.userData.species = sp; list.forEach(([x, y, z, s, yaw, tint], i) => { m.setMatrixAt(i, Mx.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), sv.set(s, s, s))); m.setColorAt(i, col.setRGB(tint, tint * (dryness > 1.5 ? 0.95 : 1), tint * 0.85)); }); m.castShadow = sp === 'oak' || sp === 'gum'; m.computeBoundingSphere(); g.add(m); n += list.length; }
    this.stats.instances += n; return n ? g : null;
  }
}
