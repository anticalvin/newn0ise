// Model file loading for Core: one place that turns "something a person or an agent has" into a three.js scene with its textures.
// Accepts: .glb / .gltf (+ .bin and image files next to it) / .vrm (it is a glb), a .zip holding any of those (what Sketchfab downloads are), raw bytes, a URL, or a File list.
// Textures that sit beside a .gltf are matched by file name (case-insensitive, folders ignored), which is what fixes "the model came in grey". Meshopt-compressed files load; Draco and KTX2 do not
// (the page is offline-first and has no decoder files): the error says so and what to do. Nothing here places anything: see modellib.js.
import * as THREE from 'three';
import { unzip } from '../sketchfab.js';

const err = (code, msg) => Object.assign(new Error(msg), { code });
const base = n => String(n).split(/[\\/]/).pop().toLowerCase();
const ext = n => (base(n).match(/\.([a-z0-9]+)$/) || [, ''])[1];
export const MODEL_EXT = ['glb', 'gltf', 'vrm'];

// normalise any input to [{name, bytes: Uint8Array}]
export async function toFiles(input) {
  const out = [];
  const one = async f => {
    if (!f) return;
    if (f.bytes instanceof Uint8Array || f.bytes instanceof ArrayBuffer) { out.push({ name: f.name || 'model.glb', bytes: f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes) }); return; }
    if (typeof Blob !== 'undefined' && f instanceof Blob) { out.push({ name: f.name || 'model.glb', bytes: new Uint8Array(await f.arrayBuffer()) }); return; }
    if (f instanceof Uint8Array) { out.push({ name: 'model.glb', bytes: f }); return; }
    if (f instanceof ArrayBuffer) { out.push({ name: 'model.glb', bytes: new Uint8Array(f) }); return; }
    if (typeof f === 'string') { const r = await fetch(f); if (!r.ok) throw err('model.load', `Could not fetch ${f} (${r.status}). Check the address, or send the file as base64 in "data".`); out.push({ name: f.split('?')[0].split('/').pop() || 'model.glb', bytes: new Uint8Array(await r.arrayBuffer()), url: f }); return; }
    throw err('model.invalid', 'Give a .glb/.gltf/.vrm/.zip as bytes, a File, base64 data or a url.');
  };
  if (Array.isArray(input) || (typeof FileList !== 'undefined' && input instanceof FileList)) for (const f of input) await one(f); else await one(input);
  const flat = [];
  for (const f of out) { if (ext(f.name) === 'zip' || (f.bytes[0] === 0x50 && f.bytes[1] === 0x4b)) { for (const z of await unzip(f.bytes.buffer.slice(f.bytes.byteOffset, f.bytes.byteOffset + f.bytes.byteLength))) flat.push({ name: z.path || z.name, bytes: z.bytes }); } else flat.push(f); }
  return flat;
}

// loads the main model of a file set. Returns {root, gltf, name, ext, files, warnings}
export async function loadFiles(input, o = {}) {
  const files = await toFiles(input), warnings = [];
  const mains = files.filter(f => MODEL_EXT.includes(ext(f.name)) || (f.bytes[0] === 0x67 && f.bytes[1] === 0x6c && f.bytes[2] === 0x54 && f.bytes[3] === 0x46));
  if (!mains.length) { const other = files.map(f => ext(f.name)).filter(e => ['fbx', 'obj', 'dae', 'stl', 'ply', 'blend', 'max', '3ds'].includes(e))[0]; throw err('model.format', other ? `.${other} is not read by Core. Export the model as GLB (Blender: File > Export > glTF 2.0) and try again.` : 'No .glb, .gltf or .vrm found in that file set.'); }
  const main = mains.sort((a, b) => (ext(a.name) === 'glb' ? 0 : 1) - (ext(b.name) === 'glb' ? 0 : 1) || b.bytes.length - a.bytes.length)[0];
  const urls = new Map(); for (const f of files) if (f !== main) urls.set(base(f.name), URL.createObjectURL(new Blob([f.bytes], { type: ext(f.name) === 'png' ? 'image/png' : ext(f.name) === 'bin' ? 'application/octet-stream' : /jpe?g/.test(ext(f.name)) ? 'image/jpeg' : 'application/octet-stream' })));
  const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='; const mgr = new THREE.LoadingManager(); const missing = new Set();
  mgr.setURLModifier(u => { if (/^(blob:|data:)/.test(u)) return u; const k = base(decodeURIComponent(u.split('?')[0])); if (urls.has(k)) return urls.get(k); missing.add(k); return PIXEL; });
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader(mgr);
  try { const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'); loader.setMeshoptDecoder(MeshoptDecoder); } catch (e) { /* optional */ }
  let gltf;
  try {
    const buf = main.bytes.buffer.slice(main.bytes.byteOffset, main.bytes.byteOffset + main.bytes.byteLength);
    gltf = await loader.parseAsync(ext(main.name) === 'gltf' && !(main.bytes[0] === 0x67) ? new TextDecoder().decode(main.bytes) : buf, '');
  } catch (e) {
    const msg = String(e.message || e); if (/draco/i.test(msg)) throw err('model.draco', 'This model uses Draco compression, which Core cannot decode offline. Re-export it without Draco (or with Meshopt).');
    if (/ktx|basis/i.test(msg)) throw err('model.ktx', 'This model uses KTX2 textures, which Core cannot decode. Re-export with PNG or JPEG textures.');
    throw err('model.invalid', 'The model could not be read: ' + msg);
  } finally { setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 60000); }
  if (missing.size) warnings.push('Missing texture or buffer files, so parts may look grey: ' + [...missing].slice(0, 5).join(', ') + '. Send the .gltf together with its images (or a .zip), or export a single .glb.');
  const root = gltf.scene || gltf.scenes[0]; root.updateMatrixWorld(true);
  return { root, gltf, name: main.name.replace(/\.[^.]+$/, ''), ext: ext(main.name), files: files.length, warnings };
}

// post-load tidy shared by props and characters: shadows on, bounds culling off for skinned meshes (their bounds are the bind pose), textures sharp, double-sided kept as authored
export function tidy(root) {
  root.traverse(n => {
    if (n.isMesh) { n.castShadow = n.receiveShadow = true; if (n.isSkinnedMesh) n.frustumCulled = false; (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (!m) return; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (m[k]) m[k].anisotropy = 4; if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; }); }
  });
  return root;
}
export function stats(root) {
  let tris = 0, meshes = 0, skinned = 0, bones = 0, textures = 0; const seen = new Set();
  root.traverse(n => { if (n.isMesh) { meshes++; if (n.isSkinnedMesh) { skinned++; bones = Math.max(bones, n.skeleton.bones.length); } const g = n.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture && !seen.has(m[k].uuid)) { seen.add(m[k].uuid); textures++; } }); } });
  const b = new THREE.Box3().setFromObject(root, true), s = b.getSize(new THREE.Vector3());
  return { tris: Math.round(tris), meshes, skinned, bones, textures, size: [s.x, s.y, s.z], box: b };
}
