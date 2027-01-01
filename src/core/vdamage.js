// Vehicle damage: what a crash record (vcrash.js) does to a car, visibly and in handling.
//  - Dents: the body panels are subdivided once and every hit pushes the vertices near the impact point along the force, with a little crumple noise and a cap, darkening the paint.
//    The depth and radius come from the hit's delta-v; repeated hits accumulate. Normals are re-derived for dented triangles so the crumple catches light.
//  - Parts (doors, bonnet, bumpers, mirrors, spoiler, or anything vrig.js finds on a user model) take damage from hits near them: first they bend and hang (door ajar, bonnet up,
//    bumper sagging), then they break off as real rigid bodies that tumble and stay in the world (capped, oldest removed past the cap).
//  - Wheels: a hard hit beside a wheel flattens it, a harder one tears it off (it rolls away); the car then really drives on three. Front hits bend the steering (toe) and hurt the engine (power loss + smoke).
//  - Glass: cracks spread from the impact (a shader on the glass), past full strength a hole opens and shards fly.
//  - Sparks on every hit and when a wrecked car grinds along on its roof; smoke from a hurt engine.
// Phones (lab.tier 'low') get coarser dent meshes, fewer debris pieces, fewer particles and no glass shards. Honest limit: collision shapes stay boxes; dents are visual and handling effects are modelled, not simulated.
import * as THREE from 'three';
import { clamp } from './util.js';
import { GRP_DEBRIS } from './vehicle.js';
import { stream } from './rng.js';
const RND = stream('core/vdamage');

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Bx = new THREE.Box3();
const hash = i => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };

// ---------- geometry: uniform midpoint subdivision on a triangle soup (no T-junctions, so dents never open cracks) ----------
function subdivide(geo, passes) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.clearGroups();
  for (let p = 0; p < passes; p++) {
    const names = ['position', 'normal', 'uv'].filter(n => g.attributes[n]), src = {}, out = {}, tris = g.attributes.position.count / 3;
    for (const n of names) { src[n] = g.attributes[n]; out[n] = new Float32Array(tris * 12 * src[n].itemSize); }
    for (let t = 0; t < tris; t++) {
      const a = t * 3, b = a + 1, c = a + 2, tri = [[[a], [a, b], [c, a]], [[a, b], [b], [b, c]], [[c, a], [b, c], [c]], [[a, b], [b, c], [c, a]]];   // each vertex is a source index or the midpoint of two
      for (let q = 0; q < 4; q++) for (let v = 0; v < 3; v++) { const d = tri[q][v], w = (t * 4 + q) * 3 + v; for (const n of names) { const k = src[n].itemSize, A = src[n].array; for (let cc = 0; cc < k; cc++) out[n][w * k + cc] = d.length === 1 ? A[d[0] * k + cc] : (A[d[0] * k + cc] + A[d[1] * k + cc]) / 2; } }
    }
    const ng = new THREE.BufferGeometry(); for (const n of names) ng.setAttribute(n, new THREE.BufferAttribute(out[n], src[n].itemSize)); g = ng;
  }
  return g;
}
const avgEdge = g => { const p = g.attributes.position, n = Math.min(p.count / 3, 200); let s = 0; for (let t = 0; t < n; t++) { const a = t * 3; V.fromBufferAttribute(p, a); V2.fromBufferAttribute(p, a + 1); let e = V.distanceTo(V2); V2.fromBufferAttribute(p, a + 2); e = Math.max(e, V.distanceTo(V2)); s += e; } return s / n; };

