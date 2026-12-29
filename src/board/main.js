// Board app: the library (recents, folders, favourites, search, trash) and the canvas editor chrome. Phone first.
import { Library, MemoryKV } from './store.js';
import { IDBKV } from './idb.js';
import { Board, uid } from './doc.js';
import { buildDemo } from './demo.js';
import { View, COLORS, STICKY } from './view.js';
import { drawBoard, fitCamera, contentBox, measureText, FONT } from './render.js';
import { createAlive, livesIn } from './alive.js';
import { readArchive, archiveToBlob, fileName, ArchiveError, QUOTA } from './archive.js';

const $ = id => document.getElementById(id);
const IC = {
  folder: '<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H10l2 2.5h7.5A1.5 1.5 0 0 1 21 10v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
  board: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M8 12h8M12 8v8" opacity=".5"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  pen: '<path d="m4 20 1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>',
  move: '<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  export: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
  restore: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/>',
  fit: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>',
  grid: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  group: '<rect x="3.5" y="3.5" width="9" height="9" rx="1.5"/><rect x="11.5" y="11.5" width="9" height="9" rx="1.5"/>',
  ungroup: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  front: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 14V6a2 2 0 0 1 2-2h8" />',
  back: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M20 10v8a2 2 0 0 1-2 2h-8"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="2.5"/>', ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>', line: '<path d="M5 19 19 5"/>', arrow: '<path d="M5 19 19 5M10 5h9v9"/>',
  triangle: '<path d="M12 5 20 19H4z"/>', diamond: '<path d="M12 3.5 20.5 12 12 20.5 3.5 12z"/>', frame: '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>', sticky: '<path d="M5 4h14v10l-5 6H5z"/><path d="M14 20v-6h5"/>', text: '<path d="M5 6V4.5h14V6M12 4.5V20M9 20h6"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', hl: '<path d="m9 11 4 4M4 20l4-1 9-9-3-3-9 9zM14 7l3 3"/>', select: '<path d="m5 3 14 8-6 2-2 6z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', layers: '<path d="m12 3 9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', align: '<path d="M4 4v16M8 7h12M8 12h8M8 17h10"/>', paste: '<rect x="6" y="5" width="12" height="16" rx="2.5"/><path d="M9 5V3.5h6V5"/>', swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', snap: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3"/>', draw: '<path d="M4 17c3-9 5-9 7-3s4 6 9-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" ${cls ? `class="${cls}"` : ''} aria-hidden="true">${IC[n] || ''}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hap = () => { try { navigator.vibrate && navigator.vibrate(8); } catch { /* not supported */ } };

/* ---------- storage ---------- */
let lib, persistent = true;
async function boot() {
  try { if (!window.indexedDB) throw new Error('no idb'); const kv = new IDBKV(); await kv.all('meta'); lib = new Library(kv); }
  catch (e) { lib = new Library(new MemoryKV()); persistent = false; }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* optional */ }
  if (!persistent) toast('Storage is off in this browser, so boards are lost when you close the tab. Export to keep them', { kind: 'error', ms: 7000 });
  wireLibrary(); wireEditor();
  addEventListener('hashchange', route); await route();
  handoff();
}

/* ---------- toasts and sheets ---------- */
function toast(msg, o = {}) {
  const t = document.createElement('div'); t.className = 'toast'; t.dataset.kind = o.kind || 'info'; t.setAttribute('role', o.kind === 'error' ? 'alert' : 'status');
  t.append(document.createTextNode(msg));
  if (o.action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.action.label; b.onclick = () => { o.action.run(); t.remove(); }; t.append(b); }
  const root = $('toasts'); root.append(t); while (root.children.length > 3) root.firstChild.remove();
  setTimeout(() => t.remove(), o.ms || (o.kind === 'error' ? 5200 : 2600));
}
let sheetEl = null;
function closeSheet(cb) {
  if (!sheetEl) return; const { s, sc, prev, onClose } = sheetEl; sheetEl = null; s.classList.remove('in'); sc.classList.remove('in');
  setTimeout(() => { s.remove(); sc.remove(); }, 260); if (prev && prev.isConnected) try { prev.focus({ preventScroll: true }); } catch { /* gone */ } onClose?.(); cb && cb();
}
/** open a bottom sheet; body is a function (sheet element) that fills it. Dragging the grab handle down closes it. */
function openSheet(title, fill, onClose) {
  if (sheetEl) closeSheet();
  const root = $('sheetRoot'), sc = document.createElement('div'), s = document.createElement('div'); sc.className = 'scrim'; s.className = 'sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title);
  s.innerHTML = `<div class="grab"></div><h2>${esc(title)}</h2>`; root.append(sc, s); fill(s);
  sheetEl = { s, sc, prev: document.activeElement, onClose }; sc.onclick = () => closeSheet();
  requestAnimationFrame(() => { s.classList.add('in'); sc.classList.add('in'); const f = s.querySelector('input,.it'); f && f.focus({ preventScroll: true }); });
  let y0 = null, dy = 0; // drag down from the handle or the title to dismiss
  s.addEventListener('pointerdown', e => { if (e.target.closest('.grab,h2') ) { y0 = e.clientY; dy = 0; s.setPointerCapture(e.pointerId); s.style.transition = 'none'; } });
  s.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); s.style.translate = `-50% ${dy}px`; });
  const end = () => { if (y0 == null) return; y0 = null; s.style.transition = ''; s.style.translate = ''; if (dy > 70) closeSheet(); };
  s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
  return s;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetEl) { e.preventDefault(); closeSheet(); } });
const items = (s, list) => { for (const it of list) { if (!it) continue; const b = document.createElement('button'); b.type = 'button'; b.className = 'it' + (it.danger ? ' danger' : ''); b.innerHTML = (it.icon ? ic(it.icon) : '') + `<span>${esc(it.label)}</span>` + (it.hint ? `<small>${esc(it.hint)}</small>` : ''); b.onclick = () => { closeSheet(); setTimeout(it.run, 30); }; s.append(b); } };
function promptSheet(title, value, ok, run, note) {
  openSheet(title, s => {
    const f = document.createElement('form'); f.className = 'field'; f.innerHTML = `<input type="text" maxlength="120" value="${esc(value)}" aria-label="${esc(title)}" enterkeyhint="done" autocomplete="off"><div class="row"><button type="button" class="bbtn" data-x>Cancel</button><button class="bbtn on" type="submit">${esc(ok)}</button></div>`;
    f.onsubmit = e => { e.preventDefault(); const v = f.querySelector('input').value.trim(); closeSheet(); run(v); }; f.querySelector('[data-x]').onclick = () => closeSheet();
    if (note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = note; s.append(p); } s.append(f); const i = f.querySelector('input'); setTimeout(() => { i.focus(); i.select(); }, 60);
  });
}
function confirmSheet(title, text, ok, run, danger = true) {
  openSheet(title, s => { const p = document.createElement('p'); p.className = 'note'; p.textContent = text; const r = document.createElement('div'); r.className = 'row field'; r.innerHTML = `<button type="button" class="bbtn" data-x>Cancel</button><button type="button" class="bbtn ${danger ? 'danger' : 'on'}" data-ok>${esc(ok)}</button>`; r.querySelector('[data-x]').onclick = () => closeSheet(); r.querySelector('[data-ok]').onclick = () => { closeSheet(); run(); }; s.append(p, r); });
}

/* ---------- files in and out ---------- */
async function saveBlob(blob, name) {
  const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}
async function exportIds(ids, name) {
  try {
    // Recovery export must work even when every persistence attempt fails.
    // Capture this edit synchronously, before preparing assets or invoking the share sheet.
    const openDocs = new Map();
    if (cur && ids.includes(cur.id)) { closeTextEditor(); openDocs.set(cur.id, cur.board.toJSON()); }
    const a = await lib.exportBoards(ids, openDocs), blob = archiveToBlob(a);
    if (!await saveBlob(blob, fileName(name))) return; // cancelled in the native share sheet
    toast('Exported ' + fileName(name) + ' (' + (blob.size / 1048576 < 0.1 ? Math.max(1, Math.round(blob.size / 1024)) + ' KB' : (blob.size / 1048576).toFixed(1) + ' MB') + ')');
  } catch (e) { toast((e instanceof ArchiveError ? e.message : 'Could not export. Try again, or export fewer boards'), { kind: 'error' }); }
}
async function importFile(file) {
  try {
    if (file.size > QUOTA.file) throw new ArchiveError('This file is too large to open (limit ' + Math.round(QUOTA.file / 1048576) + ' MB)', 'quota');
    const r = await readArchive(await file.text(), { size: file.size }), made = await lib.importArchive(r, { folder: state.view === 'library' ? state.folder : null });
    toast('Imported ' + made.length + ' board' + (made.length > 1 ? 's' : '') + (r.warnings.length ? '. ' + r.warnings.length + ' item' + (r.warnings.length > 1 ? 's' : '') + ' skipped: ' + r.warnings[0] : ''), { ms: r.warnings.length ? 6000 : 2600 });
    if (made.length === 1) location.hash = made[0].id; else { state.view = 'library'; renderLib(); }
  } catch (e) { toast(e instanceof ArchiveError ? e.message : 'Could not open this file. Choose a .n0board file', { kind: 'error' }); }
}

