// Real street-furniture models for the generated city: CC0 Poly Haven props (see THIRD_PARTY.md), conditioned offline in Blender (decimated, 512 px textures,
// plain GLB). Loaded once per app; every prop kind becomes a list of baked parts {geometry, material} standing on y = 0 with its base centred, so the city can draw
// all benches / bins / hydrants as instanced meshes through the same chunk batching as the box geometry. Offline or on a load error `ready` stays
// false and the city falls back to its box props, so nothing depends on these files.
import * as THREE from 'three';
export const PROP_FILES = {
  bench: { file: 'painted_wooden_bench', height: 0.86, yaw: 0 },
  bin: { file: 'metal_trash_can', height: 0.98, yaw: 0 },
  hydrant: { file: 'fire_hydrant', height: 0.8, yaw: 0 },
  sofa: { file: 'sofa', height: 0.71, yaw: 0 },
  chair: { file: 'chair', height: 0.96, yaw: 0 },
  table: { file: 'table', height: 0.96, yaw: 0 },
};
export function propModels(app) {
  if (app.propModels) return app.propModels;
  const P = app.propModels = { ready: false, kinds: new Map(), failed: false, load: null };
  P.load = (async () => {
    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), L = new GLTFLoader();
      await Promise.all(Object.entries(PROP_FILES).map(async ([kind, d]) => {
        const res = await fetch('assets/core/props/' + d.file + '.glb'); if (!res.ok) throw new Error(d.file + ' ' + res.status);
        const gltf = await L.parseAsync(await res.arrayBuffer(), 'assets/core/props/'); const root = gltf.scene; root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), k = d.height / Math.max(1e-3, box.max.y - box.min.y);
        const fix = new THREE.Matrix4().makeRotationY(d.yaw).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z)), parts = [];
        root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fix, o.matrixWorld)); g.computeBoundingSphere(); g.computeBoundingBox(); parts.push({ geometry: g, material: o.material }); });
        P.kinds.set(kind, parts);
      }));
      P.ready = true;
    } catch (e) { P.failed = true; P.error = e.message; console.warn('street props: using box props (' + e.message + ')'); }
    return P.ready;
  })();
  return P;
}
