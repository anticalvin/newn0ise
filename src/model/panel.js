// The Model panel: a script editor with live evaluation, plain-language errors, undo, presets, a small lint report and export.
// One component for the 3D page and for Core. The host decides what "place" and "preview" mean.
//   createModelPanel(host, {THREE, el, btn, sec, toast, place(result, script, editing), preview(group|null), getEditing(), save?(name, bytes, mime)})
import { evaluate } from './eval.js';
import { formatReport } from './lint.js';
import { toGLB, toSTL, toOBJ } from './export.js';
import { EXAMPLES } from './examples.js';
import { buildGroup } from './three.js';
import { SHAPES, ACTIONS, MATERIALS, partsIn, addShape, addStep } from './quick.js';
import { LOOKS } from './surfaces.js';
import { makeBundle, readBundle, evaluateMeshes } from './p5bridge.js';
import { createScriptInspector } from './inspect-panel.js';
import { createRecipePanel } from './recipe-panel.js';
import { rewriteRecipeParameters } from './recipe-parameters.js';

const CSS = `
.mk-q{display:flex;flex-direction:column;gap:8px}.mk-q select,.mk-q input{width:100%;min-height:44px;box-sizing:border-box;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.14));background:rgba(0,0,0,.28);color:var(--ink,#eee);padding:0 12px;font:inherit;font-size:16px}
.mk-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:14px;background:rgba(255,255,255,.07)}.mk-tabs button{min-height:44px;border:0;border-radius:11px;background:none;color:var(--mute,#aaa);font:600 13px/1 inherit;font-family:inherit;cursor:pointer}.mk-tabs button[aria-pressed=true]{background:rgba(255,255,255,.18);color:var(--ink,#fff)}
.mk-pick{display:flex;flex-wrap:wrap;gap:6px;max-height:236px;overflow-y:auto;overscroll-behavior:contain}.mk-pick button{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid var(--line,rgba(255,255,255,.14));border-radius:12px;background:rgba(255,255,255,.05);color:var(--ink,#eee);font:500 13px/1 inherit;font-family:inherit;cursor:pointer}.mk-pick button:active{background:rgba(255,255,255,.2)}.mk-pick i{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px #ffffff30}
.mk{display:flex;flex-direction:column;gap:10px}
.mk-ed{position:relative;display:flex;border:1px solid var(--line,rgba(255,255,255,.14));border-radius:12px;background:rgba(0,0,0,.28);overflow:hidden;min-height:180px;max-height:46dvh}
.mk-gut{flex:none;min-width:34px;padding:10px 6px 10px 8px;text-align:right;font:12px/1.55 var(--f-mono,ui-monospace,Menlo,monospace);color:var(--mute,#8a8a85);white-space:pre;overflow:hidden;user-select:none;border-right:1px solid var(--line,rgba(255,255,255,.1))}
.mk-gut b{font-weight:400;color:#ff7a6a}
.mk-ta{flex:1;min-width:0;resize:none;border:0;outline:0;background:transparent;color:var(--ink,#eee);padding:10px;font:12px/1.55 var(--f-mono,ui-monospace,Menlo,monospace);white-space:pre;overflow:auto;tab-size:2}
.mk-ta:focus-visible{outline:2px solid var(--accent,#9bd);outline-offset:-2px}
.mk-name{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--mute,#8a8a85)}
.mk-name input{flex:1;min-width:0;min-height:44px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.14));background:rgba(0,0,0,.28);color:var(--ink,#eee);padding:0 12px;font:inherit;font-size:13px}
.mk-thumb{width:100%;height:auto;aspect-ratio:16/9;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid var(--line,rgba(255,255,255,.14));touch-action:none;cursor:grab}
.mk-st{font-size:12px;line-height:1.4;min-height:18px;color:var(--mute,#8a8a85)}
.mk-st.bad{color:#ff8a7a}
.mk-errs{display:flex;flex-direction:column;gap:6px}
.mk-err{all:unset;box-sizing:border-box;display:block;cursor:pointer;min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid rgba(255,138,122,.45);background:rgba(255,100,80,.08);color:var(--ink,#eee);font-size:12.5px;line-height:1.4}
.mk-err:focus-visible{outline:2px solid var(--accent,#9bd)}
.mk-err small{display:block;color:var(--mute,#9a9a95);margin-top:2px}
.mk-rep{font:11.5px/1.5 var(--f-mono,ui-monospace,Menlo,monospace);color:var(--mute,#9a9a95);white-space:pre-wrap;margin:0}
.mk-rep .w{color:#e8c46a}.mk-rep .e{color:#ff8a7a}
.mk-row{display:flex;gap:6px;flex-wrap:wrap}
.mk-row .btn,.mk-row .chip{min-height:44px}
.mk-meshes{display:flex;flex-wrap:wrap;gap:6px}.mk-meshes .btn{min-height:44px}.mk-note{font-size:12px;line-height:1.4;color:var(--mute,#8a8a85);margin:0}
.mk-row .ws-detail-action{width:auto;flex:1 1 40%;min-height:44px;margin:0}
.mk select.ws-pick{width:100%}
.mk select{min-height:44px}
@media (prefers-reduced-motion:no-preference){.mk-st{transition:color .2s}}
`;
const dl = (name, bytes, mime) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([bytes], { type: mime })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function createModelPanel(host, h) {
  const { THREE, el, btn, sec, toast = () => {} } = h;
  if (!document.getElementById('mk-css')) { const s = document.createElement('style'); s.id = 'mk-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = el('div', 'mk'); host.appendChild(root);
  const S = { src: h.initial != null ? h.initial : EXAMPLES[2].script, result: null, hist: [], at: -1, timer: 0, name: h.name || 'Model', example: null, meshes: h.meshes || {} };

  const top = sec(root, 'Model', 'write it, see it');
  const pick = document.createElement('select'); pick.className = 'btn'; pick.setAttribute('aria-label', 'Example'); pick.add(new Option('Examples & model families…', ''));
  const groups = new Map();
  for (const e of EXAMPLES) {
    const label = e.variantFamily || 'Worked examples';
    if (!groups.has(label)) { const group = document.createElement('optgroup'); group.label = label; groups.set(label, group); pick.appendChild(group); }
    const option = new Option(e.title, e.id); option.title = e.about; groups.get(label).appendChild(option);
  }
  pick.addEventListener('change', () => { const e = EXAMPLES.find(x => x.id === pick.value); if (e) { S.name = nameIn.value = e.title; S.example = e; setSrc(e.script, true); run(); } pick.value = ''; });
  const bar = el('div', 'mk-row'); bar.append(pick); top.appendChild(bar);

  const nameRow = el('label', 'mk-name'); nameRow.innerHTML = '<span>Name</span>'; const nameIn = document.createElement('input'); nameIn.type = 'text'; nameIn.maxLength = 40; nameIn.value = S.name; nameIn.setAttribute('aria-label', 'Model name'); nameIn.addEventListener('input', () => { S.name = nameIn.value; }); nameIn.addEventListener('keydown', e => e.stopPropagation()); nameRow.appendChild(nameIn); top.appendChild(nameRow);
  let thumb = null, view = { yaw: 0.6, pitch: 0.45 };
  if (h.thumb) {
    thumb = document.createElement('canvas'); thumb.className = 'mk-thumb'; thumb.width = 640; thumb.height = 360; thumb.setAttribute('role', 'img'); thumb.setAttribute('aria-label', 'Preview of the model. Drag to turn it.'); top.appendChild(thumb);
    let drag = null; thumb.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, view.yaw, view.pitch]; thumb.setPointerCapture(e.pointerId); });
    thumb.addEventListener('pointermove', e => { if (!drag) return; view.yaw = drag[2] + (e.clientX - drag[0]) * 0.01; view.pitch = Math.max(-1.4, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * 0.01)); drawThumb(); });
    thumb.addEventListener('pointerup', () => { drag = null; }); thumb.addEventListener('pointercancel', () => { drag = null; });
  }
  const ed = el('div', 'mk-ed'), gut = el('div', 'mk-gut'), ta = document.createElement('textarea');
  ta.className = 'mk-ta'; ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off'); ta.setAttribute('aria-label', 'Model script'); ta.value = S.src;
  ed.append(gut, ta); top.appendChild(ed);
  const status = el('div', 'mk-st'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); top.appendChild(status);
  const errs = el('div', 'mk-errs'); top.appendChild(errs);

  const acts = el('div', 'mk-row');
  const bRun = btn('Build', '', () => run()), bUndo = btn('Undo', '', () => stepHist(-1)), bRedo = btn('Redo', '', () => stepHist(1));
  const bPlace = btn(h.placeLabel || 'Add to scene', 'pri', () => placeNow(false)), bUpd = btn('Update selected', '', () => placeNow(true));
  bUpd.hidden = true; acts.append(bRun, bUndo, bRedo, bPlace, bUpd); top.appendChild(acts);

  /* tap to build: the buttons write the script, so the same model can be finished by hand or by an agent */
  const qk = el('div', 'mk-q'), tabs = el('div', 'mk-tabs'), who = document.createElement('select'), look = document.createElement('input'), chips = el('div', 'mk-pick'); let mode = 'Add', target = ''; who.setAttribute('aria-label', 'Part to change'); look.type = 'search'; look.placeholder = 'Search materials'; look.setAttribute('aria-label', 'Search materials');
  const longest = name => { const r = S.result; if (!r || !r.ok || !r.parts.length) return 1; const l = name ? r.parts.filter(p => p.name === name) : r.parts; let m = 0; for (let k = 0; k < 3; k++) m = Math.max(m, Math.max(...l.map(p => p.bbox.max[k])) - Math.min(...l.map(p => p.bbox.min[k]))); return m || 1; };
  const tryEdit = (src, what) => { const was = S.src; if (src == null) { toast('Pick a part that is written on its own line.', 3200); return false; } setSrc(src, false); const r = run(); if (!r.ok) { const e = r.errors[0]; setSrc(was, false); run(); toast(what + ' does not fit here. ' + (e.message || ''), 5000); return false; } pushHist(); drawQuick(); return true; };
  function drawQuick() {
    const names = S.result && S.result.ok ? partsIn(S.src, S.result.parts.map(p => p.name)) : []; if (!names.includes(target)) target = names[names.length - 1] || ''; who.replaceChildren(...names.map(v => new Option(v, v, false, v === target))); who.hidden = mode === 'Add' || !names.length; look.hidden = mode !== 'Material'; [...tabs.children].forEach(b => b.setAttribute('aria-pressed', b.textContent === mode));
    const b = (label, fn, dot) => { const q = el('button'); q.type = 'button'; if (dot) { const i = document.createElement('i'); i.style.background = dot; q.append(i); } q.append(label); q.addEventListener('click', fn); return q; };
    if (mode !== 'Add' && !names.length) { chips.replaceChildren(el('div', 'note', 'Add a shape first.')); return; }
    if (mode === 'Add') chips.replaceChildren(...Object.keys(SHAPES).map(k => b(k, () => { const r = addShape(S.src, k, longest() * (S.src.trim() ? 0.5 : 1)); target = r.name; if (tryEdit(r.src, k)) toast(k + ' added.', 1400); })));
    else if (mode === 'Change') chips.replaceChildren(...Object.keys(ACTIONS).map(k => b(k, () => tryEdit(addStep(S.src, target, ACTIONS[k](longest(target))), k))));
    else { const w = look.value.trim().toLowerCase(); chips.replaceChildren(...MATERIALS.filter(k => !w || (k + ' ' + LOOKS[k][0]).toLowerCase().includes(w)).map(k => b(k[0].toUpperCase() + k.slice(1), () => tryEdit(addStep(S.src, target, `mat("${k}")`), k), LOOKS[k][1]))); }
  }
  for (const t of ['Add', 'Change', 'Material']) { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { mode = t; drawQuick(); }); tabs.append(b); } who.addEventListener('change', () => { target = who.value; }); look.addEventListener('input', drawQuick); look.addEventListener('keydown', e => e.stopPropagation());
  qk.append(tabs, who, look, chips); top.appendChild(qk);

  const parameters = h.inspect ? createRecipePanel(root, { el, btn, apply: applyParameters }) : null;
  const inspect = h.inspect ? createScriptInspector(root, { el, btn, toast }) : null;
  const comparison = h.createComparisonPanel ? h.createComparisonPanel(root, { el, btn, toast, name: () => S.name }) : null;
  function applyParameters(expected, values) {
    if (expected !== S.src || !S.result?.ok) return { ok: false, errors: [{ message: 'The script changed. Build it again before editing values.' }] };
    const edit = rewriteRecipeParameters(expected, values);
    if (!edit.ok || edit.source === expected) return edit;
    // Evaluate before committing text, history, or preview. A legitimate numeric
    // range can still lead to an impossible combination (e.g. a zero divisor).
    let candidate;
    try { candidate = evaluate(edit.source, { meshes: S.meshes }); }
    catch (e) { return { ok: false, errors: [{ message: e.message || String(e) }] }; }
    if (!candidate.ok) return candidate;
    // Capture the current typed source too, even if Build was pressed before its debounce.
    pushHist(); setSrc(edit.source, true); run(candidate);
    return edit;
  }
  const rep = sec(root, 'Checks', 'size, solid, walls, fit'), pre = document.createElement('pre'); pre.className = 'mk-rep'; rep.appendChild(pre);
  const ex = sec(root, 'Export'), exr = el('div', 'mk-row');
  const save = h.save || dl;
  const fileName = () => (S.name || 'model').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'model';
  const need = fn => () => { if (!S.result || !S.result.ok || !S.result.parts.length) { toast('Fix the script first, then export.'); return; } try { fn(); } catch (e) { toast('Export failed: ' + (e.message || e), 5000); } };
  exr.append(
    btn('GLB', '', need(() => save(fileName() + '.glb', toGLB(S.result), 'model/gltf-binary'))),
    btn('STL', '', need(() => save(fileName() + '.stl', toSTL(S.result), 'model/stl'))),
    btn('OBJ', '', need(() => { const o = toOBJ(S.result); save(fileName() + '.obj', o.obj, 'text/plain'); if (o.mtl) save(fileName() + '.mtl', o.mtl, 'text/plain'); })),
    btn('Copy script', '', async () => { try { await navigator.clipboard.writeText(S.src); toast('Script copied.'); } catch (e) { toast('Could not copy. Select the text and copy it.'); } }));
  ex.appendChild(exr);
  // meshes made elsewhere (a p5 sketch in Lab, an imported bundle): mesh("name") in the script reads them
  const ms = sec(root, 'Meshes', 'from a p5 sketch'), mrow = el('div', 'mk-meshes'), mnote = el('p', 'mk-note'); ms.append(mnote, mrow);
  const meshCount = () => Object.keys(S.meshes).length;
  function drawMeshes() {
    mrow.innerHTML = ''; const names = Object.keys(S.meshes);
    mnote.textContent = names.length ? 'Tap a mesh to add mesh("name") to your script. They save with the object.' : 'In Lab, call publishMesh("name", geometry) in a p5 sketch and press Create in 3D. Or import a bundle.';
    for (const n of names) mrow.appendChild(btn(`${n} · ${(S.meshes[n].indices.length / 3).toLocaleString()} tris`, '', () => { const a = ta.selectionStart; ta.focus(); ta.setRangeText(`mesh("${n}")`, a, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }));
    if (names.length) mrow.appendChild(btn('Remove all', '', () => { S.meshes = {}; drawMeshes(); run(); h.onChange && h.onChange(S.src); }));
    if (h.pullLabMesh) mrow.appendChild(btn('Get from Lab', '', async () => { const m = await h.pullLabMesh(); if (!m) { toast('Nothing from Lab yet. Press Create in 3D in the Lab page.', 3600); return; } api.addMeshes(m.meshes); toast('Got ' + Object.keys(m.meshes).length + ' mesh(es) from Lab.'); }));
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,.pipe,.txt,application/json,text/plain'; f.hidden = true; f.setAttribute('aria-label', 'Import a model file');
    f.addEventListener('change', async () => { const file = f.files && f.files[0]; f.value = ''; if (!file) return; if (file.size > 24e6) { toast('That file is too big to import.'); return; } try { api.importText(await file.text(), file.name); } catch (e) { toast('Could not read that file: ' + (e.message || e), 4200); } });
    mrow.append(btn('Import file', '', () => f.click()), f);
  }
  exr.append(btn('Bundle', '', need(() => save(fileName() + '.n0model.json', JSON.stringify(makeBundle({ name: S.name, script: S.src, meshes: meshCount() ? S.meshes : undefined })) + '\n', 'application/json'))));

  function drawThumb() {
    if (!thumb) return; const c = thumb.getContext('2d'), W = thumb.width, H = thumb.height; c.clearRect(0, 0, W, H);
    const r = S.result; if (!r || !r.ok || !r.parts.length) return;
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of r.parts) for (let i = 0; i < p.mesh.pos.length; i += 3) for (let k = 0; k < 3; k++) { const v = p.mesh.pos[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const cen = lo.map((v, k) => (v + hi[k]) / 2), rad = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 || 1, sc = Math.min(W, H) * 0.46 / rad;
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), tris = [];
    const L = [0.4, 0.8, 0.45], ll = Math.hypot(...L);
    for (const p of r.parts) { const q = p.mesh.pos, ix = p.mesh.idx, mt = p.mesh.mat;
      for (let t = 0; t < ix.length; t += 3) {
        const P = [0, 1, 2].map(j => { const o = ix[t + j] * 3, x = q[o] - cen[0], y = q[o + 1] - cen[1], z = q[o + 2] - cen[2], x1 = x * cy - z * sy, z1 = x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; return [x1, y2, z2]; });
        const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        if (nz > 0) continue;   // facing away (camera looks down +z in this frame)
        const lit = 0.35 + 0.65 * Math.max(0, -(nx * L[0] + ny * L[1] + nz * L[2] * -1) / ll), m = r.materials[mt ? mt[t / 3] : 0] || r.materials[0];
        tris.push([(P[0][2] + P[1][2] + P[2][2]) / 3, P, lit, m]);
      } }
    tris.sort((a, b) => b[0] - a[0]);
    for (const [, P, lit, m] of tris) { const col = (m && m.color || [0.7, 0.7, 0.7]).map(v => Math.round(Math.min(255, Math.pow(v, 1 / 2.2) * 255 * lit))); c.fillStyle = c.strokeStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.beginPath(); c.moveTo(W / 2 + P[0][0] * sc, H / 2 - P[0][1] * sc); c.lineTo(W / 2 + P[1][0] * sc, H / 2 - P[1][1] * sc); c.lineTo(W / 2 + P[2][0] * sc, H / 2 - P[2][1] * sc); c.closePath(); c.fill(); c.lineWidth = 0.6; c.stroke(); }
  }
  function gutter(errLine) { const n = S.src.split('\n').length; let t = ''; for (let i = 1; i <= n; i++) t += (i === errLine ? '<b>' + i + '</b>' : i) + '\n'; gut.innerHTML = t; gut.scrollTop = ta.scrollTop; }
  function setSrc(src, push) { if(comparison)comparison.setResult(null); if(parameters)parameters.setSource(null); if(inspect)inspect.setResult(null); S.src = src; ta.value = src; if (push) pushHist(); gutter(0); h.onChange && h.onChange(src); }
  function pushHist() { if (S.hist[S.at] === S.src) return; S.hist = S.hist.slice(0, S.at + 1); S.hist.push(S.src); if (S.hist.length > 200) S.hist.shift(); S.at = S.hist.length - 1; btns(); }
  function stepHist(d) { const i = S.at + d; if (i < 0 || i >= S.hist.length) return; S.at = i; S.src = S.hist[i]; ta.value = S.src; gutter(0); h.onChange && h.onChange(S.src); run(); btns(); }
  function btns() { bUndo.disabled = S.at <= 0; bRedo.disabled = S.at >= S.hist.length - 1; }

  function run(prebuilt = null) {
    clearTimeout(S.timer); const t = performance.now();
    let r; try { r = prebuilt || evaluate(S.src, { meshes: S.meshes }); } catch (e) { r = { ok: false, parts: [], errors: [{ line: 1, col: 1, message: 'Something went wrong: ' + (e.message || e), hint: '' }], warnings: [], report: null }; }
    S.result = r; if(comparison)comparison.setResult(r); if(parameters)parameters.setSource(r.ok ? S.src : null); if(inspect)inspect.setResult(r); errs.innerHTML = ''; upd();
    if (!r.ok) {
      const e0 = r.errors[0]; gutter(e0 && e0.line); status.className = 'mk-st bad'; status.textContent = r.errors.length === 1 ? 'One problem. The last good model stays on screen.' : r.errors.length + ' problems. The last good model stays on screen.';
      for (const e of r.errors.slice(0, 4)) { const b = el('button', 'mk-err'); b.innerHTML = `<b>Line ${e.line}</b>: ${esc(e.message)}${e.hint ? '<small>' + esc(e.hint) + '</small>' : ''}`; b.addEventListener('click', () => jump(e.line, e.col)); errs.appendChild(b); }
      pre.textContent = ''; bPlace.disabled = true; return r;
    }
    gutter(0); bPlace.disabled = !r.parts.length; status.className = 'mk-st'; drawQuick();
    const tris = r.parts.reduce((s, p) => s + p.mesh.idx.length / 3, 0);
    status.textContent = `${r.parts.length} part${r.parts.length === 1 ? '' : 's'}${r.assemblies && r.assemblies.length ? ' in ' + r.assemblies.length + ' assembl' + (r.assemblies.length === 1 ? 'y' : 'ies') : ''} · ${tris.toLocaleString()} triangles · ${Math.round(performance.now() - t)} ms`;
    const lines = r.report ? formatReport(r.report) : [];
    pre.innerHTML = lines.length ? lines.map(l => { const c = /^problem/i.test(l) ? 'e' : /^(check|note)/i.test(l) ? 'w' : ''; return c ? `<span class="${c}">${esc(l)}</span>` : esc(l); }).join('\n') : 'Nothing to check yet.';
    for (const w of r.warnings || []) if (w.level !== 'info' && !lines.some(l => l.includes(w.message))) pre.innerHTML += `\n<span class="w">${esc(w.message)}</span>`;
    drawThumb();
    try { h.preview && h.preview(buildGroup(THREE, r, { name: S.name })); } catch (e) { console.warn(e); }
    return r;
  }
  function jump(line, col) { const ls = S.src.split('\n'); let p = 0; for (let i = 0; i < line - 1; i++) p += ls[i].length + 1; ta.focus(); ta.setSelectionRange(p + Math.max(0, (col || 1) - 1), p + (ls[line - 1] || '').length); }
  function placeNow(update) { const r = S.result && S.result.ok ? S.result : run(); if (!r || !r.ok || !r.parts.length) { toast('Fix the script first.'); return; } h.place(r, S.src, update && h.getEditing ? h.getEditing() : null, S.name, S.meshes); }
  function upd() { bUpd.hidden = !(h.getEditing && h.getEditing()); }
  function sync() { const e = h.getEditing && h.getEditing(); upd(); if (e && e.id !== S.loaded && e.script != null) { S.loaded = e.id; S.name = nameIn.value = e.name || S.name; S.meshes = e.meshes || {}; drawMeshes(); setSrc(e.script, true); run(); } }

  ta.addEventListener('input', () => { if(comparison)comparison.setResult(null); if(parameters)parameters.setSource(null); if(inspect)inspect.setResult(null); S.src = ta.value; gutter(0); clearTimeout(S.timer); S.timer = setTimeout(() => { pushHist(); h.onChange && h.onChange(S.src); run(); }, 500); });
  ta.addEventListener('scroll', () => { gut.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart, b = ta.selectionEnd; ta.setRangeText('  ', a, b, 'end'); ta.dispatchEvent(new Event('input')); }
    else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); pushHist(); run(); }
  });
  ta.addEventListener('keyup', e => e.stopPropagation());
  pushHist(); gutter(0); drawMeshes(); drawQuick();

  const api = {
    root, run() { return run(); }, get src() { return S.src; }, get result() { return S.result; }, get inspector() { return inspect; }, get comparison() { return comparison; }, get name() { return S.name; },
    setSource(src, name) { if (name) { S.name = name; nameIn.value = name; } setSrc(src, true); run(); },
    place() { placeNow(false); },
    reloadSource() { S.loaded = null; sync(); },   // the selected object's script changed from outside (a panel rewrote it): show the new text so a later Update cannot put the old one back
    get meshes() { return S.meshes; },
    setMeshes(m) { S.meshes = m || {}; drawMeshes(); },
    addMeshes(m) { S.meshes = { ...S.meshes, ...m }; drawMeshes(); if (!/mesh\(/.test(S.src)) { const r = evaluateMeshes(m); setSrc(S.src.trim() ? S.src.replace(/\s*$/, '\n') + r.script.split('\n').slice(1).join('\n') : r.script, true); } run(); },
    importText(text, fname = '') {   // a bundle (.json) or plain script text
      if (/^\s*\{/.test(text)) { const b = readBundle(text); if (!b.ok) { toast(b.reason, 4200); return false; } S.meshes = b.meshes || {}; S.name = nameIn.value = b.name; drawMeshes(); setSrc(b.script, true); run(); toast('Imported ' + b.name + '.'); return true; }
      S.name = nameIn.value = (fname.replace(/\.[^.]*$/, '') || S.name).slice(0, 40); setSrc(text.slice(0, 400000), true); run(); return true;
    },
    show() { sync(); if (!S.result) run(); else if (h.preview) { try { h.preview(buildGroup(THREE, S.result, { name: S.name })); } catch (e) {} } },
  };
  return api;
}
