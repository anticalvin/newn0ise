// IndexedDB backend for the Board library (same four-method shape as MemoryKV in store.js).
import { STORES } from './store.js';
const NAME = 'n0ise-board', VERSION = 1;
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const q = indexedDB.open(NAME, VERSION);
    q.onupgradeneeded = () => { const db = q.result; for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s); };
    q.onsuccess = () => { const db = q.result; db.onversionchange = () => { db.close(); dbp = null; }; res(db); };
    q.onerror = () => { dbp = null; rej(q.error); };
    q.onblocked = () => { dbp = null; rej(new Error('Another tab is using an older version of Board. Close it and reload')); };
  });
  return dbp;
}
const run = async (st, mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(st, mode); let out;
    tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Aborted'));
    out = fn(tx.objectStore(st));
  }).then(async v => (v && typeof v === 'object' && 'result' in v && 'readyState' in v ? v.result : v));
};
export class IDBKV {
  async get(st, k) { const db = await open(); return new Promise((res, rej) => { const r = db.transaction(st).objectStore(st).get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async put(st, k, v) { await run(st, 'readwrite', s => { s.put(v, k); }); }
  async del(st, k) { await run(st, 'readwrite', s => { s.delete(k); }); }
  async all(st) {
    const db = await open();
    return new Promise((res, rej) => { const out = [], r = db.transaction(st).objectStore(st).openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); }; r.onerror = () => rej(r.error); });
  }
}
