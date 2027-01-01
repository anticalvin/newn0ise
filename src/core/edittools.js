// Editing power tools on top of the editor: drag things across the scene, move a whole selection with one gizmo, copy and paste, drop to the ground, repeat in a pattern,
// lock and hide. Nothing here owns scene state: each tool ends in ordinary entity commands inside one core.batch, so it is one undo step.
import * as THREE from 'three';
const r3 = v => Math.round(v * 1000) / 1000, D2R = Math.PI / 180, CLIP = 'n0.core.clipboard';
export const REPEAT_MAX = 200;

// where copies go, as offsets from the original and a turn in radians. The original itself is not in the list.
export function pattern(o) {
  const out = [], n = Math.max(1, Math.min(REPEAT_MAX, Math.round(o.count)));
  if (o.kind === 'line') for (let i = 1; i < n; i++) out.push({ at: o.step.map(v => v * i), yaw: (o.turn || 0) * D2R * i });
  else if (o.kind === 'grid') { const m = Math.max(1, Math.round(o.rows)); for (let z = 0; z < m; z++) for (let x = 0; x < n; x++) if ((x || z) && out.length < REPEAT_MAX) out.push({ at: [x * o.step[0], 0, z * o.step[2]], yaw: 0 }); }
  else if (o.kind === 'circle') for (let i = 1; i < n; i++) { const a = i / n * Math.PI * 2; out.push({ at: [Math.sin(a) * o.radius, 0, (Math.cos(a) - 1) * o.radius], yaw: o.face === false ? 0 : a }); }   // the original is on the circle, and its centre is behind it
  return out;
}
// a list of records cut out of a level, with every parent before its children and places measured from the middle of the outer ones
export function clip(E, ids) {
  const roots = ids.filter(id => { for (let r = E.recs.get(id); r?.parent; r = E.recs.get(r.parent)) if (ids.includes(r.parent)) return false; return E.recs.has(id); }), list = [];
  const add = (id, parent) => { const r = structuredClone(E.recs.get(id)); list.push({ old: id, parent, prefab: r.prefab, parameters: r.parameters, components: r.components, tags: r.tags || [], name: r.name, position: r.transform.position, rotation: r.transform.rotation, scale: r.transform.scale, ...(r.state ? { state: r.state } : {}) }); for (const c of E.recs.values()) if (c.parent === id) add(c.id, id); };
  for (const id of roots) add(id, null); const top = list.filter(r => r.parent === null), mid = [0, 1, 2].map(i => top.reduce((s, r) => s + r.position[i], 0) / (top.length || 1)); if (top.length) mid[1] = Math.min(...top.map(r => r.position[1])); return { v: 1, mid, list };
}

