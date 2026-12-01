// One-step model import: a .glb (bytes, base64 or URL) becomes a catalog asset the whole engine can use (props, pickups, weapons).
// Needs a licence: pass license + licenseEvidence, or license:"own" for your own work. The model is normalised on load by assets.ensure (metres, pivot at base-centre);
// `height` rescales it to a known height. Bytes persist in IndexedDB (key asset:<id>) and are restored at boot; the Export player and .n0project embed them.
// Honest limits: box collider only (no convex hull yet), no auto thumbnail, GLB only (no .gltf + textures zip, no Draco/Meshopt/KTX2), 32 MB hard cap (warning above 8 MB).
import * as THREE from 'three';
import { kvPut, kvGet, kvDel, kvKeys } from './projectstore.js';

export const SOFT_MB = 8, HARD_MB = 32;
const ID = /^[a-z][a-z0-9._-]{1,40}$/, b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const err = (code, msg, path) => Object.assign(new Error(msg), { code, path });
export const toB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };

export function createImporter(app) {
  const I = { items: new Map() };   // id -> {meta (no url), bytes}
  const url = bytes => URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  I.restore = async () => { let n = 0; try { for (const k of (await kvKeys()).filter(k => String(k).startsWith('asset:'))) { const r = await kvGet(k); if (r && !app.assets.has(r.meta.id)) { I.add(r.meta, r.bytes); n++; } } } catch (e) { console.warn('imported assets not restored', e.message); } return n; };
  I.add = (meta, bytes) => { app.assets.register({ ...meta, url: url(bytes) }); I.items.set(meta.id, { meta, bytes }); };
  // an asset that arrives inside a .n0project: keep it (and its licence record) unless one with that id exists
  I.adopt = async (meta, bytes) => { if (app.assets.has(meta.id)) return false; I.add(meta, bytes); await kvPut('asset:' + meta.id, { meta, bytes }).catch(() => {}); return true; };
  I.list = () => [...I.items.values()].map(x => x.meta);
  I.remove = async id => { if (!I.items.has(id)) return false; app.assets.items.delete(id); app.assets.cache.delete(id); I.items.delete(id); await kvDel('asset:' + id).catch(() => {}); return true; };
  // file/object for the Export player and .n0project: [{meta, bytes}]
  I.bundle = ids => [...I.items.values()].filter(x => !ids || ids.has(x.meta.id));
  I.import = async o => {
    const id = String(o.id || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z]+/, '');
    if (!ID.test(id)) throw err('asset.invalid', 'id must start with a letter and use a-z, 0-9, . _ - (2-41 chars).', 'id');
    if (app.assets.has(id)) throw err('asset.duplicate', `asset "${id}" already exists. Pick another id.`, 'id');
    const own = o.license === 'own', license = own ? 'Own work' : o.license, evidence = own ? (o.licenseEvidence || 'Made by the project owner') : o.licenseEvidence;
    if (!license || !evidence) throw err('asset.license', 'A model without a recorded licence is not imported. Pass license (e.g. "CC0") and licenseEvidence (where it says so, a URL), or license:"own" for your own work.', 'license');
    let bytes = o.bytes instanceof Uint8Array ? o.bytes : o.data ? b64(String(o.data)) : null;
    if (!bytes && o.url) { const r = await fetch(o.url); if (!r.ok) throw err('asset.load', `Could not fetch ${o.url} (${r.status}).`, 'url'); bytes = new Uint8Array(await r.arrayBuffer()); }
    if (!bytes) throw err('asset.invalid', 'Give the model as data (base64 .glb), url, or bytes.', 'data');
    if (bytes.length > HARD_MB * 1048576) throw err('asset.size', `${(bytes.length / 1048576).toFixed(1)} MB is over the ${HARD_MB} MB limit. Compress it (Draco or Meshopt) or reduce textures first.`, 'data');
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'glTF') throw err('asset.invalid', 'This is not a binary glTF (.glb). Export as GLB from your modelling tool.', 'data');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    let gltf; try { gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''); } catch (e) { throw err('asset.invalid', 'The GLB could not be read: ' + e.message, 'data'); }
    const root = gltf.scene; root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root), sz = bb.getSize(new THREE.Vector3()); let tris = 0; root.traverse(n => { if (n.isMesh) tris += (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3; });
    if (!(sz.y > 0 || sz.x > 0 || sz.z > 0)) throw err('asset.invalid', 'The model has no geometry.', 'data');
    const h = +o.height > 0 ? +o.height : null, scale = h && sz.y > 0 ? h / sz.y : 1, size = [sz.x * scale, sz.y * scale, sz.z * scale].map(v => +v.toFixed(3));
    const meta = { id, name: String(o.name || id).slice(0, 60), category: o.category || 'Imported', source: o.source || (own ? 'user' : 'import'), license, licenseEvidence: evidence, tags: ['imported', ...(o.tags || [])], collider: o.collider === 'none' ? 'none' : 'box', scale, size, tris: Math.round(tris), imported: true };
    I.add(meta, bytes); await kvPut('asset:' + id, { meta, bytes }).catch(e => console.warn('could not persist asset', e.message));
    const out = { ok: true, id, size, tris: meta.tris, MB: +(bytes.length / 1048576).toFixed(2), warning: bytes.length > SOFT_MB * 1048576 ? `${(bytes.length / 1048576).toFixed(1)} MB is large for a phone. Consider compressing it.` : undefined, msg: `Imported ${meta.name} (${size.join(' x ')} m, ${meta.tris} triangles)` };
    if (o.use === 'weapon') { const r = app.core.exec({ cmd: 'weapon.create', id: o.weaponId || id, asset: id, name: meta.name }); out.weapon = r.ok ? r.weapon.id : undefined; if (!r.ok) out.warning = r.msg; }
    else if (o.use === 'prop') { const r = app.core.exec({ cmd: 'asset.place', assetId: id, at: o.at || [0, 4] }); out.entity = r.id; if (!r.ok) out.warning = r.msg; }
    else if (o.use) out.warning = `use:"${o.use}" is not supported yet. Use "weapon" or "prop".`;
    return out;
  };
  return I;
}