/* ---------- library ---------- */
const state = { view: 'recent', folder: null, q: '' };
const ago = t => { if (!t) return ''; const s = (Date.now() - t) / 1000; if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago'; return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: s > 86400 * 300 ? 'numeric' : undefined }); };
let renderToken = 0;
async function renderLib() {
  const tok = ++renderToken, all = await lib.entries();
  if (tok !== renderToken) return;
  const rows = await lib.list({ view: state.view, folder: state.folder, q: state.q });
  $('lib').dataset.view = state.view;
  for (const b of $('views').children) b.setAttribute('aria-selected', String(b.dataset.view === state.view && !state.q));
  const crumbs = $('crumbs'); crumbs.innerHTML = '';
  if (state.view === 'library' && !state.q && state.folder) {
    const path = await lib.path(state.folder); const mk = (t, id) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { state.folder = id; renderLib(); }; return b; };
    crumbs.append(mk('Library', null)); for (const p of path) { const i = document.createElement('i'); i.textContent = '/'; crumbs.append(i, mk(p.name, p.id)); }
  }
  const grid = $('grid'), empty = $('empty'); grid.innerHTML = '';
  const live = all.filter(e => !e.trashed), anyBoard = live.some(e => e.kind === 'board');
  empty.hidden = rows.length > 0; grid.hidden = rows.length === 0;
  if (!rows.length) {
    const t = state.q ? ['Nothing found', 'No board or text matches “' + esc(state.q) + '”.'] : state.view === 'trash' ? ['Trash is empty', 'Boards you delete wait here until you empty the trash.'] : state.view === 'fav' ? ['No starred boards', 'Star a board from its menu to keep it close.'] : !anyBoard && state.view !== 'library' || (state.view === 'library' && !state.folder && !live.length) ? ['Start a board', 'An infinite canvas for notes, images, shapes and sketches. It saves as you go, on this device.'] : ['This folder is empty', 'Create a board here or move one in from its menu.'];
    empty.innerHTML = `<h2>${t[0]}</h2><p>${t[1]}</p>` + (!state.q && state.view !== 'trash' && state.view !== 'fav' ? '<div class="row"><button class="bbtn on" type="button" data-a="new">New board</button><button class="bbtn" type="button" data-a="import">Import</button></div>' : '');
    empty.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === 'new' ? newBoard() : b.dataset.a === 'demo' ? openDemo() : $('fileBoard').click());
  }
  for (const e of rows) grid.append(card(e, all));
  if (state.view === 'trash' && rows.length) { const b = document.createElement('button'); b.className = 'bbtn danger'; b.type = 'button'; b.textContent = 'Empty trash'; b.style.cssText = 'grid-column:1/-1;justify-self:start'; b.onclick = () => confirmSheet('Empty trash?', 'This deletes ' + rows.length + ' item' + (rows.length > 1 ? 's' : '') + ' for good. It cannot be undone.', 'Delete forever', async () => { await lib.emptyTrash(); renderLib(); }); grid.prepend(b); }
}
function card(e, all) {
  const c = document.createElement('div'); c.className = 'card ' + e.kind; c.setAttribute('role', 'listitem');
  const kids = e.kind === 'folder' ? all.filter(x => x.parent === e.id && !x.trashed).length : 0;
  c.innerHTML = `<button type="button" class="open" style="all:unset;display:flex;flex-direction:column;cursor:pointer;min-width:0;flex:1" aria-label="Open ${esc(e.name)}"><div class="th">${e.thumb ? `<img alt="" src="${e.thumb}" loading="lazy" decoding="async">` : ic(e.kind === 'folder' ? 'folder' : 'board')}</div><div class="meta"><div class="nm">${esc(e.name)}</div><div class="sub">${e.kind === 'folder' ? kids + (kids === 1 ? ' item' : ' items') : (e.count || 0) + (e.count === 1 ? ' object' : ' objects') + ' · ' + ago(e.updated)}</div></div></button>${e.fav ? `<span class="star">${ic('star')}</span>` : ''}<button type="button" class="dots" aria-label="Actions for ${esc(e.name)}" aria-haspopup="dialog">${ic('dots')}</button>`;
  const open = c.querySelector('.open'); open.onfocus = () => c.scrollIntoView({ block: 'nearest' });
  open.onclick = () => { if (c._long) { c._long = false; return; } if (e.trashed) return actions(e); if (e.kind === 'folder') { state.view = 'library'; state.folder = e.id; state.q = ''; $('q').value = ''; renderLib(); } else location.hash = e.id; };
  c.querySelector('.dots').onclick = () => actions(e);
  let t = 0, moved = false; c.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'touch') return; moved = false; t = setTimeout(() => { if (!moved) { c._long = true; hap(); actions(e); } }, 480); }); c.addEventListener('pointermove', () => { moved = true; clearTimeout(t); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => clearTimeout(t));
  return c;
}
function actions(e) {
  openSheet(e.name, s => {
    if (e.trashed) return items(s, [{ icon: 'restore', label: 'Restore', run: async () => { await lib.restore(e.id); renderLib(); toast('Restored ' + e.name); } }, { icon: 'trash', label: 'Delete forever', danger: true, run: () => confirmSheet('Delete forever?', '“' + e.name + '” will be removed from this device. It cannot be undone.', 'Delete forever', async () => { await lib.purge(e.id); renderLib(); }) }]);
    items(s, [
      e.kind === 'board' && { icon: 'board', label: 'Open', run: () => { location.hash = e.id; } },
      { icon: 'pen', label: 'Rename', run: () => promptSheet('Rename', e.name, 'Save', async v => { if (v) { await lib.rename(e.id, v); renderLib(); } }) },
      { icon: 'star', label: e.fav ? 'Remove star' : 'Star', run: async () => { await lib.favourite(e.id); renderLib(); } },
      { icon: 'copy', label: 'Duplicate', run: async () => { await lib.duplicate(e.id); renderLib(); toast('Duplicated'); } },
      { icon: 'move', label: 'Move to…', run: () => moveSheet(e) },
      { icon: 'export', label: 'Export .n0board', run: () => exportIds([e.id], e.name) },
      { icon: 'trash', label: 'Move to trash', danger: true, run: async () => { await lib.trash(e.id); renderLib(); toast('Moved to trash', { action: { label: 'Undo', run: async () => { await lib.restore(e.id); renderLib(); } } }); } },
    ]);
  });
}
async function moveSheet(e) {
  const all = (await lib.entries()).filter(x => x.kind === 'folder' && !x.trashed), bad = new Set(e.kind === 'folder' ? [e.id, ...(await lib.descendants(e.id)).map(d => d.id)] : []);
  const out = [], walk = (p, d) => { for (const f of all.filter(x => (x.parent || null) === p).sort((a, b) => a.name.localeCompare(b.name))) { if (bad.has(f.id)) continue; out.push([f, d]); walk(f.id, d + 1); } }; walk(null, 0);
  openSheet('Move “' + e.name + '” to', s => {
    const mk = (label, id, d, cur) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'it depth'; b.style.setProperty('--d', d); b.innerHTML = ic('folder') + `<span>${esc(label)}</span>` + (cur ? '<small>Here now</small>' : ''); b.onclick = async () => { closeSheet(); await lib.move(e.id, id); renderLib(); toast('Moved'); }; s.append(b); };
    mk('Library (top level)', null, 0, !e.parent); for (const [f, d] of out) mk(f.name, f.id, d + 1, e.parent === f.id);
    if (!out.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'No folders yet. Use the folder button to make one.'; s.append(p); }
  });
}
/* the demo board: one canvas that uses every feature. Made once, reopened from the library afterwards */
async function demoImage() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 400; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 600, 400);
  g.addColorStop(0, '#2b2a3a'); g.addColorStop(.5, '#c4a8ff'); g.addColorStop(1, '#ff9ec7'); x.fillStyle = g; x.fillRect(0, 0, 600, 400);
  x.fillStyle = 'rgba(15,14,13,.85)'; x.beginPath(); x.arc(420, 150, 80, 0, 7); x.fill(); x.fillStyle = 'rgba(237,232,223,.92)'; x.beginPath(); x.moveTo(0, 400); x.lineTo(180, 190); x.lineTo(300, 320); x.lineTo(400, 250); x.lineTo(600, 400); x.fill();
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), bytes = new Uint8Array(await blob.arrayBuffer()), hash = await lib.putAsset(bytes, 'demo.png'); images.put(hash, await createImageBitmap(blob)); return hash;
}
async function openDemo() {
  try {
    const id = await lib.pref('demo'), all = await lib.entries(), have = id && all.find(e => e.id === id && !e.trashed);
    if (have) { location.hash = id; return; }
    const doc = buildDemo({ image: await demoImage() }), e = await lib.createBoard({ name: 'Board demo', doc });
    await lib.pref('demo', e.id); location.hash = e.id;
  } catch (err) { toast('Could not open the demo. Try again', { kind: 'error' }); }
}
async function newBoard() { const e = await lib.createBoard({ name: 'Untitled', folder: state.view === 'library' ? state.folder : null }); location.hash = e.id; }
function wireLibrary() {
  $('newBoard').onclick = newBoard; $('demoBtn').onclick = openDemo; $('importBtn').onclick = () => $('fileBoard').click();
  $('fileBoard').onchange = async e => { for (const f of [...e.target.files]) await importFile(f); e.target.value = ''; };
  $('newFolder').onclick = () => promptSheet('New folder', '', 'Create', async v => { await lib.createFolder(v || 'Folder', state.view === 'library' ? state.folder : null); state.view = 'library'; renderLib(); });
  $('views').onclick = e => { const b = e.target.closest('[data-view]'); if (!b) return; state.view = b.dataset.view; state.q = ''; $('q').value = ''; if (state.view !== 'library') state.folder = null; renderLib(); };
  let tq; $('q').oninput = e => { clearTimeout(tq); tq = setTimeout(() => { state.q = e.target.value; renderLib(); }, 140); };
  document.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', async e => { const fs = [...(e.dataTransfer?.files || [])]; if (!fs.length) return; e.preventDefault(); if (cur) { for (const f of fs.filter(f => /^image\//.test(f.type))) await addImageFile(f, e.clientX, e.clientY); return; } for (const f of fs) if (/\.n0board$|json/.test(f.name + f.type)) await importFile(f); });
}

