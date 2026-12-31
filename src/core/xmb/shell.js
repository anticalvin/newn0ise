// XMB shell: the one menu system for Core. A horizontal category bar (Home, Create, Projects, Library, Settings, Help, Development), a vertical item list per category, a context menu on every item,
// a live wave background (or a blurred scene when a scene is loaded), a boot sequence, and the pause overlay over a frozen scene.
// It owns no engine state: it reads and drives the app through ui.on('before:/after:') hooks, app.projects, app.files, app.save and n0.workspace.
// Input: keyboard, gamepad and touch all become the same actions (up down left right ok back options pause next prev) in act(). The session's input ownership comes from ui.modalOpen() (see ui.js).
import {savedCreatorBody} from '../creator-body.js';
import { GAMES } from '../kits.js';
import { sendCoreDraft } from '../neural-export.js';
import { xi } from './icons.js';
import { createWave, paletteFor, THEMES } from './wave.js';

const PK = 'n0.core.xmb', SESSION = 'n0.core.started';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loadPrefs = () => { try { return { theme: 'auto', wave: true, booted: false, ...JSON.parse(localStorage.getItem(PK) || '{}') }; } catch (e) { return { theme: 'auto', wave: true, booted: false }; } };
const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago'; return new Date(t).toLocaleDateString(); };
export const fmtBytes = n => n == null ? '—' : n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1073741824).toFixed(2) + ' GB';
const score = on => { try { window.n0iseSound && window.n0iseSound.menu && window.n0iseSound.menu(on); } catch (e) { /* sound is optional */ } };
const snd = n => { try { window.n0iseSound && window.n0iseSound.play(n); } catch (e) { /* sound is optional */ } };

// a small generated picture for seed projects that have no render yet: sky, sun or moon, ridges, seeded from the id
function seedThumb(p) {
  let h = 2166136261; for (const c of String(p.id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = n => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % n); };
  const hue = r(360), night = r(3) === 0, sky = `hsl(${hue} ${night ? 30 : 45}% ${night ? 14 : 62}%)`, sky2 = `hsl(${(hue + 30) % 360} ${night ? 35 : 55}% ${night ? 26 : 78}%)`;
  const ridge = (y, l, a) => { let d = `M0 ${y}`; for (let x = 0; x <= 96; x += 12) d += ` L${x} ${y - r(a)}`; return `<path d="${d} L96 64 L0 64Z" fill="hsl(${hue} 25% ${l}%)"/>`; };
  const id = 'xt' + (h >>> 0).toString(36);
  return `<svg viewBox="0 0 96 54" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${sky2}"/></linearGradient></defs><rect width="96" height="54" fill="url(#${id})"/><circle cx="${14 + r(68)}" cy="${10 + r(12)}" r="${4 + r(4)}" fill="${night ? '#e8e4d4' : '#fff6d8'}" opacity=".9"/>${ridge(40, night ? 12 : 38, 12)}${ridge(48, night ? 8 : 26, 8)}</svg>`;
}

const EXAMPLES = [['coast', 'COAST_001', 'island', 'A sculptable island with sea, palms and a pier.'], ['leviathan', 'LEVIATHAN', 'world', 'The flagship open world: a dense Cape Town district (Salt River, Woodstock) with denser traffic and pedestrians on the shared CORE runtime.'], ['world', 'Mzanzi', 'world', 'Real streets and buildings from OpenStreetMap, from Cape Town outward.'], ['first-light', 'First Light', 'city', 'A playable coastal district with vehicles, interiors and a mission. You play as your Character.'], ['horde', 'HORDE', 'target', 'Round-based zombie survival in first or third person. Reload, buy, board the windows, last as long as you can.'], ['horde-tps', 'Horde: third person', 'target', 'A short over-the-shoulder variant: survive three rounds with cover and a shoulder camera.'], ['photowalk', 'Photo walk', 'camera', 'Walk the coast with a camera, pick a lens and shoot your list.'],
  ['starter', 'Starter island', 'game', 'Platforms, crates and a gold goal. Ready to play.'], ['sandbox', 'Physics sandbox', 'cube', 'A wall of crates and boulders to knock about.'], ['proving', 'Proving ground', 'game', 'Stairs, a moving platform, a drivable car and physical props.'],
  ['range', 'Shooting range', 'target', 'First-person target practice with two weapons.'], ['arena', 'Drone arena', 'drone', 'Survive three waves of flying drones.'], ['coins', 'Coin run', 'coin', 'Platform across floating blocks and plant the flag.']];
const BIOMES = [['city', 'City', 'city', 'Streets, towers, cars'], ['island', 'Island', 'island', 'Beach, palms, pier'], ['desert', 'Desert', 'desert', 'Dunes and mesas'], ['highlands', 'Highlands', 'highlands', 'Hills and peaks']];
const LABS = [['soma', 'SOMA / 03', 'game', 'Character physics lab. Drive a moving deck, disturb riders and inspect their recovery.'], ['lab', 'Combat lab', 'game', 'A flat arena with the Tune panel for movement, camera and combat feel.'], ['vehicles', 'Vehicle lab', 'car', 'Drive, crash and tune cars live.'], ['physics', 'Physics yard', 'cube', 'Every catalog model dropped as a real rigid body.']];

