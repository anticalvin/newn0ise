// New things get their shaders before you see them. A material seen for the first time in the middle of a frame stops the game while the graphics driver builds it (50 to 900 ms each, measured).
// Here everything that joins the scene is noticed, its programs are built off the main thread (KHR_parallel_shader_compile), and it is drawn once they are ready. Nothing waits longer than LIMIT for its pictures, or PATIENT for a program.
import * as THREE from 'three';

// BUDGET: ms a frame for first use of finished programs and for pictures. Pictures under SMALL pixels are not worth waiting for.
const LIMIT = 900, PATIENT = 7000, QUEUE = 200, BUDGET = 3, FLIGHT = 4, SMALL = 128 * 128, MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'], listeners = new Set(), drawable = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
let hooked = false;
function hook() { if (hooked) return; hooked = true; const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...a) { const r = add.apply(this, a); for (const l of listeners) for (const o of a) if (o?.isObject3D) l.add(o); return r; }; }
/* everything about an object that gives the same material another program */
export const variant = o => (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.morphTargetInfluences?.length ? 8 : 0) | (o.receiveShadow ? 16 : 0) | (o.isPoints ? 32 : 0) | (o.isBatchedMesh ? 64 : 0) | (o.geometry?.attributes?.tangent ? 128 : 0) | (o.geometry?.attributes?.color?.itemSize === 4 ? 256 : 0) | (o.instanceMorph ? 512 : 0);