/* ---------- routing ---------- */
async function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) { if (cur && cur.id === id) return; await openBoard(id); } else { if (!cur || await closeBoard()) showLib(); }
}
function showLib() { $('ed').hidden = true; $('lib').hidden = false; document.title = 'n0ise / board'; renderLib(); }

/* ---------- editor ---------- */
let cur = null; // {id, board, view, entry, dirty, saving, timer, draftT}
const images = (() => {
  const map = new Map(), pending = new Set(), bad = new Set();
  return {
    get(h) { if (!h) return null; const l = alive.picture(h); if (l) return l; if (map.has(h)) return map.get(h); if (!pending.has(h) && !bad.has(h)) { pending.add(h); (async () => { try { const a = await lib.getAsset(h); if (!a) throw 0; const bm = await createImageBitmap(new Blob([a.bytes], { type: a.mime })); map.set(h, bm); if (livesIn(a.bytes)) alive.wake(h, a.bytes); } catch { bad.add(h); } pending.delete(h); cur && cur.view.invalidate(); })(); } return null; },
    missing(h) { return bad.has(h); }, put(h, bm) { map.set(h, bm); },
  };
})();
const alive = createAlive({ now: () => cur, said: t => toast(t, { ms: 5000 }) });
async function openBoard(id) {
  if (cur && !await closeBoard()) return;
  const l = await lib.loadDoc(id);
  if (!l) { toast('That board is not on this device. It may have been deleted', { kind: 'error' }); history.replaceState(null, '', location.pathname + location.search); showLib(); return; }
  const board = new Board(l.doc); for (const o of board.leaves()) if (o.type === 'text') { const m = measureText(o); o.w = m.w; o.h = m.h; }
  board.reroute();
  $('lib').hidden = true; $('ed').hidden = false; document.title = l.entry.name + ' · n0ise board';
  const view = new View({ canvas: $('cv'), board, images });
  cur = { id, board, view, entry: l.entry, dirty: false, last: 0 };
  view.onSelect = ids => syncChrome(); view.onTool = t => syncTools(t); view.onCamera = c => { $('zfit').textContent = Math.round(c.z * 100) + '%'; clearTimeout(cur?.camT); if (cur) cur.camT = setTimeout(() => markDirty(true), 800); positionEditor(); };
  view.onChange = () => syncChrome(); view.onHaptic = hap; view.onEditText = openTextEditor; view.onEditEnd = () => closeTextEditor();
  view.onMenu = openMenu; view.onLocked = () => toast('Locked. Unlock it to make changes', { action: { label: 'Unlock', run: () => { cur.view.unlock(cur.view.selLeaves().filter(o => o.locked).map(o => o.id)); syncChrome(); } } }); view.onPointerDown = () => { closePop(); hideChrome(); };
  board.on(k => { if (k === 'commit') markDirty(); syncChrome(); });
  if (l.recovered) toast('Restored your last unsaved changes');
  const empty = board.order.length === 0, hasCam = board.camera.x !== 0 || board.camera.y !== 0 || board.camera.z !== 1;
  if (empty && !hasCam) { view.cam.x = -view.W / 2; view.cam.y = -view.H / 2; view.camChanged(); } else if (!hasCam) view.flyTo(fitCamera(contentBox(board), view.W, view.H, 56, 1.5), 1);
  $('titleText').textContent = board.name; setSave('Saved'); syncTools('select'); syncChrome(); $('zfit').textContent = Math.round(view.cam.z * 100) + '%'; view.invalidate();
  try { await lib.pref('last', id); } catch { /* not important */ }
  $('cv').focus({ preventScroll: true });
}
function setSave(txt, state = '') { const s = $('saveState'); s.textContent = txt; s.dataset.state = state; }
function markDirty(camOnly = false) {
  if (!cur) return; cur.dirty = true; if (!camOnly || $('saveState').dataset.state !== 'error') setSave('Saving…');
  const c = cur; clearTimeout(c.draftT); c.draftT = setTimeout(() => { if (cur === c) lib.writeDraft(c.id, c.board.toJSON()); }, 160);
  clearTimeout(c.timer); c.timer = setTimeout(() => save(), 900);
}
async function save() {
  const c = cur; if (!c || c.saving) { if (c) c.again = true; return false; } if (!c.dirty) return true;
  c.saving = true; c.dirty = false; clearTimeout(c.timer);
  let thumb = null; try { thumb = makeThumb(c.board); } catch { /* keep the old one */ }
  let r;
  try { r = await lib.saveDoc(c.id, c.board.toJSON(), thumb); }
  catch (error) { r = { ok: false, reason: 'error', error }; }
  finally { c.saving = false; }
  if (!r.ok) { c.dirty = true; if (cur === c) { setSave(r.reason === 'quota' ? 'Storage full. Export to keep your work' : 'Could not save. Retrying', 'error'); if (r.reason === 'quota') { if (!c.warned) { c.warned = 1; toast('This device is out of storage, so the latest changes are not saved. Export this board, then free some space', { kind: 'error', ms: 8000, action: { label: 'Export', run: () => exportIds([c.id], c.board.name) } }); } } else c.timer = setTimeout(() => save(), 4000); } return false; }
  c.warned = 0; c.entry = r.entry; if (cur === c) setSave('Saved');
  if (c.again || c.dirty) { c.again = false; return save(); }
  return true;
}
async function flush() { if (!cur) return; clearTimeout(cur.timer); cur.dirty = true; const c = cur; while (c.saving) await new Promise(r => setTimeout(r, 20)); return cur === c && await save(); }
// Don't throw away the only live copy on Back when browser storage refuses it.
// Every implicit dismissal (scrim, swipe, Escape) means keep editing.
function confirmUnsavedExit(c) {
  if (c.exitDecision) return c.exitDecision;
  c.exitDecision = new Promise(resolve => {
    let leave = false;
    openSheet('Changes are not saved', s => {
      const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Keep editing, or export an editable copy of the current board before you leave.'; s.append(p);
      for (const [label, action] of [
        ['Keep editing', () => closeSheet()],
        ['Export editable copy', () => { closeSheet(); exportIds([c.id], c.board.name); }],
        ['Leave without saving', () => { leave = true; closeSheet(); }],
      ]) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'it'; button.textContent = label; button.onclick = action; s.append(button);
      }
    }, () => resolve(leave));
  }).finally(() => { c.exitDecision = null; });
  return c.exitDecision;
}
async function closeBoard() {
  const c = cur; if (!c) return true;
  closeTextEditor();
  if (!await flush() && !await confirmUnsavedExit(c)) {
    if (cur === c) history.replaceState(null, '', location.pathname + location.search + '#' + encodeURIComponent(c.id));
    return false;
  }
  if (cur !== c) return false;
  clearTimeout(c.camT); clearTimeout(c.draftT); clearTimeout(c.timer);
  c.view.destroy(); cur = null; $('ctx').hidden = true; $('style').hidden = true; $('shapes').hidden = true; closePop(); $('multiPill').hidden = true;
  return true;
}
function makeThumb(board) {
  const W = 480, H = 360, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'), box = contentBox(board);
  if (!box) return null; const cam = fitCamera(box, W, H, 28, 2);
  drawBoard(ctx, board, cam, W, H, { images, bg: 'plain' }); return cv.toDataURL('image/jpeg', 0.72);
}
addEventListener('visibilitychange', () => { if (document.hidden && cur && cur.dirty) { lib.writeDraft(cur.id, cur.board.toJSON()); save(); } });
addEventListener('pagehide', () => { if (cur && cur.dirty) lib.writeDraft(cur.id, cur.board.toJSON()); });

