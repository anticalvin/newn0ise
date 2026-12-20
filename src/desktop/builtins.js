// The desktop's own apps, drawn natively (no iframe): Files, Notes, Settings and About. Each builder gets (body, win, ctx) and returns {destroy?, focus?, show?, hide?}.
import { el, btn, ago, bytes, typing } from './util.js';
import { icon, WALLS, wallpaper } from './icons.js';
import { APPS, isMobile, byId, sandboxFor, allowFor } from './apps.js';
import { everything, openUrl } from './files.js';

export function buildFiles(body, win, ctx) {
  const wrap = el('div', 'column'), bar = el('div', 'toolbar'), split = el('div', 'split fill'), side = el('div', 'sidebar'), main = el('div', 'content'), foot = el('div', 'status', 'Loading…');
  const search = el('input'); search.type = 'search'; search.placeholder = 'Search'; search.setAttribute('aria-label', 'Search files'); search.className = 'stretch';
  body.append(wrap); wrap.append(bar, split, foot); split.append(side, main);
  let place = ctx.arg || 'recent', sel = null, data = null, dead = false;
  const places = [['recent', 'Recent', 'clock'], ['projects', 'Projects', 'core'], ['templates', 'Templates', 'folder'], ['creations', 'Creations', 'photo'], ['saves', 'Saves', 'disk'], ['notes', 'Notes', 'note'], ['apps', 'Apps', 'finder']].filter(([id]) => !(isMobile() && (id === 'projects' || id === 'templates' || id === 'saves'))); // Core projects, templates and saves are desktop only
  const openBtn = btn('Open', () => activate(sel), 'primary'), tab = btn('Open in n0ise', () => sel && ctx.openExternal(urlFor(sel)), '');
  bar.append(openBtn, tab, search); openBtn.disabled = tab.disabled = true;
  function urlFor(it) { const a = byId(it.app); return a && a.url ? openUrl(it, a.url) : null; }
  function items() {
    const q = search.value.trim().toLowerCase(); let list = [];
    const notes = ctx.store.state.notes.map(n => ({ kind: 'note', id: n.id, name: n.name, sub: (n.text.length) + ' characters', at: n.updated, app: 'notes' }));
    const apps = APPS.filter(a => !a.hidden && a.kind === 'page').map(a => ({ kind: 'app', id: a.id, name: a.name, sub: a.blurb || '', app: a.id }));
    if (place === 'recent') { const d = data || { projects: [], saves: [], creations: [] }; list = [...d.projects, ...d.saves, ...d.creations, ...notes].filter(x => x.at).sort((a, b) => b.at - a.at).slice(0, 30); if (!list.length) list = ctx.store.state.recent.map(r => ({ kind: 'recent', id: r.app + (r.arg || ''), name: r.name || (byId(r.app) || {}).name || r.app, sub: ago(r.at), app: r.app, arg: r.arg })).filter(x => byId(x.app)); }
    else if (place === 'projects') list = data ? data.projects : []; else if (place === 'templates') list = data ? data.templates : [];
    else if (place === 'creations') list = data ? data.creations : []; else if (place === 'saves') list = data ? data.saves : [];
    else if (place === 'notes') list = notes; else if (place === 'apps') list = apps;
    return q ? list.filter(x => (x.name + ' ' + (x.sub || '')).toLowerCase().includes(q)) : list;
  }
  const emptyText = { recent: 'Nothing here yet. Make something in Studio, Effects, Lab or Core and it shows up here.', projects: 'No Core projects yet. Open Core, make a project and it appears here.', templates: 'Templates could not be loaded.', creations: 'No creations yet. Tools hand their latest picture on to the next one, and it shows here.', saves: 'No saves yet.', notes: 'No notes. Use New note.', apps: '' };
  function iconFor(it) { return icon(it.kind === 'note' ? 'note' : it.kind === 'app' || it.kind === 'recent' ? (byId(it.app) || {}).icon || 'finder' : it.kind === 'save' ? 'disk' : it.kind === 'template' ? 'folder' : (byId(it.app) || {}).icon || 'photo'); }
  function draw() {
    side.replaceChildren(el('h5', '', 'Places'));
    for (const [id, label, ic] of places) { const b = btn('', () => { place = id; sel = null; draw(); }, place === id ? 'selected' : ''); b.append(icon(ic), el('span', '', label)); if (place === id) b.setAttribute('aria-current', 'true'); side.append(b); }
    const list = items(), grid = el('div', 'gridfiles'); grid.setAttribute('role', 'listbox'); grid.setAttribute('aria-label', 'Files');
    for (const it of list) {
      const b = btn('', null, 'file' + (sel === it ? ' selected' : ''), { role: 'option', 'aria-selected': sel === it ? 'true' : 'false' });
      if (it.thumb) { const im = el('img'); im.alt = ''; im.src = it.thumb; im.className = 'thumb'; b.append(im); } else b.append(iconFor(it));
      b.append(el('span', 'fname', it.name), el('span', 'fsub', it.sub || (it.at ? ago(it.at) : '')));
      b.addEventListener('contextmenu',e=>{
        select(it,grid,b);
        ctx.contextAt(e,b,[['Open',()=>activate(it)],['Open in new tab',()=>ctx.openExternal(urlFor(it)),null,!urlFor(it)]]);
      });
      b.addEventListener('click', () => { const coarse = matchMedia('(pointer:coarse)').matches; if (sel === it || coarse) { activate(it); return; } select(it, grid,b); });
      b.addEventListener('dblclick', () => activate(it));
      b.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); activate(it); } });
      grid.append(b);
    }
    if (!list.length) grid.append(el('p', 'muted pad', data ? emptyText[place] || '' : 'Loading…'));
    main.replaceChildren(grid); foot.textContent = data ? list.length + ' item' + (list.length === 1 ? '' : 's') + (sel ? ' · ' + sel.name : '') : 'Loading…';
    openBtn.disabled = !sel; tab.disabled = !sel || !urlFor(sel);
  }
  function select(it, grid,selected) { sel = it; grid.querySelectorAll('.file').forEach((x, i) => { const on = x === selected; x.classList.toggle('selected', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); }); foot.textContent = it.name + (it.sub ? ' · ' + it.sub : ''); openBtn.disabled = false; tab.disabled = !urlFor(it); }
  function activate(it) {
    if (!it) return;
    if (it.kind === 'note') ctx.openApp('notes', it.id);
    else if (it.kind === 'recent') ctx.openApp(it.app, it.arg || null);
    else ctx.openApp(it.app, it.start ? { start: it.start } : null, it.kind === 'app' ? null : it.name);
  }
  search.addEventListener('input', draw);
  win.refresh = () => { if (dead) return; everything().then(d => { if (!dead) { data = d; draw(); } }); };
  win.setPlace = p => { place = p; sel = null; draw(); };
  draw(); win.refresh();
  const onVis = () => { if (!document.hidden) win.refresh(); }; document.addEventListener('visibilitychange', onVis);
  const onStore = e => { if (e.key && (e.key.startsWith('n0.save.') || e.key === 'n0ise.projects')) win.refresh(); }; addEventListener('storage', onStore);
  return { destroy() { dead = true; document.removeEventListener('visibilitychange', onVis); removeEventListener('storage', onStore); }, show() { win.refresh(); }, focus() { win.refresh(); } };
}

