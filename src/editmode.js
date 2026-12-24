/* Edit mode for the 3D page: tap faces of the selected object, then Extrude, Inset, Bevel, Push or Delete them.
   Geometry maths lives in polyedit.js. This file is the three.js side: picking, the highlight, the toolbar and its own undo. */
import {fromBuffers, faceGroups, extrude, inset, bevel, push, remove, subdivide, flatten, grow, shortestEdge, toBuffers} from './polyedit.js';

const CSS = `
.ed-bar{position:absolute;left:8px;right:8px;bottom:8px;z-index:60;display:grid;gap:6px;padding:8px;border-radius:20px;background:rgba(18,18,20,.82);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 10px 30px rgba(0,0,0,.45);color:#f2efe9;font:600 13px var(--f-ui,system-ui,sans-serif)}
.ed-bar[hidden]{display:none}
.ed-row{display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none}
.ed-row::-webkit-scrollbar{display:none}
.ed-b{flex:none;min-height:44px;min-width:44px;padding:0 14px;border-radius:22px;border:1px solid rgba(255,255,255,.2);background:transparent;color:inherit;font:inherit;cursor:pointer}
.ed-b.pri{position:sticky;right:0;background:#f2efe9;color:#111;border-color:#f2efe9}
.ed-b:disabled{opacity:.38}
.ed-b:focus-visible{outline:2px solid #f2efe9;outline-offset:2px}
.ed-b[aria-pressed=true]{background:#f2efe9;color:#111}
.ed-amt{flex:1;min-width:110px;display:flex;align-items:center;gap:8px}
.ed-amt input{flex:1;min-width:0;min-height:44px;accent-color:#f2efe9}
.ed-amt output{min-width:38px;text-align:right;font-variant-numeric:tabular-nums;color:#c9c6bf}
.ed-hint{font-size:12px;color:#c9c6bf;font-weight:500;padding:0 4px}
body[data-edit] #objbar{display:none!important}
`;