function wireEditor() {
  $('back').onclick = () => { if (history.length > 1 && document.referrer.includes(location.pathname)) history.back(); else location.hash = ''; };
  $('undo').onclick = () => { cur.board.undo(); cur.view.setSel([...cur.view.sel]); hap(); };
  $('redo').onclick = () => { cur.board.redo(); cur.view.setSel([...cur.view.sel]); hap(); };
  $('title').onclick = () => promptSheet('Rename board', cur.board.name, 'Save', v => { if (v) { cur.board.transact(b => b.setMeta({ name: v })); $('titleText').textContent = cur.board.name; document.title = cur.board.name + ' · n0ise board'; } });
  $('more').onclick = boardMenu;
  $('tools').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const wasStyle = !$('style').hidden, wasShapes = !$('shapes').hidden; hideChrome(); closePop(); hap();
    if (b.dataset.tool) {
      const t = b.dataset.tool;
      if (t === 'shape') { if (cur.view.tool === 'shape') toggleShapes(!wasShapes); else { cur.view.setTool('shape'); toggleShapes(true); } }
      else if (t === 'pen' && cur.view.tool === 'pen') { cur.view.pen = cur.view.pen === 'hl' ? 'pen' : 'hl'; syncTools('pen'); toast(cur.view.pen === 'hl' ? 'Highlighter' : 'Pen', { ms: 1200 }); }
      else cur.view.setTool(t);
    } else if (b.id === 'addImage') $('fileImage').click(); else if (b.id === 'styleBtn' && !wasStyle) toggleStyle();
  };
  $('fileImage').onchange = async e => { const at = cur && cur.pendingAt; if (cur) cur.pendingAt = null; for (const f of [...e.target.files]) { const r = $('cv').getBoundingClientRect(); await addImageFile(f, at ? at[0] + r.left : undefined, at ? at[1] + r.top : undefined); } e.target.value = ''; };
  $('zin').onclick = () => cur.view.zoomBy(1.5); $('zout').onclick = () => cur.view.zoomBy(1 / 1.5);
  $('zfit').onclick = () => openSheet('View', s => items(s, [{ icon: 'fit', label: 'Fit everything', run: () => cur.view.fit() }, { icon: 'fit', label: 'Zoom to 100%', run: () => { const v = cur.view, [wx, wy] = v.toWorld(v.W / 2, v.H / 2); v.flyTo({ z: 1, x: wx - v.W / 2, y: wy - v.H / 2 }); } }, { icon: 'fit', label: 'Zoom to selection', run: () => cur.view.fit([...cur.view.sel]) }]));
  $('doneEdit').onclick = () => closeTextEditor();
  $('shapes').onclick = e => { const b = e.target.closest('[data-shape]'); if (!b) return; cur.view.shape = b.dataset.shape; cur.view.setTool('shape'); toggleShapes(false); syncTools('shape'); };
  document.addEventListener('keydown', keys);
  document.addEventListener('paste', async e => { if (!cur || e.target.closest('input,textarea')) return; const f = [...(e.clipboardData?.files || [])].find(f => /^image\//.test(f.type)); if (f) { e.preventDefault(); await addImageFile(f); } else if (clip) { e.preventDefault(); pasteClip(); } });
  new ResizeObserver(() => cur && positionEditor()).observe(document.body);
  if (window.visualViewport) visualViewport.addEventListener('resize', () => cur && cur.view.editing && ensureVisible());
}
function closeStyle(restoreFocus = false) {
  $('style').hidden = true; $('styleBtn').setAttribute('aria-expanded', 'false');
  if (restoreFocus) $('styleBtn').focus({ preventScroll: true });
}
function hideChrome() { closeStyle(); $('shapes').hidden = true; }
const SHAPE_LIST = [['rect', 'Rectangle'], ['ellipse', 'Ellipse'], ['triangle', 'Triangle'], ['diamond', 'Diamond'], ['line', 'Line'], ['arrow', 'Arrow'], ['frame', 'Frame'], ['sticky', 'Sticky note']];
function syncTools(t) {
  for (const b of $('tools').querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === t));
  const sk = cur?.view.shape || 'rect'; $('tools').querySelector('[data-tool=shape] svg').innerHTML = IC[sk] || IC.rect;
  $('tools').querySelector('[data-tool=pen] svg').innerHTML = cur?.view.pen === 'hl' ? IC.hl : IC.pen;
  $('cv').dataset.tool = t; $('cv').style.cursor = t === 'hand' ? 'grab' : t === 'select' ? 'default' : 'crosshair';
  const sh = $('shapes'); sh.innerHTML = SHAPE_LIST.map(([s, n]) => `<button type="button" role="menuitemradio" aria-checked="${sk === s}" data-shape="${s}" aria-label="${n}" title="${n}">${ic(s)}</button>`).join('');
  document.body.dataset.tool = t;
}
function toggleShapes(on) { const s = $('shapes'); s.hidden = on === undefined ? !s.hidden : !on; }

/* ---------- floating popover: the Add menu (hold empty canvas) and the object menu (hold an object) ---------- */
function closePop() { const p = $('pop'); if (p && !p.hidden) { p.hidden = true; p.innerHTML = ''; } }
function popAt(x, y, html, label, onPick) {
  const p = $('pop'), r = $('cv').getBoundingClientRect(); $('toasts').textContent = ''; p.innerHTML = html; p.setAttribute('aria-label', label); p.hidden = false; p.dataset.at = Math.round(x) + ',' + Math.round(y);
  const w = p.offsetWidth, h = p.offsetHeight, W = r.width, H = r.height, m = 10;
  let px = x - w / 2, py = y - h - 18; if (py < 64) py = y + 22; if (py + h > H - m) py = Math.max(64, H - h - m);
  px = Math.max(m, Math.min(W - w - m, px)); p.style.left = px + r.left + 'px'; p.style.top = py + r.top + 'px';
  p.onclick = e => { const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; const k = b.dataset.m; closePop(); hap(); onPick(k); };
  const f = p.querySelector('button'); f && f.focus({ preventScroll: true });
}
const mi = (k, icon, label, o = {}) => `<button type="button" data-m="${k}" class="${o.danger ? 'danger' : ''}" ${o.off ? 'disabled' : ''}>${ic(icon)}<span>${esc(label)}</span></button>`;
function openMenu(m) {
  if (!cur) return; const v = cur.view; hideChrome();
  if (m.kind === 'add') {
    const place = (k) => { const x = m.wx, y = m.wy;
      if (k === 'image') { cur.pendingAt = [m.x, m.y]; $('fileImage').click(); }
      else if (k === 'draw' || k === 'hl') { v.pen = k === 'hl' ? 'hl' : 'pen'; v.setTool('pen'); toast(k === 'hl' ? 'Highlighter. Drag to mark' : 'Pen. Drag to draw', { ms: 1600 }); }
      else if (k === 'paste') pasteClip(x, y);
      else if (k === 'multi') setMulti(true);
      else if (k === 'unlockall') { const n = v.unlockAll(); toast(n ? 'Unlocked ' + n + (n > 1 ? ' items' : ' item') : 'Nothing is locked'); syncChrome(); }
      else if (k === 'fit') v.fit();
      else v.addAt(k, x, y); };
    const locks = cur.board.lockedIds().length;
    popAt(m.x, m.y, '<div class="pop-grid">' + mi('text', 'text', 'Text') + mi('sticky', 'sticky', 'Sticky') + mi('rect', 'rect', 'Rectangle') + mi('ellipse', 'ellipse', 'Ellipse') + mi('triangle', 'triangle', 'Triangle') + mi('diamond', 'diamond', 'Diamond') + mi('line', 'line', 'Line') + mi('arrow', 'arrow', 'Arrow') + mi('frame', 'frame', 'Frame') + mi('image', 'image', 'Image') + mi('draw', 'draw', 'Draw') + mi('hl', 'hl', 'Highlight') + '</div><div class="pop-list">' + (clip ? mi('paste', 'paste', 'Paste here') : '') + mi('multi', 'select', 'Select several') + (locks ? mi('unlockall', 'unlock', 'Unlock all (' + locks + ')') : '') + '</div>', 'Add', place);
  } else {
    const ids = m.ids, os = ids.map(i => cur.board.get(i)).filter(Boolean), one = os.length === 1 ? os[0] : null, locked = v.selLocked(), grp = os.some(o => o.type === 'group'), link = one && one.link;
    popAt(m.x, m.y, '<div class="pop-list">' + (locked ? mi('unlock', 'unlock', 'Unlock', { }) : '') + (one && (one.type === 'text' || one.type === 'sticky' || one.type === 'frame') ? mi('edit', 'pen', 'Edit text', { off: locked }) : '') + mi('dup', 'copy', 'Duplicate') + mi('copy', 'copy', 'Copy') + (os.length > 1 && !grp ? mi('group', 'group', 'Group') : '') + (grp ? mi('ungroup', 'ungroup', 'Ungroup') : '') + mi('front', 'front', 'Bring to front') + mi('back', 'back', 'Send to back') + (!locked ? mi('lock', 'lock', 'Lock') : '') + (link ? mi('link', 'link', 'Open link') : '') + mi('del', 'trash', 'Delete', { danger: true, off: locked }) + '</div>', 'Object menu', k => doAction(k, one));
  }
}
function doAction(a, one) {
  const v = cur.view; hap();
  if (a === 'fitsel') v.fit([...v.sel]); else if (a === 'dup') v.dup(); else if (a === 'group') v.group(); else if (a === 'ungroup') v.ungroup(); else if (a === 'front') v.order('front'); else if (a === 'back') v.order('back');
  else if (a === 'lock') { v.lock(true); toast('Locked. Tap the lock badge to unlock', { ms: 2400 }); }
  else if (a === 'unlock') { v.unlock(v.selLeaves().filter(o => o.locked).map(o => o.id)); toast('Unlocked'); }
  else if (a === 'copy') copySel(); else if (a === 'edit' && one) v.editText(one);
  else if (a === 'link' && one && one.link) window.open(one.link, '_blank', 'noopener,noreferrer');
  else if (a === 'del') { const n = v.sel.size; if (v.del()) toast('Deleted ' + n + (n > 1 ? ' items' : ' item'), { action: { label: 'Undo', run: () => cur.board.undo() } }); }
  else if (a === 'align-l' || a === 'align-c' || a === 'align-r' || a === 'align-t' || a === 'align-m' || a === 'align-b') v.align({ l: 'left', c: 'center', r: 'right', t: 'top', m: 'middle', b: 'bottom' }[a.slice(6)]);
  else if (a === 'dist-h') v.distribute('h'); else if (a === 'dist-v') v.distribute('v');
  syncChrome();
}
function setMulti(on) { if (!cur) return; cur.view.multi = on; $('multiPill').hidden = !on; if (on) toast('Tap items to add or remove them', { ms: 1800 }); }

/* ---------- inspector: only what applies to the selection (or the defaults for the next thing you make) ---------- */
function toggleStyle() { const s = $('style'); if (!s.hidden) { closeStyle(true); return; } $('shapes').hidden = true; closePop(); renderStyle(); s.hidden = false; s.scrollTop = 0; $('styleBtn').setAttribute('aria-expanded', 'true'); $('styleDone').focus({ preventScroll: true }); }
const Q = (k, v, on, label, extra = '') => `<button type="button" role="radio" aria-checked="${on}" data-v="${v}" ${extra}>${label}</button>`;
const group = (k, inner, cls = 'seg2') => `<div class="${cls}" role="radiogroup" aria-label="${({font:'Font family',weight:'Font weight',align:'Text alignment',list:'List style',sw:'Stroke width',dash:'Line pattern'})[k] || k}" data-k="${k}">${inner}</div>`;
function renderStyle() {
  const v = cur.view, ls = v.selLeaves(), one = ls[0], st = v.style, ts = v.tstyle, kinds = new Set(ls.map(o => o.type)), none = !ls.length;
  const locked = ls.some(o => o.locked);
  const isT = none ? v.tool === 'text' : ls.every(o => o.type === 'text' || o.type === 'sticky'), hasText = none || [...kinds].some(k => k === 'text' || k === 'sticky');
  const hasFill = none ? v.tool !== 'pen' && v.tool !== 'text' : [...kinds].some(k => ['rect', 'ellipse', 'triangle', 'diamond', 'sticky', 'frame'].includes(k));
  const hasStroke = none ? v.tool !== 'text' : [...kinds].some(k => !['text', 'sticky', 'image'].includes(k));
  const hasDash = none ? v.tool === 'shape' || v.tool === 'select' : [...kinds].some(k => ['rect', 'ellipse', 'triangle', 'diamond', 'line', 'frame'].includes(k));
  const hasRad = [...kinds].some(k => k === 'rect' || k === 'sticky' || k === 'frame'), isLine = [...kinds].some(k => k === 'line'), hasInk = [...kinds].some(k => k === 'ink') || (none && v.tool === 'pen');
  const t0 = one && hasText ? one : ts, tf = one && (one.type === 'text' || one.type === 'sticky') ? one : { ...ts, size: Math.round(st.size) };
  const col = one ? (one.type === 'text' || one.type === 'sticky' ? one.color || one.stroke : one.stroke) : st.stroke, fill = one ? one.fill : st.fill;
  const sw = one ? (one.sw || 0) * v.cam.z : (v.tool === 'pen' ? (v.pen === 'hl' ? st.hlSw : st.inkSw) : st.sw);
  const dot = (c, on, noneSw, k) => `<button type="button" role="radio" aria-checked="${on}" data-c="${c}" data-k2="${k}" class="${noneSw ? 'none' : ''}" style="--c:${noneSw ? 'transparent' : c}" aria-label="${noneSw ? 'None' : c}"></button>`;
  const sec = (h, body) => `<div class="sec"><h3>${h}</h3>${body}</div>`;
  let h = '';
  if (locked) h += `<div class="lockrow"><span>${ic('lock')}Locked</span><button type="button" class="bbtn on" data-k="unlock">Unlock</button></div>`;
  if (hasStroke || hasText) h += sec(isT ? 'Colour' : 'Stroke', `<div class="swatches" role="radiogroup" aria-label="${isT ? 'Text colour' : 'Stroke colour'}" data-k="stroke">${COLORS.map(c => dot(c, c === col, false, 'stroke')).join('')}</div>`);
  if (hasFill) h += sec('Fill', `<div class="swatches" role="radiogroup" aria-label="Fill colour" data-k="fill">${dot('none', fill === 'none', true, 'fill')}${(kinds.has('sticky') ? STICKY : COLORS).map(c => dot(c, c === fill, false, 'fill')).join('')}</div>`);
  if (hasText) {
    h += sec('Font', group('font', Q('font', 'sans', tf.font === 'sans', 'Sans') + Q('font', 'serif', tf.font === 'serif', 'Editorial') + Q('font', 'mono', tf.font === 'mono', 'Mono')) + '<div class="rowx">' + group('weight', Q('weight', 400, +tf.weight === 400 || !tf.weight, 'Regular') + Q('weight', 500, +tf.weight === 500, 'Medium') + Q('weight', 700, +tf.weight === 700, '<b>Bold</b>')) + `<button type="button" class="tgl" data-k="italic" aria-pressed="${!!tf.italic}" aria-label="Italic"><i>I</i></button></div>`);
    h += sec('Size', `<div class="rowx"><div class="seg2" data-k="tsize"><button type="button" data-v="-1" aria-label="Smaller">A−</button><button type="button" data-v="1" aria-label="Larger">A+</button></div><output>${Math.round(tf.size || st.size)} pt</output></div>`);
    h += sec('Align', group('align', ['left', 'center', 'right'].map(a => Q('align', a, (tf.align || 'left') === a, `<svg viewBox="0 0 24 24">${a === 'left' ? '<path d="M4 6h16M4 12h10M4 18h13"/>' : a === 'center' ? '<path d="M4 6h16M7 12h10M5.5 18h13"/>' : '<path d="M4 6h16M10 12h10M7 18h13"/>'}</svg>`, `aria-label="${a}"`)).join('')) + group('list', Q('list', 'none', (tf.list || 'none') === 'none', 'None') + Q('list', 'bullet', tf.list === 'bullet', 'Bullets') + Q('list', 'number', tf.list === 'number', 'Numbers')));
    h += sec('Spacing', `<label class="rng"><span>Line height</span><input type="range" min="90" max="220" value="${Math.round((tf.lh || 1.25) * 100)}" data-k="lh" aria-label="Line height"></label><label class="rng"><span>Letter spacing</span><input type="range" min="-5" max="40" value="${Math.round((tf.ls || 0) * 100)}" data-k="ls" aria-label="Letter spacing"></label>`);
    h += sec('Highlight', `<div class="swatches" role="radiogroup" aria-label="Text highlight" data-k="bg">${dot('none', !tf.bg || tf.bg === 'none', true, 'bg')}${['#f0c46a', '#ff9ec7', '#9fc2ff', '#8fd6a0', '#c4a8ff', '#ede8df'].map(c => dot(c, tf.bg === c, false, 'bg')).join('')}</div>`);
    if (one && one.type === 'text') h += sec('Link', `<div class="rowx"><input type="url" inputmode="url" data-k="link" value="${esc(one.link || '')}" placeholder="https://" aria-label="Link" autocapitalize="off" autocomplete="off" spellcheck="false"><button type="button" class="bbtn" data-k="linkset">Set</button></div>`);
  }
  if (hasStroke && !hasText) {
    const widths = hasInk && !one ? (v.pen === 'hl' ? [[12, 'S'], [22, 'M'], [36, 'L'], [56, 'XL']] : [[2, 'S'], [4, 'M'], [8, 'L'], [16, 'XL']]) : [[2, 'S'], [4, 'M'], [8, 'L'], [16, 'XL']];
    h += sec('Width', group('sw', widths.map(([w, l]) => Q('sw', w, Math.abs(sw - w) < Math.max(1, w * .3), l)).join('')));
  }
  if (hasDash) h += sec('Line', group('dash', Q('dash', 0, !(one ? one.dash : st.dash), 'Solid') + Q('dash', 1, (one ? one.dash : st.dash) === 1, 'Dashed') + Q('dash', 2, (one ? one.dash : st.dash) === 2, 'Dotted')) + (isLine ? '<div class="rowx">' + `<button type="button" class="tgl wide" data-k="arrow" aria-pressed="${!!one?.arrow}">Arrowhead</button><button type="button" class="tgl wide" data-k="curve" aria-pressed="${!!one?.curve}">Curve</button></div>` : ''));
  if (hasRad && one) h += sec('Corners', `<label class="rng"><input type="range" min="0" max="64" value="${Math.round(one.rad ?? 0)}" data-k="rad" aria-label="Corner radius"></label>`);
  if (one) h += sec('Opacity', `<label class="rng"><input type="range" min="10" max="100" value="${Math.round((one.opacity ?? 1) * 100)}" data-k="opacity" aria-label="Opacity"></label>`);
  if (!h) h = '<p class="note">Select something to style it.</p>';
  const label = none ? 'Defaults for new items' : ls.length > 1 ? ls.length + ' selected items' : ({rect:'Rectangle',sticky:'Sticky note',ink:'Drawing'})[one.type] || one.type;
  $('styleTarget').textContent = 'Style · ' + label;
  $('styleFields').innerHTML = h;
}
function styleApply(k, val, btn) {
  const v = cur.view, st = v.style, has = v.sel.size > 0;
  if (k === 'unlock') { v.unlock(v.selLeaves().filter(o => o.locked).map(o => o.id)); toast('Unlocked'); return; }
  if (k === 'stroke') { if (!has) st.stroke = val; v.setStyle({ stroke: val }); if (has) st.stroke = val; }
  else if (k === 'fill') { st.fill = val; v.setStyle({ fill: val }); }
  else if (k === 'sw') { const w = +val; if (v.tool === 'pen') { if (v.pen === 'hl') st.hlSw = w; else st.inkSw = w; } if (!has || v.tool !== 'pen') { st.sw = w; } v.setStyle({ sw: w / v.cam.z }); }
  else if (k === 'dash') { st.dash = +val; v.setStyle({ dash: +val }); }
  else if (k === 'font') v.setText({ font: val }); else if (k === 'weight') v.setText({ weight: +val }); else if (k === 'align') v.setText({ align: val }); else if (k === 'list') v.setText({ list: val }); else if (k === 'bg') v.setText({ bg: val });
  else if (k === 'italic') v.setText({ italic: !(btn.getAttribute('aria-pressed') === 'true') });
  else if (k === 'lh') v.setText({ lh: val / 100 }); else if (k === 'ls') v.setText({ ls: val / 100 });
  else if (k === 'tsize') { const f = val > 0 ? 1.15 : 1 / 1.15; if (has) v.apply((ids, ls) => { for (const o of ls) if (o.type === 'text' || o.type === 'sticky') { const size = Math.max(6, Math.min(400, Math.round(o.size * f))); v.board.set(o.id, o.type === 'text' ? { size, ...measureText({ ...o, size }) } : { size }); } }); else st.size = Math.max(8, Math.min(200, Math.round(st.size * f))); }
  else if (k === 'rad') v.setStyle({ rad: +val }); else if (k === 'opacity') v.setStyle({ opacity: val / 100 });
  else if (k === 'arrow') v.apply((ids, ls) => { for (const o of ls) if (o.type === 'line') v.board.set(o.id, { arrow: !(btn.getAttribute('aria-pressed') === 'true') }); });
  else if (k === 'curve') v.apply((ids, ls) => { for (const o of ls) if (o.type === 'line') v.board.set(o.id, { curve: !(btn.getAttribute('aria-pressed') === 'true') }); });
  else if (k === 'linkset') { const val2 = $('style').querySelector('[data-k=link]').value.trim(); const ok = !val2 || /^(https?:\/\/|mailto:)/i.test(val2); if (!ok) { toast('Links start with https:// or mailto:', { kind: 'error' }); return; } v.apply((ids, ls) => { for (const o of ls) if (o.type === 'text') v.board.set(o.id, { link: val2 || undefined }); }); if (!val2) v.apply((ids, ls) => { for (const o of ls) if (o.type === 'text') delete v.board.get(o.id).link; }); toast(val2 ? 'Link set' : 'Link removed', { ms: 1500 }); }
}
$('styleDone').onclick = () => closeStyle(true);
$('style').addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); closeStyle(true); }
  // Inspector input belongs to the inspector, never the canvas (Delete, arrows and tool shortcuts).
  e.stopPropagation();
});
$('style').addEventListener('click', e => {
  if (!cur) return; const btn = e.target.closest('button'); if (!btn) return; const host = btn.closest('[data-k]'); let k = btn.dataset.k || (host && host.dataset.k), val = btn.dataset.c ?? btn.dataset.v;
  if (btn.dataset.k2) k = btn.dataset.k2; if (!k || (val == null && !btn.dataset.k)) return; hap(); const token = btn.dataset.c != null ? '[data-c="' + CSS.escape(val) + '"]' : btn.dataset.v != null ? '[data-v="' + CSS.escape(val) + '"]' : '';
  styleApply(k, val, btn); renderStyle(); updateSwatch();
  const replacement = token ? $('styleFields').querySelector('[data-k="' + CSS.escape(k) + '"] ' + token) : $('styleFields').querySelector('button[data-k="' + CSS.escape(k) + '"]');
  (replacement || $('styleDone')).focus({ preventScroll: true });
});
$('style').addEventListener('input', e => { const k = e.target.dataset?.k; if (!cur || !k || e.target.type !== 'range') return; styleApply(k, +e.target.value, e.target); });
$('style').addEventListener('change', e => { if (e.target.type === 'range' && cur) renderStyle(); });
function updateSwatch() { document.getElementById('swatch').style.setProperty('--sw', cur?.view.style.stroke || '#ede8df'); }

