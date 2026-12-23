// ?rs=render: the Rust renderer (n0-render::frame) draws the whole page on WebGPU; three.js stays the scene graph and the
// frozen WebGL fallback. Geometry is copied into the Rust mesh arena once per geometry (re-sent when its vertices change);
// every frame the visible meshes, instances and lights are packed into three typed arrays and sent in ONE call, then one
// `render` call draws the frame. Materials (?rsmat=0..3, default from the quality tier): 1 albedo maps with mips + repeat/offset, 2 adds normal, ORM and
// emissive maps and the streamed city's procedural windows, 3 adds the packed concrete/plaster/brick/asphalt detail sets on world-space tiling. Honest limits
// (Approximated): skinned meshes animate on the GPU (joint palette), transparent glass is alpha-blended and sorted per mesh group (not per pane), the first-person weapon overlay is not drawn.
import { plainProjection } from './depth.js';
import * as THREE from 'three';

const VF = 10, IF = 32, LF = 12, PF = 64, MF = 16;   // MF: floats a material hands to put(): 8 as before, then the two texture vec4s
const WATER = /water|ocean|sea\b|sky/i;
const _m = new THREE.Matrix4(), _im = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _t = new THREE.Vector3(), _pv = new THREE.Matrix4(), _pm = new THREE.Matrix4();

