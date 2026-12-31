/* Pro tools for the 3D page: find any tool by name, keep your own tools one tap away, exact sizes, texture projection, and files for printing and other apps. */
import {SURFACES, lookPbr} from './matstudio.js';

const CSS = `
.p3f{width:min(560px,100vw);max-width:100vw;height:min(680px,86dvh);max-height:none;margin:auto;padding:0;border:1px solid var(--line);border-radius:22px;background:#17171af5;color:var(--ink);overflow:hidden}
.p3f[open]{display:flex;flex-direction:column}.p3f::backdrop{background:#0007}
.p3f-top{display:flex;gap:8px;padding:12px}.p3f-top input{flex:1;min-width:0;min-height:48px;padding:0 14px;border:1px solid var(--line);border-radius:14px;background:#0006;color:inherit;font:500 16px/1 var(--f-ui)}
.p3f button{cursor:pointer;color:inherit;font-family:var(--f-ui)}.p3f-top button{min-width:64px;min-height:48px;border:0;border-radius:14px;background:#ffffff12;font-weight:600;font-size:14px}
.p3f-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 8px max(12px,env(safe-area-inset-bottom))}
.p3f-g{padding:12px 8px 4px;color:var(--mute);font:600 12px var(--f-ui)}
.p3f-r{display:flex;align-items:center;border-radius:12px}.p3f-r:hover,.p3f-r.on{background:#ffffff12}
.p3f-r>button:first-child{flex:1;min-width:0;min-height:48px;padding:6px 8px;border:0;background:none;text-align:left;font:500 15px/1.25 var(--f-ui)}
.p3f-r small{display:block;color:var(--mute);font:400 12.5px/1.3 var(--f-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p3f-pin{flex:none;width:48px;height:48px;border:0;background:none;color:var(--mute);font-size:18px}.p3f-pin[aria-pressed=true]{color:var(--n-acc,#fff)}
.p3f-none{padding:28px 12px;color:var(--mute);text-align:center;font:400 14px/1.5 var(--f-ui)}
#p3dock{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:8px 12px 4px}#p3dock[hidden]{display:none}#p3dock::-webkit-scrollbar{display:none}
#p3dock button{flex:none;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:#ffffff0d;color:var(--ink);font:600 13px/1 var(--f-ui);cursor:pointer;white-space:nowrap}
.p3-size{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0 8px}.p3-size label{display:grid;gap:4px;color:var(--mute);font:600 12px var(--f-ui)}
.p3-size input{width:100%;min-width:0;min-height:44px;box-sizing:border-box;padding:0 10px;border:1px solid var(--line);border-radius:12px;background:#0004;color:var(--ink);font:500 16px var(--f-ui)}
.p3f :focus-visible,#p3dock :focus-visible{outline:2px solid var(--n-acc,#fff);outline-offset:-2px}
#p3find{display:none}
@media(max-width:899px){#p3find{display:grid;place-items:center;position:absolute;z-index:3;right:12px;top:calc(env(safe-area-inset-top,0px) + 62px);width:46px;height:46px;min-height:46px;padding:0;border-radius:50%;border:1px solid var(--g-edge,#ffffff24);background:var(--g-fill-strong,#161618ed);-webkit-backdrop-filter:blur(24px) saturate(1.8);backdrop-filter:blur(24px) saturate(1.8);color:var(--ink)}#p3findwide{display:none}
body:is([data-walk],[data-sgs],[data-edit]) #p3find,#launch:not([hidden])~* #p3find{display:none}}
@media(max-width:899px){#sheet:has(#pane_look:not([hidden])) #p3dock{display:none}#pane_mat .ms-tgt{padding-top:0}#pane_mat .ms-status{margin:-12px 2px 4px}#pane_mat .ms-top{margin-bottom:4px;padding-bottom:4px}}
@media(max-width:700px){.p3f{width:100vw;height:min(620px,82dvh);margin:auto 0 0;border-radius:22px 22px 0 0;border-width:1px 0 0}}`;

