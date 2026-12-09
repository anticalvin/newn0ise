// The link between a source asset (made in 3D) and its uses (Core entities, Studio layers).
// The source lives in the existing cross-page store (src/handoff.js, IndexedDB "n0ise-handoff") under the key "asset:<id>", read with peek() so it stays.
// A record is {format:'n0ise.asset-source', id, rev, name, kind, params, snapshot, notes, at}. The snapshot is an ordinary `studio-mesh` asset (the format Studio
// already takes from 3D): mesh + material. Every use keeps its own copy of that snapshot plus {id, rev, pinned}, so a use never depends on the source to render.
import { put, peek } from '../handoff.js';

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
export async function list() {
  try {
    const db = await new Promise((res, rej) => { const q = indexedDB.open('n0ise-handoff', 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    const keys = await new Promise((res, rej) => { const r = db.transaction('h').objectStore('h').getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const out = []; for (const k of keys) if (String(k).startsWith('asset:')) { const r = await read(String(k).slice(6)); if (r) out.push({ id: r.id, name: r.name, rev: r.rev, kind: r.kind, at: r.at }); }
    return out.sort((a, b) => b.at - a.at);
  } catch (e) { return []; }
}
/** Write a new revision of a source. rev goes up by one every time; the id never changes. */
export async function publish({ id, name, kind, params, snapshot, notes }) {
  if (!ID.test(id)) throw new Error('An asset id is lowercase letters, digits and dashes, 3 to 41 characters.');
  const prev = await read(id), rev = (prev ? prev.rev : 0) + 1;
  const rec = { format: FORMAT, id, rev, name: String(name || id).slice(0, 80), kind, params, snapshot, notes: notes || NOTES[kind] || [], at: Date.now() };
  await put(new Blob([JSON.stringify(rec)], { type: 'application/json' }), { from: '3d', id, rev }, key(id));
  const c = bc(); if (c) { c.postMessage({ id, rev }); c.close(); }
  return rec;
}
export function onPublish(fn) { const c = bc(); if (!c) return () => { }; c.onmessage = e => fn(e.data); return () => c.close(); }

/** A use's link, taken from a record. `pinned` is the use's own choice. */
export const linkOf = (rec, extra = {}) => ({ id: rec.id, rev: rec.rev, name: rec.name, kind: rec.kind, mesh: rec.snapshot.mesh.id, notes: rec.notes || [], pinned: false, ...extra });

/** Where does a use stand against its source? state: current | update | pinned | missing.  `use` says what keeps the snapshot ("entity", "layer"). */
export function statusOf(link, source, use = 'copy') {
  if (!link) return { state: 'none' };
  if (!source) return { state: 'missing', rev: link.rev, msg: `The source “${link.name || link.id}” is not in this browser, so this ${use} cannot update. It keeps the snapshot from revision ${link.rev} and still renders. Open the project in the browser where the asset was made, or keep using the snapshot.` };
  if (source.rev > link.rev) return link.pinned ? { state: 'pinned', rev: link.rev, latest: source.rev, msg: `Pinned to revision ${link.rev}. Revision ${source.rev} is available.` } : { state: 'update', rev: link.rev, latest: source.rev, msg: `Update available: revision ${source.rev} (this ${use} has ${link.rev}).` };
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
