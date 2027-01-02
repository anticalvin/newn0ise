// The desktop shell: menu bar, desktop icons, dock, launcher/search, menus, dialogs, toasts, keyboard routing, the host protocol with the room, and persistence of the layout.
import { el, btn, clamp, typing, flags, reducedMotion } from './util.js';
import { icon, wallpaper, WALLS } from './icons.js';
import { APPS, byId, isMobile, neuralDesktop, mzanziDesktop } from './apps.js';
import { createStore } from './store.js';
import {WALLPAPER_MESSAGE,DESKTOP_STORAGE_KEY,savedWallpaper} from './wallpaper-bridge.js';
import { createWM } from './wm.js';
import { mountPage, resolveAppUrl } from './frame.js';
import { NATIVE } from './builtins.js';

export const VERSION = '1.0.0';
const $ = s => document.querySelector(s);

export function start({ storage = localStorage } = {}) {
  const desk = $('#desk'), layer = $('#wins'), dock = $('#dock'), dockwrap = $('.dockwrap'), menubar = $('#menubar'), embedded = parent !== window;
  const neural=neuralDesktop(),mzanzi=mzanziDesktop(),scope=mzanzi?'.mzanzi':neural?'.neural':'';
  // Scoped desktop state must never sanitize/write the existing Room desktop's
  // window layout or notes, which may include apps absent from this variant.
  const rawStorage=storage;
  if(scope)storage={getItem:k=>rawStorage.getItem(k+scope),setItem:(k,v)=>rawStorage.setItem(k+scope,v)};
  const layoutKey='orchard.layout'+scope,layoutStore=scope?rawStorage:localStorage;
  if(scope){const apps=menubar.querySelector('a[href="hub.html"]');apps?.addEventListener('click',e=>{e.preventDefault();openLauncher();});}
  const known = new Set(APPS.map(a => a.id).concat(['note']));
  let noticeTimer = 0, menu = null, overlay = null, hostActive = true, audio = null;
  const toast = s => { const n = $('#notice'); n.textContent = s; n.classList.add('show'); clearTimeout(noticeTimer); noticeTimer = setTimeout(() => n.classList.remove('show'), 2600); };
  const store = createStore(storage, known, toast);
  const narrow = () => innerWidth <= 680 || innerHeight <= 460;
  const work = () => {
    const top = menubar.offsetHeight, wr = dockwrap.getBoundingClientRect(), bottom = narrow() ? Math.max(top + 120, wr.top - 4) : Math.max(top + 160, wr.top - 6);
    return { x: 0, y: top, w: desk.clientWidth, h: Math.max(120, Math.round(bottom - top)) };
  };
  const dockTarget = id => { const b = dock.querySelector(`[data-app="${id}"]`); if (!b) return null; const r = b.getBoundingClientRect(), d = desk.getBoundingClientRect(); return { x: r.left - d.left + r.width / 2, y: r.top - d.top + r.height / 2 }; };
  function tone(f = 520, d = .05) { if (!store.state.prefs.sound || reducedMotion()) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.03, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + d + .02); } catch (e) { /* no audio */ } }

  /* ---------- window manager ---------- */
  const wm = createWM({
    layer, work, narrow, dockTarget,
    onChange() { store.state.windows = wm.serialize(); store.save(); syncChrome(); },
    onFocus(w) { syncChrome(); },
  });
  function syncChrome() {
    const w = wm.active; $('#activeMenu').textContent = w ? w.title : 'Orchard OS';
    for (const b of dock.querySelectorAll('[data-app]')) { const wins = wm.all().filter(x => x.app === b.dataset.app); b.classList.toggle('running', wins.length > 0); b.classList.toggle('front', !!w && w.app === b.dataset.app); b.setAttribute('aria-pressed', !!w && w.app === b.dataset.app ? 'true' : 'false'); }
    desk.dataset.windows = String(wm.count()); if (embedded) parent.postMessage({ type: 'n0.desktop.title', title: w ? w.title : 'Orchard OS' }, location.origin);
  }

  const base = {
    store, version: VERSION,
    openApp, openExternal, applyPrefs, contextAt, setTitle: (w, t) => wm.setTitle(w, t), closeWindow: w => wm.close(w), refreshFiles: () => { const f = wm.get('files'); f && f.refresh && f.refresh(); },
    confirm: askConfirm, reset() { for (const w of wm.all()) wm.close(w); store.reset(); layout={};saveLayout();arrange();applyPrefs(); toast('Desktop reset'); },
  };
  let betaOpen=false;
  function unlock(next){
    modal((box,close)=>{
      const form=el('form'), pass=el('input'), error=el('p','muted');
      pass.type='password';pass.placeholder='Beta password';pass.autocomplete='off';
      pass.setAttribute('aria-label','Core beta password');
      pass.style.cssText='width:100%;padding:10px;margin-top:12px';
      const submit=btn('Unlock',()=>form.requestSubmit(),'primary');
      const row=el('div','row end');
      row.append(btn('Cancel',close),submit);
      form.append(el('h2','','Core · Private beta'),el('p','muted','Unlock Core for this desktop session.'),pass,error,row);
      form.onsubmit=e=>{
        e.preventDefault();
        if(pass.value!=='Kloof-409'){error.textContent='Incorrect password';pass.select();return}
        betaOpen=true;close();next();
      };
      box.append(form);pass.focus();
    });
    return null;
  }
  function openExternal(url) {
    if(!betaOpen&&url&&/core\.html(?:[?#]|$)/.test(url))return unlock(()=>openExternal(url));
 if (!url) return; try { const u = resolveAppUrl(url); window.open(u.href, '_blank', 'noopener'); } catch (e) { toast(e.message); } }
  function pageUrl(a, arg) { let url = a.url; if (arg && arg.start) url += (url.includes('?') ? '&' : '?') + 'start=' + encodeURIComponent(arg.start); return url; }
  function openApp(id, arg, name, state) {
    const app = byId(id === 'note' ? 'notes' : id); if (!app) { toast('Unknown app'); return null; }
    if(app.kind==='mzanzi'){if(mzanzi&&embedded&&hostActive)parent.postMessage({type:'n0.desktop.mzanzi-open',app:app.id,request:crypto.randomUUID()},location.origin);return null;}
    if(app.kind==='neural'){if(neural&&embedded)parent.postMessage({type:'n0.desktop.neural-open',app:app.id,request:crypto.randomUUID()},location.origin);return null;}
    if(app.id==='core'&&!betaOpen)return state?null:unlock(()=>openApp(id,arg,name));
    tone(540);
    const argStr = typeof arg === 'string' ? arg : null;
    let key = app.id;
    let noteArg = argStr;
    if (app.id === 'notes') {
      if (!noteArg) { const open = wm.all().find(w => w.app === 'notes'); if (open) { wm.focus(open); return open; } const last = store.state.notes.slice().sort((a, b) => b.updated - a.updated)[0]; noteArg = last ? last.id : 'new'; }
      if (noteArg === 'new') { const n = store.newNote(); if (!n) { toast('Too many notes. Delete one in Files first.'); return null; } noteArg = n.id; if (base.refreshFiles) base.refreshFiles(); }
      key = 'note:' + noteArg;
    }
    const existing = wm.get(key);
    if (existing) {
      if (app.kind === 'page' && arg && arg.start && existing.app === app.id) toast(app.name + ' is already open. Use its own menu to start something new.');
      if (app.id === 'files' && argStr && existing.setPlace) existing.setPlace(argStr);
      wm.focus(existing); return existing;
    }
    const spec = {
      id: key, app: app.id, title: app.name, arg: app.id === 'notes' ? noteArg : argStr, size: app.size, minSize: app.kind === 'page' ? [360, 260] : [300, 200], state,
      rect: state && state.rect, actions: app.kind === 'page' ? [{ label: 'Reload ' + app.name, glyph: '⟳', run: w => w.content && w.content.reload && w.content.reload() }, { label: 'Open ' + app.name + ' in n0ise', glyph: '↗', run: w => openExternal(pageUrl(app, arg)) }] : [],
      build: (body, w) => {
        if (app.kind === 'page') { const a2 = { ...app, url: pageUrl(app, arg) }; return mountPage(body, a2); }
        const ctx = { ...base, arg: app.id === 'notes' ? noteArg : argStr }; return NATIVE[app.id](body, w, ctx);
      },
    };
    const w = wm.open(spec); if (app.id !== 'settings' && app.id !== 'about') store.touchRecent(app.id, w.arg, name || '');
    return w;
  }

  /* ---------- preferences ---------- */
  let shownWall=null;
  function paintWallpaper(){
    const wall=store.state.wall;
    if(wall===shownWall)return false;
    const changed=shownWall!==null;shownWall=wall;$('#wall').src=wallpaper(wall);
    if(embedded)parent.postMessage({type:WALLPAPER_MESSAGE,wall},location.origin);
    return changed;
  }
  function applyPrefs() {
    const p = store.state.prefs;const wallpaperChanged=paintWallpaper();
    desk.classList.toggle('dark', p.dark); desk.classList.toggle('reduce', p.reduce); desk.classList.toggle('nomag', !p.magnify); flags.reduce = !!p.reduce;
    // Wallpaper selections are durable before the user can close/reload the Room.
    if(wallpaperChanged)store.flush();else store.save();
  }

  // A separately opened Orchard tab can change the same wallpaper record.
  // Reflect that preference without re-saving an unrelated stale window layout.
  addEventListener('storage',e=>{
    if(e.key!==DESKTOP_STORAGE_KEY+scope&&e.key!==null)return;
    const wall=savedWallpaper(storage);if(wall===store.state.wall)return;
    store.state.wall=wall;paintWallpaper();
  });

  /* ---------- menus ---------- */
  function hideMenu() { if (menu) { const a = menu.anchor; menu.node.remove(); menu = null; a && a.setAttribute('aria-expanded', 'false'); } }
  function showMenu(anchor, entries) {
    const reopen = menu && menu.anchor === anchor; hideMenu(); if (reopen) return;
    const pop = el('div', 'menupop', null, { role: 'menu' });
    for (const x of entries) { if (!x) { pop.append(el('hr')); continue; } const [label, fn, hint, disabled] = x; const b = btn(label, () => { hideMenu(); fn(); }, '', { role: 'menuitem' }); if (hint) b.append(el('kbd', '', hint)); if (disabled) b.disabled = true; pop.append(b); }
    desk.append(pop); const ar = anchor.getBoundingClientRect(), d = desk.getBoundingClientRect();
    pop.style.left = clamp(ar.left - d.left, 4, Math.max(4, desk.clientWidth - pop.offsetWidth - 4)) + 'px'; pop.style.top = (menubar.offsetHeight) + 'px';
    anchor.setAttribute('aria-expanded', 'true'); menu = { node: pop, anchor };
    const first = pop.querySelector('button:not(:disabled)'); first && first.focus({ preventScroll: true });
    pop.addEventListener('keydown', e => { const items = [...pop.querySelectorAll('button:not(:disabled)')], i = items.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideMenu(); anchor.focus(); } });
  }
  document.addEventListener('pointerdown', e => { if (menu && !e.target.closest('.menupop,#menubar .menu')) hideMenu(); });
  const act = () => wm.active;
  const entries = {
    brand: () => [['About Orchard OS', () => openApp('about')], ['Settings', () => openApp('settings')], [mzanzi?'Search apps':'Search apps and files', openLauncher, 'Ctrl K'], null, ...(embedded ? [['Return to room', leave]] : []), ['Fullscreen', toggleFullscreen]],
    app: () => { const w = act(), a = w && byId(w.app); return [...(w ? [['Close window', () => wm.close(w), 'Alt W'], ['Minimise', () => wm.minimize(w), 'Alt M'], ['Zoom', () => wm.toggleMax(w), 'Alt Enter']] : [['No window open', () => { }, '', true]]), ...(a && a.kind === 'page' ? [null, ['Reload ' + a.name, () => w.content.reload()], ['Open ' + a.name + ' in n0ise', () => openExternal(pageUrl(a, null))]] : [])]; },
    file: () => [...(mzanzi?[]:[['New note', () => openApp('notes', 'new')], ['Open Files', () => openApp('files')]]), ['Search…', openLauncher, 'Ctrl K'], null, ['Close window', () => act() && wm.close(act()), 'Alt W']],
    window: () => [['Snap left', () => act() && wm.arrow(act(), 'left'), 'Alt ←'], ['Snap right', () => act() && wm.arrow(act(), 'right'), 'Alt →'], ['Zoom', () => act() && wm.toggleMax(act()), 'Alt ↑'], ['Minimise', () => act() && wm.minimize(act()), 'Alt M'], null, ...wm.all().map(w => [(w.min ? '(min) ' : '') + w.title, () => wm.focus(w)])],
    help: () => [['Keyboard shortcuts', showShortcuts], ['About Orchard OS', () => openApp('about')]],
  };
  $('#brand').append(icon('brand'));
  $('#brand').addEventListener('click', e => showMenu(e.currentTarget, entries.brand()));
  $('#activeMenu').addEventListener('click', e => showMenu(e.currentTarget, entries.app()));
  for (const b of document.querySelectorAll('[data-menu]')) b.addEventListener('click', () => showMenu(b, entries[b.dataset.menu]()));

  /* ---------- dialogs ---------- */
  function modal(build) {
    closeOverlay(); const o = el('div', 'overlay'), box = el('div', 'dialog', null, { role: 'dialog', 'aria-modal': 'true' }); o.append(box); desk.append(o); overlay = { node: o, restore: document.activeElement }; build(box, closeOverlay);
    o.addEventListener('pointerdown', e => { if (e.target === o) closeOverlay(); });
    box.addEventListener('keydown', e => { if (e.key === 'Tab') { const f = [...box.querySelectorAll('button,input,[tabindex]')].filter(x => !x.disabled); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } });
    return box;
  }
  function closeOverlay() { if (!overlay) return; const r = overlay.restore; overlay.node.remove(); overlay = null; if (r && r.focus && r.isConnected) r.focus({ preventScroll: true }); }
  function askConfirm(text, label, yes) { modal((box, close) => { box.setAttribute('aria-label', 'Confirm'); box.append(el('p', '', text)); const row = el('div', 'row end'), no = btn('Cancel', close); row.append(no, btn(label || 'OK', () => { close(); yes(); }, 'primary')); box.append(row); no.focus(); }); }
  function showShortcuts() { modal((box, close) => { box.setAttribute('aria-label', 'Keyboard shortcuts'); box.append(el('h2', '', 'Keyboard shortcuts')); const t = el('dl', 'keys'); for (const [k, d] of [['Ctrl or Cmd + K', 'Search apps and files'], ['Alt + W', 'Close the window'], ['Alt + M', 'Minimise'], ['Alt + Enter', 'Zoom or restore'], ['Alt + ← →', 'Snap left or right'], ['Alt + ↑ ↓', 'Zoom, restore or minimise'], ['Alt + [ ]', 'Switch window'], ['Esc', 'Close a menu, then return to the room']]) { t.append(el('dt', '', k), el('dd', '', d)); } box.append(t, el('p', 'muted', 'These work while the desktop itself has focus. Inside an app, its own keys apply and the desktop never sees them.')); const c = btn('Close', close, 'primary'); box.append(c); c.focus(); }); }

  /* ---------- launcher ---------- */
  function openLauncher() {
    hideMenu();
    modal((box, close) => {
      box.classList.add('launcher'); box.setAttribute('aria-label',mzanzi?'Search apps':'Search apps and files');
      const q = el('input'); q.type = 'search'; q.placeholder = mzanzi?'Find apps or commands':'Find apps, windows, files or commands'; q.setAttribute('aria-label', 'Search'); q.autocomplete = 'off'; q.spellcheck = false;
      const list = el('div', 'results', null, { role: 'listbox' }); box.append(q, list);
      let all = []; let cursor = 0; let files = [];
      if(!mzanzi)import('./files.js').then(m => m.everything()).then(d => { files = [...d.projects, ...d.saves, ...d.creations]; draw(); });
      const draw = () => {
        const s = q.value.trim().toLowerCase();
        const apps = APPS.filter(a => !a.hidden).map(a => ({ name: a.name, sub: a.blurb || '', ic: a.icon, run: () => openApp(a.id) }));
        const notes = (mzanzi?[]:store.state.notes).map(n => ({ name: n.name, sub: 'Note', ic: 'note', run: () => openApp('notes', n.id) }));
        const fl = files.map(f => ({ name: f.name, sub: f.sub || f.kind, ic: f.kind === 'save' ? 'disk' : (byId(f.app) || {}).icon || 'folder', run: () => openApp(f.app, f.start ? { start: f.start } : null, f.name) }));
        const windows = wm.all().map(w => ({name:w.title, sub:w.min?'Restore window':'Switch window', ic:byId(w.app)?.icon||'folder', run:()=>wm.focus(w)}));
        const commands = [
          ...(mzanzi?[]:[['New note',()=>openApp('notes','new')]]),
          ['Change wallpaper',()=>{store.state.wall=(store.state.wall+1)%WALLS.length;applyPrefs()}],
          ['Toggle dark mode',()=>{store.state.prefs.dark=!store.state.prefs.dark;applyPrefs()}],
          ['Show keyboard shortcuts',showShortcuts],
          ['Toggle fullscreen',toggleFullscreen],
          ['About Orchard OS',()=>openApp('about')]
        ].map(([name,run])=>({name,run,ic:'brand',sub:'Command'}));
        const words=s.split(/\s+/);
        all = [...windows,...apps,...commands,...notes,...fl].filter(x=>words.every(word=>(x.name+' '+x.sub).toLowerCase().includes(word)))
          .sort((a,b)=>Number(b.name.toLowerCase().startsWith(s))-Number(a.name.toLowerCase().startsWith(s))).slice(0,30);
        cursor = clamp(cursor, 0, Math.max(0, all.length - 1)); list.replaceChildren();
        all.forEach((x, i) => { const b = btn('', () => { close(); x.run(); }, 'res' + (i === cursor ? ' sel' : ''), { role: 'option', 'aria-selected': i === cursor ? 'true' : 'false' }); const t = el('span', 'stretch'); t.append(el('b', '', x.name), el('span', 'muted', x.sub)); b.append(icon(x.ic), t); list.append(b); });
        if (!all.length) list.append(el('p', 'muted pad', 'Nothing matches “' + q.value.trim().slice(0, 40) + '”.'));
      };
      q.addEventListener('input', () => { cursor = 0; draw(); });
      q.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); cursor = Math.min(all.length - 1, cursor + 1); draw(); list.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'ArrowUp') { e.preventDefault(); cursor = Math.max(0, cursor - 1); draw(); list.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); const x = all[cursor]; if (x) { close(); x.run(); } } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });
      draw(); q.focus();
    });
  }

  /* ---------- dock and desktop icons ---------- */
  function launchButton(a, cls, label = a.name, fn) {
    const b = btn('', fn || (() => dockClick(a)), cls, { 'aria-label': label }); b.append(icon(a.icon)); b.dataset.label = label; if (cls === 'desktop-icon') b.append(el('span', '', label)); return b;
  }
  function dockClick(a) {
    const wins = wm.all().filter(w => w.app === a.id);
    if (!wins.length) return openApp(a.id);
    const front = wm.active && wm.active.app === a.id && !wm.active.min;
    if (front && wins.length === 1 && !wins[0].min) wm.minimize(wins[0]); else wm.focus(wins.find(w => !w.min) || wins[0]);
  }
  const search = btn('', openLauncher, 'dockbtn', { 'aria-label': mzanzi?'Search apps':'Search apps and files' }); search.dataset.label = 'Search'; search.append(el('span', 'glyph', '⌕'));
  dock.append(search, el('div', 'docksep'));
  for (const a of APPS.filter(x => x.dock)) { const b = launchButton(a, 'dockbtn'); b.dataset.app = a.id; dock.append(b); }
  for (const ev of ['pointerover', 'focusin', 'touchstart']) dock.addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-app]'); const a = b && byId(b.dataset.app); if (a && a.url && window.n0Prefetch) window.n0Prefetch(a.url); }, { passive: true });
  const icons = $('#icons');if(mzanzi)icons.classList.add('mz-shortcuts');
  for (const [ic, label, fn] of (mzanzi?APPS.filter(a=>a.kind==='mzanzi').map(a=>[a.icon,a.name,()=>openApp(a.id)]):[['disk', 'Orchard HD', () => openApp('files', 'recent')], ...(isMobile() ? [] : [['core', 'Projects', () => openApp('files', 'projects')]]), ['photo', 'Creations', () => openApp('files', 'creations')], ['note', 'Notes', () => openApp('files', 'notes')]])) icons.append(launchButton({ icon: ic, name: label }, 'desktop-icon', label, fn));

  // Keep desktop shortcuts in normalized coordinates as the CRT expands.
  let layout={};
  try{layout=JSON.parse(layoutStore.getItem(layoutKey))||{}}catch{}
  const saveLayout=()=>{try{layoutStore.setItem(layoutKey,JSON.stringify(layout))}catch{}};
  const shortcuts=[...icons.children];
  const bounds=b=>[Math.max(1,desk.clientWidth-b.offsetWidth),Math.max(1,desk.clientHeight-b.offsetHeight-118)];
  function arrange(){
    for(const b of shortcuts){
      const pos=layout[b.dataset.label];
      if(!pos||isMobile()){b.style.position='';b.style.left='';b.style.top='';continue}
      const [w,h]=bounds(b);
      b.style.position='fixed';b.style.left=clamp(pos[0],0,1)*w+'px';b.style.top=42+clamp(pos[1],0,1)*h+'px';
    }
  }
  function pinAll(){
    for(const b of shortcuts){
      const r=b.getBoundingClientRect(),[w,h]=bounds(b);
      layout[b.dataset.label]=[r.left/w,(r.top-42)/h];
    }
  }
  for(const b of shortcuts){
    b.style.touchAction='none';
    let drag=null,moved=false;
    b.addEventListener('pointerdown',e=>{
      moved=false;if(isMobile()||e.button!==0)return;
      const r=b.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove',e=>{
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!moved&&Math.hypot(dx,dy)<5)return;
      if(!moved)pinAll();moved=true;
      const [w,h]=bounds(b);layout[b.dataset.label]=[(drag.left+dx)/w,(drag.top+dy-42)/h];arrange();
    });
    b.addEventListener('lostpointercapture',()=>{drag=null;if(moved)saveLayout()});
    b.addEventListener('click',e=>{if(moved&&e.detail){e.stopImmediatePropagation();moved=false}},true);
  }
  arrange();window.addEventListener('resize',arrange);
  function contextAt(e,anchor,actions){
    e.preventDefault();e.stopPropagation();hideMenu();
    showMenu(anchor,actions);
    const pop=menu.node;
    pop.style.left=clamp(e.clientX,4,desk.clientWidth-pop.offsetWidth-4)+'px';
    pop.style.top=clamp(e.clientY,4,desk.clientHeight-pop.offsetHeight-4)+'px';
  }
  desk.addEventListener('contextmenu',e=>{
    const titlebar=e.target.closest('.titlebar');
    if(titlebar){
      const w=wm.all().find(w=>w.bar===titlebar);
      if(w)contextAt(e,titlebar,[['Minimise',()=>wm.minimize(w)],['Zoom',()=>wm.toggleMax(w)],
        ['Tile left',()=>wm.arrow(w,'left')],['Tile right',()=>wm.arrow(w,'right')],null,['Close window',()=>wm.close(w)]]);
      return;
    }

    const b=e.target.closest('.desktop-icon,.dockbtn');
    if(!b&&e.target.closest('.win,.overlay,input,textarea,#menubar,.menupop'))return;
    e.preventDefault();hideMenu();
    const actions=b?[['Open '+b.dataset.label,()=>b.click()],...wm.all().filter(w=>w.app===b.dataset.app).map(w=>['Close '+w.title,()=>wm.close(w)])]:
      [...(mzanzi?[]:[['New note',()=>openApp('notes','new')],['Open Files',()=>openApp('files')]]),['Search…',openLauncher],null,
       ['Show desktop',()=>wm.all().forEach(w=>{if(!w.min)wm.minimize(w)})],
       ['Arrange icons',()=>{layout={};saveLayout();arrange()}],
       ['Next wallpaper',()=>{store.state.wall=(store.state.wall+1)%WALLS.length;applyPrefs()}],
       ['Settings…',()=>openApp('settings')]];
    contextAt(e,b||desk,actions);
  });
  /* ---------- clock ---------- */
  const clock = () => { $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
  let clockTimer = 0; const clockStart = () => { clock(); clearInterval(clockTimer); clockTimer = setInterval(clock, 15000); }; const clockStop = () => clearInterval(clockTimer);

  /* ---------- keyboard: only ever sees keys typed while the desktop document has focus ---------- */
  document.addEventListener('keydown', e => {
    if (!hostActive) return; const k = e.code, t = typing(e.target);
    if ((e.ctrlKey || e.metaKey) && k === 'KeyK') { e.preventDefault(); overlay ? closeOverlay() : openLauncher(); return; }
    if (k === 'Escape') { if (menu) { e.preventDefault(); hideMenu(); return; } if (overlay) { e.preventDefault(); closeOverlay(); return; } if (!t && !wm.active && embedded) { e.preventDefault(); leave(); } return; }
    if (e.altKey && !e.ctrlKey && !e.metaKey && !overlay) {
      const w = wm.active; let used = true;
      if (k === 'KeyW') w && wm.close(w); else if (k === 'KeyM') w && wm.minimize(w); else if (k === 'Enter') w && wm.toggleMax(w);
      else if (k === 'ArrowLeft') wm.arrow(w, 'left'); else if (k === 'ArrowRight') wm.arrow(w, 'right'); else if (k === 'ArrowUp') wm.arrow(w, 'up'); else if (k === 'ArrowDown') wm.arrow(w, 'down');
      else if (k === 'BracketRight') wm.cycle(1); else if (k === 'BracketLeft') wm.cycle(-1); else if (k === 'KeyN'&&!mzanzi) openApp('notes', 'new'); else if (k === 'Space') openLauncher(); else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); }
    }
  });

  /* ---------- focus follows iframes: clicking into an app raises its window without a second click ---------- */
  function syncFocus() {
    const a = document.activeElement; if (!a || a.tagName !== 'IFRAME') return;
    const w = wm.all().find(x => x.body.contains(a)); if (w && w !== wm.active) wm.focus(w, { moveFocus: false });
  }
  addEventListener('blur', () => setTimeout(syncFocus, 0));
  let poll = setInterval(() => { if (!document.hidden && hostActive) syncFocus(); }, 400);

  /* ---------- host protocol (room) ---------- */
  function leave() { closeOverlay(); hideMenu(); if (embedded) parent.postMessage({ type: 'n0.desktop.exit' }, location.origin); else toast('Open this from the room to go back to it.'); }
  function setActive(v) { hostActive = !!v; desk.classList.toggle('idle', !v); if (!v) { hideMenu(); closeOverlay(); clockStop(); } else { clockStart(); const w = wm.active; w && w.content && w.content.focus && w.content.focus(); } }
  addEventListener('message', e => { // an app window asks for another app (the Board button in a tool's header): a known app id only, same origin only
    const d = e.data; if (e.origin !== location.origin || e.source === window || !d || typeof d !== 'object' || d.type !== 'n0.app.open') return;
    const own = [...document.querySelectorAll('iframe[data-app]')].some(f => f.contentWindow === e.source);
    if (own && typeof d.app === 'string' && byId(d.app) && !['neural','mzanzi'].includes(byId(d.app).kind)) { openApp(d.app, null); try { e.source.postMessage({ type: 'n0.app.opened' }, location.origin); } catch (x) { /* window closed */ } }
  });
  addEventListener('message', e => {
    if (!embedded || e.source !== parent || e.origin !== location.origin) return; const d = e.data; if (!d || typeof d !== 'object') return;
    if (d.type === 'n0.desktop.active') setActive(d.active);
    else if (d.type === 'n0.desktop.open' && typeof d.app === 'string' && byId(d.app)) openApp(d.app, typeof d.arg === 'string' ? d.arg : null);
  });
  function toggleFullscreen() { const d = document; try { if (d.fullscreenElement) d.exitFullscreen(); else desk.requestFullscreen && desk.requestFullscreen(); } catch (e) { toast('Fullscreen is not available here.'); } }

  /* ---------- layout on resize, save on leave ---------- */
  let rz = 0; addEventListener('resize', () => { desk.classList.toggle('narrow', narrow()); cancelAnimationFrame(rz); rz = requestAnimationFrame(() => wm.relayout()); });
  addEventListener('pagehide', () => store.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { store.flush(); clockStop(); } else if (hostActive) clockStart(); });

  /* ---------- go ---------- */
  desk.classList.toggle('narrow', narrow()); applyPrefs(); clockStart();
  const saved = store.state.windows.slice();
  store.state.windows = [];
  for (const s of saved) {
    const app = byId(s.app === 'note' ? 'notes' : s.app); if (!app) continue;
    let arg = s.arg; if (app.id === 'notes' && !(arg && store.note(arg))) continue;
    openApp(app.id, arg, undefined, { rect: s.rect, restore: s.restore, mode: s.mode, snap: s.snap, min: s.min || !!app.heavy });
  }
  syncChrome();
  const api = { version: VERSION, apps: APPS, open: openApp, close: id => wm.close(id), windows: () => wm.all().map(w => ({ id: w.id, app: w.app, title: w.title, min: w.min, mode: w.mode, snap: w.snap, rect: { ...w.rect } })), state: () => JSON.parse(JSON.stringify(store.state)), setActive, wm, store, toast, narrow, openLauncher, sandboxes: () => [...document.querySelectorAll('iframe')].map(f => ({ app: f.dataset.app, sandbox: f.getAttribute('sandbox'), allow: f.getAttribute('allow') || '' })) };
  return api;
}
