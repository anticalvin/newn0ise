// One-step model import: a .glb (bytes, base64 or URL) becomes a catalog asset the whole engine can use (props, pickups, weapons).
// Needs a licence: pass license + licenseEvidence, or license:"own" for your own work. The model is normalised on load by assets.ensure (metres, pivot at base-centre);
// `height` rescales it to a known height. Bytes persist in IndexedDB (key asset:<id>) and are restored at boot; the Export player and .n0project embed them.
// Takes .glb, .gltf with its textures, .vrm or a .zip of those (modelfiles.js); multi-file sets are packed into one GLB so textures travel with the asset. Colliders come from the real geometry (meshcol.js),
// never a bounding box unless collider:"bbox" is asked for. Scale is checked against real-world sizes (scalekit.js). Honest limits: no auto thumbnail, no Draco or KTX2 (no decoder offline), 32 MB hard cap (warning above 8 MB).
import { hasMaterial } from './physmaterials.js';
import * as THREE from 'three';
import { kvPut, kvGet, kvDel, kvKeys, hashBytes } from './projectstore.js';
import { putAsset, readAsset } from './blobstore.js';
import { loadFiles, toFiles, tidy, stats } from './modelfiles.js';
import { vrmNames } from './rigimport.js';
import { kindOf, check, guessUnit, KINDS } from './scalekit.js';

export const SOFT_MB = 8, HARD_MB = 32;
const ID = /^[a-z][a-z0-9._-]{1,40}$/, b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const err = (code, msg, path) => Object.assign(new Error(msg), { code, path });
export const toB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };

// pack a loaded scene (with its textures) into one binary GLB so it can be stored and reloaded as a single file
export async function toGlb(root) {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const buf = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false, maxTextureSize: 2048 });
  return new Uint8Array(buf);
}

