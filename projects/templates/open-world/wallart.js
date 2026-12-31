// Paint and posters on buildings live as long as the building's own walls do. The street's things go when you are 430 m away; the wall stands until 1 250 m, and so does what is on it.
// Each square kilometre has its own copy of the two materials (same pictures, same program), so its art comes in softly once its walls stand and the pictures are ready.
// Names on garden walls and litter are not here: they come and go with the garden wall and the street, in graffiti.js and papers.js.
import * as THREE from 'three';

/* how strongly the art shows: nothing before the wall is there or while a picture is missing, then a short fade */
export const shown = (k, dt, wall, ready) => !ready || wall < .97 ? 0 : Math.min(1, k + dt * 1.8);
// The same oriented, height-bounded hole that hides the actual streamed
// building exterior must hide its decals, including a facade seen from above.
// Reuse the live uniform holders: origin rebases and home exits stay coherent.
export function clipWallArt(material, hole) {
  if (!hole?.uHole || !hole?.uHoleYaw || !hole?.uHoleY) return material;
  material.customProgramCacheKey = () => 'mz-wall-art-live-hole-v1';
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, hole);
    sh.vertexShader=sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vArtWorld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArtWorld=(modelMatrix*vec4(position,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vArtWorld; uniform vec4 uHole; uniform float uHoleYaw; uniform vec2 uHoleY;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nvec2 hd=vArtWorld.xz-uHole.xy; float hc=cos(uHoleYaw),hs=sin(uHoleYaw); if(uHole.z>0. && vArtWorld.y>uHoleY.x && vArtWorld.y<uHoleY.y && abs(hd.x*hc-hd.y*hs)<uHole.z && abs(hd.x*hs+hd.y*hc)<uHole.w) discard;');
  };
  return material;
}
export class WallArt {
  constructor(world) { this.w = world; this.sets = new Map(); }
  /* one step a frame; does nothing where the tile already has its art */
  *hang(t, H, F) {
    if (this.sets.has(t.key)) return; const w = this.w, live = () => w.tiles.get(t.key) === t && t.lod !== 'far', S = { t, k: 0, m: [], ready: false }; this.sets.set(t.key, S); yield; if (this.sets.get(t.key) !== S) return;
    this.add(S, w.graffiti.wall(t, H)); yield; if (this.sets.get(t.key) !== S || !live()) return;
    w.papers.mats(); if (!w.papers.cells) { w.papers.load.then(() => { if (w.papers.cells && this.sets.get(t.key) === S) this.add(S, w.papers.wall(t, F)); }); return; } this.add(S, w.papers.wall(t, F));
  }
  add(S, m) { if (!m) return; m.material = clipWallArt(m.material.clone(),this.w.homes?.hole); m.material.opacity = 0; m.visible = false; m.userData.k = 0; S.m.push(m); S.t.group.add(m); }
  update(dt) {
    for (const S of this.sets.values()) { const wall = this.w.tiles.get(S.t.key)===S.t && S.t.lod!=='far' ? S.t.mBld?.userData.u.uFade.value ?? 1 : 0; for (const m of S.m) { const k = m.userData.k = shown(m.userData.k, dt, wall, m.name === 'papers' || this.w.graffiti.done); m.visible = k > 0; m.material.opacity = k; } }
  }
  drop(t) { const S = this.sets.get(t.key); if (!S) return; this.sets.delete(t.key); for (const m of S.m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
  clear() { for (const S of [...this.sets.values()]) this.drop(S.t); }
}
