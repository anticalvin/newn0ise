import {localWorkspaceKey} from './creator-workspace.js';
// Files: how projects and saves get in and out of the browser. Opens .n0project / .n0save / .n0scene / .n0world from a picker, a drop on the page or the OS (PWA file handler);
// writes a project back to the same file where the File System Access API exists, shares to Files on iOS, and downloads everywhere else; makes project thumbnails;
// requests persistent storage; autosaves on a timer and when the page is hidden, and offers to restore unsaved work after a crash.
// It sits next to projects.js (the data) and gamesave.js (slots); the XMB shell (xmb/shell.js) is its only UI besides toasts.
import * as store from './projectstore.js';
import { entropy } from './rng.js';

const ALIVE = 'n0.core.alive', CLEAN = 'n0.core.clean', TAB = entropy().toString(36);
const EXT = /\.(n0project|n0save|n0scene|n0world|json)$/i;
const ls = { get: k => { try { return localStorage.getItem(localWorkspaceKey(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(localWorkspaceKey(k), v); } catch (e) { /* private mode */ } } };

export function createFiles(app) {
  const F = { thumbs: new Map(), handles: new Map(), tab: TAB };
  const ui = app.ui, P = () => app.projects, ws = () => window.n0 && window.n0.workspace, xmb = () => window.n0 && window.n0.xmb;
  const canOpenPicker = typeof window.showOpenFilePicker === 'function', canSavePicker = typeof window.showSaveFilePicker === 'function';
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  F.support = { openPicker: canOpenPicker, savePicker: canSavePicker, share: !!navigator.share, ios: isIOS, fileHandlers: 'launchQueue' in window };
  const toast = m => ui.toast(m);
  const progress = t => (xmb() && xmb().progress) ? xmb().progress(t) : { set() { }, done: m => toast(m), fail: m => toast(m) };

  // ---------- thumbnails ----------
  // a render of the scene, cover-cropped to 16:9, as a small JPEG data URL. Taken right after a render so the canvas still holds the frame.
  F.captureThumb = (w = 320, h = 180) => {
    try {
      app.renderer.render(app.scene, app.camera); const src = app.renderer.domElement, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const sr = src.width / src.height, tr = w / h; let sw = src.width, sh = src.height; if (sr > tr) sw = src.height * tr; else sh = src.width / tr;
      g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.72);
    } catch (e) { return null; }
  };
  F.thumbFor = id => F.thumbs.get(id) || null;
  F.cacheThumb = (id, data) => { if (!data) return; F.thumbs.set(id, data); store.kvPut('thumb:' + id, data).catch(() => { }); };
  F.dropThumb = id => { F.thumbs.delete(id); store.kvDel('thumb:' + id).catch(() => { }); };
  // after a project opens, a render of its start scene becomes its picture (once, if it has none)
  F.thumbSoon = id => { if (F.thumbs.has(id)) return; setTimeout(() => { if (F.thumbs.has(id)) return; const t = F.captureThumb(); if (t) { F.cacheThumb(id, t); xmb() && xmb().refresh(); } }, 3500); };

  // ---------- clean / dirty ----------
  F.markClean = () => { ls.set(CLEAN, String(Date.now())); ws() && ws().markClean(); store.kvDel('recover').catch(() => { }); };
  F.dirty = () => !!(ws() && ws().dirty);

  // ---------- handing a file to the user ----------
  // target: decided at the click (a save picker needs a fresh user gesture, so it is asked for before the slow work), written later with target.write(bytes)
  F.target = async (name, type, desc) => {
    const ext = '.' + name.split('.').pop();
    if (canSavePicker) {
      try { const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: desc || 'n0ise file', accept: { [type || 'application/octet-stream']: [ext] } }] }); return { kind: 'handle', handle: h, name: h.name, write: async bytes => { const w = await h.createWritable(); await w.write(bytes); await w.close(); } }; }
      catch (e) { if (e && e.name === 'AbortError') return { kind: 'cancel' }; /* any other failure: fall back to a download */ }
    }
    return { kind: 'plain', name, write: bytes => F.deliver(name, bytes, type, desc, null, true) };
  };
  F.deliver = async (name, bytes, type = 'application/octet-stream', desc, target, noPicker) => {
    if (target && target.kind === 'handle') { await target.write(bytes); return { how: 'file', name: target.name }; }
    if (target && target.kind === 'cancel') return { how: 'cancel' };
    const blob = new Blob([bytes], { type });
    if (isIOS && navigator.canShare && navigator.share) {   // Web Share: "Save to Files"
      const file = new File([blob], name, { type }); if (navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return { how: 'share', name }; } catch (e) { if (e && e.name === 'AbortError') return { how: 'cancel' }; } }
    }
    if (!noPicker && canSavePicker && !target) { const t = await F.target(name, type, desc); if (t.kind === 'handle') { await t.write(bytes); return { how: 'file', name: t.name }; } if (t.kind === 'cancel') return { how: 'cancel' }; }
    const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 6000); return { how: 'download', name };
  };

  // ---------- save / save as / download ----------
  const handleFor = async id => { if (F.handles.has(id)) return F.handles.get(id); try { const h = await store.kvGet('handle:' + id); if (h) { F.handles.set(id, h); return h; } } catch (e) { /* none */ } return null; };
  const quotaOffer = async (err, id) => {
    if (err && err.code !== 'quota') return false;
    const ok = xmb() ? await xmb().ask({ title: 'Storage is full', body: 'This browser has no room left for your project. Download it as a .n0project file now so you keep your work, then free some space.', ok: 'Download', cancel: 'Not now' }) : false;
    if (ok && id) await F.downloadProject(id); return true;
  };
  // Save: store in the browser; if the project is linked to a file on disk (opened from one, or saved as one), write that file too
  F.save = async () => {
    const cur = P().current; const r = await P().save(cur && cur.name || app.name, cur && cur.id);
    if (!r.ok) { toast(r.msg); if (r.code === 'quota') await quotaOffer(r, null); return r; }
    const h = await handleFor(r.id); let extra = '';
    if (h) {
      const p = progress('Saving ' + h.name);
      try {
        if (h.queryPermission && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted' && h.requestPermission && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('Permission to write ' + h.name + ' was not given.');
        // the original file is untouched until the packed bytes re-open cleanly and still hold every scene of the stored project (the writable is a swap file: abort leaves the original as it was)
        const pk = await P().pack(r.id, p.set), stored = await store.loadProject(r.id), back = store.importZip(pk.bytes); store.validatePackage(back.manifest, back.scenes, stored);
        const w = await h.createWritable(); try { await w.write(pk.bytes); await w.close(); } catch (we) { try { await w.abort(); } catch (ae) { /* already closed */ } throw we; } p.done('Saved ' + h.name + ' (' + (pk.bytes.length / 1048576).toFixed(1) + ' MB)'); extra = ' and ' + h.name;
      } catch (e) { p.fail((e && e.message) || String(e)); extra = ''; toast('Saved in this browser, but writing ' + h.name + ' failed: ' + ((e && e.message) || e)); return { ...r, msg: r.msg }; }
    }
    F.persist(true); toast(r.msg + (extra ? extra : ' in this browser')); return r;
  };
  F.saveAs = async () => {
    const cur = P().current, name = (cur && cur.name || app.name || 'project'), fname = store.slug(name) + '.n0project';
    const t = await F.target(fname, 'application/zip', 'n0ise project'); if (t.kind === 'cancel') return { ok: false, msg: 'Cancelled' };
    const r = await P().save(name, cur && cur.id); if (!r.ok) { toast(r.msg); return r; }
    return F.writeTarget(r.id, t);
  };
  F.downloadProject = async (id, onProgress) => {
    const p = await store.loadProject(id); if (!p) throw new Error('No saved project "' + id + '".');
    const t = await F.target(store.slug(p.manifest.name) + '.n0project', 'application/zip', 'n0ise project'); if (t.kind === 'cancel') return { ok: false, msg: 'Cancelled' };
    return F.writeTarget(id, t, onProgress);
  };
  F.writeTarget = async (id, t, onProgress) => {
    const p = progress('Exporting project'); const on = (f, s) => { p.set(f, s); onProgress && onProgress(f, s); };
    try {
      const pk = await P().pack(id, on); const out = await F.deliver(pk.name, pk.bytes, 'application/zip', 'n0ise project', t);
      if (out.how === 'cancel') { p.fail('Cancelled'); return { ok: false, msg: 'Cancelled' }; }
      if (out.how === 'file' && t.handle) { F.handles.set(id, t.handle); store.kvPut('handle:' + id, t.handle).catch(() => { }); const rec = await store.loadProject(id); if (rec) { rec.file = t.handle.name; await store.kvPut('project:' + id, rec); } if (P().current && P().current.id === id) P().current.file = t.handle.name; }
      const size = (pk.bytes.length / 1048576).toFixed(pk.bytes.length < 1048576 ? 2 : 1), msg = (out.how === 'share' ? 'Shared ' : 'Saved ') + pk.name + ' · ' + size + ' MB · ' + pk.assets + ' asset' + (pk.assets === 1 ? '' : 's') + ', ' + pk.slots + ' save' + (pk.slots === 1 ? '' : 's');
      p.done(msg); toast(msg); F.markClean(); return { ok: true, bytes: pk.bytes.length, msg, how: out.how };
    } catch (e) { p.fail(e.message || String(e)); toast(e.message || String(e)); return { ok: false, msg: e.message }; }
  };

  // ---------- opening ----------
  let input = null;
  F.openFile = async () => {
    if (canOpenPicker) {
      try { const hs = await window.showOpenFilePicker({ multiple: false, types: [{ description: 'n0ise files', accept: { 'application/octet-stream': ['.n0project', '.n0save', '.n0scene', '.n0world', '.json'] } }] }); const f = await hs[0].getFile(); return F.handle(f, hs[0]); }
      catch (e) { if (e && e.name === 'AbortError') return null; /* fall back to the file input */ }
    }
    if (!input) { input = document.createElement('input'); input.type = 'file'; input.accept = '.n0project,.n0save,.n0scene,.n0world,.json'; input.hidden = true; input.addEventListener('change', () => { const f = input.files[0]; input.value = ''; if (f) F.handle(f, null); }); document.body.appendChild(input); }
    input.click(); return null;
  };
  // one entry point for every way a file arrives (picker, drop, OS double-click). It never throws: a bad file gives a clear message and changes nothing.
  F.handle = async (file, handle) => {
    const name = (file && file.name) || 'file';
    try {
      if (!EXT.test(name)) { const m = 'Core cannot open "' + name + '". It opens .n0project, .n0save, .n0scene and .n0world files.'; toast(m); return { ok: false, msg: m }; }
      if (file.size === 0) { const m = '"' + name + '" is empty.'; toast(m); return { ok: false, msg: m }; }
      if (/\.n0project$/i.test(name)) return await F.openProject(file, handle);
      if (/\.n0save$/i.test(name)) { const r = await app.save.importSave(file); toast(r.msg); xmb() && xmb().refresh(); const s = await store.getSlot(r.project, r.slot); if (s) { const go = xmb() ? await xmb().ask({ title: 'Continue from this save?', body: 'Slot ' + r.slot + ' of ' + (s.projectName || r.project) + ' is ready. Load it now?', ok: 'Load', cancel: 'Later' }) : false; if (go) { const l = await app.save.loadSlot(r.project, r.slot); toast(l.msg); if (l.ok) { ui.hideStart(); } } } return r; }
      // scenes and worlds: the workspace validates them before it changes anything
      if (ws() && ws().importFile) { await ws().importFile(file); return { ok: true }; }
      const m = 'Core cannot open "' + name + '" right now.'; toast(m); return { ok: false, msg: m };
    } catch (e) { const m = (e && e.message) || 'Could not open the file.'; toast(m); xmb() && xmb().refresh(); return { ok: false, msg: m }; }
  };
  F.openProject = async (file, handle) => {
    const p = progress('Opening ' + file.name); p.set(0.2, 'Checking the file');
    try {
      const r = await P().importFile(file, { fileName: handle ? handle.name : null, replace: false }); p.set(0.8, 'Stored ' + r.assets + ' asset' + (r.assets === 1 ? '' : 's'));
      if (handle) { F.handles.set(r.id, handle); store.kvPut('handle:' + r.id, handle).catch(() => { }); }
      p.done(r.msg + ' (' + (file.size / 1048576).toFixed(file.size < 1048576 ? 2 : 1) + ' MB)'); toast(r.msg); xmb() && xmb().refresh();
      ui.hideStart(); await ws().launch('project:' + r.id); return r;
    } catch (e) { p.fail(e.message || String(e)); toast(e.message || String(e)); return { ok: false, msg: e.message }; }
  };

  // ---------- storage ----------
  F.persist = async (quiet) => { try { if (navigator.storage && navigator.storage.persist) { if (await navigator.storage.persisted()) return true; return await navigator.storage.persist(); } } catch (e) { /* not available */ } return false; };
  F.usage = async () => { try { return navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) { return null; } };

  // ---------- autosave and crash recovery ----------
  F.writeRecover = async () => {
    if (app.core.noSave || !F.dirty()) return false;
    try { const doc = await app.core.serialize(); const cur = P().current; await store.kvPut('recover', { at: Date.now(), name: app.name, project: cur ? { id: cur.id, name: cur.name, scene: cur.scene } : null, doc }); return true; }
    catch (e) { if (store.isQuota(e) && !F._warned) { F._warned = true; const ok = xmb() ? await xmb().ask({ title: 'Storage is full', body: 'Core cannot autosave because this browser is out of space. Download the project so you do not lose work.', ok: 'Download', cancel: 'Not now' }) : false; if (ok) { const c = P().current; if (c && c.id) F.downloadProject(c.id); else F.saveAs(); } } return false; }
  };
  F.hadCrash = () => { try { const prev = JSON.parse(ls.get(ALIVE) || 'null'); if (!prev || prev.clean) return false; if (prev.id !== TAB && Date.now() - prev.t < 12000) return false; return true; } catch (e) { return false; } };
  F.offerRecover = async (force) => {
    const rec = await store.kvGet('recover').catch(() => null); if (!rec || !rec.doc) return false;
    if (!force && !(rec.at > (+ls.get(CLEAN) || 0))) return false;
    const when = new Date(rec.at).toLocaleString(), go = xmb() ? await xmb().ask({ title: 'Restore unsaved work?', body: 'Core closed unexpectedly. It kept "' + (rec.name || 'your scene') + '" from ' + when + '. Restore it, or discard it and start fresh.', ok: 'Restore', cancel: 'Discard' }) : false;
    if (go) { try { ui.hideStart(); await app.core.load(rec.doc); app.name = rec.name || app.name; P().current = rec.project || null; ui.brand(); toast('Restored your unsaved work'); } catch (e) { toast('Could not restore it: ' + e.message + ' Nothing was changed.'); } }
    else await store.kvDel('recover').catch(() => { });
    return go;
  };
  F.boot = async () => {
    // thumbnails of earlier sessions
    try { for (const k of await store.kvKeysWith('thumb:')) { const v = await store.kvGet(k); if (v) F.thumbs.set(String(k).slice(6), v); } } catch (e) { /* storage may be blocked */ }
    // beat: "alive" until the page is hidden or closed cleanly
    const crashed = F.hadCrash(); const beat = clean => ls.set(ALIVE, JSON.stringify({ id: TAB, t: Date.now(), clean: !!clean })); beat(false); setInterval(() => beat(false), 5000);
    const flush = () => { beat(true); F.writeRecover(); };
    addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { F.writeRecover(); } else beat(false); });
    setInterval(() => { F.writeRecover(); }, 150000);
    // drag and drop a project or save onto the page
    let depth = 0, hint = null; const has = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    const showHint = on => { if (on && !hint) { hint = document.createElement('div'); hint.className = 'x-drop'; hint.innerHTML = '<b>Drop to open</b><span>.n0project, .n0save, .n0scene or .n0world</span>'; document.body.appendChild(hint); } else if (!on && hint) { hint.remove(); hint = null; } };
    addEventListener('dragenter', e => { if (has(e)) { depth++; showHint(true); e.preventDefault(); } });
    addEventListener('dragover', e => { if (has(e)) e.preventDefault(); });
    addEventListener('dragleave', e => { if (has(e)) { depth = Math.max(0, depth - 1); if (!depth) showHint(false); } });
    addEventListener('drop', async e => { if (!has(e)) return; e.preventDefault(); depth = 0; showHint(false); const items = [...e.dataTransfer.items || []]; const f = e.dataTransfer.files[0]; let h = null; try { if (items[0] && items[0].getAsFileSystemHandle) h = await items[0].getAsFileSystemHandle(); } catch (err) { /* no handle */ } if (f) F.handle(f, h && h.kind === 'file' ? h : null); });
    // double-clicking a file in the OS (installed PWA with manifest file_handlers)
    if ('launchQueue' in window) window.launchQueue.setConsumer(async lp => { for (const h of lp.files || []) { try { const f = await h.getFile(); await F.handle(f, h); } catch (e) { toast('Could not open that file: ' + e.message); } } });
    if (crashed) setTimeout(() => F.offerRecover(false), 1200);
  };
  return F;
}