export function createImporter(app) {
  const I = { items: new Map() };   // id -> {meta (no url), bytes}
  const url = bytes => URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  I.restore = async () => { let n = 0; try { for (const k of (await kvKeys()).filter(k => String(k).startsWith('asset:'))) { const raw = await kvGet(k), r = await readAsset(raw); if (r && !app.assets.has(r.meta.id)) { I.add(r.meta, r.bytes); n++; if (r.legacy) putAsset(r.meta.id, r.meta, r.bytes).catch(() => { }); } } } catch (e) { console.warn('imported assets not restored', e.message); } return n; };
  I.add = (meta, bytes) => { app.assets.register({ ...meta, url: url(bytes) }); I.items.set(meta.id, { meta, bytes }); };
  // an asset that arrives inside a .n0project: keep it (and its licence record) unless one with that id exists
  I.adopt = async (meta, bytes) => { if (app.assets.has(meta.id)) return false; I.add(meta, bytes); await putAsset(meta.id, meta, bytes).catch(() => {}); return true; };
  // like adopt, but never loses bytes: if the id is taken by DIFFERENT bytes, the archive's model gets a new id (id-<hash>) and the caller remaps its references. Returns {id, remapped}.
  const hashOf = async x => x.hash || (x.hash = await hashBytes(x.bytes));
  I.adoptSafe = async (meta, bytes) => {
    const h = await hashBytes(bytes), have = I.items.get(meta.id);
    if (!app.assets.has(meta.id)) { I.add(meta, bytes); I.items.get(meta.id).hash = h; await putAsset(meta.id, meta, bytes).catch(() => {}); return { id: meta.id, remapped: false }; }
    if (have && await hashOf(have) === h) return { id: meta.id, remapped: false };
    let id = (meta.id + '-' + h.slice(0, 8)).slice(0, 41), n = 1; for (;;) { const e = I.items.get(id); if (!app.assets.has(id)) break; if (e && await hashOf(e) === h) return { id, remapped: true }; id = (meta.id.slice(0, 30) + '-' + h.slice(0, 8) + '-' + (++n)).slice(0, 41); }
    const m2 = { ...meta, id, name: meta.name }; I.add(m2, bytes); I.items.get(id).hash = h; await putAsset(id, m2, bytes).catch(() => {}); return { id, remapped: true, was: meta.id };
  };
  // swap the bytes and record of one imported asset in place (same catalog id): used by a linked asset's refresh and undo. Placed entities keep their ids; the caller rebuilds them.
  I.replace = async (id, meta, bytes) => {
    const old = I.items.get(id); if (!old) throw err('asset.unknown', `asset "${id}" was not imported here`, 'assetId');
    const prevUrl = app.assets.items.get(id) && app.assets.items.get(id).url; app.assets.cache.delete(id);
    app.assets.items.set(id, { tags: [], collider: 'none', gpu: {}, ...meta, url: url(bytes), format: 'glb' }); I.items.set(id, { meta, bytes }); if (prevUrl && /^blob:/.test(prevUrl)) setTimeout(() => URL.revokeObjectURL(prevUrl), 4000);
    await putAsset(id, meta, bytes).catch(e => console.warn('could not persist asset', e.message));
  };
  // an imported model's content hash (cached)
  I.hash = async id => { const x = I.items.get(id); return x ? hashOf(x) : null; };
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
    const raw = o.files || (o.bytes instanceof Uint8Array ? o.bytes : o.data ? b64(String(o.data)) : o.url);
    if (!raw) throw err('asset.invalid', 'Give the model as data (base64 .glb), url, bytes or files.', 'data');
    let files, L; try { files = await toFiles(raw); L = await loadFiles(files); } catch (e) { throw err(e.code || 'asset.invalid', e.message, 'data'); }
    const single = files.length === 1 && String.fromCharCode(...files[0].bytes.subarray(0, 4)) === 'glTF' ? files[0].bytes : null;
    const root = tidy(L.root); root.updateMatrixWorld(true);
    let bytes = single || await toGlb(root);
    if (bytes.length > HARD_MB * 1048576) throw err('asset.size', `${(bytes.length / 1048576).toFixed(1)} MB is over the ${HARD_MB} MB limit. Compress it (Meshopt) or reduce textures first.`, 'data');
    const st = stats(root), tris = st.tris; let sz = new THREE.Vector3(...st.size);
    if (!(sz.y > 0 || sz.x > 0 || sz.z > 0)) throw err('asset.invalid', 'The model has no geometry.', 'data');
    const tags0 = [...(o.tags || [])], kind = o.kind && KINDS[o.kind] ? o.kind : kindOf({ id, name: o.name || id, tags: tags0, category: o.category });
    const notes = [...L.warnings]; let scale = 1;
    if (+o.height > 0) scale = +o.height / (sz.y || 1);
    else if (+o.scale > 0) scale = +o.scale;
    else if (o.unit && +o.unit > 0) scale = +o.unit;
    else if (o.autoscale !== false && kind) { const f = guessUnit([sz.x, sz.y, sz.z], kind); scale = f; const c = check(kind, [sz.x * f, sz.y * f, sz.z * f]); if (!c.ok) { scale = f * c.factor; notes.push(`Scale was off for a ${kind} (${c.issues[0]}), so it was resized by x${scale.toFixed(3)}. Pass height:<metres> to choose your own.`); } else if (f !== 1) notes.push(`The model looked like ${f === 0.01 ? 'centimetres' : f === 0.001 ? 'millimetres' : 'another unit'}, so it was scaled by x${f}.`); }
    else if (!kind) { const long = Math.max(sz.x, sz.y, sz.z); if (long > 60) { scale = long > 3000 ? 0.001 : 0.01; notes.push(`The model is ${long.toFixed(0)} units across, so it was treated as ${scale === 0.01 ? 'centimetres' : 'millimetres'} (x${scale}). Pass height or unit to override.`); } else if (long < 0.02) { scale = 1; notes.push(`The model is only ${(long * 1000).toFixed(1)} mm across. If that is wrong, pass height:<metres>.`); } }
    scale = +scale.toFixed(5); const size = [sz.x * scale, sz.y * scale, sz.z * scale].map(v => +v.toFixed(3));
    const rig = st.skinned ? 'skinned' : 'static';
    const humanMap = await vrmNames(L.gltf).catch(() => null);
    const physics = o.physics;
    if (physics !== undefined && (!physics || !['static', 'dynamic', 'none'].includes(physics.type)
      || physics.material !== undefined && !hasMaterial(physics.material)
      || physics.ccd !== undefined && typeof physics.ccd !== 'boolean'
      || physics.mass !== undefined && (!Number.isFinite(physics.mass) || physics.mass < .5 || physics.mass > 5000))) {
      throw err('asset.physics', 'Use physics {type, material?, mass?, ccd?} with a valid collider type and physical material.', 'physics');
    }
    const meta = { humanMap: humanMap || undefined, physics: physics && { type: physics.type, material: physics.material, mass: physics.mass, ccd: physics.ccd }, id, name: String(o.name || (L.name && L.name !== 'model' ? L.name : id)).slice(0, 60), category: o.category || 'Imported', kind: kind || undefined, source: o.source || (own ? 'user' : 'import'), license, licenseEvidence: evidence, tags: ['imported', ...tags0, ...(st.skinned ? ['skinned'] : [])], collider: ['none', 'bbox', 'mesh'].includes(o.collider) ? o.collider : 'mesh', scale, size, tris: Math.round(tris), imported: true, rig };
    I.add(meta, bytes); await putAsset(id, meta, bytes).catch(e => console.warn('could not persist asset', e.message));
    app.resources && app.resources.pending.add(id);   // belongs to the project that is open now: the registry adopts it at the next sync
    const warn = [...notes, ...(bytes.length > SOFT_MB * 1048576 ? [`${(bytes.length / 1048576).toFixed(1)} MB is large for a phone. Consider compressing it.`] : [])];
    const out = { ok: true, id, size, scale, kind: kind || null, rig, textures: st.textures, tris: meta.tris, MB: +(bytes.length / 1048576).toFixed(2), warning: warn.length ? warn.join(' ') : undefined, msg: `Imported ${meta.name} (${size.join(' x ')} m, ${meta.tris} triangles${st.skinned ? ', has a skeleton: use character.import to make it a playable character' : ''})` };
    if (o.use === 'weapon') { const r = app.core.exec({ cmd: 'weapon.create', id: o.weaponId || id, asset: id, name: meta.name }); out.weapon = r.ok ? r.weapon.id : undefined; if (!r.ok) out.warning = r.msg; }
    else if (o.use === 'prop') { const r = app.core.exec({ cmd: 'asset.place', assetId: id, at: o.at || [0, 4] }); out.entity = r.id; if (!r.ok) out.warning = r.msg; }
    else if (o.use) out.warning = `use:"${o.use}" is not supported yet. Use "weapon" or "prop".`;
    return out;
  };
  return I;
}
