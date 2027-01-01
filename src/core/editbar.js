// What you see of the editing tools: a bar under the scene while something is selected, the Repeat panel with outlines of what it will make, and the finder (Cmd K),
// which searches every action, every piece you can place and every object in the level.
import * as THREE from 'three';
import { pattern } from './edittools.js';
import { LEVEL_ITEMS } from './levelkit.js';
import { nameOf } from './names.js';
import { LOOKS } from './looks.js';
const I = { copy: 'M8 8h11v11H8zM5 16V5h11', drop: 'M12 3v11M7.5 10 12 14.500 16.500 10M4 20h16', repeat: 'M4 9h4v6H4zM10 9h4v6h-4zM16 9h4v6h-4z', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', unlock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 6.800-1.200', hide: 'M4 4l16 16M9.500 5.500A9 9 0 0 1 21 12a12 12 0 0 1-2.500 3.200M6 7.500A12 12 0 0 0 3 12a9.500 9.500 0 0 0 12 5.800', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', find: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4.500 4.500', go: 'M5 12h13M13 7l5 5-5 5', box: 'M12 3l8 4.500v9L12 21l-8-4.500v-9L12 3ZM4 7.500l8 4.500 8-4.500M12 12v9', plus: 'M12 5v14M5 12h14', line: 'M3 12h18M6 9v6M12 9v6M18 9v6', circle: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z', grid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z' };
const svg = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n].replace(/(\.\d)00/g, '$1')}"/></svg>`;
const el = (t, c, text) => { const e = document.createElement(t); if (c) e.className = c; if (text != null) e.textContent = text; return e; };
// how well a name answers what was typed: start of the name, start of a word, anywhere, then letters in order
export function score(q, name) { q = q.toLowerCase().trim(); const n = name.toLowerCase(); if (!q) return 1; if (n.startsWith(q)) return 100 - n.length / 100; if (n.split(/[\s.-]+/).some(w => w.startsWith(q))) return 80 - n.length / 100; if (n.includes(q)) return 60 - n.length / 100; const words = q.split(/\s+/); if (words.length > 1 && words.every(w => n.includes(w))) return 50; let i = 0; for (const c of n) if (c === q[i]) i++; return i === q.length && q.length > 2 ? 20 - n.length / 100 : 0; }

