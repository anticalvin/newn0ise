// A square of city is one mesh of up to some hundred thousand triangles, a kilometre across. Drawn whole, most of it is behind you, and all of it went into a shadow map that reaches 76 m.
// Here such a mesh keeps its points, its triangles are put in order of place, and it is drawn as compact pieces that the camera and every shadow map can each leave out.
// The mesh itself stays what it was for everybody who holds it: hide it, take it away or give it another material and its pieces follow.
import * as THREE from 'three';
export const WHOLE = 7, TRIS = 9000, GRID = 32;   /* WHOLE: the layer of a mesh that is drawn by its pieces. GRID: squares a side used for the order */
const spread = v => { v = (v | v << 4) & 0x0f0f; v = (v | v << 2) & 0x3333; return (v | v << 1) & 0x5555; };   // the order along a Z-curve keeps neighbours together
export const mayCut = (m, least = TRIS * 2) => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !m.isBatchedMesh && !Array.isArray(m.material) && m.layers.mask === 1 && !m.children.length && !m.customDepthMaterial && !m.morphTargetInfluences?.length && !m.material.transparent && m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender
  && !!m.geometry?.index && m.geometry.index.count / 3 >= least && m.geometry.drawRange.start === 0 && m.geometry.drawRange.count === Infinity && !m.geometry.attributes.position.isInterleavedBufferAttribute && !m.geometry.userData.shared;

/* triangles in order of place, and where each piece begins: { index, runs: [{ start, count, box }] }. A step a few thousand triangles */
export function* order(geometry, tris = TRIS) {
  const P = geometry.attributes.position.array, I = geometry.index.array, n = I.length / 3; if (!geometry.boundingBox) geometry.computeBoundingBox(); yield;
  const b = geometry.boundingBox, sx = GRID / Math.max(1e-3, b.max.x - b.min.x), sz = GRID / Math.max(1e-3, b.max.z - b.min.z), key = new Uint16Array(n), count = new Uint32Array(GRID * GRID + 1), index = new I.constructor(I.length), STEP = 24000;
  for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, c = I[t * 3 + 1] * 3, d = I[t * 3 + 2] * 3, x = Math.min(GRID - 1, ((P[a] + P[c] + P[d]) / 3 - b.min.x) * sx | 0), z = Math.min(GRID - 1, ((P[a + 2] + P[c + 2] + P[d + 2]) / 3 - b.min.z) * sz | 0), k = key[t] = spread(x) | spread(z) << 1; count[k + 1]++; if (t % STEP === STEP - 1) yield; }
  for (let k = 0; k < GRID * GRID; k++) count[k + 1] += count[k]; const ends = count.slice(1); yield;
  for (let t = 0; t < n; t++) { const o = count[key[t]]++ * 3; index[o] = I[t * 3]; index[o + 1] = I[t * 3 + 1]; index[o + 2] = I[t * 3 + 2]; if (t % STEP === STEP - 1) yield; }
  /* whole squares of a quadtree: one that holds too much is four smaller ones, and small neighbours within it share a piece. Along the curve each square is one run */
  const upto = k => k ? ends[k - 1] : 0, runs = [], split = (k, size) => {
    const from = upto(k), to = upto(k + size); if (to === from) return; if (to - from <= tris || size === 1) { runs.push([from, to]); return; }
    const q = size / 4; let open = null; for (let i = 0; i < 4; i++) { const a = upto(k + i * q), z = upto(k + (i + 1) * q); if (a === z) continue; if (z - a > tris) { open = null; split(k + i * q, q); } else if (open && z - open[0] <= tris) open[1] = z; else runs.push(open = [a, z]); }
  }; split(0, GRID * GRID); yield;
  const out = []; for (const [a, z] of runs) { const box = new THREE.Box3(), lo = box.min, hi = box.max; for (let i = a * 3; i < z * 3; i++) { const q = index[i] * 3, x = P[q], y = P[q + 1], w = P[q + 2]; if (x < lo.x) lo.x = x; if (x > hi.x) hi.x = x; if (y < lo.y) lo.y = y; if (y > hi.y) hi.y = y; if (w < lo.z) lo.z = w; if (w > hi.z) hi.z = w; } out.push({ start: a * 3, count: (z - a) * 3, box }); yield; }
  return { index, runs: out };
}
const follow = (p, m) => { for (const k of ['material', 'castShadow', 'receiveShadow', 'renderOrder']) Object.defineProperty(p, k, { get: () => m[k], set() {}, enumerable: true, configurable: true }); return p; };
/** Cut one mesh. live(): is it still wanted? Returns how many pieces it is drawn in */
export function* cutSteps(mesh, { tris = TRIS, live = () => true } = {}) {
  const g = mesh.geometry, r = yield* order(g, tris); if (!live() || mesh.geometry !== g || r.runs.length < 2) return 0;
  const index = new THREE.BufferAttribute(r.index, 1), made = [];
  for (const q of r.runs) {
    const own = new THREE.BufferGeometry(); for (const k in g.attributes) own.setAttribute(k, g.attributes[k]); own.setIndex(index); own.setDrawRange(q.start, q.count); own.boundingBox = q.box; own.boundingSphere = q.box.getBoundingSphere(new THREE.Sphere());
    const p = follow(new THREE.Mesh(own), mesh); p.name = 'piece'; p.raycast = () => {}; p.matrixAutoUpdate = false; p.userData.piece = true; p.userData.warm = false; made.push(p);
  }
  for (const p of made) mesh.add(p); mesh.userData.pieces = made.length; mesh.layers.set(WHOLE); for (const p of made) p.updateMatrixWorld(true);
  const gone = () => { g.removeEventListener('dispose', gone); for (const p of made) { p.geometry.dispose(); p.removeFromParent(); } delete mesh.userData.pieces; if (mesh.layers.mask === 1 << WHOLE) mesh.layers.set(0); }; g.addEventListener('dispose', gone); return made.length;
}
export function cut(mesh, o) { const s = cutSteps(mesh, o); for (;;) { const r = s.next(); if (r.done) return r.value; } }
/** Everything large that stands still under `root`, one after the other */
export function* cutAll(root, o = {}) { const list = []; root.traverse(m => { if (mayCut(m, o.least) && !o.skip?.(m)) list.push(m); }); let n = 0; for (const m of list) { n += yield* cutSteps(m, { ...o, live: () => !!m.parent && (!o.live || o.live()) }); yield; } return n; }
