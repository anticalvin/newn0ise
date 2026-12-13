// Content-addressed binary storage for project assets (imported models, later textures and audio).
// Backend: the origin private file system (OPFS) where the browser has it, IndexedDB everywhere else, or when an OPFS write fails (Safari's main-thread writer is the usual cause).
// Blobs are named by their SHA-256, so the same model imported twice is stored once, a save never rewrites a model that did not change, and a folder project can reuse the names.
// Records in IndexedDB keep only {meta, hash}; old records that still hold bytes are moved over by migrate().
import { kvPut, kvGet, kvDel, kvKeys, hashBytes } from './projectstore.js';

const DIR = 'n0ise-core', SUB = 'blobs';
let rootP = null;
const opfs = () => { if (rootP) return rootP; rootP = (async () => { if (!(navigator.storage && navigator.storage.getDirectory)) return null; try { const r = await navigator.storage.getDirectory(), d = await r.getDirectoryHandle(DIR, { create: true }); return await d.getDirectoryHandle(SUB, { create: true }); } catch (e) { return null; } })(); return rootP; };
const okName = h => /^[0-9a-f]{16,128}$/.test(h);

export const Blobs = {
  async backend() { return (await opfs()) ? 'opfs' : 'indexeddb'; },
  // store bytes, return their hash. Falls back to IndexedDB for this blob if OPFS refuses it.
  async put(bytes, hash) {
    const h = hash || await hashBytes(bytes); if (!okName(h)) throw new Error('bad blob hash');
    const d = await opfs();
    if (d) {
      try { const f = await d.getFileHandle(h).then(x => x.getFile()).catch(() => null); if (f && f.size === bytes.length) return h; const fh = await d.getFileHandle(h, { create: true }), w = await fh.createWritable(); await w.write(bytes); await w.close(); return h; }
      catch (e) { /* fall through to IndexedDB */ }
    }
    await kvPut('blob:' + h, bytes); return h;
  },
  async get(hash) {
    if (!okName(hash)) return null; const d = await opfs();
    if (d) { try { const f = await (await d.getFileHandle(hash)).getFile(); return new Uint8Array(await f.arrayBuffer()); } catch (e) { /* not in OPFS */ } }
    const v = await kvGet('blob:' + hash); return v ? (v instanceof Uint8Array ? v : new Uint8Array(v)) : null;
  },
  async has(hash) { if (!okName(hash)) return false; const d = await opfs(); if (d) { try { await d.getFileHandle(hash); return true; } catch (e) { /* no */ } } return (await kvGet('blob:' + hash)) != null; },
  async del(hash) { if (!okName(hash)) return; const d = await opfs(); if (d) { try { await d.removeEntry(hash); } catch (e) { /* none */ } } await kvDel('blob:' + hash).catch(() => { }); },
  async list() { const out = new Set(), d = await opfs(); if (d) { try { for await (const [n] of d.entries()) out.add(n); } catch (e) { /* ignore */ } } for (const k of await kvKeys()) if (String(k).startsWith('blob:')) out.add(String(k).slice(5)); return [...out]; },
  // delete blobs that no stored asset record points at
  async prune() { const keep = new Set(); for (const k of (await kvKeys()).filter(k => String(k).startsWith('asset:'))) { const r = await kvGet(k); if (r && r.hash) keep.add(r.hash); } let n = 0; for (const h of await this.list()) if (!keep.has(h)) { await this.del(h); n++; } return n; },
  async usage() { try { const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null, persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false; return { used: e ? e.usage : null, quota: e ? e.quota : null, persisted }; } catch (x) { return { used: null, quota: null, persisted: false }; } },
};

// the asset record in IndexedDB: {meta, hash}. putAsset writes the blob first, so a crash never leaves a record without its bytes.
export async function putAsset(id, meta, bytes) { const hash = await Blobs.put(bytes); await kvPut('asset:' + id, { meta, hash }); return hash; }
// read a record of either shape. Old records ({meta, bytes}) are moved to the blob store the first time they are read.
export async function readAsset(rec) {
  if (!rec) return null; if (rec.bytes) return { meta: rec.meta, bytes: rec.bytes instanceof Uint8Array ? rec.bytes : new Uint8Array(rec.bytes), legacy: true };
  const bytes = await Blobs.get(rec.hash); return bytes ? { meta: rec.meta, bytes } : null;
}
export async function migrateAssets() { let n = 0; for (const k of (await kvKeys()).filter(k => String(k).startsWith('asset:'))) { const r = await kvGet(k); if (r && r.bytes) { await putAsset(k.slice(6), r.meta, r.bytes instanceof Uint8Array ? r.bytes : new Uint8Array(r.bytes)); n++; } } return n; }
