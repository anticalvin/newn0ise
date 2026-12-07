// Colliders from the real geometry only. The object's triangles are rasterised into a coarse voxel grid, space that is enclosed by the surface is filled, and the
// occupied cells are merged into as few boxes as possible. A chair stays a chair (you can walk under a table, through a doorway, past a bookcase), where a single
// bounding box would be an invisible wall around empty space. Boxes are returned in the local space of `obj`'s PARENT-free frame: ({c,h}) half extents, y up.
import * as THREE from 'three';

const tri = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
// meshes of obj, as world-space triangles (relative to obj's own matrix when `local` is true)
function* triangles(obj, rel) {
  obj.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(rel).invert(), m = new THREE.Matrix4();
  const metas = [];
  obj.traverse(n => { if (n.isMesh && n.geometry && n.visible && !(n.userData && n.userData.noCollide)) metas.push(n); });
  for (const n of metas) {
    const g = n.geometry, pos = g.attributes.position; if (!pos) continue; m.multiplyMatrices(inv, n.matrixWorld);
    const idx = g.index, cnt = idx ? idx.count : pos.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      A.fromBufferAttribute(pos, a).applyMatrix4(m); B.fromBufferAttribute(pos, b).applyMatrix4(m); C.fromBufferAttribute(pos, c).applyMatrix4(m);
      yield [A, B, C];
    }
  }
}
// opts: cell (m, default adaptive), maxBoxes (default 160), thin (min box half thickness)
export function meshBoxes(obj, rel, opts = {}) {
  const box = new THREE.Box3(); obj.updateMatrixWorld(true);
  const relInv = new THREE.Matrix4().copy(rel).invert(), m0 = new THREE.Matrix4();
  obj.traverse(n => { if (n.isMesh && n.geometry && n.visible) { n.geometry.computeBoundingBox(); const b = n.geometry.boundingBox.clone(); m0.multiplyMatrices(relInv, n.matrixWorld); b.applyMatrix4(m0); box.union(b); } });
  if (box.isEmpty()) return { boxes: [], cell: 0, tris: 0 };
  const size = box.getSize(new THREE.Vector3()), maxBoxes = opts.maxBoxes || 160;
  let cell = opts.cell || Math.max(0.04, Math.max(size.x, size.y, size.z) / 40);
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = voxelise(obj, rel, box, cell, opts); if (r.boxes.length <= maxBoxes || attempt === 5) return { ...r, cell };
    cell *= 1.35;
  }
}
function voxelise(obj, rel, box, cell, opts) {
  const nx = Math.max(1, Math.ceil((box.max.x - box.min.x) / cell)), ny = Math.max(1, Math.ceil((box.max.y - box.min.y) / cell)), nz = Math.max(1, Math.ceil((box.max.z - box.min.z) / cell));
  const N = nx * ny * nz, solid = new Uint8Array(N); let tris = 0;
  const id = (x, y, z) => x + nx * (y + ny * z), ox = box.min.x, oy = box.min.y, oz = box.min.z;
  for (const [a, b, c] of triangles(obj, rel)) {
    tris++;
    // sample the triangle densely enough that no cell it crosses is skipped (step = half a cell along the longest edge)
    const e = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), n = Math.min(48, Math.max(1, Math.ceil(e / (cell * 0.5))));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, v = j / n, w = 1 - u - v; tri.set(a.x * u + b.x * v + c.x * w, a.y * u + b.y * v + c.y * w, a.z * u + b.z * v + c.z * w);
      const x = Math.min(nx - 1, Math.max(0, Math.floor((tri.x - ox) / cell))), y = Math.min(ny - 1, Math.max(0, Math.floor((tri.y - oy) / cell))), z = Math.min(nz - 1, Math.max(0, Math.floor((tri.z - oz) / cell)));
      solid[id(x, y, z)] = 1;
    }
  }
  // fill space that the surface encloses: flood the outside from the grid border; any empty cell the flood cannot reach is inside a closed shape
  if (!opts.hollow) {
    const out = new Uint8Array(N), st = []; const push = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return; const k = id(x, y, z); if (solid[k] || out[k]) return; out[k] = 1; st.push(x, y, z); };
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { push(x, y, 0); push(x, y, nz - 1); }
    for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) { push(x, 0, z); push(x, ny - 1, z); }
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) { push(0, y, z); push(nx - 1, y, z); }
    while (st.length) { const z = st.pop(), y = st.pop(), x = st.pop(); push(x + 1, y, z); push(x - 1, y, z); push(x, y + 1, z); push(x, y - 1, z); push(x, y, z + 1); push(x, y, z - 1); }
    for (let k = 0; k < N; k++) if (!solid[k] && !out[k]) solid[k] = 1;
  }
  // greedy merge: grow each unvisited cell along x, then z, then y while the whole slab is solid and unused
  const used = new Uint8Array(N), boxes = [];
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const k = id(x, y, z); if (!solid[k] || used[k]) continue;
    let x1 = x; while (x1 + 1 < nx && solid[id(x1 + 1, y, z)] && !used[id(x1 + 1, y, z)]) x1++;
    let z1 = z; grow: while (z1 + 1 < nz) { for (let xx = x; xx <= x1; xx++) { const q = id(xx, y, z1 + 1); if (!solid[q] || used[q]) break grow; } z1++; }
    let y1 = y; grow2: while (y1 + 1 < ny) { for (let zz = z; zz <= z1; zz++) for (let xx = x; xx <= x1; xx++) { const q = id(xx, y1 + 1, zz); if (!solid[q] || used[q]) break grow2; } y1++; }
    for (let yy = y; yy <= y1; yy++) for (let zz = z; zz <= z1; zz++) for (let xx = x; xx <= x1; xx++) used[id(xx, yy, zz)] = 1;
    const minX = ox + x * cell, maxX = ox + (x1 + 1) * cell, minY = oy + y * cell, maxY = oy + (y1 + 1) * cell, minZ = oz + z * cell, maxZ = oz + (z1 + 1) * cell;
    boxes.push({ c: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2], h: [(maxX - minX) / 2, (maxY - minY) / 2, (maxZ - minZ) / 2] });
  }
  return { boxes, tris };
}
// a coverage figure for tests and scale.check: share of the bounding-box volume that the boxes occupy (a plain bounding box would be 1.0)
export const fill = (boxes, size) => { const v = size[0] * size[1] * size[2]; return v > 0 ? +(boxes.reduce((s, b) => s + 8 * b.h[0] * b.h[1] * b.h[2], 0) / v).toFixed(3) : 0; };
