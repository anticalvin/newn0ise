// The Looks tiles and colour sliders at the top of the Sky and sea panel.
import { LOOKS, LOOK_KEYS, lookNow } from './looks.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const SL = [['haze', 'Haze'], ['rain', 'Rain'], ['bright', 'Brightness'], ['warmth', 'Warmth'], ['tint', 'Tint'], ['colour', 'Colour'], ['contrast', 'Contrast'], ['edges', 'Edges']];
const pic = L => `<svg viewBox="0 0 24 20" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><path fill="${L.sky}" d="M0 0h24v20H0z"/>${L.sun ? `<circle cx="${L.sun[0]}" cy="${L.sun[1] - 2}" r="2.6" fill="${L.sun[2]}"/>` : ''}${L.rain ? '<path stroke="#c9d3db" stroke-width=".6" d="M5 2l-1 4M11 3l-1 4M18 2l-1 4M8 8l-1 3M15 7l-1 4"/>' : ''}<path fill="${L.ground}" d="M0 14h24v6H0z"/></svg>`;
export function lookPanel(app, done) {
  const box = el('div', 'lk'), g = el('div', 'lk-grid'), now = lookNow(app.env.p); box.append(el('h4', '', 'Looks'), g); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Looks');
  for (const [id, L] of Object.entries(LOOKS)) { const b = el('button', 'lk-t'); b.type = 'button'; b.dataset.look = id; b.setAttribute('aria-pressed', now === id); b.innerHTML = pic(L); b.append(el('span', '', L.name)); b.onclick = () => done(app.core.exec({ cmd: 'environment.look', look: id })); g.append(b); }
  box.append(el('h4', '', 'Colour and air'));
  for (const [k, name] of SL) {
    const [d, lo, hi] = LOOK_KEYS[k], w = el('label'), i = el('input'), out = el('em'), show = v => { out.textContent = d === 1 || lo === 0 ? Math.round(v * 100) + '%' : (v > 0 ? '+' : '') + v.toFixed(2); }; i.type = 'range'; i.min = lo; i.max = hi; i.step = .01; i.value = app.env.p[k]; i.dataset.lookKey = k; i.title = 'Double-click to reset'; show(app.env.p[k]); w.append(el('span', '', name), i, out); let before = null;
    i.oninput = () => { before ??= { ...app.env.p }; app.env.set({ [k]: +i.value }); show(+i.value); app.bump?.(); };
    const keep = () => { if (!before) return; const b = before, a = { ...app.env.p }; before = null; app.core.push({ label: 'environment.set ' + k, undo: () => { app.env.set(b); done({ ok: true }); }, redo: () => { app.env.set(a); done({ ok: true }); } }); mark(); app.ui.updHist(); };
    i.onchange = keep; i.ondblclick = () => { i.value = d; i.oninput(); keep(); }; box.append(w);
  }
  const mark = () => { const n = lookNow(app.env.p); for (const b of g.children) b.setAttribute('aria-pressed', b.dataset.look === n); };
  const t = el('button', 'lk-sw', 'Time passes while playing'); t.type = 'button'; t.setAttribute('role', 'switch'); t.setAttribute('aria-checked', app.env.p.clock >= .5); t.onclick = () => done(app.core.exec({ cmd: 'environment.set', clock: app.env.p.clock >= .5 ? 0 : 1 })); box.append(t); return box;
}
