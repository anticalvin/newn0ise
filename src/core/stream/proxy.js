// Impostors: far sectors keep only their big structures (towers, bridges, cranes) as one merged low-poly mesh with one flat material and no textures.
// `boxes`: [{x,y,z,w,h,d,yaw?,color?}] with y = the base. Output is a single BufferGeometry (24 vertices per box, position + normal + colour), so a sector costs one draw call.
import * as THREE from 'three';
const FACES = [[1, 0, 0, [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [-1, 0, 0, [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [0, 1, 0, [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [0, -1, 0, [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [0, 0, 1, [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [0, 0, -1, [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]];
export function mergeBoxes(boxes, { inset = 0 } = {}) {
  const n = boxes.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = new Float32Array(n * 72), idx = new Uint32Array(n * 36), c = new THREE.Color();
  let v = 0, i = 0;
  for (const b of boxes) {
    const hw = Math.max(0.05, b.w / 2 - inset), hd = Math.max(0.05, b.d / 2 - inset), hh = b.h / 2, cy = Math.cos(b.yaw || 0), sy = Math.sin(b.yaw || 0); c.set(b.color ?? 0x8b8f96);
    for (const [nx, ny, nz, ...q] of FACES) {
      const base = v / 3;
      for (const [sx, sy2, sz] of q) { const lx = sx * hw, lz = sz * hd; pos[v] = b.x + lx * cy + lz * sy; pos[v + 1] = b.y + hh + sy2 * hh; pos[v + 2] = b.z - lx * sy + lz * cy; nor[v] = nx * cy + nz * sy; nor[v + 1] = ny; nor[v + 2] = -nx * sy + nz * cy; col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b; v += 3; }
      idx[i++] = base; idx[i++] = base + 1; idx[i++] = base + 2; idx[i++] = base; idx[i++] = base + 2; idx[i++] = base + 3;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
let sharedMat = null;
// one flat, lit material for every impostor (cloned per sector by the runtime when it needs its own fade uniform)
export const proxyMaterial = () => sharedMat || (sharedMat = new THREE.MeshLambertMaterial({ vertexColors: true }));
