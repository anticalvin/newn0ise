import { scanPrefab } from './resources.js';
import {checkMovement} from './movement-profile.js';
import {validateMissionCheckpoint} from './rules.js';
import {checkCreatorBody} from './creator-body.js';
import {workspaceKey,workspaceKeys} from './creator-workspace.js';
// Projects: manifest format, IndexedDB store (autosave, named projects, save slots), and the .n0project / .n0save zips.
// A project is {format:'n0ise.project', version, name, template, startScene, scenes[], assets[], saves[], rules, tests}. Scenes are n0ise.core.scene documents (same as Save).
// .n0project (version 2 and 3; 3 adds manifest.resources, the registry of stable ids and dependencies) is one zip holding everything: the manifest, every scene, every asset actually used (GLB/OBJ/VRM packed to GLB, with their textures inside; sounds and images the scene references),
// stored under content-hashed names (assets/<sha256-prefix>.<ext>) with an index that maps asset ids to hashes and carries each asset's licence record, plus the thumbnail and every save slot.
// .n0save is a single slot as JSON. Honest status: `rules`/`tests` are stored but not yet executed by the editor; manifests of version 1 still open (migrateManifest).
import { zipSync, unzipSync, strToU8, strFromU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate';

export const FORMAT = 'n0ise.project', VERSION = 3, SAVE_FORMAT = 'n0ise.save', SAVE_VERSION = 1;
export const MAX_IMPORT_MB = 512;
const DB = 'n0ise-core', STORE = 'kv';

// ---- manifest ----
export function newManifest(name, template = 'sandbox') { const now = Date.now(); return { format: FORMAT, version: VERSION, name, template, startScene: { scene: 'main' }, scenes: ['main'], assets: [], saves: [], thumb: null, created: now, updated: now, engine: 'n0ise-core', rules: {}, tests: { checks: ['boots'] }, resources: [] }; }
// versioned migrations: add a step here when VERSION grows; old manifests must keep loading
export function migrateManifest(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) throw new Error('Not a project: the file is empty or not JSON.');
  if (m.format !== FORMAT) throw new Error(m.format ? 'Not an n0ise project (its format is "' + String(m.format).slice(0, 40) + '").' : 'Not an n0ise project: it has no format field.');
  const v = +m.version || 1; if (v > VERSION) throw new Error('This project was made by a newer n0ise (version ' + v + '). Update Core to open it.');
  m = { ...m };
  m.scenes = Array.isArray(m.scenes) ? m.scenes.map(String) : [];
  // v1 listed assets as bare id strings; v2 lists {id, hash, ext, bytes}
  m.assets = (Array.isArray(m.assets) ? m.assets : []).map(x => typeof x === 'string' ? { id: x } : x && typeof x === 'object' && x.id ? { id: String(x.id), hash: x.hash ? String(x.hash) : undefined, ext: x.ext, bytes: +x.bytes || undefined, kind: x.kind, path: x.path } : null).filter(Boolean);
  m.saves = Array.isArray(m.saves) ? m.saves.filter(x => x && Number.isFinite(+x.slot)).map(x => ({ slot: +x.slot, at: +x.at || 0, label: String(x.label || '') })) : [];
  m.rules = m.rules && typeof m.rules === 'object' ? m.rules : {}; m.tests = m.tests && typeof m.tests === 'object' ? m.tests : { checks: [] };
  m.startScene = m.startScene && typeof m.startScene === 'object' ? m.startScene : { scene: m.scenes[0] || 'main' };
  m.thumb = typeof m.thumb === 'string' ? m.thumb : null; m.created = +m.created || Date.now(); m.updated = +m.updated || m.created; m.engine = m.engine || 'n0ise-core';
  if (!m.name || typeof m.name !== 'string') throw new Error('The project has no name.');
  // v2 -> v3: the resource registry. Old projects open with an empty list; the first sync registers everything with deterministic guids, so nothing is lost or renamed.
  m.resources = Array.isArray(m.resources) ? m.resources.filter(r => r && typeof r === 'object' && typeof r.guid === 'string') : [];
  m.name = m.name.slice(0, 80); m.version = VERSION; return m;
}

