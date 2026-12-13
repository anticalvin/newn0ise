// Folder projects: a project as a real directory (Chromium's File System Access API; OPFS directories work the same way, which is what the tests use).
// The layout is exactly an unzipped .n0project (project.n0project.json, scenes/, assets/<hash>.glb, assets/index.json, saves/, thumb.jpg), so a folder and a zip are two views of one format
// and a folder can live in git or a sync service. Assets are content-addressed, so a save writes only what changed.
export const folderSupported = () => typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
const MAX_BYTES = 512 * 1048576;

async function dirFor(root, parts, create) { let d = root; for (const p of parts) d = await d.getDirectoryHandle(p, { create }); return d; }
const safe = path => { const parts = String(path).split('/'); if (!parts.length || parts.some(p => !p || p === '.' || p === '..' || /[\\:*?"<>|]/.test(p))) throw new Error('Unsafe file path in project: ' + path); return parts; };

async function writeOne(root, path, bytes) {
  const parts = safe(path), name = parts.pop(), d = await dirFor(root, parts, true), fh = await d.getFileHandle(name, { create: true }), w = await fh.createWritable();
  try { await w.write(bytes); } finally { await w.close(); }
}
// entries: [path, bytes]. Files under assets/ named by hash are skipped when a file of the same size is already there.
export async function writeFolder(root, entries, opt = {}) {
  let written = 0, skipped = 0, bytes = 0; const total = entries.length;
  for (let i = 0; i < entries.length; i++) {
    const [path, data] = entries[i]; const hashed = /^assets\/[0-9a-f]{16,128}\.[a-z0-9]+$/.test(path);
    if (hashed) { try { const parts = safe(path), name = parts.pop(), d = await dirFor(root, parts, false), f = await (await d.getFileHandle(name)).getFile(); if (f.size === data.length) { skipped++; continue; } } catch (e) { /* not there yet */ } }
    await writeOne(root, path, data); written++; bytes += data.length; if (opt.onProgress) opt.onProgress((i + 1) / total, path);
  }
  return { written, skipped, bytes };
}
// remove assets/<hash> files that the new index no longer lists (only ever inside assets/, only hash-named files)
export async function pruneAssets(root, keep) {
  let n = 0; try { const d = await root.getDirectoryHandle('assets'); const names = []; for await (const [name, h] of d.entries()) if (h.kind === 'file' && /^[0-9a-f]{16,128}\.[a-z0-9]+$/.test(name)) names.push(name); for (const name of names) if (!keep.has('assets/' + name)) { await d.removeEntry(name); n++; } } catch (e) { /* no assets folder */ }
  return n;
}
// every file under the folder as {path: bytes}
export async function readFolder(root) {
  const out = {}; let total = 0;
  const walk = async (dir, prefix) => { for await (const [name, h] of dir.entries()) { if (name.startsWith('.')) continue; if (h.kind === 'directory') await walk(h, prefix + name + '/'); else { const f = await h.getFile(); total += f.size; if (total > MAX_BYTES) throw new Error('That folder is over 512 MB. It is too large to open in a browser.'); out[prefix + name] = new Uint8Array(await f.arrayBuffer()); } } };
  await walk(root, '');
  if (!out['project.n0project.json']) throw new Error('That folder is not an n0ise project: it has no project.n0project.json. Pick the folder that holds it.');
  return out;
}
// the permission a stored handle needs before use. Must be called from a click when it has to ask.
export async function ensurePermission(handle, mode = 'readwrite') {
  if (!handle) return false; if (!handle.queryPermission) return true;
  if ((await handle.queryPermission({ mode })) === 'granted') return true;
  return (await handle.requestPermission({ mode })) === 'granted';
}
