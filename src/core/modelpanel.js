// The Model panel in Core's Build workspace: the same script editor as the 3D page (src/model/panel.js), wired to modelscript.build.
// Desktop only, like the rest of Core. Everything it does is a core.exec call, so a script or an agent can do the same.
import * as THREE from 'three';
import { createModelPanel } from '../model/panel.js';
import { installN0Model } from '../model/global.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (label, cls, fn) => { const b = el('button', 'ws-detail-action' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; };
const sec = (parent, title, right) => { const s = el('div', 'ws-detail-section'); if (title) { const h = el('h4', '', title); if (right) { const r = el('small', '', ' ' + right); r.style.opacity = '.6'; r.style.fontWeight = '400'; h.appendChild(r); } s.appendChild(h); } parent.appendChild(s); return s; };

export function createCoreModelPanel(app, { toast }) {
  let P = null, mine = null; installN0Model();
  const exec = c => app.core.exec(c);
  function refreshList() {
    if (!mine) return; mine.innerHTML = '';
    exec({ cmd: 'modelscript.list' }).then(r => {
      if (!r || !r.ok || !r.models.length) { mine.appendChild(el('p', 'ws-hint', 'Models you save here appear in the Models tab and can be placed like any other.')); return; }
      mine.appendChild(el('h4', '', 'Your scripted models'));
      for (const m of r.models) {
        const row = el('div', 'ws-room'); row.appendChild(el('span', '', `${m.name} · ${(m.size || []).join(' × ')} m`));
        row.appendChild(btn('Edit', '', async () => { const g = await exec({ cmd: 'modelscript.get', id: m.id }); if (g.ok) P.setSource(g.script, m.name); }));
        row.appendChild(btn('Place', '', async () => { const f = app.focusPoint ? app.focusPoint() : { x: 0, z: 0 }; const p = await exec({ cmd: 'asset.place', assetId: m.id, at: [Math.round(f.x), Math.round(f.z)] }); toast(p.ok ? 'Placed ' + m.name + '.' : p.msg, 3500); app.ui.updHist && app.ui.updHist(); }));
        mine.appendChild(row);
      }
    });
  }
  function mount(host) {
    if (!P) {
      const wrap = el('div', 'ws-detail-section'); wrap.dataset.modelPanel = '1';
      P = createModelPanel(wrap, {
        THREE, el, btn, sec, toast, thumb: true, placeLabel: 'Save as model',
        place: async (r, src, edit, name) => {
          const f = app.focusPoint ? app.focusPoint() : { x: 0, z: 0 };
          const out = await exec({ cmd: 'modelscript.build', id: name, name, script: src, place: [Math.round(f.x), Math.round(f.z)] });
          toast(out.ok ? out.msg : out.msg || 'Could not build the model.', 6000); app.ui.updHist && app.ui.updHist(); refreshList();
        },
      });
      mine = el('div', 'ws-detail-section'); wrap.appendChild(mine);
      P.wrap = wrap;
    }
    host.appendChild(P.wrap); P.show(); refreshList();
  }
  return { mount, get panel() { return P; } };
}
