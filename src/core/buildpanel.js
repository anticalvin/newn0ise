// The Building panel: preview a floor plan, place it, furnish any floor, then save it as a prefab.
// Everything here is a core.exec call (building.* and prefab.create), so a script or an agent can do the same.
import { planBuilding } from './buildplan.js';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r1 = v => Math.round(v * 10) / 10;
const floorName = i => i === 0 ? 'Ground floor' : 'Upper floor ' + i;
const roomNames = { living: 'Living', bedroom: 'Bedroom', kitchen: 'Kitchen' };

export function presetRooms(preset, W, D) {
  if (preset === 'one') return [{ id: 'main', name: 'Main room', type: 'living', x0: 0, z0: 0, x1: W, z1: D }];
  const cut = r1(Math.max(1.2, Math.min(W - 1.2, W * 0.6)));
  if (preset === 'two') return [{ id: 'living', name: 'Living room', type: 'living', x0: 0, z0: 0, x1: cut, z1: D }, { id: 'bedroom', name: 'Bedroom', type: 'bedroom', x0: cut, z0: 0, x1: W, z1: D }];
  const mid = r1(D / 2);
  return [{ id: 'living', name: 'Living room', type: 'living', x0: 0, z0: 0, x1: cut, z1: D }, { id: 'kitchen', name: 'Kitchen', type: 'kitchen', x0: cut, z0: 0, x1: W, z1: mid }, { id: 'bedroom', name: 'Bedroom', type: 'bedroom', x0: cut, z0: mid, x1: W, z1: D }];
}
export function presetOpenings(rooms) {
  const out = [{ room: rooms[0].id, side: 's', kind: 'door' }];
  const north = Math.min(...rooms.map(r => r.z0)), south = Math.max(...rooms.map(r => r.z1));
  for (const r of rooms) {
    if (r.z0 === north) out.push({ room: r.id, side: 'n', kind: 'window' });
    if (r !== rooms[0] && r.z1 === south) out.push({ room: r.id, side: 's', kind: 'window' });
  }
  // Connect adjacent preset rooms on every storey. Locate each doorway in the
  // shared segment, not at the middle of the longer room wall.
  for (const a of rooms) for (const b of rooms) {
    const z0 = Math.max(a.z0, b.z0), z1 = Math.min(a.z1, b.z1);
    if (a.x1 === b.x0 && z1 - z0 >= 1.2) out.push({ room: a.id, side: 'e', kind: 'door', at: (z0 + z1) / 2 - a.z0, floor: 'all' });
    const x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1);
    if (a.z1 === b.z0 && x1 - x0 >= 1.2) out.push({ room: a.id, side: 's', kind: 'door', at: (x0 + x1) / 2 - a.x0, floor: 'all' });
  }
  return out;
}

const limits = { width: [3, 40, 0.5], depth: [3, 40, 0.5], floors: [1, 6, 1] };
export function buildingDraft(st) {
  for (const [key, [min, max, step]] of Object.entries(limits)) {
    const v = st[key];
    if (!Number.isFinite(v) || v < min || v > max || Math.abs((v - min) / step - Math.round((v - min) / step)) > 1e-6) {
      return { ok: false, field: key, msg: key === 'floors' ? 'Enter 1–6 whole floors.' : 'Enter a ' + key + ' of 3–40 m, in 0.5 m steps.' };
    }
  }
  const rooms = presetRooms(st.preset, st.width, st.depth);
  const cmd = { cmd: 'building.create', width: st.width, depth: st.depth, floors: st.floors, roof: st.roof, rooms, openings: presetOpenings(rooms), stairs: st.stairs && st.floors > 1 ? rooms[0].id : null };
  try { return { ok: true, cmd, result: planBuilding(cmd) }; }
  catch (e) { return { ok: false, msg: e.message || 'This plan cannot be built.' }; }
}