/* ---------- selection bar ---------- */
function syncChrome() {
  if (!cur) return; const v = cur.view, b = cur.board;
  $('undo').disabled = !b.canUndo(); $('redo').disabled = !b.canRedo(); updateSwatch();
  const ctx = $('ctx'), sel = [...v.sel];
  if (!sel.length || v.editing) { ctx.hidden = true; if (!$('style').hidden) renderStyle(); return; }
  const many = sel.length > 1, isGroup = sel.some(i => b.get(i)?.type === 'group'), locked = v.selLocked(), n = b.lockedIds().length;
  const B = (id, icon, label, extra = '') => `<button type="button" data-a="${id}" aria-label="${label}" title="${label}" ${extra}>${ic(icon)}</button>`;
  let h = '';
  if (locked) h += `<button type="button" class="chip" data-a="unlock" aria-label="Unlock">${ic('unlock')}<span>Unlock</span></button><hr>`;
  h += B('fitsel', 'fit', 'Fit selection') + B('dup', 'copy', 'Duplicate') + (many ? B('group', 'group', 'Group') : '') + (isGroup ? B('ungroup', 'ungroup', 'Ungroup') : '');
  if (many) h += B('arrange', 'align', 'Arrange');
  h += '<hr>' + B('front', 'front', 'Bring to front') + B('back', 'back', 'Send to back') + (locked ? '' : B('lock', 'lock', 'Lock')) + '<hr>' + B('del', 'trash', 'Delete', `class="danger" ${locked ? 'disabled' : ''}`);
  void n; ctx.innerHTML = h; ctx.hidden = false; if (!$('style').hidden) renderStyle();
}
$('ctx').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b || !cur || b.disabled) return; const a = b.dataset.a;
  if (a === 'arrange') { const r = b.getBoundingClientRect(), c = $('cv').getBoundingClientRect(); hap(); popAt(r.left + r.width / 2 - c.left, r.top - c.top, '<div class="pop-grid g6">' + [['align-l', 'Left'], ['align-c', 'Centre'], ['align-r', 'Right'], ['align-t', 'Top'], ['align-m', 'Middle'], ['align-b', 'Bottom']].map(([k, n]) => `<button type="button" data-m="${k}" aria-label="Align ${n.toLowerCase()}"><svg viewBox="0 0 24 24">${{ 'align-l': '<path d="M4 3v18M8 7h12M8 14h7"/>', 'align-c': '<path d="M12 3v18M5 7h14M8 14h8"/>', 'align-r': '<path d="M20 3v18M4 7h12M9 14h7"/>', 'align-t': '<path d="M3 4h18M7 8v12M14 8v7"/>', 'align-m': '<path d="M3 12h18M7 5h0v14M14 8v8"/>', 'align-b': '<path d="M3 20h18M7 4v12M14 9v7"/>' }[k]}</svg><span>${n}</span></button>`).join('') + '</div><div class="pop-list">' + mi('dist-h', 'swap', 'Distribute across', { off: cur.view.sel.size < 3 }) + mi('dist-v', 'swap', 'Distribute down', { off: cur.view.sel.size < 3 }) + '</div>', 'Arrange', k => doAction(k)); return; }
  hap(); doAction(a);
};
$('multiPill').onclick = () => setMulti(false);

