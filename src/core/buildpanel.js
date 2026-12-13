// The Building panel in the Build workspace: pick a footprint, rooms, floors and roof, make the building, furnish each room, save it as a prefab.
// Everything here is a core.exec call (building.* and prefab.create), so a script or an agent can do the same.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r1 = v => Math.round(v * 10) / 10;

export function presetRooms(preset, W, D) {
  if (preset === 'one') return [{ id: 'main', name: 'Main room', type: 'living', x0: 0, z0: 0, x1: W, z1: D }];
  const cut = r1(Math.max(2, Math.min(W - 2, W * 0.6)));
  if (preset === 'two') return [{ id: 'living', name: 'Living room', type: 'living', x0: 0, z0: 0, x1: cut, z1: D }, { id: 'bedroom', name: 'Bedroom', type: 'bedroom', x0: cut, z0: 0, x1: W, z1: D }];
  const mid = r1(D / 2);
  return [{ id: 'living', name: 'Living room', type: 'living', x0: 0, z0: 0, x1: cut, z1: D }, { id: 'kitchen', name: 'Kitchen', type: 'kitchen', x0: cut, z0: 0, x1: W, z1: mid }, { id: 'bedroom', name: 'Bedroom', type: 'bedroom', x0: cut, z0: mid, x1: W, z1: D }];
}
export function presetOpenings(rooms) {
  const out = [{ room: rooms[0].id, side: 's', kind: 'door' }];
  for (const r of rooms) { out.push({ room: r.id, side: 'n', kind: 'window' }); if (r !== rooms[0]) out.push({ room: r.id, side: 's', kind: 'window' }); }
  return out;
}

export function createBuildPanel(app, { toast, select }) {
  const st = { width: 8, depth: 6, floors: 1, roof: 'gable', preset: 'two', stairs: true, current: null, prefabName: '' };
  const exec = c => app.core.exec(c);
  function mount(host) {
    const d = st.current && app.entities.recs.get(st.current) ? exec({ cmd: 'building.inspect', id: st.current }) : null; if (!d || !d.ok) st.current = null;
    const num = (k, label, min, max, step) => `<label class="ws-field"><span>${label}</span><input type="number" data-bld="${k}" min="${min}" max="${max}" step="${step}" value="${st[k]}" aria-label="${label}"></label>`;
    host.innerHTML = `<div class="ws-detail-section" data-building-panel><h4>Building</h4>
      <div class="ws-form">${num('width', 'Width (m)', 3, 40, 0.5)}${num('depth', 'Depth (m)', 3, 40, 0.5)}${num('floors', 'Floors', 1, 6, 1)}
      <label class="ws-field"><span>Rooms</span><select data-bld="preset" aria-label="Rooms"><option value="one">One room</option><option value="two">Living room and bedroom</option><option value="three">Living room, kitchen, bedroom</option></select></label>
      <label class="ws-field"><span>Roof</span><select data-bld="roof" aria-label="Roof"><option value="gable">Gable</option><option value="flat">Flat</option><option value="none">None</option></select></label>
      <label class="ws-field"><span>Stairs</span><input type="checkbox" data-bld="stairs" ${st.stairs ? 'checked' : ''} aria-label="Stairs between floors"></label></div>
      <button class="ws-detail-action" data-bld-act="create">Create building</button><p class="ws-hint">Placed where you are looking. Move it with the Scene panel, or by its id with entity.set.</p></div>`;
    host.querySelector('[data-bld=preset]').value = st.preset; host.querySelector('[data-bld=roof]').value = st.roof;
    if (d && d.ok) {
      const P = d.plan, furnished = d.furnished || {};
      host.insertAdjacentHTML('beforeend', `<div class="ws-detail-section" data-building-current><h4>${esc(d.id)}</h4><p>${P.rooms.length} room${P.rooms.length === 1 ? '' : 's'}, ${P.floors} floor${P.floors === 1 ? '' : 's'}, ${d.parts} parts.</p>
        ${P.rooms.map(r => `<div class="ws-room"><span>${esc(r.name)} · ${esc(r.type)}${furnished[r.id + ':0'] ? ' · furnished' : ''}</span><button data-bld-act="furnish" data-room="${esc(r.id)}">Furnish</button></div>`).join('')}
        <label class="ws-field"><span>Prefab name</span><input type="text" data-bld="prefabName" maxlength="40" value="${esc(st.prefabName)}" placeholder="Name the prefab" aria-label="Prefab name"></label>
        <button class="ws-detail-action" data-bld-act="prefab">Save as prefab</button><button class="ws-detail-action" data-bld-act="select">Select building</button></div>`);
    }
    host.oninput = host.onchange = e => { const k = e.target.dataset && e.target.dataset.bld; if (!k) return; st[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value; };
    host.onclick = e => {
      const b = e.target.closest('button[data-bld-act]'); if (!b) return; const act = b.dataset.bldAct;
      if (act === 'create') {
        const rooms = presetRooms(st.preset, st.width, st.depth), r = exec({ cmd: 'building.create', width: st.width, depth: st.depth, floors: st.floors, roof: st.roof, rooms, openings: presetOpenings(rooms), stairs: st.stairs && st.floors > 1 ? rooms[0].id : null });
        toast(r.msg, 6000); if (r.ok) st.current = r.id; app.ui.updHist(); mount(host);
      } else if (act === 'furnish') { const r = exec({ cmd: 'building.furnish', id: st.current, room: b.dataset.room }); toast(r.msg, 6000); app.ui.updHist(); mount(host); }
      else if (act === 'select') { select && select(st.current); }
      else if (act === 'prefab') { const n = (host.querySelector('[data-bld=prefabName]').value || '').trim(); if (!n) { toast('Give the prefab a name first.'); return; } const r = exec({ cmd: 'prefab.create', from: [st.current], name: n }); toast(r.msg, 6000); if (r.ok) { st.current = null; st.prefabName = ''; select && select(r.instance); } app.ui.updHist(); mount(host); }
    };
  }
  return { mount, state: st };
}