// ---------- the dent engine ----------
class Deformer {
  constructor(meshes, root, tier) {
    this.items = []; const budget = tier === 'low' ? 9000 : 28000, target = tier === 'low' ? 0.3 : 0.16, matMap = new Map(); let tris = 0; root.updateWorldMatrix(true, false); const rinv = root.matrixWorld.clone().invert();
    const list = meshes.filter(m => m && m.geometry && !m.userData.noDent && m.geometry.attributes.position).map(m => { m.updateWorldMatrix(true, false); m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox.getSize(new THREE.Vector3()); return { m, size: Math.max(s.x, s.y, s.z) }; }).sort((a, b) => b.size - a.size);
    for (const { m, size } of list) {
      if (size < 0.2) continue; const base = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, ae = avgEdge(base) || 0.5, n0 = base.attributes.position.count / 3; let passes = clamp(Math.ceil(Math.log2(ae / target)), 0, 3);
      while (passes > 0 && tris + n0 * Math.pow(4, passes) > budget) passes--; const g = subdivide(m.geometry, passes); tris += g.attributes.position.count / 3; if (g.attributes.position.count < 6) continue;
      const pos = g.attributes.position, n = pos.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); pos.setUsage(THREE.DynamicDrawUsage); if (g.attributes.normal) g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
      const old = m.geometry; m.geometry = g; if (!old.userData.shared) old.dispose();
      let mat = matMap.get(m.material); if (!mat) { mat = m.material.clone(); mat.vertexColors = true; mat.side = THREE.DoubleSide; matMap.set(m.material, mat); } m.material = mat;
      g.computeBoundingBox(); g.computeBoundingSphere(); const toCar = rinv.clone().multiply(m.matrixWorld), inv = toCar.clone().invert(), sph = g.boundingSphere.clone().applyMatrix4(toCar);
      this.items.push({ m, g, pos0: Float32Array.from(pos.array), nor0: g.attributes.normal ? Float32Array.from(g.attributes.normal.array) : null, disp: new Float32Array(n * 3), dm: new Float32Array(n), toCar, inv, c: sph.center, r: sph.radius });
    }
    this.tris = tris; this.hits = 0;
  }
  // push panels near p (car frame) along dir by `depth` metres within `radius`; returns the largest displacement
  apply(p, dir, depth, radius, seed = 1) {
    let top = 0; const maxD = 0.55;
    for (const it of this.items) {
      if (it.c.distanceTo(p) > it.r + radius) continue; const lp = p.clone().applyMatrix4(it.inv), ld = dir.clone().transformDirection(it.inv), pos = it.g.attributes.position, n = pos.count, r2 = radius * radius; let touched = false;
      const tx = Math.abs(ld.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(ld).normalize() : new THREE.Vector3(1, 0, 0).cross(ld).normalize();
      for (let i = 0; i < n; i++) {
        const o = i * 3, x = pos.array[o] - lp.x, y = pos.array[o + 1] - lp.y, z = pos.array[o + 2] - lp.z, d2 = x * x + y * y + z * z; if (d2 > r2) continue;
        const w = 1 - d2 / r2, w2 = w * w, h = hash(i * 7 + seed), amt = depth * w2 * (0.65 + 0.7 * h), cr = (hash(i * 3 + seed * 5) - 0.5) * depth * w2 * 0.5;
        let dx = it.disp[o] + ld.x * amt + tx.x * cr, dy = it.disp[o + 1] + ld.y * amt + tx.y * cr, dz = it.disp[o + 2] + ld.z * amt + tx.z * cr; const L = Math.hypot(dx, dy, dz); if (L > maxD) { const k = maxD / L; dx *= k; dy *= k; dz *= k; }
        it.disp[o] = dx; it.disp[o + 1] = dy; it.disp[o + 2] = dz; pos.array[o] = it.pos0[o] + dx; pos.array[o + 1] = it.pos0[o + 1] + dy; pos.array[o + 2] = it.pos0[o + 2] + dz; it.dm[i] = Math.min(1, it.dm[i] + w2 * 0.9); top = Math.max(top, L); touched = true;
      }
      if (touched) this.refresh(it);
    }
    this.hits++; return top;
  }
  refresh(it) {
    const g = it.g, pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color, n = pos.count, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < n; t += 3) {
      let dmg = 0; for (let k = 0; k < 3; k++) dmg = Math.max(dmg, Math.hypot(it.disp[(t + k) * 3], it.disp[(t + k) * 3 + 1], it.disp[(t + k) * 3 + 2]));
      for (let k = 0; k < 3; k++) { const i = t + k, s = 1 - it.dm[i] * 0.72; col.array[i * 3] = s; col.array[i * 3 + 1] = s * 0.98; col.array[i * 3 + 2] = s * 0.96; }
      if (!nor || dmg < 0.004) continue; a.fromArray(pos.array, t * 3); b.fromArray(pos.array, t * 3 + 3); c.fromArray(pos.array, t * 3 + 6); b.sub(a); c.sub(a); b.cross(c).normalize(); if (!isFinite(b.x)) continue;
      for (let k = 0; k < 3; k++) { const i = t + k, kk = clamp(Math.hypot(it.disp[i * 3], it.disp[i * 3 + 1], it.disp[i * 3 + 2]) / 0.03, 0, 1); V.set(it.nor0[i * 3], it.nor0[i * 3 + 1], it.nor0[i * 3 + 2]).multiplyScalar(1 - kk).addScaledVector(b, kk).normalize(); nor.array[i * 3] = V.x; nor.array[i * 3 + 1] = V.y; nor.array[i * 3 + 2] = V.z; }
    }
    pos.needsUpdate = true; if (nor) nor.needsUpdate = true; col.needsUpdate = true; g.computeBoundingSphere();
  }
  reset() { for (const it of this.items) { it.disp.fill(0); it.dm.fill(0); const pos = it.g.attributes.position; pos.array.set(it.pos0); if (it.nor0) { it.g.attributes.normal.array.set(it.nor0); it.g.attributes.normal.needsUpdate = true; } it.g.attributes.color.array.fill(1); pos.needsUpdate = true; it.g.attributes.color.needsUpdate = true; it.g.computeBoundingSphere(); } this.hits = 0; }
}

