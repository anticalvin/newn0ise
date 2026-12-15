// Board app: the library (recents, folders, favourites, search, trash) and the canvas editor chrome. Phone first.
import { Library, MemoryKV } from './store.js';
import { IDBKV } from './idb.js';
import { Board, uid } from './doc.js';
import { View, COLORS } from './view.js';
import { drawBoard, fitCamera, contentBox, measureText } from './render.js';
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
  if (!sheetEl) return; const { s, sc, prev } = sheetEl; sheetEl = null; s.classList.remove('in'); sc.classList.remove('in');
  setTimeout(() => { s.remove(); sc.remove(); }, 260); if (prev && prev.isConnected) try { prev.focus({ preventScroll: true }); } catch { /* gone */ } cb && cb();
}
/** open a bottom sheet; body is a function (sheet element) that fills it. Dragging the grab handle down closes it. */
function openSheet(title, fill) {
  if (sheetEl) closeSheet();
  const root = $('sheetRoot'), sc = document.createElement('div'), s = document.createElement('div'); sc.className = 'scrim'; s.className = 'sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title);
  s.innerHTML = `<div class="grab"></div><h2>${esc(title)}</h2>`; root.append(sc, s); fill(s);
  sheetEl = { s, sc, prev: document.activeElement }; sc.onclick = () => closeSheet();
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
    if (cur) await flush();
    const a = await lib.exportBoards(ids), blob = archiveToBlob(a); await saveBlob(blob, fileName(name));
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
    empty.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === 'new' ? newBoard() : $('fileBoard').click());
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
async function newBoard() { const e = await lib.createBoard({ name: 'Untitled', folder: state.view === 'library' ? state.folder : null }); location.hash = e.id; }
function wireLibrary() {
  $('newBoard').onclick = newBoard; $('importBtn').onclick = () => $('fileBoard').click();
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
  if (id) { if (cur && cur.id === id) return; await openBoard(id); } else { if (cur) await closeBoard(); showLib(); }
}
function showLib() { $('ed').hidden = true; $('lib').hidden = false; document.title = 'n0ise / board'; renderLib(); }

