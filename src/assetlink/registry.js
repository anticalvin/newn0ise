// The link between a source asset (made in 3D) and its uses (Core entities, Studio layers).
// The source lives in the existing cross-page store (src/handoff.js, IndexedDB "n0ise-handoff") under the key "asset:<id>", read with peek() so it stays.
// A record is {format:'n0ise.asset-source', id, rev, name, kind, params, snapshot, notes, at}. The snapshot is an ordinary `studio-mesh` asset (the format Studio
// already takes from 3D): mesh + material. Every use keeps its own copy of that snapshot plus {id, rev, pinned}, so a use never depends on the source to render.
import { peek } from '../handoff.js';

export const FORMAT = 'n0ise.asset-source';
export const key = id => 'asset:' + id;
export const ID = /^[a-z][a-z0-9-]{2,40}$/;
export const newId = (kind = 'stone-panel') => kind + '-' + Math.random().toString(36).slice(2, 8);
const bc = () => { try { return new BroadcastChannel('n0ise-assets'); } catch (e) { return null; } };

/** What does not travel with the snapshot. Shown next to the link, never hidden. */
export const NOTES = {
  'height-panel': ['The height is baked into the mesh. Core and Studio get the displaced geometry and the stone colour map; the height map itself and any normal or displacement map do not come along, so the height cannot be changed there, only here.'],
};

