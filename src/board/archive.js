// .n0board: one versioned JSON file holding one or more boards and every image they use (embedded, deduplicated by SHA-256).
//   { format:'n0board', version:1, app:'n0ise', created, boards:[{id,name,folder?,doc}], folders:[{id,name,parent}], assets:{<sha256>:{mime,size,name?,data:<base64>}} }
// Reading is defensive: size caps before parsing, strict ids and mime types, magic-byte check, hash check, and the document validator
// from doc.js. Nothing in the file is ever used as a path or a key outside this object.
import { validateDoc, FORMAT_VERSION } from './doc.js';

export const ARCHIVE_VERSION = 1;
export const EXT = '.n0board';
export const QUOTA = { file: 160 * 1024 * 1024, asset: 24 * 1024 * 1024, assets: 1500, boards: 500, folders: 500, total: 400 * 1024 * 1024 };
export const MIMES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
const HASH = /^[a-f0-9]{16,80}$/;
const ID = /^[A-Za-z0-9_-]{1,40}$/;

export class ArchiveError extends Error { constructor(msg, code = 'invalid') { super(msg); this.code = code; } }

/* ---------- bytes helpers (work in browsers and node 20+) ---------- */
export async function sha256(bytes) {
  const d = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export function toBase64(bytes) {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
}
export function fromBase64(b64) {
  if (typeof b64 !== 'string' || b64.length > Math.ceil(QUOTA.asset * 4 / 3) + 8 || !/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) throw new ArchiveError('An embedded image is not valid base64');
  const s = atob(b64), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
/** the real type of an image from its first bytes (null for anything else, SVG included) */
export function sniff(b) {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && String.fromCharCode(b[8], b[9], b[10], b[11]).startsWith('avif')) return 'image/avif';
  return null;
}

/* ---------- export ---------- */
/** boards: [{id,name,folder?,doc}], assets: Map<hash,{mime,bytes:Uint8Array,name?}> (only the referenced ones are written) */
export async function buildArchive({ boards, folders = [], assets = new Map() }) {
  if (!boards.length) throw new ArchiveError('Nothing to export');
  const used = new Set();
  for (const b of boards) for (const o of Object.values(b.doc.objects)) if (o.type === 'image' && o.asset) used.add(o.asset);
  const out = {}; let total = 0;
  for (const h of used) {
    const a = assets.get(h); if (!a) continue; // a missing image stays a placeholder on import
    total += a.bytes.length; if (total > QUOTA.total) throw new ArchiveError('This is too large to export in one file. Export fewer boards', 'quota');
    out[h] = { mime: a.mime, size: a.bytes.length, ...(a.name ? { name: String(a.name).slice(0, 120) } : {}), data: toBase64(a.bytes) };
  }
  return {
    format: 'n0board', version: ARCHIVE_VERSION, app: 'n0ise', created: new Date().toISOString(),
    folders: folders.map(f => ({ id: f.id, name: f.name, parent: f.parent || null })),
    boards: boards.map(b => ({ id: b.id, name: b.name, ...(b.folder ? { folder: b.folder } : {}), doc: b.doc })),
    assets: out,
  };
}
export const archiveToBlob = a => new Blob([JSON.stringify(a)], { type: 'application/json' });
export const fileName = name => (String(name || 'board').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'board') + EXT;

/* ---------- import ---------- */
export const ARCHIVE_MIGRATIONS = {}; // archive-level steps, keyed by the version they upgrade from (none yet: version 1 is the first)
/**
 * Parse and validate untrusted text. Returns {boards, folders, assets: Map<hash,{mime,bytes}>, warnings}.
 * Throws ArchiveError with a message that says what is wrong and what to do.
 */
export async function readArchive(text, { size = text.length } = {}) {
  if (size > QUOTA.file) throw new ArchiveError('This file is too large to open (limit ' + Math.round(QUOTA.file / 1048576) + ' MB)', 'quota');
  let a;
  try { a = JSON.parse(text); } catch { throw new ArchiveError('This is not a n0ise board file. Choose a file ending in ' + EXT); }
  if (!a || typeof a !== 'object' || Array.isArray(a) || a.format !== 'n0board') throw new ArchiveError('This is not a n0ise board file. Choose a file ending in ' + EXT);
  const version = Number.isInteger(a.version) ? a.version : -1;
  if (version > ARCHIVE_VERSION) throw new ArchiveError('This file was made with a newer n0ise. Update the app and try again', 'newer');
  if (version < 1) throw new ArchiveError('This file has no valid version');
  for (let v = version; v < ARCHIVE_VERSION; v++) a = ARCHIVE_MIGRATIONS[v](a);
  const warnings = [];
  if (!Array.isArray(a.boards) || !a.boards.length) throw new ArchiveError('This file has no boards');
  if (a.boards.length > QUOTA.boards) throw new ArchiveError('This file has too many boards (limit ' + QUOTA.boards + ')', 'quota');
  const rawAssets = a.assets && typeof a.assets === 'object' && !Array.isArray(a.assets) ? a.assets : {};
  const keys = Object.keys(rawAssets);
  if (keys.length > QUOTA.assets) throw new ArchiveError('This file has too many images (limit ' + QUOTA.assets + ')', 'quota');
  const assets = new Map(); let total = 0;
  for (const h of keys) {
    const r = rawAssets[h];
    if (!HASH.test(h) || !r || typeof r !== 'object') { warnings.push('Skipped an image with a bad id'); continue; }
    let bytes;
    try { bytes = fromBase64(r.data); } catch (e) { warnings.push('Skipped an unreadable image'); continue; }
    total += bytes.length;
    if (bytes.length > QUOTA.asset) { warnings.push('Skipped an image over ' + Math.round(QUOTA.asset / 1048576) + ' MB'); continue; }
    if (total > QUOTA.total) throw new ArchiveError('The images in this file are too large to open', 'quota');
    const real = sniff(bytes);
    if (!real) { warnings.push('Skipped a file that is not a supported image'); continue; }
    if ((await sha256(bytes)).slice(0, h.length) !== h) { warnings.push('Skipped an image that did not match its checksum'); continue; }
    assets.set(h, { mime: real, bytes, ...(typeof r.name === 'string' ? { name: r.name.slice(0, 120) } : {}) });
  }
  const folders = [], fid = new Set();
  for (const f of (Array.isArray(a.folders) ? a.folders : []).slice(0, QUOTA.folders)) {
    if (!f || !ID.test(String(f.id)) || f.id === '__proto__' || fid.has(f.id)) continue;
    fid.add(f.id); folders.push({ id: f.id, name: String(f.name || 'Folder').slice(0, 120), parent: f.parent && ID.test(String(f.parent)) ? f.parent : null });
  }
  for (const f of folders) if (f.parent && !fid.has(f.parent)) f.parent = null;
  for (const f of folders) { let p = f.parent, n = 0; while (p && n++ < 1000) { if (p === f.id) { f.parent = null; break; } p = folders.find(x => x.id === p)?.parent; } }
  const boards = [];
  for (const b of a.boards) {
    if (!b || typeof b !== 'object') { warnings.push('Skipped a board that could not be read'); continue; }
    let v;
    try { v = validateDoc(b.doc); } catch (e) { warnings.push('Skipped a board: ' + e.message); continue; }
    for (const w of v.warnings) warnings.push((v.doc.name || 'Board') + ': ' + w);
    const doc = v.doc;
    let missing = 0;
    for (const o of Object.values(doc.objects)) if (o.type === 'image' && !(assets.has(o.asset))) missing++;
    if (missing) warnings.push((doc.name || 'Board') + ': ' + missing + ' image' + (missing > 1 ? 's' : '') + ' missing from the file');
    boards.push({ id: ID.test(String(b.id)) ? b.id : null, name: String(b.name || doc.name || 'Untitled').slice(0, 120), folder: b.folder && fid.has(b.folder) ? b.folder : null, doc });
  }
  if (!boards.length) throw new ArchiveError('No board in this file could be opened');
  return { boards, folders, assets, warnings, version };
}
export { FORMAT_VERSION };
