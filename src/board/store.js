// Board library: local-first storage on a tiny key-value backend (IndexedDB in the browser, a Map in tests).
// Stores: meta (boards and folders), docs, drafts (crash recovery), assets (deduplicated by hash), prefs.
import { Board, emptyDoc, validateDoc, uid, LIMITS } from './doc.js';
import { sha256, sniff, buildArchive, readArchive, ArchiveError, QUOTA } from './archive.js';

export const STORES = ['meta', 'docs', 'drafts', 'assets', 'prefs'];
const nowMs = () => Date.now();

export class MemoryKV {
  constructor() { this.s = Object.fromEntries(STORES.map(n => [n, new Map()])); this.quota = Infinity; }
  async get(st, k) { const v = this.s[st].get(k); return v === undefined ? undefined : structuredClone(v); }
  async put(st, k, v) { if (this.size() > this.quota) { const e = new Error('Quota'); e.name = 'QuotaExceededError'; throw e; } this.s[st].set(k, structuredClone(v)); }
  async del(st, k) { this.s[st].delete(k); }
  async all(st) { return [...this.s[st].entries()].map(([k, v]) => [k, structuredClone(v)]); }
  size() { let n = 0; for (const m of Object.values(this.s)) for (const v of m.values()) n += JSON.stringify(v, (k, x) => x instanceof Uint8Array ? x.length : x).length; return n; }
}

export class Library {
  constructor(kv) { this.kv = kv; }

  /* ----- entries (boards and folders share the meta store) ----- */
  async entries() { return (await this.kv.all('meta')).map(([, v]) => v); }
  async entry(id) { return this.kv.get('meta', id); }
  async _put(e) { e.updated = e.updated || nowMs(); await this.kv.put('meta', e.id, e); return e; }

  async createBoard({ name = 'Untitled', folder = null, doc = null } = {}) {
    const id = uid('b'), d = doc ? validateDoc(doc).doc : emptyDoc(name); d.name = name;
    const e = { id, kind: 'board', name, parent: folder, fav: false, trashed: null, created: nowMs(), updated: nowMs(), opened: nowMs(), count: Object.keys(d.objects).length, text: '', thumb: null };
    await this.kv.put('docs', id, d); await this._put(e); return e;
  }
  async createFolder(name = 'Folder', parent = null) {
    if (parent && !(await this.entry(parent))) parent = null;
    return this._put({ id: uid('f'), kind: 'folder', name: String(name).slice(0, LIMITS.name) || 'Folder', parent, fav: false, trashed: null, created: nowMs(), updated: nowMs() });
  }
  async rename(id, name) { const e = await this.entry(id); if (!e) return null; name = String(name).trim().slice(0, LIMITS.name) || e.name; e.name = name; e.updated = nowMs(); await this._put(e);
    if (e.kind === 'board') { const d = await this.kv.get('docs', id); if (d) { d.name = name; await this.kv.put('docs', id, d); } } return e; }
  async favourite(id, on) { const e = await this.entry(id); if (!e) return; e.fav = on ?? !e.fav; await this._put(e); return e; }
  async descendants(id, all = null) {
    all = all || await this.entries(); const out = [], seen = new Set([id]); let frontier = [id];
    while (frontier.length) { const next = []; for (const e of all) if (e.parent && frontier.includes(e.parent) && !seen.has(e.id)) { seen.add(e.id); out.push(e); next.push(e.id); } frontier = next; }
    return out;
  }
  /** move into a folder (null = top level); refuses to move a folder into itself or its own children */
  async move(id, parent) {
    const e = await this.entry(id); if (!e) return null;
    if (parent) { const p = await this.entry(parent); if (!p || p.kind !== 'folder' || p.trashed) return null; if (parent === id || (await this.descendants(id)).some(d => d.id === parent)) return null; }
    e.parent = parent || null; e.updated = nowMs(); return this._put(e);
  }
  /** trash a board or a folder (and what is inside it) */
  async trash(id) {
    const e = await this.entry(id); if (!e) return; const t = nowMs();
    for (const x of [e, ...(e.kind === 'folder' ? await this.descendants(id) : [])]) { x.trashed = t; await this.kv.put('meta', x.id, x); }
  }
  async restore(id) {
    const e = await this.entry(id); if (!e) return;
    const p = e.parent && await this.entry(e.parent); if (e.parent && (!p || p.trashed)) e.parent = null; // parent gone: back to top level
    for (const x of [e, ...(e.kind === 'folder' ? await this.descendants(id) : [])]) { x.trashed = null; await this.kv.put('meta', x.id, x); }
  }
  async purge(id) {
    const e = await this.entry(id); if (!e) return;
    for (const x of [e, ...(e.kind === 'folder' ? await this.descendants(id) : [])]) { await this.kv.del('meta', x.id); await this.kv.del('docs', x.id); await this.kv.del('drafts', x.id); }
    await this.gcAssets();
  }
  async emptyTrash() { for (const e of (await this.entries()).filter(e => e.trashed)) await this.purge(e.id); }
  /** remove images no board refers to any more (also from the trash: purged boards are gone) */
  async gcAssets() {
    const used = new Set();
    for (const [, d] of await this.kv.all('docs')) for (const o of Object.values(d.objects || {})) if (o.type === 'image' && o.asset) used.add(o.asset);
    for (const [, d] of await this.kv.all('drafts')) for (const o of Object.values(d.doc?.objects || {})) if (o.type === 'image' && o.asset) used.add(o.asset);
    let n = 0; for (const [h] of await this.kv.all('assets')) if (!used.has(h)) { await this.kv.del('assets', h); n++; } return n;
  }
  async duplicate(id) {
    const e = await this.entry(id); if (!e) return null;
    if (e.kind === 'folder') {
      const map = new Map(), copyF = async (src, parent) => { const f = await this.createFolder(src.name + (parent === src.parent ? ' copy' : ''), parent); map.set(src.id, f.id); return f; };
      const root = await copyF(e, e.parent); const kids = await this.descendants(id, (await this.entries()).filter(x => !x.trashed));
      for (const k of kids) { const par = map.get(k.parent); if (k.kind === 'folder') await copyF(k, par); else await this.duplicate_board(k, par); }
      return root;
    }
    return this.duplicate_board(e, e.parent, ' copy');
  }
  async duplicate_board(e, parent, suffix = '') {
    const d = await this.loadDoc(e.id, { quiet: true }); const n = await this.createBoard({ name: e.name + suffix, folder: parent, doc: d.doc });
    n.text = e.text; n.thumb = e.thumb; n.count = e.count; await this._put(n); return n; // images are shared by hash: no copy of the bytes
  }