// ---------- particles: sparks, smoke and glass shards in one pooled points object ----------
export class Particles {
  constructor(app, N, { readableSmoke = false } = {}) {
    this.a = app; this.N = N; this.i = 0; this.readableSmoke = readableSmoke; const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3).fill(-999); this.col = new Float32Array(N * 3); this.size = new Float32Array(N); this.alpha = new Float32Array(N); this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N); this.kind = new Uint8Array(N); this.s0 = new Float32Array(N); this.smoke = new Float32Array(N); this.a0 = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1)); g.setAttribute('smoke',new THREE.BufferAttribute(this.smoke,1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 400 }, uReadableSmoke: { value: readableSmoke ? 1 : 0 } },
      vertexShader: 'attribute vec3 pcolor; attribute float size; attribute float alpha; attribute float smoke; uniform float uScale; uniform float uReadableSmoke; varying vec3 vC; varying float vA; void main(){ vC=pcolor; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.); float depth=max(.001,-mv.z); gl_PointSize=max(1.5,size*uScale/depth); if(smoke>.5 && uReadableSmoke>.5){ vA*=smoothstep(1.4,max(3.6,size*3.2),depth); gl_PointSize=min(gl_PointSize,uScale*.15); } gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vA*smoothstep(1.,.35,d); if(a<.01) discard; gl_FragColor=vec4(vC,a); }' });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5; app.scene.add(this.pts);
  }
  emit(kind, x, y, z, vx, vy, vz, life, size, r, gg, b, a = 1) {
    const i = this.i++ % this.N, o = i * 3; this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z; this.vel[o] = vx; this.vel[o + 1] = vy; this.vel[o + 2] = vz; this.life[i] = this.max[i] = life; this.kind[i] = kind; this.size[i] = this.s0[i] = size; this.col[o] = r; this.col[o + 1] = gg; this.col[o + 2] = b; this.alpha[i] = this.a0[i] = a; this.smoke[i] = kind === 1 ? 1 : 0; this.geo.attributes.smoke.needsUpdate = true;
  }
  update(dt) {
    const A = this.a; let live = false; this.mat.uniforms.uScale.value = (A.renderer ? A.renderer.domElement.height : 600) * 0.6;
    for (let i = 0; i < this.N; i++) {
      if (this.life[i] <= 0) continue; this.life[i] -= dt; const o = i * 3, k = this.kind[i], f = Math.max(0, this.life[i] / this.max[i]); live = true;
      if (this.life[i] <= 0) { this.pos[o + 1] = -999; this.alpha[i] = 0; continue; }
      if (k === 1) { this.vel[o + 1] += 0.9 * dt; this.vel[o] *= 1 - 1.2 * dt; this.vel[o + 2] *= 1 - 1.2 * dt; this.size[i] = this.s0[i] * (1 + (1 - f) * 2.6); this.alpha[i] = Math.min(1, f * 1.6) * 0.5 * (this.readableSmoke ? Math.min(1,Math.max(0,this.a0[i])) : 1); }
      else { this.vel[o + 1] -= 9.81 * dt; this.alpha[i] = k === 0 ? Math.min(1, f * 2.2) : Math.min(1, f * 3); }
      this.pos[o] += this.vel[o] * dt; this.pos[o + 1] += this.vel[o + 1] * dt; this.pos[o + 2] += this.vel[o + 2] * dt;
      if (k !== 1) { const gy = A.terrain ? A.terrain.hAt(this.pos[o], this.pos[o + 2]) : 0; if (this.pos[o + 1] < gy + 0.02) { this.pos[o + 1] = gy + 0.02; this.vel[o + 1] *= -0.35; this.vel[o] *= 0.6; this.vel[o + 2] *= 0.6; } }
    }
    if (live || this.was) { const at = this.geo.attributes; at.position.needsUpdate = at.size.needsUpdate = at.alpha.needsUpdate = at.pcolor.needsUpdate = true; } this.was = live;
  }
  translate(dx,dz) { for(let i=0;i<this.N;i++) if(this.life[i]>0){this.pos[i*3]+=dx;this.pos[i*3+2]+=dz;} this.geo.attributes.position.needsUpdate=true; }
  dispose() { this.a.scene.remove(this.pts); this.geo.dispose(); this.mat.dispose(); }
}

