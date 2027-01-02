// Flora and ground clutter for the streamed world: fills the open land between roads and buildings with Cape vegetation and rock, so the city and the
// mountain stop reading as bare terrain. Everything is generated (no species survey): placement is deterministic per tile from OSM land use (wood, scrub,
// rock, park, grass, residential, beach), height, slope, distance to the sea and the 2 m surface raster (never on roads, pavements, paths, buildings or water).
// Species are low-poly stand-ins chosen for the region: umbrella stone pines and gums in plantations, oaks and planes in gardens, palms on the coast and in
// suburbs, fynbos shrubs, restios and proteas on the slopes, sandstone and granite boulders, dune grass and beach rocks. One InstancedMesh per species per tile.
import * as THREE from 'three';
import { rockMaterial } from './ground.js';
import {TreeDetails} from './tree-detail.js';
import {canopyClear,crownRadius} from './flora-clearance.js';
import { plants, foliageMaterial, PLANTING, choose, veld, windU, LOW_NEAR } from './foliage.js';

/* how far from its middle a stone of size 1 reaches: measured from the models, checked in the test */
export const REACH = { rock: 1.69, granite: 1.4 };
const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const KIND = { open: 0, wood: 1, scrub: 2, rock: 3, park: 4, residential: 5, beach: 6, built: 7, pitch: 8, water: 9, crop: 10 };
const AREA_KIND = { crop0: KIND.crop, crop1: KIND.crop, crop2: KIND.crop, crop3: KIND.crop, vineyard: KIND.crop, orchard: KIND.crop, wetland: KIND.scrub, wood: KIND.wood, forest: KIND.wood, scrub: KIND.scrub, heath: KIND.scrub, rock: KIND.rock, bare_rock: KIND.rock, scree: KIND.rock, park: KIND.park, grass: KIND.park, garden: KIND.park, meadow: KIND.park, cemetery: KIND.park, residential: KIND.residential, beach: KIND.beach, sand: KIND.beach, commercial: KIND.built, industrial: KIND.built, retail: KIND.built, pitch: KIND.pitch, water: KIND.water };
export const CELL = 8;