  /* ----- listing ----- */
  /** view: 'library' (a folder level), 'recent', 'fav', 'trash'; q searches names and text everywhere */
  async list({ view = 'library', folder = null, q = '' } = {}) {
    const all = await this.entries(), live = all.filter(e => !e.trashed);
    let rows;
    if (q.trim()) { const s = q.trim().toLowerCase(); rows = live.filter(e => (e.name + '\n' + (e.text || '')).toLowerCase().includes(s)); }
    else if (view === 'trash') rows = all.filter(e => e.trashed && !(e.parent && all.find(p => p.id === e.parent && p.trashed)));
    else if (view === 'fav') rows = live.filter(e => e.fav);
    else if (view === 'recent') rows = live.filter(e => e.kind === 'board').sort((a, b) => (b.opened || 0) - (a.opened || 0)).slice(0, 40);
    else rows = live.filter(e => (e.parent || null) === (folder || null));
    if (view === 'recent' && !q.trim()) return rows;
    return rows.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'folder' ? -1 : 1) || (b.updated || 0) - (a.updated || 0));
  }
  async path(folder) { const all = await this.entries(), out = []; let c = folder, n = 0; while (c && n++ < 100) { const e = all.find(x => x.id === c); if (!e) break; out.unshift(e); c = e.parent; } return out; }

  /* ----- documents, autosave and recovery ----- */
  /** returns {doc, recovered}. A draft newer than the saved document is a crash that lost the last autosave: it wins. */
  async loadDoc(id, { quiet = false } = {}) {
    const e = await this.entry(id); if (!e || e.kind !== 'board') return null;
    let doc = await this.kv.get('docs', id), recovered = false; const dr = await this.kv.get('drafts', id);
    if (dr && dr.t > (e.updated || 0)) { try { doc = validateDoc(dr.doc).doc; recovered = true; } catch { /* keep saved */ } }
    if (!doc) return null;
    doc = validateDoc(doc).doc;
    if (!quiet) { e.opened = nowMs(); await this.kv.put('meta', id, e); }
    return { doc, recovered, entry: e };
  }
  /** cheap and frequent: the newest state, so a crash loses almost nothing */
  async writeDraft(id, doc) { try { await this.kv.put('drafts', id, { t: nowMs(), doc }); return true; } catch (e) { return false; } }
  /** full save: document, metadata, thumbnail; clears the draft. Returns {ok} or {ok:false, reason:'quota'|'missing'} */
  async saveDoc(id, doc, thumb) {
    const e = await this.entry(id); if (!e) return { ok: false, reason: 'missing' };
    try {
      await this.kv.put('docs', id, doc);
      e.name = doc.name; e.updated = nowMs(); e.count = Object.keys(doc.objects).length;
      e.text = Object.values(doc.objects).map(o => o.type === 'text' || o.type === 'sticky' ? o.text : o.type === 'frame' ? o.title : '').filter(Boolean).join('\n').slice(0, 4000);
      if (thumb) e.thumb = thumb;
      await this.kv.put('meta', id, e); await this.kv.del('drafts', id);
      return { ok: true, entry: e };
    } catch (err) { return { ok: false, reason: err && /quota/i.test(err.name + err.message) ? 'quota' : 'error', error: err }; }
  }

  /* ----- assets ----- */
  /** store image bytes; returns the content hash (the same bytes are stored once, however many boards use them) */
  async putAsset(bytes, name) {
    const mime = sniff(bytes); if (!mime) throw new ArchiveError('This is not a supported image. Use PNG, JPEG, WebP, GIF or AVIF');
    if (bytes.length > QUOTA.asset) throw new ArchiveError('This image is too large (limit ' + Math.round(QUOTA.asset / 1048576) + ' MB)', 'quota');
    const hash = await sha256(bytes);
    if (!(await this.kv.get('assets', hash))) await this.kv.put('assets', hash, { mime, bytes, size: bytes.length, ...(name ? { name: String(name).slice(0, 120) } : {}) });
    return hash;
  }
  async getAsset(hash) { return this.kv.get('assets', hash); }

  /* ----- export and import ----- */
  async exportBoards(ids, openDocs = new Map()) {
    const live = (await this.entries()).filter(e => !e.trashed);
    const boards = [], folders = new Map(), assets = new Map(), picked = new Map();
    const select = e => (e.kind === 'folder' ? folders : picked).set(e.id, e);
    for (const id of ids) {
      const e = live.find(x => x.id === id); if (!e) continue; select(e);
      if (e.kind === 'folder') for (const d of await this.descendants(id, live)) select(d);
    }
    for (const e of picked.values()) {
      const doc = openDocs.get(e.id) || (await this.loadDoc(e.id, { quiet: true }))?.doc;
      if (!doc) continue;
      boards.push({ id: e.id, name: doc.name, folder: folders.has(e.parent) ? e.parent : null, doc });
      for (const h of new Board(doc).assetIds()) if (!assets.has(h)) { const a = await this.getAsset(h); if (a) assets.set(h, a); }
    }
    return buildArchive({ boards, folders: [...folders.values()], assets });
  }
  /** import a validated archive result (from readArchive). Always creates new ids, so nothing is overwritten. */
  async importArchive(r, { folder = null } = {}) {
    const fmap = new Map(), made = [];
    for (const f of r.folders) { const e = await this.createFolder(f.name, null); fmap.set(f.id, e); }
    for (const f of r.folders) { if (f.parent && fmap.has(f.parent)) { const e = fmap.get(f.id); e.parent = fmap.get(f.parent).id; await this._put(e); } else { const e = fmap.get(f.id); e.parent = folder; await this._put(e); } }
    for (const [h, a] of r.assets) if (!(await this.kv.get('assets', h))) await this.kv.put('assets', h, { mime: a.mime, bytes: a.bytes, size: a.bytes.length, ...(a.name ? { name: a.name } : {}) });
    for (const b of r.boards) {
      const parent = b.folder && fmap.has(b.folder) ? fmap.get(b.folder).id : folder;
      const e = await this.createBoard({ name: b.name, folder: parent, doc: b.doc });
      e.text = new Board(b.doc).searchText(); await this._put(e); made.push(e);
    }
    return made;
  }
  async importText(text, opts) { return this.importArchive(await readArchive(text, { size: text.length }), opts); }

  /* ----- prefs ----- */
  async pref(k, v) { if (v === undefined) return this.kv.get('prefs', k); await this.kv.put('prefs', k, v); return v; }
}