export function createEditMode({THREE, S, scene, camera, canvas, controls, toast, objById, markDirty, selectObj, host, begin, commit}) {
  let active = false, obj = null, mesh = null, model = null, fg = null, order = null, sel = new Set(), hist = [], hl = null, wire = null, amount = 20, bar = null, last = null;
  const ray = new THREE.Raycaster();
  if (!document.getElementById('ed-css')) { const s = document.createElement('style'); s.id = 'ed-css'; s.textContent = CSS; document.head.appendChild(s); }

  function findMesh(o) {
    let best = null, n = 0;
    o.holder.traverse(m => { if (m.isMesh && !m.userData.editOverlay && !m.isSkinnedMesh && m.geometry && m.geometry.attributes.position) { const c = m.geometry.attributes.position.count; if (c > n) { n = c; best = m; } } });
    return best;
  }
  function load() {
    const g = mesh.geometry, idx = g.index, groups = g.groups && g.groups.length ? g.groups : null;
    const mat = t => { if (!groups) return 0; const at = t * 3; for (const gr of groups) if (at >= gr.start && at < gr.start + gr.count) return gr.materialIndex; return 0; };
    model = fromBuffers(g.attributes.position.array, idx ? idx.array : null, mat);
    fg = faceGroups(model);
    order = new Array(model.nSrc).fill(-1); model.src.forEach((s, i) => { order[s] = i; });
  }
  const size = () => { mesh.geometry.computeBoundingBox(); return mesh.geometry.boundingBox.getSize(new THREE.Vector3()).length(); };

  function build() {
    const b = toBuffers(model), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
    for (const gr of b.groups) geo.addGroup(gr.start, gr.count, gr.materialIndex);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    order = b.order;
    const old = mesh.geometry; mesh.geometry = geo; old.dispose();
    fg = faceGroups(model);
    overlay(); markDirty && markDirty();
  }
  function clearOverlay() { for (const n of [hl, wire]) if (n) { n.parent && n.parent.remove(n); n.geometry.dispose(); n.material.dispose(); } hl = wire = null; }
  function overlay() {
    clearOverlay();
    /* every face outline, so the faces can be seen and tapped */
    const e = [], seen = new Set();
    model.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) { const a = tr[k], b = tr[(k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) continue; seen.add(key); } });
    const twin = new Map(); model.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) twin.set(tr[k] + '_' + tr[(k + 1) % 3], t); });
    seen.clear();
    model.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) { const a = tr[k], b = tr[(k + 1) % 3], o = twin.get(b + '_' + a); if (o != null && fg.id[o] === fg.id[t]) continue; const key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) continue; seen.add(key); e.push(...model.P[a], ...model.P[b]); } });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(e, 3));
    wire = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({color: 0xf2efe9, transparent: true, opacity: .55, depthTest: true}));
    wire.userData.editOverlay = true; wire.userData.noRender = true; wire.raycast = () => {}; wire.renderOrder = 5; mesh.add(wire);
    const p = [];
    for (const t of sel) for (const v of model.T[t]) p.push(...model.P[v]);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    hl = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({color: 0xff9a4d, transparent: true, opacity: .55, depthTest: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2}));
    hl.userData.editOverlay = true; hl.userData.noRender = true; hl.raycast = () => {}; hl.renderOrder = 6; mesh.add(hl);
    paint();
  }

  function selectedTris() { return sel; }
  function pickFace(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), camera);
    const hit = ray.intersectObject(mesh, false)[0];
    if (!hit || hit.faceIndex == null) return false;
    const t = order[hit.faceIndex]; if (t == null || t < 0) return false;
    const f = fg.id[t], tris = []; fg.id.forEach((id, i) => { if (id === f) tris.push(i); });
    const on = tris.every(i => sel.has(i)); for (const i of tris) on ? sel.delete(i) : sel.add(i); last = null;
    overlay(); return true;
  }

  function snap() { hist.push({P: model.P.map(p => p.slice()), T: model.T.map(t => t.slice()), M: model.M.slice(), sel: [...sel]}); if (hist.length > 40) hist.shift(); }
  function apply(kind, again) {
    if (!sel.size) { toast('Tap a face first, then pick a tool.', 2800); return; }
    const sz = size(), a = amount / 200 * sz, tris = new Set(sel);
    let res;
    try {
      const lim = shortestEdge(model, tris), w = Math.min(Math.abs(a), isFinite(lim) ? lim * .45 : Infinity);
      if (kind === 'extrude') res = extrude(model, tris, a);
      else if (kind === 'inset') res = inset(model, tris, w);
      else if (kind === 'bevel') res = bevel(model, tris, w);
      else if (kind === 'push') res = push(model, tris, a);
      else if (kind === 'delete') res = remove(model, tris);
      else if (kind === 'subdivide') res = subdivide(model, tris);
      else if (kind === 'flatten') res = flatten(model, tris);
    } catch (err) { toast('That edit did not work on this shape: ' + (err.message || err), 4000); return; }
    snap(); model = res.mesh; sel = res.sel; last = ['extrude', 'inset', 'bevel', 'push'].includes(kind) ? kind : null; build();
  }
  /* moving the amount after a tool redoes that tool, so you can see the size you are choosing */
  function adjust() { if (!last) return; const h = hist.pop(); if (!h) return; model = {P: h.P, T: h.T, M: h.M}; sel = new Set(h.sel); apply(last); }
  function undo() { last = null; const h = hist.pop(); if (!h) { toast('Nothing to undo in edit mode.', 2000); return; } model = {P: h.P, T: h.T, M: h.M}; sel = new Set(h.sel); build(); }

  function paint() {
    if (!bar) return;
    const n = new Set(); for (const t of sel) n.add(fg.id[t]);
    bar.querySelector('.ed-hint').textContent = n.size ? n.size + (n.size === 1 ? ' face' : ' faces') + ' selected' : 'Tap faces to select them';
    bar.querySelectorAll('[data-op]').forEach(b => { b.disabled = !n.size; });
    bar.querySelector('[data-a=undo]').disabled = !hist.length;
  }
  function ui() {
    bar = document.createElement('div'); bar.className = 'ed-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Edit mode');
    bar.innerHTML = `<div class="ed-row"><span class="ed-hint" role="status"></span><span style="flex:1"></span><button class="ed-b" type="button" data-a="all">All</button><button class="ed-b" type="button" data-a="none">None</button><button class="ed-b" type="button" data-a="grow">Grow</button><button class="ed-b" type="button" data-a="undo">Undo</button><button class="ed-b pri" type="button" data-a="done">Done</button></div>
      <div class="ed-row"><button class="ed-b" type="button" data-op="extrude">Extrude</button><button class="ed-b" type="button" data-op="inset">Inset</button><button class="ed-b" type="button" data-op="bevel">Bevel</button><button class="ed-b" type="button" data-op="push">Push</button><button class="ed-b" type="button" data-op="subdivide">Divide</button><button class="ed-b" type="button" data-op="flatten">Flatten</button><button class="ed-b" type="button" data-op="delete">Delete</button></div>
      <div class="ed-row"><label class="ed-amt"><span class="ed-hint">Amount</span><input type="range" min="-100" max="100" step="1" value="${amount}" aria-label="Amount, negative pushes in"><output>${amount}</output></label></div>`;
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.op) apply(b.dataset.op);
      else if (b.dataset.a === 'done') exit();
      else if (b.dataset.a === 'undo') undo();
      else if (b.dataset.a === 'grow') { if (sel.size) { sel = grow(model, sel); last = null; overlay(); } }
      else if (b.dataset.a === 'none') { sel.clear(); last = null; overlay(); }
      else if (b.dataset.a === 'all') { model.T.forEach((_, i) => sel.add(i)); overlay(); }
    });
    const r = bar.querySelector('input'), o = bar.querySelector('output'); r.addEventListener('input', () => { amount = +r.value; o.textContent = r.value; if (last) { cancelAnimationFrame(r._f); r._f = requestAnimationFrame(adjust); } });
    host.appendChild(bar);
  }

  function enter() {
    const o = objById(S.sel); if (!o) { toast('Select an object to edit.', 2500); return false; }
    mesh = findMesh(o); if (!mesh) { toast('Edit mode needs a mesh. Characters with a skeleton are not supported yet.', 3500); return false; }
    if (mesh.geometry.attributes.position.count > 120000) { toast('This mesh is too dense to edit here (over 120,000 points).', 3500); mesh = null; return false; }
    begin && begin(o); mesh = findMesh(o); obj = o; last = null; load(); sel = new Set(); hist = []; active = true; document.body.dataset.edit = '1';
    if (S.gizmo) S._edGizmo = S.gizmo; try { window.__setTool && window.__setTool(null); } catch (e) {}
    ui(); overlay(); controls.enabled = true; setTimeout(() => window.__frameEdit && window.__frameEdit(o), 700);
    if (matchMedia('(min-width:600px) and (max-width:899px) and (orientation:landscape)').matches) { try { document.getElementById('expand') && !document.getElementById('stage').classList.contains('expanded') && document.getElementById('expand').click(); } catch (e) {} }
    toast('Edit mode: tap faces, then Extrude, Inset or Bevel.', 3200); return true;
  }
  function exit() {
    if (!active) return; active = false; const done = obj, changed = hist.length; delete document.body.dataset.edit;
    clearOverlay(); if (bar) { bar.remove(); bar = null; }
    if (obj && mesh) { mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere(); }
    try { window.__setTool && S._edGizmo && window.__setTool(S._edGizmo); } catch (e) {}
    obj = mesh = model = null; if (changed && commit) commit(done); markDirty && markDirty();
  }
  return {
    get active() { return active; },
    get obj() { return obj; },
    toggle() { return active ? (exit(), false) : enter(); },
    enter, exit, undo,
    pick(e) { return active ? pickFace(e) : false; },
    selected: selectedTris,
  };
}