/* ---------- editor ---------- */
let cur = null; // {id, board, view, entry, dirty, saving, timer, draftT}
const images = (() => {
  const map = new Map(), pending = new Set(), bad = new Set();
  return {
    get(h) { if (!h) return null; if (map.has(h)) return map.get(h); if (!pending.has(h) && !bad.has(h)) { pending.add(h); (async () => { try { const a = await lib.getAsset(h); if (!a) throw 0; const bm = await createImageBitmap(new Blob([a.bytes], { type: a.mime })); map.set(h, bm); } catch { bad.add(h); } pending.delete(h); cur && cur.view.invalidate(); })(); } return null; },
    missing(h) { return bad.has(h); }, put(h, bm) { map.set(h, bm); },
  };
})();
async function openBoard(id) {
  if (cur) await closeBoard();
  const l = await lib.loadDoc(id);
  if (!l) { toast('That board is not on this device. It may have been deleted', { kind: 'error' }); history.replaceState(null, '', location.pathname + location.search); showLib(); return; }
  const board = new Board(l.doc); for (const o of board.leaves()) if (o.type === 'text') { const m = measureText(o); o.w = m.w; o.h = m.h; }
  $('lib').hidden = true; $('ed').hidden = false; document.title = l.entry.name + ' · n0ise board';
  const view = new View({ canvas: $('cv'), board, images });
  cur = { id, board, view, entry: l.entry, dirty: false, last: 0 };
  view.onSelect = ids => syncChrome(); view.onTool = t => syncTools(t); view.onCamera = c => { $('zfit').textContent = Math.round(c.z * 100) + '%'; clearTimeout(cur?.camT); if (cur) cur.camT = setTimeout(() => markDirty(true), 800); positionEditor(); };
  view.onChange = () => syncChrome(); view.onHaptic = hap; view.onEditText = openTextEditor; view.onEditEnd = () => closeTextEditor();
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
  if (!cur) return; cur.dirty = true; setSave(camOnly ? 'Saved' : 'Saving…');
  const c = cur; clearTimeout(c.draftT); c.draftT = setTimeout(() => { if (cur === c) lib.writeDraft(c.id, c.board.toJSON()); }, 160);
  clearTimeout(c.timer); c.timer = setTimeout(() => save(), 900);
}
async function save(final = false) {
  const c = cur; if (!c || c.saving) { if (c && c.saving) c.again = true; return; } if (!c.dirty) return;
  c.saving = true; c.dirty = false; clearTimeout(c.timer);
  let thumb = null; try { thumb = makeThumb(c.board); } catch { /* keep the old one */ }
  const r = await lib.saveDoc(c.id, c.board.toJSON(), thumb); c.saving = false;
  if (!r.ok) { c.dirty = true; if (cur === c) { setSave(r.reason === 'quota' ? 'Storage full. Export to keep your work' : 'Could not save. Retrying', 'error'); if (r.reason === 'quota') { if (!c.warned) { c.warned = 1; toast('This device is out of storage, so the latest changes are not saved. Export this board, then free some space', { kind: 'error', ms: 8000, action: { label: 'Export', run: () => exportIds([c.id], c.board.name) } }); } } else c.timer = setTimeout(() => save(), 4000); } return; }
  c.warned = 0; c.entry = r.entry; if (cur === c) setSave('Saved');
  if (c.again || c.dirty) { c.again = false; save(); }
}
async function flush() { if (!cur) return; clearTimeout(cur.timer); cur.dirty = true; const c = cur; while (c.saving) await new Promise(r => setTimeout(r, 20)); await save(true); }
async function closeBoard() {
  const c = cur; if (!c) return; closeTextEditor(); await flush(); c.view.destroy(); cur = null; $('ctx').hidden = true; $('style').hidden = true; $('shapes').hidden = true;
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
  $('tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; hideChrome(); if (b.dataset.tool) { const t = b.dataset.tool; if (t === 'shape') { if (cur.view.tool === 'shape') toggleShapes(); else { cur.view.setTool('shape'); toggleShapes(true); } } else cur.view.setTool(t); } else if (b.id === 'addImage') $('fileImage').click(); else if (b.id === 'styleBtn') toggleStyle(); };
  $('fileImage').onchange = async e => { for (const f of [...e.target.files]) await addImageFile(f); e.target.value = ''; };
  $('zin').onclick = () => cur.view.zoomBy(1.5); $('zout').onclick = () => cur.view.zoomBy(1 / 1.5);
  $('zfit').onclick = () => openSheet('View', s => items(s, [{ icon: 'fit', label: 'Fit everything', run: () => cur.view.fit() }, { icon: 'fit', label: 'Zoom to 100%', run: () => { const v = cur.view, [wx, wy] = v.toWorld(v.W / 2, v.H / 2); v.flyTo({ z: 1, x: wx - v.W / 2, y: wy - v.H / 2 }); } }, { icon: 'fit', label: 'Zoom to selection', run: () => cur.view.fit([...cur.view.sel]) }]));
  $('doneEdit').onclick = () => closeTextEditor();
  $('shapes').onclick = e => { const b = e.target.closest('[data-shape]'); if (!b) return; cur.view.shape = b.dataset.shape; cur.view.setTool('shape'); toggleShapes(false); syncTools('shape'); };
  document.addEventListener('keydown', keys);
  document.addEventListener('paste', async e => { if (!cur || e.target.closest('input,textarea')) return; const f = [...(e.clipboardData?.files || [])].find(f => /^image\//.test(f.type)); if (f) { e.preventDefault(); await addImageFile(f); } else if (clip) { e.preventDefault(); pasteClip(); } });
  new ResizeObserver(() => cur && positionEditor()).observe(document.body);
  if (window.visualViewport) visualViewport.addEventListener('resize', () => cur && cur.view.editing && ensureVisible());
}
function hideChrome() { $('style').hidden = true; $('shapes').hidden = true; }
function syncTools(t) {
  for (const b of $('tools').querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === t));
  $('tools').querySelector('[data-tool=shape] svg').innerHTML = IC[cur?.view.shape || 'rect'] || IC.rect;
  $('cv').dataset.tool = t; $('cv').style.cursor = t === 'hand' ? 'grab' : t === 'select' ? 'default' : 'crosshair';
  const sh = $('shapes'); sh.innerHTML = ['rect', 'ellipse', 'line', 'arrow'].map(s => `<button type="button" role="menuitemradio" aria-checked="${cur?.view.shape === s}" data-shape="${s}" aria-label="${s[0].toUpperCase() + s.slice(1)}">${ic(s)}</button>`).join('');
}
function toggleShapes(on) { const s = $('shapes'); s.hidden = on === undefined ? !s.hidden : !on; }

/* style panel: edits the selection, or the defaults for the next thing you make */
function toggleStyle() { const s = $('style'); if (!s.hidden) { s.hidden = true; return; } $('shapes').hidden = true; renderStyle(); s.hidden = false; }
function renderStyle() {
  const v = cur.view, ls = v.selLeaves(), one = ls[0], st = v.style, tx = ls.length && ls.every(o => o.type === 'text'), kinds = new Set(ls.map(o => o.type));
  const stroke = one ? (one.type === 'text' ? one.color : one.stroke) : st.stroke, fill = one ? one.fill : st.fill, sw = one && one.sw ? one.sw * v.cam.z : (v.tool === 'pen' ? st.inkSw : st.sw);
  const sw1 = (c, on, none) => `<button type="button" role="radio" aria-checked="${on}" data-c="${c}" class="${none ? 'none' : ''}" style="--c:${none ? 'transparent' : c}" aria-label="${none ? 'No fill' : c}"></button>`;
  const hasFill = !ls.length || [...kinds].some(k => k === 'rect' || k === 'ellipse'); const hasSw = !ls.length || [...kinds].some(k => k !== 'text' && k !== 'image' || k === 'image');
  $('style').innerHTML = `<div><h3>${tx ? 'Colour' : 'Stroke'}</h3><div class="swatches" role="radiogroup" data-k="stroke">${COLORS.map(c => sw1(c, c === stroke)).join('')}</div></div>`
    + (hasFill ? `<div><h3>Fill</h3><div class="swatches" role="radiogroup" data-k="fill">${sw1('none', fill === 'none', true)}${COLORS.map(c => sw1(c, c === fill)).join('')}</div></div>` : '')
    + (tx ? `<div><h3>Text</h3><div class="seg2" role="radiogroup" data-k="font">${['sans', 'serif', 'mono'].map(f => `<button type="button" role="radio" aria-checked="${one.font === f}" data-v="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div> <div class="seg2" role="radiogroup" data-k="align">${['left', 'center', 'right'].map(f => `<button type="button" role="radio" aria-checked="${one.align === f}" data-v="${f}">${f[0].toUpperCase() + f.slice(1, 3)}</button>`).join('')}</div><div class="seg2" data-k="tsize"><button type="button" data-v="-1" aria-label="Smaller">A−</button><button type="button" data-v="1" aria-label="Larger">A+</button></div></div>`
      : `<div><h3>${v.tool === 'pen' && !ls.length ? 'Pen size' : 'Width'}</h3><div class="seg2" role="radiogroup" data-k="sw">${[[2, 'S'], [4, 'M'], [8, 'L'], [16, 'XL']].map(([w, l]) => `<button type="button" role="radio" aria-checked="${Math.abs(sw - w) < 1}" data-v="${w}">${l}</button>`).join('')}</div></div>`)
    + (ls.length ? `<div><h3>Opacity</h3><input type="range" min="10" max="100" value="${Math.round((one.opacity ?? 1) * 100)}" aria-label="Opacity" data-k="opacity"></div>` : '');
  void hasSw;
}
document.addEventListener('click', e => {
  const p = e.target.closest('#style'); if (!p) return; const v = cur.view, kb = e.target.closest('[data-k]'), btn = e.target.closest('button'); if (!btn || !kb) return; const k = kb.dataset.k;
  if (k === 'stroke' || k === 'fill') { const c = btn.dataset.c; if (k === 'stroke') { v.style.stroke = c; v.setStyle({ stroke: c }); } else { v.style.fill = c; v.setStyle({ fill: c }); } }
  else if (k === 'sw') { const w = +btn.dataset.v; if (v.sel.size) v.setStyle({ sw: w / v.cam.z }); if (v.tool === 'pen' || !v.sel.size) v.style.inkSw = w; v.style.sw = w / (v.sel.size ? 1 : 1); }
  else if (k === 'font') v.apply((ids, ls) => { for (const o of ls) { const n = { ...o, font: btn.dataset.v }; v.board.set(o.id, { font: btn.dataset.v, ...measureText(n) }); } });
  else if (k === 'align') v.setStyle({ align: btn.dataset.v });
  else if (k === 'tsize') v.apply((ids, ls) => { for (const o of ls) { const size = Math.max(4, Math.round(o.size * (btn.dataset.v > 0 ? 1.2 : 1 / 1.2))); v.board.set(o.id, { size, ...measureText({ ...o, size }) }); } });
  hap(); renderStyle(); updateSwatch();
});
document.addEventListener('input', e => { if (e.target.dataset?.k === 'opacity' && cur) cur.view.setStyle({ opacity: e.target.value / 100 }); });
function updateSwatch() { document.getElementById('swatch').style.setProperty('--sw', cur?.view.style.stroke || '#ede8df'); }

/* selection bar */
function syncChrome() {
  if (!cur) return; const v = cur.view, b = cur.board;
  $('undo').disabled = !b.canUndo(); $('redo').disabled = !b.canRedo(); updateSwatch();
  const ctx = $('ctx'), sel = [...v.sel];
  if (!sel.length || v.editing) { ctx.hidden = true; if (!$('style').hidden) renderStyle(); return; }
  const groupable = sel.length > 1, isGroup = sel.some(i => b.get(i)?.type === 'group'), locked = v.selLocked();
  const B = (id, icon, label, extra = '') => `<button type="button" data-a="${id}" aria-label="${label}" ${extra}>${ic(icon)}</button>`;
  ctx.innerHTML = B('dup', 'copy', 'Duplicate') + (groupable ? B('group', 'group', 'Group') : '') + (isGroup ? B('ungroup', 'ungroup', 'Ungroup') : '') + '<hr>' + B('front', 'front', 'Bring to front') + B('back', 'back', 'Send to back') + B('lock', 'lock', locked ? 'Unlock' : 'Lock', `aria-pressed="${locked}"`) + '<hr>' + B('del', 'trash', 'Delete', 'class="danger"');
  ctx.hidden = false; if (!$('style').hidden) renderStyle();
}
$('ctx').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b || !cur) return; const v = cur.view, a = b.dataset.a; hap();
  if (a === 'dup') v.dup(); else if (a === 'group') v.group(); else if (a === 'ungroup') v.ungroup(); else if (a === 'front') v.order('front'); else if (a === 'back') v.order('back'); else if (a === 'lock') v.lock(!v.selLocked()); else if (a === 'del') { const n = v.sel.size; v.del(); toast('Deleted ' + n + (n > 1 ? ' items' : ' item'), { action: { label: 'Undo', run: () => cur.board.undo() } }); }
  syncChrome();
};

/* text editing overlay */
let editObj = null;
function openTextEditor(o) {
  editObj = o; const ta = $('texted'), v = cur.view; ta.hidden = false; ta.value = o.text || ''; $('doneEdit').hidden = false; $('more').hidden = true; $('undo').hidden = $('redo').hidden = true;
  positionEditor(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ensureVisible();
  ta.oninput = () => { fitEditor(); };
  ta.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTextEditor(); } };
  v.invalidate();
}
function positionEditor() {
  if (!editObj) return; const ta = $('texted'), v = cur.view, o = editObj; const [sx, sy] = v.toScreen(o.x, o.y);
  Object.assign(ta.style, { left: sx + 'px', top: sy + 'px', fontSize: o.size * v.cam.z + 'px', color: o.color || o.stroke, textAlign: o.align || 'left', fontFamily: getComputedStyleFont(o.font) });
  ta.style.transform = o.r ? `rotate(${o.r}rad)` : ''; fitEditor();
}
const fonts = { sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' };
const getComputedStyleFont = f => fonts[f] || fonts.sans;
function fitEditor() { const ta = $('texted'); ta.style.width = '10px'; ta.style.height = '10px'; ta.style.width = Math.max(ta.scrollWidth + 6, 24) + 'px'; ta.style.height = ta.scrollHeight + 'px'; }
function ensureVisible() { if (!editObj) return; const v = cur.view, vv = window.visualViewport, h = vv ? vv.height : innerHeight, [, sy] = v.toScreen(editObj.x, editObj.y); if (sy > h - 140 || sy < 70) v.panBy(0, h * 0.35 - sy); }
function closeTextEditor() {
  if (!editObj) return; const o = editObj, ta = $('texted'), text = ta.value; editObj = null; ta.hidden = true; ta.blur(); $('doneEdit').hidden = true; $('more').hidden = false; $('undo').hidden = $('redo').hidden = false;
  cur.view.endEdit(o, text); syncChrome();
}

/* images */
async function addImageFile(file, sx, sy) {
  if (!cur) return;
  try {
    if (!/^image\//.test(file.type) && !/\.(png|jpe?g|webp|gif|avif|heic)$/i.test(file.name)) throw new ArchiveError('That is not an image. Use PNG, JPEG, WebP, GIF or AVIF');
    let bm; try { bm = await createImageBitmap(file); } catch { throw new ArchiveError('This browser cannot read that image. Try a PNG or JPEG'); }
    let blob = file, w = bm.width, h = bm.height; const big = Math.max(w, h) > 4096, keep = /^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) && file.size < 9 * 1048576 && !big;
    if (!keep) { const k = Math.min(1, 4096 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bm, 0, 0, w, h); bm.close && bm.close(); blob = await new Promise(r => c.toBlob(r, file.type === 'image/png' ? 'image/png' : 'image/jpeg', .9)); if (!blob) throw new ArchiveError('Could not prepare that image'); bm = await createImageBitmap(blob); }
    const bytes = new Uint8Array(await blob.arrayBuffer()), hash = await lib.putAsset(bytes, file.name); images.put(hash, bm);
    const rect = $('cv').getBoundingClientRect(); cur.view.addImage(hash, w, h, sx != null ? sx - rect.left : undefined, sy != null ? sy - rect.top : undefined); hap();
  } catch (e) { toast(e instanceof ArchiveError ? e.message : 'Could not add that image. ' + (e && /quota/i.test(e.name) ? 'This device is out of storage' : 'Try another file'), { kind: 'error' }); }
}

/* board menu and export */
function boardMenu() {
  const v = cur.view, b = cur.board;
  openSheet(b.name, s => items(s, [
    { icon: 'fit', label: 'Fit everything', run: () => v.fit() },
    { icon: 'grid', label: 'Background', hint: { dots: 'Dots', grid: 'Grid', plain: 'Plain' }[b.bg], run: () => { const n = { dots: 'grid', grid: 'plain', plain: 'dots' }[b.bg]; b.transact(() => b.setMeta({ bg: n })); toast('Background: ' + n); } },
    { icon: 'export', label: 'Export .n0board', hint: 'Editable', run: () => exportIds([cur.id], b.name) },
    { icon: 'image', label: 'Export PNG', run: exportPNG },
    { icon: 'copy', label: 'Duplicate board', run: async () => { await flush(); const n = await lib.duplicate(cur.id); toast('Duplicated', { action: { label: 'Open', run: () => { location.hash = n.id; } } }); } },
    { icon: 'star', label: cur.entry.fav ? 'Remove star' : 'Star', run: async () => { cur.entry = await lib.favourite(cur.id); toast(cur.entry.fav ? 'Starred' : 'Star removed'); } },
    { icon: 'trash', label: 'Move to trash', danger: true, run: () => confirmSheet('Move to trash?', '“' + b.name + '” goes to the trash. You can restore it from the library.', 'Move to trash', async () => { const id = cur.id; await closeBoard(); await lib.trash(id); location.hash = ''; }, true) },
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
function pasteClip() {
  if (!clip) return; const map = new Map(), v = cur.view, d = 28 / v.cam.z, made = []; for (const o of clip) map.set(o.id, uid(o.type === 'group' ? 'g' : 'o'));
  cur.board.transact(b => { for (const o of clip) { const n = JSON.parse(JSON.stringify(o)); n.id = map.get(o.id); if (n.parent) { if (map.has(n.parent)) n.parent = map.get(n.parent); else delete n.parent; } if (n.kids) n.kids = n.kids.map(k => map.get(k)); if (n.type !== 'group') { n.x += d; n.y += d; if (n.type === 'line') { n.x2 += d; n.y2 += d; } } b.add(n); if (!n.parent) made.push(n.id); } }); v.setSel(made); v.onChange && v.onChange();
}
function keys(e) {
  if (!cur || e.target.closest('input,textarea,[contenteditable]') || sheetEl) return; const v = cur.view, mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (e.code === 'Space' && !e.repeat) { v.space = true; $('cv').style.cursor = 'grab'; e.preventDefault(); return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? cur.board.redo() : cur.board.undo(); v.setSel([...v.sel]); }
  else if (mod && k === 'y') { e.preventDefault(); cur.board.redo(); v.setSel([...v.sel]); }
  else if (mod && k === 'd') { e.preventDefault(); v.dup(); } else if (mod && k === 'a') { e.preventDefault(); v.selectAll(); }
  else if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? v.ungroup() : v.group(); } else if (mod && k === 'c') copySel(); else if (mod && k === 'x') { copySel(); v.del(); }
  else if (mod && k === 's') { e.preventDefault(); flush().then(() => toast('Saved')); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); v.del(); }
  else if (e.key === 'Escape') { if (!$('style').hidden || !$('shapes').hidden) hideChrome(); else if (v.sel.size) v.setSel([]); else v.setTool('select'); }
  else if (e.key.startsWith('Arrow') && v.sel.size) { e.preventDefault(); const s = e.shiftKey ? 10 : 1; v.nudge(e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0); }
  else if (!mod && k === '0') v.fit(); else if (!mod && (k === '=' || k === '+')) v.zoomBy(1.4); else if (!mod && k === '-') v.zoomBy(1 / 1.4);
  else if (!mod) { const m = { v: 'select', h: 'hand', p: 'pen', t: 'text' }[k]; if (m) { v.setTool(m); e.preventDefault(); } else if (k === 'r' || k === 'o' || k === 'l') { v.shape = { r: 'rect', o: 'ellipse', l: 'line' }[k]; v.setTool('shape'); syncTools('shape'); e.preventDefault(); } }
}
document.addEventListener('keyup', e => { if (e.code === 'Space' && cur) { cur.view.space = false; $('cv').style.cursor = ''; } });

/* "Send to Board" from another n0ise page: it leaves one picture in the shared hand-off store */
async function handoff() {
  if (!/[?&]from=/.test(location.search)) return;
  try {
    const { take } = await import('../handoff.js'), rec = await take('board'); if (!rec || !rec.blob) { toast('Nothing was waiting to be added'); return; }
    const name = (rec.meta && rec.meta.name) || 'From n0ise'; const e = await lib.createBoard({ name }); history.replaceState(null, '', location.pathname); location.hash = e.id; await new Promise(r => setTimeout(r, 120));
    await addImageFile(new File([rec.blob], (rec.meta && rec.meta.file) || 'image.png', { type: rec.blob.type || 'image/png' })); cur && cur.view.fit();
  } catch { toast('Could not receive that picture. Try sending it again', { kind: 'error' }); }
}

/* offline: the service worker caches Board's pages and modules the first time they load (network first, cache when offline) */
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.n0board = { get cur() { return cur; }, get lib() { return lib; }, state, route };
boot();
