// Shared assets in Core: an asset made in 3D (src/assetlink) used here as an ordinary imported model, plus a link record on its meta:
//   meta.link = {id (source id), rev, pinned, name, kind, mesh (content id), notes[]}
// The GLB the importer already stores (and the .n0project already packs) IS the portable snapshot, so a project renders with no source present.
// Entities keep their ids, transforms and separately assigned colliders on refresh: only the asset's bytes change underneath them.
import * as THREE from 'three';
import { toGlb } from './glbimport.js';
import * as reg from '../assetlink/registry.js';

export function createAssetLink(app) {
  const A = {}, I = () => app.importer;
  const notify = () => { try { app.core.emit('assetlink'); } catch (e) { /* no listeners yet */ } };

  // snapshot (studio-mesh) -> GLB bytes + what could not be carried over
  async function toBytes(rec) {
    const d = reg.decodeSnapshot(rec.snapshot), g = new THREE.BufferGeometry(), notes = [...(rec.notes || [])];
    g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); if (d.uv) g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(d.idx), 1)); g.computeVertexNormals();
    const m = d.material, mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(m.color || '#d8d6cf'), roughness: m.roughness ?? 0.5, metalness: m.metalness ?? 0 });
    if (m.map && d.uv) { try { const img = await new THREE.ImageLoader().loadAsync(m.map); const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.flipY = m.mapFlipY !== false; t.needsUpdate = true; mat.map = t; } catch (e) { notes.push('The colour map could not be decoded here, so the panel uses its flat colour.'); } }
    const mesh = new THREE.Mesh(g, mat); mesh.name = rec.name; const root = new THREE.Group(); root.add(mesh); root.updateMatrixWorld(true);
    const bytes = await toGlb(root), b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
    return { bytes, size: [+s.x.toFixed(3), +s.y.toFixed(3), +s.z.toFixed(3)], tris: d.triangleCount, notes };
  }
  const metaFor = (id, rec, built, extra = {}) => ({ id, name: rec.name, category: 'Shared', source: 'n0ise 3D', license: 'Own work', licenseEvidence: 'Made in n0ise 3D by the project owner', tags: ['imported', 'shared'], collider: 'box', size: built.size, tris: built.tris, scale: 1, link: reg.linkOf(rec, { notes: built.notes, ...extra }) });
  const usesOf = assetId => app.entities.list().filter(e => e.prefab === 'asset' && app.entities.get(e.id).parameters.assetId === assetId).map(e => e.id);
  const rebuild = assetId => { for (const eid of usesOf(assetId)) app.entities.set(eid, { parameters: { assetId } }); };   // components (collider) and transform are not in the patch, so they stay
  const linkOf = assetId => { const x = I().items.get(assetId); return x && x.meta.link ? x.meta.link : null; };

  A.sources = () => reg.list();
  A.linked = () => I().list().filter(m => m.link).map(m => ({ assetId: m.id, ...m.link }));
  A.linkOf = linkOf;

  /** Bring a source into this project (or reuse it if it is already here) and optionally place it. The catalog id is the source id. */
  A.use = async (sourceId, { place = true, at, id } = {}) => {
    const rec = await reg.read(sourceId); const have = I().items.get(sourceId);
    if (!rec && !have) return { ok: false, code: 'assetlink.missing', msg: `No shared asset "${sourceId}" in this browser. Make it in 3D first (3D, Stone panel, Publish update), then use it here.` };
    if (!have) { const built = await toBytes(rec), meta = metaFor(sourceId, rec, built); I().add(meta, built.bytes); await I().replace(sourceId, meta, built.bytes); }
    const out = { ok: true, assetId: sourceId, rev: linkOf(sourceId).rev };
    if (place) { const r = app.core.exec({ cmd: 'asset.place', assetId: sourceId, ...(at ? { at } : { at: [0, 0] }), ...(id ? { id } : {}) }); if (!r.ok) return r; out.entity = r.id; }
    notify(); return { ...out, msg: `Using ${rec ? rec.name : sourceId} (revision ${out.rev})${out.entity ? ' as ' + out.entity : ''}` };
  };

  A.status = async assetId => {
    const link = linkOf(assetId); if (!link) return { ok: true, state: 'none' };
    const src = await reg.read(link.id), st = reg.statusOf(link, src, 'asset'); return { ok: true, assetId, link, source: src ? { rev: src.rev, name: src.name } : null, ...st };
  };

  const swap = async (assetId, meta, bytes) => { await I().replace(assetId, meta, bytes); rebuild(assetId); notify(); };
  /** Take the latest revision. Undoable: undo puts the previous bytes and record back. */
  A.refresh = async assetId => {
    const old = I().items.get(assetId), link = old && old.meta.link; if (!link) return { ok: false, code: 'assetlink.none', msg: `"${assetId}" is not a shared asset.`, path: 'assetId' };
    const rec = await reg.read(link.id); if (!rec) return { ok: false, code: 'assetlink.missing', ...reg.statusOf(link, null, 'asset'), msg: reg.statusOf(link, null, 'asset').msg };
    if (rec.rev === link.rev && rec.snapshot.mesh.id === link.mesh) return { ok: true, assetId, rev: rec.rev, changed: false, msg: 'Already at revision ' + rec.rev + '.' };
    const built = await toBytes(rec), before = { meta: structuredClone(old.meta), bytes: old.bytes }, meta = metaFor(assetId, rec, built, { pinned: false });
    await swap(assetId, meta, built.bytes);
    app.core.push({ label: 'assetlink.refresh ' + assetId, undo: () => { swap(assetId, before.meta, before.bytes); }, redo: () => { swap(assetId, meta, built.bytes); } });
    return { ok: true, assetId, rev: rec.rev, changed: true, entities: usesOf(assetId), notes: built.notes, msg: `Updated to revision ${rec.rev}. ${usesOf(assetId).length} placed copy(ies) kept their id, position and collision.` };
  };
  /** Pin the revision this project has (stops the "update available" prompt); pin:false unpins. Undoable. */
  A.pin = async (assetId, pin = true) => {
    const old = I().items.get(assetId), link = old && old.meta.link; if (!link) return { ok: false, code: 'assetlink.none', msg: `"${assetId}" is not a shared asset.`, path: 'assetId' };
    const was = !!link.pinned, set = async v => { const x = I().items.get(assetId); x.meta.link.pinned = v; app.assets.items.get(assetId).link = { ...x.meta.link }; notify(); const { kvPut } = await import('./projectstore.js'); await kvPut('asset:' + assetId, { meta: x.meta, bytes: x.bytes }).catch(() => { }); };
    await set(!!pin); app.core.push({ label: (pin ? 'assetlink.pin ' : 'assetlink.unpin ') + assetId, undo: () => { set(was); }, redo: () => { set(!!pin); } });
    return { ok: true, assetId, pinned: !!pin, rev: link.rev, msg: pin ? `Pinned to revision ${link.rev}.` : 'Unpinned.' };
  };
  A.openSource = assetId => { const l = linkOf(assetId); if (!l) return null; return 'studio.html#asset=' + encodeURIComponent(l.id); };
  return A;
}