/* texture projection: gives every triangle fresh texture coordinates. size = how many repeats across the longest side */
export function projectUV(THREE, src, mode, times = 1) {
  const g = src.index ? src.toNonIndexed() : src.clone(), p = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox();
  const b = g.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), big = Math.max(s.x, s.y, s.z) || 1, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t + 2 < p.count; t += 3) {
    a.fromBufferAttribute(p, t); q.fromBufferAttribute(p, t + 1); r.fromBufferAttribute(p, t + 2); n.crossVectors(q.clone().sub(a), r.clone().sub(a)); const ax = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? 0 : Math.abs(n.y) > Math.abs(n.z) ? 1 : 2;
    const o = [a, q, r].map(v => { const x = v.x - c.x, y = v.y - c.y, z = v.z - c.z;
      if (mode === 'round') return [Math.atan2(x, z) / (2 * Math.PI) + .5, y / (Math.PI * Math.max(s.x, s.z) || 1) + .5, Math.hypot(x, z) < big * 1e-5];
      if (mode === 'ball') { const l = Math.hypot(x, y, z) || 1; return [Math.atan2(x, z) / (2 * Math.PI) + .5, (Math.asin(y / l) / Math.PI + .5) / 2, Math.hypot(x, z) < big * 1e-5]; }
      if (mode === 'front') return [x / big + .5, y / big + .5];
      return ax === 0 ? [-z / big * Math.sign(n.x) + .5, y / big + .5] : ax === 1 ? [x / big + .5, -z / big * Math.sign(n.y) + .5] : [x / big * Math.sign(n.z) + .5, y / big + .5]; });
    if (mode === 'round' || mode === 'ball') { const hi = Math.max(...o.filter(v => !v[2]).map(v => v[0])); for (const v of o) if (!v[2] && hi - v[0] > .5) v[0] += 1; const ok = o.filter(v => !v[2]); for (const v of o) if (v[2] && ok.length) v[0] = ok.reduce((m, w) => m + w[0], 0) / ok.length; }   // close the seam and the poles
    o.forEach((v, k) => { uv[(t + k) * 2] = v[0] * times; uv[(t + k) * 2 + 1] = v[1] * times; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('tangent'); return g;
}

/* OBJ text with shared corners written once and five decimals: a tenth of the size of a plain dump */
export function objText(THREE, root) {
  const out = ['# n0ise, metres, Y up'], n3 = new THREE.Matrix3(), v = new THREE.Vector3(), f5 = x => String(+x.toFixed(5)); let base = [1, 1, 1], names = new Map(); root.updateMatrixWorld(true);
  root.traverse(m => {
    if (!m.isMesh || !m.geometry?.attributes.position) return; const g = m.geometry, A = g.attributes, ix = g.index, count = ix ? ix.count : A.position.count, flip = m.matrixWorld.determinant() < 0, maps = [new Map(), new Map(), new Map()], ref = [null, null, null]; n3.getNormalMatrix(m.matrixWorld);
    let name = (m.name || m.parent?.name || 'part').replace(/\s+/g, '_'); const k = names.get(name) || 0; names.set(name, k + 1); if (k) name += '_' + (k + 1); out.push('o ' + name);
    const put = (slot, tag, text) => { let i = maps[slot].get(text); if (i === undefined) { i = base[slot] + maps[slot].size; maps[slot].set(text, i); out.push(tag + ' ' + text); } return i; };
    const V = new Uint32Array(A.position.count), T = A.uv && new Uint32Array(A.position.count), N = A.normal && new Uint32Array(A.position.count);
    for (let i = 0; i < A.position.count; i++) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(A.position, i); v.applyMatrix4(m.matrixWorld); V[i] = put(0, 'v', f5(v.x) + ' ' + f5(v.y) + ' ' + f5(v.z)); if (T) T[i] = put(1, 'vt', f5(A.uv.getX(i)) + ' ' + f5(A.uv.getY(i))); if (N) { v.fromBufferAttribute(A.normal, i).applyMatrix3(n3).normalize(); N[i] = put(2, 'vn', +v.x.toFixed(3) + ' ' + +v.y.toFixed(3) + ' ' + +v.z.toFixed(3)); } }
    const one = i => V[i] + (T || N ? '/' + (T ? T[i] : '') : '') + (N ? '/' + N[i] : '');
    for (let i = 0; i + 2 < count; i += 3) { const q = [0, 1, 2].map(j => ix ? ix.getX(i + j) : i + j); if (flip) q.reverse(); if (V[q[0]] === V[q[1]] || V[q[1]] === V[q[2]] || V[q[0]] === V[q[2]]) continue; out.push('f ' + q.map(one).join(' ')); }
    base = base.map((b, i) => b + maps[i].size);
  });
  return out.join('\n') + '\n';
}

export function createPro3D(c) {
  const {THREE, S, objById, el, btn, sec, chipRow, sliderRow, toast, MX, bump, uPush, markDirty, deliver, $} = c;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : d; } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const sel = () => objById(S.sel), need = f => () => { const o = sel(); if (!o) { toast('Tap an object first.', 2400); return; } return f(o); };

  /* ---------- exact sizes: the object's own width, height and depth, in metres ---------- */
  function sizeOf(o) { const h = o.holder, q = h.quaternion.clone(); h.quaternion.identity(); h.updateWorldMatrix(true, true); const b = c.holderBox(h), v = b.getSize(new THREE.Vector3()); h.quaternion.copy(q); h.updateWorldMatrix(true, true); return v; }
  function setSize(o, axis, want, lock = true) {
    if (!(want > 0) || !Number.isFinite(want)) throw new Error('A size must be more than zero.'); const now = sizeOf(o)[axis]; if (!(now > 1e-9)) throw new Error('This object is flat in that direction.');
    const k = want / now, foot = c.holderBox(o.holder).min.y; if (lock) o.holder.scale.multiplyScalar(k); else o.holder.scale[axis] *= k; o.holder.updateMatrixWorld(true); o.holder.position.y += foot - c.holderBox(o.holder).min.y; o.holder.updateMatrixWorld(true); c.select(o.id); bump(); markDirty(); uPush(); return sizeOf(o);
  }
  function project(o, mode, times) {
    if (!MX.can(o)) { toast('“' + o.name + '” is built from parts. Open Modify and turn it into a mesh first.', 4200); return false; }
    MX.begin(o); const old = o.root.geometry; o.root.geometry = projectUV(THREE, old, mode, times); old.dispose(); MX.commit(o); try { Promise.resolve(c.accelerate(THREE, o.root)).catch(() => {}); } catch (e) {} bump(); return true;
  }
  let lock = true, uvMode = 'box', uvTimes = 1;
  function dimensions(host, o) {
    const s = sec(host, 'Exact size'), row = el('div', 'p3-size'), unit = v => +v.toFixed(v < .1 ? 4 : 3), inputs = {};
    const fill = () => { const v = sizeOf(o); for (const a of 'xyz') inputs[a].value = unit(v[a]); };
    for (const [a, l] of [['x', 'Width m'], ['y', 'Height m'], ['z', 'Depth m']]) { const w = el('label', '', l), i = el('input'); i.type = 'text'; i.inputMode = 'decimal'; i.setAttribute('aria-label', l === 'Width m' ? 'Width in metres' : l === 'Height m' ? 'Height in metres' : 'Depth in metres'); inputs[a] = i; w.append(i); row.append(w);
      i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }); i.addEventListener('focus', () => i.select());
      i.addEventListener('change', () => { const t = i.value.trim().toLowerCase().replace(',', '.'), m = /^([\d.]+)\s*(mm|cm|m|in|ft)?$/.exec(t); if (!m) { toast('Type a number, like 0.45, 45cm or 450mm.', 3000); fill(); return; } try { setSize(o, a, +m[1] * {mm: .001, cm: .01, m: 1, in: .0254, ft: .3048}[m[2] || 'm'], lock); } catch (e) { toast(e.message, 3000); } fill(); }); }
    fill(); const k = el('button', 'chip', 'Keep proportions'); k.type = 'button'; k.setAttribute('aria-pressed', lock); k.onclick = () => { lock = !lock; k.setAttribute('aria-pressed', lock); }; const r = el('div', 'chips'); r.append(k); s.append(row, r);
    if (!MX.can(o)) return; const u = sec(host, 'Texture fit'); u.append(el('div', 'note', 'How a texture lies on this shape.')); chipRow(u, [['box', 'Box'], ['front', 'Front'], ['round', 'Cylinder'], ['ball', 'Ball']], v => uvMode === v, v => { uvMode = v; }); sliderRow(u, 'Repeats', () => uvTimes, v => { uvTimes = Math.max(.1, v); }, .25, 12, .25);
    mapView(host, o);
    u.append(btn('Fit texture', '', () => { if (project(o, uvMode, uvTimes)) toast('Texture fitted.', 1800); }));
  }

  /* ---------- the flat map: what the texture really covers, coloured by stretch, and a picture of it to paint on in Studio ---------- */
  function mapOf(o) { const l = []; o.holder.traverse(m => { if (m.isMesh && !m.userData.editOverlay && !m.userData.noView && m.geometry?.attributes.uv) l.push(m.geometry); }); return l; }
  function drawMap(cv, o, {guide = false} = {}) {
    const g = cv.getContext('2d'), W = cv.width; g.clearRect(0, 0, W, W); if (!guide) { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, W, W); g.strokeStyle = '#ffffff14'; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * W / 8, 0); g.lineTo(i * W / 8, W); g.moveTo(0, i * W / 8); g.lineTo(W, i * W / 8); g.stroke(); } } let n = 0, bad = 0, out = false, sum = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (const q of mapOf(o)) { const P = q.attributes.position, U = q.attributes.uv, I = q.index, count = Math.min((I ? I.count : P.count) / 3, 120000); for (let t = 0; t < count; t++) { const i = [0, 1, 2].map(k => I ? I.getX(t * 3 + k) : t * 3 + k), u = i.map(v => [U.getX(v), U.getY(v)]); A.fromBufferAttribute(P, i[0]); B.fromBufferAttribute(P, i[1]).sub(A); C.fromBufferAttribute(P, i[2]).sub(A); const lu = B.length() || 1e-9, x2 = B.dot(C) / lu, y2 = Math.sqrt(Math.max(1e-18, C.lengthSq() - x2 * x2)), a = (u[1][0] - u[0][0]) / lu, b = (u[1][1] - u[0][1]) / lu, c2 = (u[2][0] - u[0][0] - a * x2) / y2, d = (u[2][1] - u[0][1] - b * x2) / y2, E = a * a + b * b, G = c2 * c2 + d * d, r = Math.hypot(E - G, 2 * (a * c2 + b * d)), s = Math.sqrt((E + G + r) / Math.max(1e-12, E + G - r)); n++; sum += Math.min(s, 9); if (s > 1.8) bad++; if (u.some(v => v[0] < -.001 || v[0] > 1.001 || v[1] < -.001 || v[1] > 1.001)) out = true;
        g.beginPath(); u.forEach((v, k) => g[k ? 'lineTo' : 'moveTo'](v[0] * W, (1 - v[1]) * W)); g.closePath(); if (!guide) { g.fillStyle = `hsla(${Math.max(0, 150 - (s - 1) * 150)} 70% 55% / .42)`; g.fill(); } g.lineWidth = guide ? 1.2 : .6; g.strokeStyle = guide ? '#00000059' : '#ffffff66'; g.stroke(); } }
    return {faces: n, bad, out, mean: n ? sum / n : 0};
  }
  function mapView(host, o) {
    if (!mapOf(o).length) return; const s = sec(host, 'Texture map'), cv = el('canvas'), note = el('div', 'note'); cv.width = cv.height = 640; cv.style.cssText = 'width:100%;aspect-ratio:1;border-radius:14px;display:block;margin-bottom:8px'; cv.setAttribute('role', 'img'); s.append(cv, note);
    const draw = () => { const r = drawMap(cv, o); note.textContent = r.out ? 'This texture repeats past its edges. Press Unwrap to give every face its own place.' : r.bad ? Math.round(r.bad / r.faces * 100) + '% of faces are stretched (yellow to red).' : 'Even everywhere.'; cv.setAttribute('aria-label', 'Texture map. ' + note.textContent); }; draw();
    const row = el('div', 'chips'); row.append(btn('Unwrap', 'pri', () => { if (!MX.can(o)) { toast('Turn “' + o.name + '” into a mesh in Modify first.', 3600); return; } const r = MX.command(o, {add: {t: 'unwrap'}}); if (r?.errors) toast(r.errors[0], 4200); else { toast('Unwrapped. Change how it is cut in Modify.', 2800); setTimeout(draw, 60); } }), btn('Save map as picture', '', async () => { const g = el('canvas'); g.width = g.height = 2048; drawMap(g, o, {guide: true}); const b = await new Promise(r => g.toBlob(r, 'image/png')); await deliver(b, (o.name || 'object').replace(/[^\w-]+/g, '-').toLowerCase() + '-texture-map.png'); toast('Paint over it in Studio, then add the picture to this object in Material.', 4600); })); s.append(row);
  }

  /* ---------- files ---------- */
  async function save(kind, only) {
    const list = S.objs.filter(o => o.vis && o.kind !== 'splat' && (!only || o.id === S.sel)); if (!list.length) { toast(only ? 'Tap an object first.' : 'There is nothing to export yet.', 3000); return; }
    const g = new THREE.Group(); for (const o of list) { o.holder.updateWorldMatrix(true, true); const q = o.holder.clone(true); o.holder.matrixWorld.decompose(q.position, q.quaternion, q.scale); g.add(q); } const bad = []; g.traverse(n => { if (n.userData.editOverlay || n.isLine || n.isPoints || n.isSprite || n.visible === false) bad.push(n); }); bad.forEach(n => n.removeFromParent());
    const name = (only ? list[0].name : 'n0ise-scene').replace(/[^\w-]+/g, '-').toLowerCase() || 'model';
    try {
      if (kind === 'stl') { const {STLExporter} = await import('three/addons/exporters/STLExporter.js'); g.rotation.x = Math.PI / 2; g.scale.setScalar(1000); g.updateMatrixWorld(true); await deliver(new Blob([new STLExporter().parse(g, {binary: true})], {type: 'model/stl'}), name + '.stl'); toast('STL saved in millimetres, Z up, ready to slice.', 3200); }
      else if (kind === 'obj') { await deliver(new Blob([objText(THREE, g)], {type: 'text/plain'}), name + '.obj'); }
      else { const [{USDZExporter}, {mergeVertices}] = await Promise.all([import('three/addons/exporters/USDZExporter.js'), import('three/addons/utils/BufferGeometryUtils.js')]); g.traverse(n => { if (n.isMesh) { n.geometry = mergeVertices(n.geometry, 1e-5); const m = [n.material].flat()[0]; if (!m.isMeshStandardMaterial) n.material = new THREE.MeshStandardMaterial({color: m.color || 0xcccccc}); else if (Array.isArray(n.material)) n.material = m; } }); g.updateMatrixWorld(true); const x = new USDZExporter(); await deliver(new Blob([await x.parseAsync(g)], {type: 'model/vnd.usdz+zip'}), name + '.usdz'); }
    } catch (e) { console.error(e); toast('That file could not be made. Try GLB, or export one object at a time.', 4200); }
  }
  function exports(host) { const s = sec(host, 'Print and other apps'), r = el('div', 'chips'); s.append(el('div', 'note', 'STL for 3D printing, OBJ for almost any 3D app, USDZ for viewing in your room on iPhone.')); for (const [k, l] of [['stl', 'STL'], ['obj', 'OBJ'], ['usdz', 'USDZ']]) r.append(btn('Scene → ' + l, '', () => save(k)), btn('Selected → ' + l, '', () => save(k, true))); s.append(r); }

  /* ---------- every tool, by name ---------- */
  function commands() {
    const L = [], add = (id, label, group, hint, run, words = '') => L.push({id, label, group, hint, run, find: (label + ' ' + group + ' ' + hint + ' ' + words).toLowerCase()});
    for (const k of c.shapes) add('shape.' + k, k, 'Add', 'Add a ' + k.toLowerCase(), () => c.addPrimitive(k), 'shape primitive');
    for (const [k, G] of Object.entries(MX.GENS)) if (k !== 'path') add('make.' + k, G.label, 'Add', G.hint, () => MX.start(k), 'make');
    for (const [k, m] of Object.entries(MX.MODS)) add('mod.' + k, m.label, 'Modify', m.hint, need(o => { if (!MX.can(o)) { c.showPage('modify'); return; } const r = MX.command(o, {add: {t: k}}); c.showPage('modify'); if (r.errors) toast(r.errors[0], 4000); }), 'modifier');
    for (const [n, g] of SURFACES) add('look.' + n, n[0].toUpperCase() + n.slice(1), 'Material', g, need(o => c.useMat(o, {name: n, ptex: {id: 'n0:' + n, name: n[0].toUpperCase() + n.slice(1), author: 'n0ise', rep: 2}, pbr: lookPbr(n)})), 'texture surface');
    const T = c.tools; for (const t of [['tool.move', 'Move', 'Edit', 'Handles to move', () => T.setTool('translate')], ['tool.turn', 'Rotate', 'Edit', 'Handles to turn', () => T.setTool('rotate')], ['tool.size', 'Scale', 'Edit', 'Handles to resize', () => T.setTool('scale')], ['tool.exact', 'Exact size', 'Edit', 'Type width, height, depth', need(() => { c.showPage('edit'); const r = document.querySelector('.p3-size'), d = r?.closest('details'); if (d) d.open = true; r?.scrollIntoView({block: 'center'}); }), 'dimensions'],
      ['tool.mesh', 'Edit mesh', 'Edit', 'Points, edges and faces', need(() => T.mesh()), 'vertex extrude inset bevel loop'], ['tool.sculpt', 'Sculpt', 'Edit', 'Push and pull like clay', need(() => T.sculpt())], ['tool.copy', 'Duplicate', 'Edit', 'Make a copy', need(T.dup)], ['tool.floor', 'Drop to floor', 'Edit', 'Stand it on the ground', need(T.drop)], ['tool.delete', 'Delete', 'Edit', 'Remove the object', need(o => T.remove(o.id))], ['tool.undo', 'Undo', 'Edit', 'One step back', T.undo], ['tool.redo', 'Redo', 'Edit', 'One step forward', T.redo],
      ['uv.map', 'Texture map', 'Material', 'See and unwrap the flat map', need(() => { c.showPage('edit'); const d = [...document.querySelectorAll('details')].find(x => /Texture map/.test(x.querySelector('summary')?.textContent || '')); if (d) { d.open = true; d.scrollIntoView({block: 'center'}); } }), 'uv layout islands seams stretch'], ['uv.box', 'Fit texture: box', 'Material', 'Even texture on every side', need(o => project(o, 'box', uvTimes)), 'uv unwrap'], ['uv.round', 'Fit texture: cylinder', 'Material', 'Wrap around', need(o => project(o, 'round', uvTimes)), 'uv unwrap'], ['uv.ball', 'Fit texture: ball', 'Material', 'Wrap over a ball', need(o => project(o, 'ball', uvTimes)), 'uv unwrap'], ['open.material', 'Materials', 'Material', 'Library, paint and layers', () => { c.setTab('mat'); c.tall(); }],
      ['anim.open', 'Animate', 'Animate', 'Timeline, keys and easing', () => window.__anim.show(true), 'keyframe timeline motion movie'], ['anim.act', 'Perform a move', 'Animate', 'Act it out with a finger', () => { window.__anim.show(true); window.__anim.perform(); }, 'record capture puppet'], ['anim.cam', 'Animate the camera', 'Animate', 'Key the view', () => { window.__anim.show(true); window.__anim.camSel = true; window.__anim.paint(); }, 'dolly orbit shot'], ['anim.movie', 'Export animation', 'Export', 'Exact MP4', () => { window.__anim.show(true); window.__anim.movie(); }, 'video film'], ['scene.recover', 'Recovered scenes', 'Scene', 'Earlier versions on this device', () => window.__recovery.sheet(), 'history autosave backup restore'],
      ['open.join', 'Combine shapes', 'Modify', 'Union, cut and overlap', () => c.showPage('edit'), 'boolean subtract'], ['open.light', 'Lights', 'Scene', 'Sun, lamps and sky', () => c.showPage('light')], ['open.objects', 'Objects', 'Scene', 'Everything in the scene', () => c.showPage('objects'), 'layers outliner'], ['open.script', 'Model from text', 'Add', 'Write a precise model', () => c.setTab('model'), 'code script'], ['open.sigil', 'Sigil', 'Add', 'Draw in 3D', () => c.setTab('draw')],
      ['arr.tape', 'Measure', 'Arrange', 'Distance between two points', () => T.scene().measure(), 'ruler tape'], ['arr.solo', 'Show only this', 'Arrange', 'Hide everything else', need(o => T.scene().isolate(o)), 'isolate solo'], ['arr.pick', 'Pick several', 'Arrange', 'Line up, space, stack', () => { S.picking = true; T.scene().refresh(); c.renderObjList(); c.showPage('objects'); }, 'align distribute multi select'], ['view.flat', 'Flat view', 'View', 'No perspective', () => T.scene().setFlat(!T.scene().flat), 'orthographic'],
      ['view.front', 'Front', 'View', 'Look from the front', () => T.angle('0,0,1')], ['view.right', 'Right', 'View', 'Look from the right', () => T.angle('1,0,0')], ['view.top', 'Top', 'View', 'Look from above', () => T.angle('0,1,0.0001')], ['view.fit', 'Fit', 'View', 'Frame the selection', () => $('#camFit').click(), 'zoom frame'],
      ['out.render', 'Render', 'Export', 'A finished picture', T.render, 'path trace'], ['out.glb', 'Save GLB', 'Export', 'The whole scene', T.glb], ['out.stl', 'Save STL', 'Export', 'For 3D printing', () => save('stl')], ['out.obj', 'Save OBJ', 'Export', 'For other 3D apps', () => save('obj')], ['out.usdz', 'Save USDZ', 'Export', 'See it in your room', () => save('usdz'), 'ar iphone'], ['out.all', 'All export options', 'Export', 'Pictures, video, files', () => c.setTab('export')]]) add(...t);
    return L;
  }
  const PIN = 'n0.3d.pins', REC = 'n0.3d.recent'; let dlg = null;
  const go = m => { set(REC, [m.id, ...get(REC, []).filter(i => i !== m.id)].slice(0, 6)); try { m.run(); } catch (e) { console.error(e); toast(String(e.message || e), 4000); } };
  const pin = id => { const l = get(PIN, []), i = l.indexOf(id); if (i < 0) l.push(id); else l.splice(i, 1); set(PIN, l.slice(0, 24)); dock(); return i < 0; };
  const host = el('div'); host.id = 'p3dock'; host.setAttribute('role', 'group'); host.setAttribute('aria-label', 'Your tools');
  function dock() { const by = new Map(commands().map(m => [m.id, m])), l = get(PIN, []).filter(i => by.has(i)); host.hidden = !l.length; host.replaceChildren(...l.map(i => { const m = by.get(i), b = el('button', '', m.label); b.type = 'button'; b.title = m.hint; b.onclick = () => go(m); return b; })); }
  function find(text = '') {
    if (dlg) dlg.remove(); const all = commands(), by = new Map(all.map(m => [m.id, m])); dlg = el('dialog', 'p3f'); dlg.setAttribute('aria-label', 'Find a tool'); const top = el('div', 'p3f-top'), q = el('input'), x = el('button', '', 'Close'), list = el('div', 'p3f-list'); q.type = 'search'; q.placeholder = 'Find a tool or material'; q.setAttribute('aria-label', 'Find a tool or material'); q.value = text; q.enterKeyHint = 'go'; x.type = 'button'; x.onclick = () => dlg.close(); top.append(q, x); dlg.append(top, list); let first = null;
    const row = m => { const r = el('div', 'p3f-r'), b = el('button'), p = el('button', 'p3f-pin'); b.type = p.type = 'button'; b.append(m.label, el('small', '', m.hint)); b.onclick = () => { dlg.close(); document.activeElement?.blur?.(); go(m); }; const mark = () => { const on = get(PIN, []).includes(m.id); p.textContent = on ? '★' : '☆'; p.setAttribute('aria-pressed', on); p.setAttribute('aria-label', (on ? 'Unpin ' : 'Pin ') + m.label); }; p.onclick = () => { pin(m.id); mark(); }; mark(); r.append(b, p); r.go = b.onclick; return r; };
    const draw = () => { const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), out = []; first = null; const put = (g, l) => { if (!l.length) return; out.push(el('div', 'p3f-g', g)); for (const m of l) { const r = row(m); first ||= r; out.push(r); } };
      if (!w.length) { put('Your tools', get(PIN, []).map(i => by.get(i)).filter(Boolean)); put('Recent', get(REC, []).map(i => by.get(i)).filter(Boolean)); for (const g of ['Edit', 'Add', 'Modify', 'Animate', 'Arrange', 'View', 'Scene', 'Export', 'Material']) put(g, all.filter(m => m.group === g)); }
      else { const s = m => { const l = m.label.toLowerCase(); return l === w.join(' ') ? 0 : l.startsWith(w[0]) ? 1 : l.includes(w[0]) ? 2 : 3; }; put('Found', all.filter(m => w.every(t => m.find.includes(t))).sort((a, b) => s(a) - s(b)).slice(0, 60)); if (first) first.classList.add('on'); }
      if (!out.length) out.push(el('div', 'p3f-none', 'No tool matches that. Try a plain word, like round, cut, wood or print.')); list.replaceChildren(...out); list.scrollTop = 0; };
    q.addEventListener('input', draw); q.addEventListener('keydown', e => { if (e.key === 'Enter' && q.value.trim() && first) { e.preventDefault(); first.go(); } }); dlg.addEventListener('keydown', e => e.stopPropagation()); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener('close', () => { dlg && dlg.remove(); dlg = null; });
    document.body.append(dlg); draw(); dlg.showModal(); if (matchMedia('(pointer:fine)').matches || text) q.focus(); else x.focus();
  }
  addEventListener('keydown', e => { if (e.key !== '/' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || S.walk || dlg || document.querySelector('dialog[open]') || (e.target.matches && e.target.matches('input,textarea,select,[contenteditable]'))) return; e.preventDefault(); find(); });
  const lens = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m20 20-4.800-4.800"/></svg>';
  const opener = (id, html) => { const b = el('button', 'chipb'); b.type = 'button'; b.id = id; b.innerHTML = html; b.title = 'Find any tool (/)'; b.setAttribute('aria-label', 'Find any tool'); b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => find(); return b; };
  $('#bTools')?.after(opener('p3find', lens)); $('#hudBL')?.prepend(opener('p3findwide', 'Find'));
  c.dockBefore.before(host); dock();
  return {find, commands, sizeOf, setSize, project, dimensions, exports, save, pin, dock};
}