// Preview the real plan geometry, including generated ground-floor door and
// window segments and the actual stair footprint. This is not a new runtime.
function planSVG(result) {
  const P = result.plan, scale = Math.min(208 / P.width, 126 / P.depth), ox = (240 - P.width * scale) / 2, oy = (154 - P.depth * scale) / 2;
  const x = v => r1(ox + v * scale), y = v => r1(oy + v * scale);
  const rect = r => 'x="' + x(r.x0) + '" y="' + y(r.z0) + '" width="' + r1((r.x1 - r.x0) * scale) + '" height="' + r1((r.z1 - r.z0) * scale) + '"';
  const rooms = P.rooms.map(r => {
    const label = r.id === 'main' ? 'Main room' : roomNames[r.type] || r.name;
    return '<rect class="ws-plan-room" data-room-type="' + esc(r.type) + '" ' + rect(r) + '/>' +
      ((r.x1 - r.x0) * scale >= 46 && (r.z1 - r.z0) * scale >= 24 ? '<text x="' + x((r.x0 + r.x1) / 2) + '" y="' + y((r.z0 + r.z1) / 2) + '">' + esc(label) + '</text>' : '');
  }).join('');
  const holes = result.parts.filter(p => p.floor === 0 && p.prefab === 'build.wall' && p.parameters.opening).map(p => {
    const [px, , pz] = p.position, alongX = p.rotationDeg[1] === 0;
    const mid = alongX ? px + P.width / 2 : pz + P.depth / 2;
    const h = (p.parameters.length + (alongX ? -P.wall : P.wall)) / 2;
    const cls = p.parameters.opening === 'door' ? 'door' : 'window';
    return '<line class="ws-plan-opening ' + cls + '" x1="' + x(alongX ? mid - h : px + P.width / 2) + '" y1="' + y(alongX ? pz + P.depth / 2 : mid - h) + '" x2="' + x(alongX ? mid + h : px + P.width / 2) + '" y2="' + y(alongX ? pz + P.depth / 2 : mid + h) + '"/>';
  }).join('');
  const stairs = result.stairs ? '<rect class="ws-plan-stairs" ' + rect(result.stairs) + '/>' : '';
  return '<svg class="ws-plan-svg" viewBox="0 0 240 154" role="img" aria-label="Floor plan: ' + esc(P.rooms.map(r => r.name).join(', ')) + (stairs ? ', with stairs' : '') + '">' + rooms + stairs + holes + '</svg>';
}

