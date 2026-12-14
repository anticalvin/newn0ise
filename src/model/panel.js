// The Model panel: a script editor with live evaluation, plain-language errors, undo, presets, a small lint report and export.
// One component for the 3D page and for Core. The host decides what "place" and "preview" mean.
//   createModelPanel(host, {THREE, el, btn, sec, toast, place(result, script, editing), preview(group|null), getEditing(), save?(name, bytes, mime)})
import { evaluate } from './eval.js';
import { formatReport } from './lint.js';
import { toGLB, toSTL, toOBJ } from './export.js';
import { EXAMPLES } from './examples.js';
import { buildGroup } from './three.js';

const CSS = `
.mk{display:flex;flex-direction:column;gap:10px}
.mk-ed{position:relative;display:flex;border:1px solid var(--line,rgba(255,255,255,.14));border-radius:12px;background:rgba(0,0,0,.28);overflow:hidden;min-height:180px;max-height:46dvh}
.mk-gut{flex:none;min-width:34px;padding:10px 6px 10px 8px;text-align:right;font:12px/1.55 var(--f-mono,ui-monospace,Menlo,monospace);color:var(--mute,#8a8a85);white-space:pre;overflow:hidden;user-select:none;border-right:1px solid var(--line,rgba(255,255,255,.1))}
.mk-gut b{font-weight:400;color:#ff7a6a}
.mk-ta{flex:1;min-width:0;resize:none;border:0;outline:0;background:transparent;color:var(--ink,#eee);padding:10px;font:12px/1.55 var(--f-mono,ui-monospace,Menlo,monospace);white-space:pre;overflow:auto;tab-size:2}
.mk-ta:focus-visible{outline:2px solid var(--accent,#9bd);outline-offset:-2px}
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
.mk select{min-height:44px}
@media (prefers-reduced-motion:no-preference){.mk-st{transition:color .2s}}
`;
const dl = (name, bytes, mime) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([bytes], { type: mime })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function createModelPanel(host, h) {
  const { THREE, el, btn, sec, toast = () => {} } = h;
  if (!document.getElementById('mk-css')) { const s = document.createElement('style'); s.id = 'mk-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = el('div', 'mk'); host.appendChild(root);
  const S = { src: h.initial != null ? h.initial : EXAMPLES[2].script, result: null, hist: [], at: -1, timer: 0, name: h.name || 'Model', example: null };

  const top = sec(root, 'Model', 'write it, see it');
  const pick = document.createElement('select'); pick.className = 'btn'; pick.setAttribute('aria-label', 'Example'); pick.innerHTML = '<option value="">Examples…</option>' + EXAMPLES.map(e => `<option value="${e.id}">${esc(e.title)}</option>`).join('');
  pick.addEventListener('change', () => { const e = EXAMPLES.find(x => x.id === pick.value); if (e) { S.name = e.title; S.example = e; setSrc(e.script, true); run(); } pick.value = ''; });
  const bar = el('div', 'mk-row'); bar.append(pick); top.appendChild(bar);

  const ed = el('div', 'mk-ed'), gut = el('div', 'mk-gut'), ta = document.createElement('textarea');
  ta.className = 'mk-ta'; ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off'); ta.setAttribute('aria-label', 'Model script'); ta.value = S.src;
  ed.append(gut, ta); top.appendChild(ed);
  const status = el('div', 'mk-st'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); top.appendChild(status);
  const errs = el('div', 'mk-errs'); top.appendChild(errs);

  const acts = el('div', 'mk-row');
  const bRun = btn('Build', '', () => run()), bUndo = btn('Undo', '', () => stepHist(-1)), bRedo = btn('Redo', '', () => stepHist(1));
  const bPlace = btn(h.placeLabel || 'Add to scene', 'pri', () => placeNow(false)), bUpd = btn('Update selected', '', () => placeNow(true));
  bUpd.hidden = true; acts.append(bRun, bUndo, bRedo, bPlace, bUpd); top.appendChild(acts);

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

  function gutter(errLine) { const n = S.src.split('\n').length; let t = ''; for (let i = 1; i <= n; i++) t += (i === errLine ? '<b>' + i + '</b>' : i) + '\n'; gut.innerHTML = t; gut.scrollTop = ta.scrollTop; }
  function setSrc(src, push) { S.src = src; ta.value = src; if (push) pushHist(); gutter(0); h.onChange && h.onChange(src); }
  function pushHist() { if (S.hist[S.at] === S.src) return; S.hist = S.hist.slice(0, S.at + 1); S.hist.push(S.src); if (S.hist.length > 200) S.hist.shift(); S.at = S.hist.length - 1; btns(); }
  function stepHist(d) { const i = S.at + d; if (i < 0 || i >= S.hist.length) return; S.at = i; S.src = S.hist[i]; ta.value = S.src; gutter(0); h.onChange && h.onChange(S.src); run(); btns(); }
  function btns() { bUndo.disabled = S.at <= 0; bRedo.disabled = S.at >= S.hist.length - 1; }

  function run() {
    clearTimeout(S.timer); const t = performance.now();
    let r; try { r = evaluate(S.src); } catch (e) { r = { ok: false, parts: [], errors: [{ line: 1, col: 1, message: 'Something went wrong: ' + (e.message || e), hint: '' }], warnings: [], report: null }; }
    S.result = r; errs.innerHTML = ''; upd();
    if (!r.ok) {
      const e0 = r.errors[0]; gutter(e0 && e0.line); status.className = 'mk-st bad'; status.textContent = r.errors.length === 1 ? 'One problem. The last good model stays on screen.' : r.errors.length + ' problems. The last good model stays on screen.';
      for (const e of r.errors.slice(0, 4)) { const b = el('button', 'mk-err'); b.innerHTML = `<b>Line ${e.line}</b>: ${esc(e.message)}${e.hint ? '<small>' + esc(e.hint) + '</small>' : ''}`; b.addEventListener('click', () => jump(e.line, e.col)); errs.appendChild(b); }
      pre.textContent = ''; bPlace.disabled = true; return r;
    }
    gutter(0); bPlace.disabled = !r.parts.length; status.className = 'mk-st';
    const tris = r.parts.reduce((s, p) => s + p.mesh.idx.length / 3, 0);
    status.textContent = `${r.parts.length} part${r.parts.length === 1 ? '' : 's'} · ${tris.toLocaleString()} triangles · ${Math.round(performance.now() - t)} ms`;
    const lines = r.report ? formatReport(r.report) : [];
    pre.innerHTML = lines.length ? lines.map(l => { const c = /^problem/i.test(l) ? 'e' : /^(check|note)/i.test(l) ? 'w' : ''; return c ? `<span class="${c}">${esc(l)}</span>` : esc(l); }).join('\n') : 'Nothing to check yet.';
    for (const w of r.warnings || []) if (w.level !== 'info' && !lines.some(l => l.includes(w.message))) pre.innerHTML += `\n<span class="w">${esc(w.message)}</span>`;
    try { h.preview && h.preview(buildGroup(THREE, r, { name: S.name })); } catch (e) { console.warn(e); }
    return r;
  }
  function jump(line, col) { const ls = S.src.split('\n'); let p = 0; for (let i = 0; i < line - 1; i++) p += ls[i].length + 1; ta.focus(); ta.setSelectionRange(p + Math.max(0, (col || 1) - 1), p + (ls[line - 1] || '').length); }
  function placeNow(update) { const r = S.result && S.result.ok ? S.result : run(); if (!r || !r.ok || !r.parts.length) { toast('Fix the script first.'); return; } h.place(r, S.src, update && h.getEditing ? h.getEditing() : null, S.name); }
  function upd() { bUpd.hidden = !(h.getEditing && h.getEditing()); }
  function sync() { const e = h.getEditing && h.getEditing(); upd(); if (e && e.id !== S.loaded && e.script != null) { S.loaded = e.id; S.name = e.name || S.name; setSrc(e.script, true); run(); } }

  ta.addEventListener('input', () => { S.src = ta.value; gutter(0); clearTimeout(S.timer); S.timer = setTimeout(() => { pushHist(); h.onChange && h.onChange(S.src); run(); }, 500); });
  ta.addEventListener('scroll', () => { gut.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart, b = ta.selectionEnd; ta.setRangeText('  ', a, b, 'end'); ta.dispatchEvent(new Event('input')); }
    else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); pushHist(); run(); }
  });
  ta.addEventListener('keyup', e => e.stopPropagation());
  pushHist(); gutter(0);

  return {
    root, run, get src() { return S.src; }, get result() { return S.result; }, get name() { return S.name; },
    setSource(src, name) { if (name) S.name = name; setSrc(src, true); run(); },
    show() { sync(); if (!S.result) run(); else if (h.preview) { try { h.preview(buildGroup(THREE, S.result, { name: S.name })); } catch (e) {} } },
  };
}