/* land-use raster (8 m) for one tile from its OSM areas (polygons in tile-local decimetres) */
export function landRaster(data, size) {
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

/* how much of a block of small plants is drawn, d metres from its edge */
export const share = (d, grass) => d < 90 ? 1 : grass ? d < 190 ? .5 : d < 330 ? .2 : 0 : d < 190 ? .7 : d < 340 ? .4 : d < 620 ? .2 : d < 1100 ? .09 : .04;

export class Flora {
  constructor() { this.S = plants(); this.mat = foliageMaterial(); this.stone = rockMaterial(); this.farStone = rockMaterial(windU.uCut); this.farMat = foliageMaterial({ far: true }); this.farLow = foliageMaterial({ far: true, low: true }); this.trees = new Set(); this.low = new Set(); this.near = new THREE.Group(); this.near.name = 'near trees'; this.at = null; this.nearN = {};this.detailN={};this.details=new TreeDetails(()=>{this.at=null;}); this.style = 'cape'; this.stats = { tiles: 0, instances: 0 }; }
  // Proxies are built once per active tile/wild chunk group, in its authored local coordinates.
  // Rendering and weed/delete behavior remain authoritative; the duplicate near draw is never indexed.
  rockIndices = new WeakMap();
  rockIndex(g) {
    let cells = this.rockIndices.get(g); if (cells) return cells; cells = new Map(); this.rockIndices.set(g, cells);
    const M = new THREE.Matrix4(), scale = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
    g.traverse(m => { const parts = this.S[m.userData.species]?.solid; if (!m.isInstancedMesh || !parts) return;
      for (let i = 0; i < m.instanceMatrix.count; i++) { m.getMatrixAt(i, M); M.decompose(p, q, scale); if (!Number.isFinite(scale.y) || scale.y < .01) continue;
        for (const B of parts) { const half = B.getSize(new THREE.Vector3()).multiply(scale).multiplyScalar(.5), c = B.getCenter(new THREE.Vector3()).applyMatrix4(M); if (half.y * 2 < .35) continue;
          const box = { c: c.toArray(), h: half.toArray(), q: q.toArray(), of: ['rock'], m, i }, reach = Math.hypot(half.x, half.z);
          for (let x = Math.floor((c.x-reach)/16); x <= Math.floor((c.x+reach)/16); x++) for (let z = Math.floor((c.z-reach)/16); z <= Math.floor((c.z+reach)/16); z++) { const k=x+','+z; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(box); }
        }
      }
    }); return cells;
  }
  rockBoxes(w, x, z, r = 9) {
    if (w.home || w.storeActive || w.driving || w.floraOn === false) return [];
    const groups = new Map(), reach = r + 10;
    for (const dx of [-reach,0,reach]) for (const dz of [-reach,0,reach]) {
      const t = w.tileAt(x+dx,z+dz); if (t?.flora) groups.set(t.flora,t);
      if (!t) { const c = w.wilds?.chunks?.get(w.wilds.key(Math.floor((x+dx)/1000),Math.floor((z+dz)/1000))); if (c?.trees) groups.set(c.trees,c); }
    }
    const out = []; for (const [g,t] of groups) { if (!g.visible) continue; const cells=this.rockIndex(g), u=x-t.ox, v=z-t.oz, seen=new Set();
      for (let i=Math.floor((u-r)/16); i<=Math.floor((u+r)/16); i++) for (let j=Math.floor((v-r)/16); j<=Math.floor((v+r)/16); j++) for (const b of cells.get(i+','+j)||[]) {
        if (seen.has(b) || !b.m.visible || b.i>=b.m.count || Math.abs(b.m.instanceMatrix.array[b.i*16+5])<1e-8) continue; seen.add(b);
        const h=Math.hypot(b.h[0],b.h[2]); if(Math.abs(b.c[0]-u)>r+h || Math.abs(b.c[2]-v)>r+h) continue; out.push({c:[b.c[0]+t.ox,b.c[1],b.c[2]+t.oz],h:b.h,q:b.q,of:b.of});
      }
    } return out;
  }
  /* A mesh of trees is drawn in the light version; the ones close to you are drawn again in full by `near`, and only those throw shadows. */
  light(m, sp) { const S = this.S[sp]; if (!S?.lite) return m; m.geometry = S.lite; m.material = sp === 'granite' ? this.farStone : S.small ? this.farLow : this.farMat; m.castShadow = false; m.userData.species = sp; m.userData.shared = true; m.computeBoundingSphere(); this.trees.add(m); this.at = null; return m; }
  /* x, z: where you are in the render space of `origin`. Refilled every 16 m, or when trees arrive or leave. */
  follow(x, z, origin, R = 120) {
    const wx = x + origin.x, wz = z + origin.z, N = this.near; N.position.set(this.ax - origin.x || 0, 0, this.az - origin.z || 0); if (this.at) windU.uCut.value.set(this.at[0] - origin.x, this.at[1] - origin.z, R);
    if (this.at && this.count === this.trees.size && Math.hypot(wx - this.at[0], wz - this.at[1]) < 16) return; const by = {}, M = new THREE.Matrix4(), c = new THREE.Color();
    this.thin(x, z);
    for (const m of this.trees) { let p = m; while (p.parent) p = p.parent; if (!p.isScene) { if (m.userData.stood) this.trees.delete(m); continue; } m.userData.stood = true; m.updateWorldMatrix(true, false); const e = m.instanceMatrix.array, w = m.matrixWorld.elements, Q = R * (this.S[m.userData.species]?.small ? LOW_NEAR : 1); for (let i = 0; i < m.count; i++) { const dx = e[i * 16 + 12] + w[12] - x, dz = e[i * 16 + 14] + w[14] - z; if (dx * dx + dz * dz < Q * Q && e[i * 16 + 5]) (by[m.userData.species] ||= []).push(m, i); } }
    this.at = [wx, wz]; this.count = this.trees.size; this.ax = origin.x; this.az = origin.z; N.position.set(0, 0, 0); windU.uCut.value.set(x, z, R); const plan=this.details.partition(by,x,z,this.S);this.stats.near=0;this.stats.treeDetail=plan.n;this.stats.treeDetailTriangles=plan.total;
    for(const [lists,meshes,detail] of [[plan.regular,this.nearN,false],[plan.detail,this.detailN,true]]){
      const old=new Set(Object.keys(meshes));
      for (const [sp,l] of Object.entries(lists)){const n=l.length/2;old.delete(sp);let q=meshes[sp];if(!q||q.userData.room<n){if(q){q.removeFromParent();q.dispose();}const room=Math.ceil(n*1.4)+8;q=meshes[sp]=new THREE.InstancedMesh(detail?this.details.geos[sp]:this.S[sp].geo,sp==='granite'?this.stone:this.mat,room);q.userData.room=room;q.userData.shared=true;q.userData.species=sp;q.userData.treeDetail=detail;q.castShadow=q.receiveShadow=true;N.add(q);}
        for(let i=0;i<n;i++){const m=l[i*2],k=l[i*2+1];m.getMatrixAt(k,M);M.premultiply(m.matrixWorld);q.setMatrixAt(i,M);if(m.instanceColor)m.getColorAt(k,c);else c.setRGB(1,1,1);q.setColorAt(i,c);}
        q.count=n;q.visible=true;q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true;q.computeBoundingSphere();this.stats.near+=n;
      }
      for(const sp of old)meshes[sp].visible=false;
    }
  }
  /* A bush 400 m off is a dot: far blocks keep their biggest few, and only near ones throw shadows. x, z: render space */
  thin(x, z) {
    let kept = 0; for (const m of this.low) { let p = m; while (p.parent) p = p.parent; if (!p.isScene) { if (m.userData.stood) this.low.delete(m); continue; } m.userData.stood = true; m.updateWorldMatrix(true, false); const b = m.boundingSphere, w = m.matrixWorld.elements, d = Math.max(0, Math.hypot(b.center.x + w[12] - x, b.center.z + w[14] - z) - 125), sp = m.userData.species, grass = this.S[sp].geo === this.S.tuft.geo || sp === 'goldgrass' || sp === 'cane' || sp === 'fern';
      const k = share(d, grass); m.count = Math.ceil(m.userData.block * k); m.visible = k > 0; m.castShadow = m.userData.shade && d < 60; kept += k ? m.count : 0; }
    this.stats.low = kept;
  }
  /* Build the clutter of one region tile. H(x,z): tile-local ground height. ok(x,z,r): the surface raster says a plant may stand here (tile-local).
     dense: 1 for near tiles, about 0.5 for mid tiles (shrubs and tufts are skipped there). Returns a Group, or null. */
  /* where groves stand: smooth in region metres, so tiles and chunks agree */
  grove(x, z) { const f = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (h2(i, j) * (1 - s) + h2(i + 1, j) * s) * (1 - t) + (h2(i, j + 1) * (1 - s) + h2(i + 1, j + 1) * s) * t; }; return f(x / 170, z / 170) * .7 + f(x / 60 + 9, z / 60) * .3; }
  build(t, H, ok, dense = 1) { const g = this.grow(t, H, ok, dense); let r; do r = g.next(); while (!r.done); return r.value; }
  /* the same a little at a time: the loader gives it a slice of each frame, so a square is planted without a hitch */
  *grow(t, H, ok, dense = 1) {
    const wild = t.data.country, bare = this.wildStyle || this.style, ox = t.data.tx * 1000, oz = t.data.tz * 1000;
    const T = t.data.size || 1000, L = t.land ||= landRaster(t.data, T), P = PLANTING[this.style] || PLANTING.cape, lists = {}, push = (sp, x, y, z, s, yaw, tint) => (lists[sp] || (lists[sp] = [])).push([x, y, z, s, yaw, tint]);
    const step = dense >= 1 ? 6.5 : 11, seedX = t.data.tx * 977, seedZ = t.data.tz * 613;
    for (let gz = 0; gz < T / step; gz++) { if (gz % 6 === 5) yield; for (let gx = 0; gx < T / step; gx++) {
      const r1 = h2(gx + seedX, gz + seedZ), r2 = h2(gx * 3 + seedX + 17, gz * 5 + seedZ + 29), r3 = h2(gx + seedX + 101, gz + seedZ + 211);
      const x = (gx + 0.15 + r1 * 0.7) * step, z = (gz + 0.15 + r2 * 0.7) * step; if (x >= T || z >= T) continue;
      const kind = L.g[Math.min(L.n - 1, Math.floor(z / CELL)) * L.n + Math.min(L.n - 1, Math.floor(x / CELL))];
      if (kind === KIND.built || kind === KIND.pitch) continue; const h = H(x, z);
      if (h < 0.6) {   // boulders standing in the shallows, in outcrops with open sand between them
        if (h > -2.4 && dense >= 1 && !wild && !t.data.quay && kind !== KIND.water && this.grove(ox + x + 900, oz + z) > (this.style === 'cape' ? .56 : .68) && r3 < .3) { const put = (x, z, s, k) => { const y = H(x, z); if (x >= 0 && z >= 0 && x < T && z < T && y < .8 && !(ok && ok.road?.(x, z, s * REACH.granite))) push('granite', x, y - .15 * s, z, s, r3 * 60 + k, .6 + ((r2 + k * .37) % 1) * .24); }, sc = Math.max(.9, .5 - h * 1.05 + r1 * 1.3); put(x, z, sc, 0); if (r2 > .35) put(x + sc * 1.5, z + (r1 - .5) * 3, sc * .55, 1); if (r2 > .6) put(x - sc * .9, z + sc * 1.3, sc * .4, 2); }
        continue;
      }
      if (kind === KIND.water || kind === KIND.crop) continue;
      const sl = Math.hypot(H(x + 4, z) - H(x - 4, z), H(x, z + 4) - H(x, z - 4)) / 8;
      const coast = h < 14 && (H(x + 60, z) < 0.3 || H(x - 60, z) < 0.3 || H(x, z + 60) < 0.3 || H(x, z - 60) < 0.3);
      const mountain = (t.data.country ? sl > 0.3 : h > 110) && kind !== KIND.residential && kind !== KIND.park, yaw = r3 * 6.283, s = 0.7 + r2 * 0.6;
      let pick = null, rad = 0.6;
      const tree = list => choose(list, h2(gx + seedX + 5, gz + seedZ + 71)), low = () => choose(P.low, h2(gx + seedX + 9, gz + seedZ + 37)), tuft = P.tuft;
      if (kind === KIND.beach) { if (r3 < 0.03) pick = 'granite'; else if (r3 < 0.12) pick = 'tuft'; }
      else if (coast && h < 4.5 && kind !== KIND.rock) { if (kind === KIND.park && r3 < 0.05) { pick = tree(P.coast); rad = 1.6; } else continue; }
      else if (wild && kind !== KIND.wood && kind !== KIND.park && kind !== KIND.residential && kind !== KIND.rock) { pick = veld(bare, h, sl, r3, h2(gx + seedX + 5, gz + seedZ + 71), this.grove(ox + x, oz + z)); rad = 1.8; }
      else if (coast && kind === KIND.open) { if (r3 < 0.26) pick = tuft; else if (r3 < 0.4) pick = low(); else if (r3 < 0.47) { pick = tree(P.coast); rad = 1.6; } }
      else if (kind === KIND.rock || sl > 1.1) { if (r3 < 0.32) pick = 'rock'; else if (r3 < 0.44) pick = 'shrub'; else if (r3 < 0.5) pick = 'tuft'; }
      else if (kind === KIND.wood) { if (r3 < 0.4) pick = tree(P.wood); else if (r3 < 0.42) pick = 'snag'; else if (r3 < 0.5) pick = (this.style === 'cape' || this.style === 'highveld') && r2 < .6 ? 'youngpine' : low(); else if (r3 < .56) pick = low(); else if (r3 < .575) pick = 'log'; else if (r3 < .86) { pick = this.style === 'cape' || this.style === 'coast' ? (r2 < .62 ? 'fern' : tuft) : tuft; } rad = pick === 'log' ? 3 : this.S[pick]?.small ? .6 : 2.4; }
      else if (kind === KIND.scrub || mountain) { const f = mountain ? Math.min(1, (h - 110) / 200) : 1, g = this.style === 'cape' ? 1 : 0.6; if (r3 < (0.4 * f + 0.12) * g) pick = low(); else if (r3 < (0.56 * f + 0.17) * g) pick = tuft; else if (r3 < (0.62 * f + 0.18) * g) pick = 'rock'; else if (r3 < (0.635 * f + 0.2) * g) { pick = h < 450 && sl < 0.6 ? tree(P.open) : 'snag'; rad = 1.8; } }
      else if (kind === KIND.park) { if (r3 < 0.075) { pick = tree(P.garden); rad = 2.3; } else if (r3 < 0.12) pick = low(); }
      else if (kind === KIND.residential) { if (r3 < 0.06) { pick = tree(P.garden); rad = 1.8; } else if (r3 < 0.13) pick = low(); }
      else if (kind === KIND.open && sl > .13 && h > 20) { if (r3 < .022) { pick = tree(P.open); rad = 1.8; } else if (r3 < .24) pick = low(); else if (r3 < .34) pick = tuft; else if (r3 < .36 + Math.min(.05, sl * .08)) pick = 'rock'; }   /* a slope nobody built on is veld, not lawn */
      else { if (r3 < 0.035) { pick = tree(P.open); rad = 1.8; } else if (r3 < 0.1) pick = low(); else if (r3 < 0.15) pick = tuft; else if (r3 < 0.162 && sl > 0.25) pick = 'rock'; }
      if(!pick && dense>=1 && !coast && sl<.48 && h>3 && (kind===KIND.park || kind===KIND.open || kind===KIND.scrub || kind===KIND.wood) && r1<(kind===KIND.wood ? .9 : .26)){
        for(let j=0;j<3;j++){
          const u=x+j*.48,v=z+j*(r2-.5);
          if(u<T && v>=0 && v<T && (!ok||ok(u,v,.55)))push(tuft,u,H(u,v)-.035,v,.5+r3*.46,yaw+j,.77+r1*.55);
        }
      }
      if (mountain && this.style === 'cape' && (pick === 'cactus' || pick === 'euphorbia' || pick === 'spekboom' || pick === 'aloe')) pick = r2 < .4 ? 'protea' : 'shrub';   // Table Mountain is fynbos
      if (!pick) continue;
      const small = this.S[pick].small; if (dense < 1 && small) continue;
      const stone = pick === 'rock' || pick === 'granite', tint = 0.84 + r1 * 0.32, sc = stone ? 0.5 + r1 * r1 * 2.2 : small ? 0.6 + r2 * 0.9 : s;
      if (stone) rad = sc * REACH[pick];   // the whole stone has to be off the road, not only its middle
      if (ok && !ok(x, z, small ? 0.6 : rad, stone)) continue;
      const y=h-(stone?(0.15+Math.min(1,sl))*sc:0.05+sl*.25);
      if(!ok?.crown||ok.crown(pick,x,y,z,sc,sc*(.85+(tint-.85)*.6),sc,yaw))push(pick,x,y,z,sc,yaw,tint);
      /* fynbos and veld grow in company: a bush on open ground has smaller ones round it, so a hillside reads as covered and not as dots on a lawn */
      if (dense >= 1 && P.low.some(e => e[0] === pick) && kind !== KIND.residential && kind !== KIND.park && (mountain || kind === KIND.scrub || kind === KIND.open)) for (let j = 0, m = 1 + Math.floor(r1 * 3); j < m; j++) {
        const a = yaw + j * 2.1, d = 1.1 + h2(gx + seedX + j * 31, gz + seedZ + 7) * 1.9, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d, k = sc * (.45 + h2(gx + j, gz + seedZ + 53) * .4); if (u < 0 || v < 0 || u >= T || v >= T || ok && !ok(u, v, .6)) continue;
        const sp = j === 1 && !mountain ? tuft : h2(gx + seedX + j * 7, gz + seedZ + 19) < .7 ? pick : 'shrub'; push(sp, u, H(u, v) - (.05 + sl * .25), v, k, a * 3, tint * (.9 + h2(gx, gz + j) * .2));
      }
    } }
    const g = new THREE.Group(); g.name = 'flora'; let n = 0;
    const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const blocks = []; for (const [sp, all] of Object.entries(lists)) { if (!this.S[sp].small && sp !== 'rock' || all.length < 60) { blocks.push([sp, all, 0]); continue; } const by = {}; for (const e of all) (by[Math.min(3, Math.floor(e[0] / T * 4)) * 4 + Math.min(3, Math.floor(e[2] / T * 4))] ||= []).push(e); for (const l of Object.values(by)) blocks.push([sp, l.sort((a, b) => b[3] - a[3]), 1]); }   // small things in blocks of 250 m, the biggest first
    for (const [sp, list, block] of blocks) { yield;
      const S = this.S[sp], m = new THREE.InstancedMesh(S.geo, /^(rock|granite)$/.test(sp) ? this.stone : this.mat, list.length);
      list.forEach(([x, y, z, s, yaw, tint], i) => { m.setMatrixAt(i, Mx.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), sv.set(s, s * (0.85 + (tint - 0.85) * 0.6), s))); m.setColorAt(i, c.setRGB(tint, tint, tint * 0.96)); });
      m.castShadow = S.shadow && dense >= 1; m.receiveShadow = dense >= 1 && !S.small; m.frustumCulled = true; m.computeBoundingSphere(); m.userData.species = sp; this.light(m, sp); if (block) { m.userData.block = list.length; m.userData.shade = m.castShadow || sp === 'rock' && dense >= 1; this.low.add(m); this.at = null; } g.add(m); n += list.length;
    }
    this.stats.tiles++; this.stats.instances += n; g.userData.count = n; g.userData.lists = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.length]));
    return n ? g : null;
  }
  clearCrown(w,sp,x,y,z,sx,sy,sz,yaw){
    return canopyClear(w.bi,(X,Z)=>w.heightAt(X,Z),sp,this.S[sp]?.geo,x,y,z,sx,sy,sz,yaw);
  }
  // A neighbouring square can register its buildings after this vegetation
  // batch. Recheck only crowns that reach its newly indexed bounds.
  pruneCrowns(w,t,neighbor){
    let cut=0;const M=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),zero=new THREE.Matrix4().makeScale(0,0,0),T=w.T||1000;
    for(const g of [t.flora,t.props])g?.traverse(m=>{
      const sp=m.userData.species,reach=crownRadius(sp,this.S[sp]?.geo);if(!m.isInstancedMesh||!reach)return;let changed=false;
      for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);M.decompose(p,q,s);if(!(s.y>.001))continue;const x=t.ox+p.x,z=t.oz+p.z,r=reach*Math.max(s.x,s.z);if(neighbor&&(x+r<neighbor.ox||x-r>neighbor.ox+T||z+r<neighbor.oz||z-r>neighbor.oz+T))continue;
        if(!this.clearCrown(w,sp,x,p.y,z,s.x,s.y,s.z,2*Math.atan2(q.y,q.w))){m.setMatrixAt(i,zero);cut++;changed=true;}
      }
      if(changed)m.instanceMatrix.needsUpdate=true;
    });
    if(cut)this.at=null;return cut;
  }
  /* plants that something was built or set down on go: hit(x, z, species) in tile metres */
  weed(g, hit) { let n = 0; const none = new THREE.Matrix4().makeScale(0, 0, 0); g?.traverse(m => { if (!m.isInstancedMesh || !m.userData.species) return; const e = m.instanceMatrix.array; let k = 0; for (let i = 0; i < m.instanceMatrix.count; i++) if (e[i * 16 + 5] && hit(e[i * 16 + 12], e[i * 16 + 14], m.userData.species)) { m.setMatrixAt(i, none); k++; } if (k) { m.instanceMatrix.needsUpdate = true; n += k; } }); if (n) this.at = null; return n; }
  drop(g) { if (!g) return; g.removeFromParent(); g.traverse(o => { if (o.isInstancedMesh) { this.stats.instances -= o.instanceMatrix.count; o.dispose(); } }); }
  /* clutter for a generated (wilds) chunk: by rough climate, never on a national road; H is chunk-local, nearRoad(x,z) in chunk-local metres */
  wild(c, H, nearRoad, dryness, dense = 1) {
    const lists = {}, push = (sp, a) => (lists[sp] || (lists[sp] = [])).push(a), S = 1000, step = dense >= 1 ? 11 : 16;
    for (let gz = 0; gz < S / step; gz++) for (let gx = 0; gx < S / step; gx++) {
      const r1 = h2(gx + c.tx * 977, gz + c.tz * 613), r2 = h2(gx * 3 + c.tx * 977 + 17, gz * 5 + c.tz * 613 + 29), r3 = h2(gx + c.tx * 977 + 101, gz + c.tz * 613 + 211);
      const x = (gx + 0.15 + r1 * 0.7) * step, z = (gz + 0.15 + r2 * 0.7) * step, h = H(x, z); if (h < 1.5 || h > 3300) continue;
      const sl = Math.hypot(H(x + 6, z) - H(x - 6, z), H(x, z + 6) - H(x, z - 6)) / 12;
      let pick = veld(this.wildStyle || this.style, h, sl, r3, h2(gx + c.tx * 977 + 5, gz + c.tz * 613 + 71), this.grove(c.ox + x, c.oz + z));
      if (!pick || (dense < 1 && this.S[pick].small) ) continue;
      const big = !this.S[pick].small && pick !== 'rock', sc = pick === 'rock' ? 0.5 + r1 * r1 * 2 : big ? 0.7 + r2 * 0.6 : 0.6 + r2 * 0.9; if (nearRoad(x, z, pick === 'rock' ? Math.max(4, 1.5 + sc * REACH.rock) : 4)) continue;
      push(pick, [x, h - (pick === 'rock' ? (0.15 + Math.min(1, sl)) * sc : 0.05 + sl * .25), z, sc, r3 * 6.283, (dryness > 1.5 ? 0.95 : 0.85) + r1 * 0.3]);
    }
    const g = new THREE.Group(), Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(); let n = 0;
    for (const [sp, list] of Object.entries(lists)) { const m = new THREE.InstancedMesh(this.S[sp].geo, /^(rock|granite)$/.test(sp) ? this.stone : this.mat, list.length); m.userData.species = sp; list.forEach(([x, y, z, s, yaw, tint], i) => { m.setMatrixAt(i, Mx.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), sv.set(s, s, s))); m.setColorAt(i, col.setRGB(tint, tint * (dryness > 1.5 ? 0.95 : 1), tint * 0.85)); }); m.castShadow = sp === 'oak' || sp === 'gum'; m.computeBoundingSphere(); this.light(m, sp); g.add(m); n += list.length; }
    this.stats.instances += n; return n ? g : null;
  }
}
