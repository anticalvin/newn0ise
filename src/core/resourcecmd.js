// resource.* commands: the Content browser, an agent and the tests all use these. They sit on resources.js (pure registry) and know the app only through `app`.
//   resource.list / inspect / check / sync   read (sync refreshes the registry from the open scene, the stored project and the importer)
//   resource.rename / move                   change the path only; no document is touched, so no reference can break (one undo step)
//   resource.replace                         point every entity of the open scene that uses one model at another (one undo step)
//   resource.delete                          remove an imported model or a stored scene; refuses while anything uses it
// Every failure is {ok:false, code, msg} and changes nothing.
import { Registry, ResourceError, scanDoc, scanPrefab, FOLDERS } from './resources.js';
import { weapons as WDEF, BUILTIN as WBUILTIN } from './weapondef.js';
import * as store from './projectstore.js';
import { resourceGraph } from './resourcegraph.js';

export const RESOURCE_COMMANDS = {
  'storage.status': '{} → Promise: where model files are kept (opfs or indexeddb), how much space this site uses of its quota, and whether the browser promised not to evict it.',
  'storage.prune': '{} → Promise: delete stored model files that no saved model record points at.',
  'resource.list': '{kind?:"scene"|"model"|"file"|"catalog", query?, folder?, missing?:boolean} → Promise: what the project holds, each with a stable guid, a path, how many things use it, and its size. Also the folder tree and counts.',
  'resource.pipeline': '{id} → Promise: read-only input and consumer dependency graph, including missing links. Not a publish readiness guarantee.',
  'resource.inspect': '{id (guid, asset id, scene name or path)} → Promise: the record, what it depends on and what uses it.',
  'resource.rename': '{id, name} → Promise: change the name shown in the Content browser. References are not touched, so nothing breaks. Undoable.',
  'resource.move': '{id, folder} → Promise: move it to another folder ("" for the top). References are not touched. Undoable.',
  'resource.replace': '{from, to} → Promise: every entity in the open scene that uses model `from` now uses model `to` (position, scale and collision stay). Reports where `from` is still used (other scenes, weapons, the player). One undo step.',
  'resource.delete': '{id} → Promise: remove an imported model or a saved scene. Refused while anything uses it, and the answer lists what does. Built-in assets cannot be deleted.',
  'resource.check': '{} → Promise: integrity report: missing resources, references that point at nothing, duplicate paths.',
  'resource.sync': '{} → Promise: rebuild the registry from the open scene, the saved project and the model importer.',
};

const fail = (code, msg, extra) => ({ ok: false, code, msg, ...(extra || {}) });
const wrap = e => e instanceof ResourceError ? fail(e.code, e.message, e.usedBy ? { usedBy: e.usedBy } : undefined) : fail('resource.error', e && e.message || String(e));

// what the registry needs to know about the app, gathered once per sync
export async function syncFromApp(app, cur = app.projects && app.projects.current) {
  const R = app.resources, E = app.entities, scenes = {};
  const sceneId = (cur && cur.scene) || 'main';
  // the open scene: its authored records (entities, weapon defs, player model). The terrain and environment are not resources, so they are not read here.
  scenes[sceneId] = { entities: E.serialize(), weapons: WDEF.list().filter(w => !WBUILTIN.includes(w.id)), ...(app.models && app.models.playerModel ? { characters: { player: app.models.playerModel } } : {}) };
  if (cur && cur.id) { try { const p = await store.loadProject(cur.id); if (p) for (const [n, d] of Object.entries(p.scenes || {})) if (n !== sceneId) scenes[n] = d; } catch (e) { /* storage unavailable: the open scene alone is still registered */ } }
  // the importer is browser-wide; a project owns a model if its registry already has it, a scene uses it, or it was imported while the project was open
  const refFields = prefab => { const d = E.prefabs.get(prefab); return d && d.schema ? d.schema.filter(f => f.type === 'asset').map(f => f.name) : []; };
  const activePrefabs = app.prefabs ? app.prefabs.toJSON() : [];
  const used = new Set();
  for (const [name, d] of Object.entries(scenes)) {
    scanDoc(d, refFields).models.forEach(i => used.add(i));
    const defs = name === sceneId ? activePrefabs : (d.prefabs || []);
    for (const p of defs) scanPrefab(p, defs, refFields).models.forEach(i => used.add(i));
  }
  const models = [], all = app.importer && app.importer.list ? app.importer.list() : [], imp = all.filter(m => R.byRef('model', m.id) || used.has(m.id) || R.pending.has(m.id));
  for (const m of imp) { let h = null; try { h = await app.importer.hash(m.id); } catch (e) { /* hash is optional */ } const x = app.importer.items.get(m.id); models.push({ id: m.id, name: m.name, hash: h || undefined, bytes: x && x.bytes ? x.bytes.length : undefined, license: m.license }); }
  const imported = new Set(all.map(m => m.id));
  imp.forEach(m => R.pending.delete(m.id));
  const catalog = id => app.assets && app.assets.has(id) && !imported.has(id) ? { name: (() => { try { return app.assets.meta(id).name || id; } catch (e) { return id; } })() } : false;
  const r = R.sync({ scenes, models, refFields, catalog, prefabs: activePrefabs, geo: app.geoSets ? app.geoSets.toJSON() : [] });
  return { sceneId, ...r };
}