/* pictures of these materials the graphics card has not got yet */
export const pictures = (mats, has) => { const out = new Set(); for (const m of mats) for (const k of MAPS) { const t = m[k], i = t?.image; if (t?.isTexture && t.version > 0 && !t.isRenderTargetTexture && i && (i.width || i.videoWidth || 0) * (i.height || i.videoHeight || 0) > SMALL && !has(t)) out.add(t); } return [...out]; };
/* a shadow material of somebody's own joins in here: a function that gives it back */
export const ownShadows = new Set();
/* one empty object per kind of shadow caster, so the shadow programs are built while the world loads: the renderer makes those itself and never ahead of time */
function casters() {
  const g = new THREE.Group(), geo = new THREE.BufferGeometry(), tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); tex.needsUpdate = true; g.name = 'shadow kinds'; g.userData.warm = false;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(12), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 4)); const bone = new THREE.Bone(); g.add(bone);
  const basic = o => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, ...o }), put = m => { m.castShadow = true; m.frustumCulled = false; m.userData.warm = false; g.add(m); };
  for (const own of ownShadows) { const o = own(geo), m = new THREE.InstancedMesh(o.geometry, basic({ side: o.material.side }), 1); m.customDepthMaterial = o.material; put(m); }
  for (const side of [THREE.FrontSide, THREE.DoubleSide]) for (const skin of [0, 1, 2]) for (const kind of skin === 2 ? [0, 3] : [0, 1, 2, 3]) {   /* plain, cut out by its picture, thinned by a mask as cloth is */
    const mat = basic({ side, alphaTest: skin === 1 ? .5 : 0, map: skin === 1 ? tex : null, alphaMap: skin === 2 ? tex : null }), m = kind === 3 ? new THREE.SkinnedMesh(geo, mat) : kind ? new THREE.InstancedMesh(geo, mat, 1) : new THREE.Mesh(geo, mat); if (kind === 3) m.bind(new THREE.Skeleton([bone]), new THREE.Matrix4());
    if (kind === 2) m.setColorAt(0, new THREE.Color(1, 1, 1)); put(m);
  }
  g.userData.end = () => { g.removeFromParent(); g.traverse(m => { m.material?.dispose(); m.isInstancedMesh && m.dispose(); m.skeleton?.dispose(); }); geo.dispose(); tex.dispose(); };
  return g;
}
/* the person (or other thing marked `whole`) this mesh is a part of: it is seen when every part is ready, never a body still waiting for its clothes */
const wholeOf = o => { for (let p = o; p; p = p.parent) if (p.userData.whole) return p; return null; };
export class Warm {
  constructor(app) { this.a = app; this.q = new Set(); this.known = new WeakMap(); this.used = new WeakSet(); this.wait = []; this.todo = []; this.building = new Set(); this.on = false; this.stats = { built: 0, waited: 0, late: 0, longest: 0 }; }
  start() { if (this.on || this.no) return this.on; const c = this.a.renderer.getContext?.(); if (this.no = !this.a.renderer.isWebGLRenderer || !c?.getExtension('KHR_parallel_shader_compile'))  return false; hook(); listeners.add(this.q); this.a.scene.add(this.kinds = casters()); this.kindsT = 90; return this.on = true; }
  stop() { this.old?.userData.end(); this.kinds?.userData.end(); this.kinds = this.old = null; listeners.delete(this.q); this.q.clear(); for (const w of this.wait.concat(this.todo)) { this.show(w); w.whole?.userData.ready?.(); } this.wait.length = this.todo.length = 0; this.on = false; }
  /* draw the shadow kinds once more: the number of lights is part of their programs too, and it is only known when everything stands. A new set, for three never builds a shadow material again by itself; the old one goes once the new one is drawn. They are kept, or the programs would go with them */
  again(frames = 4) { if (!this.kinds) return; this.old?.userData.end(); this.old = this.kinds; this.old.visible = false; this.a.scene.add(this.kinds = casters()); this.kindsT = frames; }
  show(w) { if (w.o.layers.mask === 0) w.o.layers.mask = w.mask; w.done?.(); }
  /* something not in the scene yet (a person's look): resolves when it can be worn without a stall */
  prepare(root) {
    if (!this.on) return Promise.resolve(); const all = [], now = performance.now();
    root.traverse(o => { if (drawable(o) && o.material) all.push(new Promise(done => { this.todo.push({ o, mats: [].concat(o.material), mask: o.layers.mask, t: now, done }); })); });
    return Promise.all(all);
  }
  fresh(o, mats) { const v = variant(o); let n = false; for (const m of mats) { let k = this.known.get(m); if (!k) this.known.set(m, k = new Set()); const id = v + m.version * 1024; if (!k.has(id)) { k.add(id); n = true; } } return n; }
  /* call once a frame, just before the picture is drawn; target is what the scene is drawn into and tone its tone mapping: both are part of a program, and one built for the screen is no use to a picture drawn into a buffer */
  update(target = null, tone = null) {
    if (!this.on) return; { const now = !!this.a.geo?.ready + ' ' + Object.values(this.a.steadyLights?.most || {}).join(); if (now !== this.drawnAt) { this.drawnAt = now; this.again(); } if (this.kinds?.visible && --this.kindsT < 0) { this.kinds.visible = false; this.old?.userData.end(); this.old = null; } } const { renderer: R, scene, camera } = this.a, now = performance.now();
    if (this.q.size) {
      const news = [], same = [], all = new Set();
      for (const root of this.q) { let p = root; while (p.parent) p = p.parent; if (p !== scene) continue; root.traverse(o => { if (!drawable(o) || !o.material || o.userData.warm === false || !o.layers.mask) return; const mats = [].concat(o.material), whole = wholeOf(o), n = this.fresh(o, mats); if (whole) all.add(whole); if (n || whole) (n ? news : same).push({ o, mats, mask: o.layers.mask, t: now, whole }); }); } this.q.clear();
      const part = new Set(news.map(w => w.whole).filter(Boolean)); for (const w of news.concat(same.filter(w => part.has(w.whole)))) { this.todo.push(w); w.o.layers.mask = 0; } for (const h of all) if (!part.has(h)) h.userData.ready?.();
    }
    // a few at a time: the driver answers every other question late while it is building many
    let busy = 0; for (const p of this.building) if (this.used.has(p) || p.isReady()) this.building.delete(p); else busy++;
    if (this.todo.length && (busy < FLIGHT || now - this.todo[0].t > QUEUE)) {
      const list = [], kinds = new Set(); while (this.todo.length && (!this.a.geo?.ready || kinds.size < FLIGHT)) { const w = this.todo.shift(); w.mats.forEach(m => kinds.add(m)); w.o.layers.mask = w.mask; list.push(w); }
      const keep = R.getRenderTarget(), look = R.toneMapping, fake = { traverseVisible() {}, traverse(fn) { for (const w of list) { fn(w.o); w.l = w.mats.map(m => R.properties.get(m).currentProgram).filter(p => p && !this.used.has(p)); } } }; fake.traverse = fake.traverse.bind(this);
      try { R.setRenderTarget(target); if (tone != null) R.toneMapping = tone; R.compile(fake, camera, scene); } catch (e) { console.warn('warm: ' + e.message); } finally { R.setRenderTarget(keep); R.toneMapping = look; }
      const has = t => R.properties.get(t).__version === t.version;
      for (const w of list) { this.stats.built++; w.l ||= []; w.pics = pictures(w.mats, has); w.has = has; for (const p of w.l) this.building.add(p); if (w.l.length || w.pics.length || w.whole) { this.wait.push(w); w.o.layers.mask = 0; this.stats.waited++; } else this.show(w); }
    }
    // finished work is taken over a little at a time: reading a new program's inputs and sending a picture both hold up the frame
    const left = () => performance.now() - now < BUDGET; let sent = false;
    for (let i = 0; i < this.wait.length; i++) {
      const w = this.wait[i], late = now - w.t > (!this.a.geo?.ready ? LIMIT * 3 : w.l.length ? PATIENT : LIMIT);   // a program that is not ready and is drawn all the same stops the game until it is: a thing that comes later is the smaller fault
      if (!late) {
        while (w.l.length && left() && (this.used.has(w.l[0]) || w.l[0].isReady())) { const p = w.l.shift(); if (!this.used.has(p)) { p.getUniforms(); p.getAttributes(); this.used.add(p); } }
        while (w.pics.length && (w.has(w.pics[0]) || !sent && left())) { const t = w.pics.shift(); if (!w.has(t)) { R.initTexture(t); sent = true; } }
        if (w.l.length || w.pics.length) continue;
      }
      w.ok = true; if (w.whole && !late && (this.todo.some(v => v.whole === w.whole) || this.wait.some(v => v.whole === w.whole && !v.ok))) continue;
      if (late) this.stats.late++; this.stats.longest = Math.max(this.stats.longest, now - w.t); if (!w.whole) { this.show(w); this.wait.splice(i--, 1); continue; }
      this.wait = this.wait.filter(v => v.whole !== w.whole || (this.show(v), false)); this.todo = this.todo.filter(v => v.whole !== w.whole || (this.show(v), false)); i = -1; w.whole.userData.ready?.();   // everybody arrives dressed
    }
  }
}