// ---------- glass: crack and hole shader ----------
const GLASS_VERT = '#include <common>\nvarying vec3 vLoc; uniform mat4 uToCar;', GLASS_BEGIN = '#include <begin_vertex>\nvLoc = (uToCar * vec4(position, 1.)).xyz;';
const GLASS_FRAG_HEAD = '#include <common>\nvarying vec3 vLoc; uniform vec4 uCr[6];\nfloat h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }';
const GLASS_FRAG = `#include <color_fragment>
{ float crk = 0.;
  for (int i = 0; i < 6; i++) { vec4 c = uCr[i]; if (c.w <= 0.) continue; vec3 d = vLoc - c.xyz; float r = length(d); float R = 0.3 + 0.75 * min(c.w, 1.3); if (r > R) continue;
    float ang = atan(d.y * 1.2, d.x * 0.9 + d.z * 0.9 + 0.0001); float a = ang * 6.5 / 3.14159; float seg = floor(a); float ln = 1. - smoothstep(0., 0.05 + 0.1 * r, abs(fract(a) - 0.5) * (0.6 + 0.8 * h21(vec2(seg, 3.))));
    float ring = 1. - smoothstep(0., 0.04, abs(fract(r * 9. + h21(vec2(seg, 1.)) * 0.4) - 0.5) * 0.4); float f = 1. - r / R; crk = max(crk, max(ln * f * 1.3, ring * f * 0.7 * step(0.5, h21(vec2(seg, 7.)))));
    float hr = (c.w - 1.0) * 0.8; if (hr > 0. && r < hr * (0.5 + 0.9 * h21(floor(vLoc.xz * 24. + vLoc.y * 17.)))) discard; }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88), clamp(crk, 0., 1.) * 0.85); diffuseColor.a = max(diffuseColor.a, clamp(crk, 0., 1.) * 0.9); }`;
