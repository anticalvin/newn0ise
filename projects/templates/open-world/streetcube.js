// What a car's paint and windows really mirror: the street it stands in. A small cube picture is taken from the middle of your car, one side of it a frame, of the buildings, the ground and the sky only, and every car near you reads it
// (carStreet in carfinish.js). Far softer and cheaper than a mirror, and it moves past as you drive. Without it (phones, slow graphics cards, indoors) the cars keep the street drawn by formula.
import * as THREE from 'three';
import { CAR } from './carfinish.js';
export const STREET = 11, SIZE = 128, REACH = 320;   // the layer the cube's camera sees; pixels a side; how far it looks, in metres
/* which side to draw this frame, or -1. busy: how short of processor time the game is (0..3) */
export const sideNow = (frame, busy) => { const every = busy > 1 ? 3 : busy ? 2 : 1; return frame % every ? -1 : Math.floor(frame / every) % 6; };
export class StreetCube {
  constructor(world) { this.w = world; this.frame = 0; this.drawn = 0; this.k = 0; }
  make() {
    this.rt = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.CubeCamera(.3, REACH, this.rt); this.cam.coordinateSystem = this.w.a.renderer.coordinateSystem; this.cam.updateCoordinateSystem(); for (const c of this.cam.children) c.layers.set(STREET); CAR.uCarCube.value = this.rt.texture;
  }
  /* buildings, roads and ground near you; new squares and the pieces they are cut into join in as they come */
  tag(f) { for (const t of this.w.tiles.values()) { if (!t.group || Math.abs(t.ox + this.w.T / 2 - f.x) > this.w.T / 2 + REACH || Math.abs(t.oz + this.w.T / 2 - f.z) > this.w.T / 2 + REACH) continue; t.group.traverse(o => { if (o.isMesh && o.layers.mask && t.mats?.includes(o.material)) o.layers.enable(STREET); }); } this.w.a.env.sky.layers.enable(STREET); }
  /* just before the picture is drawn, when the number of lights is settled: every light has to count here as well, or the materials would be built anew */
  update(on, busy = 0) {
    const w = this.w, a = w.a; if (!on) { if (this.k) { this.k = 0; this.drawn = 0; CAR.uCarCubeK.value = 0; } return; } if (!this.rt) this.make();
    const side = sideNow(this.frame++, busy); this.k = Math.min(1, this.k + (this.drawn >= 6 ? .05 : 0)); CAR.uCarCubeK.value = this.k; if (side < 0) return;
    const R = a.renderer, f = w.focus(), y = (Number.isFinite(f.y) ? f.y : w.walker.y) + 1.15; if (side === 0 || !this.drawn) this.tag(f); const L = a.steadyLights; for (const s of [L.known, ...Object.values(L.spare)]) for (const l of s) l.layers.enable(STREET); for (const l of [a.env.sun, a.env.shadow.near, a.env.hemi]) l.layers.enable(STREET);
    const c = this.cam, U = a.env.sky.material.uniforms, sky = a.env.sky, keep = { rt: R.getRenderTarget(), face: R.getActiveCubeFace(), mip: R.getActiveMipmapLevel(), auto: R.shadowMap.autoUpdate, need: R.shadowMap.needsUpdate, vol: U.uVol.value, disc: U.uDisc.value, x: sky.position.x, y: sky.position.y, z: sky.position.z, own: a.scene.matrixWorldAutoUpdate };
    c.position.set(f.x - w.origin.x, y, f.z - w.origin.z); c.updateMatrixWorld(true); R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; U.uVol.value = 0; U.uDisc.value = 0; sky.position.copy(c.position); sky.updateMatrixWorld(true); a.scene.matrixWorldAutoUpdate = false;
    try { R.setRenderTarget(this.rt, side); R.render(a.scene, c.children[side]); this.drawn++; } finally { R.setRenderTarget(keep.rt, keep.face, keep.mip); R.shadowMap.autoUpdate = keep.auto; R.shadowMap.needsUpdate = keep.need; U.uVol.value = keep.vol; U.uDisc.value = keep.disc; sky.position.set(keep.x, keep.y, keep.z); sky.updateMatrixWorld(true); a.scene.matrixWorldAutoUpdate = keep.own; }
  }
  dispose() { CAR.uCarCubeK.value = 0; CAR.uCarCube.value = null; this.rt?.dispose(); this.rt = null; this.drawn = this.k = 0; }
}