/* ---------- objects: every item in a list, so a locked or hidden-away thing can always be reached ---------- */
function objectsSheet() {
  const v = cur.view, b = cur.board;
  openSheet('Objects', s => {
    const roots = b.order.filter(i => !b.get(i).parent).reverse(), locks = b.lockedIds().length;
    const label = o => o.type === 'text' || o.type === 'sticky' ? (o.text || '').split('\n')[0].slice(0, 36) || (o.type === 'text' ? 'Text' : 'Sticky note') : o.type === 'frame' ? (o.title || 'Frame') : o.type === 'group' ? 'Group of ' + o.kids.length : o.type === 'ink' ? (o.hl ? 'Highlight' : 'Drawing') : o.type === 'line' ? (o.arrow ? 'Arrow' : 'Line') : o.type === 'image' ? 'Image' : o.type[0].toUpperCase() + o.type.slice(1);
    if (locks) { const u = document.createElement('button'); u.type = 'button'; u.className = 'it'; u.innerHTML = ic('unlock') + `<span>Unlock all</span><small>${locks}</small>`; u.onclick = () => { closeSheet(); const n = v.unlockAll(); toast('Unlocked ' + n + (n > 1 ? ' items' : ' item')); syncChrome(); }; s.append(u); }
    if (!roots.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Nothing here yet. Hold the canvas to add something.'; s.append(p); }
    for (const id of roots.slice(0, 300)) {
      const o = b.get(id), row = document.createElement('div'); row.className = 'orow'; const lk = b.leavesOf(id).some(l => l.locked);
      row.innerHTML = `<button type="button" class="it" data-o="go">${ic(o.type === 'group' ? 'group' : IC[o.type] ? o.type : o.type === 'ink' ? 'draw' : 'rect')}<span>${esc(label(o))}</span></button><button type="button" class="lk" data-o="lock" aria-pressed="${lk}" aria-label="${lk ? 'Unlock' : 'Lock'} ${esc(label(o))}">${ic(lk ? 'lock' : 'unlock')}</button>`;
      row.querySelector('[data-o=go]').onclick = () => { closeSheet(); v.setSel([id]); v.fit([id]); };
      row.querySelector('[data-o=lock]').onclick = e => { const on = !b.leavesOf(id).some(l => l.locked); v.board.transact(() => b.setLocked([id], on)); v.invalidate(); syncChrome(); const t = e.currentTarget; t.setAttribute('aria-pressed', String(on)); t.innerHTML = ic(on ? 'lock' : 'unlock'); t.setAttribute('aria-label', (on ? 'Unlock ' : 'Lock ') + label(o)); hap(); };
      s.append(row);
    }
  });
}

/* ---------- text editing overlay: plain text, sticky notes (wrapped) and frame titles ---------- */
let editObj = null;
const edBox = o => o.type === 'frame' ? { x: o.x + 2, y: o.y - 22, w: Math.max(80, o.w - 8) } : o.type === 'sticky' ? { x: o.x + 16, y: o.y + 16, w: Math.max(20, o.w - 32) } : { x: o.x, y: o.y, w: 0 };
function openTextEditor(o) {
  editObj = o; const ta = $('texted'), v = cur.view; ta.hidden = false; ta.value = o.type === 'frame' ? (o.title || '') : (o.text || ''); $('doneEdit').hidden = false; $('more').hidden = true; $('undo').hidden = $('redo').hidden = true; closePop(); hideChrome();
  ta.dataset.kind = o.type; positionEditor(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ensureVisible();
  ta.oninput = () => { fitEditor(); };
  ta.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTextEditor(); } else if (e.key === 'Enter' && o.type === 'frame') { e.preventDefault(); closeTextEditor(); } };
  v.invalidate();
}
function positionEditor() {
  if (!editObj) return; const ta = $('texted'), v = cur.view, o = editObj, bx = edBox(o), [sx, sy] = v.toScreen(bx.x, bx.y), z = v.cam.z;
  const size = o.type === 'frame' ? Math.min(Math.max(15, 12 / z), 40) : o.size;
  Object.assign(ta.style, { left: sx + 'px', top: sy + 'px', fontSize: size * z + 'px', color: o.type === 'frame' ? 'var(--n-ink)' : (o.color || o.stroke), textAlign: o.align || 'left', fontFamily: o.type === 'frame' ? FONT.sans : (FONT[o.font] || FONT.sans), fontWeight: o.type === 'frame' ? 600 : (o.weight || 400), fontStyle: o.italic ? 'italic' : 'normal', lineHeight: String(o.lh || 1.25), letterSpacing: (o.ls || 0) + 'em', background: o.bg && o.bg !== 'none' && o.type === 'text' ? o.bg : 'transparent', whiteSpace: o.type === 'sticky' ? 'pre-wrap' : 'pre' });
  ta.style.transform = o.r && o.type !== 'frame' ? `rotate(${o.r}rad)` : ''; ta.dataset.wrap = bx.w ? '1' : ''; ta.dataset.w = bx.w ? String(bx.w * z) : ''; fitEditor();
}
function fitEditor() { const ta = $('texted'); ta.style.height = '10px'; if (ta.dataset.w) { ta.style.width = ta.dataset.w + 'px'; } else { ta.style.width = '10px'; ta.style.width = Math.max(ta.scrollWidth + 6, 24) + 'px'; } ta.style.height = ta.scrollHeight + 'px'; }
function ensureVisible() { if (!editObj) return; const v = cur.view, vv = window.visualViewport, h = vv ? vv.height : innerHeight, [, sy] = v.toScreen(editObj.x, editObj.y); if (sy > h - 140 || sy < 70) v.panBy(0, h * 0.35 - sy); }
function closeTextEditor() {
  if (!editObj) return; const o = editObj, ta = $('texted'), text = ta.value; editObj = null; ta.hidden = true; ta.blur(); $('doneEdit').hidden = true; $('more').hidden = false; $('undo').hidden = $('redo').hidden = false;
  cur.view.endEdit(o, text); syncChrome();
}