export function createEditBar(app, { root, toast, go, workspaces }) {
  const ed = app.editor, T = ed.tools, E = app.entities, bar = el('div', 'eb'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Selection'); bar.hidden = true; root.append(bar); let pop = null, ghosts = null, sig = '';
  const tool = (icon, label, key, run) => { const b = el('button', 'eb-b'); b.type = 'button'; b.innerHTML = svg(icon); b.append(el('span', '', label)); b.title = label + (key ? ' (' + key + ')' : ''); b.onclick = e => { e.stopPropagation(); run(b); }; return b; };
  function draw() {
    const ids = ed.S.sel, on = ids.length > 0 && ed.active() && ed.S.tool === 'select' && !root.classList.contains('ws-cut'), lk = on && ids.every(T.locked), s = on ? ids.join() + lk + (ids[0] && E.recs.get(ids[0])?.name) : ''; if (s === sig) return; sig = s; if (!on) { bar.hidden = true; shut(); return; } if (pop && pop.sel !== ids.join()) shut();
    bar.hidden = false; bar.textContent = ''; bar.append(el('b', '', ids.length === 1 ? nameOf(E, ids[0]) : ids.length + ' selected'));
    if (!lk) bar.append(tool('copy', 'Duplicate', '⌘D', () => T.duplicate()), tool('repeat', 'Repeat', '', b => pop ? shut() : openRepeat(b)), tool('drop', 'Drop', 'P', () => T.drop())); bar.append(tool(lk ? 'unlock' : 'lock', lk ? 'Unlock' : 'Lock', 'L', () => { T.lock(); sig = ''; draw(); })); if (!lk) bar.append(tool('hide', 'Hide', 'H', () => T.hide()), tool('bin', 'Delete', 'Delete', () => ed.remove()));
  }

  // ---------- repeat ----------
  const R = { kind: 'line', count: 5, step: [2, 0, 0], rows: 3, radius: 5, turn: 0, face: true };
  function bounds() { const b = new THREE.Box3(); for (const id of ed.S.sel) { const o = E.rt.get(id)?.object; if (o) b.expandByObject(o); } return b; }
  function shut() { if (pop) { pop.remove(); pop = null; } if (ghosts) { app.scene.remove(ghosts); ghosts.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); ghosts = null; app.bump?.(); } }
  function openRepeat() {
    shut(); const b = bounds(), sz = b.isEmpty() ? new THREE.Vector3(1, 1, 1) : b.getSize(new THREE.Vector3()), fit = v => Math.max(.5, Math.ceil((v + .2) * 2) / 2); R.step = [fit(sz.x), 0, fit(sz.z)]; R.radius = Math.max(3, Math.ceil(Math.max(sz.x, sz.z) * 2)); R.turn = 0;
    pop = el('section', 'eb-pop'); pop.sel = ed.S.sel.join(); pop.setAttribute('aria-label', 'Repeat'); root.append(pop); form(); pop.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') shut(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') make(); };
  }
  const opts = () => ({ ...R, step: R.kind === 'line' ? [R.step[0], R.step[1], R.step[2]] : R.step });
  function make() { const o = opts(); shut(); const ids = T.repeat(o); if (ids) toast(ids.length + (ids.length === 1 ? ' copy made' : ' copies made')); }
  function form() {
    pop.textContent = ''; const seg = el('div', 'eb-seg'); for (const [k, n] of [['line', 'Line'], ['circle', 'Circle'], ['grid', 'Grid']]) { const x = el('button', ''); x.type = 'button'; x.innerHTML = svg(k, 16); x.append(n); x.setAttribute('aria-pressed', R.kind === k); x.onclick = () => { if (k === 'line' && R.kind !== 'line') R.step[2] = 0; if (k === 'grid' && !R.step[2]) R.step[2] = R.step[0] || 2; R.kind = k; form(); }; seg.append(x); } pop.append(seg); if (R.kind === 'line' && !pop.once) { pop.once = true; R.step[2] = 0; }
    const row = (label, get, set, min, max, step) => { const w = el('label', 'eb-row'), r = el('input'), n = el('input'); w.append(el('span', '', label)); r.type = 'range'; n.type = 'number'; for (const i of [r, n]) { i.min = min; i.max = max; i.step = step; i.value = get(); i.setAttribute('aria-label', label); i.oninput = () => { const v = +i.value; if (!Number.isFinite(v)) return; set(v); (i === r ? n : r).value = v; show(); }; } w.append(r, n); pop.append(w); };
    row(R.kind === 'grid' ? 'Across' : 'How many', () => R.count, v => { R.count = v; }, 2, 50, 1);
    if (R.kind === 'grid') row('Deep', () => R.rows, v => { R.rows = v; }, 1, 50, 1);
    if (R.kind === 'circle') row('Radius (m)', () => R.radius, v => { R.radius = v; }, .5, 60, .5);
    else { row('Sideways (m)', () => R.step[0], v => { R.step[0] = v; }, -20, 20, .25); if (R.kind === 'line') row('Up (m)', () => R.step[1], v => { R.step[1] = v; }, -5, 5, .05); row('Forward (m)', () => R.step[2], v => { R.step[2] = v; }, -20, 20, .25); }
    if (R.kind === 'line') row('Turn each (°)', () => R.turn, v => { R.turn = v; }, -90, 90, 1);
    const f = el('div', 'eb-foot'), c = el('button', '', 'Cancel'), ok = el('button', 'ws-primary', 'Make copies'); c.type = ok.type = 'button'; c.onclick = shut; ok.onclick = make; f.append(c, ok); pop.append(f); show();
  }
  function show() {   // outlines of the copies, all drawn as one set of lines
    if (ghosts) { app.scene.remove(ghosts); ghosts.geometry.dispose(); ghosts.material.dispose(); } const b = bounds(); if (b.isEmpty()) return; const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), base = new THREE.EdgesGeometry(new THREE.BoxGeometry(s.x, s.y, s.z)).attributes.position, pts = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), at = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    for (const p of pattern(opts())) { m.compose(at.set(c.x + p.at[0], c.y + p.at[1], c.z + p.at[2]), q.setFromAxisAngle(up, p.yaw), one); for (let i = 0; i < base.count; i++) { v.fromBufferAttribute(base, i).applyMatrix4(m); pts.push(v.x, v.y, v.z); } }
    ghosts = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: 0x7cc8ff, transparent: true, opacity: .9, depthTest: false })); ghosts.renderOrder = 58; ghosts.frustumCulled = false; ghosts.name = 'repeat-preview'; app.scene.add(ghosts); app.bump?.();
  }

  // ---------- the finder ----------
  let find = null; const closeFind = () => { if (!find) return; const f = find; find = null; f.remove(); f.back?.focus?.({ preventScroll: true }); };
  function entries() {
    const sel = ed.S.sel.length, act = (name, icon, key, run) => ({ name, icon, key, kind: 'Action', run }), out = [];
    if (sel) out.push(act('Duplicate', 'copy', '⌘D', () => T.duplicate()), act('Repeat in a line, circle or grid', 'repeat', '', () => { draw(); openRepeat(); }), act('Drop to ground', 'drop', 'P', () => T.drop()), act('Lock or unlock', 'lock', 'L', () => T.lock()), act('Hide while editing', 'hide', 'H', () => T.hide()), act('Look at selection', 'find', 'F', () => ed.focus()), act('Copy', 'copy', '⌘C', () => T.copy()), act('Delete', 'bin', 'Delete', () => ed.remove()));
    out.push(act('Play', 'go', '', () => app.core.exec({ cmd: 'level.play' })), act('Undo', 'go', '⌘Z', () => app.undo()), act('Redo', 'go', '⇧⌘Z', () => app.redo()), act('Paste', 'copy', '⌘V', () => { T.at = null; T.paste(); }), act('Select everything', 'box', '⌘A', () => ed.select([...E.recs.values()].filter(r => !r.parent && !T.locked(r.id)).map(r => r.id)))); if (T.hidden.size) out.push(act('Show hidden objects', 'hide', '⇧H', () => T.showAll()));
    for (const [id, name] of workspaces) out.push({ name: 'Open ' + name, icon: 'go', kind: 'Workspace', run: () => go(id) });
    if (app.level) for (const [id, L] of Object.entries(LOOKS)) out.push({ name: L.name + ' look', icon: 'go', kind: 'Look', run: () => { const r = app.core.exec({ cmd: 'environment.look', look: id }); app.ui.updHist(); app.ui.render(); return r; } });
    else for (const [h, n] of [[7, 'Morning light'], [12, 'Midday light'], [18, 'Evening light'], [22, 'Night']]) out.push({ name: n, icon: 'go', kind: 'Look', run: () => { app.core.exec({ cmd: 'environment.set', time: h }); app.ui.updHist(); } });
    const place = it => () => { go('Build'); ed.setPending(it); toast('Click where it should go. Escape stops.'); };
    if (app.level) for (const [prefab, name, cat, params] of LEVEL_ITEMS) out.push({ name, icon: 'plus', kind: 'Place', place: place({ key: 'l:' + prefab + ':' + name, prefab, params, name, cat }) });
    for (const a of app.assets.query({ limit: 1000 })) out.push({ name: a.name || a.id, icon: 'plus', kind: 'Place', place: place({ key: 'a:' + a.id, asset: a.id, name: a.name }) });
    for (const r of E.recs.values()) if (!r.parent) out.push({ name: nameOf(E, r.id), icon: 'box', kind: 'In this level', run: () => { go('Scene'); ed.select([r.id]); ed.focus(); } }); return out;
  }
  function openFind() {
    if (find) return closeFind(); find = el('div', 'fd'); find.back = document.activeElement; const box = el('section', 'fd-box'), inp = el('input', ''), list = el('div', 'fd-list'), all = entries(); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Find anything'); inp.type = 'text'; inp.placeholder = 'Find an action, a piece to place or an object'; inp.setAttribute('aria-label', 'Find anything'); inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'true'); inp.setAttribute('aria-controls', 'fd-list'); list.id = 'fd-list'; list.setAttribute('role', 'listbox'); box.append(inp, list); find.append(box); root.append(find); let hits = [], at = 0;
    const fill = () => { const q = inp.value; hits = all.map(x => ({ x, s: score(q, x.name) + ({ Action: .5, Workspace: .3, 'In this level': .4 }[x.kind] || 0) * (score(q, x.name) ? 1 : 0) - (x.name === 'Delete' && q.trim().length < 3 ? 30 : 0) })).filter(h => h.s > 0 && (q || h.x.kind === 'Action' || h.x.kind === 'Workspace')).sort((a, b) => b.s - a.s).slice(0, 40).map(h => h.x); at = 0; list.textContent = ''; if (!hits.length) list.append(el('p', '', 'Nothing matches.')); hits.forEach((x, i) => { const b = el('button', 'fd-i'); b.type = 'button'; b.tabIndex = -1; b.id = 'fd-' + i; b.setAttribute('role', 'option'); b.innerHTML = svg(x.icon); b.append(el('span', '', x.name), el('small', '', x.key || x.kind)); b.onclick = () => use(x); b.onpointermove = () => { if (at !== i) { at = i; mark(); } }; list.append(b); }); mark(); };
    const mark = () => { [...list.querySelectorAll('.fd-i')].forEach((b, i) => { b.setAttribute('aria-selected', i === at); if (i === at) b.scrollIntoView({ block: 'nearest' }); }); inp.setAttribute('aria-activedescendant', hits.length ? 'fd-' + at : ''); }, use = x => { closeFind(); const r = (x.run || x.place)(); if (r && r.ok === false && r.msg) toast(r.msg); };
    inp.oninput = fill; find.onpointerdown = e => { if (e.target === find) closeFind(); }; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); closeFind(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); } else if (e.key === 'Enter') { e.preventDefault(); if (hits[at]) use(hits[at]); } else if (e.key === 'Tab') e.preventDefault(); }; fill(); inp.focus();
  }
  const keys = e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && app.mode === 'edit' && !app.geo?.active && !app.ui.modalOpen()) { e.preventDefault(); e.stopImmediatePropagation(); openFind(); } }; addEventListener('keydown', keys, true);
  return { draw, openFind, closeFind, openRepeat, shut, get finding() { return !!find; }, R };
}
