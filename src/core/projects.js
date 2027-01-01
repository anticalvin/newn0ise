// Project manager: registry (projects/index.json, shipped seed projects), the IndexedDB store, .n0project import/export, and the Export player.
// app.projects is the API; Core.exec exposes it as project.* commands (they return a Promise).
import * as store from './projectstore.js';
import * as folder from './dirproject.js';
import { DIRECTION } from './direction.js';
import { RECORDING_FILES } from './city/recorded-loop.js';
import { syncFromApp } from './resourcecmd.js';

// kept for the HTML export; project and save files go through app.files.deliver (save picker, share sheet or download)
const download = (name, bytes, type) => { const u = URL.createObjectURL(new Blob([bytes], { type })), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const KENNEY = ['blaster-repeater.glb', 'blaster.glb', 'city-building-garage.glb', 'city-building-small-a.glb', 'city-building-small-b.glb', 'city-building-small-c.glb', 'city-building-small-d.glb', 'city-grass-trees-tall.glb', 'city-grass-trees.glb', 'city-pavement-fountain.glb', 'city-pavement.glb', 'city-road-corner.glb', 'city-road-intersection.glb', 'city-road-straight-lightposts.glb', 'city-road-straight.glb', 'enemy-flying.glb', 'grass.glb', 'plat-block-coin.glb', 'plat-brick.glb', 'plat-coin.glb', 'plat-flag.glb', 'plat-platform-large.glb', 'plat-platform-medium.glb', 'plat-snd-coin.ogg', 'platform-large-grass.glb', 'platform.glb', 'snd-blaster.ogg', 'snd-blaster_repeater.ogg', 'snd-enemy_attack.ogg', 'snd-enemy_destroy.ogg', 'snd-enemy_hurt.ogg', 'snd-placement-a.ogg', 'snd-removal-a.ogg', 'snd-weapon_change.ogg', 'spr-burst.png', 'spr-crosshair.png', 'spr-hit.png', 'wall-high.glb', 'wall-low.glb', 'Textures/colormap.png'].map(n => 'assets/core/kenney/' + n);

export function createProjects(app) {
  const core = app.core, P = { store, current: null };   // current: {id, name, file} of the stored project the scene belongs to (null for an unsaved scene or a seed)
  let registry = null;
  P.registry = async () => { if (registry) return registry; try { const r = await fetch('projects/index.json'); registry = r.ok ? (await r.json()).projects || [] : []; } catch (e) { registry = []; } return registry; };
  P.starters = async () => { try { const r = await fetch('projects/starters.json'); return r.ok ? (await r.json()).starters || [] : []; } catch (e) { return []; } };
  P.list = async () => ({ ok: true, registry: await P.registry(), stored: await store.listProjects().catch(() => []) });
  // every asset a set of scene documents needs: imported models from the importer, plus files under assets/ the scenes name (sounds, images)
  // `own`: model ids the project's registry holds even when no scene uses them yet (imported, not placed), so an export carries the whole project
  const ownedModels = m => ((m && m.resources) || []).filter(r => r.kind === 'model' && !r.missing).map(r => r.ref);
  const gather = (docs, own) => {
    const ids = store.assetIds(docs); (own || []).forEach(i => ids.add(i)); const models = app.importer.bundle(ids), extra = [], paths = new Set();
    const walk = o => { if (!o || typeof o !== 'object') return; for (const v of Object.values(o)) { if (typeof v === 'string' && /^assets\/[^?]+\.(ogg|mp3|wav|png|jpe?g|webp)$/i.test(v)) paths.add(v); else if (typeof v === 'object') walk(v); } };
    docs.forEach(walk); return { models, paths: [...paths] };
  };
  // save the scene you are looking at into a named project. Opts: {quiet} (no toast), {file} (the on-disk file this project is linked to), {scene} (scene id to write; default: the scene that was opened).
  // Only that scene is replaced. Every other scene, the start scene, rules, tests and metadata of a stored project carry over, and the whole package is validated before it is stored.
  P.save = async (name, id, opt = {}) => {
    try {
      // An absent id means create, even if another tab saves the same name during serialization.
      name = String(name || app.name || 'Project').slice(0, 60);
      const doc = await core.serialize(), prev = id ? await store.loadProject(id) : null, cur = P.current && P.current.id === id ? P.current : null;
      const sceneId = String(opt.scene || (cur && cur.scene) || (prev && prev.manifest.startScene && prev.manifest.startScene.scene) || 'main');
      const manifest = prev ? { ...prev.manifest, name } : store.newManifest(name, app.level ? 'level' : 'sandbox');
      // the registry is saved with the project: guids, paths and dependencies. Sync first so what is stored matches what the scenes and importer really hold.
      if (app.resources) { if (prev && prev.manifest.resources && prev.manifest.resources.length && !app.resources.size) app.resources.load(prev.manifest.resources); try { await syncFromApp(app, { id, scene: sceneId }); manifest.resources = app.resources.toJSON({ skipGenerated: true }); } catch (e) { /* the project still saves; the registry is rebuilt on the next open */ } }
      const scenes = { ...(prev ? prev.scenes : {}), [sceneId]: doc }; manifest.scenes = Object.keys(scenes);
      // the sequence lives in the scene document (doc.direction); the manifest lists it so tools can see what a project holds and needs without opening every scene
      if (DIRECTION.export()) manifest.sequences = [{ id: 'main', scene: sceneId, shots: DIRECTION.shots.length, duration: DIRECTION.duration, roles: Object.fromEntries(Object.entries(DIRECTION.roles).map(([k, r]) => [k, r.bind])), takes: Object.keys(DIRECTION.takes), dependencies: DIRECTION.deps() }]; else delete manifest.sequences;
      if (!prev) manifest.startScene = { scene: sceneId };
      store.validatePackage(manifest, scenes, prev);
      const thumb = app.files ? app.files.captureThumb() : null, { models } = gather(Object.values(scenes)), bytes = Object.values(scenes).reduce((n, d) => n + JSON.stringify(d).length, 0) + models.reduce((n, x) => n + x.bytes.length, 0);
      const file = opt.file !== undefined ? opt.file : (prev && prev.file) || null;
      const pid = await store.saveProject({ id, manifest, scenes, thumb: thumb || (prev && prev.thumb), bytes, file });
      P.current = { id: pid, name, file, scene: sceneId }; app.name = name; app.ui && app.ui.brand(); app.files && app.files.markClean(); app.files && app.files.cacheThumb(pid, thumb);
      return { ok: true, id: pid, scene: sceneId, scenes: manifest.scenes.length, bytes, msg: 'Saved project "' + name + '"' };
    } catch (e) { return { ok: false, code: e.code, msg: e.code === 'quota' ? e.message : 'Could not save: ' + (e.message || e) }; }
  };
  // open a stored project at its start scene, or at opt.scene
  P.open = async (id, opt = {}) => {
    const p = await store.loadProject(id);
    if (p) { const sid = opt.scene || (p.manifest.startScene && p.manifest.startScene.scene) || Object.keys(p.scenes)[0], doc = p.scenes[sid] || (opt.scene ? null : Object.values(p.scenes)[0]); if (!doc) return { ok: false, msg: opt.scene ? 'The project has no scene "' + opt.scene + '". It has: ' + Object.keys(p.scenes).join(', ') + '.' : 'The project has no scenes.' }; app.ui.hideStart(); try { await core.load(doc); } catch (e) { return { ok: false, msg: 'Could not open "' + p.manifest.name + '": ' + e.message + ' Nothing was changed.' }; } app.name = p.manifest.name; P.current = { id: p.id, name: p.manifest.name, file: p.file || null, scene: p.scenes[sid] ? sid : Object.keys(p.scenes)[0] }; app.ui.brand(); app.resources.load(p.manifest.resources); syncFromApp(app).catch(() => { }); app.files && app.files.markClean(); app.files && app.files.thumbSoon(p.id); return { ok: true, scene: P.current.scene, msg: 'Opened ' + p.manifest.name }; }
    const seed = (await P.registry()).find(x => x.id === id); if (!seed) return { ok: false, msg: 'No project "' + id + '". Run {"cmd":"project.list"}.' };
    app.ui.hideStart(); P.current = null; app.resources.load([]); await app.start(seed.route); for (const c of seed.commands || []) core.exec(c); if (seed.route === 'blank' && (seed.commands || []).length) { app.name = seed.name; app.ui.brand(); } app.files && app.files.markClean(); app.files && app.files.thumbSoon(id); return { ok: true, msg: 'Opened seed project ' + seed.name };
  };
  P.remove = async id => { await store.deleteProject(id); if (P.current && P.current.id === id) P.current = null; app.files && app.files.dropThumb(id); return { ok: true, msg: 'Deleted ' + id }; };
  P.rename = async (id, name) => { const p = await store.loadProject(id); if (!p) return { ok: false, msg: 'No saved project "' + id + '".' }; name = String(name || '').trim().slice(0, 60); if (!name) return { ok: false, msg: 'A project needs a name.' }; p.manifest.name = name; await store.saveProject({ id, manifest: p.manifest, scenes: p.scenes, thumb: p.thumb, bytes: p.bytes, file: p.file }); if (P.current && P.current.id === id) { P.current.name = name; app.name = name; app.ui.brand(); } return { ok: true, msg: 'Renamed to "' + name + '"' }; };
  P.duplicate = async id => {
    const p = await store.loadProject(id);
    if (!p) { const o = await P.open(id); if (!o.ok) return o; const seed = (await P.registry()).find(x => x.id === id); return P.save((seed ? seed.name : id) + ' copy', undefined, { file: null }); }
    const nid = await store.saveProject({ manifest: { ...p.manifest, name: p.manifest.name + ' copy' }, scenes: JSON.parse(JSON.stringify(p.scenes)), thumb: p.thumb, bytes: p.bytes, id: undefined, file: null });
    for (const s of await store.listSlots(id)) { const full = await store.getSlot(id, s.slot); if (full) await store.putSlot({ ...full, project: nid, projectName: p.manifest.name + ' copy' }); }
    return { ok: true, id: nid, msg: 'Duplicated as "' + p.manifest.name + ' copy"' };
  };
  P.info = async id => { const p = await store.loadProject(id); if (!p) return null; const { models, paths } = gather(Object.values(p.scenes)); return { id, name: p.manifest.name, template: p.manifest.template, scenes: Object.keys(p.scenes), assets: models.length + paths.length, slots: (await store.listSlots(id)).length, bytes: p.bytes || 0, updated: p.updated, file: p.file ? p.file : null }; };
  // pack a stored project into one .n0project: manifest, every scene, every asset in use (hashed names), thumbnail, save slots
  P.pack = async (id, onProgress) => {
    const p = await store.loadProject(id); if (!p) throw new Error('No saved project "' + id + '".');
    const { models, paths } = gather(Object.values(p.scenes), ownedModels(p.manifest)), extra = []; let n = 0;
    for (const u of paths) { try { const r = await fetch(u); if (r.ok) extra.push({ path: u, bytes: new Uint8Array(await r.arrayBuffer()) }); } catch (e) { /* optional file: the project still works without it */ } onProgress && onProgress(0.1 * (++n / Math.max(1, paths.length)), 'Reading ' + u.split('/').pop()); }
    const slots = []; for (const s of await store.listSlots(id)) { const f = await store.getSlot(id, s.slot); if (f) slots.push(f); }
    const bytes = await store.exportZip({ manifest: p.manifest, scenes: p.scenes, thumb: p.thumb, slots }, models, { extra, onProgress: onProgress ? (f, t) => onProgress(0.1 + f * 0.9, t) : null });
    return { bytes, name: store.slug(p.manifest.name) + '.n0project', assets: models.length + extra.length, slots: slots.length };
  };
  P.exportZip = async (id, onProgress) => { try { const r = await P.pack(id, onProgress); await app.files.deliver(r.name, r.bytes, 'application/zip', 'n0ise project'); return { ok: true, bytes: r.bytes.length, msg: 'Exported ' + r.name + ' (' + (r.bytes.length / 1048576).toFixed(r.bytes.length < 1048576 ? 2 : 1) + ' MB, ' + r.assets + ' asset' + (r.assets === 1 ? '' : 's') + ', ' + r.slots + ' save' + (r.slots === 1 ? '' : 's') + ')' }; } catch (e) { return { ok: false, msg: e.message || String(e) }; } };
  // open a .n0project: validate the whole file first, then adopt assets, store the project and its slots, remember the file, and (optionally) open it
  P.importFile = async (file, opt = {}) => P.adopt(store.importZip(new Uint8Array(await file.arrayBuffer())), file.size, opt);
  // store a parsed package (from a zip or a folder): adopt its models, remap ids on a clash, save the project and its slots
  P.adopt = async (p, size, opt = {}) => {
    // embedded models are never dropped: when an id is already taken by different bytes the archive's model gets a new id and every reference (scenes, save slots, manifest) is rewritten with it
    const remap = {}; for (const x of p.assets || []) { const r = await app.importer.adoptSafe(x.meta, x.bytes); if (r.remapped && r.id !== x.meta.id) remap[x.meta.id] = r.id; }
    if (Object.keys(remap).length) { for (const d of Object.values(p.scenes)) store.remapAssetIds(d, remap); for (const s of p.slots || []) store.remapAssetIds(s.scene, remap); p.manifest.assets = (p.manifest.assets || []).map(a => remap[a.id] ? { ...a, id: remap[a.id] } : a); }
    // Opening a file creates an independent project unless replacement was explicitly requested.
    // Let the store allocate its id inside the same transaction that inserts it.
    const replaceId = opt.replace ? store.slug(p.manifest.name) : undefined;
    const bytes = size || JSON.stringify(p.scenes).length;
    const id = await store.saveProject({ id: replaceId, manifest: p.manifest, scenes: p.scenes, thumb: p.thumb, bytes, file: opt.fileName || null });
    for (const s of p.slots || []) { s.project = id; s.projectName = p.manifest.name; await store.putSlot(s); }
    app.files && app.files.cacheThumb(id, p.thumb);
    return { ok: true, id, remapped: remap, slots: (p.slots || []).length, assets: (p.assets || []).length + (p.extra || []).length, msg: 'Imported ' + p.manifest.name + ((p.slots || []).length ? ' with ' + p.slots.length + ' save' + (p.slots.length === 1 ? '' : 's') : '') };
  };

  // ---- folder projects (2c): the same files as a .n0project, in a directory ----
  P.saveToFolder = async (dir, id, opt = {}) => {
    try {
      id = id || (P.current && P.current.id); if (!id) { const r = await P.save(app.name); if (!r.ok) return r; id = r.id; } else if (opt.saveFirst !== false) { const r = await P.save(P.current && P.current.name || app.name, id); if (!r.ok) return r; }
      const p = await store.loadProject(id); if (!p) return { ok: false, msg: 'No saved project "' + id + '".' };
      const { models, paths } = gather(Object.values(p.scenes), ownedModels(p.manifest)), extra = [];
      for (const u of paths) { try { const r = await fetch(u); if (r.ok) extra.push({ path: u, bytes: new Uint8Array(await r.arrayBuffer()) }); } catch (e) { /* optional file */ } }
      const slots = []; for (const s of await store.listSlots(id)) { const f = await store.getSlot(id, s.slot); if (f) slots.push(f); }
      const { entries } = await store.buildEntries({ manifest: p.manifest, scenes: p.scenes, thumb: p.thumb, slots }, models, { extra });
      const out = await folder.writeFolder(dir, entries, { onProgress: opt.onProgress }), pruned = opt.prune ? await folder.pruneAssets(dir, new Set(entries.map(e => e[0]))) : 0;
      await store.kvPut('folder:' + id, dir).catch(() => { }); if (P.current && P.current.id === id) P.current.folder = dir.name;
      return { ok: true, id, folder: dir.name, written: out.written, unchanged: out.skipped, pruned, msg: `Saved to folder "${dir.name}": ${out.written} file${out.written === 1 ? '' : 's'} written, ${out.skipped} unchanged.` };
    } catch (e) { return { ok: false, msg: 'Could not save to the folder: ' + (e.message || e) }; }
  };
  P.openFromFolder = async (dir, opt = {}) => {
    try {
      const files = await folder.readFolder(dir), pkg = store.projectFromFiles(files), r = await P.adopt(pkg, Object.values(files).reduce((n, b) => n + b.length, 0), { ...opt, replace: true });
      await store.kvPut('folder:' + r.id, dir).catch(() => { }); if (opt.open !== false) { const o = await P.open(r.id); if (!o.ok) return o; if (P.current) P.current.folder = dir.name; }
      return { ...r, folder: dir.name, msg: `Opened folder "${dir.name}" as ${r.id}.` };
    } catch (e) { return { ok: false, msg: String(e.message || e) }; }
  };
  P.folderOf = id => store.kvGet('folder:' + id).catch(() => null);

  P.exportProjectPlayer = async (id, opt = {}) => {
    if (app.geo?.active) throw new Error('Close the live streamed map before exporting. This player only includes saved local scenes.');
    const project = await store.loadProject(id);
    if (!project) throw new Error('Save the project before exporting its player.');
    store.validatePackage(project.manifest, project.scenes);
    return P.exportPlayer({ ...opt, name: opt.name || project.manifest.name, project: { startScene: project.manifest.startScene.scene, scenes: project.scenes } });
  };

  // The public command publishes the game being edited, not just the level on screen.
  // Explicit ids are saved snapshots (no editor state mixed in); publishing never writes to storage.
  P.exportOpenPlayer = async ({ id, scope, ...opt } = {}) => {
    if (scope !== undefined && scope !== 'scene') throw new Error('Use scope:"scene" for a single scene, or omit scope for the whole project.');
    if (id && scope) throw new Error('Choose a saved project id or the current scene, not both.');
    if (id) return P.exportProjectPlayer(String(id), opt);
    if (app.geo?.active) throw new Error('Close the live streamed map before exporting a local scene or project.');
    const cur = P.current && { ...P.current };
    if (scope === 'scene' || !cur?.id) return P.exportPlayer({ ...opt, scene: await core.serialize() });
    const project = await store.loadProject(cur.id);
    if (!project || !Object.hasOwn(project.scenes, cur.scene)) throw new Error('The open scene is no longer in its saved project. Reopen the project or export only this scene.');
    const doc = await core.serialize();
    if (P.current?.id !== cur.id || P.current?.scene !== cur.scene) throw new Error('The active scene changed during export. Try again.');
    const scenes = { ...project.scenes, [cur.scene]: doc };
    store.validatePackage(project.manifest, scenes);
    return P.exportPlayer({ ...opt, name: opt.name || project.manifest.name, project: { startScene: project.manifest.startScene.scene, scenes } });
  };

  // ---- Export player: one self-contained HTML (runtime, wasm, scene, assets inlined) that runs offline with no editor ----
  P.exportPlayer = async (opt = {}) => {
    const get = async (u, bin) => { const r = await fetch(u); if (!r.ok) throw new Error('Could not read ' + u + ' (' + r.status + ')'); return bin ? new Uint8Array(await r.arrayBuffer()) : r.text(); };
    let html = await get('core.html'); const js = await get('assets/core.js');
    const css = []; for (const m of html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)) css.push(await get(m[1]));
    const touch = await get('touch-guard.js'), files = {};
    const ghost = await get('studio-app/n0body.js');
    html = html.replace('<script src="studio-app/n0body.js"></script>', () => '<script>' + ghost.replace(/<\/script/gi, '<\\/script') + '</script>');
    const want = new Set([...KENNEY, ...RECORDING_FILES]), required = new Set();
    want.add('assets/engine/n0engine_bg.wasm');
    want.add('assets/core/clips/ual.json');
    for (const file of ['asphalt','concrete','brick','plaster']) want.add('assets/core/tex/' + file + '.webp');
    for (const file of ['pistol','rifle','repeater','smg','revolver','shotgun','machete']) want.add('assets/core/weapons/' + file + '.glb');
    for (const file of ['chair','fire_hydrant','metal_trash_can','painted_wooden_bench','sofa','table']) want.add('assets/core/props/' + file + '.glb');
    for (const u of opt.assets || []) want.add(u);
    const docs = opt.project ? Object.values(opt.project.scenes) : opt.scene ? [opt.scene] : [];
    if(docs.some(d=>d.creatorBody?.mode==='human'&&!d.characters?.player))throw Error('Standalone HTML does not package Character Builder assets yet. Save or download the editable .n0project to keep your human.');
    const ids = store.assetIds(docs), imported = app.importer.bundle(ids), embeddedIds = new Set(imported.map(x => x.meta.id));
    const imp = [];
    for (const x of imported) { files['imported/' + x.meta.id + '.glb'] = b64(x.bytes); imp.push(x.meta); }
    for (const id of ids) {
      if (embeddedIds.has(id)) continue;
      const meta = app.assets.has(id) ? app.assets.meta(id) : null;
      if (meta?.url) { want.add(meta.url); if (opt.project) required.add(meta.url); }
      else if (!meta && opt.project) throw new Error('A saved scene uses missing asset "' + id + '". Restore the asset before exporting.');
    }
    const walk = o => { if (!o || typeof o !== 'object') return; for (const v of Object.values(o)) {
      if (typeof v === 'string' && /^assets\/[^?]+\.(ogg|mp3|wav|png|jpe?g|webp|glb)$/i.test(v)) { want.add(v); if (opt.project) required.add(v); }
      else if (typeof v === 'object') walk(v);
    } };
    docs.forEach(walk);
    for (const u of want) {
      try { files[u] = b64(await get(u, true)); }
      catch (e) { if (required.has(u)) throw new Error('Could not include scene asset "' + u + '". Check the asset and try again.'); /* optional runtime assets can fall back */ }
    }
    const player = { name: opt.name || app.name, debug: !!opt.debug, scene: opt.scene || null, project: opt.project || null, route: opt.route || null, commands: opt.commands || [], files: Object.keys(files), assets: imp };
    const shim = `window.__N0_PLAYER__=${JSON.stringify(player).replace(/</g, '\\u003c')};window.__N0_FILES__=${JSON.stringify(files)};(()=>{const of=window.fetch.bind(window),f=window.__N0_FILES__;window.fetch=(u,o)=>{const raw=typeof u==='string'?u:u.url||u.href;const k=String(raw).replace(new URL('./',location.href).href,'').split('?')[0].replace(/^\\.\\//,'');if(f[k]){const s=atob(f[k]),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return Promise.resolve(new Response(b,{status:200,headers:{'Content-Type':k.endsWith('.wasm')?'application/wasm':'application/octet-stream'}}));}return of(u,o);};})();`;
    html = html.replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/<link rel="stylesheet" href="[^"]+">\n?/g, '').replace('<script src="touch-guard.js"></script>', '<style>' + css.join('\n') + '</style><script>' + touch.replace(/<\/script/g, '<\\/script') + '</script>');
    html = html.replace(/<script[^>]*src="ui\/(?:kit|device|sound|update)\.js"[^>]*><\/script>/g, '')
      .replace(/<link rel="(?:alternate icon|icon|apple-touch-icon)"[^>]*>/g, '');
    const tag = /<script type="module" src="assets\/core\.js[^"]*"><\/script>/; if (!tag.test(html)) throw new Error('Could not inline the runtime (core.html changed shape).');
    html = html.replace(tag, () => '<script>' + shim.replace(/<\/script/g, '<\\/script') + '</script><script type="module">' + js.replace(/<\/script/g, '<\\/script') + '</script>');
    const name = (opt.name || app.name || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.html';
    if (opt.download !== false) download(name, new TextEncoder().encode(html), 'text/html');
    return { ok: true, name, bytes: html.length, files: Object.keys(files).length, html: opt.returnHtml ? html : undefined, msg: 'Exported ' + name + ' (' + (html.length / 1048576).toFixed(1) + ' MB, ' + Object.keys(files).length + ' files inlined)' };
  };
  return P;
}