export function buildNotes(body, win, ctx) {
  let n = ctx.arg ? ctx.store.note(ctx.arg) : null; if (!n) n = ctx.store.newNote();
  if (!n) { body.append(el('p', 'sheet', 'Too many notes. Delete one in Files first.')); return {}; }
  win.arg = n.id; ctx.setTitle(win, n.name);
  const wrap = el('div', 'column'), bar = el('div', 'toolbar'), name = el('input'), txt = el('textarea', 'editor fill'), foot = el('div', 'status');
  name.value = n.name; name.maxLength = 80; name.setAttribute('aria-label', 'Note name'); name.className = 'stretch'; txt.value = n.text; txt.maxLength = 40000; txt.setAttribute('aria-label', 'Note text'); txt.spellcheck = true;
  const upd = () => { n.name = name.value.trim() || 'Untitled.txt'; n.text = txt.value; n.updated = Date.now(); ctx.setTitle(win, n.name); foot.textContent = txt.value.length + ' characters · saved in this browser'; ctx.store.save(); };
  name.addEventListener('input', upd); txt.addEventListener('input', upd);
  bar.append(name, btn('Delete', () => ctx.confirm('Delete this note? This cannot be undone.', 'Delete', () => { ctx.store.removeNote(n.id); ctx.closeWindow(win); ctx.refreshFiles(); }), '', { title: 'Delete note' }));
  wrap.append(bar, txt, foot); body.append(wrap); foot.textContent = txt.value.length + ' characters · saved in this browser';
  return { focus() { txt.focus({ preventScroll: true }); }, destroy() { ctx.store.flush(); ctx.refreshFiles(); } };
}