function patchGlass(mesh, toCar) {
  const mat = mesh.material.clone(), cr = Array.from({ length: 6 }, () => new THREE.Vector4()), um = { value: toCar.clone() };
  mat.onBeforeCompile = sh => { sh.uniforms.uCr = { value: cr }; sh.uniforms.uToCar = um; sh.vertexShader = sh.vertexShader.replace('#include <common>', GLASS_VERT).replace('#include <begin_vertex>', GLASS_BEGIN); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', GLASS_FRAG_HEAD).replace('#include <color_fragment>', GLASS_FRAG); };
  mat.customProgramCacheKey = () => 'vglass'; mat.needsUpdate = true; mesh.material = mat; return cr;
}

const KIND = { door: { hp: 12, mass: 18 }, hood: { hp: 13, mass: 14 }, bumper: { hp: 10, mass: 11 }, mirror: { hp: 5, mass: 1.6 }, spoiler: { hp: 8, mass: 4 }, lamp: { hp: 4, mass: 0.7 }, panel: { hp: 16, mass: 9 } };

function localBox(obj) {   // bounding box of a part's meshes in the part's own frame
  obj.updateWorldMatrix(true, true); const inv = obj.matrixWorld.clone().invert(), box = new THREE.Box3(), c = new THREE.Vector3();
  obj.traverse(o => { if (!o.isMesh || !o.geometry) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < 8; i++) { c.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m); box.expandByPoint(c); } });
  return box;
}
function collectParts(model) { const out = []; model.root.traverse(o => { if (o.userData && o.userData.part) out.push({ obj: o, kind: o.userData.part }); }); return out; }

