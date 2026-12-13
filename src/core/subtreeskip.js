// three r187 walks EVERY node of the scene each frame, and `matrixWorldAutoUpdate = false` only skips the multiply for that one node (the walk and
// every child's updateMatrix still happen). A city has ~25 000 nodes, so hidden or never-moving subtrees (far cars, far people, buildings, the merged
// chunks) are cut out of the walk here instead: the root still keeps its own world matrix current, its descendants are simply not visited until thawed.
// Thawing flags the root so the next pass refreshes the whole subtree once.
import * as THREE from 'three';
const own = THREE.Object3D.prototype.updateMatrixWorld;
function rootOnly(force) {
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.matrixWorldAutoUpdate === true) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false;
  }
}
export function skipSubtree(o, on) {
  const has = Object.prototype.hasOwnProperty.call(o, 'updateMatrixWorld');
  if (on) { if (!has) o.updateMatrixWorld = rootOnly; }
  else if (has) { delete o.updateMatrixWorld; o.matrixWorldNeedsUpdate = true; }
  return o;
}
export const isSkipped = o => Object.prototype.hasOwnProperty.call(o, 'updateMatrixWorld') && o.updateMatrixWorld === rootOnly;
void own;
