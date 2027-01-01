import {checkpointInspector} from './checkpoint-authoring.js';
import {playtestPanel, syncPlaytest} from './playtest-ui.js';
// UI: warm graphite glass. Bottom dock (Land / Surface / Nature / Sky), mode switch, one-line hint, console, guide with honest status table.
import { gamePanel } from './gamepanel.js';
import { createStoryPanel } from './storyui.js';
import { lookPanel } from './lookui.js';
import { createEditBar } from './editbar.js';
import { lifePanel } from './lifeui.js';
import { shownFields } from './components.js';
import { nameOf } from './names.js';
import { schemaForm, TRANSFORM_FIELDS, transformValues } from './inspector.js';
import { createBuildPanel } from './buildpanel.js';
import { createCoreModelPanel } from './modelpanel.js';
import { createContentBrowser } from './contentbrowser.js';
const GROUPS = [
  { id: 'land', name: 'Land', tools: [['raise', 'Raise'], ['lower', 'Lower'], ['smooth', 'Smooth'], ['flatten', 'Flatten']] },
  { id: 'surface', name: 'Surface', tools: [['sand', 'Sand'], ['rock', 'Rock'], ['grass', 'Grass'], ['pour', 'Pour sand'], ['dig', 'Dig sand']] },
  { id: 'nature', name: 'Props', tools: [['palm', 'Palms'], ['erase', 'Erase'], ['boulder', 'Boulder'], ['crate', 'Crate'], ['barrel', 'Barrel']] },
  { id: 'place', name: 'Place', tools: [] },
  { id: 'build', name: 'Build', tools: [] },
  { id: 'scene', name: 'Scene', tools: [] },
  { id: 'sky', name: 'Sky & Sea', tools: [] },
  { id: 'actors', name: 'Fighters', tools: [['brawler', 'Brawler'], ['heavy', 'Heavy'], ['dummy', 'Dummy'], ['grab', 'Grab'], ['clear', 'Clear']] },   // last, so the group indexes the workspace shell uses do not move
];
const SLIDERS = [['time', 'Time', 0, 24, 0.05, v => { const h = Math.floor(v), m = Math.floor((v - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }],
  ['sea', 'Sea', 0, 1.2, 0.01, v => Math.round(v * 100) + '%'], ['tide', 'Tide', -0.8, 0.9, 0.01, v => (v >= 0 ? '+' : '') + v.toFixed(2) + ' m'],
  ['cloud', 'Cloud', 0, 1, 0.01, v => Math.round(v * 100) + '%'], ['wind', 'Wind', 0, 1, 0.01, v => Math.round(v * 100) + '%'],
  ['fogAmount','Atmospheric fog',0,8,.05,v=>v.toFixed(2)+'×'],['fogHeight','Mist height',.2,4,.05,v=>v.toFixed(2)+'×'],['fogShafts','Light shafts',0,2,.05,v=>v.toFixed(2)+'×']];
const STATUS = [
  ['Working', 'Looks: twelve one-tap moods for a level, with haze, rain and colour sliders and a story step to change them. Editing: drag things across the scene, box select, move and turn many at once, copy and paste, repeat in a line, circle or grid, drop to ground, lock, hide, and a finder (Cmd K). Story: rules, conversations with answers, cutscenes filmed on a timeline. Movement, particles and looping sound on any object with one tap; people ride moving things. Also objectives, moving objects and people, all authored as cards. Terrain sculpt + paint with undo and redo. Rapier physics: heightfield collider that follows your sculpting, a character controller, solid pier, shack and imported shapes, boulders that roll and float. Walkable character, Gerstner ocean with shoreline foam and swash, wet and dry sand, footprints, instanced palms and grass, day and night sky, command console with the same commands an AI can send, autosave, .n0scene export and import (version 4, reads 2 and 3), .n0world import (shapes and prefabs, with a report). Entities with stable ids, undo and saves; a searchable asset catalog with licence fields; a convenience store built from a seed, with a real door, windows, aisles, over a thousand stocked product instances in three draw calls, and products you can pick up and put back (F, RB or the Use button).'],
  ['Approximated', 'Melee hit checks are a reach-and-cone test, not per-limb hitboxes. The fighters are block-built characters with no skinned mesh and no ragdoll; knockdowns are authored poses. Grab holds a prop with a velocity target, it is not a rope or joint. Sand grains are thousands of small visual particles that fall, bounce and settle. They are not a granular simulation, and the beach is a heightfield. The ocean is a visual wave model, not a fluid simulation. If Rapier cannot load, a simple built-in solver takes over. The character is a procedural two-bone rig; imported characters are retargeted to it by bone direction, so fingers and cloth do not animate and clothing is kept clear of the body by moving covered skin vertices, not by simulation. Furniture and imported model colliders are boxes merged from voxelised geometry, so curved shapes are stepped. Imported worlds are placed as static solid shapes. Catalog assets are generated in code (simple shapes), not scanned models: the GLB importer works but no third-party model is bundled yet because none has a verified licence. Interiors are lit by two cheap point lights.'],
  ['Planned', 'The repo human with its walk cycle and ragdoll, scattering any prefab (palms only for now), transactional preview and commit for agents, licensed GLB assets, per-character animation clips and facial rigs, navmesh and people, vehicles, pedestrians and crowds, buildings and interiors, streaming world tiles (the world is 256 m for now), saving grass and footprints, node graph (Fuse), look and effects pipeline, placing .n0world rules, doors and drivable vehicles.'],
];
const SYMBOLS = { undo: 'M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3', redo: 'M15.5 5 20 9.5 15.5 14M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3', full: 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5', camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10.2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', terminal: 'm5 7 5 5-5 5m8 0h6', help: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1 .8-1 1.6m0 2.6v.1' };
const sym = n => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SYMBOLS[n]}"/></svg>`;
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

export class UI {
  constructor(app) {
    this.a = app; this.group = 0; this.toolIdx = 0; this.hidden = false; this.padOn = false; const root = document.getElementById('ui');
    root.innerHTML = `
    <div class="top">
      <div class="brand"><b>n0ise</b><span id="bname">Core</span></div>
      <div class="seg" id="mode"><button data-m="explore" class="on">Explore</button><button data-m="edit">Edit</button></div>
      <div class="tr"><button class="ib" id="bUndo" title="Undo (Ctrl+Z)" aria-label="Undo">${sym('undo')}</button><button class="ib" id="bRedo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${sym('redo')}</button><button class="ib" id="bGame" title="Play full screen, no editor" aria-label="Play full screen">${sym('full')}</button><button class="ib" id="bSnap" title="Screenshot (P)" aria-label="Screenshot">${sym('camera')}</button><button class="ib" id="bCon" title="Console (/)" aria-label="Console">${sym('terminal')}</button><button class="ib" id="bHelp" title="Controls and guide" aria-label="Controls and guide">${sym('help')}</button></div>
    </div>
    <div class="chips" id="chips"><button data-k="brawler">+ Brawler</button><button data-k="heavy">+ Heavy</button><button data-k="dummy">+ Dummy</button><button data-k="clear">Clear</button><button data-k="fps">First person</button></div>
    <div class="hint" id="hint"></div>
    <div class="flash" id="flash" aria-live="polite"></div>
    <div class="toast" id="toast"></div>
    <div class="dock" id="dock">
      <div class="panel" id="panel"></div>
      <div class="groups" id="groups">${GROUPS.map((g, i) => `<button data-g="${i}">${g.name}</button>`).join('')}</div>
    </div>
    <div class="pads" id="pads"><div class="stick" id="stick"><i></i></div><button class="act" id="bJump">Jump</button><button class="act s" id="bRock">Boulder</button><button class="act u" id="bUse">Use</button>
      <div class="acts"><button class="act" data-a="punch">Punch</button><button class="act" data-a="kick">Kick</button><button class="act" data-a="block">Block</button><button class="act" data-a="dodge">Dodge</button></div></div>
    <div class="pill" id="padhint"></div>
    <div class="con" id="con"><div class="log" id="log"></div><form id="conf"><span>&gt;</span><input id="cin" autocomplete="off" spellcheck="false" placeholder='time 18.5 · sea .8 · tide -.2 · boulder · palms 10 · help'/></form></div>
    <div class="sheet" id="guide" role="dialog" aria-label="Guide"><div class="card"><div class="gh"><b>n0ise Core</b><button class="ib" id="gx" aria-label="Close">✕</button></div>
      <div class="cols"><section><h4>Move</h4><p><kbd>WASD</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump (hold for height, or out of a slide) · right-drag or middle-drag to look · wheel zoom</p><p><kbd>J</kbd> or left click punch · <kbd>K</kbd> kick · <kbd>Q</kbd> block (tap just before a hit to parry) · <kbd>C</kbd> dodge, slide at a sprint, hold to crouch · sprint at a low wall to vault it, jump at a high one to climb · <kbd>Tab</kbd> lock on · click a prop to grab it, wheel lifts, let go to throw · <kbd>\`</kbd> tap first / third person, hold look back · <kbd>V</kbd> existing first-person session · <kbd>M</kbd> sound · <kbd>T</kbd> tune panel</p><p>Pad: left stick move · right stick look · A jump · X punch · Y kick · B dodge · LT block · RT grab · RB lock-on · LB use · L3 run · R3 tap first / third person, hold look back · Select edit</p>
      <h4>Edit</h4><p><kbd>E</kbd> toggle Explore / Edit · drag to paint · <kbd>[</kbd><kbd>]</kbd> radius · <kbd>1–8</kbd> tools · right-drag orbit · shift-drag pan</p><p>Pad: RT or A apply · LT invert · LB/RB tool · D-pad ↑↓ group, ←→ radius · Y mode · B back to Explore · X undo</p>
      <h4>Other</h4><p><kbd>B</kbd> boulder · <kbd>/</kbd> console · <kbd>H</kbd> hide UI · <kbd>P</kbd> screenshot · <kbd>Ctrl+Z</kbd> undo</p><p>Touch: left stick moves, drag looks, buttons for jump, punch, kick, block and dodge; Edit: one finger paints, two orbit/pinch.</p></section>
      <section><h4>What is real</h4>${STATUS.map(([k, v]) => `<div class="st ${k}"><em>${k}</em><span>${v}</span></div>`).join('')}
      <div class="row"><button class="btn" id="bExp">Export scene</button><button class="btn" id="bImp">Import</button><button class="btn" id="bNew">New terrain</button><button class="btn" id="bStart">Main menu</button></div></section></div></div></div>
    <input type="file" id="file" accept=".n0scene,.n0world,.json" hidden />
    <div class="sheet" id="report" role="dialog" aria-label="Import report"><div class="card"><div class="gh"><b id="rtitle">Import report</b><button class="ib" id="rx" aria-label="Close">✕</button></div><div id="rbody" class="rbody"></div></div></div>`;
    this.el = id => document.getElementById(id); this.root = root;
    const el = this.el;
    el('mode').onclick = e => { const m = e.target.dataset && e.target.dataset.m; if (m && m !== app.mode) app.toggleMode(); };
    el('bUndo').onclick = () => app.undo(); el('bRedo').onclick = () => app.redo(); el('bSnap').onclick = () => app.snap();
    el('bCon').onclick = () => this.toggleConsole(); el('bHelp').onclick = () => this.showGuide(); el('gx').onclick = () => this.closeAll();
    el('guide').onclick = e => { if (e.target.id === 'guide') this.closeAll(); };
    el('groups').onclick = e => { const g = e.target.dataset && e.target.dataset.g; if (g != null) this.setGroup(+g); };
    el('bStart').onclick = () => { this.closeAll(); this.showStart(app.core.hasSave()); }; el('rx').onclick = () => el('report').classList.remove('on'); el('report').onclick = e => { if (e.target.id === 'report') el('report').classList.remove('on'); };
    el('bExp').onclick = () => app.exportScene(); el('bImp').onclick = () => el('file').click(); el('bNew').onclick = () => { app.newIsland(); this.closeAll(); };
    el('file').onchange = e => { const f = e.target.files[0]; if (f) app.importScene(f); e.target.value = ''; };
    el('conf').onsubmit = e => { e.preventDefault(); const v = el('cin').value; if (!v.trim()) return; el('cin').value = ''; const r = app.core.run(v); this.log('> ' + v, ''); this.log(r.msg, r.ok ? 'ok' : 'bad'); };
    el('cin').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') this.toggleConsole(false); });
    {const jump=el('bJump');jump.addEventListener('pointerdown', e => {e.preventDefault();if(app.play?.paused||app.input.touchJump)return;try{jump.setPointerCapture(e.pointerId);}catch{} app.input.jumpEdge=true;app.input.edge.jump=true;app.input.touchJump=app.input.jumpHeld=true;});const release=()=>{app.input.touchJump=false;app.input.jumpHeld=!!(app.input.padJump||app.input.keys.has(' '));};for(const ev of ['pointerup','pointercancel','lostpointercapture'])jump.addEventListener(ev,release);}
    el('chips').onclick = e => { const k = e.target.dataset && e.target.dataset.k; if (!k) return; if (k === 'fps') { if (app.shooter.active) app.shooter.exit(); else app.shooter.enter({}); e.target.blur(); return; } if (k === 'clear') app.core.exec({ cmd: 'actor.clear' }); else { const p = app.player, d = 4, r = app.core.exec({ cmd: 'actor.spawn', kind: k, x: p.pos.x + Math.sin(p.yaw) * d, z: p.pos.z + Math.cos(p.yaw) * d }); if (!r.ok) this.toast(r.msg); } this.updHist(); };
    this.root.querySelector('.acts').addEventListener('pointerdown', e => { if(app.play?.paused)return; const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); const a = b.dataset.a, I = app.input; if (a === 'punch') I.edge.punch = true; else if (a === 'kick') I.edge.kick = true; else if (a === 'dodge') { I.edge.dodge = true; I.touchCrouch=true; } else if (a === 'block') I.touchBlock = true; });
    const rel = () => { app.input.touchBlock = false; app.input.touchCrouch=false; }; this.root.querySelector('.acts').addEventListener('pointerup', rel); this.root.querySelector('.acts').addEventListener('pointercancel', rel); this.root.querySelector('.acts').addEventListener('pointerleave', rel); el('bRock').addEventListener('pointerdown', e => { e.preventDefault(); if(!app.play?.paused)app.boulderAtCursor(); }); el('bUse').addEventListener('pointerdown', e => { e.preventDefault(); if(!app.play?.paused)app.interact(); });
    // virtual stick
    const st = el('stick'), nub = st.firstChild; let id = null;
    const mv = e => { const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      app.input.stick = [dx, dy]; nub.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; };
    st.addEventListener('pointerdown', e => { if(app.play?.paused)return; id = e.pointerId; st.setPointerCapture(id); mv(e); }); st.addEventListener('pointermove', e => { if (!app.play?.paused && e.pointerId === id) mv(e); });
    const end = e => { if (e.pointerId === id) { id = null; app.input.stick = [0, 0]; nub.style.transform = ''; } }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    this.booting = true; this.setGroup(0); this.booting = false; this.setMode('explore'); this.updHist();
    this.hintT = 0; this.startOpen = false;
  }
  say(t, ms = 5000) { const h = this.el('hint'); h.textContent = t; h.classList.add('on'); clearTimeout(this.hintT); this.hintT = setTimeout(() => h.classList.remove('on'), ms); }
  toast(t) { if (window.n0ui) return window.n0ui.toast(t, { ms: 2200 }); const e = this.el('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => e.classList.remove('on'), 1800); }
  log(t, c) { const l = this.el('log'), d = document.createElement('div'); d.className = c; d.textContent = t; l.appendChild(d); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = 1e9; }
  toggleConsole(on) { const c = this.el('con'); const v = on == null ? !c.classList.contains('on') : on; c.classList.toggle('on', v); if (v) setTimeout(() => this.el('cin').focus(), 30); else this.el('cin').blur(); }
  showGuide() { this.el('guide').classList.add('on'); } closeAll() { this.el('guide').classList.remove('on'); this.el('report').classList.remove('on'); this.toggleConsole(false); }
  brand() { const n = this.el('bname'); if (n) n.textContent = this.a.name || 'Untitled'; document.title = 'n0ise Core \u00b7 ' + this.a.name; }
  // The start menu is the XMB shell (xmb/shell.js); it listens to the before/after hooks on these two methods.
  showStart(hasSave) { this.startOpen = true; this.hasSave = !!hasSave; }
  hideStart() { this.startOpen = false; }
  report(items, title) {
    const by = { error: 'Could not use', fix: 'Repaired', warn: 'Check', note: 'Note', unsupported: 'Not supported in Core yet' }, order = ['error', 'unsupported', 'warn', 'fix', 'note'];
    const groups = order.map(k => [k, items.filter(i => i.level === k)]).filter(g => g[1].length);
    this.el('rtitle').textContent = title || 'Import report';
    this.el('rbody').innerHTML = groups.length ? groups.map(([k, l]) => `<h4>${by[k]} (${l.length})</h4>` + l.map(i => `<p class="r-${k}"></p>`).join('')).join('') : '<p>Everything in the file was placed.</p>';
    let n = 0; this.el('rbody').querySelectorAll('p[class^=r-]').forEach(p => { p.textContent = groups.flatMap(g => g[1])[n++].text; });
    this.el('report').classList.add('on');
  }
  // any sheet that should take the keyboard and the pointer away from the world
  /* asked by some thirty systems in every frame: inside a frame the answer is looked up once (frame() in main.js sets and clears modalKept) */
  modalOpen() { return this.modalKept ? this.modalKept.v ??= this.modalNow() : this.modalNow(); }
  modalNow() { return !!(this.startOpen || this.xmbOpen || this.el('guide').classList.contains('on') || !!document.querySelector('.n0-game.on,.z-pause.on,.z-talk:not([hidden])') || this.el('report').classList.contains('on') || this.root.querySelector('.ws-confirm.on,.ws-publish.on')); }
  flash(t) { const e = this.el('flash'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(this.flashT); this.flashT = setTimeout(() => e.classList.remove('on'), 900); }
  toggleHidden() { this.hidden = !this.hidden; this.root.classList.toggle('hide', this.hidden); }
  setMode(m) { this.root.dataset.mode = m; for (const b of this.el('mode').children) b.classList.toggle('on', b.dataset.m === m);
    if (m === 'edit') this.say(this.curGroupId() === 'build' ? 'Drag a piece onto the grid · Right-drag to orbit · E to play' : this.curGroupId() === 'scene' ? 'Select an object · F to focus · E to play' : this.padOn ? 'RT apply · LT invert · LB/RB tools · Y back to Explore' : 'Drag to paint · right-drag orbit · shift-drag pan · [ ] radius', 6000); else if (!document.body.hasAttribute('data-game')) this.say(this.padOn ? 'Left stick to move · A to jump · L3 to sprint' : 'WASD to move · Shift to sprint · Space to jump · Click to punch', 6000); this.render(); }
  pad(on) { this.padOn = on; this.root.classList.toggle('padmode', on); const h = this.el('padhint'); h.innerHTML = on && this.a.geo?.active ? '' : on ? (this.a.mode === 'explore' ? '<b>A</b> jump <b>X</b> punch <b>Y</b> kick <b>B</b> dodge <b>LT</b> block <b>RT</b> grab <b>RB</b> lock' : '<b>A/RT</b> apply <b>LT</b> invert <b>LB/RB</b> tool <b>B</b> undo <b>Y</b> mode') : ''; }
  setGroup(i) { this.group = ((i % GROUPS.length) + GROUPS.length) % GROUPS.length; this.toolIdx = 0; for (const b of this.el('groups').children) b.classList.toggle('on', +b.dataset.g === this.group); this.render(); if (GROUPS[this.group].tools.length) this.a.setTool(GROUPS[this.group].tools[0][0]); if (!this.booting && this.a.mode === 'explore' && GROUPS[this.group].id !== 'sky' && GROUPS[this.group].id !== 'place') this.a.setMode('edit'); }
  curGroupId() { return GROUPS[this.group].id; }
  refreshPanel() { this.render(); }
  cycleGroup(d) { this.setGroup(this.group + d); }
  cycleTool(d) { const t = GROUPS[this.group].tools; if (!t.length) return; this.toolIdx = (this.toolIdx + d + t.length) % t.length; this.a.setTool(t[this.toolIdx][0]); this.render(); }
  pickToolIndex(n) { const all = GROUPS.flatMap((g, gi) => g.tools.map((t, ti) => [gi, ti])); const p = all[n]; if (!p) return; this.group = p[0]; this.toolIdx = p[1]; for (const b of this.el('groups').children) b.classList.toggle('on', +b.dataset.g === this.group); this.a.setTool(GROUPS[p[0]].tools[p[1]][0]); if (this.a.mode === 'explore') this.a.setMode('edit'); this.render(); }
  render() {
    const g = GROUPS[this.group], p = this.el('panel'), a = this.a; p.innerHTML = ''; this.root.dataset.grp = g.id;
    if (g.id === 'place') { this.renderPlace(p); return; }
    if (g.id === 'build' && a.editor) { a.editor.panelBuild(p); return; }
    if (g.id === 'scene' && a.editor) { if (!this.root.dataset.workspace) a.editor.panelScene(p); return; }
    if (g.id === 'sky') {
      p.className = 'panel sliders'; if (a.level) p.appendChild(lookPanel(a, r => { if (!r.ok) this.toast(r.msg); this.updHist(); this.render(); })); for (const [k, name, lo, hi, step, fmt] of SLIDERS) {
        const row = $(`<label><span>${name}</span><input type="range" min="${lo}" max="${hi}" step="${step}" value="${a.env.p[k]}"/><em>${fmt(a.env.p[k])}</em></label>`), inp = row.querySelector('input'), out = row.querySelector('em'); let before = null;
        inp.addEventListener('pointerdown', () => { before = { ...a.env.p }; }); inp.addEventListener('keydown', () => { if (!before) before = { ...a.env.p }; });
        inp.oninput = () => { if (!before) before = { ...a.env.p }; a.env.set({ [k]: +inp.value }); out.textContent = fmt(+inp.value); };
        inp.onchange = () => { if (before) { const b = before, af = { ...a.env.p }; before = null; a.core.push({ label: 'environment.set ' + k, undo: () => { a.env.set(b); this.render(); }, redo: () => { a.env.set(af); this.render(); } }); a.core.emit('Set ' + k); } };
        p.appendChild(row);
      }
      const q = $('<div class="quick"><button data-t="6.3">Sunrise</button><button data-t="12">Noon</button><button data-t="17.4">Golden</button><button data-t="23">Night</button></div>'); q.onclick = e => { const t = e.target.dataset && e.target.dataset.t; if (t) { a.core.exec({ cmd: 'environment.set', time: +t }); this.render(); } }; p.appendChild(q);
      return;
    }
    p.className = 'panel tools';
    g.tools.forEach(([id, name], i) => { const b = $(`<button class="tool" data-i="${i}" aria-pressed="${a.tool === id}"><span>${name}</span><kbd>${this.num(this.group, i)}</kbd></button>`); b.onclick = () => { this.toolIdx = i; a.setTool(id); if (a.mode === 'explore') a.setMode('edit'); this.render(); }; p.appendChild(b); });
    const mini = $(`<div class="mini"><label>Radius<input type="range" min="2" max="40" step="1" value="${a.R}"/></label><label>Strength<input type="range" min="0.1" max="1" step="0.05" value="${a.strength}"/></label></div>`);
    const [r, s] = mini.querySelectorAll('input'); r.oninput = () => { a.R = +r.value; }; s.oninput = () => { a.strength = +s.value; }; p.appendChild(mini); this.miniR = r;
  }
  // Place: searchable asset catalog, one-tap placement, and the convenience store
  renderPlace(p) {
    const a = this.a; p.className = 'panel place'; const q = this.placeQ || '', tag = this.placeTag || '';
    const tags = ['retail', 'street', 'nature', 'vehicle'], inv = a.inventory();
    p.innerHTML = `<div class="prow"><input type="search" id="psearch" placeholder="Search assets" value="${q.replace(/"/g, '&quot;')}" aria-label="Search assets"/><button class="btn" id="pstore">Build store</button></div>
      <div class="chips">${tags.map(t => `<button data-t="${t}" aria-pressed="${tag === t}">${t}</button>`).join('')}</div><div class="plist" id="plist"></div>
      <div class="prow small"><span>In hand: ${inv.length ? inv.length + ' item' + (inv.length > 1 ? 's' : '') : 'nothing'}</span><button class="btn" id="pret" ${inv.length ? '' : 'disabled'}>Put back</button></div>`;
    const list = p.querySelector('#plist'), res = a.core.exec({ cmd: 'asset.catalog', query: q, tags: tag ? [tag] : [], limit: 40 });
    (res.assets || []).forEach(s => { const b = document.createElement('button'); b.className = 'pitem'; b.innerHTML = `<b></b><span>${s.size.map(n => n.toFixed(1)).join(' \u00d7 ')} m</span>`; b.firstChild.textContent = s.name; b.title = s.license; b.onclick = () => { const r = a.core.exec({ cmd: 'asset.place', assetId: s.id }); this.toast(r.ok ? 'Placed ' + s.name : r.msg); this.updHist(); }; list.appendChild(b); });
    if (!(res.assets || []).length) list.innerHTML = '<p class="none">Nothing matches. Try another word.</p>';
    const si = p.querySelector('#psearch'); si.oninput = () => { this.placeQ = si.value; clearTimeout(this.pT); this.pT = setTimeout(() => { this.render(); const n = this.el('psearch'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 180); };
    si.addEventListener('keydown', e => e.stopPropagation());
    p.querySelector('.chips').onclick = e => { const t = e.target.dataset && e.target.dataset.t; if (t) { this.placeTag = this.placeTag === t ? '' : t; this.render(); } };
    p.querySelector('#pstore').onclick = () => { const r = a.core.exec({ cmd: 'prefab.build', type: 'retail.convenience', seed: 42 }); this.toast(r.ok ? 'Store built. Walk in, F to use' : r.msg); this.updHist(); this.render(); };
    p.querySelector('#pret').onclick = () => { const r = a.core.exec({ cmd: 'product.return' }); this.toast(r.msg); this.updHist(); this.render(); };
  }
  num(g, i) { let n = 1; for (let k = 0; k < g; k++) n += GROUPS[k].tools.length; return n + i; }
  syncRadius() { if (this.miniR) this.miniR.value = this.a.R; }
  updHist() { const c = this.a.core; this.el('bUndo').disabled = !c.canUndo(); this.el('bRedo').disabled = !c.canRedo(); }
  saved() { this.el('bSnap').title = 'Screenshot (P) · autosaved ' + new Date().toLocaleTimeString(); }
}

// UI hooks: the workspace shell (below) listens to `before:`/`after:` events on these methods instead of monkey-patching them.
export const HOOKED = ['showStart', 'hideStart', 'setGroup', 'pickToolIndex', 'setMode', 'brand', 'updHist'];
UI.prototype.on = function (ev, fn) { (this.hooks || (this.hooks = {}))[ev] = [...(this.hooks[ev] || []), fn]; return () => { this.hooks[ev] = this.hooks[ev].filter(f => f !== fn); }; };
UI.prototype.fire = function (ev, ...args) { for (const f of (this.hooks && this.hooks[ev]) || []) f(...args); };
for (const m of HOOKED) { const orig = UI.prototype[m]; UI.prototype[m] = function (...args) { this.fire('before:' + m, ...args); const r = orig.apply(this, args); this.fire('after:' + m, ...args); return r; }; }

// ---- Workspace shell (was workspace-ui.js, folded into this file): project launcher, workspace navigation, contextual inspector, live status bar.
// A presentation layer over the existing UI class and Core.exec. It owns no simulation state and adds no second engine.
// Mounted once from main.js. mountWorkspace() is idempotent; dispose() removes every listener, timer, node and patch it made.
const icons = { box: 'M4 7 12 3l8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4M12 11v10', view: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', person: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-7 9 7-2 7 2M12 10v6m0 0-5 5m5-5 5 5', car: 'M3 16v-5l3-6h12l3 6v5H3Zm2 0v3m14-3v3M3 11h18M7 13h2m6 0h2', earth: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2c-6 5-6 15 0 20m0-20c6 5 6 15 0 20', house: 'M3 11 12 3l9 8M5 10v11h14V10m-10 11v-7h6v7', layers: 'm3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4m-18 5 9 4 9-4', mountain: 'm2 20 7-12 4 6 4-9 5 15H2Z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2', game: 'M5 7h14l3 9-3 3-4-4H9l-4 4-3-3 3-9Zm2 3v4m-2-2h4m7-1h.01m3 2h.01', camera: 'M3 6h12v12H3zM15 10l6-4v12l-6-4', chart: 'M3 3v18h18M7 16l4-6 4 3 5-7', folder: 'M3 6h7l2 3h9v11H3z', arrow: 'M5 12h14m-6-6 6 6-6 6', check: 'm5 12 4 4 10-10', settings: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6', close: 'm6 6 12 12M18 6 6 18', talk: 'M4.5 5.5h15v10H11l-4 3.5v-3.5H4.5v-10Z', menu: 'M4 6h16M4 12h16M4 18h16', terminal: 'm4 6 6 6-6 6m9 0h7', sidebar: 'M4 5h16v14H4zM9.5 5v14', more: 'M6 12h.01M12 12h.01M18 12h.01', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', upload: 'M12 15V4m-4 4 4-4 4 4M5 14v6h14v-6', download: 'M12 4v11m-4-4 4 4 4-4M5 14v6h14v-6', help: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1 .8-1 1.6m0 2.6v.1' };
const ico = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.box}"/></svg>`;
// [id, icon, dock group it opens (null = inspector only), description, label, section heading that starts here]
const nav = [['Scene', 'layers', 5, 'Everything placed in this scene', 'Scene', 'Level'], ['Build', 'box', 4, 'Blocks, ramps, buildings, pickups and cars', 'Build'], ['Spawn', 'person', null, 'Enemies, vehicles, weapons and props', 'Spawn'],
  ['Story', 'talk', null, 'What happens here, and when', 'Story'],
  ['World', 'mountain', 0, 'Sculpt and paint the land', 'Terrain', 'Environment'], ['Sky', 'sun', 6, 'Time, weather and sea', 'Sky and sea'],
  ['Assets', 'house', 3, 'Models and prefabs to place', 'Asset library', 'Files'], ['Content', 'folder', null, 'Scenes, models and files in this project', 'Project files'], ['Diagnostics', 'chart', null, 'Frame rate, draw calls and memory', 'Diagnostics', 'Engine']];
const labelOf = name => (nav.find(x => x[0] === name) || [])[4] || name;
const future = { Characters: [['Locomotion', 'Existing player controller'], ['Skeleton and rig', 'Studio technology; integration planned'], ['Animation graph', 'Planned'], ['Inverse kinematics', 'Planned'], ['Active ragdoll', 'Research; integration planned'], ['Character profiles', 'Planned']], Vehicles: [['Vehicle controller', 'Existing in South Africa'], ['Suspension and drivetrain', 'Shared runtime planned'], ['Seat and entry anchors', 'Planned'], ['Damage and destruction', 'Planned'], ['Traffic and routing', 'Existing in South Africa']], Gameplay: [['Interactions', 'Store door and products are existing'], ['Inventory and equipment', 'General framework planned'], ['Mission graph', 'Studio rules; Core integration planned'], ['Triggers and objectives', 'Planned'], ['Spatial audio and media', 'Planned'], ['Checkpoints', 'Planned']], Cinematics: [['Camera manipulation', 'Existing through Core API'], ['Capture screenshot', 'Existing'], ['Camera paths', 'Planned'], ['Sequence editor', 'Planned'], ['Animation timeline', 'Planned']] };
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mountWorkspace(n0) {
  const a = n0.app, ui = a.ui, root = ui.root || document.getElementById('ui');
  if (!root) return null;
  if (n0.workspace) return n0.workspace;                      // idempotent
  root.dataset.workspace = '1';
  const ac = new AbortController(), on = (t, ev, fn, o) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });
  const patches = [], added = [];
  const patch = (obj, key, make) => { const orig = obj[key]; obj[key] = make(orig.bind(obj)); patches.push(() => { obj[key] = orig; }); };
  const hookUI = (ev, fn) => { patches.push(ui.on(ev, fn)); };
  const add = (parent, node, before) => { parent.insertBefore(node, before || null); added.push(node); return node; };

  let opened = !ui.startOpen, workspace = nav.find(x => x[2] === ui.group)?.[0] || 'World', selectedEntity = a.editor.selected()[0] || null, lastErr = '', wasBusy = false;
  let filter = '', buildTab = 'pieces';
  const reviewChoices = new WeakMap();
  const selectEntity = id => a.editor.select(id ? [id] : []);
  a.editor.onSelection = id => {
    selectedEntity = id;
    if (workspace === 'Scene') { renderDetails(); details.scrollTop = 0; }
  };
  if (a.play) a.play.selection = { get: () => selectedEntity, set: selectEntity };
  // "unsaved" = commands run since the scene was started, loaded or exported. The autosave slot is overwritten when a new scene starts, so that is when we ask.
  const sig = () => a.core.hist.length + ':' + a.core.ptr;
  let clean = sig();
  const dirty = () => sig() !== clean;
  const busy = () => !!a.geo?.loading;

  // ---- confirm dialog (replaces window.confirm; takes focus, Escape cancels, suppresses game input via ui.modalOpen) ----
  const dlg = add(root, el('div', 'ws-confirm', '<div class="ws-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="ws-cf-t"><b id="ws-cf-t"></b><p id="ws-cf-b"></p><div class="ws-confirm-row"><button class="ws-secondary" data-r="0"></button><button class="ws-primary" data-r="1"></button></div></div>'));
  let dlgDone = null;
  const closeDlg = v => { dlg.classList.remove('on'); const d = dlgDone; dlgDone = null; if (d) d(v); };
  on(dlg, 'click', e => { const b = e.target.closest('button'); if (b) closeDlg(b.dataset.r === '1'); else if (e.target === dlg) closeDlg(false); });
  on(dlg, 'keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeDlg(false); } });
  const confirmDialog = ({ title, body, ok, cancel = 'Cancel' }) => new Promise(res => {
    if (dlgDone) closeDlg(false);
    dlg.querySelector('#ws-cf-t').textContent = title; dlg.querySelector('#ws-cf-b').textContent = body;
    dlg.querySelector('[data-r="0"]').textContent = cancel; dlg.querySelector('[data-r="1"]').textContent = ok;
    dlgDone = res; dlg.classList.add('on'); dlg.querySelector('[data-r="0"]').focus();
  });
  // Publish is deliberately different from an editable scene/project backup. Keep one
  // native modal open until the generated player is ready to download via a fresh gesture.
  const pub = add(root, el('dialog', 'ws-publish', `<div class="ws-publish-card"><h2 id="ws-pub-title">Publish game</h2><p id="ws-pub-scope"></p><p>Creates a playable HTML file for sharing, not a website upload. Save an editable project separately. Live streamed maps and save slots are not included; some visuals and audio can fall back offline.</p><p id="ws-pub-status" role="status" aria-live="polite"></p><div class="ws-publish-actions"><button data-pub="close" class="ws-secondary">Cancel</button><button data-pub="scene" class="ws-secondary">Only this scene</button><button data-pub="all" class="ws-primary">Prepare game</button><button data-pub="share" class="ws-secondary" hidden>Save as…</button><a data-pub="save" class="ws-primary" hidden>Save HTML</a></div></div>`));
  pub.setAttribute('aria-labelledby', 'ws-pub-title');
  const pubBtn = k => pub.querySelector('[data-pub="' + k + '"]'), pubStatus = pub.querySelector('#ws-pub-status');
  let publishing = false, readyPlayer = null, readyURL = '', pubTarget = null;
  const releasePlayer = () => {
    readyPlayer = null; pubBtn('save').removeAttribute('href'); pubBtn('save').removeAttribute('download');
    if (readyURL) { const url = readyURL; setTimeout(() => URL.revokeObjectURL(url), 6000); readyURL = ''; }
  };
  const closePublish = () => {
    if (publishing) return;
    pub.close(); pub.classList.remove('on'); releasePlayer();
    pubTarget?.focus({ preventScroll: true });
  };
  const publishGame = () => {
    if (pub.open) return;
    if (a.geo?.active || busy()) { ui.toast('Close the live streamed map before publishing a local game.'); return; }
    const cur = a.projects.current;
    pubTarget = document.activeElement; releasePlayer();
    pub.querySelector('#ws-pub-scope').textContent = cur?.id
      ? 'Publish all scenes in ' + cur.name + ', including current edits, or publish only the open scene.'
      : 'Publish this scene, including current edits. You do not need to save a project first.';
    pubStatus.textContent = ''; pubBtn('scene').hidden = !cur?.id; pubBtn('all').hidden = false;
    pubBtn('all').textContent = cur?.id ? 'Prepare whole project' : 'Prepare game';
    pubBtn('close').textContent = 'Cancel'; pubBtn('save').hidden = pubBtn('share').hidden = true;
    pub.classList.add('on'); pub.showModal(); pubBtn('close').focus();
  };
  on(pub, 'cancel', e => { e.preventDefault(); closePublish(); });
  on(pub, 'keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closePublish(); } e.stopPropagation(); });
  // The browser receives a real link activation, not a synthetic anchor click
  // after asynchronous packing. Keep the link alive for another attempt.
  on(pubBtn('save'), 'click', e => {
    if (publishing || !readyPlayer) { e.preventDefault(); return; }
    pubStatus.textContent = 'Download requested: ' + readyPlayer.name;
  });
  on(pub, 'click', async e => {
    const k = e.target.closest('button')?.dataset.pub; if (!k || publishing) return;
    if (k === 'close') return closePublish();
    publishing = true; for (const b of pub.querySelectorAll('button')) b.disabled = true;
    try {
      if (k === 'share') {
        const r = await a.files.deliver(readyPlayer.name, new TextEncoder().encode(readyPlayer.html), 'text/html', 'Playable n0ise game');
        if (r.how === 'cancel') { pubStatus.textContent = 'Save canceled. Your HTML is still ready.'; return; }
        pubStatus.textContent = r.how === 'download' ? 'Download requested: ' + readyPlayer.name : 'Saved ' + (r.name || readyPlayer.name);
        pubBtn('close').textContent = 'Done';
      } else {
        pubStatus.textContent = 'Preparing the runtime and scene assets…';
        const cur = a.projects.current;
        const r = await a.projects.exportOpenPlayer({ ...(k === 'scene' ? { scope: 'scene', name: cur?.name + ' - ' + cur?.scene } : {}), download: false, returnHtml: true });
        if (ac.signal.aborted || !pub.open) return;
        readyPlayer = r; readyURL = URL.createObjectURL(new Blob([r.html], { type: 'text/html' }));
        pubBtn('save').href = readyURL; pubBtn('save').download = r.name;
        pubBtn('share').hidden = !(a.files.support.savePicker || (a.files.support.ios && a.files.support.share));
        pubBtn('share').textContent = a.files.support.ios ? 'Share / Save to Files' : 'Save as…'; pubStatus.textContent = r.name + ' · ' + (r.bytes / 1048576).toFixed(1) + ' MB · ready to save';
        pubBtn('all').hidden = pubBtn('scene').hidden = true; pubBtn('save').hidden = false; pubBtn('close').textContent = 'Done';
      }
    } catch (err) { pubStatus.textContent = 'Could not ' + (k === 'share' ? 'save' : 'prepare') + ' game: ' + (err.message || String(err)); }
    finally { publishing = false; for (const b of pub.querySelectorAll('button')) b.disabled = false; (readyPlayer ? pubBtn('save') : pubBtn('all')).focus(); }
  });
  const content = createContentBrowser(a, { toast: m => ui.toast(m, 6000), confirmDialog });
  const okToReplace = (what) => dirty() ? confirmDialog({ title: 'Discard unsaved changes?', body: `You have edits in this scene that are not exported. ${what} replaces the scene. Export first if you want to keep it.`, ok: 'Replace scene', cancel: 'Keep editing' }) : Promise.resolve(true);

  // ---- project lifecycle: every launcher route goes through here ----
  a.lv.confirmOpen = () => okToReplace('Opening a level');
  const loading = window.coreLoading || (fn => fn());
  patch(a, 'start', base => choice => loading(async () => {
    if (busy()) { ui.toast('South Africa is still loading. Try again in a moment.'); return { ok: false, msg: 'busy' }; }
    if (choice === 'world' || choice === 'leviathan') {
      const lev = choice === 'leviathan';
      if (a.geo.active && !(lev && a.geo.profile == null)) return { ok: true };
      if (a.geo.active) a.geo.close();                          // LEVIATHAN from inside plain South Africa: reopen with the flagship configuration
      const r = await a.geo.open(lev ? (await import('./leviathan.js')).leviathanOpts() : { resume: true }); ui.brand();
      if (!r.ok) { lastErr = 'South Africa could not open: ' + r.msg; if (!ui.startOpen) ui.showStart(a.core.hasSave()); }
      return r;
    }
    if (a.geo?.active) a.geo.close();                        // leaves only transient world resources; the local scene is still there
    if (a.engine && a.engine.hasRoute(choice) && choice !== 'world' && !a.engine.keepsMode(choice)) return base(choice);
    const r = await base(choice); clean = sig(); return r;
  }));
  async function go(choice, options = {}) {
    if (busy()) { ui.toast('South Africa is still loading. Try again in a moment.'); return; }
    lastErr = '';
    if (choice === 'import') { if (a.files) a.files.openFile(); else picker.click(); return; }
    if (choice === 'world' || choice === 'leviathan') { if (a.geo.active && (choice === 'world' || a.geo.profile)) { ui.hideStart(); return; } ui.hideStart(); a.start(choice); return; }
    if (a.engine && a.engine.hasRoute(choice) && choice !== 'world' && !a.engine.keepsMode(choice)) { ui.hideStart(); await a.start(choice); return; }
    if (choice === 'continue' && !a.core.hasSave()) { ui.toast('There is no autosaved scene yet'); return; }
    if (opened && !a.geo?.active && !(await okToReplace(choice === 'continue' ? 'Continuing the autosave' : 'A new scene'))) return;
    if (choice.startsWith('project:')) { const r = await loading(async()=>{const result=await a.projects.open(choice.slice(8));if(result.ok&&options.creatorBody){a.bchars.chooseCreator(options.creatorBody,{fresh:true});a.core.dirty();clean=sig();}return result;}); if (!r.ok) { lastErr = r.msg; ui.toast(r.msg); } return r; }
    ui.hideStart(); await a.start(choice);
  }
  // ---- import: parse and validate first, change nothing until the file is known good ----
  const picker = add(root, Object.assign(el('input'), { type: 'file', accept: '.n0scene,.n0world,.n0project,.json', hidden: true }));
  on(picker, 'change', async () => { const f = picker.files[0]; picker.value = ''; if (f) await importFile(f); });
  async function importFile(f) {
    if (/\.n0project$/i.test(f.name)) { await a.files.handle(f, null); return; }
    if (busy()) { ui.toast('South Africa is still loading. Try again in a moment.'); return; }
    let j;
    try { j = JSON.parse(await f.text()); } catch (e) { ui.toast('Could not read ' + f.name + ': it is not valid JSON. Nothing was changed.'); return; }
    if (j && j.format === 'n0ise-world') {
      const r = a.readWorld(j); if (!r.ok) { ui.report(r.items, 'Could not import'); ui.toast('That world file is not valid. Nothing was changed.'); return; }
    } else { try { a.core.checkScene(j); } catch (e) { ui.toast('Could not open ' + f.name + ': ' + e.message + '. Nothing was changed.'); return; } }
    if (!(await okToReplace(j.format === 'n0ise-world' ? 'Placing a world' : 'Opening a scene'))) return;
    if (a.geo?.active) a.geo.close();
    ui.hideStart(); const r = await a.importFile(f); if (r && r.ok) clean = sig();
  }
  patch(a, 'importScene', () => f => importFile(f));          // the guide's Import button gets the same checks
  ui.el('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); };
  patch(a, 'exportScene', base => async () => { const r = await base(); clean = sig(); return r; });

  // ---- header ----
  const top = root.querySelector('.top'), brand = top.querySelector('.brand'), mode = ui.el('mode');
  brand.classList.add('ws-brand'); brand.insertAdjacentHTML('afterbegin', `<button id="ws-project" title="Main menu" aria-label="Open the main menu">${ico('menu', 19)}</button><button id="ws-railbtn" title="Show or hide the sidebar names" aria-label="Sidebar names">${ico('sidebar', 19)}</button>`);
  const brandKids = [...brand.querySelectorAll('#ws-project,#ws-railbtn')];
  ui.el('bGame').onclick = () => a.gamemode.toggle();
  ui.el('ws-project').onclick = () => ui.showStart(a.core.hasSave());
  const modeText = [...mode.children].map(b => b.textContent); mode.querySelector('[data-m="explore"]').textContent = 'Play'; mode.querySelector('[data-m="edit"]').textContent = 'Edit';
  mode.setAttribute('aria-label', 'Runtime mode');
  mode.querySelector('[data-m=explore]').title = 'Play the scene (E)'; mode.querySelector('[data-m=edit]').title = 'Edit the scene (E)';
  // one menu for everything that acts on the file or the app; the toolbar keeps only what is used while working
  const playtestButton = add(top.querySelector('.tr'), Object.assign(el('button', 'ib', ico('chart', 18)+'<span>Playtest</span>'), { id: 'ws-playtest', title: 'Playtest and inspect Blank' }));
  playtestButton.setAttribute('aria-label','Playtest and inspect Blank');
  on(playtestButton,'click',()=>setWorkspace('Diagnostics'));
  on(playtestButton,'keydown',e=>e.stopPropagation());
  const more = add(top.querySelector('.tr'), Object.assign(el('button', 'ib', ico('more', 20)), { id: 'ws-more', title: 'File and tools' }));
  more.setAttribute('aria-label', 'File and tools'); more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
  const FILE = [['save', 'save', 'Save project'], ['open', 'folder', 'Open file'], ['import', 'download', 'Import scene'], ['export', 'upload', 'Export scene'], ['publish', 'game', 'Publish game'], null, ['project', 'layers', 'All projects'], ['snap', 'camera', 'Screenshot', 'P'], ['console', 'terminal', 'Console', '/'], ['tune', 'settings', 'Tune movement', 'T'], ['help', 'help', 'Controls and guide']];
  const filebar = add(root, el('div', 'ws-filebar', FILE.map(f => f ? `<button role="menuitem" data-file="${f[0]}">${ico(f[1], 18)}<span>${f[2]}</span>${f[3] ? `<kbd>${f[3]}</kbd>` : ''}</button>` : '<hr>').join('')));
  filebar.setAttribute('role', 'menu'); filebar.setAttribute('aria-label', 'File and tools');
  const fileOpen = v => { filebar.classList.toggle('on', v); more.setAttribute('aria-expanded', String(v)); if (v) filebar.querySelector('button').focus({ preventScroll: true }); };
  on(more, 'click', e => { e.stopPropagation(); fileOpen(!filebar.classList.contains('on')); });
  on(document, 'pointerdown', e => { if (filebar.classList.contains('on') && !filebar.contains(e.target) && !more.contains(e.target)) fileOpen(false); }, { capture: true });
  on(filebar, 'keydown', e => {
    const rows = [...filebar.querySelectorAll('button')], i = rows.indexOf(document.activeElement); e.stopPropagation();
    if (e.key === 'Escape') { fileOpen(false); more.focus(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[(i + rows.length + (e.key === 'ArrowDown' ? 1 : -1)) % rows.length].focus(); }
  });
  on(filebar, 'click', e => {
    const k = e.target.closest('button')?.dataset.file; if (!k) return; fileOpen(false);
    ({ save: () => a.files ? a.files.save() : a.exportScene(), open: () => a.files ? a.files.openFile() : picker.click(), import: () => picker.click(), export: () => a.exportScene(), publish: () => { more.focus(); publishGame(); }, project: () => { ui.showStart(a.core.hasSave()); n0.xmb?.show?.('projects'); },
      snap: () => a.snap(), console: () => ui.toggleConsole(true), tune: () => root.querySelector('.tunebtn')?.click(), help: () => ui.showGuide() })[k]?.();
  });

  // ---- sidebar, dock, inspector, status ----
  const sidebar = add(root, el('aside', 'ws-sidebar', `<nav aria-label="Editors">${nav.map(([n, i, , d, label, head]) => `${head ? `<h5>${head}</h5>` : ''}<button data-workspace="${n}" title="${label}: ${d}" aria-pressed="${n === 'World'}">${ico(i, 18)}<span>${label}</span></button>`).join('')}</nav>`));
  // names can be hidden, which leaves an icon rail; it starts that way on narrow windows so the view keeps most of the picture
  { const pref = localStorage.getItem('n0.core.rail'), btn = brand.querySelector('#ws-railbtn'), set = v => { root.classList.toggle('ws-rail', v); btn.setAttribute('aria-pressed', String(!v)); };
    btn.onclick = () => { const v = !root.classList.contains('ws-rail'); set(v); try { localStorage.setItem('n0.core.rail', v ? '1' : '0'); } catch (e) { /* private mode */ } }; set(pref == null ? innerWidth < 1180 : pref === '1'); }
  const dock = ui.el('dock'); dock.insertAdjacentHTML('afterbegin', `<div class="ws-panel-heading ws-dock-heading"><span id="ws-dock-title">Terrain</span><button id="ws-dock-close" aria-label="Close tools" title="Close tools">${ico('close', 16)}</button></div>`);
  const dockHead = dock.querySelector('.ws-dock-heading');
  sidebar.id = 'ws-sidebar';
  const details = add(root, el('aside', 'ws-details')); details.id = 'ws-details'; details.setAttribute('aria-label', 'Workspace inspector');
  const status = add(root, el('div', 'ws-status', `<div><span class="ws-led"></span><b id="ws-runtime">Core</b><span id="ws-scene">Scene</span></div><div><span id="ws-fps">– fps</span><span id="ws-phys">Physics –</span><button id="ws-diag" title="Diagnostics" aria-label="Diagnostics">${ico('chart', 16)}</button></div>`));
  const mobileActions = add(root, el('div', 'ws-mobile-actions'));
  const mobileNav = el('button', 'ws-mobile-nav', ico('layers', 20) + ' Workspaces');
  mobileNav.setAttribute('aria-controls', 'ws-sidebar'); mobileNav.setAttribute('aria-expanded', 'false');
  const mobileTools = el('button', 'ws-reopen-tools', 'Show tools');
  mobileTools.setAttribute('aria-controls', 'ws-details dock');
  const mobilePublish = el('button', 'ws-mobile-publish', 'Publish');
  mobilePublish.setAttribute('aria-label', 'Publish game');
  mobileActions.append(mobileNav, mobileTools, mobilePublish);
  const navBackdrop = add(root, el('button', 'ws-nav-backdrop'));
  navBackdrop.setAttribute('aria-label', 'Dismiss workspaces'); navBackdrop.tabIndex = -1;
  const setNavOpen = open => { root.classList.toggle('ws-nav-open', open); mobileNav.setAttribute('aria-expanded', String(open)); };
  on(mobileNav, 'click', () => setNavOpen(!root.classList.contains('ws-nav-open')));
  on(mobilePublish, 'click', () => { setNavOpen(false); publishGame(); });
  on(navBackdrop, 'click', () => { setNavOpen(false); mobileNav.focus({ preventScroll: true }); });
  const closeTools = () => { if (workspace === 'Story') story.close(); root.classList.add('ws-tools-closed'); if (mobileTools.getClientRects().length) mobileTools.focus({ preventScroll: true }); };
  on(mobileTools, 'click', () => {
    root.classList.remove('ws-tools-closed');
    const close = [details.querySelector('[data-action="close"]'), ui.el('ws-dock-close')].find(button => button?.getClientRects().length);
    close?.focus({ preventScroll: true });
  });
  const views = add(root, el('div', 'ws-viewtag', `
    <button data-view="home" title="Return to player">Home</button>
    <button data-view="plan" title="Look down at the current target">Plan</button>
    <button data-view="angle" title="Three-quarter view">Angle</button>
    <button data-view="focus" title="Frame selection (F)">Focus</button>
    <button data-view="find" title="Find an action, a piece or an object">Find <kbd>⌘K</kbd></button>`));
  on(views, 'click', e => {
    const view = e.target.closest('[data-view]')?.dataset.view; if (view === 'find') return editBar.openFind();
    if (!view || a.mode !== 'edit') return;
    if (view === 'focus') {
      if (!a.editor.selected().length) return ui.toast('Select an object in Build or Scene first.');
      a.editor.focus();
      return;
    }
    if (view === 'home') {
      const { x, z } = a.player.pos;
      a.cam.target.set(x, a.terrain.hAt(x, z), z);
    }
    a.rig.setView(view === 'plan' ? 0 : Math.PI / 4, view === 'plan' ? 1.45 : 0.69, view === 'home' ? 18 : a.cam.dist);
    a.rig.snap();
    a.bump?.();
  });
  const syncWorkspace = () => { root.dataset.workspacePanel = workspace; for (const b of sidebar.querySelectorAll('[data-workspace]')) b.setAttribute('aria-pressed', String(b.dataset.workspace === workspace)); ui.el('ws-dock-title').textContent = labelOf(workspace); };
  function setWorkspace(name, { fromGroup = false } = {}) {
    workspace = name; details.scrollTop = 0; root.classList.remove('ws-tools-closed'); setNavOpen(false); syncWorkspace();
    if (name === 'Story' && !a.geo?.active) {   // picking things in the scene needs the editor, so Story borrows the Scene tools
      if (a.mode !== 'edit') a.setMode('edit'); if (ui.group !== 5) ui.setGroup(5); workspace = name; syncWorkspace();
    }
    const g = nav.find(x => x[0] === name)?.[2];
    if (g != null && !fromGroup && !a.geo?.active) { if (a.mode !== 'edit') a.setMode('edit'); ui.setGroup(g); return; }
    renderDetails();
  }
  on(sidebar, 'click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.workspace) return setWorkspace(b.dataset.workspace);
  });
  ui.el('ws-dock-close').onclick = closeTools; ui.el('ws-diag').onclick = () => setWorkspace('Diagnostics');
  hookUI('after:setGroup', () => {
    details.scrollTop = 0;
    if (ui.group === 5 && (a.editor.S.pending || a.editor.S.tool !== 'select')) a.editor.setTool('select');
    if (ui.group === 4 && a.level && !a.entities.recs.size) buildTab = 'pieces';
    workspace = [0, 1, 2].includes(ui.group) ? 'World' : ({ 3: 'Assets', 4: 'Build', 5: 'Scene', 6: 'Sky', 7: 'Spawn' })[ui.group] || workspace; root.classList.remove('ws-tools-closed'); syncWorkspace(); renderDetails(); });
  hookUI('after:pickToolIndex', () => { workspace = 'World'; root.classList.remove('ws-tools-closed'); syncWorkspace(); renderDetails(); });
  hookUI('before:setMode', () => story.close());
  hookUI('after:setMode', () => { root.classList.remove('ws-tools-closed'); setNavOpen(false); });
  hookUI('after:brand', () => { const s = document.getElementById('ws-scene'); if (s) s.textContent = a.name; });

  // ---- inspector ----
  function entities() { try { return a.core.exec({ cmd: 'entity.list' }).entities || []; } catch (e) { return []; } }
  // shared assets (made in 3D): the link state of the selected entity's asset, and the sources this browser has. Both read asynchronously, then redraw once.
  const linkCache = new Map(); let sourcesCache = null, sourcesAsked = false;
  const linkState = assetId => { const c = linkCache.get(assetId); if (!c || Date.now() - c.at > 2500) { if (!c || !c.busy) { linkCache.set(assetId, { ...(c || {}), busy: true, at: c ? c.at : 0 }); a.assetlink.status(assetId).then(r => { linkCache.set(assetId, { r, at: Date.now() }); if (!details.contains(document.activeElement)) renderDetails(); }); } } return c && c.r; };
  function linkSection(rec) {
    const id = rec.parameters && rec.parameters.assetId, link = id && a.assetlink && a.assetlink.linkOf(id); if (!link) return '';
    const st = linkState(id) || { state: 'checking', msg: 'Checking the source…' }, can = st.state === 'update' || st.state === 'pinned';
    const label = { update: 'Update available', pinned: 'Pinned', missing: 'Source missing', current: 'Up to date', checking: 'Checking' }[st.state] || st.state;
    return `<div class="ws-detail-section" data-link-state="${esc(st.state)}"><h4>Shared asset</h4><p><b>${esc(label)}</b> · ${esc(link.name || link.id)} · revision ${link.rev}</p><p>${esc(st.msg || '')}</p>`
      + `<div class="ws-spawn-grid"><button data-link="refresh" data-asset="${esc(id)}" ${can ? '' : 'disabled'}>Refresh</button><button data-link="${link.pinned ? 'unpin' : 'pin'}" data-asset="${esc(id)}">${link.pinned ? 'Unpin' : 'Pin this revision'}</button><button data-link="open" data-asset="${esc(id)}">Open source</button></div>`
      + (link.notes || []).map(n => `<p><i>Not carried over:</i> ${esc(n)}</p>`).join('') + `<p>Position, rotation, scale and collision stay as you set them.</p></div>`;
  }
  function sharedList() {
    if (!a.assetlink) return ''; if (!sourcesAsked) { sourcesAsked = true; a.assetlink.sources().then(l => { sourcesCache = l; renderDetails(); }); }
    const l = sourcesCache || []; return `<div class="ws-detail-section"><h4>Shared from 3D</h4>${l.length ? l.map(x => `<button class="ws-detail-action" data-link="place" data-source="${esc(x.id)}">Place ${esc(x.name)} · revision ${x.rev}</button>`).join('') : '<p>Nothing published yet. In 3D, add a Stone panel and choose Publish update.</p>'}</div>`;
  }
  // schema-driven fields for the selected entity: transform, the prefab's parameters and every data component it carries. Each edit is one entity.set (validated, undoable).
  function mountInspector() {
    const rec = a.entities.recs.get(selectedEntity); if (!rec) return; const host = details.appendChild(el('div', 'ws-detail-section ws-inspector'));
    const E = a.entities, def = E.prefabs.get(rec.prefab), models = () => a.assets.query({ limit: 500 }).map(m => ({ ref: m.id, label: m.name || m.id }));
    const send = patch => { const r = a.core.exec({ cmd: 'entity.set', id: selectedEntity, ...patch }); if (!r.ok) ui.toast(r.msg, 5000); ui.updHist(); renderDetails(); };
    // prefab link: Apply, Revert and Unpack for an instance or one of its parts; Make prefab for anything else
    const pf0 = el('div', 'ws-prefab'); host.appendChild(el('h4', '', 'Prefab')); host.appendChild(pf0);
    const run = (cmd, extra = {}) => { const r = a.core.exec({ cmd, ...extra }); ui.toast(r.msg || (r.ok ? 'Done' : 'That did not work'), 6000); ui.updHist(); if (cmd === 'prefab.unpack') selectEntity(null); else if (r.instance || r.id) selectEntity(r.instance || r.id); else renderDetails(); };
    if (rec.link || rec.prefab === 'prefab.instance') {
      const r = a.core.exec({ cmd: 'prefab.inspect', id: rec.id }), root = rec.link ? rec.link.inst : rec.id;
      pf0.innerHTML = r.ok ? `<p><b>${esc(r.name)}</b> · revision ${r.rev}</p><p>${r.overrides ? r.overrides + ' part' + (r.overrides === 1 ? '' : 's') + ' differ from the prefab' : 'Matches the prefab'}${r.missing.length ? ' · ' + r.missing.length + ' part(s) deleted' : ''}</p>` : `<p class="ws-err">${esc(r.msg)}</p>`;
      const g = el('div', 'ws-spawn-grid'); g.innerHTML = '<button type="button" data-p="apply">Apply to prefab</button><button type="button" data-p="revert">Revert instance</button>' + (rec.link ? '<button type="button" data-p="part">Revert this part</button><button type="button" data-p="root">Select instance</button>' : '') + '<button type="button" data-p="unpack">Unpack</button>'; pf0.appendChild(g);
      g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.p; if (k === 'apply') run('prefab.apply', { id: rec.id }); else if (k === 'revert') run('prefab.revert', { id: rec.id }); else if (k === 'part') run('prefab.revert', { id: rec.id, local: rec.link.local }); else if (k === 'unpack') run('prefab.unpack', { id: rec.id }); else if (k === 'root') { selectEntity(root); } };
    } else {
      pf0.innerHTML = '<label class="ws-field"><span>Name</span><input type="text" data-p-name maxlength="40" value="" placeholder="Name the prefab" aria-label="Prefab name"></label><div class="ws-spawn-grid"><button type="button" data-p="make">Make prefab</button></div>';
      pf0.onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.p !== 'make') return; const n = pf0.querySelector('[data-p-name]').value.trim(); if (!n) { ui.toast('Give the prefab a name first.'); return; } run('prefab.create', { from: [rec.id], name: n }); };
    }
    { const l = lifePanel(a, rec, r => { if (!r.ok) ui.toast(r.msg, 5000); ui.updHist(); renderDetails(); }); if (l) host.before(l); }
    host.appendChild(el('h4', '', 'Transform'));
    host.appendChild(schemaForm(TRANSFORM_FIELDS, transformValues(rec), { idPrefix: 'tf', onCommit: (n, v) => send({ [n]: v }) }));
    const pf = def && def.schema || []; if (pf.length) { host.appendChild(el('h4', '', esc(def.label || rec.prefab))); host.appendChild(schemaForm(rec.prefab==='logic.mission'?pf.filter(f=>f.name!=='rules'):pf, rec.parameters, { idPrefix: 'pp', assets: models, onCommit: (n, v) => send({ parameters: { [n]: v } }) })); }
    if (['logic.mission', 'logic.talk', 'logic.cutscene'].includes(rec.prefab)) { const b = el('button', 'ws-detail-action', ico('talk', 17) + ' Open in Story ' + ico('arrow', 15)); b.onclick = e => { e.stopPropagation(); const k = rec.prefab.slice(6); story.state.tab = { mission: 'logic', talk: 'talk', cutscene: 'cut' }[k]; if (k === 'cutscene') story.cuts.state.id = rec.id; else story.state[k] = rec.id; setWorkspace('Story'); }; host.prepend(b); }
    if(rec.prefab==='logic.mission'){host.appendChild(el('h4','','Ordered checkpoint course'));host.appendChild(checkpointInspector({mission:rec.id,records:E.recs.values(),raw:rec.parameters.rules,onApply:steps=>{const r=a.core.exec({cmd:'mission.checkpoints',id:rec.id,steps});ui.toast(r.ok?'Checkpoint course saved':r.msg,5000);ui.updHist();renderDetails();}}));const advanced=el('details','ws-form');advanced.appendChild(el('summary','','Advanced rules (JSON)'));advanced.appendChild(schemaForm(pf.filter(f=>f.name==='rules'),rec.parameters,{idPrefix:'mission-rules',onCommit:(n,v)=>send({parameters:{[n]:v}})}));host.appendChild(advanced);}
    const cd = a.core.exec({ cmd: 'component.list' }).components || {};
    for (const [cn, cdef] of Object.entries(cd)) { const have = rec.components && rec.components[cn]; if (!have || !cdef.parameters || !cdef.parameters.length) continue; host.appendChild(el('h4', '', esc(cdef.label || cn))); host.appendChild(schemaForm(shownFields(cn, have, cdef.parameters).map(f => ({ ...f, label: f.label || f.name[0].toUpperCase() + f.name.slice(1) })), have, { idPrefix: 'c-' + cn, assets: models, onCommit: (n, v) => { const id = rec.id; send({ components: { [cn]: { [n]: v } } }); if (cn === 'motion') a.life.show(id); if (cn === 'sound') a.life.listen(id); } })); }
    { const f = host.querySelector('#c-talk-conversation'); if (f) { const s = el('select'); s.id = f.id; s.innerHTML = '<option value="">None</option>' + [...E.recs.values()].filter(r => r.prefab === 'logic.talk').map(r => `<option value="${esc(r.id)}" ${r.id === f.value ? 'selected' : ''}>${esc(nameOf(E, r.id))}</option>`).join(''); s.onchange = () => send({ components: { talk: { conversation: s.value } } }); f.replaceWith(s); } }
    host.querySelectorAll('input,select').forEach(i => { i.addEventListener('keydown', e => e.stopPropagation()); });
  }
  const buildPanel = createBuildPanel(a, { toast: (m, t) => ui.toast(m, t), select: id => { selectEntity(id); setWorkspace('Scene'); } });
  const modelPanel = createCoreModelPanel(a, { toast: (m, t) => ui.toast(m, t) });
  const askBar = add(root, el('div', 'ws-ask glass', '<span></span><button type="button">Cancel</button>')); askBar.hidden = true; askBar.lastChild.onclick = () => a.editor.cancelPick();
  const editBar = createEditBar(a, { root, toast: (m, t) => ui.toast(m, t), go: n => setWorkspace(n), workspaces: nav.map(x => [x[0], labelOf(x[0])]) }); a.editor.tick = editBar.draw;
  const story = createStoryPanel(a, { root, toast: (m, t) => ui.toast(m, t), select: id => selectEntity(id), pickInScene: o => { askBar.firstChild.textContent = o.msg; askBar.hidden = false; a.editor.pickOne({ done: id => { const ok = o.done(id); askBar.hidden = ok !== false; return ok; }, cancel: () => { askBar.hidden = true; } }); } });
  hookUI('after:updHist', () => { if (workspace === 'Story') story.refresh(); });
  function renderDetails() {
    root.classList.toggle('ws-wide', workspace === 'Story'); if (workspace !== 'Story') story.close();
    // Keep the live editor panel (including its drag handlers) when switching workspaces.
    const panel = ui.el('panel');
    if (details.contains(panel)) dock.insertBefore(panel, ui.el('groups'));
    if (workspace === 'Build') {
      if (!a.level && buildTab === 'game') buildTab = 'pieces';
      details.innerHTML = `<div class="ws-panel-heading"><span>Build</span><button data-action="close" aria-label="Close tools">${ico('close', 16)}</button></div>
        <div class="ws-build-tabs">${[['pieces','Place'],['house','Building'],['model','Model'], ...(a.level ? [['game','Game']] : [])].map(([id,label]) => `<button data-build-tab="${id}" aria-pressed="${id === buildTab}">${label}</button>`).join('')}</div>`;
      const section = id => { const node = details.appendChild(el('div', 'ws-build-body')); node.hidden = id !== buildTab; return node; };
      section('pieces').appendChild(panel);
      buildPanel.mount(section('house'));
      modelPanel.mount(section('model'));
      if (a.level && buildTab === 'game') gamePanel(a, section('game'));
      details.scrollTop = 0;
      return;
    }
    if (workspace === 'Story') {
      details.innerHTML = `<div class="ws-panel-heading"><span>Story</span><button data-action="close" aria-label="Close tools">${ico('close', 16)}</button></div>`;
      if (a.geo?.active) { details.appendChild(el('div', 'ws-detail-intro', '<p>Stories belong to levels. Open or make a level to write one.</p>')); return; }
      story.mount(details.appendChild(el('div'))); return;
    }
    if (['World', 'Assets', 'Sky'].includes(workspace)) { details.innerHTML = ''; return; }
    let body = ''; const desc = nav.find(x => x[0] === workspace)?.[3] || '';
    if (workspace === 'Scene') {
      const items = entities();
      const pl = a.play?.last;
      if (pl && !reviewChoices.has(pl)) reviewChoices.set(pl, new Set());
      const keepBox = pl ? `<div class="ws-detail-section" data-play-last>
        <h4>Review last Play</h4>
        <p>Keep the checked changes in one undo step. Unchecked changes will be discarded.</p>
        <div class="ws-changes">${['changed','added','removed'].map(kind => pl[kind].map(id =>
          `<label><input type="checkbox" ${reviewChoices.get(pl).has(id) ? '' : 'checked'} data-keep-id="${esc(id)}"><small>${kind}</small><span>${esc(id)}</span></label>`
        ).join('')).join('')}</div>
        <button class="ws-detail-action" data-play-keep>Keep checked changes</button></div>` : '';
      body = keepBox + `<div class="ws-detail-section ws-tree"><h4>Hierarchy <output></output></h4>${items.length ?
        `<input type="search" placeholder="Find by name, ID or prefab" aria-label="Filter scene" value="${esc(filter)}">
        <div class="ws-entity-list">${items.map(x => `<button data-entity="${esc(x.id)}" aria-pressed="${a.editor.S.sel.includes(x.id)}">${ico('box', 16)}<span>${esc(a.entities.recs.has(x.id) ? nameOf(a.entities, x.id) : x.id)}</span><small>${esc(x.prefab || '')}</small></button>`).join('')}</div>
        <p hidden data-empty>No matching objects</p>` :
        '<p>Your scene is empty.</p><button class="ws-detail-action" data-go="Build">Place the first object →</button>'}</div>`;
      if (selectedEntity) {
        const r = a.core.exec({ cmd: 'entity.inspect', id: selectedEntity }), x = r.ok ? r.entity : null;
        if (x) { const rec = x.record || x, pos = rec.transform?.position || rec.position || []; body += `<div class="ws-detail-section"><div class="ws-selection"><button data-edit="focus" title="Frame selection (F)">Focus</button><button data-edit="duplicate">Duplicate</button><button data-edit="remove">Delete${a.editor.S.sel.length > 1 ? ' (' + a.editor.S.sel.length + ')' : ''}</button></div><input class="ws-name" data-name type="text" maxlength="40" value="${esc(rec.name || '')}" placeholder="${esc(nameOf(a.entities, rec.id))}" aria-label="Name"><p>${esc(rec.prefab)} · ${esc(rec.id)}</p><div class="ws-inspect-values">${pos.map((v, i) => `<label>${'XYZ'[i]} <input aria-label="Position ${'XYZ'[i]}" data-position="${i}" type="number" step="0.1" value="${Number(v).toFixed(3)}"></label>`).join('')}</div><button data-inspect="apply" class="ws-secondary">Apply position</button> <button data-inspect="refresh" class="ws-secondary">Refresh</button></div>`;
          body += linkSection(rec);
          const types = Object.keys(a.core.exec({ cmd: 'component.list' }).components), has = rec.components || {};
          body += `<div class="ws-detail-section"><details><summary>More parts</summary><div class="ws-spawn-grid">${types.map(n => has[n] ? `<button data-comp-rm="${n}" aria-label="Remove ${n}">− ${n}</button>` : `<button data-comp-add="${n}" aria-label="Add ${n}">+ ${n}</button>`).join('')}</div></details></div>`; }
        else selectedEntity = null;
      }
      { const ds = a.core.exec({ cmd: 'direction.state' }); body += `<div class="ws-detail-section"><h4>Direct</h4><p>${ds.shots.length} shots, ${ds.takes.length} takes, ${ds.stills.length} stills. A scene is the location; a sequence is the timing and actions in it.</p><button data-action="direct" id="ws-open-direct" class="ws-detail-action">${ico('camera', 17)} ${n0.direct && n0.direct.isOpen ? 'Close Direct' : 'Open Direct'} ${ico('arrow', 15)}</button></div>`; }
      body += sharedList();
      body += `<div class="ws-detail-section"><h4>Authoring</h4><button data-go="Assets" class="ws-detail-action">${ico('folder', 17)} Browse existing assets ${ico('arrow', 15)}</button></div>`;
    } else if (workspace === 'Content') {
      body = '<div id="ws-content" class="ws-content"></div>';
    } else if (workspace === 'Diagnostics') {
      body = playtestPanel() + `<div class="ws-detail-section"><h4>Live telemetry</h4><div id="ws-metrics" class="ws-metrics"></div></div><div class="ws-detail-section"><button data-action="console" class="ws-detail-action">${ico('terminal', 17)} Command console ${ico('arrow', 15)}</button><button data-action="snap" class="ws-detail-action">${ico('camera', 17)} Capture screenshot ${ico('arrow', 15)}</button><button data-action="describe" class="ws-detail-action">${ico('layers', 17)} Discover engine commands ${ico('arrow', 15)}</button></div>`;
    } else if (workspace === 'Spawn' && a.biomes) {
      body = Object.entries(a.biomes.SPAWN).map(([cat, l]) => `<div class="ws-detail-section"><h4>${cat}</h4><div class="ws-spawn-grid">${l.map(([id, n]) => `<button data-spawn="${id}">${n}</button>`).join('')}</div></div>`).join('') + `<div class="ws-detail-section"><h4>New world</h4><div class="ws-spawn-grid">${a.biomes.BIOMES.map(([id, n]) => `<button data-biome="${id}">${n}</button>`).join('')}</div><p>Spawns land 6 m in front of the player. ${a.lv && a.lv.rt ? 'Live now.' : 'They come alive when you press Play.'}</p></div>`;
    } else {
      body = `<div class="ws-detail-section"><h4>Capability map</h4>${(future[workspace] || []).map(([n, s]) => `<div class="ws-roadmap-item"><b>${n}</b><span>${s}</span></div>`).join('')}</div>`;
      if (workspace === 'Cinematics') body += `<div class="ws-detail-section"><button data-action="snap" class="ws-detail-action">${ico('camera', 17)} Capture screenshot ${ico('arrow', 15)}</button></div>`;
      if (workspace === 'Vehicles') body += `<div class="ws-detail-section"><button data-action="geo" class="ws-detail-action">${ico('earth', 17)} Open South Africa from Examples ${ico('arrow', 15)}</button></div>`;
    }
    details.innerHTML = `<div class="ws-panel-heading"><span>${labelOf(workspace)}</span><button data-action="close" aria-label="Close inspector">${ico('close', 16)}</button></div><div class="ws-detail-intro"><p>${desc}.</p></div>${body}`; updateMetrics();
    if (workspace === 'Content') content.mount(details.querySelector('#ws-content'));
    if (workspace === 'Scene') {
      const tree = details.querySelector('.ws-tree'), input = tree.querySelector('input');
      const rows = [...tree.querySelectorAll('[data-entity]')];
      const apply = () => {
        const term = filter.trim().toLowerCase();
        let count = 0;
        for (const row of rows) {
          row.hidden = !(row.textContent + ' ' + row.dataset.entity).toLowerCase().includes(term);
          if (!row.hidden) count++;
        }
        tree.querySelector('output').textContent = term ? count + ' / ' + rows.length : rows.length;
        if (input) tree.querySelector('[data-empty]').hidden = !!count;
      };
      if (input) {
        input.oninput = () => { filter = input.value; apply(); };
        input.onkeydown = e => {
          e.stopPropagation();
          const visible = rows.filter(row => !row.hidden);
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); (e.key === 'ArrowDown' ? visible[0] : visible.at(-1))?.focus();
          } else if (e.key === 'Enter' && visible.length) {
            e.preventDefault(); visible[0].focus(); visible[0].click();
          } else if (e.key === 'Escape' && filter) {
            e.preventDefault(); input.value = filter = ''; apply();
          }
        };
      } else filter = '';
      apply();
      const active = rows.find(row => !row.hidden && row.dataset.entity === selectedEntity);
      if (active) active.parentNode.scrollTop = active.offsetTop - active.parentNode.offsetTop;
      if (selectedEntity) mountInspector();
    }
  }
  on(details, 'change', e => {
    if (e.target.matches('[data-name]')) { const r = a.core.exec({ cmd: 'entity.set', id: selectedEntity, name: e.target.value.trim() || null }); if (!r.ok) ui.toast(r.msg); ui.updHist(); renderDetails(); return; }
    const id = e.target.dataset.keepId, skipped = reviewChoices.get(a.play?.last);
    if (id && skipped) {
      if (e.target.checked) skipped.delete(id);
      else skipped.add(id);
    }
  });
  on(details, 'click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ptcmd) {
      const result=a.core.exec({cmd:'play.'+b.dataset.ptcmd}); if(!result.ok)ui.toast(result.msg,3500);
      syncPlaytest(a,details); return;
    }
    if (b.dataset.buildTab) { buildTab = b.dataset.buildTab; renderDetails(); return; }
    if (b.dataset.entity) {
      const id = b.dataset.entity, focused = b === document.activeElement;
      a.editor.select([id], e.shiftKey);
      // Selecting rerenders the inspector. Keep keyboard navigation on the same visible row.
      if (focused) [...details.querySelectorAll('[data-entity]')].find(row => row.dataset.entity === id && !row.hidden)?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.edit === 'focus') return a.editor.focus();
    if (b.dataset.edit === 'duplicate') return a.editor.duplicate();
    if (b.dataset.edit === 'remove') return a.editor.remove();
    if (b.hasAttribute('data-play-keep')) {
      const ids = [...details.querySelectorAll('[data-keep-id]:checked')].map(box => box.dataset.keepId);
      if (!ids.length) return ui.toast('Check at least one change to keep.');
      const r = a.core.exec({ cmd: 'play.apply', ids });
      ui.toast(r.msg, 5000);
      if (r.ok) { ui.updHist(); renderDetails(); }
      return;
    }
    if (b.dataset.inspect === 'apply') {
      const pos = [...details.querySelectorAll('[data-position]')].map(f => f.value.trim() === '' ? NaN : Number(f.value));
      if (pos.length !== 3 || !pos.every(Number.isFinite)) { ui.toast('Enter three valid position values'); return; }
      const r = a.core.exec({ cmd: 'entity.set', id: selectedEntity, position: pos }); ui.toast(r.ok ? 'Position updated' : r.msg); ui.updHist();
    }
    if (b.dataset.compAdd || b.dataset.compRm) { const r = a.core.exec({ cmd: b.dataset.compAdd ? 'component.add' : 'component.remove', id: selectedEntity, component: b.dataset.compAdd || b.dataset.compRm }); ui.toast(r.ok ? r.msg : r.msg); ui.updHist(); renderDetails(); }
    if (b.dataset.link) {
      const L = a.assetlink, id = b.dataset.asset, say = r => { ui.toast(r.msg || 'Done'); ui.updHist(); linkCache.delete(id); sourcesAsked = false; renderDetails(); };
      if (b.dataset.link === 'refresh') Promise.resolve(a.core.exec({ cmd: 'assetlink.refresh', assetId: id })).then(say);
      else if (b.dataset.link === 'pin' || b.dataset.link === 'unpin') Promise.resolve(a.core.exec({ cmd: 'assetlink.pin', assetId: id, pin: b.dataset.link === 'pin' })).then(say);
      else if (b.dataset.link === 'open') location.href = L.openSource(id);
      else if (b.dataset.link === 'place') Promise.resolve(a.core.exec({ cmd: 'assetlink.use', id: b.dataset.source, at: [0, 0] })).then(r => { if (r.ok) selectEntity(r.entity); say(r); });
    }
    if (b.dataset.inspect) renderDetails();
    if (b.dataset.go) setWorkspace(b.dataset.go);
    if (b.dataset.spawn) { const r = a.biomes.spawn(b.dataset.spawn); ui.toast(r && r.ok ? 'Spawned ' + b.textContent : (r && r.msg) || 'Could not spawn'); }
    if (b.dataset.biome) { okToReplace('A new world').then(ok => ok && a.biomes.create(b.dataset.biome)); }
    switch (b.dataset.action) {
      case 'close': closeTools(); break;
      case 'console': ui.toggleConsole(); break;
      case 'direct': n0.direct && n0.direct.toggle(); renderDetails(); break;
      case 'snap': a.snap(); break;
      case 'describe': ui.toggleConsole(true); ui.log(JSON.stringify(a.core.exec({ cmd: 'describe' }), null, 2), 'ok'); break;
      case 'geo': ui.showStart(a.core.hasSave()); break;
    }
  });
  on(details, 'keydown', e => { if (e.target.matches('input') || e.target.closest('[data-playtest]')) e.stopPropagation(); });
  // the editor's lists behave like the XMB lists: arrows move focus row to row with the same tick, Enter opens
  const vlist = (host, sel) => on(host, 'keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const rows = [...host.querySelectorAll(sel)].filter(b => !b.disabled && !b.hidden && b.getClientRects().length), i = rows.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); e.stopPropagation(); const t = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (t !== rows[i]) { t.focus(); try { window.n0iseSound && window.n0iseSound.play('tick'); } catch (err) { /* sound is optional */ } }
  });
  vlist(sidebar, 'nav button'); vlist(details, '.ws-entity-list button');

  // ---- live status (real telemetry only; unavailable values show a dash) ----
  function updateMetrics() {
    const inspect = workspace==='Diagnostics'&&!root.classList.contains('ws-tools-closed')&&!!a.play?.localBlank();
    a.play?.measure(inspect);
    playtestButton.hidden=!a.play?.localBlank();
    playtestButton.setAttribute('aria-pressed',String(!!(inspect)));
    syncPlaytest(a,details);
    let t = {}; try { t = n0.telemetry() || {}; } catch (e) { /* telemetry not ready */ }
    const set = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
    set('ws-fps', t.fps == null ? 'FPS —' : `${Math.round(t.fps)} FPS`); set('ws-phys', 'Physics ' + (t.physics || '—')); set('ws-scene', a.name || 'Core'); set('ws-runtime', a.geo?.loading ? 'Loading world' : a.geo?.active ? 'Streamed world' : 'Ready');
    const m = document.getElementById('ws-metrics');
    if (m) m.innerHTML = [['Frame rate', t.fps], ['Frame time', t.frameMs == null ? null : t.frameMs + ' ms'], ['Draw calls', t.calls], ['Triangles', t.triangles], ['Physics bodies', t.bodies], ['Entities', t.entities], ['Loaded assets', t.assets], ['Heap', t.heapMB == null ? null : t.heapMB + ' MB']].map(([k, v]) => `<div><span>${k}</span><b>${v == null ? '—' : esc(v)}</b></div>`).join('');
    wasBusy = busy();
  }
  // keep the hierarchy honest after undo, redo, placement and imports (not while the user is typing in it)
  const onCore = () => {
    if (workspace === 'Build' && buildTab === 'house') {
      const host = details.querySelector('[data-building-panel]')?.parentNode;
      if (host) buildPanel.sync(host);
    }
    if (workspace === 'Build' && buildTab === 'game' && a.level && !details.contains(document.activeElement)) {
      const panel = details.querySelector('[data-course-panel]')?.parentNode;
      if (panel) gamePanel(a,panel);
    }
    if (workspace !== 'Scene') return;
    const input = details.querySelector('.ws-tree input');
    const filtering = input && input === document.activeElement;
    if (!filtering && details.contains(document.activeElement) && document.activeElement.matches('input,select,textarea')) return;
    const cursor = filtering && input.selectionStart;
    renderDetails();
    if (filtering) {
      const next = details.querySelector('.ws-tree input');
      next?.focus({ preventScroll: true });
      next?.setSelectionRange(cursor, cursor);
    }
  };
  a.core.on(onCore);
  syncWorkspace(); renderDetails(); updateMetrics();
  const timer = setInterval(updateMetrics, 750);

  function dispose() {
    a.play?.measure(false);
    delete a.lv.confirmOpen;
    a.editor.onSelection = null;
    dock.insertBefore(ui.el('panel'), ui.el('groups'));
    clearInterval(timer); a.core.listeners.delete(onCore); ac.abort(); releasePlayer(); if (dlgDone) dlgDone(false);
    patches.reverse().forEach(f => f()); added.forEach(n => n.remove()); brandKids.forEach(n => n.remove()); dockHead?.remove(); brand.classList.remove('ws-brand', 'ws-brand');
    const m = mode.querySelector('[data-m=explore]'); if (m) m.textContent = modeText[0] || 'Explore'; const e2 = mode.querySelector('[data-m=edit]'); if (e2) e2.textContent = modeText[1] || 'Edit';
    delete root.dataset.workspace; delete n0.workspace;
  }
  return (n0.workspace = { dispose, selectWorkspace: setWorkspace, openLauncher: () => ui.showStart(a.core.hasSave()), publishGame, get workspace() { return workspace; }, get dirty() { return dirty(); }, markClean: () => { clean = sig(); }, launch: go, confirmReplacement:okToReplace, importFile });
}