export class CarDamage {
  constructor(sys, car) {
    this.s = sys; this.car = car; this.app = sys.app; const model = car.model, root = model.root; this.model = model; this.mult = 1; this.glassCr = []; this.smoke = 0; this.dents = 0; this.crashes = 0; this.fx = 0; this.health = 1;
    this.def = new Deformer(model.dentMeshes || [], root, sys.tier);
    root.updateWorldMatrix(true, false); const rinv = root.matrixWorld.clone().invert();
    for (const gm of model.glassMeshes || []) { gm.updateWorldMatrix(true, false); gm.geometry.computeBoundingBox(); const toCar = rinv.clone().multiply(gm.matrixWorld); this.glassCr.push({ cr: patchGlass(gm, toCar), box: gm.geometry.boundingBox.clone().applyMatrix4(toCar) }); }
    this.parts = (model.parts || collectParts(model)).map(p => this.makePart(p, rinv)); this.wheelDmg = model.wheels.map(() => 0);
  }
  makePart(p, rinv) {
    const obj = p.obj, kind = p.kind, K = KIND[kind] || KIND.panel; obj.updateWorldMatrix(true, true);
    if (kind === 'mirror' || kind === 'bumper' || kind === 'spoiler' || kind === 'lamp') { const b = localBox(obj), c = b.getCenter(new THREE.Vector3()); for (const ch of obj.children) ch.position.sub(c); obj.position.add(c); obj.updateWorldMatrix(true, true); }
    Bx.makeEmpty(); obj.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); Bx.union(o.geometry.boundingBox.clone().applyMatrix4(rinv.clone().multiply(o.matrixWorld))); } });
    const center = Bx.getCenter(new THREE.Vector3()), size = Bx.getSize(new THREE.Vector3());
    return { name: obj.name || kind, kind, obj, parent: obj.parent, pos: obj.position.clone(), quat: obj.quaternion.clone(), scale: obj.scale.clone(), center, r: Math.max(0.25, size.length() * 0.5), hpMax: K.hp * (p.hp || 1), hp: K.hp * (p.hp || 1), mass: p.mass || K.mass, hang: 0, hangT: 0, detached: false, side: Math.sign(center.x) || 1 };
  }
  // one crash record from vcrash.js
  hit(rec) {
    const car = this.car, k = this.s.mult * this.mult; if (!k) return; const dv = rec.dv * k, p = rec.point, d = rec.dir, tier = this.s.tier; this.crashes++;
    const depth = clamp((dv - 2.5) / 22 * 0.42, 0.015, 0.5), radius = clamp(0.42 + dv * 0.035, 0.45, 1.25);
    this.def.apply(p, d, depth, radius, this.crashes * 13 + 1); this.dents += dv;   // the direction is the force on the car, so it points into the panel
    car.wheelDef.forEach((wd, i) => { const s = car.wheelState[i]; if (s.lost) return; const dist = Math.hypot(p.x - wd.pos[0], (p.z - wd.pos[2]) * 0.8); if (dist > 0.95 || dv < 5.5) return; this.wheelDmg[i] += dv * (1 - dist / 1.2); const w = this.wheelDmg[i]; if (w > 20) this.loseWheel(i, rec); else if (w > 8) s.flat = clamp(s.flat + w / 24, 0, 1); });
    if (p.z > 0.4 && dv > 5) car.steerBend = clamp(car.steerBend + d.x * dv * 0.0045, -0.16, 0.16);
    if (p.z > car.p.L / 2 - 1.1 && Math.abs(d.z) > 0.25 && dv > 6) { car.engineHealth = Math.max(0.3, car.engineHealth - dv * 0.011); this.smoke = Math.min(1, this.smoke + dv / 30); }
    for (const g of this.glassCr) {
      if (dv < 5 || !g.box.clone().expandByScalar(0.45).containsPoint(p)) continue; let slot = -1; for (let i = 0; i < 6; i++) if (g.cr[i].w > 0 && Math.hypot(g.cr[i].x - p.x, g.cr[i].y - p.y, g.cr[i].z - p.z) < 0.45) slot = i;
      if (slot < 0) { slot = g.cr.findIndex(v => v.w <= 0); if (slot < 0) slot = this.crackAt = ((this.crackAt || 0) + 1) % 6; g.cr[slot].set(p.x, p.y, p.z, 0); }
      const v = g.cr[slot], was = v.w; v.w = was + dv / 14; if (was < 1 && v.w >= 1) this.shatter(p, tier);
    }
    for (const part of this.parts) { if (part.detached) continue; const dist = part.center.distanceTo(p), reach = part.r + 0.15 + dv * 0.03; if (dist > reach) continue; part.hp -= dv * (1 - (dist / reach) * 0.7) * 1.1; part.hang = clamp(1 - part.hp / part.hpMax, 0, 1); if (part.hp <= 0) this.detach(part, rec); }
    this.s.sparks(rec.worldPoint, rec.worldDir, clamp(Math.round(dv * 1.6), 6, 42));
    if (dv > 9) for (let i = 0; i < (tier === 'low' ? 2 : 5); i++) this.s.parts.emit(1, rec.worldPoint.x, rec.worldPoint.y + 0.2, rec.worldPoint.z, (RND() - 0.5) * 2, 0.8 + RND(), (RND() - 0.5) * 2, 1.6 + RND(), 0.7 + RND() * 0.5, 0.45, 0.43, 0.41, 0.6);
    this.health = this.healthNow(); this.s.onChange && this.s.onChange(car);
  }
  shatter(p, tier) {
    const car = this.car, w = new THREE.Vector3(p.x, p.y, p.z).applyQuaternion(car.cq).add(car.cp), n = tier === 'low' ? 0 : 26;
    for (let i = 0; i < n; i++) this.s.parts.emit(2, w.x, w.y, w.z, car.vel.x * 0.4 + (RND() - 0.5) * 4, car.vel.y * 0.2 + 1 + RND() * 3, car.vel.z * 0.4 + (RND() - 0.5) * 4, 3 + RND() * 3, 0.035 + RND() * 0.04, 0.8, 0.9, 0.95, 1);
  }
  loseWheel(i, rec) {
    const car = this.car, s = car.wheelState[i]; if (s.lost) return; const piv = car.model.wheels[i].pivot; s.lost = true; s.flat = 0; piv.scale.set(1, 1, 1); piv.rotation.set(0, car.wp[i].st, 0);
    this.s.makeDebris({ obj: piv, mass: 22, car, owner: { wheel: i, dmg: this }, kind: 'wheel', radius: car.p.wr, speed: 2 + rec.dv * 0.25, dir: rec.worldDir, spin: 0 });
  }
  detach(part, rec) {
    part.detached = true; part.hang = 1; this.s.makeDebris({ obj: part.obj, mass: part.mass, car: this.car, owner: { part, dmg: this }, kind: 'box', speed: 1.5 + rec.dv * 0.3, dir: rec.worldDir, spin: 1 });
    if (part.kind === 'door' && this.model.doors) { const d = this.model.doors.find(x => x.pivot === part.obj); if (d) d.hang = 0; } this.s.sparks(rec.worldPoint, rec.worldDir, 14);
  }
  healthNow() { const c = this.car; let h = 1 - Math.min(0.5, this.dents / 140); for (const p of this.parts) if (p.detached) h -= 0.05; h -= c.wheelState.filter(s => s.lost).length * 0.1 + c.wheelState.filter(s => s.flat > 0.3).length * 0.04 + (1 - c.engineHealth) * 0.3; return clamp(h, 0, 1); }
  // hanging parts follow their damage: doors ajar, bonnet lifting, bumpers sagging, mirrors and wings folding
  update(dt) {
    const car = this.car, m = this.model, t = performance.now() / 1000;
    for (const p of this.parts) {
      if (p.detached) continue; p.hangT += (p.hang - p.hangT) * Math.min(1, dt * 6); const hh = clamp((p.hangT - 0.3) / 0.7, 0, 1), rattle = hh > 0 ? Math.sin(t * 24 + p.center.x * 9) * 0.02 * Math.min(1, car.speed / 8) * hh : 0;
      if (p.kind === 'door') { const d = m.doors.find(x => x.pivot === p.obj); if (d) d.hang = hh * 0.9; } else if (p.kind === 'hood') p.obj.rotation.x = -hh * 0.75 + rattle;
      else if (p.kind === 'bumper') { p.obj.rotation.z = p.side * hh * 0.35 + rattle; p.obj.rotation.x = (p.center.z > 0 ? -1 : 1) * hh * 0.12; p.obj.position.y = p.pos.y - hh * 0.07; }
      else { p.obj.rotation.z = p.side * hh + rattle; p.obj.rotation.x = -hh * 0.3; }
    }
    if (this.smoke > 0) { this.fx += dt * (4 + this.smoke * (this.s.tier === 'low' ? 10 : 24)); while (this.fx > 1) { this.fx--; V.set(0, car.p.belt - 0.85, car.p.L / 2 - 0.9).applyQuaternion(car.cq).add(car.cp); this.s.parts.emit(1, V.x + (RND() - 0.5) * 0.4, V.y, V.z + (RND() - 0.5) * 0.4, car.vel.x * 0.25, 1.3 + RND(), car.vel.z * 0.25, 1.8 + RND() * 1.2, 0.5 + RND() * 0.4, 0.2, 0.2, 0.21, 0.65); } }
    if (car.upDot < 0.5 && car.speed > 3.5 && RND() < dt * 22) this.s.sparks(car.cp, V.set(-car.vel.x, 0, -car.vel.z).normalize(), 4);   // a wreck grinding along on its roof or side
  }
  repair() {
    this.def.reset(); for (const p of this.parts) { if (p.detached) this.s.removeDebris(d => d.owner && d.owner.part === p); p.detached = false; p.hp = p.hpMax; p.hang = p.hangT = 0; p.parent.add(p.obj); p.obj.position.copy(p.pos); p.obj.quaternion.copy(p.quat); p.obj.scale.copy(p.scale); }
    if (this.model.doors) for (const d of this.model.doors) d.hang = 0;
    this.car.wheelState.forEach((s, i) => { if (s.lost) { this.s.removeDebris(d => d.owner && d.owner.wheel === i && d.owner.dmg === this); this.model.root.add(this.model.wheels[i].pivot); } s.lost = false; s.flat = 0; }); this.wheelDmg.fill(0);
    for (const g of this.glassCr) g.cr.forEach(v => v.set(0, 0, 0, 0)); this.car.steerBend = 0; this.car.engineHealth = 1; this.smoke = 0; this.dents = 0; this.health = 1; this.s.onChange && this.s.onChange(this.car);
  }
}

