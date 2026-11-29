// Street vegetation: one merged, vertex-coloured geometry per kind (palm, tree, shrub), drawn as an InstancedMesh per entity.
// Original procedural shapes (no imported models). Shared by district.streetline and district.scatter, so any project gets the same plants.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = {};
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const strip = g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };   // merged parts must share the same attribute set

function palm() {
  const parts = [], H = 5.4;
  // trunk: tapered, with a gentle bend
  const trunk = new THREE.CylinderGeometry(.13, .22, H, 8, 8, true); trunk.translate(0, H / 2, 0);
  const p = trunk.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H; p.setX(i, p.getX(i) + y * y * .55); }
  parts.push(paint(strip(trunk), '#6f5a42'));
  // crown: nine drooping fronds, each a long strip bent in three segments
  for (let f = 0; f < 9; f++) {
    const a = f / 9 * Math.PI * 2, pos = [], len = 2.5, w = .42;
    for (let s = 0; s <= 6; s++) { const t = s / 6, r = t * len, y = Math.sin(t * 2.0) * .55 - t * t * 1.35, ww = w * Math.sin(Math.min(1, t * 1.15 + .15) * Math.PI) * .9 + .02; pos.push(r, y, -ww, r, y, ww); }
    const idx = []; for (let s = 0; s < 6; s++) { const i = s * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.rotateY(a); g.translate(.55, H - .05, 0); parts.push(paint(strip(g), f % 2 ? '#3f6b3a' : '#4d7b43'));
  }
  const nut = new THREE.SphereGeometry(.16, 6, 5); nut.translate(.55, H - .2, 0); parts.push(paint(strip(nut), '#4a3a28'));
  return mergeGeometries(parts);
}
function tree() {
  const parts = [], t = new THREE.CylinderGeometry(.16, .26, 2.6, 7); t.translate(0, 1.3, 0); parts.push(paint(strip(t), '#5b4733'));
  for (const [x, y, z, r, c] of [[0, 3.6, 0, 1.5, '#486b3e'], [.8, 3.2, .3, 1.05, '#557a46'], [-.7, 3.0, -.4, 1.1, '#3f6238']]) { const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); parts.push(paint(strip(g), c)); }
  return mergeGeometries(parts);
}
function shrub() {
  const parts = []; for (const [x, z, r, c] of [[0, 0, .7, '#4b6d40'], [.5, .2, .5, '#587b48'], [-.4, -.2, .5, '#3f6137']]) { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, .7, 1); g.translate(x, r * .55, z); parts.push(paint(strip(g), c)); }
  return mergeGeometries(parts);
}
export function vegetationGeometry(kind) { return cache[kind] || (cache[kind] = kind === 'palm' ? palm() : kind === 'tree' ? tree() : shrub()); }
let MAT; export const vegetationMaterial = () => MAT || (MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: THREE.DoubleSide }));

// instances: [{x, z, s, r}] in local space (y = 0 is the ground). Returns an InstancedMesh.
export function vegetationMesh(kind, instances, y0 = 0) {
  const im = new THREE.InstancedMesh(vegetationGeometry(kind), vegetationMaterial(), Math.max(1, instances.length)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  instances.forEach((o, i) => { q.setFromEuler(e.set(0, o.r || 0, 0)); im.setMatrixAt(i, M.compose(p.set(o.x, y0, o.z), q, s.setScalar(o.s || 1))); });
  im.count = instances.length; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; im.name = 'veg:' + kind; return im;
}
