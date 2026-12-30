// A deliberately narrow bridge from our frozen local GLB art into the real Film renderer.
// Only our authored sector-level allowlist is used here; no network/user manifests enter
// this path. Meshes retain glTF normals, surface colours, roughness/metallicity and emissive hue.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MARKET_ART, MEMORY_ART } from './afterline-layout.js';

const BASE = new URL('./neural/after-line/glb/', import.meta.url);
const IDS = new Set([...MARKET_ART, ...MEMORY_ART].map(o => o.model));
const cache = new Map(); // fixed, finite authored set; only flattened typed arrays, never live materials
const LIMIT = 512 * 1024, MAX_TRI = 16000;
const color = c => c.clone().convertLinearToSRGB().toArray();
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const material = m => {
  const d = { color: color(m.color), metal: clamp(m.metalness ?? 0, 0, 1), rough: clamp(m.roughness ?? .65, .12, 1), wear: 0, wet: .16 };
  const e = m.emissive, k = e ? Math.max(e.r, e.g, e.b) : 0;
  // Restrict secondary light to our modest shader exposure (no glowing colour wash).
  if (k > 0) { d.glow = color(e.clone().multiplyScalar(1 / k)); d.power = clamp(k * (m.emissiveIntensity ?? 1), 0, 2); }
  return d;
};
/** Parse only the small, self-contained static format of our generated models. */
export async function decodeAfterLine(bytes) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength < 32 || bytes.byteLength > LIMIT) throw Error('After/Line file size');
  const view = new DataView(bytes), n = view.getUint32(12, true);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.byteLength || view.getUint32(16, true) !== 0x4e4f534a || n > bytes.byteLength - 28) throw Error('After/Line GLB header');
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, n)));
  if (json.images?.length || json.textures?.length || json.skins?.length || json.animations?.length || json.buffers?.length !== 1 || json.buffers[0].uri !== undefined || (json.extensionsUsed || []).some(x => x !== 'KHR_materials_emissive_strength')) throw Error('After/Line needs embedded static material-only geometry');
  const gltf = await new GLTFLoader().parseAsync(bytes, '');
  const parts = [], p = new THREE.Vector3(), q = new THREE.Vector3(), temp = new THREE.Matrix3(); let tris = 0;
  try {
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry, pos = g.getAttribute('position'), norm = g.getAttribute('normal'), i = g.index, n = i?.count || pos?.count;
      if (!pos || !norm || n % 3 || Array.isArray(o.material) || !o.material?.isMeshStandardMaterial || (tris += n / 3) > MAX_TRI) throw Error('After/Line mesh contract');
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), flip = o.matrixWorld.determinant() < 0;
      temp.getNormalMatrix(o.matrixWorld);
      for (let j = 0; j < n; j++) {
        const k = flip && j % 3 !== 0 ? j + (j % 3 === 1 ? 1 : -1) : j, vi = i ? i.getX(k) : k;
        p.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld).toArray(P, j * 3);
        q.fromBufferAttribute(norm, vi).applyMatrix3(temp).normalize().toArray(N, j * 3);
      }
      if (!P.every(Number.isFinite) || !N.every(Number.isFinite)) throw Error('After/Line non-finite mesh');
      parts.push({ P, N, mat: material(o.material) });
    });
    if (!tris) throw Error('Empty After/Line mesh');
    // Convert to Film's native Mesh input, preserving the actual glTF triangles.
    return { tris, draw(m) {
      for (const { P, N, mat } of parts) {
        m.use(mat);
        for (let i = 0; i < P.length; i += 9) m.tri(P.subarray(i, i + 3), P.subarray(i + 3, i + 6), P.subarray(i + 6, i + 9), N.subarray(i, i + 3), N.subarray(i + 3, i + 6), N.subarray(i + 6, i + 9));
      }
    } };
  } finally {
    const own = new Set();
    gltf.scene.traverse(o => { if (o.isMesh) { own.add(o.geometry); own.add(o.material); } });
    for (const o of own) o?.dispose?.();
  }
}
async function model(id) {
  if (!IDS.has(id)) throw Error('Unknown After/Line model');
  if (!cache.has(id)) cache.set(id, (async () => {
    const r = await fetch(new URL(id + '.glb', BASE), { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw Error('After/Line ' + r.status);
    return decodeAfterLine(await r.arrayBuffer());
  })().catch(e => { cache.delete(id); throw e; }));
  return cache.get(id);
}
/** The old complete scene is always available, even during partial deployments or missing assets.
 * Compile atomically so a quality update can never strand someone between sectors.
 */
export async function authoredFilm(w, compile, load = model) {
  if (!w.afterLine?.length) return { film: compile(w.spec()), art: null };
  try {
    const ids = [...new Set(w.afterLine.map(o => o.model))];
    if (ids.some(id => !IDS.has(id))) throw Error('Unknown model');
    const got = await Promise.all(ids.map(load)), assets = new Map(ids.map((id, i) => [id, got[i]]));
    const spec = w.spec(true);
    spec.things = [...spec.things, ...w.afterLine.map(({ model, id: _id, ...o }) => ({ ...o, id: `afterline-${model}`, mesh: assets.get(model).draw }))];
    const film = compile(spec);
    return { film, art: { kind: 'after-line', placed: w.afterLine.length, unique: ids.length, triangles: w.afterLine.reduce((n, p) => n + assets.get(p.model).tris, 0) } };
  } catch (e) {
    // No partially decorated world, no new empty seats or impassable portal frames.
    return { film: compile(w.spec()), art: { kind: 'fallback', reason: String(e?.message || e).slice(0, 120) } };
  }
}

// Native authored street reuses the exact same finite static asset pipeline.
export {model as loadAfterLine};
