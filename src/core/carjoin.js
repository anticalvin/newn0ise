// A car is put together from some two hundred parts, and each part used to be drawn on its own, three times a frame (the picture and both shadow maps).
// Parts of one material that never move against each other become one. What something else may take hold of stays whole: panels that dent, glass, lamps, seats, everything that hinges, turns or breaks off, and any mesh with a name.
import * as THREE from 'three';
const plain = o => o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.name && !o.children.length && !Array.isArray(o.material) && !o.morphTargetInfluences?.length && Object.keys(o.userData).length === 0 && o.visible && o.layers.mask === 1;
/* two plain materials that would draw the same are the same: trim makes a new one for every strip. One that is patched, textured or marked is only ever itself. */
const look = m => m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || Object.keys(m.userData).length || m.type !== 'MeshStandardMaterial' || Object.values(m).some(v => v?.isTexture) ? m.uuid : [m.color.getHex(), m.emissive.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.envMapIntensity, m.opacity, m.transparent, m.side, m.flatShading, m.vertexColors, m.wireframe, m.alphaTest, m.depthWrite, m.depthTest, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.toneMapped, m.visible].join();
const kind = o => { const g = o.geometry; return [look(o.material), o.castShadow, o.receiveShadow, o.renderOrder, Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize + g.attributes[k].normalized + g.attributes[k].array.constructor.name).join()].join('|'); };
export function join(list, into) {
  const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), from = into.matrixWorld.clone().invert(), out = new THREE.BufferGeometry(), names = Object.keys(list[0].geometry.attributes), total = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0), index = []; let at = 0;
  for (const k of names) { const a = list[0].geometry.attributes[k]; out.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(total * a.itemSize), a.itemSize, a.normalized)); }
  for (const o of list) {
    M.multiplyMatrices(from, o.matrixWorld); N.getNormalMatrix(M); const g = o.geometry, n = g.attributes.position.count, flip = M.determinant() < 0;
    for (const k of names) { const a = g.attributes[k], b = out.attributes[k]; if (k === 'position' || k === 'normal' || k === 'tangent') for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i); if (k === 'position') v.applyMatrix4(M); else if (k === 'normal') v.applyMatrix3(N).normalize(); else v.transformDirection(M); b.setXYZ(at + i, v.x, v.y, v.z); if (a.itemSize === 4) b.setW(at + i, a.getW(i)); } else b.array.set(a.array.subarray(0, n * a.itemSize), at * a.itemSize); }
    const ix = g.index, c = ix ? ix.count : n; for (let i = 0; i < c; i += 3) { const t = [0, 1, 2].map(j => at + (ix ? ix.getX(i + j) : i + j)); if (flip) t.reverse(); index.push(...t); } at += n;
  }
  out.setIndex(index); return out;
}
/** Join what stands still inside `unit`. stops: groups that move on their own (they are left alone here); keep: meshes that must stay themselves. Returns how many draws it saved. */
export function joinStill(unit, stops = new Set(), keep = new Set()) {
  const sets = new Map(), walk = o => { for (const c of o.children) { if (stops.has(c) || keep.has(c) || !c.visible) continue; if (plain(c)) { const k = kind(c); (sets.get(k) || sets.set(k, []).get(k)).push(c); } else if (!c.name && !c.isMesh) walk(c); } };
  unit.updateWorldMatrix(true, true); walk(unit); let saved = 0;
  for (const list of sets.values()) {
    if (list.length < 2) continue; const a = list[0], m = new THREE.Mesh(join(list, unit), a.material); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder; m.userData.joined = list.length;
    const shared = new Set(); for (const o of list) { o.removeFromParent(); shared.add(o.geometry); } for (const g of shared) if (!g.userData.shared) g.dispose(); unit.add(m); saved += list.length - 1;
  }
  return saved;
}
/** Every rigid part of one car (carmodel.js): the body, each door, bonnet, boot, seat and wheel on its own. */
export function joinCar(car) {
  const moving = [...car.doors.map(d => d.pivot), car.hood?.pivot, car.hoodHinge, car.trunk?.pivot, ...(car.seats || []), ...car.wheels.flatMap(w => [w.pivot, w.rim])].filter(o => o?.isObject3D), stops = new Set(moving), keep = new Set([...car.dentMeshes, ...car.glassMeshes, car.glass, ...car.lights.heads, ...car.lights.tails, ...car.wheels.map(w => w.tyre)].flatMap(o => o?.isObject3D ? [o] : o?.mesh ? [o.mesh] : []));
  car.root.traverse(o => { if (!o.isMesh && o.userData.part) { moving.push(o); stops.add(o); } });   /* what can break off comes off whole */
  const well = car.body?.getObjectByName('luggage well'); if (well) { moving.push(well); stops.add(well); if (well.children[0]) keep.add(well.children[0]); }   /* the cargo code measures the first part, its floor */
  const loose = car.dims?.tailgate ? car.trunk?.pivot : null;   /* the two halves of a tailgate each turn about their own hinge */
  let saved = 0; for (const u of new Set([car.root, ...moving])) if (u !== loose) saved += joinStill(u, stops, keep); return saved;
}