export function createEditTools(app, ed, x) {
  const { S, E, core, gizmo, objOf, pick, scene } = { S: ed.S, E: app.entities, core: app.core, scene: app.scene, ...x }, T = { hidden: new Set(), at: null }, locked = id => !!E.recs.get(id)?.tags?.includes('locked');
  const say = m => app.ui.toast(m), done = () => { app.ui.updHist(); app.ui.refreshPanel?.(); app.bump?.(); };
  // one undo step; if any part is refused, the whole step is taken back
  function step(label, cmds) { let bad = null; const ids = []; core.batch(label, () => { for (const c of cmds) { const r = core.exec(typeof c === 'function' ? c(ids) : c); if (!r.ok) { bad = r.msg; break; } ids.push(r.entity?.id || c.id); } }); if (bad) { if (ids.length) core.undo(); say(bad); return null; } done(); return ids; }
  const tops = ids => ids.filter(id => { for (let r = E.recs.get(id); r?.parent; r = E.recs.get(r.parent)) if (ids.includes(r.parent)) return false; return E.recs.has(id); });
  const euler = q => { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return [r3(e.x), r3(e.y), r3(e.z)]; };

  // ---------- copies ----------
  function put(c, moves, label) {   // moves: [{at, yaw}] from the clip's middle
    const cmds = [], where = []; if (c.list.length * moves.length > 400) { say('That is more than 400 objects at once. Choose fewer.'); return null; }
    for (const m of moves) { const map = new Map(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), m.yaw || 0);
      for (const r of c.list) { const n = cmds.length; map.set(r.old, n); let p = r.position, rot = r.rotation; if (r.parent === null) { where.push(n); const v = new THREE.Vector3(p[0] - c.mid[0], p[1] - c.mid[1], p[2] - c.mid[2]).applyQuaternion(q); p = [v.x + c.mid[0] + m.at[0], v.y + c.mid[1] + m.at[1], v.z + c.mid[2] + m.at[2]].map(r3); rot = euler(q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')))); }
        cmds.push(ids => ({ cmd: 'entity.create', prefab: r.prefab, parameters: structuredClone(r.parameters), components: structuredClone(r.components), position: p, rotation: rot, scale: r.scale, tags: r.tags.filter(t => t !== 'locked'), ...(r.name ? { name: r.name } : {}), ...(r.state ? { state: structuredClone(r.state) } : {}), ...(r.parent === null ? {} : { parent: ids[map.get(r.parent)] }) })); } }
    const ids = step(label, cmds); return ids && where.map(i => ids[i]);
  }
  const copy = () => { if (!S.sel.length) return false; const c = clip(E, S.sel); T.clip = c; try { localStorage.setItem(CLIP, JSON.stringify(c)); } catch (e) { /* too big to keep for another level: this one still works */ } say(S.sel.length === 1 ? 'Copied' : S.sel.length + ' things copied'); return true; };
  function paste() { let c = T.clip; if (!c) try { c = JSON.parse(localStorage.getItem(CLIP)); } catch (e) { /* nothing usable */ } if (!c?.list?.length) { say('Nothing to paste yet.'); return null; } const p = T.at || app.focusPoint?.() || { x: c.mid[0], y: c.mid[1], z: c.mid[2] }, g = S.grid || 0, s = v => g ? Math.round(v / g) * g : v, ids = put(c, [{ at: [s(p.x) - c.mid[0], p.y - c.mid[1], s(p.z) - c.mid[2]], yaw: 0 }], 'Paste'); if (ids) ed.select(ids); return ids; }
  function duplicate(off) { if (!S.sel.length) return []; const g = S.grid || 1, ids = put(clip(E, S.sel), [{ at: off || [g, 0, g], yaw: 0 }], 'Duplicate'); if (ids) ed.select(ids); return ids || []; }
  function repeat(o) { const ids = put(clip(E, S.sel), pattern(o), 'Repeat'); if (ids) ed.select([...S.sel, ...ids]); return ids; }

  // ---------- drop to whatever is underneath ----------
  function drop() {
    const ids = tops(S.sel).filter(id => !locked(id)), own = new Set(ids.map(objOf)), rc = new THREE.Raycaster(), cmds = [], box = new THREE.Box3(), dn = new THREE.Vector3(0, -1, 0), mine = o => { for (; o; o = o.parent) if (own.has(o)) return true; return false; }, seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const id of ids) {
      const o = objOf(id); o.updateWorldMatrix(true, true); box.setFromObject(o); const p = o.getWorldPosition(new THREE.Vector3()), b = box.isEmpty() ? p.y : box.min.y, top = (box.isEmpty() ? p.y : box.max.y), w = box.isEmpty() ? 0 : (box.max.x - box.min.x) * .4, d = box.isEmpty() ? 0 : (box.max.z - box.min.z) * .4, cx = box.isEmpty() ? p.x : (box.min.x + box.max.x) / 2, cz = box.isEmpty() ? p.z : (box.min.z + box.max.z) / 2; let y = -Infinity;
      for (const [u, v] of [[0, 0], [w, d], [-w, d], [w, -d], [-w, -d]]) { y = Math.max(y, app.terrain.hAt(cx + u, cz + v)); rc.set(new THREE.Vector3(cx + u, top + .05, cz + v), dn); const h = rc.intersectObject(E.group, true).find(h => !mine(h.object) && seen(h.object) && h.point.y <= b + .35); if (h) y = Math.max(y, h.point.y); }
      const q = o.position.clone(); q.y += (y - b) / (o.parent?.getWorldScale(new THREE.Vector3()).y || 1); if (Math.abs(y - b) > 1e-3) cmds.push({ cmd: 'entity.set', id, position: q.toArray().map(r3) });
    }
    if (!cmds.length) return say('Already on the ground.'); step('Drop to ground', cmds);
  }
  const nudge = (dx, dy, dz) => { const ids = tops(S.sel).filter(id => !locked(id)); if (ids.length) step('Move', ids.map(id => { const p = E.recs.get(id).transform.position; return { cmd: 'entity.set', id, position: [r3(p[0] + dx), r3(p[1] + dy), r3(p[2] + dz)] }; })); };

  // ---------- lock and hide ----------
  function lock(on = !S.sel.every(locked)) { const ids = S.sel.slice(); if (step(on ? 'Lock' : 'Unlock', ids.map(id => ({ cmd: 'entity.set', id, tags: [...(E.recs.get(id).tags || []).filter(t => t !== 'locked'), ...(on ? ['locked'] : [])] })))) say(on ? 'Locked. Choose it in the Scene list to unlock it.' : 'Unlocked'); refresh(); }
  const veil = on => { for (const id of T.hidden) { const o = objOf(id); if (o) o.visible = on ? false : E.recs.get(id).components.render?.visible !== false; } };
  function hide() { if (!S.sel.length) return; for (const id of S.sel) T.hidden.add(id); veil(true); ed.select([]); say('Hidden while you edit. It still shows in Play.'); }
  const showAll = () => { veil(false); const n = T.hidden.size; T.hidden.clear(); app.bump?.(); done(); return n; };

  // ---------- one gizmo for many things, and for dragging ----------
  const pivot = new THREE.Object3D(); pivot.name = 'edit-pivot'; scene.add(pivot); let hold = null;
  const grab = ids => { hold = { ids: tops(ids).filter(id => !locked(id) && objOf(id)), from: null, w: [] }; pivot.updateMatrixWorld(true); hold.from = pivot.matrixWorld.clone().invert(); hold.w = hold.ids.map(id => { const o = objOf(id); o.updateWorldMatrix(true, false); return o.matrixWorld.clone(); }); return hold; };
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), C = new THREE.Vector3();
  function follow() { if (!hold) return; pivot.updateMatrixWorld(true); const d = M.multiplyMatrices(pivot.matrixWorld, hold.from).clone(); hold.ids.forEach((id, i) => { const o = objOf(id); if (!o) return; const w = d.clone().multiply(hold.w[i]); if (o.parent) w.premultiply(o.parent.matrixWorld.clone().invert()); w.decompose(P, Q, C); o.position.copy(P); o.quaternion.copy(Q); o.scale.copy(C); }); app.bump?.(); }
  function letGo(label) {
    const h = hold; hold = null; if (!h) return; const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-3), cmds = [];
    for (const id of h.ids) { const o = objOf(id), t = E.recs.get(id)?.transform; if (!o || !t) continue; const n = { position: o.position.toArray().map(r3), rotation: euler(o.quaternion), scale: o.scale.toArray().map(v => Math.max(.01, r3(v))) }; if (near(n.position, t.position) && near(n.rotation, t.rotation) && near(n.scale, t.scale)) continue; cmds.push({ cmd: 'entity.set', id, ...n }); }
    if (cmds.length && !step(label, cmds)) for (const id of h.ids) E.apply(E.recs.get(id), objOf(id)); refresh();
  }
  function back() { const h = hold; hold = null; if (h) for (const id of h.ids) { const r = E.recs.get(id), o = objOf(id); if (r && o) E.apply(r, o); } }
  function centre() { const b = new THREE.Box3(); for (const id of S.sel) { const o = objOf(id); if (o) b.expandByObject(o); } if (b.isEmpty()) return false; b.getCenter(pivot.position); pivot.position.y = b.min.y; pivot.quaternion.identity(); pivot.scale.set(1, 1, 1); pivot.updateMatrixWorld(true); return true; }
  const refresh = () => x.refresh();
  gizmo.addEventListener('objectChange', () => { if (gizmo.object === pivot) follow(); });

  // drag what is under the pointer over the ground and over other things. Option makes a copy and drags that
  let go = null;
  function dragStart(e, h) { if (locked(h.id)) return false; go = { x: e.clientX, y: e.clientY, id: h.id, p: h.p.clone(), alt: e.altKey, on: false }; return true; }
  function dragMove(e) {
    if (!go) return false; if (!go.on) { if (Math.hypot(e.clientX - go.x, e.clientY - go.y) < 6) return true; go.on = true; if (go.alt) { const ids = duplicate([0, 0, 0]); if (!ids.length) { go = null; return true; } go.copied = true; } centre(); grab(S.sel); if (!hold.ids.length) { go = null; hold = null; return true; } go.pv = pivot.position.clone(); gizmo.visible = false; }
    const self = new Set(hold.ids.map(objOf)), h = pick(e, o => { for (; o; o = o.parent) if (self.has(o)) return false; return true; }); if (!h) return true; const g = S.grid, s = v => g ? Math.round(v / g) * g : v, up = h.n.y > .5; if (go.base === undefined) go.base = pick({ clientX: go.x, clientY: go.y }, o => { for (; o; o = o.parent) if (self.has(o)) return false; return true; })?.p || go.p;
    pivot.position.set(go.pv.x + s(h.p.x - go.base.x), up ? go.pv.y + h.p.y - go.base.y : pivot.position.y, go.pv.z + s(h.p.z - go.base.z)); follow(); x.outline(); return true;
  }
  function dragEnd() { if (!go) return false; const w = go; go = null; if (w.on) { letGo(w.copied ? 'Move copy' : 'Move'); if (w.copied) core.group(2, 'Copy'); app.ui.updHist(); } return w.on ? 'moved' : 'click'; }
  // box select: Cmd-drag (Ctrl on Windows) draws a rectangle, and everything whose middle is inside it is selected
  let bx = null; const inBox = (ids, l, t, r, b) => { const c = app.renderer.domElement.getBoundingClientRect(), v = new THREE.Vector3(), bb = new THREE.Box3(); return ids.filter(id => { const o = objOf(id); if (!o || !o.visible || locked(id)) return false; bb.setFromObject(o); if (bb.isEmpty()) o.getWorldPosition(v); else bb.getCenter(v); v.project(app.camera); if (v.z > 1 || v.z < -1) return false; const x = c.left + (v.x + 1) / 2 * c.width, y = c.top + (1 - v.y) / 2 * c.height; return x >= l && x <= r && y >= t && y <= b; }); };
  function boxStart(e) { const d = document.createElement('div'); d.className = 'eb-box'; d.hidden = true; document.body.append(d); bx = { x: e.clientX, y: e.clientY, d, add: e.shiftKey, x2: e.clientX, y2: e.clientY }; }
  function boxMove(e) { if (!bx) return false; bx.x2 = e.clientX; bx.y2 = e.clientY; const s = bx.d.style; bx.d.hidden = false; s.left = Math.min(bx.x, bx.x2) + 'px'; s.top = Math.min(bx.y, bx.y2) + 'px'; s.width = Math.abs(bx.x2 - bx.x) + 'px'; s.height = Math.abs(bx.y2 - bx.y) + 'px'; return true; }
  function boxEnd(cancel) { if (!bx) return false; const w = bx; bx = null; w.d.remove(); if (!cancel && Math.hypot(w.x2 - w.x, w.y2 - w.y) > 5) ed.select(inBox([...E.recs.values()].filter(r => !r.parent).map(r => r.id), Math.min(w.x, w.x2), Math.min(w.y, w.y2), Math.max(w.x, w.x2), Math.max(w.y, w.y2)), w.add); return true; }
  return Object.assign(T, { boxStart, boxMove, boxEnd, copy, paste, duplicate, repeat, drop, nudge, lock, locked, hide, showAll, veil, pivot, centre, grab, letGo, back: () => { go = null; boxEnd(true); back(); }, get holding() { return !!hold; }, dragStart, dragMove, dragEnd, get dragging() { return !!go?.on; } });
}
