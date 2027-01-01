// Resource registry: stable identity, dependency tracking and rename/move-safe references for everything a project is made of (scenes, models, files, built-in catalog assets).
// Pure data and no three.js, so it runs in node tests and in the page alike. Records are plain JSON and travel inside the manifest (`manifest.resources`, project version 3).
//
//   {guid, kind, ref, path, origin, hash?, bytes?, ext?, license?, rev, deps:[guid], missing?}
//
//   guid    identity. Legacy things (an asset id like "roundcube", a scene named "main") get a DETERMINISTIC guid from kind + ref, so two browsers that open the same old project agree.
//   ref     the string a document already uses to point at the thing (parameters.assetId, a scene name, a file path). Documents keep holding refs; nothing is rewritten on rename.
//   path    where it shows up in the Content browser ("Assets/Models/chair.glb"). A label: rename and move change this and nothing else, so no reference can break.
//   origin  authored | imported | builtin | generated. Generated entries are caches and are dropped from exports.
//   deps    guids this resource uses (a scene lists the models, catalog assets and files its entities point at).
// See docs/CORE_RESOURCE_MODEL.md.

import { entropy } from './rng.js';
import { resolve as resolvePrefab } from './prefabdata.js';

export const KINDS = ['scene', 'model', 'file', 'catalog', 'prefab', 'geo'];
export const ORIGINS = ['authored', 'imported', 'builtin', 'generated'];
export const FOLDERS = { scene: 'Levels', model: 'Assets/Models', file: 'Assets/Files', catalog: 'Assets/Catalog', prefab: 'Prefabs', geo: 'Worlds' };
export class ResourceError extends Error { constructor(code, msg, extra) { super(msg); this.code = code; Object.assign(this, extra || {}); } }
const bad = (code, msg, extra) => { throw new ResourceError(code, msg, extra); };

// ---- identity ----
// FNV-1a over two seeds gives 64 stable bits, written as 16 hex digits. Not a security hash; it only has to be stable and well spread.
export function hash64(s) {
  let h1 = 0x811c9dc5, h2 = 0x9747b28c; s = String(s);
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) ^ (h1 >>> 9); }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
export const guidFor = (kind, ref) => 'g_' + hash64(kind + ':' + ref);
export function randomGuid() { return 'g_' + entropy().toString(16).padStart(8, '0') + entropy().toString(16).padStart(8, '0'); }   // crypto, never Math.random (see rng.js)
export const isGuid = s => typeof s === 'string' && /^g_[0-9a-f]{16}$/.test(s);