// ---- IndexedDB ----
let dbp = null;
function db() {
  return dbp || (dbp = new Promise((ok, no) => {
    if (typeof indexedDB === 'undefined') return no(new Error('This browser has no IndexedDB, so projects cannot be stored here.'));
    const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(new Error('Could not open project storage: ' + (r.error && r.error.message || 'unknown error') + '. Private browsing can block it.')); };
  }));
}
export const isQuota = e => /quota|full/i.test((e && (e.name + ' ' + e.message)) || '');
const quota = e => isQuota(e) ? Object.assign(new Error('Storage is full. Download the project as a .n0project file, delete something you do not need, then try again.'), { code: 'quota' }) : e;
async function tx(mode, fn) { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(STORE, mode); let out; try { out = fn(t.objectStore(STORE)); } catch (e) { return no(quota(e)); } t.oncomplete = () => ok(out && 'result' in out ? out.result : out); t.onerror = () => no(quota(t.error)); t.onabort = () => no(quota(t.error)); }); }
export const kvPut = (k, v) => tx('readwrite', s => { s.put(v, workspaceKey(k)); });
export const kvGet = k => tx('readonly', s => s.get(workspaceKey(k)));
export const kvDel = k => tx('readwrite', s => { s.delete(workspaceKey(k)); });
const keys = async () => workspaceKeys(await tx('readonly', s => s.getAllKeys()));
export const kvKeys = keys;
export const kvKeysWith = async prefix => (await keys()).filter(k => String(k).startsWith(prefix));

export const putAutosave = doc => kvPut('autosave', { at: Date.now(), doc });
export const getAutosave = async () => { const r = await kvGet('autosave'); return r ? r.doc : null; };

// ---- hashing: SHA-256 where the browser has it (https, localhost), a double FNV-1a 64 otherwise. Both are stable, so the same bytes always get the same name. ----
export async function hashBytes(bytes) {
  try { if (globalThis.crypto && crypto.subtle) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)); return Array.from(d.subarray(0, 16), b => b.toString(16).padStart(2, '0')).join(''); } } catch (e) { /* fall through */ }
  let h1 = 0x811c9dc5, h2 = 0xcbf29ce4; for (let i = 0; i < bytes.length; i++) { h1 = Math.imul(h1 ^ bytes[i], 16777619); h2 = Math.imul(h2 ^ bytes[i], 2246822519) ^ (h1 >>> 7); }
  return ('f' + (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).padEnd(32, '0');
}

// named projects: key "project:<id>" -> {id, manifest, scenes:{name:doc}, updated, bytes, thumb}
export const slug = n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'project';
export async function saveProject(p) {
  const m = migrateManifest(p.manifest); const base = p.id || slug(m.name); let id = base; m.updated = Date.now();
  const bytes = p.bytes != null ? p.bytes : JSON.stringify(p.scenes || {}).length;
  const record = { id, manifest: m, scenes: p.scenes || {}, updated: m.updated, bytes, thumb: p.thumb || null, file: p.file || null };
  if (p.id) await kvPut('project:' + id, record); // explicit id means update
  else {
    // A new copy must never overwrite an existing project, even from a second tab.
    // Keep name allocation and creation in one serialized read/write transaction.
    await tx('readwrite', s => {
      const probe = n => {
        id = n === 1 ? base : base + '-' + n;
        const key = workspaceKey('project:' + id), req = s.getKey(key);
        req.onsuccess = () => { if (req.result === undefined) s.add({ ...record, id }, key); else probe(n + 1); };
      };
      probe(1);
    });
  }
  return id;
}
export const loadProject = id => kvGet('project:' + id);
export async function deleteProject(id) { await kvDel('project:' + id); for (const k of await kvKeysWith('save:' + id + ':')) await kvDel(k); for (const k of await kvKeysWith('savemeta:' + id + ':')) await kvDel(k); await kvDel('handle:' + id).catch(() => {}); await kvDel('thumb:' + id).catch(() => {}); await kvDel('folder:' + id).catch(() => {}); }
export async function listProjects() { const ks = (await keys()).filter(k => String(k).startsWith('project:')), out = []; for (const k of ks) { const p = await kvGet(k); if (p) out.push({ id: p.id, name: p.manifest.name, template: p.manifest.template, scenes: Object.keys(p.scenes).length, updated: p.updated, bytes: p.bytes || 0, thumb: p.thumb || null, file: p.file || null }); } return out.sort((a, b) => b.updated - a.updated); }