export function createDamage(app, lab) {
  const S = { app, lab, tier: lab ? lab.tier : 'high', mult: 1, debris: [], cars: new Set(), rt: null, onChange: null };
  S.parts = new Particles(app, S.tier === 'low' ? 220 : 700); S.cap = S.tier === 'low' ? 24 : 60;
  S.attach = car => { if (car.dmg) return car.dmg; const d = car.dmg = new CarDamage(S, car); S.cars.add(car); const r = car.render.bind(car); car.render = (a, dt) => { r(a, dt); d.update(dt); }; return d; };
  S.sparks = (wp, wd, n) => { const k = S.tier === 'low' ? 0.4 : 1; for (let i = 0; i < Math.round(n * k); i++) { const sp = 2 + RND() * 7; S.parts.emit(0, wp.x, wp.y, wp.z, wd.x * sp * 0.4 + (RND() - 0.5) * sp, 1 + RND() * sp * 0.5, wd.z * sp * 0.4 + (RND() - 0.5) * sp, 0.35 + RND() * 0.5, 0.05 + RND() * 0.04, 1, 0.72 + RND() * 0.2, 0.35, 1); } };
  S.makeDebris = ({ obj, mass, car, owner, kind, radius, speed, dir, spin }) => {
    const R = app.phys.R, w = app.phys.world; obj.updateWorldMatrix(true, true); const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(); obj.matrixWorld.decompose(wp, wq, ws);
    const box = localBox(obj), c = box.getCenter(new THREE.Vector3()), h = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    app.scene.attach(obj); obj.position.copy(wp); obj.quaternion.copy(wq);
    const v = car.body.linvel(), av = car.body.angvel(), r = new THREE.Vector3().subVectors(wp, car.cp), kick = speed * (0.7 + RND() * 0.6), dx = dir ? dir.x : 0, dy = dir ? dir.y : 0, dz = dir ? dir.z : 0;
    const body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z).setRotation({ x: wq.x, y: wq.y, z: wq.z, w: wq.w }).setLinvel(v.x + av.y * r.z - av.z * r.y + dx * kick, v.y + 1.5 + RND() * 2 + dy * kick, v.z + av.x * r.y - av.y * r.x + dz * kick).setAngvel({ x: av.x + (RND() - 0.5) * 6 * spin, y: av.y + (RND() - 0.5) * 6 * spin, z: av.z + (RND() - 0.5) * 6 * spin }).setLinearDamping(0.04).setAngularDamping(0.35).setCcdEnabled(true));
    let desc; if (kind === 'wheel') desc = R.ColliderDesc.cylinder(0.12, radius).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setRestitution(0.45).setFriction(0.8); else desc = R.ColliderDesc.cuboid(Math.max(0.04, h.x * ws.x), Math.max(0.03, h.y * ws.y), Math.max(0.04, h.z * ws.z)).setTranslation(c.x * ws.x, c.y * ws.y, c.z * ws.z).setRestitution(0.25).setFriction(0.6);
    desc.setMass(mass).setCollisionGroups(GRP_DEBRIS); w.createCollider(desc, body);
    S.debris.push({ obj, body, owner, born: performance.now() }); while (S.debris.length > S.cap) { const o = S.debris.find(d => !d.owner || d.owner.wheel === undefined) || S.debris[0]; S.removeDebris(d => d === o, true); }
  };
  S.removeDebris = (pred, drop) => { const keep = []; for (const d of S.debris) { if (pred(d)) { try { app.phys.world.removeRigidBody(d.body); } catch (e) { /* gone with the world */ } if (drop) app.scene.remove(d.obj); } else keep.push(d); } S.debris = keep; };
  S.clear = () => { S.removeDebris(() => true, true); S.cars.clear(); };
  // follow the physics: debris meshes copy their bodies once per frame (last sub-step), particles run on the step clock
  const postHook = h => { const P = app.phys; if (S.rt !== app.lv.rt) { S.rt = app.lv.rt; S.removeDebris(() => true, true); S.cars.clear(); } S.parts.update(h); if (P.sub !== (P.subs || 1) - 1) return;
    for (const d of S.debris) { const t = d.body.translation(), q = d.body.rotation(); d.obj.position.set(t.x, t.y, t.z); d.obj.quaternion.set(q.x, q.y, q.z, q.w); } };
  app.phys.post.push(postHook); const unsub = app.vcrash ? app.vcrash.on(rec => { if (rec.car.dmg) rec.car.dmg.hit(rec); }) : null;
  S.dispose = () => { S.clear(); S.parts.dispose(); app.phys.post = app.phys.post.filter(f => f !== postHook); unsub && unsub(); };
  return S;
}