export function createBuildPanel(app, { toast, select }) {
  const st = { width: 8, depth: 6, floors: 1, roof: 'gable', preset: 'two', stairs: true, current: null, floor: 0, prefabName: '' };
  const exec = c => app.core.exec(c);
  const option = (v, label, current) => '<option value="' + esc(v) + '"' + (String(v) === String(current) ? ' selected' : '') + '>' + esc(label) + '</option>';
  function preview(host) {
    const d = buildingDraft(st), box = host.querySelector('[data-bld-preview]'), create = host.querySelector('[data-bld-act=create]');
    for (const field of ['width', 'depth', 'floors']) host.querySelector('[data-bld=' + field + ']').setAttribute('aria-invalid', String(d.field === field));
    const stairs = host.querySelector('[data-bld=stairs]');
    stairs.disabled = Number.isFinite(st.floors) && st.floors <= 1;
    create.disabled = !d.ok;
    if (!d.ok) {
      box.innerHTML = '<p class="ws-plan-warning" role="status">' + esc(d.msg) + '</p>';
    } else {
      const P = d.result.plan;
      box.innerHTML = '<div class="ws-plan-meta"><b>' + P.width + ' × ' + P.depth + ' m</b><span>' + r1(P.width * P.depth) + ' m² / floor</span></div>' + planSVG(d.result) +
        '<div class="ws-plan-legend"><span class="door">Door</span><span class="window">Window</span>' + (d.result.stairs ? '<span class="stairs">Stairs</span>' : '') + '</div>' +
        '<div class="ws-plan-meta"><span>' + P.rooms.length + ' room' + (P.rooms.length === 1 ? '' : 's') + ' / floor · ' + P.floors + ' floor' + (P.floors === 1 ? '' : 's') + '</span><span>' + d.result.parts.length + ' parts</span></div>' +
        (d.result.warnings.length ? '<p class="ws-plan-warning" role="status">' + esc([...new Set(d.result.warnings)].join(' ')) + '</p>' : '');
    }
    return d;
  }
  function sync(host) {
    const buildings = [...app.entities.recs.values()].filter(r => r.prefab === 'prefab.group' && r.state?.building);
    let d = st.current && buildings.some(r => r.id === st.current) ? exec({ cmd: 'building.inspect', id: st.current }) : null;
    if (!d?.ok) {
      st.current = buildings[0]?.id || null;
      st.floor = 0;
      d = st.current ? exec({ cmd: 'building.inspect', id: st.current }) : null;
    }
    const cur = host.querySelector('[data-bld-current-box]');
    if (!cur) return;
    const existing = host.querySelector('[data-bld-act=existing]'); if (existing) existing.hidden = !d?.ok;
    if (!d?.ok) { cur.innerHTML = ''; return; }
    const P = d.plan, furnished = d.furnished || {};
    st.floor = Math.min(P.floors - 1, Math.max(0, st.floor));
    const count = P.rooms.filter(r => furnished[r.id + ':' + st.floor]).length;
    // Preserve focus and draft name across a history refresh rather than
    // dropping the user's keyboard position on every command.
    const active = cur.contains(document.activeElement) ? document.activeElement : null;
    const field = active?.dataset.bld, action = active?.dataset.bldAct, room = active?.dataset.room;
    const cursor = active?.type === 'text' ? [active.selectionStart, active.selectionEnd] : null;
    cur.innerHTML = '<section class="ws-detail-section" data-building-current><div class="ws-building-topline"><span class="ws-building-kicker">Step 2 · Furnish</span><button type="button" data-bld-act="newplan">New plan ↑</button></div><h4>' + esc(d.id) + '</h4>' +
      '<p>' + P.rooms.length + ' room' + (P.rooms.length === 1 ? '' : 's') + ' / floor · ' + P.floors + ' floor' + (P.floors === 1 ? '' : 's') + ' · ' + d.parts + ' parts</p>' +
      '<label class="ws-field ws-building-select"><span>Building to furnish</span><select data-bld="current" aria-label="Building to furnish">' + buildings.map(r => option(r.id, r.id, st.current)).join('') + '</select></label>' +
      '<div class="ws-building-title"><h4>Rooms &amp; furniture</h4><span>' + count + '/' + P.rooms.length + ' furnished</span></div>' +
      '<label class="ws-field"><span>Level</span><select data-bld="floor" aria-label="Floor to furnish">' + Array.from({ length: P.floors }, (_, i) => option(i, floorName(i), st.floor)).join('') + '</select></label>' +
      P.rooms.map(r => { const has = furnished[r.id + ':' + st.floor]; return '<div class="ws-room"><div><b>' + esc(r.name) + '</b><small>' + esc(has ? 'Furnished · ' + has : r.type) + '</small></div><button type="button" data-bld-act="furnish" data-room="' + esc(r.id) + '" aria-label="' + esc((has ? 'Re-furnish ' : 'Furnish ') + r.name + ', ' + floorName(st.floor)) + '">' + (has ? 'Re-furnish' : 'Furnish') + '</button></div>'; }).join('') +
      '<p class="ws-hint">Re-furnishing replaces the generated furniture in this room only. Each furnishing is one undo step.</p>' +
      '<div class="ws-building-title"><h4>Reuse this building</h4></div><label class="ws-field"><span>Prefab name</span><input type="text" data-bld="prefabName" maxlength="40" value="' + esc(st.prefabName) + '" placeholder="Name the prefab" aria-label="Prefab name"></label>' +
      '<button type="button" class="ws-detail-action" data-bld-act="prefab">Save as prefab</button><button type="button" class="ws-detail-action" data-bld-act="select">Select building in Scene</button></section>';
    const next = [...cur.querySelectorAll('[data-bld], [data-bld-act]')].find(n => field ? n.dataset.bld === field : action && n.dataset.bldAct === action && n.dataset.room === room);
    if (next) { next.focus({ preventScroll: true }); if (cursor && next.setSelectionRange) next.setSelectionRange(...cursor); }
  }
  function mount(host) {
    const num = (k, label) => { const [min, max, step] = limits[k]; return '<label class="ws-field"><span>' + label + '</span><input type="number" data-bld="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + (Number.isFinite(st[k]) ? st[k] : '') + '" inputmode="decimal" aria-label="' + label + '"></label>'; };
    host.innerHTML = '<section class="ws-detail-section" data-building-panel><div class="ws-building-topline"><span class="ws-building-kicker">Step 1 · Plan</span><button type="button" data-bld-act="existing" hidden>My buildings ↓</button></div><h4>New building</h4><div class="ws-plan-card" data-bld-preview></div>' +
      '<div class="ws-form ws-building-form">' + num('width', 'Width (m)') + num('depth', 'Depth (m)') + num('floors', 'Floors') +
      '<label class="ws-field"><span>Roof</span><select data-bld="roof" aria-label="Roof">' + option('gable', 'Gable', st.roof) + option('flat', 'Flat', st.roof) + option('none', 'None', st.roof) + '</select></label>' +
      '<label class="ws-field ws-building-wide"><span>Rooms</span><select data-bld="preset" aria-label="Rooms">' + option('one', 'One room', st.preset) + option('two', 'Living room and bedroom', st.preset) + option('three', 'Living room, kitchen, bedroom', st.preset) + '</select></label>' +
      '<label class="ws-field ws-building-check ws-building-wide"><input type="checkbox" data-bld="stairs" ' + (st.stairs ? 'checked' : '') + ' aria-label="Stairs between floors"><span>Connect floors with stairs</span></label></div>' +
      '<p class="ws-hint">Placed where you are looking. Move it in the Scene workspace.</p><div class="ws-building-footer"><button type="button" class="ws-detail-action ws-building-create" data-bld-act="create">Create building <span aria-hidden="true">↗</span></button></div></section><div data-bld-current-box></div>';
    preview(host);
    sync(host);
    host.oninput = e => {
      const k = e.target.dataset?.bld;
      if (!k || k === 'current' || k === 'floor') return;
      st[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? e.target.valueAsNumber : e.target.value;
      if (k !== 'prefabName') preview(host);
    };
    host.onchange = e => {
      const k = e.target.dataset?.bld;
      if (k === 'current') { st.current = e.target.value; st.floor = 0; st.prefabName = ''; sync(host); }
      else if (k === 'floor') { st.floor = +e.target.value; sync(host); }
      else if (k) host.oninput(e);
    };
    host.onkeydown = e => { if (e.target.matches('input,select')) e.stopPropagation(); };
    host.onclick = e => {
      const b = e.target.closest('button[data-bld-act]'); if (!b) return;
      const act = b.dataset.bldAct;
      if (act === 'newplan' || act === 'existing') {
        const target = host.querySelector(act === 'newplan' ? '[data-bld=width]' : '[data-bld=current]');
        target?.focus({ preventScroll: true }); target?.scrollIntoView({ block: 'center' }); return;
      }
      if (act === 'create') {
        // Re-read native values in case a platform dispatched change only on blur.
        for (const f of ['width', 'depth', 'floors']) st[f] = host.querySelector('[data-bld=' + f + ']').valueAsNumber;
        const d = preview(host); if (!d.ok) return;
        const r = exec(d.cmd);
        toast(r.msg, 6000); if (r.ok) { st.current = r.id; st.floor = 0; st.prefabName = ''; }
        app.ui.updHist(); sync(host);
        if (r.ok) { const current = host.querySelector('[data-bld=current]'); current?.focus({ preventScroll: true }); current?.scrollIntoView({ block: 'nearest' }); }
      } else if (act === 'furnish') {
        const r = exec({ cmd: 'building.furnish', id: st.current, room: b.dataset.room, floor: st.floor });
        toast(r.msg, 6000); app.ui.updHist(); sync(host);
      } else if (act === 'select') { select && select(st.current); }
      else if (act === 'prefab') {
        const n = (host.querySelector('[data-bld=prefabName]').value || '').trim();
        if (!n) { toast('Give the prefab a name first.'); host.querySelector('[data-bld=prefabName]').focus(); return; }
        const r = exec({ cmd: 'prefab.create', from: [st.current], name: n });
        toast(r.msg, 6000); if (r.ok) { st.current = null; st.prefabName = ''; }
        app.ui.updHist(); sync(host); if (r.ok) select && select(r.instance);
      }
    };
  }
  return { mount, sync, state: st };
}
