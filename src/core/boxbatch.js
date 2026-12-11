// World compiler (render side): a list of boxes {x,y,z,w,h,d,mat,solid} -> one InstancedMesh per material (one draw call per material, per-instance matrices, no per-box objects)
// plus the merged collision boxes for the solid ones. Materials come from the shared FIRST LIGHT library (flmaterials.js), so every project draws architecture the same way.
// Used by every district.* prefab and by `world.compile` for imported FIRST LIGHT scenes. Pure of gameplay: it knows nothing about entities or physics beyond returning boxes.
import * as THREE from 'three';
import { makeMaterials } from './flmaterials.js';

const UNIT = new THREE.BoxGeometry(1, 1, 1);
// surfaces that are flat, thin or glassy do not need to throw shadows (saves a lot of shadow-map work on pavements, lines and windows)
const NO_SHADOW = new Set(['glass', 'window', 'windowlit', 'paint', 'paving', 'asphalt', 'curb', 'screen', 'floor', 'rug', 'book', 'linen', 'duvet']);
// panes: boxes of these materials can be broken (glass.js); each gets an id that its collider carries
const GLASS = new Set(['glass', 'window', 'windowlit']); let PANE_ID = 1;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion();

// one shared material set per app (so a hundred buildings do not build a hundred texture sets)
export function materialsFor(app) {
  if (!app.flMats) { app.flMats = makeMaterials(); if (app.weather && app.weather.patchMaterials) app.weather.patchMaterials(app.flMats); }
  return app.flMats;
}

// boxes: [{x,y,z,w,h,d,mat,solid}] in the local space of the entity. Returns {object, instances, draws, solids(): [{c,h}] in local space}.
export function compileBoxes(boxes, mats, { cast = true, receive = true } = {}) {
  const by = new Map(), solids = [], panes = [], ids = new Map();
  for (const b of boxes) { let l = by.get(b.mat); if (!l) by.set(b.mat, l = []); l.push(b); const gl = GLASS.has(b.mat) && b.w > 0.2 && b.h > 0.2 && b.d > 0.01; if (gl) ids.set(b, PANE_ID++); if (b.solid) solids.push({ c: [b.x, b.y + b.h / 2, b.z], h: [b.w / 2, b.h / 2, b.d / 2], ...(gl ? { glass: ids.get(b) } : {}) }); }
  const g = new THREE.Group(); let draws = 0;
  for (const [name, list] of by) {
    if (name === 'hidden') continue;   // collision only: a real model is drawn in its place (propmodels.js)
    const mat = mats[name] || mats.concrete, im = new THREE.InstancedMesh(UNIT, mat, list.length);
    for (let i = 0; i < list.length; i++) { const b = list[i]; P.set(b.x, b.y + b.h / 2, b.z); S.set(b.w, b.h, b.d); im.setMatrixAt(i, M.compose(P, Q.identity(), S)); if (ids.has(b)) panes.push({ id: ids.get(b), mat: name, mesh: im, slot: i, c: [b.x, b.y + b.h / 2, b.z], h: [b.w / 2, b.h / 2, b.d / 2], solid: !!b.solid }); }
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox();
    im.castShadow = cast && !NO_SHADOW.has(name); im.receiveShadow = receive; im.name = 'boxes:' + name; g.add(im); draws++;
  }
  return { object: g, instances: boxes.length, draws, solids, panes, dispose() { g.children.forEach(c => c.dispose && c.dispose()); } };
}