// save slots: "save:<project>:<n>" holds the whole state, "savemeta:<project>:<n>" a light record for lists (so a list never loads scenes)
export const slotMeta = s => ({ project: s.project, projectName: s.projectName, slot: s.slot, at: s.at, label: s.label, thumb: s.thumb || null, bytes: s.bytes || 0 });
export async function putSlot(s) { s.bytes = JSON.stringify(s).length; await kvPut('save:' + s.project + ':' + s.slot, s); await kvPut('savemeta:' + s.project + ':' + s.slot, slotMeta(s)); return s; }
export const getSlot = (pid, n) => kvGet('save:' + pid + ':' + n);
export async function deleteSlot(pid, n) { await kvDel('save:' + pid + ':' + n); await kvDel('savemeta:' + pid + ':' + n); }
export async function listSlots(pid) { const out = []; for (const k of await kvKeysWith('savemeta:' + (pid ? pid + ':' : ''))) { const m = await kvGet(k); if (m) out.push(m); } return out.sort((a, b) => b.at - a.at); }

// ---- package validation: run on the FULL candidate package before anything is stored or written back to a linked file ----
// prev (optional) is the package being replaced: no scene it had may go missing, and its start scene, rules and tests must carry over.
export function validatePackage(manifest, scenes, prev) {
  const ids = Object.keys(scenes || {}); if (!ids.length) throw new Error('The project would have no scenes, so nothing was written.');
  for (const id of ids) { const d = scenes[id]; if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Scene "' + id + '" is not a scene document, so nothing was written.'); if (d.format && d.format !== 'n0ise.core.scene') throw new Error('Scene "' + id + '" has an unknown format, so nothing was written.');if(d.creatorBody!=null)checkCreatorBody(d.creatorBody);checkMovement(d.movement); }
  const start = manifest.startScene && manifest.startScene.scene; if (!start || !Object.hasOwn(scenes, start)) throw new Error('The start scene "' + start + '" is missing from the project, so nothing was written.');
  for (const id of manifest.scenes || []) if (!Object.hasOwn(scenes, id)) throw new Error('The declared scene "' + id + '" is missing from the project, so nothing was written.');
  if (prev) { for (const id of Object.keys(prev.scenes || {})) if (!scenes[id]) throw new Error('Saving would drop the scene "' + id + '", so nothing was written.'); }
  return true;
}
// rewrite asset ids inside scene documents (entities, weapons, assetsUsed, the player character) after an archive's asset was given a new identity
export function remapAssetIds(doc, map) {
  if (!doc || typeof doc !== 'object' || !map || !Object.keys(map).length) return doc; const m = v => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(map, v)) ? map[v] : v;
  const walk = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(walk); return; } for (const k of Object.keys(o)) { const v = o[k]; if ((k === 'assetId' || k === 'asset') && typeof v === 'string') o[k] = m(v); else if (k === 'assetsUsed' && Array.isArray(v)) o[k] = v.map(m); else walk(v); } };
  walk(doc); return doc;
}

// ---- ids of everything a set of scenes uses ----
export function assetIds(docs) {
  const ids = new Set();
  for (const d of docs) {
    for (const e of d.entities || []) { if (e.parameters && e.parameters.assetId) ids.add(e.parameters.assetId); }
    for (const def of d.prefabs || []) scanPrefab(def, d.prefabs).models.forEach(id => ids.add(id));
    for (const w of d.weapons || []) if (w.asset) ids.add(w.asset);
    for (const i of d.assetsUsed || []) ids.add(i);
    if (d.characters && d.characters.player && d.characters.player.asset) ids.add(d.characters.player.asset);
  }
  return ids;
}
const tick = () => new Promise(r => setTimeout(r, 0));
const extOf = p => { const m = /\.([a-z0-9]{2,5})(?:\?|$)/i.exec(p); return m ? m[1].toLowerCase() : 'bin'; };