// ---- paths ----
export function cleanPath(p) {
  if (typeof p !== 'string') bad('resource.path', 'A path is text like "Assets/Models/chair.glb".');
  const parts = p.replace(/\\/g, '/').split('/').map(s => s.trim()).filter(Boolean);
  if (!parts.length) bad('resource.path', 'The path is empty. Give it a name like "Assets/Models/chair.glb".');
  if (parts.some(s => s === '.' || s === '..')) bad('resource.path', 'A path cannot contain "." or "..".');
  if (parts.some(s => s.length > 64 || /[\u0000-\u001f<>:"|?*]/.test(s))) bad('resource.path', 'Each part of a path is at most 64 characters and cannot contain < > : " | ? * or control characters.');
  if (parts.length > 8) bad('resource.path', 'A path has at most 8 folders.');
  return parts.join('/');
}
const lower = s => s.toLowerCase();
export const leaf = p => p.slice(p.lastIndexOf('/') + 1);
export const folderOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
const stem = n => { const i = n.lastIndexOf('.'); return i > 0 ? [n.slice(0, i), n.slice(i)] : [n, '']; };
const safeName = s => String(s || 'untitled').replace(/[\u0000-\u001f<>:"|?*\\/]+/g, '-').slice(0, 60) || 'untitled';

// ---- reference scanning ----
const FILE_REF = /^assets\/[^?]+\.(ogg|mp3|wav|png|jpe?g|webp)$/i;
// Which string refs does one scene document hold? Returns {models:Set, files:Set}. A "model ref" is an asset id (imported or catalog); the registry decides which it is.
// refFields(prefab) -> names of parameters that are asset references according to the prefab's schema (type "asset"); legacy `assetId` is always read.
export function scanDoc(doc, refFields) {
  const models = new Set(), files = new Set(), prefabs = new Set(); if (!doc || typeof doc !== 'object') return { models, files, prefabs };
  for (const e of doc.entities || []) {
    const p = e && e.parameters; if (!p) continue;
    if (typeof p.assetId === 'string' && p.assetId) models.add(p.assetId);
    if (e.prefab === 'prefab.instance' && typeof p.source === 'string' && p.source) prefabs.add(p.source);
    for (const f of (refFields && refFields(e.prefab)) || []) if (typeof p[f] === 'string' && p[f]) models.add(p[f]);
  }
  for (const w of doc.weapons || []) if (w && typeof w.asset === 'string' && w.asset) models.add(w.asset);
  for (const i of doc.assetsUsed || []) if (typeof i === 'string' && i) models.add(i);
  const pl = doc.characters && doc.characters.player; if (pl && typeof pl.asset === 'string' && pl.asset) models.add(pl.asset);
  const walk = o => { if (!o || typeof o !== 'object') return; for (const v of Object.values(o)) { if (typeof v === 'string') { if (FILE_REF.test(v)) files.add(v); } else walk(v); } };
  walk(doc);
  return { models, files, prefabs };
}
// Scan effective variants, as well as their source records. A variant can reference
// a different model from its base even when neither is placed in the scene.
export function scanPrefab(def, defs, refFields) {
  const byRef = new Map((defs || []).map(d => [d.ref, d]));
  try { return scanDoc({ entities: resolvePrefab(def, ref => byRef.get(ref)) }, refFields); }
  catch { return scanDoc({ entities: def.entities || [] }, refFields); }
}
// rewrite every model reference `from` -> `to` in a document (in place). Mirrors projectstore.remapAssetIds plus schema-declared fields.
export function rewriteRefs(doc, from, to, refFields) {
  let n = 0; if (!doc || typeof doc !== 'object') return 0;
  const hit = v => v === from;
  for (const e of doc.entities || []) { const p = e && e.parameters; if (!p) continue; for (const k of ['assetId', ...((refFields && refFields(e.prefab)) || [])]) if (hit(p[k])) { p[k] = to; n++; } }
  for (const w of doc.weapons || []) if (w && hit(w.asset)) { w.asset = to; n++; }
  if (Array.isArray(doc.assetsUsed)) doc.assetsUsed = [...new Set(doc.assetsUsed.map(i => { if (hit(i)) { n++; return to; } return i; }))];
  const pl = doc.characters && doc.characters.player; if (pl && hit(pl.asset)) { pl.asset = to; n++; }
  return n;
}

// ---- registry ----
export class Registry {
  constructor(list) { this.recs = new Map(); this.rev = 0; this.pending = new Set(); if (list) this.load(list); }   // pending: model refs imported while this project is open, adopted at the next sync
  load(list) {
    this.recs.clear();
    for (const r of Array.isArray(list) ? list : []) {
      if (!r || !isGuid(r.guid) || !KINDS.includes(r.kind) || typeof r.ref !== 'string' || typeof r.path !== 'string') continue;
      let path; try { path = cleanPath(r.path); } catch (e) { path = FOLDERS[r.kind] + '/' + safeName(r.ref); }
      this.recs.set(r.guid, { guid: r.guid, kind: r.kind, ref: r.ref, path: this.freePath(path, r.guid), origin: ORIGINS.includes(r.origin) ? r.origin : 'authored', ...(r.hash ? { hash: String(r.hash) } : {}), ...(r.bytes ? { bytes: +r.bytes } : {}), ...(r.ext ? { ext: String(r.ext) } : {}), ...(r.license ? { license: String(r.license) } : {}), rev: Math.max(1, +r.rev || 1), deps: Array.isArray(r.deps) ? r.deps.filter(isGuid) : [], ...(r.missing ? { missing: true } : {}) });
    }
    this.rev++; this.pending.clear(); return this;
  }
  toJSON(opt = {}) { return [...this.recs.values()].filter(r => !(opt.skipGenerated && r.origin === 'generated')).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0).map(r => structuredClone(r)); }
  snapshot() { return this.toJSON(); }
  get size() { return this.recs.size; }

  // anything a person or a document might say: a guid, a "kind:ref" pair, a bare ref (asset id, scene name), or a path
  find(id) {
    if (id == null) return null; id = String(id);
    if (this.recs.has(id)) return this.recs.get(id);
    const m = /^(scene|model|file|catalog|prefab):(.+)$/.exec(id); if (m) return this.byRef(m[1], m[2]);
    for (const k of ['model', 'catalog', 'prefab', 'scene', 'file']) { const r = this.byRef(k, id); if (r) return r; }
    return this.byPath(id);
  }
  byRef(kind, ref) { for (const r of this.recs.values()) if (r.kind === kind && r.ref === ref) return r; return null; }
  byPath(path) { let p; try { p = cleanPath(path); } catch (e) { return null; } const l = lower(p); for (const r of this.recs.values()) if (lower(r.path) === l) return r; return null; }
  get(id) { const r = this.find(id); if (!r) bad('resource.unknown', `No resource "${id}". Run {"cmd":"resource.list"} for what the project holds.`); return r; }
  freePath(path, except) {
    const taken = p => { const l = lower(p); for (const r of this.recs.values()) if (r.guid !== except && lower(r.path) === l) return true; return false; };
    if (!taken(path)) return path; const dir = folderOf(path), [s, e] = stem(leaf(path));
    for (let n = 2; n < 10000; n++) { const c = (dir ? dir + '/' : '') + s + ' ' + n + e; if (!taken(c)) return c; }
    return path + '~';
  }
  list({ kind, query, folder, origin, missing } = {}) {
    const q = query ? lower(String(query)) : '', f = folder ? cleanPath(folder) : '', fl = lower(f);
    return this.toJSON().filter(r => (!kind || r.kind === kind) && (!origin || r.origin === origin) && (missing == null || !!r.missing === !!missing)
      && (!q || lower(r.path).includes(q) || lower(r.ref).includes(q)) && (!f || lower(r.path).startsWith(fl + '/')));
  }
  // folders that exist because some path lives under them: [{path, count}] (direct children counted, nested ones rolled up)
  folders() {
    const m = new Map(); for (const r of this.recs.values()) { const parts = r.path.split('/'); parts.pop(); let acc = ''; for (const s of parts) { acc = acc ? acc + '/' + s : s; m.set(acc, (m.get(acc) || 0) + 1); } }
    return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([path, count]) => ({ path, count }));
  }
  dependencies(id) { const r = this.get(id); return r.deps.map(g => this.recs.get(g)).filter(Boolean); }
  usedBy(id) { const r = this.get(id); return [...this.recs.values()].filter(x => x.deps.includes(r.guid)); }

  // ---- changes that keep references intact: only the path changes ----
  rename(id, name) {
    const r = this.get(id); name = String(name == null ? '' : name).trim(); if (!name) bad('resource.name', 'A resource needs a name.');
    if (/[\\/]/.test(name)) bad('resource.name', 'A name cannot contain "/". Use move to change the folder.');
    name = safeName(name);
    const dir = folderOf(r.path), next = (dir ? dir + '/' : '') + name, clash = this.byPath(next);
    if (clash && clash.guid !== r.guid) bad('resource.exists', `"${next}" is taken by another resource. Pick a different name.`);
    r.path = cleanPath(next); this.rev++; return r;
  }
  move(id, folder) {
    const r = this.get(id), dir = folder ? cleanPath(folder) : '', next = (dir ? dir + '/' : '') + leaf(r.path), clash = this.byPath(next);
    if (clash && clash.guid !== r.guid) bad('resource.exists', `"${next}" is taken by another resource. Rename one of them first.`);
    r.path = next; this.rev++; return r;
  }
  // a delete never leaves a dangling reference: it refuses while anything uses the resource
  canDelete(id) { const r = this.get(id), by = this.usedBy(r.guid); return { ok: by.length === 0, usedBy: by.map(x => ({ guid: x.guid, path: x.path, kind: x.kind })), resource: r }; }
  remove(id, { force } = {}) {
    const c = this.canDelete(id); if (!c.ok && !force) bad('resource.inuse', `"${c.resource.path}" is used by ${c.usedBy.map(x => x.path).join(', ')}. Replace it there first, or delete with force.`, { usedBy: c.usedBy });
    this.recs.delete(c.resource.guid); for (const x of this.recs.values()) x.deps = x.deps.filter(g => g !== c.resource.guid); this.rev++; return c.resource;
  }
  // add a record by hand (importers, duplicate). Needs kind and ref; guid is deterministic unless `random` is set.
  add({ kind, ref, path, origin = 'authored', hash, bytes, ext, license, random }) {
    if (!KINDS.includes(kind)) bad('resource.kind', 'kind must be one of ' + KINDS.join(', '));
    if (typeof ref !== 'string' || !ref) bad('resource.ref', 'ref is required (the id documents use for it).');
    const old = this.byRef(kind, ref); if (old) return old;
    const guid = random ? randomGuid() : guidFor(kind, ref), p = this.freePath(cleanPath(path || (FOLDERS[kind] + '/' + safeName(kind === 'file' ? ref.replace(/^assets\//, '') : ref) + (kind === 'model' && !/\.[a-z0-9]+$/i.test(ref) ? '.glb' : ''))), guid);
    const r = { guid, kind, ref, path: p, origin, ...(hash ? { hash } : {}), ...(bytes ? { bytes } : {}), ...(ext ? { ext } : {}), ...(license ? { license } : {}), rev: 1, deps: [] };
    this.recs.set(guid, r); this.rev++; return r;
  }

  // ---- sync: make the registry agree with what a project really holds ----
  // snap: {scenes:{name:doc}, models:[{id, hash?, bytes?, license?, name?}], files:[{path, hash?, bytes?}], catalog:(id)=>bool|{name?}, refFields:(prefab)=>names[]}
  // New things are registered, changed bytes bump `rev`, things that vanished are kept and marked `missing` (so a reference can be recovered), builtin entries nobody uses are dropped.
  sync(snap) {
    const seen = new Set(), touch = r => { seen.add(r.guid); if (r.missing) { delete r.missing; this.rev++; } return r; };
    const upd = (r, p) => { const h = p.hash && String(p.hash), b = p.bytes != null ? +p.bytes : undefined; if ((h && r.hash && r.hash !== h) || (!h && !r.hash && b != null && r.bytes != null && r.bytes !== b)) { r.rev++; this.rev++; } if (h) r.hash = h; if (b != null) r.bytes = b; if (p.license) r.license = String(p.license); };
    for (const [name, doc] of Object.entries(snap.scenes || {})) {
      const r = touch(this.add({ kind: 'scene', ref: name, path: FOLDERS.scene + '/' + safeName(name) + '.json' }));
      const body = JSON.stringify(doc); upd(r, { hash: hash64(body), bytes: body.length });
    }
    for (const m of snap.models || []) {
      const r = touch(this.add({ kind: 'model', ref: m.id, origin: 'imported', ext: m.ext || 'glb', path: m.path || (m.name ? FOLDERS.model + '/' + safeName(m.name) + '.glb' : undefined) })); upd(r, m);
    }
    for (const f of snap.files || []) { const r = touch(this.add({ kind: 'file', ref: f.path, origin: 'imported', ext: (/\.([a-z0-9]+)$/i.exec(f.path) || [])[1] })); upd(r, f); }
    for (const g of snap.geo || []) { const r = touch(this.add({ kind: 'geo', ref: g.ref, path: FOLDERS.geo + '/' + safeName(g.name || g.ref) + '.n0geo' })); upd(r, { hash: hash64(g.ref + ':' + g.rev + ':' + Object.keys(g.features).length + ':' + JSON.stringify(g.overrides || {})), bytes: Object.keys(g.features).length * 200 }); }
    const unresolved = [];
    for (const p of snap.prefabs || []) {
      const r = touch(this.add({ kind: 'prefab', ref: p.ref, path: FOLDERS.prefab + '/' + safeName(p.name || p.ref) + '.n0prefab' })); upd(r, { hash: hash64(JSON.stringify(p)), bytes: JSON.stringify(p).length });
      const deps = new Set(), { models } = scanPrefab(p, snap.prefabs, snap.refFields);
      // Base dependencies belong to the base, not duplicated edges on every variant.
      const base = p.base && (snap.prefabs || []).find(d => d.ref === p.base);
      if (base) for (const id of scanPrefab(base, snap.prefabs, snap.refFields).models) models.delete(id);
      for (const id of models) { const t = this.byRef('model', id) || this.byRef('catalog', id) || ((snap.catalog && snap.catalog(id)) ? this.add({ kind: 'catalog', ref: id, origin: 'builtin', path: FOLDERS.catalog + '/' + safeName(id) }) : null); if (t) { if (t.kind === 'catalog') touch(t); deps.add(t.guid); } else unresolved.push({ prefab: p.ref, ref: id, kind: 'model' }); }
      r.deps = [...deps]; r._base = p.base || null;
    }
    for (const r of this.recs.values()) if (r.kind === 'prefab' && r._base) { const b = this.byRef('prefab', r._base); if (b) r.deps.push(b.guid); else unresolved.push({ prefab: r.ref, ref: r._base, kind: 'prefab' }); delete r._base; } else if (r._base === null) delete r._base;
    for (const [name, doc] of Object.entries(snap.scenes || {})) {
      const sc = this.byRef('scene', name), { models, files, prefabs } = scanDoc(doc, snap.refFields), deps = new Set();
      for (const ref of prefabs) { const t = this.byRef('prefab', ref); if (t) deps.add(t.guid); else unresolved.push({ scene: name, ref, kind: 'prefab' }); }
      for (const id of models) {
        let t = this.byRef('model', id) || this.byRef('catalog', id);
        if (!t) { const c = snap.catalog && snap.catalog(id); if (c) t = this.add({ kind: 'catalog', ref: id, origin: 'builtin', path: FOLDERS.catalog + '/' + safeName((c && c.name) || id) }); }
        if (t) { if (t.kind === 'catalog') touch(t); deps.add(t.guid); } else unresolved.push({ scene: name, ref: id, kind: 'model' });
      }
      for (const p of files) { const t = this.byRef('file', p); if (t) deps.add(t.guid); else if (snap.fileExists && snap.fileExists(p)) { const nt = touch(this.add({ kind: 'file', ref: p, origin: 'builtin' })); deps.add(nt.guid); } else unresolved.push({ scene: name, ref: p, kind: 'file' }); }
      sc.deps = [...deps];
    }
    for (const r of [...this.recs.values()]) {
      if (seen.has(r.guid)) continue;
      if (r.kind === 'catalog') this.recs.delete(r.guid);                                  // builtin and unused: nothing to keep
      else if (!r.missing) { r.missing = true; this.rev++; }
    }
    this.unresolved = unresolved; return { registered: this.recs.size, unresolved };
  }
}

// manifest v2 -> v3: resources appear (empty; the first sync fills them), nothing else changes
export const migrateResources = m => ({ ...m, resources: Array.isArray(m.resources) ? m.resources : [] });
