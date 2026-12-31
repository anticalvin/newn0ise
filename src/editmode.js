/* Edit mode for the 3D page: tap faces, edges or points of the selected object, drag them with the handles, or Extrude, Inset, Bevel, Slice, Bridge, Fill and more.
   Geometry maths lives in polyedit.js. This file is the three.js side: picking, the highlight, the toolbar and its own undo. */
import {loopCut, fromBuffers, faceGroups, extrude, inset, bevel, push, remove, subdivide, flatten, grow, shortestEdge, toBuffers, slice, bridge, fill, linked, movePoints, weld, flip, relax} from './polyedit.js';
import {carryUV} from './unwrap.js';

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
.ed-seg{display:flex;flex:none;border:1px solid rgba(255,255,255,.2);border-radius:22px;overflow:hidden}.ed-seg .ed-b{border:0;border-radius:0;padding:0 12px}
.ed-box{position:absolute;z-index:59;border:1px solid #f2efe9;background:rgba(242,239,233,.12);pointer-events:none}
body[data-edit] #objbar{display:none!important}
`;

export function createEditMode({THREE, S, scene, camera, canvas, controls, toast, objById, markDirty, selectObj, host, begin, commit, tc, inInspectionView}) {
  let uvs = null, active = false, obj = null, mesh = null, model = null, fg = null, order = null, sel = new Set(), hist = [], hl = null, wire = null, amount = 20, bar = null, last = null, mode = 'face', pts = new Set(), edges = [], dots = null, tool = null, drag = null, boxing = null, side = 0;
  const proxy = new THREE.Object3D(); proxy.userData.noRender = true; const pair = (a, b) => a < b ? a + '_' + b : b + '_' + a;
  let said = false, picked = new Set();   /* chosen edges, as 'a_b' */
  const ray = new THREE.Raycaster();
  if (!document.getElementById('ed-css')) { const s = document.createElement('style'); s.id = 'ed-css'; s.textContent = CSS; document.head.appendChild(s); }

  function findMesh(o) {
    let best = null, n = 0;
    o.holder.traverse(m => { if (m.isMesh && !m.userData.editOverlay && !m.isSkinnedMesh && m.geometry && m.geometry.attributes.position && (!inInspectionView||inInspectionView(o,m))) { const c = m.geometry.attributes.position.count; if (c > n) { n = c; best = m; } } });
    return best;
  }
  function load() {
    const g = mesh.geometry, idx = g.index, groups = g.groups && g.groups.length ? g.groups : null;
    const mat = t => { if (!groups) return 0; const at = t * 3; for (const gr of groups) if (at >= gr.start && at < gr.start + gr.count) return gr.materialIndex; return 0; };
    model = fromBuffers(g.attributes.position.array, idx ? idx.array : null, mat);
    { const L = g.userData.loops; if (Array.isArray(L)) { const at = new Map(model.P.map((p, i) => [p.map(x => x.toFixed(5)).join(), i])); model.E = new Set(L.map(([a, b]) => [at.get(a), at.get(b)]).filter(p => p[0] != null && p[1] != null).map(([a, b]) => pair(a, b))); } }
    fg = faceGroups(model); uvs = null; if (g.attributes.uv) { const U = g.attributes.uv, f = new Float32Array(model.T.length * 6), tri = (s, k) => idx ? idx.getX(s * 3 + k) : s * 3 + k; model.src.forEach((s, i) => { for (let k = 0; k < 3; k++) { const v = tri(s, k); f[i * 6 + k * 2] = U.getX(v); f[i * 6 + k * 2 + 1] = U.getY(v); } }); uvs = {P: model.P.map(p => p.slice()), T: model.T.map(t => t.slice()), U: f}; }
    order = new Array(model.nSrc).fill(-1); model.src.forEach((s, i) => { order[s] = i; });
  }
  const size = () => { mesh.geometry.computeBoundingBox(); return mesh.geometry.boundingBox.getSize(new THREE.Vector3()).length(); };

  function build(full) {
    const b = toBuffers(model), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
    for (const gr of b.groups) geo.addGroup(gr.start, gr.count, gr.materialIndex);
    if (uvs && (full || uvs.T.length * model.T.length < 6e6)) { const U = carryUV(uvs, uvs.U, model), f = new Float32Array(b.order.length * 6); b.order.forEach((t, i) => { for (let k = 0; k < 6; k++) f[i * 6 + k] = U[t * 6 + k]; }); geo.setAttribute('uv', new THREE.BufferAttribute(f, 2)); }   // the texture stays where it was
    if (model.E?.size) geo.userData.loops = [...model.E].map(k => k.split('_').map(v => model.P[+v].map(x => x.toFixed(5)).join()));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    order = b.order;
    const old = mesh.geometry; mesh.geometry = geo; old.dispose();
    fg = faceGroups(model);
    overlay(); markDirty && markDirty();
  }
  function clearOverlay() { for (const n of [hl, wire, dots]) if (n) { n.parent && n.parent.remove(n); n.geometry.dispose(); n.material.dispose(); } hl = wire = dots = null; }
  function overlay() {
    clearOverlay();
    /* every face outline, so the faces can be seen and tapped */
    edges = []; const e = [], seen = new Set();
    model.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) { const a = tr[k], b = tr[(k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) continue; seen.add(key); } });
    const twin = new Map(); model.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) twin.set(tr[k] + '_' + tr[(k + 1) % 3], t); });
    seen.clear();
    model.T.forEach((tr, t) => { for (let k = 0; k < 3; k++) { const a = tr[k], b = tr[(k + 1) % 3], o = twin.get(b + '_' + a); if (o != null && fg.id[o] === fg.id[t]) continue; const key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) continue; seen.add(key); edges.push([a, b]); e.push(...model.P[a], ...model.P[b]); } });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(e, 3));
    wire = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({color: 0xf2efe9, transparent: true, opacity: .55, depthTest: true}));
    wire.userData.editOverlay = true; wire.userData.noRender = true; wire.raycast = () => {}; wire.renderOrder = 5; mesh.add(wire);
    const p = [];
    for (const t of sel) for (const v of model.T[t]) p.push(...model.P[v]);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    hl = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({color: 0xff9a4d, transparent: true, opacity: .55, depthTest: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2}));
    hl.userData.editOverlay = true; hl.userData.noRender = true; hl.raycast = () => {}; hl.renderOrder = 6; mesh.add(hl);
    if (mode !== 'face') { const on = active_(), all = new Set(edges.flat()), P3 = [], C3 = []; if (mode === 'point') { for (const v of all) if (!on.has(v)) { P3.push(...model.P[v]); C3.push(.95, .93, .9); } } for (const v of on) { P3.push(...model.P[v]); C3.push(1, .55, .2); }
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); dg.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); dots = new THREE.Points(dg, new THREE.PointsMaterial({size: 9, sizeAttenuation: false, vertexColors: true, depthTest: true, transparent: true}));
      if (picked.size) { const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...picked].flatMap(k => k.split('_').flatMap(v => model.P[+v])), 3)), new THREE.LineBasicMaterial({color: 0xff9a4d, depthTest: false, transparent: true})); l.raycast = () => {}; l.renderOrder = 7; l.userData = {editOverlay: true, noRender: true}; dots.add(l); }
      dots.userData.editOverlay = true; dots.userData.noRender = true; dots.raycast = () => {}; dots.renderOrder = 7; mesh.add(dots); }
    if (!drag) handles(); paint();
  }
  /* the points a drag moves: the chosen points, the ends of the chosen edges, or the corners of the chosen faces */
  function active_() { return mode === 'point' ? pts : mode === 'edge' ? new Set([...picked].flatMap(k => k.split('_').map(Number))) : new Set([...sel].flatMap(t => model.T[t])); }
  function forget() { pts = new Set(); picked = new Set(); }
  function handles() {
    if (!tc) return; const v = tool ? [...active_()] : []; if (!v.length) { if (tc.object === proxy) tc.detach(); return; }
    const c = [0, 1, 2].map(k => { let lo = Infinity, hi = -Infinity; for (const i of v) { const x = model.P[i][k]; if (x < lo) lo = x; if (x > hi) hi = x; } return (lo + hi) / 2; });
    mesh.add(proxy); proxy.position.set(...c); proxy.rotation.set(0, 0, 0); proxy.scale.set(1, 1, 1); proxy.updateMatrix(); proxy.updateMatrixWorld(true); S.gizmo = tool; tc.attach(proxy); tc.setMode(tool);
  }
  function setTool(t) { tool = tool === t ? null : t; if (!tool) { S.gizmo = null; if (tc?.object === proxy) tc.detach(); } handles(); paint(); markDirty && markDirty(true); if (tool && !active_().size) toast('Now tap what you want to move.', 2000); }
  if (tc) {
    tc.addEventListener('mouseDown', () => { if (!active || tc.object !== proxy || (inInspectionView&&!inInspectionView(obj,mesh))) return; snap(); last = null; proxy.updateMatrix(); drag = {base: model, points: [...active_()], inv: proxy.matrix.clone().invert(), moved: false}; });
    tc.addEventListener('objectChange', () => { if (!drag) return; drag.moved = true; cancelAnimationFrame(drag.f); drag.f = requestAnimationFrame(follow); });
    tc.addEventListener('mouseUp', () => { if (!drag) return; const d = drag; cancelAnimationFrame(d.f); if (d.moved) follow(); drag = null; if (d.moved) build(); else hist.pop(); });
  }
  /* while a finger drags, only the corner positions are rewritten; normals and faces follow when it lets go */
  function follow() { if (!drag) return; proxy.updateMatrix(); model = movePoints(drag.base, drag.points, proxy.matrix.clone().multiply(drag.inv).elements).mesh; const p = mesh.geometry.attributes.position; if (mesh.geometry.index || p.count !== order.length * 3) { build(); return; } order.forEach((t, i) => { for (let k = 0; k < 3; k++) p.setXYZ(i * 3 + k, ...model.P[model.T[t][k]]); }); p.needsUpdate = true; if (model.T.length < 8000) overlay(); markDirty && markDirty(true); }

  /* screen picking for points and edges: the nearest one that is not hidden behind the shape */
  function screen(p, r) { const v = new THREE.Vector3(...p).applyMatrix4(mesh.matrixWorld), d = v.distanceTo(camera.position); v.project(camera); return {x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, z: v.z, d}; }
  function visible(p) { const v = new THREE.Vector3(...p).applyMatrix4(mesh.matrixWorld), d = v.distanceTo(camera.position); ray.set(camera.position, v.sub(camera.position).normalize()); const h = ray.intersectObject(mesh, false)[0]; return !h || h.distance > d * .995 - 1e-6; }
  function pickNear(e) {
    const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, reach = e.pointerType === 'mouse' ? 16 : 30, near = [];
    if (mode === 'point') for (const v of new Set(edges.flat())) { const s = screen(model.P[v], r), d = Math.hypot(s.x - mx, s.y - my); if (s.z < 1 && d < reach) near.push([d, v, model.P[v]]); }
    if (mode === 'edge') for (const [a, b] of edges) { const A = screen(model.P[a], r), B = screen(model.P[b], r); if (A.z > 1 || B.z > 1) continue; const l = (B.x - A.x) ** 2 + (B.y - A.y) ** 2, t = l ? Math.max(0, Math.min(1, ((mx - A.x) * (B.x - A.x) + (my - A.y) * (B.y - A.y)) / l)) : 0, d = Math.hypot(A.x + (B.x - A.x) * t - mx, A.y + (B.y - A.y) * t - my); if (d < reach) near.push([d, pair(a, b), model.P[a].map((x, k) => x + (model.P[b][k] - x) * t)]); }
    near.sort((a, b) => a[0] - b[0]); const hit = near.slice(0, 12).find(q => visible(q[2])); if (!hit) return false; const l = mode === 'point' ? pts : picked; l.has(hit[1]) ? l.delete(hit[1]) : l.add(hit[1]); last = null; overlay(); return true;
  }
  /* Loop: carry on along each chosen edge while the next one runs nearly straight on */
  function loop() {
    const at = new Map(); for (const [a, b] of edges) { (at.get(a) || at.set(a, []).get(a)).push(b); (at.get(b) || at.set(b, []).get(b)).push(a); } const dir = (a, b) => new THREE.Vector3(...model.P[b]).sub(new THREE.Vector3(...model.P[a])).normalize();
    for (const k of [...picked]) for (const [s, t] of [k.split('_').map(Number), k.split('_').map(Number).reverse()]) { let a = s, b = t, n = 0; while (n++ < 4000) { const d = dir(a, b); let best = null, c = .5; for (const v of at.get(b)) if (v !== a) { const x = d.dot(dir(b, v)); if (x > c) { c = x; best = v; } } if (best == null || picked.has(pair(b, best))) break; picked.add(pair(b, best)); a = b; b = best; } } overlay();
  }
  function boxTool() {
    if (boxing) { boxing(); return; } controls.enabled = false; let from = null, box = null; const r = () => canvas.getBoundingClientRect();
    const down = e => { e.stopImmediatePropagation(); e.preventDefault(); from = [e.clientX, e.clientY]; canvas.setPointerCapture?.(e.pointerId); box = document.createElement('div'); box.className = 'ed-box'; host.appendChild(box); draw(e); }, draw = e => { const h = host.getBoundingClientRect(); Object.assign(box.style, {left: Math.min(from[0], e.clientX) - h.left + 'px', top: Math.min(from[1], e.clientY) - h.top + 'px', width: Math.abs(e.clientX - from[0]) + 'px', height: Math.abs(e.clientY - from[1]) + 'px'}); };
    const move = e => { if (!from) return; e.stopImmediatePropagation(); draw(e); }, up = e => { if (!from) return; e.stopImmediatePropagation(); const q = r(), x0 = Math.min(from[0], e.clientX) - q.left, x1 = Math.max(from[0], e.clientX) - q.left, y0 = Math.min(from[1], e.clientY) - q.top, y1 = Math.max(from[1], e.clientY) - q.top, inside = p => { const s = screen(p, q); return s.z < 1 && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; }; from = null; if (e.type !== 'pointercancel') {
      if (mode === 'point') for (const v of new Set(edges.flat())) { if (inside(model.P[v])) pts.add(v); } else if (mode === 'edge') { for (const [a, b] of edges) if (inside(model.P[a]) && inside(model.P[b])) picked.add(pair(a, b)); } else { const face = new Map(); model.T.forEach((t, i) => { const ok = t.every(v => inside(model.P[v])); face.set(fg.id[i], (face.get(fg.id[i]) ?? true) && ok); }); fg.id.forEach((id, i) => { if (face.get(id)) sel.add(i); }); } last = null; } boxing(); overlay(); };
    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]; for (const [n, f] of on) canvas.addEventListener(n, f, true);
    boxing = () => { for (const [n, f] of on) canvas.removeEventListener(n, f, true); box?.remove(); controls.enabled = true; boxing = null; paint(); }; paint(); toast('Drag a box around what you want.', 2000);
  }

  function selectedTris() { return sel; }
  function pickFace(e) {
    if(inInspectionView&&!inInspectionView(obj,mesh))return false;
    if (mode !== 'face') return pickNear(e);
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), camera);
    const hit = ray.intersectObject(mesh, false)[0];
    if (!hit || hit.faceIndex == null) return false;
    const t = order[hit.faceIndex]; if (t == null || t < 0) return false;
    const f = fg.id[t], tris = []; fg.id.forEach((id, i) => { if (id === f) tris.push(i); });
    const on = tris.every(i => sel.has(i)); for (const i of tris) on ? sel.delete(i) : sel.add(i); last = null;
    overlay(); return true;
  }

  function snap() { hist.push({E: model.E, P: model.P.map(p => p.slice()), T: model.T.map(t => t.slice()), M: model.M.slice(), sel: [...sel], pts: [...pts], picked: [...picked]}); if (hist.length > 40) hist.shift(); }
  function apply(kind, again) {
    if(inInspectionView&&!inInspectionView(obj,mesh)){toast('End inspection or show this mesh before editing.');return;}
    const free = kind === 'fill' || kind.startsWith('slice'), chosen = active_();
    if (!free && !chosen.size) { toast(`Tap ${mode === 'edge' ? 'an edge' : 'a ' + mode} first, then pick a tool.`, 2800); return; }
    const sz = size(), a = amount / 200 * sz, tris = new Set(mode === 'face' ? sel : []);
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
      else if (kind === 'bridge') res = bridge(model, tris); else if (kind === 'fill') res = fill(model, tris); else if (kind === 'flip') res = flip(model, tris);
      else if (kind === 'loopcut') { let k = [...picked].at(-1); const [x, y] = k.split('_').map(Number); res = loopCut(model, x, y, .5 + (last === 'loopcut' ? amount : 0) / 200 * .96); if (last !== 'loopcut') { amount = 0; const r = bar.querySelector('input'); r.value = 0; bar.querySelector('output').textContent = 0; } }
      else if (kind === 'relax') { res = relax(model, chosen); res.sel = tris; } else if (kind === 'join') { res = weld(model, chosen); }
      else if (kind === 'erase') { const gone = new Set(); model.T.forEach((t, i) => { if (mode === 'edge' ? [0, 1, 2].some(k => picked.has(pair(t[k], t[(k + 1) % 3]))) : t.some(v => chosen.has(v))) gone.add(i); }); res = remove(model, gone); }
      else if (kind.startsWith('slice')) { const k = 'xyz'.indexOf(kind[5]), b = mesh.geometry.boundingBox, lo = b.min.getComponent(k), hi = b.max.getComponent(k), at = [0, 0, 0]; at[k] = (lo + hi) / 2 + (hi - lo) / 2 * Math.max(-.98, Math.min(.98, amount / 100)); res = slice(model, at, [0, 1, 2].map(j => +(j === k)), {keep: side, sel: side ? null : tris}); if (!side) res.sel = tris.size ? res.sel : new Set(); }
    } catch (err) { toast('That edit did not work on this shape: ' + (err.message || err), 4000); return; }
    snap(); if (!res.mesh.E) res.mesh.E = model.E; model = res.mesh; sel = res.sel; last = ['extrude', 'inset', 'bevel', 'push', 'loopcut'].includes(kind) || kind.startsWith('slice') ? kind : null; if (kind !== 'relax') forget(); if (res.points) pts = mode === 'point' ? new Set([...res.points]) : pts; build(); if (kind === 'loopcut') { picked = new Set(edges.filter(([a, b]) => res.points.has(a) && res.points.has(b)).map(([a, b]) => pair(a, b))); overlay(); if (!said) { said = true; toast('Slide Amount to move the new loop.', 2400); } }
  }
  /* moving the amount after a tool redoes that tool, so you can see the size you are choosing */
  function adjust() { if (!last) return; const h = hist.pop(); if (!h) return; model = {P: h.P, T: h.T, M: h.M, E: h.E}; sel = new Set(h.sel); pts = new Set(h.pts); picked = new Set(h.picked); if (last.startsWith('slice')) { const b = new THREE.Box3(); for (const p of model.P) b.expandByPoint(new THREE.Vector3(...p)); mesh.geometry.boundingBox = b; } apply(last); }
  function undo() { last = null; const h = hist.pop(); if (!h) { toast('Nothing to undo in edit mode.', 2000); return; } model = {P: h.P, T: h.T, M: h.M, E: h.E}; sel = new Set(h.sel); pts = new Set(h.pts); picked = new Set(h.picked); build(); }

  function paint() {
    if (!bar) return;
    let n = new Set(); for (const t of sel) n.add(fg.id[t]); if (mode === 'point') n = pts; if (mode === 'edge') n = picked;
    bar.querySelector('.ed-hint').textContent = n.size ? n.size + ' ' + mode + (n.size === 1 ? '' : 's') + ' selected' : `Tap ${mode}s to select them`;
    bar.querySelectorAll('[data-op]').forEach(b => { b.disabled = !n.size && !/^(fill|slice)/.test(b.dataset.op); b.hidden = !b.dataset.for.includes(mode[0]); });
    bar.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode)); bar.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool)); bar.querySelector('[data-a=box]').setAttribute('aria-pressed', !!boxing); bar.querySelector('[data-a=loop]').hidden = mode !== 'edge'; bar.querySelector('[data-a=side]').textContent = ['Keep both', 'Keep far side', 'Keep near side'][side === 0 ? 0 : side > 0 ? 1 : 2];
    bar.querySelector('[data-a=undo]').disabled = !hist.length;
  }
  function ui() {
    bar = document.createElement('div'); bar.className = 'ed-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Edit mode');
    const op = (id, label, where = 'f') => `<button class="ed-b" type="button" data-op="${id}" data-for="${where}">${label}</button>`, act = (id, label) => `<button class="ed-b" type="button" data-a="${id}">${label}</button>`;
    bar.innerHTML = `<div class="ed-row"><span class="ed-seg" role="group" aria-label="What to select">${['face', 'edge', 'point'].map(m => `<button class="ed-b" type="button" data-mode="${m}">${m[0].toUpperCase() + m.slice(1)}s</button>`).join('')}</span><span class="ed-hint" role="status"></span><span style="flex:1"></span>${act('undo', 'Undo')}<button class="ed-b pri" type="button" data-a="done">Done</button></div>
      <div class="ed-row">${act('box', 'Box')}${act('all', 'All')}${act('none', 'None')}${act('invert', 'Invert')}${act('grow', 'Grow')}${act('linked', 'Linked')}${act('loop', 'Loop')}</div>
      <div class="ed-row">${[['translate', 'Move'], ['rotate', 'Turn'], ['scale', 'Size']].map(([t, l]) => `<button class="ed-b" type="button" data-t="${t}">${l}</button>`).join('')}${op('extrude', 'Extrude')}${op('inset', 'Inset')}${op('bevel', 'Bevel')}${op('push', 'Push')}${op('subdivide', 'Divide')}${op('bridge', 'Bridge')}${op('flatten', 'Flatten')}${op('loopcut', 'Loop cut', 'e')}${op('join', 'Join', 'ep')}${op('relax', 'Smooth', 'fep')}${op('flip', 'Flip')}${op('delete', 'Delete')}${op('erase', 'Delete', 'ep')}${op('slicex', 'Slice X', 'fep')}${op('slicey', 'Slice Y', 'fep')}${op('slicez', 'Slice Z', 'fep')}${act('side', 'Keep both')}${op('fill', 'Fill holes', 'fep')}</div>
      <div class="ed-row"><label class="ed-amt"><span class="ed-hint">Amount</span><input type="range" min="-100" max="100" step="1" value="${amount}" aria-label="Amount, negative pushes in"><output>${amount}</output></label></div>`;
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.op) apply(b.dataset.op);
      else if (b.dataset.a === 'done') exit();
      else if (b.dataset.a === 'undo') undo();
      else if (b.dataset.mode) { const was = active_(); mode = b.dataset.mode; if (mode === 'point') pts = new Set(was); if (mode === 'edge') picked = new Set(edges.filter(([a, c]) => was.has(a) && was.has(c)).map(([a, c]) => pair(a, c))); if (mode === 'face') sel = new Set(model.T.map((_, i) => i).filter(i => model.T[i].every(v => was.has(v)))); last = null; overlay(); }
      else if (b.dataset.t) setTool(b.dataset.t);
      else if (b.dataset.a === 'box') boxTool();
      else if (b.dataset.a === 'loop') loop();
      else if (b.dataset.a === 'side') { side = side === 0 ? 1 : side > 0 ? -1 : 0; if (last && last.startsWith('slice')) adjust(); paint(); }
      else { const a = b.dataset.a, every = {face: () => model.T.keys(), edge: () => edges.map(([a, c]) => pair(a, c)), point: () => edges.flat()}[mode], get = () => mode === 'face' ? sel : mode === 'edge' ? picked : pts, set = v => { const n = new Set(v); mode === 'face' ? sel = n : mode === 'edge' ? picked = n : pts = n; };
        if (a === 'none') set([]); else if (a === 'all') set(every()); else if (a === 'invert') { const was = get(); set([...new Set(every())].filter(x => !was.has(x))); }
        else { if (!get().size) return; const on = active_(), f = mode === 'face' ? sel : new Set(model.T.map((_, i) => i).filter(i => model.T[i].some(v => on.has(v)))), big = a === 'grow' ? (mode === 'face' ? grow(model, f) : f) : linked(model, f), P = new Set([...big].flatMap(t => model.T[t])); set(mode === 'face' ? big : mode === 'edge' ? edges.filter(([x, y]) => P.has(x) && P.has(y)).map(([x, y]) => pair(x, y)) : [...new Set(edges.flat())].filter(v => P.has(v))); }
        last = null; overlay(); }
    });
    const r = bar.querySelector('input'), o = bar.querySelector('output'); r.addEventListener('input', () => { amount = +r.value; o.textContent = r.value; if (last) { cancelAnimationFrame(r._f); r._f = requestAnimationFrame(adjust); } });
    host.appendChild(bar);
  }

  function enter() {
    const o = objById(S.sel); if (!o) { toast('Select an object to edit.', 2500); return false; }
    mesh = findMesh(o); if (!mesh) { toast('Edit mode needs a mesh. Characters with a skeleton are not supported yet.', 3500); return false; }
    if (mesh.geometry.attributes.position.count > 120000) { toast('This mesh is too dense to edit here (over 120,000 points).', 3500); mesh = null; return false; }
    begin && begin(o); mesh = findMesh(o); obj = o; last = null; load(); sel = new Set(); forget(); mode = 'face'; tool = null; side = 0; hist = []; active = true; document.body.dataset.edit = '1';
    if (S.gizmo) S._edGizmo = S.gizmo; try { window.__setTool && window.__setTool(null); } catch (e) {}
    ui(); overlay(); controls.enabled = true; setTimeout(() => window.__frameEdit && window.__frameEdit(o), 700);
    if (matchMedia('(min-width:600px) and (max-width:899px) and (orientation:landscape)').matches) { try { document.getElementById('expand') && !document.getElementById('stage').classList.contains('expanded') && document.getElementById('expand').click(); } catch (e) {} }
    toast('Edit mode: tap faces, edges or points, then drag them or pick a tool.', 3200); return true;
  }
  function exit() {
    if (!active) return; if (hist.length && uvs && !mesh.geometry.attributes.uv) build(true); active = false; const done = obj, changed = hist.length; delete document.body.dataset.edit;
    boxing?.(); if (tc?.object === proxy) tc.detach(); proxy.removeFromParent(); tool = null; S.gizmo = null; clearOverlay(); if (bar) { bar.remove(); bar = null; }
    if (obj && mesh) { mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere(); }
    try { window.__setTool && S._edGizmo && window.__setTool(S._edGizmo); } catch (e) {}
    obj = mesh = model = null; if (changed && commit) commit(done); markDirty && markDirty();
  }
  return {
    get active() { return active; },
    get obj() { return obj; },
    toggle() { return active ? (exit(), false) : enter(); },
    enter, exit, undo, setTool, op: apply,
    pick(e) { return active ? pickFace(e) : false; },
    selected: selectedTris,
    get state() { return active ? {mode, tool, faces: sel.size, edges: picked.size, points: pts.size, tris: model.T.length, verts: model.P.length} : null; },
  };
}
