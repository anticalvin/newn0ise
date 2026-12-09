// FIRST LIGHT accessibility UI: the settings panel (Pause menu > Accessibility) and how the settings reach the HUD. Every control runs the same `access.*` command an agent can run.
import { sharedAccess } from './living.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ACCESS_COMMANDS = { 'access.get': '{} -> the settings and what each does.', 'access.set': '{path, value} | {settings:{...}} -> change settings (validated; plain error if not).', 'access.reset': '{} -> defaults.' };
export function execAccess(session, c) {
  if (!c || typeof c.cmd !== 'string' || !c.cmd.startsWith('access.')) return undefined;
  const a = session ? session.access : sharedAccess(), r = a.exec(c); return r || { ok: false, msg: 'Unknown command "' + c.cmd + '". Try access.get, access.set, access.reset.' };
}
const systemReduce = () => { try { return !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const effective = a => ({ ...a, reduce: a.reduceMotion === null ? systemReduce() : a.reduceMotion });
// called every frame; cheap when nothing changed
export function applyAccess(g) {
  const a = g.session.access, sig = a.rev + '|' + systemReduce(); if (g.accSig === sig) return; g.accSig = sig; const v = effective(a.value);
  g.hud.classList.toggle('fl-hc', v.highContrast); g.hud.classList.toggle('fl-reduce', v.reduce); g.hud.style.setProperty('--fl-text', String(v.textScale)); g.accEff = v; g.input.extraKey = (v.actKey || '').toLowerCase() || null;
}
const row = (label, help, body) => `<div class="fl-acc-row"><div><b>${esc(label)}</b><small>${esc(help)}</small></div>${body}</div>`;
export function renderAccess(g) {
  const a = g.session.access, v = a.value, st = g.accMsg || '';
  g.modalEl.innerHTML = `<div class="fl-screen fl-acc"><header><button type="button" class="fl-close" data-act="resume" aria-label="Close accessibility settings">✕</button><h2>Accessibility</h2></header><div class="fl-body"><p class="fl-enc-msg" role="status">${esc(st)}</p>
   ${row('Text size', 'Scales the overlay, conversations, phone and panels.', `<input type="range" min="0.9" max="1.8" step="0.1" value="${v.textScale}" data-acc="textScale" data-type="number" aria-label="Text size">`)}
   ${row('High contrast', 'Solid dark panels and strong outlines.', `<input type="checkbox" data-acc="highContrast" data-type="bool" ${v.highContrast ? 'checked' : ''} aria-label="High contrast">`)}
   ${row('Reduce motion', 'No camera easing or UI animation. "System" follows your device.', `<select data-acc="reduceMotion" data-type="tri" aria-label="Reduce motion"><option value="system"${v.reduceMotion === null ? ' selected' : ''}>System</option><option value="on"${v.reduceMotion === true ? ' selected' : ''}>On</option><option value="off"${v.reduceMotion === false ? ' selected' : ''}>Off</option></select>`)}
   ${row('Timing help', 'Wider hit windows, steadier cadence, a bigger and slower meter. Rewards are the same.', `<input type="range" min="0" max="1" step="0.25" value="${v.assist}" data-acc="assist" data-type="number" aria-label="Timing help">`)}
   ${row('Captions', 'Show spoken lines, DJ lines and phone messages as text.', `<input type="checkbox" data-acc="captions" data-type="bool" ${v.captions ? 'checked' : ''} aria-label="Captions">`)}
   ${row('Extra action key', 'One more key for the activity action, like K. Empty for none.', `<input type="text" maxlength="12" value="${esc(v.actKey)}" data-acc="actKey" data-type="text" aria-label="Extra action key">`)}
   <div class="fl-enc-actions"><button type="button" data-act="acc:reset">Reset to defaults</button></div></div></div>`;
}
export function accChange(g, el) {
  const p = el.dataset.acc; if (!p) return; let v = el.value; const t = el.dataset.type;
  if (t === 'bool') v = el.checked; else if (t === 'number') v = +v; else if (t === 'tri') v = v === 'system' ? null : v === 'on';
  const r = g.session.access.set(p, v); g.accMsg = r.ok ? '' : r.msg; if (!r.ok) renderAccess(g); else g.accMsg = '';
}
export function accAction(g, a) { if (a === 'acc:reset') { g.session.access.reset(); g.accMsg = 'Back to the defaults.'; renderAccess(g); } }