export async function read(id) {
  try { const rec = await peek(key(id)); if (!rec || !rec.blob) return null; const j = JSON.parse(await rec.blob.text()); return j && j.format === FORMAT && j.id === id ? j : null; } catch (e) { return null; }
}
const store = () => new Promise((res, rej) => { const q = indexedDB.open('n0ise-handoff', 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
/* a short fingerprint of what a revision holds: the same number with different contents is a conflict, not "up to date" */
export function digestOf(snapshot) { const s = JSON.stringify(snapshot ?? null); let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); }
export async function list() {
  try {
    const db = await store();
    const keys = await new Promise((res, rej) => { const r = db.transaction('h').objectStore('h').getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const out = []; for (const k of keys) if (String(k).startsWith('asset:')) { const r = await read(String(k).slice(6)); if (r) out.push({ id: r.id, name: r.name, rev: r.rev, kind: r.kind, at: r.at }); }
    return out.sort((a, b) => b.at - a.at);
  } catch (e) { return []; }
}
/** Write a new revision of a source. rev goes up by one every time; the id never changes. */
export async function publish({ id, name, kind, params, snapshot, notes, expect }) {
  if (!ID.test(id)) throw new Error('An asset id is lowercase letters, digits and dashes, 3 to 41 characters.');
  /* the revision is claimed inside one read-and-write transaction, so two tabs can never both write the same number. `expect` is the revision the writer started
     from: if someone else has published since, this one is told so instead of replacing their work */
  const db = await store(), digest = digestOf(snapshot); let rec = null;
  try { await new Promise((res, rej) => { const tx = db.transaction('h', 'readwrite'), st = tx.objectStore('h'), head = st.get('rev:' + id), old = st.get(key(id)); let fail = null;
      old.onsuccess = () => { const last = Math.max(+head.result?.meta?.rev || 0, +old.result?.meta?.rev || 0); if (expect != null && last > expect) { fail = Object.assign(new Error(`“${name || id}” was changed in another tab (it is at revision ${last}, this one started from ${expect}). Reload it, or publish as a new asset.`), { code: 'assetlink.conflict', latest: last }); tx.abort(); return; }
        rec = { format: FORMAT, id, rev: Math.max(last, +expect || 0) + 1, digest, name: String(name || id).slice(0, 80), kind, params, snapshot, notes: notes || NOTES[kind] || [], at: Date.now() };
        st.put({ blob: new Blob([JSON.stringify(rec)], { type: 'application/json' }), meta: { from: '3d', id, rev: rec.rev, digest }, t: rec.at }, key(id)); st.put({ blob: null, meta: { id, rev: rec.rev }, t: rec.at }, 'rev:' + id); };
      tx.oncomplete = res; tx.onabort = tx.onerror = () => rej(fail || tx.error || new Error('This browser could not store the asset.')); }); } finally { db.close(); }
  const rev = rec.rev;
  const c = bc(); if (c) { c.postMessage({ id, rev }); c.close(); }
  return rec;
}
export function onPublish(fn) { const c = bc(); if (!c) return () => { }; c.onmessage = e => fn(e.data); return () => c.close(); }

/** A use's link, taken from a record. `pinned` is the use's own choice. */
export const linkOf = (rec, extra = {}) => ({ id: rec.id, rev: rec.rev, name: rec.name, kind: rec.kind, mesh: rec.snapshot.mesh.id, ...(rec.digest ? { digest: rec.digest } : {}), notes: rec.notes || [], pinned: false, ...extra });

/** Where does a use stand against its source? state: current | update | pinned | missing.  `use` says what keeps the snapshot ("entity", "layer"). */
export function statusOf(link, source, use = 'copy') {
  if (!link) return { state: 'none' };
  if (!source) return { state: 'missing', rev: link.rev, msg: `The source “${link.name || link.id}” is not in this browser, so this ${use} cannot update. It keeps the snapshot from revision ${link.rev} and still renders. Open the project in the browser where the asset was made, or keep using the snapshot.` };
  if (source.rev > link.rev) return link.pinned ? { state: 'pinned', rev: link.rev, latest: source.rev, msg: `Pinned to revision ${link.rev}. Revision ${source.rev} is available.` } : { state: 'update', rev: link.rev, latest: source.rev, msg: `Update available: revision ${source.rev} (this ${use} has ${link.rev}).` };
  if (source.rev < link.rev) return { state: 'older', rev: link.rev, latest: source.rev, msg: `This ${use} has revision ${link.rev}, but the source in this browser is older (revision ${source.rev}). The ${use} keeps its newer copy. Open the source where it was last changed to update from it.` };
  if (link.digest && source.digest && link.digest !== source.digest) return { state: 'conflict', rev: link.rev, latest: source.rev, msg: `Two different things are both called revision ${link.rev}: this ${use} and the source were changed in separate places. The ${use} keeps its own copy. Refresh to take the source's version instead.` };
  return { state: link.pinned ? 'pinned' : 'current', rev: link.rev, latest: source.rev, msg: link.pinned ? `Pinned to revision ${link.rev}.` : `Up to date (revision ${link.rev}).` };
}

/** Everything Core needs from a snapshot: typed arrays + material, no three. */
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function decodeSnapshot(a) {
  const m = a.mesh, pos = new Float32Array(unb64(m.positions).buffer), nor = Int8Array.from(unb64(m.normals), b => (b << 24) >> 24), idx = m.indexType === 'u32' ? new Uint32Array(unb64(m.indices).buffer) : new Uint16Array(unb64(m.indices).buffer), uv = m.uvs ? new Float32Array(unb64(m.uvs).buffer) : null;
  return { pos, nor, idx, uv, material: a.material || {}, vertexCount: m.vertexCount, triangleCount: m.triangleCount };
}
export function encodeSnapshot({ pos, nor, uv, idx, name, material, id }) {
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const vc = pos.length / 3, u32 = vc > 65535, ia = u32 ? Uint32Array.from(idx) : Uint16Array.from(idx), n8 = new Int8Array(nor.length);
  for (let i = 0; i < nor.length; i++) n8[i] = Math.round(nor[i] * 127);
  let h = 2166136261; for (let i = 0; i < pos.length; i += Math.max(1, pos.length / 512 | 0)) h = Math.imul(h ^ (pos[i] * 1000 | 0), 16777619);
  return { format: 'studio-mesh', version: 1, source: { name }, mesh: { id: 'm' + vc + '-' + idx.length / 3 + '-' + (h >>> 0).toString(36), vertexCount: vc, triangleCount: idx.length / 3, indexType: u32 ? 'u32' : 'u16', positions: b64(new Uint8Array(Float32Array.from(pos).buffer)), normals: b64(new Uint8Array(n8.buffer)), indices: b64(new Uint8Array(ia.buffer)), ...(uv ? { uvs: b64(new Uint8Array(Float32Array.from(uv).buffer)) } : {}) }, material, transform: { rotation: [0, 0, 0] }, camera: { azimuth: 22, elevation: 12, zoom: 1 } };
}
