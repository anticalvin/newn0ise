// New things get their shaders before you see them. A material seen for the first time in the middle of a frame stops the game while the graphics driver builds it (50 to 900 ms each, measured).
// Here everything that joins the scene is noticed, its programs are built off the main thread (KHR_parallel_shader_compile), and it is drawn once they are ready. Nothing waits longer than LIMIT.
import * as THREE from 'three';

// BUDGET: ms a frame for first use of finished programs and for pictures. Pictures under SMALL pixels are not worth waiting for.
const LIMIT = 2500, BUDGET = 3, SMALL = 128 * 128, MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'], listeners = new Set(), drawable = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
let hooked = false;
function hook() { if (hooked) return; hooked = true; const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...a) { const r = add.apply(this, a); for (const l of listeners) for (const o of a) if (o?.isObject3D) l.add(o); return r; }; }
/* everything about an object that gives the same material another program */
export const variant = o => (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.morphTargetInfluences?.length ? 8 : 0) | (o.receiveShadow ? 16 : 0) | (o.isPoints ? 32 : 0) | (o.isBatchedMesh ? 64 : 0) | (o.geometry?.attributes?.tangent ? 128 : 0) | (o.geometry?.attributes?.color?.itemSize === 4 ? 256 : 0) | (o.instanceMorph ? 512 : 0);

/* pictures of these materials the graphics card has not got yet */
export const pictures = (mats, has) => { const out = new Set(); for (const m of mats) for (const k of MAPS) { const t = m[k], i = t?.image; if (t?.isTexture && t.version > 0 && !t.isRenderTargetTexture && i && (i.width || i.videoWidth || 0) * (i.height || i.videoHeight || 0) > SMALL && !has(t)) out.add(t); } return [...out]; };
/* one empty object per kind of shadow caster, so the shadow programs are built while the world loads: the renderer makes those itself and never ahead of time */
function casters() {
  const g = new THREE.Group(), geo = new THREE.BufferGeometry(), tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); tex.needsUpdate = true; g.name = 'shadow kinds'; g.userData.warm = false;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
  for (const side of [THREE.FrontSide, THREE.DoubleSide]) for (const cut of [0, .5]) for (const kind of [0, 1, 2]) {
    const mat = new THREE.MeshBasicMaterial({ side, alphaTest: cut, map: cut ? tex : null, colorWrite: false, depthWrite: false }), m = kind ? new THREE.InstancedMesh(geo, mat, 1) : new THREE.Mesh(geo, mat);
    if (kind === 2) m.setColorAt(0, new THREE.Color(1, 1, 1)); m.castShadow = true; m.frustumCulled = false; m.userData.warm = false; g.add(m);
  }
  g.userData.end = () => { g.removeFromParent(); g.traverse(m => { m.material?.dispose(); m.isInstancedMesh && m.dispose(); }); geo.dispose(); tex.dispose(); };
  return g;
}
export class Warm {
  constructor(app) { this.a = app; this.q = new Set(); this.known = new WeakMap(); this.used = new WeakSet(); this.wait = []; this.on = false; this.stats = { built: 0, waited: 0, late: 0, longest: 0 }; }
  start() { const c = this.a.renderer.getContext?.(); if (this.on || !this.a.renderer.isWebGLRenderer || !c?.getExtension('KHR_parallel_shader_compile')) return false; hook(); listeners.add(this.q); this.a.scene.add(this.kinds = casters()); this.kindsT = 90; return this.on = true; }
  stop() { this.kinds?.userData.end(); this.kinds = null; listeners.delete(this.q); this.q.clear(); for (const w of this.wait) this.show(w); this.wait.length = 0; this.on = false; }
  show(w) { if (w.o.layers.mask === 0) w.o.layers.mask = w.mask; }
  fresh(o, mats) { const v = variant(o); let n = false; for (const m of mats) { let k = this.known.get(m); if (!k) this.known.set(m, k = new Set()); const id = v + m.version * 1024; if (!k.has(id)) { k.add(id); n = true; } } return n; }
  /* call once a frame, just before the picture is drawn; target is what the scene is drawn into */
  update(target = null) {
    if (!this.on) return; if (this.kinds && --this.kindsT < 0) { this.kinds.userData.end(); this.kinds = null; } const { renderer: R, scene, camera } = this.a, now = performance.now();
    if (this.q.size) {
      const list = []; for (const root of this.q) { let p = root; while (p.parent) p = p.parent; if (p !== scene) continue; root.traverse(o => { if (!drawable(o) || !o.material || o.userData.warm === false) return; const mats = [].concat(o.material); if (this.fresh(o, mats)) list.push([o, mats]); }); } this.q.clear();
      if (list.length) {
        const keep = R.getRenderTarget(), progs = new Map(), fake = { traverseVisible() {}, traverse(fn) { for (const [o, mats] of list) { fn(o); progs.set(o, mats.map(m => R.properties.get(m).currentProgram).filter(Boolean)); } } };
        try { R.setRenderTarget(target); R.compile(fake, camera, scene); } catch (e) { console.warn('warm: ' + e.message); } finally { R.setRenderTarget(keep); }
        const has = t => { const p = R.properties.get(t); return p.__version === t.version; };
        for (const [o, mats] of list) { this.stats.built++; const l = (progs.get(o) || []).filter(p => !this.used.has(p)), pics = pictures(mats, has); if ((l.length || pics.length) && o.layers.mask) { this.wait.push({ o, l, pics, has, mask: o.layers.mask, t: now }); o.layers.mask = 0; this.stats.waited++; } }
      }
    }
    // finished work is taken over a little at a time: reading a new program's inputs and sending a picture both hold up the frame
    const left = () => performance.now() - now < BUDGET; let sent = false;
    for (let i = 0; i < this.wait.length; i++) {
      const w = this.wait[i], late = now - w.t > LIMIT;
      if (!late) {
        while (w.l.length && left() && (this.used.has(w.l[0]) || w.l[0].isReady())) { const p = w.l.shift(); if (!this.used.has(p)) { p.getUniforms(); p.getAttributes(); this.used.add(p); } }
        while (w.pics.length && (w.has(w.pics[0]) || !sent && left())) { const t = w.pics.shift(); if (!w.has(t)) { R.initTexture(t); sent = true; } }
        if (w.l.length || w.pics.length) continue;
      }
      if (late) this.stats.late++; this.stats.longest = Math.max(this.stats.longest, now - w.t); this.show(w); this.wait.splice(i--, 1);
    }
  }
}