// ---- .n0project (zip) ----
// p: {manifest, scenes, thumb(dataURL), slots:[slotRecord]}  assets: [{meta, bytes}]  extra: [{path, bytes}] (other referenced files)  opt.onProgress(fraction, text)
// the files of a project, as [path, bytes, store?]: shared by the zip writer and the folder writer so a folder is exactly an unzipped .n0project
export async function buildEntries(p, assets = [], opt = {}) {
  const prog = opt.onProgress || (() => { });
  const manifest = { ...p.manifest, version: VERSION, format: FORMAT, assets: [], saves: [], updated: Date.now() };
  validatePackage(manifest, p.scenes);
  const entries = [];   // [path, bytes, store?]
  const index = [], seen = new Map();
  const total = assets.length + (opt.extra || []).length + 3; let done = 0;
  for (const x of assets) {
    prog(done++ / total, 'Hashing ' + (x.meta.name || x.meta.id));
    const hash = await hashBytes(x.bytes), file = 'assets/' + hash + '.glb';
    if (!seen.has(hash)) { seen.set(hash, file); entries.push([file, x.bytes, false]); }
    index.push({ id: x.meta.id, hash, ext: 'glb', bytes: x.bytes.length, kind: 'model', meta: x.meta }); manifest.assets.push({ id: x.meta.id, hash, ext: 'glb', bytes: x.bytes.length, kind: 'model' });
    if (done % 3 === 0) await tick();
  }
  for (const x of opt.extra || []) {
    prog(done++ / total, 'Hashing ' + x.path.split('/').pop());
    const hash = await hashBytes(x.bytes), ext = extOf(x.path), file = 'assets/' + hash + '.' + ext;
    if (!seen.has(hash)) { seen.set(hash, file); entries.push([file, x.bytes, /^(png|jpe?g|ogg|mp3|webp|glb)$/.test(ext)]); }
    index.push({ id: x.path, hash, ext, bytes: x.bytes.length, kind: 'file', path: x.path }); manifest.assets.push({ id: x.path, hash, ext, bytes: x.bytes.length, kind: 'file', path: x.path });
  }
  const scenes = Object.keys(p.scenes || {}); manifest.scenes = scenes.length ? scenes : manifest.scenes;
  for (const n of scenes) entries.push(['scenes/' + n + '.json', strToU8(JSON.stringify(p.scenes[n])), false]);
  for (const s of p.slots || []) { entries.push(['saves/' + s.slot + '.n0save', strToU8(JSON.stringify(saveFile(s))), false]); manifest.saves.push({ slot: s.slot, at: s.at, label: s.label || '' }); }
  if (p.thumb && /^data:image\/jpeg;base64,/.test(p.thumb)) { const b = Uint8Array.from(atob(p.thumb.split(',')[1]), c => c.charCodeAt(0)); entries.push(['thumb.jpg', b, true]); manifest.thumb = 'thumb.jpg'; } else manifest.thumb = null;
  entries.unshift(['assets/index.json', strToU8(JSON.stringify(index)), false]);
  entries.unshift(['project.n0project.json', strToU8(JSON.stringify(manifest, null, 1)), false]);
  return { entries, prog, total, done };
}
export async function exportZip(p, assets = [], opt = {}) {
  const { entries, prog, total, done } = await buildEntries(p, assets, opt);
  // stream file by file so the progress bar is real and the UI thread gets air between files
  const chunks = []; let size = 0, finish, fail; const finished = new Promise((ok, no) => { finish = ok; fail = no; });
  const z = new Zip((err, data, final) => { if (err) return fail(err); chunks.push(data); size += data.length; if (final) finish(); });
  for (let i = 0; i < entries.length; i++) {
    const [name, bytes, store] = entries[i]; const f = store ? new ZipPassThrough(name) : new ZipDeflate(name, { level: 6 }); z.add(f); f.push(bytes, true);
    prog((done + (i + 1) / entries.length * 3) / total, 'Writing ' + name.split('/').pop() + ' (' + (size / 1048576).toFixed(1) + ' MB)'); if (i % 2) await tick();
  }
  z.end(); await finished; const out = new Uint8Array(size); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  prog(1, 'Done'); return out;
}
// every limit and shape check happens before anything is stored; errors say what is wrong and what to do
export function importZip(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length) throw new Error('The file is empty.');
  if (bytes.length > MAX_IMPORT_MB * 1048576) throw new Error('That file is over ' + MAX_IMPORT_MB + ' MB. It is too large to open in a browser.');
  if (!(bytes[0] === 0x50 && bytes[1] === 0x4b)) throw new Error('This is not a .n0project file. It is not a zip archive (it may be a scene, a world, or a different program’s file).');
  let files; try { files = unzipSync(bytes); } catch (e) { throw new Error('This .n0project file is damaged: it could not be unzipped. Try downloading or copying it again.'); }
  return projectFromFiles(files);
}
// the same project read from {path: bytes}: a zip's contents or a folder's
export function projectFromFiles(files) {
  const mf = files['project.n0project.json']; if (!mf) throw new Error('This zip is not an n0ise project: it has no project.n0project.json.');
  let raw; try { raw = JSON.parse(strFromU8(mf)); } catch (e) { throw new Error('The project manifest is damaged (it is not valid JSON).'); }
  const manifest = migrateManifest(raw), scenes = Object.create(null);
  for (const [path, data] of Object.entries(files)) { const m = /^scenes\/(.+)\.json$/.exec(path); if (m) { try { scenes[m[1]] = JSON.parse(strFromU8(data)); } catch (e) { throw new Error('The scene "' + m[1] + '" is damaged (it is not valid JSON).'); } } }
  if (!Object.keys(scenes).length) throw new Error('The project has no scenes.');
  // Early archives may omit the scene index and entry point. Infer only omitted metadata.
  const ids = Object.keys(scenes);
  if (!manifest.scenes.length) manifest.scenes = ids;
  if (!raw.startScene) manifest.startScene = { scene: manifest.scenes[0] };
  validatePackage(manifest, scenes);
  const assets = [], extra = [];
  const idx = files['assets/index.json'] ? (() => { try { return JSON.parse(strFromU8(files['assets/index.json'])); } catch (e) { throw new Error('The asset index is damaged.'); } })() : null;
  if (idx) {
    for (const x of idx) {
      const data = files['assets/' + x.hash + '.' + x.ext]; if (!data) throw new Error('The project is missing an asset file (' + (x.id || x.hash) + '). The download may be incomplete.');
      if (x.kind === 'file') extra.push({ path: x.path, bytes: data, hash: x.hash }); else assets.push({ meta: x.meta, bytes: data, hash: x.hash });
    }
  } else for (const [path, data] of Object.entries(files)) { const m = /^assets\/(.+)\.json$/.exec(path); if (m && files['assets/' + m[1] + '.glb']) assets.push({ meta: JSON.parse(strFromU8(data)), bytes: files['assets/' + m[1] + '.glb'] }); }   // version 1 layout
  const slots = []; for (const [path, data] of Object.entries(files)) { if (/^saves\/\d+\.n0save$/.test(path)) { try { slots.push(readSaveFile(JSON.parse(strFromU8(data)))); } catch (e) { /* a damaged slot is skipped, the project still opens */ } } }
  let thumb = null; if (files['thumb.jpg']) { let s = ''; const b = files['thumb.jpg']; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); thumb = 'data:image/jpeg;base64,' + btoa(s); }
  return { manifest, scenes, assets, extra, slots, thumb };
}

// ---- .n0save (one slot, JSON) ----
export const saveFile = s => ({ format: SAVE_FORMAT, version: SAVE_VERSION, ...s });
export function readSaveFile(j) {
  if (!j || typeof j !== 'object' || j.format !== SAVE_FORMAT) throw new Error(j && j.format === FORMAT ? 'This is a project file (.n0project), not a save. Open it from Projects.' : 'Not an n0ise save file.');
  if ((+j.version || 1) > SAVE_VERSION) throw new Error('This save was made by a newer n0ise. Update Core to open it.');
  if (!j.project || !Number.isFinite(+j.slot) || !j.scene || typeof j.scene !== 'object') throw new Error('The save is incomplete: it has no project, slot or scene.');
  if (j.missionState !== undefined) { validateMissionCheckpoint(j.missionState, j.scene.entities); if (j.mode !== 'explore') throw new Error('A mission checkpoint needs a Play save.'); }
  const { format, version, ...rest } = j; return { ...rest, slot: +j.slot, at: +j.at || Date.now() };
}