const row = (R, r) => ({ ...r, usedBy: R.usedBy(r.guid).length, name: r.path.slice(r.path.lastIndexOf('/') + 1) });

export function resourceCommand(app, core, c) {
  const R = app.resources;
  switch (c.cmd) {
    case 'storage.status': return (async () => { const B = await import('./blobstore.js'); return { ok: true, backend: await B.Blobs.backend(), blobs: (await B.Blobs.list()).length, ...(await B.Blobs.usage()), folders: typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function' }; })();
    case 'storage.prune': return (async () => { const B = await import('./blobstore.js'); const n = await B.Blobs.prune(); return { ok: true, pruned: n, msg: `Removed ${n} unused file${n === 1 ? '' : 's'}.` }; })();
    case 'resource.list': return (async () => { try { await syncFromApp(app); const list = R.list({ kind: c.kind, query: c.query, folder: c.folder, missing: c.missing }).map(r => row(R, r)); const counts = {}; for (const r of R.recs.values()) counts[r.kind] = (counts[r.kind] || 0) + 1; return { ok: true, resources: list, folders: R.folders(), counts, total: R.size }; } catch (e) { return wrap(e); } })();
    case 'resource.pipeline': return (async () => { try { await syncFromApp(app); const r = R.get(c.id); return { ok: true, ...resourceGraph(R.toJSON(), r.guid, R.unresolved) }; } catch (e) { return wrap(e); } })();
    case 'resource.inspect': return (async () => { try { await syncFromApp(app); const r = R.get(c.id); return { ok: true, resource: row(R, r), dependencies: R.dependencies(r.guid).map(x => row(R, x)), usedBy: R.usedBy(r.guid).map(x => row(R, x)) }; } catch (e) { return wrap(e); } })();
    case 'resource.sync': return (async () => { try { const r = await syncFromApp(app); return { ok: true, total: R.size, unresolved: r.unresolved }; } catch (e) { return wrap(e); } })();
    case 'resource.check': return (async () => {
      try {
        await syncFromApp(app); const problems = [];
        for (const r of R.recs.values()) if (r.missing) problems.push({ code: 'resource.missing', guid: r.guid, path: r.path, msg: `"${r.path}" is in the project but its file is not here. Re-import it, or delete the entry.` });
        for (const u of R.unresolved || []) problems.push({ code: 'resource.unresolved', scene: u.scene, prefab: u.prefab, ref: u.ref, msg: ` ${u.prefab ? 'Prefab "' + u.prefab + '"' : 'Scene "' + u.scene + '"'} refers to ${u.kind} "${u.ref}", which does not exist. Import it again or replace it.` });
        const seen = new Map(); for (const r of R.recs.values()) { const k = r.path.toLowerCase(); if (seen.has(k)) problems.push({ code: 'resource.duplicate', path: r.path, msg: `Two resources share the path "${r.path}".` }); seen.set(k, r.guid); }
        return { ok: true, clean: !problems.length, problems, total: R.size };
      } catch (e) { return wrap(e); }
    })();
    case 'resource.rename': case 'resource.move': return (async () => {
      try {
        await syncFromApp(app); const before = R.snapshot(), r = R.get(c.id), old = r.path;
        if (r.origin === 'builtin') return fail('resource.builtin', 'Built-in assets are part of the engine; they cannot be renamed or moved.');
        if (c.cmd === 'resource.rename') R.rename(r.guid, c.name); else R.move(r.guid, c.folder == null ? '' : String(c.folder));
        const after = R.snapshot(); core.push({ label: c.cmd + ' ' + old, undo: () => R.load(before), redo: () => R.load(after) });
        return { ok: true, guid: r.guid, from: old, path: R.get(r.guid).path, msg: `${old} → ${R.get(r.guid).path}. References are unchanged.` };
      } catch (e) { return wrap(e); }
    })();
    case 'resource.replace': return (async () => {
      try {
        await syncFromApp(app); const from = R.get(c.from), to = R.get(c.to);
        if (from.guid === to.guid) return fail('resource.same', 'from and to are the same resource.');
        if (!['model', 'catalog'].includes(from.kind) || !['model', 'catalog'].includes(to.kind)) return fail('resource.kind', 'Only models can be replaced by models.');
        const E = app.entities, hits = [];
        for (const rec of E.recs.values()) { const d = E.prefabs.get(rec.prefab), fields = ['assetId', ...(d && d.schema ? d.schema.filter(f => f.type === 'asset').map(f => f.name) : [])]; const ks = fields.filter(k => rec.parameters && rec.parameters[k] === from.ref); if (ks.length) hits.push([rec.id, ks]); }
        let n = 0; const mark = core.ptr;
        for (const [id, ks] of hits) { const patch = {}; ks.forEach(k => { patch[k] = to.ref; }); const r = core.exec({ cmd: 'entity.set', id, parameters: patch }); if (!r.ok) { while (core.ptr > mark) core.undo(); return fail(r.code || 'resource.replace', `Could not change ${id}: ${r.msg}. Nothing was changed.`); } n++; }
        if (n > 1) core.group(n, 'resource.replace ' + from.path);
        await syncFromApp(app); const left = R.usedBy(from.guid).map(x => x.path);
        return { ok: true, changed: n, stillUsedBy: left, msg: `${n} object${n === 1 ? '' : 's'} now use ${to.path}.` + (left.length ? ` ${from.path} is still used by ${left.join(', ')}.` : '') };
      } catch (e) { return wrap(e); }
    })();
    case 'resource.delete': return (async () => {
      try {
        await syncFromApp(app); const r = R.get(c.id);
        if (r.origin === 'builtin' || r.kind === 'catalog') return fail('resource.builtin', 'Built-in assets are part of the engine; they cannot be deleted.');
        const cur = app.projects && app.projects.current, sceneId = (cur && cur.scene) || 'main';
        if (r.kind === 'scene' && r.ref === sceneId) return fail('resource.open', 'That is the scene you have open. Open another scene first.');
        const chk = R.canDelete(r.guid); if (!chk.ok) return fail('resource.inuse', `"${r.path}" is used by ${chk.usedBy.map(x => x.path).join(', ')}. Replace it there first.`, { usedBy: chk.usedBy });
        const before = R.snapshot();
        if (r.kind === 'model') {
          const x = app.importer.items.get(r.ref); if (!x) return fail('resource.gone', 'That model is not in this browser any more.');
          const keep = { meta: x.meta, bytes: x.bytes }; await app.importer.remove(r.ref); R.remove(r.guid);
          core.push({ label: 'resource.delete ' + r.path, undo: async () => { await app.importer.adopt(keep.meta, keep.bytes); R.load(before); }, redo: async () => { await app.importer.remove(keep.meta.id); R.remove(r.guid); } });
          return { ok: true, deleted: r.path, msg: `Deleted ${r.path}. Undo brings it back.` };
        }
        if (r.kind === 'scene') {
          if (!cur || !cur.id) return fail('resource.nostore', 'Save the project first; then its other scenes can be deleted.');
          const p = await store.loadProject(cur.id); if (!p || !p.scenes[r.ref]) return fail('resource.gone', 'That scene is not in the saved project.');
          const scenes = { ...p.scenes }, keep = scenes[r.ref]; delete scenes[r.ref]; const manifest = { ...p.manifest, scenes: Object.keys(scenes) };
          if (manifest.startScene && manifest.startScene.scene === r.ref) return fail('resource.start', 'That is the start scene. Choose another start scene first.');
          store.validatePackage(manifest, scenes, null); await store.saveProject({ ...p, id: cur.id, manifest, scenes }); R.remove(r.guid);
          core.push({ label: 'resource.delete ' + r.path, undo: async () => { const q = await store.loadProject(cur.id); if (q) { q.scenes[r.ref] = keep; q.manifest.scenes = Object.keys(q.scenes); await store.saveProject({ ...q, id: cur.id }); } R.load(before); }, redo: async () => { const q = await store.loadProject(cur.id); if (q) { delete q.scenes[r.ref]; q.manifest.scenes = Object.keys(q.scenes); await store.saveProject({ ...q, id: cur.id }); } R.remove(r.guid); } });
          return { ok: true, deleted: r.path, msg: `Deleted ${r.path}. Undo brings it back.` };
        }
        if (r.kind === 'geo') { const d = await core.exec({ cmd: 'geo.delete', set: r.ref }); if (d.ok) { await syncFromApp(app); return { ok: true, deleted: r.path, msg: d.msg }; } return d; }
        if (r.kind === 'prefab') { const d = await core.exec({ cmd: 'prefab.delete', source: r.ref }); if (d.ok) { await syncFromApp(app); return { ok: true, deleted: r.path, msg: d.msg }; } return d; }
        return fail('resource.kind', 'Only imported models and saved scenes can be deleted here.');
      } catch (e) { return wrap(e); }
    })();
    default: return fail('resource.unknown', 'Unknown resource command ' + c.cmd);
  }
}
export { Registry, scanDoc, FOLDERS };