function toggleFull() { const d = document, el = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); } catch { toast('This browser does not allow full screen here. Add Board to your home screen instead'); } }

/* images */
async function addImageFile(file, sx, sy) {
  if (!cur) return;
  try {
    if (!/^image\//.test(file.type) && !/\.(png|jpe?g|webp|gif|avif|heic)$/i.test(file.name)) throw new ArchiveError('That is not an image. Use PNG, JPEG, WebP, GIF or AVIF');
    let bm; try { bm = await createImageBitmap(file); } catch { throw new ArchiveError('This browser cannot read that image. Try a PNG or JPEG'); }
    let blob = file, w = bm.width, h = bm.height; const big = Math.max(w, h) > 4096, keep = /^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) && file.size < 9 * 1048576 && !big;
    if (!keep) { const k = Math.min(1, 4096 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bm, 0, 0, w, h); bm.close && bm.close(); blob = await new Promise(r => c.toBlob(r, file.type === 'image/png' ? 'image/png' : 'image/jpeg', .9)); if (!blob) throw new ArchiveError('Could not prepare that image'); bm = await createImageBitmap(blob); }
    const bytes = new Uint8Array(await blob.arrayBuffer()), hash = await lib.putAsset(bytes, file.name); images.put(hash, bm); if (livesIn(bytes)) alive.wake(hash, bytes);
    const rect = $('cv').getBoundingClientRect(); cur.view.addImage(hash, w, h, sx != null ? sx - rect.left : undefined, sy != null ? sy - rect.top : undefined); hap();
  } catch (e) { toast(e instanceof ArchiveError ? e.message : 'Could not add that image. ' + (e && /quota/i.test(e.name) ? 'This device is out of storage' : 'Try another file'), { kind: 'error' }); }
}