export function buildSettings(body, win, ctx) {
  const p = el('div', 'sheet scroll'), s = ctx.store.state;
  p.append(el('h1', '', 'Settings'), el('div', 'muted', 'Orchard OS · ' + ctx.version));
  p.append(el('h2', '', 'Wallpaper'));
  const grid = el('div', 'wallgrid'); p.append(grid);
  const drawWalls = () => { grid.replaceChildren(); WALLS.forEach((w, i) => { const b = btn('', () => { s.wall = i; ctx.applyPrefs(); drawWalls(); }, i === s.wall ? 'selected' : '', { 'aria-pressed': i === s.wall ? 'true' : 'false', 'aria-label': w[0] }); const im = el('img'); im.alt = ''; im.src = wallpaper(i); b.append(im, el('span', '', w[0])); grid.append(b); }); }; drawWalls();
  p.append(el('h2', '', 'Appearance'));
  const toggle = (key, label, sub) => { const r = el('label', 'row toggle'), c = el('input'); c.type = 'checkbox'; c.checked = !!s.prefs[key]; c.addEventListener('change', () => { s.prefs[key] = c.checked; ctx.applyPrefs(); }); const t = el('span', 'stretch'); t.append(el('b', '', label)); if (sub) t.append(el('div', 'muted', sub)); r.append(c, t); return r; };
  p.append(toggle('dark', 'Dark window interiors', 'For the desktop\'s own apps. n0ise tools keep their own look.'), toggle('reduce', 'Reduce motion', 'Also follows your system setting.'), toggle('magnify', 'Magnify dock icons', 'On devices with a mouse.'), toggle('sound', 'Interface sounds'));
  p.append(el('h2', '', 'What each app may do'), el('p', 'muted', 'Every n0ise tool runs in a sandboxed frame inside this desktop. These are the permissions each one was given, and why.'));
  const tbl = el('div', 'sbx');
  for (const a of APPS.filter(x => x.kind === 'page')) { const r = el('div', 'sbxrow'); r.append(icon(a.icon), el('b', '', a.name)); const d = el('div', 'muted'); d.textContent = sandboxFor(a).replace(/allow-/g, '') + (allowFor(a) ? ' · ' + allowFor(a) : ''); r.append(d); tbl.append(r); }
  p.append(tbl);
  p.append(el('h2', '', 'Storage'), el('p', 'muted', 'Window layout, wallpaper and notes are kept in this browser only. Projects stay with the app that made them.'));
  p.append(btn('Reset desktop', () => ctx.confirm('Reset the desktop layout, wallpaper and notes? Projects in other apps are not touched.', 'Reset', () => ctx.reset())));
  body.append(p); return {};
}

export function buildAbout(body, win, ctx) {
  const p = el('div', 'sheet center'); const a = icon('brand'); a.classList.add('aboutlogo');
  p.append(a, el('h1', '', 'Orchard OS'), el('b', '', 'Version ' + ctx.version), el('p', '', 'Designed in the Foreshore. Stand sold separately.'), el('p', 'muted', 'Window look from the Rotten Orchard demo. Original icons and wallpapers. Every app runs in a sandboxed frame.'),
    btn('Settings', () => ctx.openApp('settings'))); body.append(p); return {};
}
export const NATIVE = { files: buildFiles, notes: buildNotes, settings: buildSettings, about: buildAbout };
