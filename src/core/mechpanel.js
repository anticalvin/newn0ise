// Mechanics & Physics workspace: one panel over the shared mechanics layers. Sections: Vehicles (drive profile), Character and contact (contact profile).
// Every row shows the value, which layer it came from (engine / profile / project / object / tweak), and edits go through the command gateway, so they undo.
// "Play tweak" rows are temporary until Apply moves them to the project.
import { HANDLING, FIELDS, PROFILES } from './handling.js';
const SECTIONS = [['Vehicles', 'drive.default', ['braking', 'accel', 'grip', 'steering', 'topSpeed']], ['Character and contact', 'contact.default', ['landing', 'contactSpeed']]];
export function createMechPanel(app, exec) {
  const root = document.getElementById('ui') || document.body, P = document.createElement('div'); P.className = 'glass mech'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Mechanics and physics');
  P.style.cssText = 'position:fixed;right:12px;top:12px;width:300px;max-height:80dvh;overflow:auto;padding:12px;z-index:60;font:12px/1.3 system-ui;color:#fff';
  root.appendChild(P); let tweakMode = false;
  const badge = s => `<i style="opacity:.6;font-style:normal;border:1px solid currentColor;border-radius:8px;padding:0 5px;margin-left:4px">${s}</i>`;
  const render = () => {
    let h = `<b>Mechanics</b> <label style="float:right"><input type="checkbox" id="mp-tw" ${tweakMode ? 'checked' : ''}> Play tweak</label>`;
    for (const [title, prof, fields] of SECTIONS) {
      const r = HANDLING.resolve(prof), pin = HANDLING.state.pins[prof];
      h += `<div style="margin:10px 0 4px;opacity:.8">${title} · ${prof}@${r.version}${pin ? ' (pinned)' : ''}</div>`;
      for (const f of fields) h += `<div style="display:flex;align-items:center;gap:6px;min-height:44px"><span style="flex:1">${f}</span><input data-p="${prof}" data-f="${f}" type="number" step="0.05" min="${FIELDS[f][0]}" max="${FIELDS[f][1]}" value="${(+r.values[f]).toFixed(2)}" style="width:64px">${badge(r.source[f])}<button data-reset="${prof}|${f}" aria-label="Reset ${f}" style="min-width:44px;min-height:44px">↺</button></div>`;
      h += `<button data-pin="${prof}" style="min-height:44px">${pin ? 'Unpin' : 'Pin version ' + r.version}</button>`;
    }
    if (Object.keys(HANDLING.tweak).length) h += `<div style="margin-top:8px"><button id="mp-apply" style="min-height:44px">Apply tweaks</button> <button id="mp-clear" style="min-height:44px">Discard</button></div>`;
    P.innerHTML = h;
    P.querySelector('#mp-tw').onchange = e => { tweakMode = e.target.checked; };
    for (const i of P.querySelectorAll('input[data-f]')) i.onchange = () => { const v = +i.value, prof = i.dataset.p, f = i.dataset.f; if (tweakMode) { try { HANDLING.setTweak(prof, f, v); } catch (e) { alert(e.message); } } else { const r = exec({ cmd: 'mechanics.set', scope: 'project', profile: prof, field: f, value: v }); if (!r.ok) alert(r.msg); } render(); };
    for (const b of P.querySelectorAll('[data-reset]')) b.onclick = () => { const [prof, f] = b.dataset.reset.split('|'); HANDLING.setTweak(prof, f, null); exec({ cmd: 'mechanics.set', scope: 'project', profile: prof, field: f, value: null }); render(); };
    for (const b of P.querySelectorAll('[data-pin]')) b.onclick = () => { const prof = b.dataset.pin; exec({ cmd: 'mechanics.pin', profile: prof, version: HANDLING.state.pins[prof] ? null : HANDLING.resolve(prof).version }); render(); };
    const ap = P.querySelector('#mp-apply'); if (ap) ap.onclick = () => { const tw = HANDLING.tweaks(); HANDLING.clearTweaks(); for (const prof in tw) for (const f in tw[prof]) exec({ cmd: 'mechanics.set', scope: 'project', profile: prof, field: f, value: tw[prof][f] }); render(); };
    const cl = P.querySelector('#mp-clear'); if (cl) cl.onclick = () => { HANDLING.clearTweaks(); render(); };
  };
  const api = { open() { P.hidden = false; render(); }, close() { P.hidden = true; }, toggle() { P.hidden ? api.open() : api.close(); }, el: P, render };
  addEventListener('keydown', e => { if (e.code === 'F8') { e.preventDefault(); api.toggle(); } }); return api;
}