/* board menu and export */
function boardMenu() {
  const v = cur.view, b = cur.board;
  openSheet(b.name, s => items(s, [
    { icon: 'fit', label: 'Fit everything', run: () => v.fit() },
    { icon: 'layers', label: 'Objects', hint: String(b.order.filter(i => !b.get(i).parent).length), run: objectsSheet },
    b.lockedIds().length && { icon: 'unlock', label: 'Unlock all', hint: String(b.lockedIds().length), run: () => { const n = v.unlockAll(); toast('Unlocked ' + n + (n > 1 ? ' items' : ' item')); syncChrome(); } },
    alive.count() && { icon: 'copy', label: 'Living pieces', hint: alive.running ? 'Moving' : 'Still', run: () => { alive.running = !alive.running; toast(alive.running ? 'Moving. Put two edge to edge and they react' : 'Still'); } },
    { icon: 'snap', label: 'Snapping and guides', hint: v.snap ? 'On' : 'Off', run: () => { v.snap = !v.snap; toast('Snapping ' + (v.snap ? 'on' : 'off')); } },
    document.fullscreenEnabled || document.webkitFullscreenEnabled ? { icon: 'full', label: document.fullscreenElement ? 'Exit full screen' : 'Full screen', run: toggleFull } : null,
    { icon: 'swap', label: 'Switch tool', hint: 'Lab, Effects, 3D', run: () => { if (window.n0ui && n0ui.switcher) n0ui.switcher(true); else location.href = 'hub.html'; } },
    { icon: 'grid', label: 'Background', hint: { dots: 'Dots', grid: 'Grid', plain: 'Plain' }[b.bg], run: () => { const n = { dots: 'grid', grid: 'plain', plain: 'dots' }[b.bg]; b.transact(() => b.setMeta({ bg: n })); toast('Background: ' + n); } },
    { icon: 'export', label: 'Export .n0board', hint: 'Editable', run: () => exportIds([cur.id], b.name) },
    { icon: 'image', label: 'Export PNG', run: exportPNG },
    { icon: 'copy', label: 'Duplicate board', run: async () => { if (!await flush()) return; const n = await lib.duplicate(cur.id); toast('Duplicated', { action: { label: 'Open', run: () => { location.hash = n.id; } } }); } },
    { icon: 'star', label: cur.entry.fav ? 'Remove star' : 'Star', run: async () => { cur.entry = await lib.favourite(cur.id); toast(cur.entry.fav ? 'Starred' : 'Star removed'); } },
    { icon: 'trash', label: 'Move to trash', danger: true, run: () => confirmSheet('Move to trash?', '“' + b.name + '” goes to the trash. You can restore it from the library.', 'Move to trash', async () => { const id = cur.id; if (!await closeBoard()) return; await lib.trash(id); location.hash = ''; }, true) },
  ]));
}
async function exportPNG() {
  const b = cur.board, box = contentBox(b); if (!box) { toast('Nothing to export yet. Add something to the board'); return; }
  const bw = box.maxX - box.minX + 80, bh = box.maxY - box.minY + 80, k = Math.min(2, 4096 / Math.max(bw, bh)), c = document.createElement('canvas'); c.width = Math.round(bw * k); c.height = Math.round(bh * k);
  const ctx = c.getContext('2d'); ctx.scale(k, k); drawBoard(ctx, b, { x: box.minX - 40, y: box.minY - 40, z: 1 }, bw, bh, { images, bg: 'plain' });
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) { toast('Could not render the image. Try a smaller area', { kind: 'error' }); return; }
  await saveBlob(blob, (fileName(b.name).replace('.n0board', '')) + '.png'); toast('Exported PNG');
}

/* clipboard (inside Board) and keys */
let clip = null;
function copySel() { const v = cur.view; if (!v.sel.size) return; const ids = new Set(), walk = id => { const o = cur.board.get(id); ids.add(id); if (o.type === 'group') o.kids.forEach(walk); }; v.sel.forEach(walk); clip = [...cur.board.order.filter(i => ids.has(i))].map(i => JSON.parse(JSON.stringify(cur.board.get(i)))); toast('Copied'); }
function pasteClip(wx, wy) {
  if (!clip) return; const map = new Map(), v = cur.view; let d = 28 / v.cam.z, made = [];
  if (wx != null) { const roots = clip.filter(o => o.type !== 'group'); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const o of roots) { x0 = Math.min(x0, o.x, o.type === 'line' ? o.x2 : o.x); y0 = Math.min(y0, o.y, o.type === 'line' ? o.y2 : o.y); x1 = Math.max(x1, o.x + (o.w || 0), o.type === 'line' ? o.x2 : 0); y1 = Math.max(y1, o.y + (o.h || 0), o.type === 'line' ? o.y2 : 0); } d = [wx - (x0 + x1) / 2, wy - (y0 + y1) / 2]; }
  const dx = Array.isArray(d) ? d[0] : d, dy = Array.isArray(d) ? d[1] : d; for (const o of clip) map.set(o.id, uid(o.type === 'group' ? 'g' : 'o'));
  cur.board.transact(b => { for (const o of clip) { const n = JSON.parse(JSON.stringify(o)); n.id = map.get(o.id); if (n.parent) { if (map.has(n.parent)) n.parent = map.get(n.parent); else delete n.parent; } if (n.kids) n.kids = n.kids.map(k => map.get(k)); if (n.type !== 'group') { n.x += dx; n.y += dy; if (n.type === 'line') { n.x2 += dx; n.y2 += dy; delete n.ta; delete n.tb; } } b.add(n); if (!n.parent) made.push(n.id); } }); v.setSel(made); v.onChange && v.onChange();
}
function keys(e) {
  if (!cur || (e.target.closest && e.target.closest('input,textarea,[contenteditable]')) || sheetEl) return; const v = cur.view, mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (e.code === 'Space' && !e.repeat) { v.space = true; $('cv').style.cursor = 'grab'; e.preventDefault(); return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? cur.board.redo() : cur.board.undo(); v.setSel([...v.sel]); }
  else if (mod && k === 'y') { e.preventDefault(); cur.board.redo(); v.setSel([...v.sel]); }
  else if (mod && k === 'd') { e.preventDefault(); v.dup(); } else if (mod && k === 'a') { e.preventDefault(); v.selectAll(); }
  else if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? v.ungroup() : v.group(); } else if (mod && k === 'c') copySel(); else if (mod && k === 'l') { e.preventDefault(); v.selLocked() ? doAction('unlock') : doAction('lock'); } else if (mod && e.shiftKey && k === 'u') { e.preventDefault(); const n = v.unlockAll(); toast(n ? 'Unlocked all' : 'Nothing is locked'); syncChrome(); } else if (mod && k === 'x') { copySel(); v.del(); }
  else if (mod && k === 's') { e.preventDefault(); flush().then(ok => { if (ok) toast('Saved'); }); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); v.del(); }
  else if (e.key === 'Escape') { if (!$('pop').hidden) closePop(); else if (v.multi) setMulti(false); else if (!$('style').hidden || !$('shapes').hidden) hideChrome(); else if (v.sel.size) v.setSel([]); else v.setTool('select'); }
  else if (e.key.startsWith('Arrow') && v.sel.size) { e.preventDefault(); const s = e.shiftKey ? 10 : 1; v.nudge(e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0); }
  else if (!mod && k === '0') v.fit(); else if (!mod && (k === '=' || k === '+')) v.zoomBy(1.4); else if (!mod && k === '-') v.zoomBy(1 / 1.4);
  else if (!mod) { const m = { v: 'select', h: 'hand', p: 'pen', t: 'text', s: 'sticky', f: 'frame', a: 'arrow' }[k]; if (m === 'sticky' || m === 'frame' || m === 'arrow') { v.shape = m; v.setTool('shape'); syncTools('shape'); e.preventDefault(); } else if (m) { if (m === 'pen' && v.tool === 'pen') v.pen = v.pen === 'hl' ? 'pen' : 'hl'; v.setTool(m); syncTools(m); e.preventDefault(); } else if (k === 'r' || k === 'o' || k === 'l') { v.shape = { r: 'rect', o: 'ellipse', l: 'line' }[k]; v.setTool('shape'); syncTools('shape'); e.preventDefault(); } }
}
document.addEventListener('keyup', e => { if (e.code === 'Space' && cur) { cur.view.space = false; $('cv').style.cursor = ''; } });

/* "Send to Board" from another n0ise page: it leaves one picture in the shared hand-off store */
async function handoff() {
  if (!/[?&]from=/.test(location.search)) return;
  try {
    const { take } = await import('../handoff.js'), rec = await take('board'); if (!rec || !rec.blob) { toast('Nothing was waiting to be added'); return; }
    if (rec.meta && rec.meta.archive) { history.replaceState(null, '', location.pathname); await importFile(new File([rec.blob], 'family.n0board')); await new Promise(r => setTimeout(r, 300)); cur && cur.view.fit(); return; }
    const name = (rec.meta && rec.meta.name) || 'From n0ise'; const e = await lib.createBoard({ name }); history.replaceState(null, '', location.pathname); location.hash = e.id; await new Promise(r => setTimeout(r, 120));
    await addImageFile(new File([rec.blob], (rec.meta && rec.meta.file) || 'image.png', { type: rec.blob.type || 'image/png' })); cur && cur.view.fit();
  } catch { toast('Could not receive that picture. Try sending it again', { kind: 'error' }); }
}

/* offline: the service worker caches Board's pages and modules the first time they load (network first, cache when offline) */
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.n0board = { get cur() { return cur; }, get lib() { return lib; }, state, route, alive };
boot();
