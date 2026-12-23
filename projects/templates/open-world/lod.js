// What a frame may leave out: things behind the camera that are too far off to throw a shadow into view.
import * as THREE from 'three';
const box = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere();
/* seen(x, y, z, d): could something about as big as a car, d metres from you, be on screen or shade something that is? Positions are where they were a frame ago, so the margin grows with distance: a fast turn of the head must not find a gap. */
export function viewTest(camera) {
  if (!camera) return () => true;
  camera.updateMatrixWorld(); box.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  return (x, y, z, d) => { if (d < 28) return true; ball.center.set(x, y + 1, z); ball.radius = 5 + d * .22; return box.intersectsSphere(ball); };
}
