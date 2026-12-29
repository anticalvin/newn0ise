/* Impossible light in the 3D page: an object can throw another object's shadow, or show another object in mirrors.
   o.odd = {shadow, mirror}: the id of another object, or 'none'. The render shows both (engine/crates/n0-trace/src/impossible.rs);
   the live view shows the shadow with an unseen caster, and leaves the reflection to the render. */
import {CAMERA, MIRROR, SHADOW, BOUNCE, ALL} from './film/odd.js';
const PARTS = ['shadow', 'mirror'];
export const cleanOdd = v => { const o = {}; for (const k of PARTS) if (v && (v[k] === 'none' || Number.isFinite(v[k]))) o[k] = v[k]; return Object.keys(o).length ? o : null; };

/* where `source` stands when it takes the place of `body`: same spot on the floor, same size */
export function borrow(THREE, body, source) {
  const box = h => { h.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(h); }, a = box(body.holder), b = box(source.holder); if (a.isEmpty() || b.isEmpty()) return null;
  const long = q => { const s = q.getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z, 1e-6); }, foot = q => { const c = q.getCenter(new THREE.Vector3()); c.y = q.min.y; return c; }, k = long(a) / long(b), p = foot(a), q = foot(b);
  return new THREE.Matrix4().makeScale(k, k, k).setPosition(p.x - q.x * k, p.y - q.y * k, p.z - q.z * k);
}

/* what the renderer has to place: the object itself, and the bodies its shadow and reflection borrow */
export function plan(THREE, S, o, group) {
  const odd = cleanOdd(o.odd), own = {o, rays: ALL, pre: null}; if (!odd) return [own];
  const g = group * 16, list = [], find = id => S.objs.find(x => x.id === id && x !== o); own.rays = CAMERA + BOUNCE + g;
  for (const [k, bit] of [['shadow', SHADOW], ['mirror', MIRROR]]) {
    const src = odd[k] === 'none' ? null : find(odd[k]);
    /* the object it borrowed from is gone: it gets its own back */
    if (odd[k] === undefined || (odd[k] !== 'none' && !src)) { own.rays += bit; continue; }
    const pre = src && borrow(THREE, o, src); if (pre) list.push({o: src, rays: bit + g, pre});
  }
  return [own, ...list];
}

export function createOddLight({THREE, S, scene, el, sec, toast, onChange}) {
  const root = new THREE.Group(), ghosts = new Map(), quiet = new Set(); root.name = 'odd-light'; root.userData.noRender = true; scene.add(root);
  const unseen = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
  const meshes = (h, f) => h.traverse(m => { if (m.isMesh && !m.isSplatMesh) f(m); });
  const drop = id => { const g = ghosts.get(id); if (g) { root.remove(g.holder); ghosts.delete(id); } };
  /* once a frame, and free when nobody uses it */
  function sync() {
    if (!ghosts.size && !quiet.size && !S.objs.some(o => o.odd)) return;
    const live = new Set();
    for (const o of S.objs) {
      const v = o.odd?.shadow, src = v === 'none' ? null : S.objs.find(x => x.id === v && x !== o), on = v === 'none' || !!src;
      if (on) { quiet.add(o.id); meshes(o.holder, m => { m.castShadow = false; }); } else if (quiet.delete(o.id)) meshes(o.holder, m => { m.castShadow = !!S.shadows; });
      if (!src || !S.shadows || !o.holder.visible) continue; live.add(o.id);
      let sign = src.id + ''; meshes(src.holder, m => { sign += '|' + m.geometry.uuid + (m.visible ? '' : '-'); });
      let g = ghosts.get(o.id); if (!g || g.sign !== sign) { drop(o.id); const holder = new THREE.Group(), body = src.holder.clone(true); body.visible = true; body.userData = {}; meshes(body, m => { m.material = Array.isArray(m.material) ? m.material.map(() => unseen) : unseen; m.castShadow = true; m.receiveShadow = false; m.raycast = () => {}; }); body.matrixAutoUpdate = false; holder.matrixAutoUpdate = false; holder.add(body); root.add(holder); ghosts.set(o.id, g = {holder, body, sign, at: ''}); }
      o.holder.updateMatrixWorld(true); src.holder.updateMatrixWorld(true); const at = [...o.holder.matrixWorld.elements, ...src.holder.matrixWorld.elements].join();
      if (at !== g.at) { const m = borrow(THREE, o, src); if (m) { g.at = at; g.holder.matrix.copy(m); g.body.matrix.copy(src.holder.matrixWorld); g.holder.matrixWorldNeedsUpdate = true; } }
    }
    for (const id of [...ghosts.keys()]) if (!live.has(id)) drop(id); for (const id of [...quiet]) if (!S.objs.some(o => o.id === id)) quiet.delete(id);
  }
  function set(o, part, value) { const odd = {...o.odd}; if (value === 'own') delete odd[part]; else odd[part] = value; o.odd = cleanOdd(odd); if (!o.odd) delete o.odd; onChange(o, part, value); }
  function panel(parent, o) {
    const s = sec(parent, 'Shadow and reflection'), others = S.objs.filter(x => x !== o && x.holder && (x.kind === 'mesh' || x.kind === 'form' || x.root));
    for (const [part, label, own] of [['shadow', 'Shadow', 'Its own shadow'], ['mirror', 'Reflection', 'Its own reflection']]) {
      const row = el('label', 'row oddrow'), sel = el('select', 'field'); row.style.gridTemplateColumns = 'auto 1fr'; row.append(el('span', '', label), sel); sel.dataset.odd = part; sel.style.minHeight = '44px';
      const add = (v, t) => { const q = document.createElement('option'); q.value = String(v); q.textContent = t; sel.append(q); }; add('own', own); for (const x of others) add(x.id, x.name + (x.vis === false ? ' (hidden)' : '')); add('none', 'None');
      sel.value = String(o.odd?.[part] ?? 'own'); if (sel.selectedIndex < 0) sel.value = 'own';
      sel.addEventListener('change', () => set(o, part, /^\d+$/.test(sel.value) ? +sel.value : sel.value)); s.append(row);
    }
    s.append(el('div', 'note', others.length ? 'Pick another object. You can hide that object afterwards and it still works. The shadow shows here; the reflection shows in Render.' : 'Add a second object, then pick it here to give this one a shadow it should not have.'));
  }
  return {sync, set, panel, get ghosts() { return ghosts.size; }};
}
