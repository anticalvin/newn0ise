// Mid-distance pedestrians. A full character is ~20 meshes and 6 materials (40 draw calls with the shadow pass), so people 30-90 m away are drawn as a
// three-part silhouette (legs, jacket, head) instead: 3 draw calls for ALL of them, tinted with that person's own jacket, trousers and skin. Nobody can read a
// walk cycle at that range, and each person swaps back to the full character the moment they come inside NEAR metres.
import * as THREE from 'three';
const H = 1.95;   // the character's unit height; real height is this times root.scale
const MAX = 320;
export class FarPeople {
  constructor(app) {
    this.app = app; this.n = 0;
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
    const legs = new THREE.BoxGeometry(0.34, 0.95, 0.2).translate(0, 0.475, 0), torso = new THREE.CapsuleGeometry(0.17, 0.5, 2, 6).scale(1.2, 1, 0.75).translate(0, 1.3, 0), head = new THREE.SphereGeometry(0.115, 8, 6).translate(0, 1.82, 0);
    this.parts = [legs, torso, head].map(g => { const m = new THREE.InstancedMesh(g, mat(), MAX); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.count = 0; m.name = 'farpeople'; m.matrixAutoUpdate = false; m.setColorAt(0, new THREE.Color()); return m; });
    this.parts.forEach(m => app.scene.add(m));
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(); this.C = new THREE.Color(); this.Y = new THREE.Vector3(0, 1, 0);
  }
  begin() { this.n = 0; }
  add(actor) {
    if (this.n >= MAX) return false;
    const i = this.n++, a = actor, s = a.root.scale.x;
    this.Q.setFromAxisAngle(this.Y, a.yaw); this.P.set(a.pos.x, a.pos.y, a.pos.z); this.S.set(s, s, s); this.M.compose(this.P, this.Q, this.S);
    const mats = a.character && a.character.mats;
    for (let k = 0; k < 3; k++) {
      this.parts[k].setMatrixAt(i, this.M);
      if (mats) { const m = mats[k === 0 ? 1 : k === 1 ? 0 : 2]; this.parts[k].setColorAt(i, this.C.copy(m.color)); }
    }
    return true;
  }
  end() {
    for (const m of this.parts) { m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.updateMatrixWorld(); }
  }
  dispose() { for (const m of this.parts) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); } this.parts = []; }
}
export const FAR_PEOPLE = { near: 30, far: 90, height: H };