export function mountXmb(n0) {
  const a = n0.app, ui = a.ui; if (!ui || n0.xmb) return n0.xmb;
  const ws = n0.workspace, html = document.documentElement, prefs = loadPrefs();
  const savePrefs = () => { try { localStorage.setItem(PK, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
  const lowQ = () => html.dataset.quality === 'low', reduced = () => html.dataset.motion === 'reduce' || (html.dataset.motion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);   // Settings > Motion > Full overrides the system preference
  const S = { open: false, mode: 'menu', cat: 0, sel: {}, cats: [], layer: 'list', hasScene: false, ctxItem: null, ctxSel: 0, data: { stored: [], registry: [], slots: [], est: null, persisted: null }, busy: false };

  // ---------- DOM ----------
  const root = document.createElement('div'); root.id = 'xmb'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'n0ise Core menu'); root.setAttribute('aria-modal', 'true');
  root.innerHTML = `<canvas class="x-wave" aria-hidden="true"></canvas><div class="x-fallback" aria-hidden="true"></div><div class="x-scrim" aria-hidden="true"></div>
  <header class="x-top"><div class="x-brand"><b>n0ise</b><span>Core</span><i id="x-where"></i></div><button id="x-find">${xi('search', 18)}<span>Search</span><kbd>/</kbd></button><div class="x-clock" id="x-clock" aria-hidden="true"></div></header>
  <div id="x-search" role="dialog" aria-modal="true" aria-label="Search Core" hidden><section>
    <div class="x-search-head"><input id="x-query" placeholder="Find games, tools and settings" aria-label="Search Core" autocomplete="off"><button type="button" id="x-search-close" aria-label="Close search">Close</button></div>
    <div id="x-results"></div><small>↑ ↓ &nbsp; Navigate　 Enter &nbsp; Open　 Esc &nbsp; Close</small>
  </section></div>
  <aside id="x-preview" aria-hidden="true"></aside><main class="x-stage" id="x-stage"><nav class="x-cats" id="x-cats" role="tablist" aria-label="Categories"></nav><div class="x-cols" id="x-cols"></div></main>
  <footer class="x-hints" id="x-hints" role="group" aria-label="Menu actions"></footer>
  <div class="x-prog" id="x-prog" hidden role="status"><div><b id="x-prog-t"></b><i><u id="x-prog-b"></u></i><small id="x-prog-s"></small></div></div>
  <div class="x-ctx" id="x-ctx" role="menu" hidden></div>
  <div class="x-dlg" id="x-dlg" role="alertdialog" aria-modal="true" hidden><div class="x-card"><b id="x-dlg-t"></b><div id="x-dlg-b"></div><div class="x-row" id="x-dlg-r"></div></div></div>
  <div class="x-boot" id="x-boot" hidden aria-hidden="true"><div class="x-mark"><b>n0ise</b><span>Core</span></div><small>Press any button</small></div>`;
  document.body.appendChild(root);
  const $ = id => root.querySelector('#' + id), catsEl = $('x-cats'), colsEl = $('x-cols'), ctxEl = $('x-ctx'), dlgEl = $('x-dlg'), hintsEl = $('x-hints'), stage = $('x-stage');
  const wave = createWave(root.querySelector('.x-wave'));

  // ---------- palette / background ----------
  const applyPalette = () => {
    const p = paletteFor(prefs.theme); wave.setPalette(p); root.style.setProperty('--x-glow', p.css.glow); root.style.setProperty('--x-top', p.css.top); root.style.setProperty('--x-bot', p.css.bot);
    root.querySelector('.x-fallback').style.background = `linear-gradient(180deg, ${p.css.top}, ${p.css.bot})`;
  };
  const waveWanted = () => prefs.wave && wave.ok && !lowQ() && !reduced();
  const syncBackground = () => {
    const scene = S.hasScene || S.mode === 'pause'; root.dataset.bg = scene ? 'scene' : 'wave'; root.dataset.static = waveWanted() ? '0' : prefs.wave && wave.ok && !lowQ() ? 'still' : '1';
    if (!scene && waveWanted() && S.open) wave.start(); else { wave.stop(); if (!scene && !waveWanted() && wave.ok && prefs.wave && !lowQ()) wave.still(); }
  };
  const tickClock = () => { const d = new Date(); $('x-clock').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
  setInterval(() => { if (S.open) { tickClock(); if (prefs.theme === 'auto') applyPalette(); } }, 30000);
  applyPalette(); tickClock();

  // ---------- data ----------
  const hasProject = () => !!(a.projects && a.projects.current && a.projects.current.id);
  async function refresh(keepFocus = true) {
    if (S.busy) return; S.busy = true;
    try {
      const r = await a.projects.list(); S.data.stored = r.stored || []; S.data.registry = r.registry || [];
      S.data.slots = await (a.save && a.save.allSlots ? a.save.allSlots() : []).catch(() => []);
      S.data.est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => null) : null;
      S.data.persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => null) : null;
    } catch (e) { /* the lists simply stay as they were */ }
    S.busy = false; if (S.open) render(keepFocus);
  }

  // ---------- items ----------
  const std = (it, extra = []) => { const c = []; if (it.open) c.push({ id: 'open', label: it.step ? 'Change' : 'Open', icon: 'open', run: it.open }); c.push(...extra); c.push({ id: 'info', label: 'Info', icon: 'info', run: () => showInfo(it.label, it.info ? it.info() : [['Name', it.label], ['About', String(it.desc || '').replace(/<[^>]+>/g, '')], ...(it.value ? [['Now', it.value()]] : [])]) }); return c; };
  const launch = (choice) => () => { if(choice==='world' && !a.geo?.active){ location.href='mzanzi.html'; return; } ws.launch(choice); };
  async function newBlank() {
    if(S.layer!=='list')return;
    let human=null;try{human=savedCreatorBody(localStorage);}catch{}const buttons=[{label:'Cancel'},{label:'Basic body',def:!human},...(human?[{label:'Use saved human',cls:'ok',def:true}]:[]),{label:'Open Character Builder'}];
    dlgEl.dataset.creator='1';const i=await dialog({title:'Create a Blank world',body:'<p>Start with an empty editable scene. Choose how you want to play-test what you build.</p><p><b>Basic body</b> · Lightweight local rig; same movement and physics.</p><p><b>Saved human</b> · '+(human?'Your latest character sent from Character Builder. A copy is saved in this project.':'No sent character found. Open Character Builder to make or choose one.')+'</p><p><b>Character Builder</b> · Customize or load a look, then choose Use in Core.</p><p>You can start without an account.</p>',buttons});delete dlgEl.dataset.creator;
    if(i<1)return;
    if(buttons[i].label==='Open Character Builder') {if(await ws.confirmReplacement('Opening Character Builder'))location.href='character.html?from=core-blank';return;}
    const body=buttons[i].label==='Use saved human'?human:{version:1,mode:'basic'};
    return ws.launch('project:blank-level',{creatorBody:body});
  }
  const need = (cond, msg) => { if (!cond) { ui.toast(msg); snd('error'); } return cond; };

  function slotItems(mode) {
    const pid = a.projects.current && a.projects.current.id, out = [];
    const mine = S.data.slots.filter(s => s.project === pid);
    const N = Math.max(3, Math.min(8, mine.reduce((m, s) => Math.max(m, s.slot), 0) + 1));
    if (mode === 'save') for (let n = 1; n <= N; n++) {
      const s = mine.find(x => x.slot === n);
      out.push({ id: 'slot' + n, label: 'Slot ' + n, icon: 'slot', thumb: s && s.thumb, desc: s ? 'Saved ' + ago(s.at) + ' · ' + esc(s.label || '') : 'Empty. Save the game here.', meta: s ? fmtBytes(s.bytes) : '',
        open: async () => { await doSaveSlot(n); }, ctx: slotCtx(s, n, true), info: s ? () => slotInfo(s) : null });
    } else for (const s of S.data.slots.sort((x, y) => y.at - x.at).slice(0, 12)) {
      out.push({ id: 'sv' + s.project + s.slot, label: (s.projectName || s.project) + ' · slot ' + s.slot, icon: 'slot', thumb: s.thumb, desc: 'Saved ' + ago(s.at) + ' · ' + esc(s.label || ''), meta: fmtBytes(s.bytes),
        open: () => doLoadSlot(s), ctx: slotCtx(s, s.slot, false), info: () => slotInfo(s) });
    }
    return out;
  }
  const slotInfo = s => [['Project', s.projectName || s.project], ['Slot', String(s.slot)], ['Saved', new Date(s.at).toLocaleString()], ['Where', s.label || '—'], ['Size', fmtBytes(s.bytes)]];
  const slotCtx = (s, n, canSave) => [{ id: 'open', label: s ? 'Load' : 'Save here', icon: s ? 'open' : 'save', run: () => s ? doLoadSlot(s) : doSaveSlot(n) },
    ...(canSave && s ? [{ id: 'save', label: 'Overwrite', icon: 'save', run: () => doSaveSlot(n) }] : []),
    ...(s ? [{ id: 'export', label: 'Export .n0save', icon: 'export', run: () => runBusy('Exporting save', p => a.save.exportSlot(s.project, s.slot, p)) },
      { id: 'delete', label: 'Delete', icon: 'delete', danger: true, run: async () => { if (await ask({ title: 'Delete this save?', body: 'Slot ' + n + ' will be removed from this browser. Export it first if you want to keep it.', ok: 'Delete', danger: true })) { await a.save.deleteSlot(s.project, s.slot); ui.toast('Deleted slot ' + n); refresh(); } } },
      { id: 'info', label: 'Info', icon: 'info', run: () => showInfo('Slot ' + n, slotInfo(s)) }] : [])];
  async function doSaveSlot(n) {
    const r = await a.save.saveSlot(n); if (r.ok) { ui.toast(r.msg); snd('chime'); refresh(); if (S.mode === 'pause') close(); } else { ui.toast(r.msg); snd('error'); }
  }
  async function doLoadSlot(s) {
    const r = await a.save.loadSlot(s.project, s.slot); if (!r.ok) { ui.toast(r.msg); snd('error'); return; } ui.toast(r.msg); snd('chime'); S.hasScene = true; close(true);
  }

  function projectItems() {
    const out = [], cur = a.projects.current, f = a.files, cw=a.creatorWorkspace;
    if(cw?.enabled)out.push({id:'developer-account',label:cw.owner?'Account developments · this device':'Connect account · optional',icon:'person',desc:cw.owner?'Saved to this account on this browser. No cross-device sync. Switch to Guest to open older anonymous projects.':'Create and save freely here. Connect your n0ise account for a separate account workspace on this device. Existing guest drafts will stay here.',...(cw.owner?{info:()=>[['Storage','This device, account workspace'],['Cross-device sync','Not available yet']]}:{open:()=>cw.switchTo('account',ws.confirmReplacement)})});
    if(cw?.owner)out.push({id:'developer-guest',label:'Switch to guest drafts',icon:'folderopen',desc:'Keep account projects separate from older anonymous drafts.',open:()=>cw.switchTo('guest',ws.confirmReplacement)});
    out.push({ id: 'openfile', label: 'Open file', icon: 'folderopen', desc: 'Open a .n0project or .n0save from your device. You can also drop one onto the page.', open: () => f.openFile() });
    out.push({ id: 'save', label: cur && cur.id ? 'Save' : 'Save project', icon: 'save', desc: cur && cur.id ? 'Save "' + esc(cur.name) + '"' + (cur.file ? ' back to ' + esc(cur.file) : ' in this browser') + '.' : 'Save this scene as a project in this browser.', open: () => need(canSaveScene(), 'There is nothing to save yet. Start or open a scene first.') && f.save() });
    out.push({ id: 'saveas', label: 'Save as / Download', icon: 'saveas', desc: 'Download the project as one .n0project file with every scene and asset inside.', open: () => need(canSaveScene(), 'There is nothing to save yet. Start or open a scene first.') && f.saveAs() });
    if (S.hasScene) out.push({ id: 'publish-game-html', label: 'Publish game (HTML)', icon: 'saveas', desc: 'Prepare a standalone playable file with the current edits. Choose all project scenes or only this scene.', open: () => n0.workspace.publishGame() });
    if (cur?.id) out.push({ id: 'export-project-html', label: 'Export saved project as HTML', icon: 'saveas', desc: 'Pack the saved local scenes at their starting state. No live streamed maps or save slots. Some visuals and audio can fall back offline.', open: async () => {
      const proceed = await ask({ title: 'Export the saved project?', body: 'Only saved local scenes at their starting state are included. Unsaved changes, save slots and live maps are not included. Some visuals and audio can fall back offline.', ok: 'Export HTML', cancel: 'Cancel' });
      if (!proceed) return;
      try { ui.toast((await a.projects.exportProjectPlayer(cur.id)).msg); }
      catch (e) { ui.toast('Could not export: ' + (e.message || e)); snd('error'); }
    } });
    const rec = S.data.stored[0];
    if (rec) out.push({ id: 'recent', label: 'Recent', icon: 'recent', thumb: rec.thumb, desc: esc(rec.name) + ' · edited ' + ago(rec.updated), open: () => openProject(rec.id) });
    for (const p of S.data.stored) out.push({
      id: 'p:' + p.id, label: p.name, icon: 'cube', thumb: p.thumb, desc: 'Edited ' + ago(p.updated) + ' · ' + p.scenes + ' scene' + (p.scenes === 1 ? '' : 's') + (cur && cur.id === p.id ? ' · open now' : ''), meta: fmtBytes(p.bytes), project: p,
      open: () => openProject(p.id), info: () => projectInfo(p.id),
      ctx: [{ id: 'open', label: 'Open', icon: 'open', run: () => openProject(p.id) },
        { id: 'save', label: 'Save', icon: 'save', disabled: !(cur && cur.id === p.id), run: () => f.save() },
        { id: 'saveas', label: 'Save as / Download', icon: 'download', run: () => runBusy('Exporting ' + p.name, pr => f.downloadProject(p.id, pr)) },
        { id: 'duplicate', label: 'Duplicate', icon: 'duplicate', run: async () => { const r = await a.projects.duplicate(p.id); ui.toast(r.msg); refresh(); } },
        { id: 'rename', label: 'Rename', icon: 'rename', run: async () => { const n = await askText('Rename project', p.name); if (n && n !== p.name) { const r = await a.projects.rename(p.id, n); ui.toast(r.msg); refresh(); } } },
        { id: 'delete', label: 'Delete', icon: 'delete', danger: true, run: async () => { if (await ask({ title: 'Delete "' + p.name + '"?', body: 'This removes the project, its assets and its save slots from this browser. It cannot be undone. Download it first if you may want it back.', ok: 'Delete', danger: true })) { const r = await a.projects.remove(p.id); ui.toast(r.msg); refresh(); } } },
        { id: 'info', label: 'Info', icon: 'info', run: () => projectInfo(p.id) }] });
    const e = S.data.est; out.push({ id: 'storage', label: 'Storage', icon: 'storage', desc: e ? fmtBytes(e.usage) + ' of ' + fmtBytes(e.quota) + ' used' + (S.data.persisted ? ' · kept safe' : ' · the browser may clear it when space runs low') : 'This browser does not report storage use.', meta: S.data.persisted ? 'Persistent' : 'Not persistent',
      open: async () => { const ok = await f.persist(); ui.toast(ok ? 'This browser will now keep your projects.' : 'The browser did not grant persistent storage. Download projects you care about.'); refresh(); },
      info: () => [['Used', e ? fmtBytes(e.usage) : '—'], ['Quota', e ? fmtBytes(e.quota) : '—'], ['Persistent', S.data.persisted ? 'Yes' : 'No'], ['Projects', String(S.data.stored.length)], ['Save slots', String(S.data.slots.length)]] });
    return out;
  }
  const canSaveScene = () => !!(a.core && a.entities);
  async function openProject(id) { const r = await a.projects.open(id); if (r && r.msg) ui.toast(r.msg); if (r && r.ok === false) snd('error'); }
  async function projectInfo(id) { const i = await a.projects.info(id); if (!i) { ui.toast('That project is gone.'); return; } showInfo(i.name, [['Scenes', i.scenes.join(', ') || '—'], ['Assets', String(i.assets)], ['Save slots', String(i.slots)], ['Size', fmtBytes(i.bytes)], ['Template', i.template], ['Edited', new Date(i.updated).toLocaleString()], ['File', i.file || 'Browser storage only']]); }
  async function runBusy(title, fn) {
    const P = progress(title); try { const r = await fn(P.set); P.done(r && r.msg ? r.msg : 'Done'); if (r && r.msg) ui.toast(r.msg); snd('chime'); return r; } catch (e) { P.fail(e.message || String(e)); ui.toast(e.message || String(e)); snd('error'); }
  }

  const val = (id, label, icon, desc, get, step, ok) => ({ id, label, icon, desc, value: get, step, open: ok || (() => step(1)) });
  // Keep project authoring separate from device preferences. Both local and streamed
  // vehicles consume drive.default, but their simulation and class modifiers differ.
  function projectBraking() {
    const read = () => a.handling.resolve('drive.default');
    const write = value => {
      const r = a.core.exec({ cmd: 'mechanics.set', scope: 'project', profile: 'drive.default', field: 'braking', value });
      if (!r.ok) ui.toast(r.msg);
      updateValues();
    };
    return {
      id: 'project-braking', label: 'Project braking', icon: 'car',
      desc: 'Vehicle braking in this project, not a device preference. Blank levels and the South Africa map read this setting. Individual vehicles can override it.',
      value: () => read().values.braking.toFixed(2) + '× · ' + read().source.braking,
      open: async () => {
        const r = read(), limits = a.core.exec({ cmd: 'mechanics.get' }).fields.braking;
        const choice = await dialog({ title: 'Project braking', input: true,
          body: '<label>Base brake multiplier <input id="x-braking" type="number" inputmode="decimal" min="' + limits[0] + '" max="' + limits[1] + '" step="any" value="' + (a.handling.state.project['drive.default']?.braking ?? r.values.braking) + '"></label><p>Use ' + limits.join(' to ') + '. A project edit is undoable and travels with the scene when saved. Vehicles keep their own handling.' + (r.source.braking === 'tweak' ? ' A temporary Play tweak is masking this value.' : '') + '</p>',
          buttons: [{ label: 'Cancel' }, { label: 'Inherit profile' }, { label: 'Apply', cls: 'ok', def: true }] });
        if (choice === 1) { if (a.handling.state.project['drive.default']?.braking != null) write(null); }
        if (choice === 2) {
          const input = dlgEl.querySelector('#x-braking'), value = input.valueAsNumber;
          if (!Number.isFinite(value) || !input.validity.valid) { ui.toast('Brake multiplier must be ' + limits.join(' to ') + '. Nothing changed.'); return; }
          if (value !== a.handling.state.project['drive.default']?.braking) write(value);
        }
      }
    };
  }
  function settingsItems() {
    const N = window.n0iseSound || {};
    return [
      ...(S.hasScene && a.handling ? [projectBraking()] : []),
      val('theme', 'Colour theme', 'palette', 'Time of day follows the month and the hour. Or pick one colour.', () => (THEMES.find(t => t[0] === prefs.theme) || THEMES[0])[1], d => { const i = (THEMES.findIndex(t => t[0] === prefs.theme) + d + THEMES.length) % THEMES.length; prefs.theme = THEMES[i][0]; savePrefs(); applyPalette(); }),
      val('wave', 'Wave background', 'wave', reduced() ? 'The silk behind the menu. It is still because reduced motion is on. Set Motion to Full to let it move.' : 'The moving silk behind the menu. Off gives a plain background.', () => prefs.wave ? 'On' : 'Off', () => { prefs.wave = !prefs.wave; savePrefs(); syncBackground(); }),
      val('volume', 'Volume', 'volume', 'One volume for every menu sound and the music.', () => Math.round((N.volume ?? 1) * 100) + '%', d => { N.setVolume && N.setVolume(Math.round(((N.volume ?? 1) + d * 0.1) * 10) / 10); }, () => { N.setVolume && N.setVolume(((N.volume ?? 1) + 0.1) > 1.001 ? 0 : (N.volume ?? 1) + 0.1); }),
      val('mute', 'Mute', 'mute', 'Silence every menu sound and the music.', () => N.muted ? 'Muted' : 'Sound on', () => { N.setMute && N.setMute(!N.muted); }),
      val('music', 'Menu music', 'music', 'A slow original piece, played live by the browser. It fades out when a scene opens.', () => N.music && N.music() ? 'On' : 'Off', () => { N.ambient && N.ambient(!(N.music && N.music())); }),
      val('quality', 'Quality', 'gauge', 'Render scale and shadows. Low also stops the wave.', () => ({ low: 'Low', med: 'Medium', high: 'High', ultra: 'Ultra' })[html.dataset.quality] || 'High', d => { const q = ['low', 'med', 'high', 'ultra'], i = (q.indexOf(html.dataset.quality || 'high') + d + q.length) % q.length; window.n0ui && window.n0ui.setPref ? window.n0ui.setPref('quality', q[i]) : (html.dataset.quality = q[i]); setTimeout(syncBackground, 50); }),
      val('motion', 'Motion', 'motion', 'Reduce turns off the wave, springs and transitions.', () => ({ system: 'System', full: 'Full', reduce: 'Reduced' })[(window.n0ui && window.n0ui.prefs.motion) || 'system'], d => { const m = ['system', 'full', 'reduce'], cur = (window.n0ui && window.n0ui.prefs.motion) || 'system', i = (m.indexOf(cur) + d + m.length) % m.length; window.n0ui && window.n0ui.setPref && window.n0ui.setPref('motion', m[i]); setTimeout(() => { syncBackground(); }, 50); }),
      { id: 'more', label: 'All settings', icon: 'settings', desc: 'Glass, tooltips, controller and clearing local data.', open: () => { close(true); window.n0ui && window.n0ui.settings && window.n0ui.settings(); } },
      val('startup', 'Start-up sequence', 'boot', 'Show the title and play the start-up sound when Core opens. Once per tab.', () => prefs.startup === false ? 'Off' : 'On', () => { prefs.startup = prefs.startup === false; savePrefs(); }),
      { id: 'boot', label: 'Replay start-up', icon: 'boot', desc: 'Show the start-up sequence again.', open: () => boot(true) },
    ];
  }

  // This gate only reveals a menu of public examples. Never use the shared invitation for a profile with a personal verifier.
  const demoKey = 'n0.astra.localDemos';
  let publicMenuSession = false;
  window.addEventListener('storage', e => {
    if (publicMenuSession && e.key === demoKey && e.newValue !== null) {
      publicMenuSession = false; S.unlocked = false; if (S.open) render(true);
    }
  });
  async function toggleDemos() {
    if (S.unlocked) { S.unlocked = false; publicMenuSession = false; render(true); return; }
    try {
      const stored = localStorage.getItem(demoKey), fresh = stored === null;
      const ask = (title, offerPersonal = false) => dialog({ title,
        body: '<input id="x-in" type="password" maxlength="100" aria-label="Demo password" autocomplete="off">',
        input: true, buttons: [{label:'Cancel'}, ...(offerPersonal ? [{label:'Use a personal password'}] : []), {label:'Continue', cls:'ok', def:true}]
      }).then(i => {
        const field = dlgEl.querySelector('#x-in');
        const out = { password:i === (offerPersonal ? 2 : 1) ? field.value : '', personal:offerPersonal && i === 1 };
        field.value = ''; return out;
      });
      let answer = await ask(fresh ? 'Enter the demo code' : 'Unlock development projects', fresh);
      const personalSetup = fresh && answer.personal;
      if (personalSetup) answer = await ask('Set a personal demo password');
      if (!answer.password) return;
      if (personalSetup) {
        const repeat = await ask('Repeat the password');
        if (!repeat.password) return;
        if (answer.password !== repeat.password) return ui.toast('Passwords differ');
      }
      const publicMode = fresh && !personalSetup;
      const salt = publicMode ? 'n0ise.Core.public-demo.v1' : personalSetup ? crypto.randomUUID() : stored.split('.')[0];
      const bytes = v => new TextEncoder().encode(v);
      const material = await crypto.subtle.importKey('raw', bytes(answer.password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:bytes(salt), iterations:600000, hash:'SHA-256'}, material, 256);
      const value = salt + '.' + btoa(String.fromCharCode(...new Uint8Array(bits)));
      // On a previous profile only its original stored verifier is eligible. Do not overwrite a setting made in another tab.
      if (localStorage.getItem(demoKey) !== stored) return ui.toast('Demo settings changed. Open the menu again.');
      if (!personalSetup && value !== (publicMode ? 'n0ise.Core.public-demo.v1.m/4u9kHr1c+zlo1ISTKT7NMGZ1fXMJb279Rab2nNejQ=' : stored)) return ui.toast('Incorrect code or password');
      if (personalSetup) localStorage.setItem(demoKey, value);
      publicMenuSession = publicMode; S.unlocked = true; render(true);
    } catch { ui.toast('Demo unlock requires HTTPS or localhost and browser storage.'); }
    finally { const field = dlgEl.querySelector('#x-in'); if (field?.type === 'password') field.value = ''; }
  }

  function buildCats() {
    const scene = S.hasScene, editing = a.mode === 'edit', cats = [];
    if (S.mode === 'pause') {
      cats.push({ id: 'game', label: 'Game', icon: 'game', items: [
        { id: 'resume', label: 'Resume', icon: 'resume', desc: 'Back to ' + esc(a.name || 'the scene') + '.', open: () => close() },
        ...slotItems('save'),
        ...Object.keys(window.__N0_PLAYER__?.project?.scenes || {}).map(id => ({ id: 'player-scene:' + id, label: id, icon: 'cube', desc: 'Start this scene from its saved starting state.', open: async () => { if (await a.openPlayerScene(id)) close(); } })),

        { id: 'restart', label: 'Restart scene', icon: 'restart', desc: 'Start this scene again from the beginning.', open: async () => { close(); const r = a.projects.current && a.projects.current.id ? await a.projects.open(a.projects.current.id) : null; if (!r) ui.toast('Open it again from Projects to restart it.'); } },
        { id: 'quit', label: 'Quit to menu', icon: 'home', desc: 'Back to the main menu. Unsaved changes stay in autosave.', open: () => { close(true); ui.showStart(a.core.hasSave()); } }] });
      if (a.level && !window.__N0_PLAYER__) cats.push({ id: 'places', label: 'Places', icon: 'island', items: a.film.places.map(([id, n, d]) => ({ id: 'pl:' + id, pic: pic('place-' + id), label: n, icon: 'island', desc: d + '. Goes around what you have built. Undo takes it away.', open: () => { close(); a.film.place(id, true); } })) });
      cats.push({ id: 'edit', label: 'Edit', icon: 'edit', items: [
        { id: 'mode', label: editing ? 'Play the scene' : 'Edit the scene', icon: editing ? 'play' : 'edit', desc: editing ? 'Run the scene as a player.' : 'Sculpt, place and build.', open: () => { close(); a.toggleMode(); } },
        { id: 'undo', label: 'Undo', icon: 'undo', desc: 'Step back one change.', open: () => { a.undo(); ui.updHist(); refreshSoon(); } },
        { id: 'redo', label: 'Redo', icon: 'redo', desc: 'Step forward one change.', open: () => { a.redo(); ui.updHist(); refreshSoon(); } },
        ...outlinerItems(),
        { id: 'shot', label: 'Screenshot', icon: 'camera', desc: 'Save a picture of the scene.', open: () => { close(); setTimeout(() => a.snap(), 200); } },
        { id: 'console', label: 'Console', icon: 'console', desc: 'Type commands, the same ones an AI can send.', open: () => { close(); ui.toggleConsole(true); } }] });
      cats.push({ id: 'projects', label: 'My Developments', icon: 'projects', items: projectItems() });
    } else {
      const recents = S.data.stored.slice(0, 4).map(p => ({ id: 'r:' + p.id, label: p.name, icon: 'cube', thumb: p.thumb, desc: 'Edited ' + ago(p.updated) + ' · ' + p.scenes + ' scene' + (p.scenes === 1 ? '' : 's'), open: () => openProject(p.id), info: () => projectInfo(p.id) }));
      cats.push({ id: 'home', label: 'Home', icon: 'home', items: [
        { id:'home-new',pic:pic('blank'),label:'New level',icon:'blank',desc:'Create your own world, then play-test it.',open:newBlank },
        ...(scene ? [{ id: 'resume', label: 'Resume', icon: 'resume', desc: 'Back to ' + esc(a.name || 'your scene') + '.', open: () => close() }] : []),
        ...(a.geo && a.geo.active ? [{ id: 'leave', label: 'Return to local scene', icon: 'back', desc: 'Leave South Africa and go back to the scene you were editing.', open: () => { a.geo.close(); render(true); } }] : []),
        ...(a.core.hasSave() ? [{ id: 'continue', label: 'Continue', icon: 'recent', desc: 'Pick up your last autosaved scene.', open: launch('continue') }] : []),
        ...slotItems('load').slice(0, 4), ...recents,
        { id: 'home-open', label: 'Open a file', icon: 'folderopen', desc: 'A .n0project, .n0save, .n0scene or .n0world from your device. You can also drop one onto the page.', open: () => a.files.openFile() }] });
      cats.push({ id: 'play', label: 'Development', icon: 'lab', items: [
        { id:'demo-lock', label:S.unlocked ? 'Lock demos' : 'Unlock demos', icon:'game', desc:'Experimental worlds and labs. Enter the demo code or use your existing personal password. This only changes the menu.', open:toggleDemos },
        ...(S.unlocked ? [
        { id: 'neural-net', label: 'Neural-Net', icon: 'game', desc: 'A strange town inside the internet. Choose a body, explore, and meet others on a hosted network.', open: launch('neural-net') },
        { id:'quay-job', label:'Blackwater', icon:'car', desc:'The Quay Job · One diamond, two guards and a way out. Go in quietly or don’t.', open:launch('blackwater') },
        { id:'harbour-run', label:'Breakwater', icon:'car', desc:'Race the dock clock. Cross Amber, Teal and Coral in 90 seconds. F to drive, hold Q for weapons.', open:launch('breakwater') },
        { id:'blackwater', label:'Edit Blackwater', icon:'car', desc:'Change the shop, streets, guards and boathouse, then play your version.', open:launch('project:blackwater') },
        { id:'breakwater', label:'Edit Breakwater', icon:'car', desc:'Inspect the harbour course, change checkpoints in Build → Game, then export your own version.', open:launch('project:breakwater') },
        { id: 'first', pic: pic('first'), label:'First person', icon:'target', desc:'A practice range with weapons, health pickups and a timed mission.', open:launch('project:starter-fps') },
        { id: 'third', pic: pic('third'), label:'Third person', icon:'person', desc:'Edit the course or press E to climb the stairs and ride the platform to the orange arch.', open:launch('project:starter-third') },
        { id: 'drive', pic: pic('drive'), label:'Driving', icon:'car', desc:'Start with a car, a ramp and a block. Press F beside the car to drive.', open:launch('project:vehicle-yard') },
        { id: 'platform', pic: pic('platform'), label:'Platformer', icon:'game', desc:'Build on a playable coin course with a finish flag.', open:launch('project:coin-run') },
        ...GAMES.map(([id, n, d]) => ({ id: 'g:' + id, label: n, icon: { racer: 'car', 'scenic-drive':'car','sand-drive':'car', stunts: 'car', brawler: 'person', shooter: 'target', open: 'city' }[id] || 'game', desc: d + '. Plays at once; every piece can be changed.', open: async () => { await ws.launch('project:blank-level'); for (let i = 0; i < 60 && !a.level; i++) await new Promise(r => setTimeout(r, 100)); a.editor.startGame(id, n); } })),
        ...a.film.places.map(([id, n, d]) => ({ id: 'pl:' + id, pic: pic('place-' + id), label: n, icon: 'island', desc: d + '. A finished place to walk in and build on.', open: launch('place:' + id) })),
        ...BIOMES.map(([id, n, ic, d]) => ({ id: 'b:' + id, pic: pic(id), label: n, icon: ic, desc: d, open: launch('biome:' + id) })),
        ...S.data.registry.filter(p=>!['blank-level','starter-fps','starter-third','vehicle-yard','coin-run','blackwater','breakwater','soma-03','coast-demo'].includes(p.id)).map(p=>({id:'s:'+p.id,label:p.name,icon:'cube',svg:seedThumb(p),desc:esc(p.about),meta:'Seed · '+esc(p.status),open:()=>openProject(p.id),info:()=>[['Template',p.template],['Status',p.status],['Systems',p.systems.join(',')],['About',p.about]]})),
        ...LABS.map(([id, n, ic, d]) => ({ id: 'l:' + id, label: n, icon: ic === 'game' ? 'lab' : ic, desc: d, open: launch(id) })),
        ...EXAMPLES.map(([id, name, ic, d]) => ({ id: 'ex:' + id, label: name, icon: ic, desc: d, open: launch(id), ctx: [{ id: 'open', label: 'Open', icon: 'open', run: launch(id) }, { id: 'duplicate', label: 'Duplicate to Projects', icon: 'duplicate', hidden: ['world', 'leviathan', 'first-light', 'horde', 'horde-tps'].includes(id), run: async () => { await ws.launch(id); setTimeout(async () => { const r = await a.projects.save(name + ' copy'); ui.toast(r.msg); }, 2500); } }, { id: 'info', label: 'Info', icon: 'info', run: () => showInfo(name, [['Name', name], ['About', d]]) }] }))] : [])] });
      cats.push({ id: 'create', label: 'Create', icon: 'create', items: [
        { id: 'blank', pic: pic('blank'), label: 'Blank level', icon: 'blank', desc: 'Your empty editable world. Pick a body, build, play-test and save a local project.', open: newBlank },
        ...(scene ? [{ id: 'edit', label: 'Edit this scene', icon: 'edit', desc: 'Sculpt, place and build in ' + esc(a.name || 'the scene') + '.', open: () => { close(true); if (a.mode !== 'edit') a.setMode('edit'); } }] : []),
        ...(scene && editing ? [{ id: 'neural-draft', label: 'Send to Neural-Net', icon: 'world', desc: 'Prepare a compatible static world draft from this Core level. Nothing is published until you review it.', open: () => sendCoreDraft(a) }] : []),
        { id: 'import', label: 'Import a world', icon: 'upload', desc: 'Open a .n0world or .n0scene file.', open: () => a.files.openFile() }] });
      cats.push({ id: 'projects', label: 'My Developments', icon: 'projects', items: projectItems() });
      cats.push({ id: 'library', label: 'Library', icon: 'library', items: [
        ...['retail', 'street', 'nature', 'vehicle'].map(t => ({ id: 'a:' + t, label: t[0].toUpperCase() + t.slice(1), icon: t === 'vehicle' ? 'car' : t === 'nature' ? 'island' : t === 'street' ? 'city' : 'cube', desc: 'Browse and place ' + t + ' assets in the editor.', open: () => { close(true); ui.placeTag = t; if (!scene) { ws.launch('project:blank-level'); } else { if (a.mode !== 'edit') a.setMode('edit'); ui.setGroup(3); } } })),
        ...(a.importer ? a.importer.list().map(m => ({ id: 'm:' + m.id, label: m.name, icon: 'cube', desc: (m.license || 'No licence') + ' · ' + (m.tris || '?') + ' triangles', open: () => { if (scene) { close(true); a.core.exec({ cmd: 'asset.place', assetId: m.id }); } }, info: () => [['Id', m.id], ['Licence', m.license], ['Evidence', m.licenseEvidence], ['Source', m.source], ['Triangles', String(m.tris || '—')]],
          ctx: [{ id: 'open', label: 'Place in scene', icon: 'open', run: () => { if (scene) { close(true); a.core.exec({ cmd: 'asset.place', assetId: m.id }); } } }, { id: 'delete', label: 'Delete', icon: 'delete', danger: true, run: async () => { if (await ask({ title: 'Delete "' + m.name + '"?', body: 'The model is removed from this browser. Projects that use it will lose it unless you saved them first.', ok: 'Delete', danger: true })) { await a.importer.remove(m.id); refresh(); } } }, { id: 'info', label: 'Info', icon: 'info', run: () => showInfo(m.name, [['Id', m.id], ['Licence', m.license], ['Evidence', m.licenseEvidence]]) }] })) : []),
        { id: 'char', label: 'Character', icon: 'person', desc: 'Build the person you play as.', open: () => { location.href = 'character.html'; } },
        { id: 'apps', label: 'Other n0ise apps', icon: 'open', desc: 'Studio, 3D, Character, Camera and the rest.', open: () => { window.n0ui && window.n0ui.switcher ? window.n0ui.switcher(true) : (location.href = 'hub.html'); } },
        { id: 'studio', label: 'More 3D tools', icon: 'layers', desc: 'Sigil, Material, Build, Sculpt, Photo to 3D and the model viewer.', open: () => { location.href = '3d.html'; } }] });
    }
    cats.push({ id: 'settings', label: 'Settings', icon: 'settings', items: settingsItems() });
    cats.push({ id: 'help', label: 'Help', icon: 'help', items: [
      { id: 'guide', label: 'Controls and guide', icon: 'book', desc: 'Keyboard, controller and touch controls, and what is real.', open: () => { close(true); ui.showGuide(); } },
      { id: 'keys', label: 'Keyboard shortcuts', icon: 'keyboard', desc: 'Every shortcut on one sheet.', open: () => { close(true); window.n0ui && window.n0ui.shortcuts && window.n0ui.shortcuts(); } },
      { id: 'pad', label: 'Controller map', icon: 'pad', desc: 'What every button does.', open: () => { close(true); window.n0ui && window.n0ui.padmap && window.n0ui.padmap(); } },
      { id: 'real', label: 'What is real', icon: 'scale', desc: 'Working, approximated and planned, stated plainly.', open: () => { close(true); ui.showGuide(); } },
      { id: 'cmd', label: 'Console', icon: 'console', desc: 'Type commands, the same ones an AI can send.', open: () => { close(true); ui.toggleConsole(true); } },
      { id: 'about', label: 'About and licences', icon: 'info', desc: 'Third-party code and assets, with their licences.', open: () => { window.open('THIRD_PARTY.md', '_blank'); } }] });
    if (S.mode !== 'pause') {
      cats.unshift(cats.splice(cats.findIndex(c => c.id === 'create'),1)[0]);
      cats.push(cats.splice(cats.findIndex(c => c.id === 'play'), 1)[0]);   // experiments sit last, behind their lock
    }
    return cats;
  }
  function outlinerItems() {
    let list = []; try { list = a.core.exec({ cmd: 'entity.list' }).entities || []; } catch (e) { /* no entities yet */ }
    return list.slice(0, 40).map(x => ({ id: 'e:' + x.id, label: x.id, icon: 'cube', desc: x.prefab || 'Entity', open: () => { close(); ws.selectWorkspace('Scene'); },
      info: () => [['Id', x.id], ['Prefab', x.prefab || '—']],
      ctx: [{ id: 'open', label: 'Select', icon: 'open', run: () => { close(); ws.selectWorkspace('Scene'); } },
        { id: 'duplicate', label: 'Duplicate', icon: 'duplicate', run: () => { const r = a.core.exec({ cmd: 'entity.duplicate', id: x.id }); ui.toast(r.ok ? 'Duplicated' : (r.msg || 'Could not duplicate')); refreshSoon(); } },
        { id: 'delete', label: 'Delete', icon: 'delete', danger: true, run: () => { const r = a.core.exec({ cmd: 'entity.remove', id: x.id }); ui.toast(r.ok ? 'Removed ' + x.id : r.msg); ui.updHist(); refreshSoon(); } },
        { id: 'info', label: 'Info', icon: 'info', run: () => showInfo(x.id, [['Id', x.id], ['Prefab', x.prefab || '—']]) }] }));
  }
  const refreshSoon = () => setTimeout(() => S.open && render(true), 60);

  // ---------- render ----------
  const curCat = () => S.cats[S.cat], curItems = () => (curCat() ? curCat().items : []), selOf = i => Math.max(0, Math.min((S.cats[i] ? S.cats[i].items.length : 1) - 1, S.sel[S.cats[i] && S.cats[i].id] || 0));
  const pic = id => 'assets/core/menu/' + id + '.webp';
  const curItem = () => curItems()[selOf(S.cat)];
  const iconHtml = (it, size) => it.thumb ? `<img src="${esc(it.thumb)}" alt="" draggable="false">` : it.svg ? it.svg : xi(it.icon, size);
  function render(keepFocus = true) {
    const prevId = keepFocus && curItem() ? curItem().id : null, prevCat = curCat() && curCat().id;
    S.cats = buildCats();
    if (prevCat) { const i = S.cats.findIndex(c => c.id === prevCat); if (i >= 0) S.cat = i; }
    S.cat = Math.min(S.cat, S.cats.length - 1);
    if (prevId) { const c = curCat(), i = c.items.findIndex(x => x.id === prevId); if (i >= 0) S.sel[c.id] = i; }
    catsEl.innerHTML = S.cats.map((c, i) => `<button class="x-cat" role="tab" id="x-tab-${i}" aria-controls="x-list-${i}" data-c="${i}" data-sound="none" tabindex="-1" style="--i:${i}">${xi(c.icon, 30)}<span>${esc(c.label)}</span></button>`).join('');
    colsEl.innerHTML = S.cats.map((c, i) => `<div class="x-col" role="listbox" id="x-list-${i}" aria-labelledby="x-tab-${i}" aria-label="${esc(c.label)}" data-c="${i}" style="--i:${i}">${c.items.map((it, j) => `<button class="x-item${it.thumb || it.svg ? ' has-thumb' : ''}${it.disabled ? ' off' : ''}" role="option" data-j="${j}" data-sound="none" tabindex="-1"${it.disabled ? ' aria-disabled="true"' : ''}><span class="x-ib">${iconHtml(it, 34)}</span><span class="x-tx"><b class="x-lb">${esc(it.label)}</b><small class="x-ds">${it.desc || ''}</small></span><span class="x-val">${it.value ? esc(it.value()) : it.meta ? esc(it.meta) : ''}</span></button>`).join('')}</div>`).join('');
    layout(false); if (S.layer === 'list' && S.open) focusCur();
    else if (S.layer === 'search') filterMenu(true);
  }
  function layout() {
    const item = curItem(), preview = $('x-preview');
    preview.hidden = S.mode === 'pause' || !item || !(item.pic || item.thumb || item.svg);
    if (!preview.hidden) {
      preview.innerHTML = '<div class="x-pv">' + (item.pic ? '<img src="' + esc(item.pic) + '" alt="">' : iconHtml(item)) + '</div><strong>' + esc(item.label) + '</strong><p>' + (item.desc || '') + '</p>';
    }
    root.style.setProperty('--cat', S.cat);
    S.cats.forEach((c, i) => {
      const tab = catsEl.children[i], col = colsEl.children[i]; if (!tab || !col) return; const act = i === S.cat;
      tab.setAttribute('aria-selected', act); tab.classList.toggle('cur', act); col.classList.toggle('cur', act); col.setAttribute('aria-hidden', !act);
      const s = selOf(i); [...col.children].forEach((b, j) => { const o = j - s; b.style.setProperty('--o', o); b.classList.toggle('cur', o === 0); b.classList.toggle('above', o < 0); b.classList.toggle('below', o > 0); b.setAttribute('aria-selected', o === 0); b.tabIndex = act && o === 0 ? 0 : -1; b.hidden = false; b.dataset.far = Math.abs(o) > 7 ? '1' : '0'; b.setAttribute('aria-hidden', Math.abs(o) > 7); });
    });
    hintsEl.innerHTML = hints(); $('x-where').textContent = S.mode === 'pause' ? 'Paused' : (S.hasScene ? a.name || '' : '');
  }
  // Keep the XMB gestures and shortcuts, but expose the same actions as real thumb-sized buttons.
  // A visible category/row direction remains available even when the neighboring item is clipped.
  const hints = () => {
    const pad = hasPad, item = curItem(), index = selOf(S.cat), fresh = S.mode === 'menu' && !S.hasScene;
    const k = (action, text, label, key, disabled, primary = false) => `<button type="button" data-action="${action}" data-sound="none" aria-label="${esc(label)}" title="${esc(label)}${key ? ' · ' + key : ''}"${disabled ? ' disabled' : ''}${primary ? ' class="x-primary"' : ''}><span>${text}</span>${key ? '<kbd>' + key + '</kbd>' : ''}</button>`;
    const back = fresh ? S.cat === 0 ? 'Tools' : 'Create' : 'Resume';
    return k('back', back, fresh && S.cat === 0 ? 'Back to n0ise tools' : fresh ? 'Back to Create' : 'Resume scene', fresh && S.cat === 0 ? '' : pad ? '○' : 'Esc', false)
      + k('prev', '‹', 'Previous category', pad ? 'LB' : 'PgUp', S.cat === 0)
      + k('up', '↑', 'Previous item', '', index === 0)
      + k('ok', item?.step ? 'Change' : 'Open', (item?.step ? 'Change ' : 'Open ') + (item?.label || 'item'), pad ? '✕' : 'Enter', !item?.open || item.disabled, true)
      + k('down', '↓', 'Next item', '', index >= curItems().length - 1)
      + k('next', '›', 'Next category', pad ? 'RB' : 'PgDn', S.cat === S.cats.length - 1)
      + k('options', 'Options', 'Options for ' + (item?.label || 'item'), pad ? '△' : 'C', !item);
  };
  hintsEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled || S.layer !== 'list') return;
    if (btn.dataset.action === 'back' && S.mode === 'menu' && !S.hasScene && S.cat === 0) {
      // A fresh launcher has no scene to resume; leave through the shared app switcher.
      if (window.n0ui?.switcher) window.n0ui.switcher(true); else location.href = 'hub.html';
    } else act(btn.dataset.action);
  });
  function focusCur() { const col = colsEl.children[S.cat]; const b = col && col.children[selOf(S.cat)]; if (b) b.focus({ preventScroll: true }); }

  // ---------- movement ----------
  function moveItem(d) {
    const c = curCat(); if (!c || !c.items.length) return; const n = c.items.length, s = selOf(S.cat), t = Math.max(0, Math.min(n - 1, s + d));
    if (t === s) { snd('error'); bump(d > 0 ? 'down' : 'up'); return; } S.sel[c.id] = t; layout(); focusCur(); snd('tick');
  }
  function moveCat(d) { const t = Math.max(0, Math.min(S.cats.length - 1, S.cat + d)); if (t === S.cat) { snd('error'); bump(d > 0 ? 'right' : 'left'); return; } S.cat = t; layout(); focusCur(); snd('tock'); }
  function bump(dir) { root.dataset.bump = dir; setTimeout(() => { if (root.dataset.bump === dir) delete root.dataset.bump; }, 180); }
  function stepValue(d) { const it = curItem(); if (it && it.step) { it.step(d); snd('tick'); updateValues(); } else if (d > 0) moveCat(1); else moveCat(-1); }
  function updateValues() { const col = colsEl.children[S.cat]; curItems().forEach((it, j) => { const v = col.children[j] && col.children[j].querySelector('.x-val'); if (v && it.value) v.textContent = it.value(); }); }
  async function activate(it = curItem()) {
    if (!it || it.disabled) { snd('error'); return; }
    if (it.step) { it.open(); snd('tick'); updateValues(); return; }
    if (!it.open) { snd('error'); return; } snd('chime');
    try { const r = await it.open(); if (r && r.ok === false && r.msg) { ui.toast(r.msg); snd('error'); } } catch (e) { ui.toast(e && e.message || String(e)); snd('error'); }
  }

  // ---------- context menu ----------
  function openCtx() {
    const it = curItem(); if (!it) return; const items = (it.ctx && it.ctx.length ? it.ctx : std(it)).filter(x => !x.hidden);
    if (!items.length) { snd('error'); return; } S.ctxItem = { it, items }; S.ctxSel = 0; S.layer = 'ctx';
    ctxEl.innerHTML = `<b>${esc(it.label)}</b>` + items.map((x, i) => `<button role="menuitem" data-k="${i}" data-sound="none" class="${x.danger ? 'danger' : ''}" ${x.disabled ? 'aria-disabled="true"' : ''}>${xi(x.icon, 22)}<span>${esc(x.label)}</span></button>`).join('');
    const b = colsEl.children[S.cat].children[selOf(S.cat)], r = b.getBoundingClientRect(), W = innerWidth, H = innerHeight, w = 240, hgt = 56 + items.length * 48;
    ctxEl.style.left = Math.max(12, Math.min(W - w - 12, r.left + Math.min(r.width * 0.5, 160))) + 'px'; ctxEl.style.top = Math.max(60, Math.min(H - hgt - 12, r.bottom - 12)) + 'px'; ctxEl.hidden = false; requestAnimationFrame(() => ctxEl.classList.add('on'));
    ctxMark(); snd('tock');
  }
  const ctxMark = () => [...ctxEl.querySelectorAll('[role=menuitem]')].forEach((b, i) => { const on = i === S.ctxSel; b.classList.toggle('cur', on); b.tabIndex = on ? 0 : -1; if (on) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } });
  function closeCtx(quiet) { if (S.layer !== 'ctx') return; ctxEl.classList.remove('on'); ctxEl.hidden = true; S.layer = 'list'; S.ctxItem = null; if (!quiet) snd('back'); focusCur(); }
  async function runCtx() { const x = S.ctxItem.items[S.ctxSel]; if (x.disabled) { snd('error'); return; } closeCtx(true); snd('chime'); try { await x.run(); } catch (e) { ui.toast(e && e.message || String(e)); snd('error'); } }

  // ---------- dialogs ----------
  let dlgDone = null, dlgSel = 0, dlgBtns = [];
  const closeDlg = v => { dlgEl.hidden = true; S.layer = 'list'; const d = dlgDone; dlgDone = null; focusCur(); if (d) d(v); };
  function dialog({ title, body, buttons, input }) {
    return new Promise(res => {
      dlgDone = res; S.layer = 'dlg'; $('x-dlg-t').textContent = title; $('x-dlg-b').innerHTML = body; const r = $('x-dlg-r'); r.innerHTML = buttons.map((b, i) => `<button data-k="${i}" data-sound="none" class="${b.cls || ''}">${esc(b.label)}</button>`).join(''); dlgBtns = buttons;
      dlgSel = Math.max(0, buttons.findIndex(b => b.def)); dlgEl.hidden = false; markDlg(); if (input) { const f = dlgEl.querySelector('input'); f && f.focus(); f && f.select(); }
    });
  }
  const markDlg = () => [...dlgEl.querySelectorAll('#x-dlg-r button')].forEach((b, i) => { b.classList.toggle('cur', i === dlgSel); if (i === dlgSel && !dlgEl.querySelector('input')) b.focus({ preventScroll: true }); });
  const ask = ({ title, body, ok = 'OK', cancel = 'Cancel', danger }) => dialog({ title, body: '<p>' + esc(body) + '</p>', buttons: [{ label: cancel, v: false, def: !danger }, { label: ok, v: true, cls: danger ? 'danger' : 'ok', def: !!danger && false }] }).then(i => i === 1);
  const askText = (title, value) => dialog({ title, body: `<input id="x-in" type="text" value="${esc(value)}" maxlength="60" aria-label="${esc(title)}" autocomplete="off" spellcheck="false">`, input: true, buttons: [{ label: 'Cancel', def: false }, { label: 'Save', cls: 'ok', def: true }] }).then(i => { const v = (dlgEl.querySelector('#x-in') || {}).value; return i === 1 ? String(v || '').trim() : null; });
  const showInfo = (title, rows) => dialog({ title, body: '<dl>' + rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>', buttons: [{ label: 'Close', def: true, cls: 'ok' }] });
  dlgEl.addEventListener('click', e => { const b = e.target.closest('#x-dlg-r button'); if (b) { snd(+b.dataset.k === dlgBtns.length - 1 ? 'chime' : 'back'); closeDlg(+b.dataset.k); } });
  dlgEl.addEventListener('keydown', e => { if (e.target.matches('input') && e.key !== 'Enter' && e.key !== 'Escape') e.stopPropagation(); });
  // the confirm dialogs that already exist in the workspace shell are .ws-confirm: they keep working over the XMB (they sit above it)

  // ---------- progress ----------
  function progress(title) {
    const p = $('x-prog'); p.hidden = false; p.dataset.state = 'run'; $('x-prog-t').textContent = title; $('x-prog-b').style.width = '4%'; $('x-prog-s').textContent = 'Working…'; let hide = 0;
    return { set: (f, t) => { $('x-prog-b').style.width = Math.max(4, Math.round(f * 100)) + '%'; if (t) $('x-prog-s').textContent = t; },
      done: t => { $('x-prog-b').style.width = '100%'; p.dataset.state = 'ok'; $('x-prog-s').textContent = t; clearTimeout(hide); hide = setTimeout(() => { p.hidden = true; }, 3800); },
      fail: t => { p.dataset.state = 'bad'; $('x-prog-s').textContent = t; clearTimeout(hide); hide = setTimeout(() => { p.hidden = true; }, 6000); } };
  }
  S.progress = progress;

  // ---------- open / close ----------
  function open(mode = 'menu') {
    if (S.open && S.mode === mode) return; if (S.layer === 'boot') return; const was = S.open; S.mode = mode; S.open = true; ui.xmbOpen = true; ui.xmbPause = true; ui.root.classList.add('xmb-open'); html.dataset.xmb = 'open';
    root.hidden = false; root.dataset.mode = mode; if (!S.starting) { root.classList.remove('on'); wave.rise = 1; wave.riseTo = null; } S.layer = 'list'; closeCtx(true); dlgEl.hidden = true;
    if (!was) { S.cat = 0; }
    S.hasScene = S.hasScene || mode === 'pause'; applyPalette(); tickClock(); render(false); syncBackground(); refresh(true);
    setTimeout(() => { if (S.open) { root.classList.add('on'); focusCur(); } }, 34); if (!was && !S.starting) snd('chime'); if (!S.starting) score(true);
    if (a.session && a.session.pause) a.session.pause();
    try { a.ui.updHist(); } catch (e) { /* fine */ }
    startPad();
  }
  function close(silent) {
    if (S.layer === 'search') dismissSearch();
    if (!S.open) return; S.open = false; ui.xmbOpen = false; ui.xmbPause = false; ui.root.classList.remove('xmb-open'); delete html.dataset.xmb; closeCtx(true); if (!dlgEl.hidden) closeDlg(-1);
    root.classList.remove('on'); wave.stop(); score(false); if (!silent) snd('back'); setTimeout(() => { if (!S.open) root.hidden = true; }, reduced() ? 0 : 420);
    if (a.session && a.session.resume && !ui.startOpen) a.session.resume();
    if (ui.startOpen) { ui.hideStart(); }
    const c = document.getElementById('c'); c && c.focus && c.focus({ preventScroll: true });
  }
  // Start / Esc: open the pause overlay while playing, close whichever overlay is up
  function toggle() {
    if (S.layer === 'boot') return endBoot();
    if (S.open) { if (S.mode === 'menu' && !S.hasScene) { snd('error'); return; } close(); return; }
    if (a.engine && a.engine.capturing()) return;
    if (ui.modalOpen && ui.modalOpen()) return;
    open(S.hasScene || a.mode ? 'pause' : 'menu');
  }
  ui.openMenu = toggle;

  // ---------- one action vocabulary ----------
  const search = $('x-search'), query = $('x-query'), results = $('x-results');
  let matches = [], cursor = 0;
  function dismissSearch() {
    search.hidden = true;
    S.layer = 'list';
    focusCur();
  }
  function chooseMatch(i) {
    const m = matches[i];
    if (!m) return;
    S.cat = m.ci;
    S.sel[m.cat.id] = m.index;
    layout();
    dismissSearch();
    activate(m.item);
  }
  function filterMenu(keep = false) {
    const old = keep ? matches[cursor] : null;
    const term = query.value.trim().toLowerCase();
    matches = [];
    S.cats.forEach((cat, ci) => cat.items.forEach((item,index) => {
      if (!item.open || item.disabled) return;
      const label = item.label.toLowerCase();
      if ((label + ' ' + cat.label.toLowerCase()).includes(term))
        matches.push({cat,ci,item,index,rank:label.startsWith(term) ? 0 : 1});
    }));
    matches.sort((a,b) => a.rank-b.rank);
    cursor = Math.max(0, old ? matches.findIndex(m => m.cat.id === old.cat.id && m.item.id === old.item.id) : 0);
    results.replaceChildren();
    if (!matches.length) results.textContent = 'No matches';
    matches.forEach(({cat,item},i) => {
      const row = document.createElement('button'), group = document.createElement('span');
      group.textContent = cat.label;
      row.textContent = item.label;
      row.append(group);
      row.onclick = () => chooseMatch(i);
      results.append(row);
    });
    markMatch();
  }
  function markMatch() {
    const row = results.children[cursor];
    results.querySelector('.cur')?.classList.remove('cur');
    row?.classList.add('cur');
    row?.scrollIntoView({block:'nearest'});
  }
  $('x-find').onclick = () => {
    if (S.layer !== 'list' || window.__N0_PLAYER__) return;
    S.layer = 'search';
    search.hidden = false;
    query.value = '';
    query.focus();
    filterMenu();
  };
  query.oninput = () => filterMenu();
  $('x-search-close').onclick = dismissSearch;
  results.addEventListener('focusin', e => { const index = [...results.children].indexOf(e.target); if (index >= 0) { cursor = index; markMatch(); } });
  search.onclick = e => { if (e.target === search) dismissSearch(); };
  function act(name) {
    if (document.querySelector('.ws-publish[open],#n-account-dialog[open],#creator-locked')) return;
    if (S.layer === 'search') {
      if (name === 'back') dismissSearch();
      else if (name === 'ok') chooseMatch(cursor);
      else if (matches.length && (name === 'up' || name === 'down')) {
        cursor = (cursor + matches.length + (name === 'up' ? -1 : 1)) % matches.length;
        markMatch();
      }
      return;
    }
    if (S.layer === 'boot') { endBoot(); return; }
    if (S.layer === 'dlg') {
      if (dlgEl.querySelector('input') && (name === 'left' || name === 'right')) return;
      if (name === 'left' || name === 'up') { dlgSel = Math.max(0, dlgSel - 1); markDlg(); snd('tick'); } else if (name === 'right' || name === 'down') { dlgSel = Math.min(dlgBtns.length - 1, dlgSel + 1); markDlg(); snd('tick'); }
      else if (name === 'ok') { snd(dlgSel === dlgBtns.length - 1 ? 'chime' : 'back'); closeDlg(dlgSel); } else if (name === 'back') { snd('back'); closeDlg(-1); } return;
    }
    if (S.layer === 'ctx') {
      const n = S.ctxItem.items.length;
      if (name === 'up') { S.ctxSel = (S.ctxSel + n - 1) % n; ctxMark(); snd('tick'); } else if (name === 'down') { S.ctxSel = (S.ctxSel + 1) % n; ctxMark(); snd('tick'); }
      else if (name === 'ok') runCtx(); else if (name === 'back' || name === 'options' || name === 'left') closeCtx(); return;
    }
    switch (name) {
      case 'up': moveItem(-1); break; case 'down': moveItem(1); break; case 'left': stepValue(-1); break; case 'right': stepValue(1); break;
      case 'prev': moveCat(-1); break; case 'next': moveCat(1); break;
      case 'ok': activate(); break; case 'options': openCtx(); break;
      case 'back': if (S.mode === 'menu' && !S.hasScene) { if (S.cat !== 0) { S.cat = 0; layout(); focusCur(); snd('back'); } else snd('error'); } else close(); break;
      case 'pause': if (S.mode === 'menu' && !S.hasScene) snd('error'); else close(); break;
    }
  }
  // keyboard. A sheet that closes itself on Escape (earlier listeners run first) must not also open the pause overlay: remember who was modal when the key arrived.
  { const ca = ui.closeAll && ui.closeAll.bind(ui); if (ca) ui.closeAll = function () { const was = ui.modalOpen(); const r = ca(); if (was) S.closedAt = performance.now(); return r; }; }
  addEventListener('keydown', e => {
    if (document.querySelector('.ws-publish[open],#n-account-dialog[open],#creator-locked')) return;
    if (e.target.closest?.('#dr.on, #n-switch, #n-cmdk, .n-overlay')) return; // another focused overlay owns the keys
    if (a.geo?.active && (a.geo.prompting || (!S.open && a.geo.play?.panel))) return;
    const typing = e.target.matches && e.target.matches('input,textarea,select,[contenteditable]');
    if (S.layer === 'boot') { endBoot(); e.preventDefault(); return; }
    if (!S.open) {
      if (e.key === 'Escape' && a.geo?.shell?.owns?.()) return;   // South Africa has its own pause screen
      if (e.key === 'Escape' && !typing && !document.pointerLockElement && !e.repeat && !(performance.now() - (S.closedAt || -1e3) < 80)) { toggle(); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (S.layer === 'search') {
      e.stopImmediatePropagation();
      if (e.isComposing) return;
      if (e.key === 'Tab') {
        const nodes = [query, $('x-search-close'), ...results.querySelectorAll('button')], i = nodes.indexOf(document.activeElement);
        e.preventDefault(); nodes[(i + nodes.length + (e.shiftKey ? -1 : 1)) % nodes.length].focus(); return;
      }
      if (e.key === 'Enter' && e.target.closest('button')) return; // native activation of focused Close or result
      const action = {Escape:'back',Enter:'ok',ArrowDown:'down',ArrowUp:'up'}[e.key];
      if (action) { e.preventDefault(); act(action); if ((action === 'up' || action === 'down') && e.target.closest('#x-results')) results.children[cursor]?.focus(); }
      return;
    }
    if (!typing && e.key === '/' && S.layer === 'list') {
      e.preventDefault(); e.stopImmediatePropagation(); $('x-find').click(); return;
    }
    if (typing) { if (e.key === 'Escape' && S.layer === 'dlg') { act('back'); e.preventDefault(); } else if (e.key === 'Enter' && S.layer === 'dlg') { act('ok'); e.preventDefault(); } return; }
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back', ContextMenu: 'options', c: 'options', C: 'options', PageUp: 'prev', PageDown: 'next' };
    let n = map[e.key]; if (e.key === 'Tab') n = e.shiftKey ? 'prev' : 'next'; if (e.key === 'Enter' && e.shiftKey) n = 'options'; if (e.key === 'F10' && e.shiftKey) n = 'options';
    if (e.key === 'Enter' || e.key === ' ') { if (S.layer !== 'list' || e.target.closest('#x-stage')) { n = 'ok'; } }
    if (!n) { e.stopImmediatePropagation(); return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat && (n === 'ok' || n === 'back' || n === 'options')) return; act(n);
  }, true);

  // pointer: tap to select, tap again (or the focused item) to open, swipe the bars, long-press for options
  let g = null;
  stage.addEventListener('pointerdown', e => {
    if (S.layer !== 'list') return; const it = e.target.closest('.x-item'), cat = e.target.closest('.x-cat');
    g = { x: e.clientX, y: e.clientY, id: e.pointerId, it, cat, moved: false, axis: null, sx: e.clientX, sy: e.clientY, t: performance.now(), long: false, timer: 0, type: e.pointerType };
    if (it && it.classList.contains('cur')) g.timer = setTimeout(() => { if (g && !g.moved) { g.long = true; if (navigator.vibrate) navigator.vibrate(8); openCtx(); } }, 520);
  });
  stage.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.axis && Math.hypot(dx, dy) > 10) { g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; g.moved = true; clearTimeout(g.timer); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } }
    if (g.axis === 'x' && Math.abs(dx) > 52) { act(dx < 0 ? 'next' : 'prev'); g.x = e.clientX; } else if (g.axis === 'y' && Math.abs(dy) > 46) { act(dy < 0 ? 'down' : 'up'); g.y = e.clientY; }
  });
  const endG = e => {
    if (!g || e.pointerId !== g.id) return; clearTimeout(g.timer); const k = g; g = null;
    if (k.moved || k.long || e.type === 'pointercancel') return;
    if (k.cat) { const i = +k.cat.dataset.c; if (i !== S.cat) { S.cat = i; layout(); focusCur(); snd('tock'); } return; }
    if (k.it) { const col = k.it.parentElement, i = +col.dataset.c; if (i !== S.cat) return; const j = +k.it.dataset.j; if (j !== selOf(S.cat)) { S.sel[curCat().id] = j; layout(); focusCur(); snd('tick'); } else activate(); }
  };
  stage.addEventListener('pointerup', endG); stage.addEventListener('pointercancel', endG);
  stage.addEventListener('contextmenu', e => { e.preventDefault(); const it = e.target.closest('.x-item'); if (it && S.layer === 'list') { const j = +it.dataset.j; if (+it.parentElement.dataset.c === S.cat) { S.sel[curCat().id] = j; layout(); openCtx(); } } });
  stage.addEventListener('wheel', e => { if (S.layer !== 'list') return; e.preventDefault(); const now = performance.now(); if (now - (stage._w || 0) < 90) return; stage._w = now; if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) act(e.deltaX > 0 ? 'next' : 'prev'); else act(e.deltaY > 0 ? 'down' : 'up'); }, { passive: false });
  stage.addEventListener('click', e => { if (e.detail === 0 && S.layer === 'list') { const tab = e.target.closest('.x-cat'), it = e.target.closest('.x-item'); if (tab) { S.cat = +tab.dataset.c; layout(); focusCur(); } else if (it && +it.parentElement.dataset.c === S.cat) { if (it.classList.contains('cur')) activate(); else { S.sel[curCat().id] = +it.dataset.j; layout(); focusCur(); } } } });   // assistive tech and Enter on a button
  ctxEl.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { S.ctxSel = +b.dataset.k; runCtx(); } });
  root.addEventListener('pointerdown', e => { if (S.layer === 'ctx' && !e.target.closest('#x-ctx')) { closeCtx(); e.stopPropagation(); } if (S.layer === 'boot') { endBoot(); e.stopPropagation(); } }, true);

  // gamepad: D-pad and left stick move (with repeat), A/Cross ok, B/Circle back, Y/Triangle options, X/Square options too, LB/RB categories, Start closes or opens the pause overlay
  let padRaf = 0, pprev = {}, rep = {}, hasPad = false;
  function pollPad(now) {
    padRaf = requestAnimationFrame(pollPad);
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(x => x && x.connected) : null;
    const connected = !!gp; if (connected !== hasPad) { hasPad = connected; if (S.open && S.layer === 'list') layout(); }
    if (!gp) return;
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const st = { up: b(12) || gp.axes[1] < -0.55, down: b(13) || gp.axes[1] > 0.55, left: b(14) || gp.axes[0] < -0.55, right: b(15) || gp.axes[0] > 0.55, ok: b(0), back: b(1), options: b(3), prev: b(4), next: b(5), start: b(9) };
    if ((S.open || S.layer === 'boot') && !document.querySelector('#n-switch:not([hidden]),#n-account-dialog[open],#creator-locked')) {
      for (const k of ['ok', 'back', 'options', 'prev', 'next']) if (st[k] && !pprev[k]) act(k);
      for (const k of ['up', 'down', 'left', 'right']) { if (st[k]) { if (!pprev[k]) { rep[k] = now + 380; act(k); } else if (now > rep[k]) { rep[k] = now + 110; act(k); } } }
      if (st.start && !pprev.start) { if (S.layer === 'boot') endBoot(); else if (S.layer === 'list') act('pause'); }
    }
    pprev = st;
  }
  const startPad = () => { if (!padRaf) padRaf = requestAnimationFrame(pollPad); };
  addEventListener('gamepadconnected', startPad); if (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) startPad();

  // ---------- start-up ----------
  // A title over a flat line of light. The first press plays the start-up sound (browsers allow sound only after one), the wave rises and the menu flies in under the fading title.
  // The menu is live from the moment of the press: the rest is decoration and never blocks input. With no press it opens by itself, silently.
  let bootT = 0, introT = 0;
  const startedThisTab = () => { try { return sessionStorage.getItem(SESSION) === '1'; } catch (e) { return false; } };
  function boot(force) {
    const el = $('x-boot'); if (!force && (prefs.startup === false || startedThisTab())) return false;
    clearTimeout(introT); root.classList.remove('x-intro'); ctxEl.hidden = true; S.layer = 'boot'; S.mode = 'menu'; S.open = true; ui.xmbOpen = ui.xmbPause = true; ui.root.classList.add('xmb-open'); html.dataset.xmb = 'open';
    el.hidden = false; el.className = 'x-boot'; root.hidden = false; root.dataset.mode = 'menu'; root.classList.add('on', 'x-title'); startPad();
    applyPalette(); wave.rise = .03; wave.riseTo = null; syncBackground(); score(false); requestAnimationFrame(() => el.classList.add('go'));
    clearTimeout(bootT); requestAnimationFrame(() => requestAnimationFrame(() => { if (S.layer === 'boot') bootT = setTimeout(endBoot, 9000); }));   // counted from the first painted frame, so a slow load does not skip the title
    return true;
  }
  function endBoot() {
    if (S.layer !== 'boot') return; clearTimeout(bootT); const el = $('x-boot'); try { sessionStorage.setItem(SESSION, '1'); } catch (e) { /* private mode */ }
    prefs.booted = true; savePrefs(); S.layer = 'list'; S.starting = true; S.open = false; wave.riseTo = 1; if (!waveWanted()) { wave.rise = 1; wave.still(); }
    const N = window.n0iseSound; const cue = N && N.startup ? N.startup() : Promise.resolve(false); cue.then(() => score(S.open)).catch(() => {});
    root.classList.remove('x-title'); open('menu'); S.starting = false; el.classList.add('out');
    root.classList.add('on'); if (!reduced()) root.classList.add('x-intro'); introT = setTimeout(() => { root.classList.remove('x-intro'); el.hidden = true; }, reduced() ? 700 : 2600);
  }

  // ---------- hooks into the UI (no engine patches) ----------
  const offs = [];
  offs.push(ui.on('after:showStart', () => { if (S.layer === 'boot') { S.mode = 'menu'; return; } S.mode = 'menu'; S.open = false; open('menu'); }));
  offs.push(ui.on('after:hideStart', () => { S.hasScene = true; if (S.layer === 'boot') { clearTimeout(bootT); S.layer = 'list'; $('x-boot').hidden = true; root.classList.remove('x-title'); } if (S.open && S.mode === 'menu') { S.open = false; ui.xmbOpen = ui.xmbPause = false; ui.root.classList.remove('xmb-open'); delete html.dataset.xmb; closeCtx(true); root.classList.remove('on'); wave.stop(); score(false); setTimeout(() => { if (!S.open) root.hidden = true; }, 420); } if (a.session && a.session.resume) a.session.resume(); }));
  offs.push(ui.on('after:brand', () => { if (S.open) layout(); }));
  a.core.on(() => { if (S.open && S.layer === 'list' && S.mode === 'pause' && curCat() && curCat().id === 'edit') refreshSoon(); });
  new MutationObserver(() => { if (S.open) syncBackground(); }).observe(html, { attributes: true, attributeFilter: ['data-quality', 'data-motion'] });
  addEventListener('resize', () => { if (S.open) layout(); });

  // opened the page straight into a scene (?start=…) or an Export player: no menu, no boot, the shell is only the pause overlay
  const params = new URLSearchParams(location.search), direct = !!params.get('start') || !!window.__N0_PLAYER__;
  if (direct) { S.hasScene = true; if (window.__N0_PLAYER__) { root.dataset.player = '1'; } }
  else if (ui.startOpen) { S.hasScene = false; if (!boot(false)) { S.open = false; open('menu'); } }

  const show = id => { const i = S.cats.findIndex(c => c.id === id); if (i >= 0) { S.cat = i; layout(); focusCur(); } };
  n0.xmb = { open, close, show, toggle, act, boot, refresh, state: S, prefs, progress, ask, showInfo, get isOpen() { return S.open; }, wave, currentItem: () => curItem(), categories: () => S.cats.map(c => c.id) };
  return n0.xmb;
}
