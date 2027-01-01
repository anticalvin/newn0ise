// The room is some thirteen hundred separate things, and most of them never move: books, tins, boards, skirting. Drawing each on its own took longer than all the light in the room.
// Still things that look the same are drawn as one. The originals stay where they are, for clicking and for whatever code holds them, only not drawn.
// If one of them moves, hides or changes colour, its set comes apart again at once and that one is never joined again.
import * as THREE from 'three';
import { join } from '../core/carjoin.js';
export const ASIDE = 7;   /* the layer of things that are there but drawn by their joined set */
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'displacementMap', 'lightMap'], tint = m => m.color.getHex() * 31 + m.roughness * 977 + m.metalness * 613 + m.emissiveIntensity * 211 + m.emissive.getHex();
/* simple(m): nothing but the room's own light was added to this material, so where its points are kept makes no difference to it */
function look(m, simple) {
  if (m.type !== 'MeshStandardMaterial' || m.transparent || m.alphaTest > 0 || m.alphaToCoverage || m.displacementMap || !m.visible || !simple(m)) return null;
  if (m.emissive.getHex() && m.emissiveIntensity > 0 || Object.keys(m.userData).length) return m.uuid;   // it may be switched, or is marked: only ever itself
  return [m.color.getHex(), m.roughness, m.metalness, m.envMapIntensity, m.side, m.flatShading, m.vertexColors, m.depthWrite, m.depthTest, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.normalScale.x, m.normalScale.y, m.bumpScale, m.aoMapIntensity, ...MAPS.map(k => m[k]?.uuid || '')].join();
}
const float = a => a.array instanceof Float32Array;
const shape = g => Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize + g.attributes[k].normalized + g.attributes[k].array.constructor.name).join();
export function fits(o) { const g = o.geometry; return o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.morphTargetInfluences?.length && o.layers.mask === 1 && o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && !o.customDepthMaterial && g?.attributes.position && g.drawRange.start === 0 && g.drawRange.count === Infinity && !Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute) && float(g.attributes.position) && (!g.attributes.normal || float(g.attributes.normal)) && g.attributes.position.count < 20000; }
const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

export class StillRoom {
  constructor(scene, { simple = () => false, leave = () => false } = {}) { this.scene = scene; this.simple = simple; this.leave = leave; this.sets = []; this.restless = new WeakSet(); this.seen = new Map(); this.queue = []; this.at = 0; this.saved = 0; }
  /* look at everything once; what has not moved by the next look is taken to be still */
  survey() {
    const sets = new Map(), next = new Map(); this.scene.updateMatrixWorld();
    this.scene.traverse(o => { if (!fits(o) || this.restless.has(o) || o.userData.joined || this.leave(o) || !shown(o)) return; const k = look(o.material, this.simple); if (k === null) return;
      const key = o.matrixWorld.elements.join(), was = this.seen.get(o); next.set(o, key); if (was !== key) return;
      const id = [k, shape(o.geometry), o.castShadow, o.receiveShadow, o.renderOrder, !!o.userData.outside].join('|'); (sets.get(id) || sets.set(id, []).get(id)).push(o); });
    this.seen = next; this.queue = [...sets.values()].filter(l => l.length > 1); return this.queue.length;
  }
  /* one set at a time, so nobody sees it happen */
  step() {
    const list = this.queue.pop()?.filter(o => fits(o) && !this.restless.has(o) && shown(o)); if (!list || list.length < 2) return false;
    const a = list[0], host = a.userData.outside ? this.hostOf(a) : this.scene, mesh = new THREE.Mesh(join(list, host), a.material);
    mesh.name = 'joined still things'; mesh.castShadow = a.castShadow; mesh.receiveShadow = a.receiveShadow; mesh.renderOrder = a.renderOrder; mesh.raycast = () => {}; mesh.userData.joined = list.length; if (a.userData.outside) mesh.userData.outside = true; host.add(mesh); mesh.updateMatrixWorld(true);
    const at = new Float32Array(list.length * 12); list.forEach((o, i) => { this.note(o, at, i * 12); o.layers.set(ASIDE); });
    this.sets.push({ list, mesh, at, tint: list.map(o => tint(o.material)), mats: list.map(o => o.material), geos: list.map(o => o.geometry) }); this.saved += list.length - 1; return true;
  }
  hostOf(o) { let p = o; while (p.parent && p.parent !== this.scene) p = p.parent; return p === o ? this.scene : p; }
  note(o, to, i) { const e = o.matrixWorld.elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) to[i++] = e[c * 4 + r]; }
  moved(o, at, i) { const e = o.matrixWorld.elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) if (Math.abs(at[i++] - e[c * 4 + r]) > 1e-4) return true; return false; }
  /* every frame: has anything stirred? Colours are looked at in turns, a set a frame */
  watch() {
    const turn = this.at++ % Math.max(1, this.sets.length);
    for (let n = this.sets.length - 1; n >= 0; n--) { const s = this.sets[n]; let out = null;
      for (let i = 0; i < s.list.length; i++) { const o = s.list[i]; if (!shown(o) || o.material !== s.mats[i] || o.geometry !== s.geos[i] || this.moved(o, s.at, i * 12) || n === turn && tint(o.material) !== s.tint[i] || !this.within(o)) (out ||= []).push(o); }
      if (out) { for (const o of out) this.restless.add(o); this.apart(n); this.again = 90; } }
    if (this.again && !--this.again) { this.survey(); this.survey(); }   // the rest of that set may be joined again once things are quiet
    this.step();
  }
  within(o) { for (let p = o; p; p = p.parent) if (p === this.scene) return true; return false; }
  apart(n) { const s = this.sets[n]; for (const o of s.list) o.layers.set(0); s.mesh.removeFromParent(); s.mesh.geometry.dispose(); this.sets.splice(n, 1); this.saved -= s.list.length - 1; }
  clear() { while (this.sets.length) this.apart(this.sets.length - 1); this.queue = []; this.seen = new Map(); }
}