export class RsRender {
  static async start(app, rust) {
    if (rust.gpuState !== 'ready' || !rust.mod || !rust.mod.N0Frame) throw new Error(rust.gpuError || 'WebGPU module not ready');
    const three = app.renderer.domElement, c = document.createElement('canvas'); c.id = 'rsframe'; c.setAttribute('aria-label', 'Rust WebGPU renderer');
    Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: getComputedStyle(three).zIndex || '0', pointerEvents: 'none' });
    three.after(c); const r = new RsRender(app, c); r.size(); r.f = await rust.mod.N0Frame.create(c); r.size(true); r.install(); return r;
  }
  constructor(app, canvas) {
    this.a = app; this.c = canvas; this.f = null; this.geo = new Map(); this.inst = new Float32Array(IF * 4096); this.draw = new Uint32Array(4 * 1024); this.lights = new Float32Array(LF * 256);
    this.p = new Float32Array(PF); this.layers = new Map(); this.nextLayer = 0; this.atlasMax = 0; this.maps = 0; this.pal = new Float32Array(16 * 256); this.palN = 0; this.skinned = 0; this.dlayers = new Map(); this.nextData = 0; this.dataMax = 0; this.matQ = RsRender.matLevel(); this.statsBuf = new Float64Array(8); this.error = null; this.lastFrame = -1; this.skipped = 0; this.drawn = 0;
  }
  // texture budget: ?rsmat=0..3 wins; else Low 1, Medium 2, High/Ultra 3. (?rstex=0 is the old switch for 0.)
  static matLevel() {
    const q = new URLSearchParams(location.search), o = q.get('rsmat'); if (q.get('rstex') === '0') return 0; if (o != null && o !== '') return Math.max(0, Math.min(3, +o | 0));
    const t = document.documentElement.dataset.quality || 'high'; return t === 'low' ? 1 : t === 'med' || t === 'medium' ? 2 : 3;
  }
  size(force) {
    const dpr = Math.min(devicePixelRatio || 1, this.a.pr || 1.5), w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
    if (this.c.width !== w || this.c.height !== h || force) { this.c.width = w; this.c.height = h; if (this.f) this.f.resize(w, h); }
  }
  /* three keeps simulating; its render calls become captures. Fullscreen-quad post passes and side renders are ignored. */
  install() {
    const R = this.a.renderer; this.orig = R.render.bind(R); this.a.renderer.domElement.style.opacity = '0';
    R.render = (scene, camera) => {
      if (!camera || !(camera.isPerspectiveCamera || camera.isOrthographicCamera) || !scene || scene.children.length < 2) return;
      const id = this.a.frameId ?? Math.floor(performance.now() * 1000); if (id === this.lastFrame) return; this.lastFrame = id;
      try { this.render(scene, camera); } catch (e) { this.error = String(e?.message || e); console.error('rs render:', this.error); this.stop(); }
    };
  }
  stop() { if (this.orig) { this.a.renderer.render = this.orig; this.a.renderer.domElement.style.opacity = ''; } this.c.remove(); try { this.f && this.f.free(); } catch (_) { /* ignore */ } this.f = null; }
  /* The streamed world's far terrain (one 192 km mesh) is cut by a fragment-shader hole where detailed tiles exist; the Rust renderer has no such
     discard, so it would paint over the street. Here the triangles whose centre lies inside the hole are dropped from a derived geometry (shares the
     attributes, own index), rebuilt only when the hole moves by more than 200 m. Border triangles still draw (coarse, under the tiles). */
  farGeometry(o) {
    const h = o.userData.hole, key = [h.x, h.y, h.z, h.w].map(v => Math.round(v / 200)).join(','), g = o.geometry, c = o.userData._rsFar;
    if (c && c.key === key && c.src === g) return c.g;
    const pos = g.attributes.position, ix = g.index.array, m = o.matrixWorld.elements, out = [];
    const wx = i => m[0] * pos.getX(i) + m[4] * pos.getY(i) + m[8] * pos.getZ(i) + m[12], wz = i => m[2] * pos.getX(i) + m[6] * pos.getY(i) + m[10] * pos.getZ(i) + m[14];
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], d = ix[t + 2], x = (wx(a) + wx(b) + wx(d)) / 3, z = (wz(a) + wz(b) + wz(d)) / 3; if (x > h.x && z > h.y && x < h.z && z < h.w) continue; out.push(a, b, d); }
    if (c && c.g) { const rec = this.geo.get(c.g); if (rec) { this.f.mesh_free(rec.id); this.geo.delete(c.g); } c.g.dispose(); }
    const ng = new THREE.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]); ng.setIndex(out);
    o.userData._rsFar = { key, src: g, g: ng }; return ng;
  }
  /* copy one geometry into the arena (or update it in place); returns the arena id or -1 if it cannot be drawn */
  mesh(g, hu) {
    const pos = g.attributes.position; if (!pos) return -1;
    const ver = (hu ? hu.uHeight.value.version * 1e12 : 0) + pos.version + (g.attributes.normal ? g.attributes.normal.version : 0) * 1e6 + (g.index ? g.index.version * 1e9 : 0);
    let rec = this.geo.get(g); if (rec && rec.ver === ver) return rec.id;   // uv are attached by uvs(), once a material with a map uses this geometry
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = pos.count, nr = g.attributes.normal, col = g.attributes.color, ab = g.attributes.aBase, v = new Float32Array(n * VF);
    // heightfield terrain displaced in its vertex shader (terrain.js): displace on the CPU the same way, normals by central differences
    const H = hu && hu.uHeight.value.image.data, HN = hu && hu.uN.value, HS = hu && hu.uS.value, hw = HN + 1;
    const hAt = (i, j) => H[Math.min(HN, Math.max(0, j)) * hw + Math.min(HN, Math.max(0, i))];
    for (let i = 0; i < n; i++) {
      const o = i * VF; v[o] = pos.getX(i); v[o + 1] = pos.getY(i); v[o + 2] = pos.getZ(i);
      v[o + 3] = nr.getX(i); v[o + 4] = nr.getY(i); v[o + 5] = nr.getZ(i);
      if (H) { const ti = Math.floor((v[o] / HS + 0.5) * HN + 0.5), tj = Math.floor((v[o + 2] / HS + 0.5) * HN + 0.5), cell = HS / HN;
        v[o + 1] = hAt(ti, tj); const nx = hAt(ti - 1, tj) - hAt(ti + 1, tj), nz = hAt(ti, tj - 1) - hAt(ti, tj + 1), ny = 2 * cell, l = Math.hypot(nx, ny, nz); v[o + 3] = nx / l; v[o + 4] = ny / l; v[o + 5] = nz / l; }
      if (col) { v[o + 6] = col.getX(i); v[o + 7] = col.getY(i); v[o + 8] = col.getZ(i); v[o + 9] = ab ? ab.getX(i) : col.itemSize > 3 ? col.getW(i) : 1; } else { v[o + 6] = v[o + 7] = v[o + 8] = v[o + 9] = 1; }
    }
    if (rec && rec.n === n && rec.idxVer === (g.index ? g.index.version : 0)) { this.f.mesh_update(rec.id, v); rec.ver = ver; return rec.id; }
    if (rec) this.f.mesh_free(rec.id);
    let idx; if (g.index) idx = g.index.array instanceof Uint32Array ? g.index.array : Uint32Array.from(g.index.array); else { idx = new Uint32Array(n - n % 3); for (let i = 0; i < idx.length; i++) idx[i] = i; }
    if (g.drawRange && g.drawRange.count !== Infinity && g.index) idx = idx.subarray(g.drawRange.start, g.drawRange.start + g.drawRange.count);
    const id = this.f.mesh_add(v, idx); this.geo.set(g, { id, ver, n, idxVer: g.index ? g.index.version : 0, uvOK: false }); return id;
  }
  material(m, o) {   // -> Float32Array(MF): [r, g, b, a, rough, metal, emissive, kind, tile, aspect, packed bump, packed layer, normal layer, ORM layer, emissive layer, 0] or null to skip
    if (Array.isArray(m)) m = m[0]; if (!m || m.visible === false) return null;
    if (m.side === THREE.BackSide) return null; if (m.transparent && (m.blending === THREE.AdditiveBlending || m.opacity < 0.02)) return null;   // additive halos and cones are Planned
    if (m.isShaderMaterial || m.isRawShaderMaterial) return null;   // custom three shaders (sky domes, far planes, water) are not translated: Rust draws its own sky and water
    if (WATER.test(o.name || '') || WATER.test(m.name || '')) return null;
    const out = this._mo || (this._mo = new Float32Array(MF)), Q = this.matQ;
    const c = m.color || _c.setRGB(0.6, 0.6, 0.58); out[0] = c.r; out[1] = c.g; out[2] = c.b; out[3] = m.transparent ? m.opacity : 1;
    out[4] = m.roughness ?? 0.7; out[5] = m.metalness ?? 0;
    const e = m.emissive ? (m.emissive.r + m.emissive.g + m.emissive.b) / 3 * (m.emissiveIntensity ?? 1) : 0;
    out[6] = m.isMeshBasicMaterial ? 1.2 : e * 3; out[7] = 0; out[8] = 0; out[9] = 1; out[10] = 0; out[11] = 0; out[12] = out[13] = out[14] = out[15] = -1; out.tex = null;
    if (Q >= 2 && m.userData && m.userData.u && /windows/.test(m.customProgramCacheKey ? m.customProgramCacheKey() : '')) out[7] = 2;   // streamed-city building: procedural windows in the shader
    const fl = m.userData && m.userData.fl;   // world materials (flmaterials.js): textures tile in world space, `tile` metres per repeat
    const map = m.map && m.map.image ? m.map : null;
    if (map && Q >= 1) {
      if (fl) { out[8] = fl.tile; out[9] = m.userData.real ? (map.userData.aspect || 1) : 1; }
      if (fl && m.userData.real) { if (Q >= 3 && fl.bump) { const L = this.layer(map, true); if (L >= 0) { out[10] = fl.bump; out[11] = L; } } else out[8] = 0; }   // packed set: R albedo luminance, G roughness, B height
      else { const L = this.layer(map); if (L >= 0) { out[7] = 4 + L; out.tex = map; } else out[8] = 0; }
    }
    if (Q >= 2) {
      const nm = m.normalMap && m.normalMap.image ? m.normalMap : null; if (nm) { const L = this.layer(nm, true); if (L >= 0) { out[12] = L; if (!out.tex && !out[8]) out.tex = nm; } }
      const rm = m.metalnessMap && m.metalnessMap.image ? m.metalnessMap : m.roughnessMap && m.roughnessMap.image ? m.roughnessMap : null;   // glTF packs occlusion, roughness, metalness in one image
      if (rm && (!m.roughnessMap || !m.metalnessMap || m.roughnessMap === m.metalnessMap)) { const L = this.layer(rm, true); if (L >= 0) { out[13] = L; if (!out.tex && !out[8]) out.tex = rm; } }
      const em = m.emissiveMap && m.emissiveMap.image ? m.emissiveMap : null; if (em) { const L = this.layer(em); if (L >= 0) { out[14] = L; if (!out.tex && !out[8]) out.tex = em; if (out[6] <= 0) out[6] = 3; } }
    }
    if (m.clearcoat > 0) { out[4] = Math.min(out[4], 0.25); }   // car paint: clearcoat layer is Planned, approximate with a glossier base
    return out;
  }
  /* Textures: a map (canvas, image or bitmap) is copied into one layer of a Rust atlas (512 x 512, mips built in Rust) and re-copied when its version
     changes. Albedo and emissive go to the sRGB atlas (16 layers), normal / ORM / packed detail to the linear data atlas (12 layers). The mesh's uv are
     sent once, with the map's repeat and offset baked in and flipped to WebGPU's top-left origin when the map has flipY.
     Honest limits (Approximated): repeat/offset is per geometry (a geometry shared by two materials with different repeats keeps the first), maps past the layer limits
     stay flat colour, KTX2/Basis block compression is Planned (layers are plain RGBA8). */
  layer(map, data) {
    const img = map && map.image, set = data ? this.f.tex_set_data : this.f.tex_set; if (!img || !(img.width > 0) || !set) return -1;
    const L = data ? this.dlayers : this.layers; let r = L.get(map);
    if (!r) {
      const max = data ? (this.dataMax ||= (this.f.constructor.data_layers ? this.f.constructor.data_layers() : 12)) : (this.atlasMax ||= (this.f.constructor.atlas_layers ? this.f.constructor.atlas_layers() : 16));
      if ((data ? this.nextData : this.nextLayer) >= max) return -1; r = { layer: data ? this.nextData++ : this.nextLayer++, ver: -1 }; L.set(map, r); this.maps = this.layers.size + this.dlayers.size;
    }
    if (r.ver !== map.version || (map.isVideoTexture)) {
      try {
        const c = this._tc || (this._tc = document.createElement('canvas')); c.width = c.height = 512;
        const g = this._tg || (this._tg = c.getContext('2d', { willReadFrequently: true })); g.clearRect(0, 0, 512, 512); g.drawImage(img, 0, 0, 512, 512);
        const px = new Uint8Array(g.getImageData(0, 0, 512, 512).data.buffer); if (data) this.f.tex_set_data(r.layer, px); else this.f.tex_set(r.layer, px); r.ver = map.version;
      } catch (e) { r.ver = map.version; return -1; }
    }
    return r.layer;
  }
  uvs(g, id, map) {
    const flip = map.flipY !== false, rp = map.repeat, of = map.offset, key = (flip ? 'f' : 'n') + (rp ? rp.x + ',' + rp.y : '') + (of ? ':' + of.x + ',' + of.y : '');
    const rec = this.geo.get(g); if (!rec || (rec.uvOK && rec.uvKey === key) || !this.f.mesh_set_uv) return;
    const uv = g.attributes.uv; if (!uv) return; const n = uv.count, a = new Float32Array(n * 2), rx = rp ? rp.x : 1, ry = rp ? rp.y : 1, ox = of ? of.x : 0, oy = of ? of.y : 0;
    for (let i = 0; i < n; i++) { const u = uv.getX(i) * rx + ox, w = uv.getY(i) * ry + oy; a[i * 2] = u; a[i * 2 + 1] = flip ? 1 - w : w; }
    try { this.f.mesh_set_uv(id, a); rec.uvOK = true; rec.uvKey = key; } catch (e) { rec.uvOK = true; }
  }
  // street lamps (instanced meshes tagged userData.lamp = head height): one warm point light per lamp within 150 m, only after dusk
  lampLights(o, cam, night, out) {
    const hh = o.userData.lamp; for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, _im); _m.multiplyMatrices(o.matrixWorld, _im); const x = _m.elements[12], y = _m.elements[13] + hh, z = _m.elements[14], d = (x - cam.x) ** 2 + (z - cam.z) ** 2;
      if (d < 22500) out.push({ x, y, z, d });
    }
  }
  /* GPU skinning: joint indices and weights go to Rust once per geometry; every frame each skinned mesh writes its joint matrices into one palette
     (bindMatrixInverse * bone.matrixWorld * boneInverse * bindMatrix, the same product three.js feeds its own skinning shader), and the instance
     carries the palette offset. Up to 8192 joints a frame; past that a mesh stays in bind pose. */
  skinData(g, id) {
    const rec = this.geo.get(g); if (!rec || rec.skinOK || !this.f.mesh_set_skin) return; rec.skinOK = true;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight; if (!si || !sw) return; const n = si.count, a = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) { a[i * 8] = si.getX(i); a[i * 8 + 1] = si.getY(i); a[i * 8 + 2] = si.getZ(i); a[i * 8 + 3] = si.getW(i); a[i * 8 + 4] = sw.getX(i); a[i * 8 + 5] = sw.getY(i); a[i * 8 + 6] = sw.getZ(i); a[i * 8 + 7] = sw.getW(i); }
    try { this.f.mesh_set_skin(id, a); } catch (e) { /* vertex count mismatch: stays in bind pose */ }
  }
  palette(o) {   // -> first palette matrix of this skinned mesh, or -1
    const sk = o.skeleton; if (!sk || !sk.bones.length || !this.f.set_palette) return -1; const J = sk.bones.length;
    if (this.palN + J > 8192) return -1; this.pal = this.grow('pal', (this.palN + J) * 16, 16);
    for (let j = 0; j < J; j++) { _pm.multiplyMatrices(sk.bones[j].matrixWorld, sk.boneInverses[j]); _pm.premultiply(o.bindMatrixInverse); _pm.multiply(o.bindMatrix); this.pal.set(_pm.elements, (this.palN + j) * 16); }
    const base = this.palN; this.palN += J; this.skinned++; return base;
  }
  grow(name, need, per) { const a = this[name]; if (a.length >= need) return a; const b = new a.constructor(Math.max(need, a.length * 2) + per * 64); b.set(a); return (this[name] = b); }
  render(scene, camera) {
    this.size(); scene.updateMatrixWorld(); if (camera.parent === null) camera.updateMatrixWorld();
    this.palN = 0; this.skinned = 0; const dayK = this.a.env ? this.a.env.day : 1, night = Math.max(0, Math.min(1, (0.4 - dayK) / 0.25)), lamps = []; /* lamps come on as the day factor drops (lightpool.night does not tick in the streamed world) */ const groups = new Map(); let ni = 0, nl = 0, sun = null, sunI = -1; const cam = camera.getWorldPosition(_t), lights = [];
    const put = (id, m, mt, cr, cg, cb, shadow) => {
      const gl = mt[3] < 1, key = gl ? -id - 1 : id; let list = groups.get(key); if (!list) groups.set(key, list = { at: [], shadow: 0, gl, id, dist: 0 }); list.shadow |= shadow && !gl ? 1 : 0; if (gl) list.dist += (m.elements[12] - cam.x) ** 2 + (m.elements[13] - cam.y) ** 2 + (m.elements[14] - cam.z) ** 2;
      const I = this.grow('inst', (ni + 1) * IF, IF), o = ni * IF; I.set(m.elements, o); I[o + 16] = cr; I[o + 17] = cg; I[o + 18] = cb; I[o + 19] = mt[3]; I[o + 20] = mt[4]; I[o + 21] = mt[5]; I[o + 22] = mt[6]; I[o + 23] = mt[7]; for (let k = 0; k < 8; k++) I[o + 24 + k] = mt[8 + k]; list.at.push(ni); ni++;
    };
    scene.traverseVisible(o => {
      if (o.isDirectionalLight) { if (o.intensity > sunI) { sunI = o.intensity; sun = o; } return; }
      if ((o.isPointLight || o.isSpotLight) && o.intensity > 0) { lights.push(o); return; }
      if (o.isInstancedMesh && o.userData.lamp && night > 0.02) { this.lampLights(o, cam, night, lamps); }
      if (!o.isMesh || o.isSprite || (this.a.grass && o === this.a.grass.mesh)) return;   // grass cards need alpha-tested blades: Planned
      const mt = this.material(o.material, o); if (!mt) return; const farG = o.userData.hole ? this.farGeometry(o) : null; const T = this.a.terrain, isT = T && o === T.mesh && T.uniforms;
      if (isT) mt[7] = 1; const id = this.mesh(farG || o.geometry, isT ? T.uniforms : null); if (id < 0) return; if (mt.tex) this.uvs(o.geometry, id, mt.tex); if (o.isSkinnedMesh) { this.skinData(o.geometry, id); mt[15] = this.palette(o); } const sh = o.castShadow !== false;
      if (o.isInstancedMesh) {
        const ic = o.instanceColor;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _im); _m.multiplyMatrices(o.matrixWorld, _im); if (ic) { o.getColorAt(i, _c); put(id, _m, mt, _c.r * mt[0], _c.g * mt[1], _c.b * mt[2], sh); } else put(id, _m, mt, mt[0], mt[1], mt[2], sh); }
      } else put(id, o.matrixWorld, mt, mt[0], mt[1], mt[2], sh);
    });
    // reorder so each mesh's instances are contiguous, then one draw per mesh
    const src = this.inst.slice(0, ni * IF); let k = 0, nd = 0;
    const order = [...groups.values()].sort((a, b) => (a.gl - b.gl) || (a.gl ? b.dist / b.at.length - a.dist / a.at.length : 0));   // opaque first, then blended groups far to near
    for (const g of order) { const D = this.grow('draw', (nd + 1) * 4, 4); D[nd * 4] = g.id; D[nd * 4 + 1] = k; D[nd * 4 + 2] = g.at.length; D[nd * 4 + 3] = g.shadow | (g.gl ? 2 : 0); nd++; for (const i of g.at) this.inst.set(src.subarray(i * IF, i * IF + IF), (k++) * IF); }
    lights.sort((a, b) => a.getWorldPosition(_v).distanceToSquared(cam) - b.getWorldPosition(_v).distanceToSquared(cam));
    const nThree = Math.min(lights.length, 256);
    for (const l of lights.slice(0, nThree)) {
      const L = this.lights, o = nl * LF, p = l.getWorldPosition(_v), s = l.intensity * (l.isSpotLight ? 1 : 1);
      L[o] = p.x; L[o + 1] = p.y; L[o + 2] = p.z; L[o + 3] = l.distance > 0 ? l.distance : 40; L[o + 4] = l.color.r * s; L[o + 5] = l.color.g * s; L[o + 6] = l.color.b * s; L[o + 7] = l.isSpotLight ? 1 : 0;
      if (l.isSpotLight) { const d = l.target.getWorldPosition(new THREE.Vector3()).sub(p).normalize(); L[o + 8] = d.x; L[o + 9] = d.y; L[o + 10] = d.z; L[o + 11] = Math.cos(l.angle); } else { L[o + 8] = 0; L[o + 9] = -1; L[o + 10] = 0; L[o + 11] = -1; }
      nl++;
    }
    if (this.extra && this.extra.length) for (const e of this.extra) lamps.push({ x: e[0], y: e[1], z: e[2], d: (e[0] - cam.x) ** 2 + (e[2] - cam.z) ** 2, e });   // debug/bench lights: rs.extra = [[x, y, z, range, r, g, b], ...]
    if (lamps.length) {   // street lamps: real point lights for the cluster grid, nearest first, up to the 1024 the renderer holds
      lamps.sort((a, b) => a.d - b.d); const L = this.grow('lights', (nl + Math.min(lamps.length, 1024 - nl)) * LF, LF);
      for (let i = 0; i < lamps.length && nl < 1024; i++, nl++) { const a = lamps[i], o = nl * LF; L[o] = a.x; L[o + 1] = a.y; L[o + 2] = a.z; if (a.e) { L[o + 3] = a.e[3]; L[o + 4] = a.e[4]; L[o + 5] = a.e[5]; L[o + 6] = a.e[6]; } else { L[o + 3] = 24; L[o + 4] = 22 * night; L[o + 5] = 14 * night; L[o + 6] = 6.5 * night; } L[o + 7] = 0; L[o + 8] = 0; L[o + 9] = -1; L[o + 10] = 0; L[o + 11] = -1; }
    }
    if (this.palN) this.f.set_palette(this.pal.subarray(0, this.palN * 16));
    this.f.set_frame(this.inst.subarray(0, ni * IF), this.draw.subarray(0, nd * 4), this.lights.subarray(0, nl * LF));
    const P = this.p; P.set(camera.matrixWorldInverse.elements, 0); const PM = plainProjection(camera); P.set(PM.elements, 16);
    _pv.multiplyMatrices(PM, camera.matrixWorldInverse).invert(); P.set(_pv.elements, 32);
    P[48] = cam.x; P[49] = cam.y; P[50] = cam.z; P[51] = performance.now() / 1000;
    let sd = _v.set(0.4, 0.8, 0.3); if (sun) { sun.getWorldPosition(sd); sd.sub(sun.target.getWorldPosition(new THREE.Vector3())); }
    const env = this.a.env && this.a.env.p; if (env && env.time != null && !sun) { const t = (env.time - 6) / 12 * Math.PI; sd.set(Math.cos(t), Math.sin(t), 0.3); }
    const us = this.a.env && this.a.env.shared && this.a.env.shared.uSun; if (us) sd.copy(us.value);   // the TRUE sun: env.js points its light at the moon after sunset, and Rust derives the moon itself
    sd.normalize(); P[52] = sd.x; P[53] = sd.y; P[54] = sd.z; P[55] = camera.near || 0.1;
    const w = this.a.weather || {}; P[56] = w.wet || 0; P[61] = w.rain || 0;
    const geo = this.a.geo; P[57] = geo && geo.active ? -0.4 : (this.a.water && this.a.water.mesh && this.a.water.mesh.visible ? this.a.water.level : -1e9);
    const fog = scene.fog; P[58] = fog ? (fog.density != null ? fog.density * 0.6 : 1.6 / Math.max(fog.far, 50)) : 0.0012;
    P[59] = this.exposure ?? 1; P[60] = camera.isOrthographicCamera ? 1 : 0; P[62] = this.shadowRange ?? 90;
    this.f.render(P); this.drawn++;
  }
  info() { if (!this.f) return { on: false, error: this.error }; this.f.stats_into(this.statsBuf); const s = this.statsBuf; return { on: true, adapter: this.f.adapter(), drawCalls: s[0], triangles: s[1], gpuMs: s[2] < 0 ? null : +s[2].toFixed(3), frames: s[3], meshes: s[4], vertices: s[5], instances: s[6], lights: s[7], skinned: this.skinned, error: this.error }; }
}
