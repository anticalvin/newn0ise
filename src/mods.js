/* Modifiers and made shapes on the 3D page: the three.js and interface side of modstack.js and meshgen.js.
   An object keeps its base shape and a list of steps. The picture you see is rebuilt from them, so every number stays editable, is saved with the project
   and goes through the page's own undo. */
import {MODS, defaults, evaluate, cleanStack, fromBuffers, toBuffers, tris, scatter} from './modstack.js';
import {GENS, cleanGen, build, trace, raster, PROFILES} from './meshgen.js';
import * as PE from './polyedit.js';

const I = {unwrap: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6zM9 9h6v6H9z"/>', shear: '<path d="M8 5h12l-4 14H4z"/>', wave: '<path d="M2 9c3-5 6-5 10 0s7 5 10 0M2 17c3-5 6-5 10 0s7 5 10 0"/>', relief: '<path d="M3 5h18v14H3zM3 9.700h18M3 14.300h18M9 5v4.700M15 9.700v4.600M9 14.300V19"/>',
  slice: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M12 2v20" stroke-dasharray="2.500 2.500"/>', grow: '<rect x="8" y="8" width="8" height="8" rx="1"/><rect x="3" y="3" width="18" height="18" rx="5" stroke-dasharray="3 3"/>', wrap: '<path d="M12 3l8 6-3 11H7L4 9z"/><circle cx="12" cy="11" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
  rebuild: '<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>', array: '<rect x="3" y="9" width="5" height="6"/><rect x="9.500" y="9" width="5" height="6"/><rect x="16" y="9" width="5" height="6"/>', radial: '<circle cx="12" cy="5" r="2"/><circle cx="18" cy="9" r="2"/><circle cx="18" cy="15.500" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="6" cy="15.500" r="2"/><circle cx="6" cy="9" r="2"/>', mirror: '<path d="M12 3v18M9 7 3 17h6zM15 7l6 10h-6z"/>', subdivide: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/>', bevel: '<path d="M4 20V10a6 6 0 0 1 6-6h10v16z"/>', relax: '<path d="M3 9c3-5 6 5 9 0s6 5 9 0M3 17c6-3 12-3 18 0"/>',
  bend: '<path d="M6 20C6 11 11 6 20 6M11 20c0-6 3-9 9-9"/>', twist: '<path d="M7 3c0 6 10 6 10 9s-10 3-10 9M17 3c0 6-10 6-10 9s10 3 10 9"/>', taper: '<path d="M9 4h6l4 16H5z"/>', stretch: '<path d="M12 3v18M8.500 6.500 12 3l3.500 3.500M8.500 17.500 12 21l3.500-3.500"/>', spherify: '<path d="M4 4h16v16H4z"/><circle cx="12" cy="12" r="5"/>', inflate: '<circle cx="12" cy="12" r="4"/><path d="M12 5V2M12 22v-3M5 12H2M22 12h-3M7 7 5 5M19 19l-2-2M17 7l2-2M5 19l2-2"/>',
  noise: '<path d="M2 17l3-6 3 4 3-9 3 8 2-4 2 5 4-3"/>', ripple: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="5.500"/><circle cx="12" cy="12" r="9"/>', solidify: '<path d="M4 8h13v3H4zM7 14h13v3H7zM4 11l3 3M17 11l3 3"/>', lattice: '<path d="M5 7l7-4 7 4v10l-7 4-7-4zM5 7l7 4 7-4M12 11v10"/>', explode: '<path d="M10 10H5V5h5zM19 10h-4V6h4zM9 19H5v-4h4zM19 20h-6v-6h6z"/>', fuse: '<path d="M8 6a5 5 0 1 0 1 9c2-1 4-1 6 0a5 5 0 1 0 1-9c-3 2-5 2-8 0z"/>', decimate: '<path d="M12 3 3 19h18zM12 3v16"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', logo: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m5 17 5-5 3 3 3-4 3 4"/>', lathe: '<path d="M9 3h6M10 3c0 5-5 6-5 11 0 4 3 7 7 7s7-3 7-7c0-5-5-6-5-11"/>', coil: '<path d="M5 6c5-3 14 0 14 2s-14 2-14 4 14 2 14 4-9 5-14 2"/>', loop: '<path d="M12 5c-8-2-9 7-3 10 6 4 10-1 7-6-4-6-10-1-8 5 2 5 9 5 10 0"/>', terrain: '<path d="M2 19 9 7l4 7 3-4 6 9z"/>', rock: '<path d="M6 18 3 12l5-7 8-1 5 7-3 7z"/><path d="m8 5 4 7 9-1M12 12l-3 6"/>'};
export const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (I[k] || '') + '</svg>';
const CSS = `
.mod-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px;margin:0 0 12px}
.mod-grid button{display:grid;justify-items:center;align-content:center;gap:6px;min-height:66px;padding:6px 2px;border:1px solid var(--line);border-radius:14px;background:#ffffff08;color:var(--ink);font:500 12px/1.15 var(--f-ui);cursor:pointer}
.mod-grid button:active{background:var(--n-sel)}
.mod-grid svg,.mod-head svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.mod-h{margin:14px 0 8px;color:var(--mute);font:600 12px var(--f-ui)}
.mod{border:1px solid var(--line);border-radius:16px;margin:0 0 8px;background:#ffffff08;overflow:hidden}
.mod[data-off] .mod-name{opacity:.45;text-decoration:line-through}
.mod-head{display:flex;align-items:center}
.mod-head button{flex:none;display:grid;place-items:center;width:44px;height:48px;border:0;background:none;color:var(--mute);cursor:pointer}
.mod-head button:disabled{opacity:.25}
.mod-head .mod-name{flex:1;width:auto;min-width:0;justify-content:start;grid-auto-flow:column;gap:10px;padding-left:12px;color:var(--ink);font:600 14px var(--f-ui)}
.mod-head svg{width:19px;height:19px}
.mod-body{padding:0 12px 10px}
.mod-err{margin:0 0 8px;padding:10px 12px;border-radius:12px;background:#ff696122;color:#ffb3ae;font:500 13px/1.4 var(--f-ui)}
.mod-pad{display:block;width:100%;height:210px;border:1px solid var(--line);border-radius:14px;background:#0004;touch-action:none;cursor:crosshair;margin:6px 0}
.mod-text{width:100%;min-height:46px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#0004;color:var(--ink);font:500 16px/1.3 var(--f-ui);resize:none}
.mod-foot{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.mod-foot .btn{flex:1 1 auto}
.mod-empty{color:var(--mute);font:400 13px/1.45 var(--f-ui);margin:0 0 10px}
.mod :focus-visible,.mod-grid :focus-visible{outline:2px solid var(--n-acc);outline-offset:-2px}`;

export function createMods(c) {
  const {THREE, S, objById, registerObject, doc, accelerate, toast, bump, markDirty, uPush, refresh, el, btn, sec, sliderRow, chipRow, showPage, frame, geoToBytes} = c;
  if (!document.getElementById('mod-css')) { const s = document.createElement('style'); s.id = 'mod-css'; s.textContent = CSS; document.head.appendChild(s); }
  const bases = new Map(); let bid = 0, openStep = 0, shown = null;
  const keep = m => { bases.set(++bid, m); return bid; };
  const can = o => !!(o && o.kind === 'mesh' && o.root && o.root.isMesh && !o.root.isSkinnedMesh && !(o.meta && ['modelkit', 'form', 'sigil', 'garm', 'build', 'n0w', 'mannequin', 'phModel', 'shared'].some(k => o.meta[k])));
  const read = g => fromBuffers(g.attributes.position.array, g.index ? g.index.array : null, g.attributes.uv ? g.attributes.uv.array : null, g.groups);
  const geometry = (m, shade, many) => { const b = toBuffers(m, shade), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3)); if (b.uv) g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2)); if (many) for (const q of b.groups) g.addGroup(q.start, q.count, q.materialIndex); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
  const env = {cap: (o, h) => { const v = r => r.map(p => new THREE.Vector2(p[0], p[1])); return THREE.ShapeUtils.triangulateShape(v(o), h.map(v)); }, raster};
  function rec(o) { if (!o.mods) { const first = keep(read(o.root.geometry)); o.mods = {base: first, first, list: [], gen: null, shade: 32, custom: !!(o.meta && o.meta.customGeo), cache: [], errors: [], ms: 0}; } return o.mods; }
  const plain = r => !r || (r.base === r.first && !r.list.length && !r.gen && r.shade === 32);
  const snap = o => plain(o.mods) ? null : JSON.stringify({b: o.mods.base, l: o.mods.list, g: o.mods.gen, s: o.mods.shade});
  /* live wires (src/signal/plug.js): the same steps with some numbers replaced, plus steps that only exist while a wire holds them. The object's own list is never touched */
  let wires = {}; const numbers = t => MODS[t].params.filter(p => Number.isFinite(p.min) && Number.isFinite(p.max)), EASY = {twist: 'Twist', bend: 'Bend', taper: 'Taper', noise: 'Roughen', stretch: 'Stretch'};
  const wired = (id, list) => { const w = wires[id]; if (!w) return list; const out = list.map(s => ({...s, p: {...s.p}})); for (const [step, k, v] of w) { if (step[0] === '+') { let s = out.find(s => s.live === step); if (!s) out.push(s = {t: step.slice(1), on: true, live: step, p: defaults(step.slice(1))}); s.p[k] = v; } else if (out[step]) out[step].p[k] = v; } return out; };
  const targets = () => S.objs.filter(can).flatMap(o => [...(o.mods ? o.mods.list : []).flatMap((s, i) => numbers(s.t).map(p => ({k: [o.id, i, p.k].join('.'), label: o.name + ': ' + MODS[s.t].label + ' ' + p.label.toLowerCase(), min: p.min, max: p.max}))), ...Object.keys(EASY).filter(t => MODS[t] && numbers(t).length).map(t => { const p = numbers(t)[0]; return {k: [o.id, '+' + t, p.k].join('.'), label: o.name + ': ' + EASY[t].toLowerCase(), min: p.min, max: p.max}; })]);
  function drive(v) { const next = {}, all = new Map(Object.keys(v).length ? targets().map(t => [t.k, t]) : []); for (const [k, n] of Object.entries(v)) { const t = all.get(k); if (!t) continue; const [id, step, p] = k.split('.'); (next[id] ||= []).push([step, p, Math.round((t.min + (t.max - t.min) * Math.min(1, Math.max(0, n))) * 200) / 200]); } const ids = new Set([...Object.keys(wires), ...Object.keys(next)]); wires = next; for (const id of ids) { const o = objById(+id) || objById(id), now = JSON.stringify(next[id]); if (!o || !can(o)) continue; const r = rec(o); if (r.wired === now) continue; if (next[id] && performance.now() - (r.shownAt || 0) < Math.min(400, r.ms * 2)) continue; if (next[id] && plain(r) && !r.raw) r.raw = o.root.geometry.clone(); if (!next[id] && r.raw && plain(r)) { const old = o.root.geometry; o.root.geometry = r.raw; old.dispose(); try { Promise.resolve(accelerate(THREE, o.root)).catch(() => {}); } catch (x) {} bump(); } else show(o); if (!next[id]) r.raw = null; r.wired = now; r.shownAt = performance.now(); } }   /* heavy shapes rebuild less often, so the page always has time to draw */
  function show(o) {
    const r = o.mods, t = performance.now(), e = evaluate(bases.get(r.base), wired(o.id, r.list), r.cache), old = o.root.geometry; r.errors = e.errors; r.tris = tris(e.mesh);
    o.root.geometry = geometry(e.mesh, r.shade, Array.isArray(o.root.material)); old.dispose(); r.ms = performance.now() - t;
    o.meta = o.meta || {}; o.meta.customGeo = !plain(r) || r.custom; try { Promise.resolve(accelerate(THREE, o.root)).catch(() => {}); } catch (x) {} bump(); paint(o);
  }
  function apply(o, js) {
    if (!o.mods && js == null) return; const r = rec(o); if (js === snap(o)) return; const d = js == null ? {b: r.first, l: [], g: null, s: 32} : JSON.parse(js);
    r.base = d.b; r.list = d.l; r.gen = d.g; r.shade = d.s; r.cache = []; if (!bases.has(r.base)) r.base = r.first; show(o);
  }
  /* sliders: at most one rebuild a frame, and a pause first when the shape is heavy */
  const wait = new Map();
  const later = o => { clearTimeout(wait.get(o.id)); wait.set(o.id, setTimeout(() => { wait.delete(o.id); if (objById(o.id)) show(o); }, o.mods.ms > 70 ? 140 : 12)); };
  const flush = o => { if (wait.has(o.id)) { clearTimeout(wait.get(o.id)); wait.delete(o.id); show(o); } };
  const done = o => { flush(o); markDirty(); uPush(); };
  function regen(o, now) { const r = o.mods, m = build(r.gen, env); if (r.live) bases.delete(r.live); r.base = r.live = keep(m); r.cache = []; now ? show(o) : later(o); }
  let genT = 0; const regenSoon = o => { clearTimeout(genT); genT = setTimeout(() => { try { o.mods.genErr = null; o.mods.live = null; regen(o, true); } catch (e) { o.mods.genErr = String(e.message || e); paint(o); } done(o); }, 60); };

  /* making a shape changes the scene like any other added object */
  function make(t, p, {name, place = true} = {}) {
    const gen = cleanGen({t, p}); if (!gen) throw new Error('Shapes you can make: ' + Object.keys(GENS).join(', ') + '.');
    const m = build(gen, env), mesh = new THREE.Mesh(geometry(m, 32), new THREE.MeshStandardMaterial({color: 0xb9b4ac, roughness: .55, metalness: .1})); mesh.castShadow = mesh.receiveShadow = true;
    try { uPush(); } catch (e) {}
    const o = registerObject(name || (t === 'text' ? gen.p.text.split('\n')[0].slice(0, 24) : GENS[t].label), mesh, 'mesh', {fit: false, meta: {customGeo: true, asset: 'made', noAuto: !place}});
    mesh.geometry.computeBoundingBox(); const y = mesh.geometry.boundingBox.min.y; if (t !== 'terrain') mesh.position.y = -y;
    const first = keep(m); o.mods = {base: first, first, list: [], gen, shade: 32, custom: true, cache: [], errors: [], ms: 0, tris: tris(m)}; openStep = -1; refresh(); bump(); try { uPush(); } catch (e) {} markDirty(); return o;
  }
  /* the shape as it looks now becomes the new base */
  function commit(o) { if (!o || !can(o)) return; const r = rec(o); r.base = keep(read(o.root.geometry)); r.list = []; r.gen = null; r.cache = []; r.custom = r.custom || false; o.meta.customGeo = true; markDirty(); uPush(); paint(o); }
  const begin = o => { if (!can(o)) return; const r = rec(o); flush(o); if (r.list.length || r.gen) { commit(o); toast('Modifiers were applied so you can shape the mesh. Undo brings them back.', 3200); } };
  /* any model, posed character or drawing as one plain mesh */
  function convert(o) {
    if (can(o)) return o; const P = [], U = [], v = new THREE.Vector3(), inv = o.holder.matrixWorld.clone().invert(); let mat = null, uv = true, n = 0; o.holder.updateMatrixWorld(true); inv.copy(o.holder.matrixWorld).invert();
    o.holder.traverse(q => { if (!q.isMesh || !q.visible || !q.geometry || q.userData.editOverlay || q.userData.live) return; const g = q.geometry, ix = g.index, k = ix ? ix.count : g.attributes.position.count; if (!g.attributes.uv) uv = false; n += k / 3; if (n > 400000) throw new Error('That model is too heavy to turn into one mesh (over 400,000 triangles).'); mat = mat || (Array.isArray(q.material) ? q.material[0] : q.material); const flip = q.matrixWorld.determinant() < 0;
      for (let i = 0; i < k; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i, a = ix ? ix.getX(j) : j; q.getVertexPosition(a, v); v.applyMatrix4(q.matrixWorld).applyMatrix4(inv); P.push(v.x, v.y, v.z); if (uv) U.push(g.attributes.uv.getX(a), g.attributes.uv.getY(a)); } });
    if (!P.length) throw new Error('“' + o.name + '” has no surface to turn into a mesh.');
    const mesh = new THREE.Mesh(geometry(fromBuffers(P, null, uv ? U : null), 32), new THREE.MeshStandardMaterial({color: mat && mat.color ? mat.color.getHex() : 0xb9b4ac, roughness: mat?.roughness ?? .55, metalness: mat?.metalness ?? .1})); mesh.castShadow = mesh.receiveShadow = true;
    const made = registerObject(o.name + ' mesh', mesh, 'mesh', {fit: false, meta: {customGeo: true, asset: 'made', noAuto: true}}); for (const k of ['position', 'quaternion', 'scale']) made.holder[k].copy(o.holder[k]); o.vis = false; o.holder.visible = false; bump(); markDirty(); uPush(); return made;
  }
  function clone(o) {
    if (!can(o)) return null; const src = o.root.material, one = Array.isArray(src) ? src[0] : o.root.userData._mat || src, mesh = new THREE.Mesh(o.root.geometry.clone(), new THREE.MeshStandardMaterial({color: one.color ? one.color.getHex() : 0xb9b4ac, roughness: one.roughness ?? .55, metalness: one.metalness ?? .1})); mesh.castShadow = mesh.receiveShadow = true; for (const k of ['position', 'quaternion', 'scale']) mesh[k].copy(o.root[k]);
    const n = registerObject(o.name + ' copy', mesh, 'mesh', {fit: false, meta: {customGeo: true, asset: 'made', noAuto: true}}); for (const k of ['position', 'quaternion', 'scale']) n.holder[k].copy(o.holder[k]);
    if (o.mods) { const r = o.mods; n.mods = {...r, list: JSON.parse(JSON.stringify(r.list)), gen: r.gen ? JSON.parse(JSON.stringify(r.gen)) : null, first: r.base, custom: true, cache: [], live: null, errors: []}; } doc().copyAppearance(o, n); return n;
  }
  function spread(on, item, p) {
    const flat = o => { const g = o.root.geometry.clone(); o.root.updateMatrix(); g.applyMatrix4(o.root.matrix); g.scale(o.holder.scale.x, o.holder.scale.y, o.holder.scale.z); const m = read(g); g.dispose(); return m; }, m = scatter(flat(on), flat(item), p), mat = item.root.material, one = Array.isArray(mat) ? mat[0] : item.root.userData._mat || mat;
    const mesh = new THREE.Mesh(geometry(m, 32), new THREE.MeshStandardMaterial({color: one.color ? one.color.getHex() : 0xb9b4ac, roughness: one.roughness ?? .55, metalness: one.metalness ?? .1})); mesh.castShadow = mesh.receiveShadow = true; const o = registerObject(item.name + ' on ' + on.name, mesh, 'mesh', {fit: false, meta: {customGeo: true, asset: 'made', noAuto: true}}); o.holder.position.copy(on.holder.position); o.holder.quaternion.copy(on.holder.quaternion); doc().copyAppearance(item, o); bump(); markDirty(); uPush(); return o;
  }

  /* ---------- for agents ---------- */
  const need = o => { if (!can(o)) throw new Error('“' + o.name + '” is not a plain mesh. Run convert on it first.'); return rec(o); };
  function command(o, a) {
    const r = need(o); flush(o); const step = s => { const [q] = cleanStack([{t: s.t || s.type, on: s.on, p: {...defaults2(s.t || s.type), ...(s.p || s.params || {})}}]); if (!q) throw new Error('Unknown modifier "' + (s.t || s.type) + '". Pick from: ' + Object.keys(MODS).join(', ') + '.'); return q; };
    if (a.stack) r.list = a.stack.map(step); if (a.add) r.list.push(...[].concat(a.add).map(step));
    if (a.edit) { const q = r.list[a.edit.index]; if (!q) throw new Error('There is no step ' + a.edit.index + '. This object has ' + r.list.length + '.'); r.list[a.edit.index] = step({t: q.t, on: a.edit.on ?? q.on, p: {...q.p, ...(a.edit.params || {})}}); }
    if (a.remove != null) r.list.splice(a.remove, 1); if (a.clear) r.list = []; if (a.shade) r.shade = {auto: 32, flat: 0, smooth: 180}[a.shade] ?? 32;
    if (a.shape) { if (!r.gen) throw new Error('Only shapes from make can be reshaped. Use add for modifiers.'); r.gen = cleanGen({t: r.gen.t, p: {...r.gen.p, ...a.shape}}); r.live = null; regen(o, true); }
    show(o); const errors = r.errors.slice(); if (a.apply) commit(o); else { markDirty(); uPush(); } refresh(); return {id: o.id, name: o.name, stack: r.list.map((s, index) => ({index, type: s.t, on: s.on, params: s.p})), shape: r.gen ? {type: r.gen.t, params: r.gen.p.rings ? {...r.gen.p, rings: r.gen.p.rings.length + ' outlines'} : r.gen.p} : null, triangles: r.tris, ...(errors.length ? {errors} : {})};
  }
  const defaults2 = t => Object.hasOwn(MODS, t) ? defaults(t) : {};
  const SIDE = {top: [0, 1, 0], bottom: [0, -1, 0], right: [1, 0, 0], left: [-1, 0, 0], front: [0, 0, 1], back: [0, 0, -1]};
  function edit(o, a) {
    need(o); flush(o); const g = o.root.geometry, m = PE.fromBuffers(g.attributes.position.array, g.index ? g.index.array : null), q = o.holder.quaternion.clone().multiply(o.root.quaternion).invert(), s = Math.abs(o.holder.scale.x * o.root.scale.x) || 1, amt = (+a.amount || 0) / s; let sel;
    if (a.faces === 'all' || a.faces == null) sel = new Set(m.T.keys()); else { const d = Array.isArray(a.faces) ? a.faces : SIDE[a.faces]; if (!d) throw new Error('faces: all, top, bottom, left, right, front, back, or a direction [x,y,z].'); const v = new THREE.Vector3(...d).applyQuaternion(q); sel = PE.facing(m, [v.x, v.y, v.z], a.within ?? 30); }
    if (!sel.size) throw new Error('No faces point that way. Try another side or a larger within (degrees).');
    const lim = PE.shortestEdge(m, sel), w = Math.min(Math.abs(amt), Number.isFinite(lim) ? lim * .45 : Infinity), F = {extrude: () => PE.extrude(m, sel, amt), inset: () => PE.inset(m, sel, w), bevel: () => PE.bevel(m, sel, w), push: () => PE.push(m, sel, amt), delete: () => PE.remove(m, sel), subdivide: () => PE.subdivide(m, sel), flatten: () => PE.flatten(m, sel)}; if (!Object.hasOwn(F, a.op)) throw new Error('op: ' + Object.keys(F).join(', ') + '.');
    const res = F[a.op](), b = PE.toBuffers(res.mesh), n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); n.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3)); n.computeBoundingBox(); n.computeBoundingSphere(); o.root.geometry = n; g.dispose(); commit(o); try { Promise.resolve(accelerate(THREE, o.root)).catch(() => {}); } catch (x) {} bump(); return {id: o.id, faces: sel.size, triangles: res.mesh.T.length};
  }

  /* ---------- the project file ---------- */
  const save = o => { flush(o); const r = o.mods; if (!r || (!r.list.length && !r.gen && r.shade === 32)) return null; return {geometry: geometry(bases.get(r.base), 32), mods: r.list, gen: r.gen, shade: r.shade}; };
  function restore(o, it) { const r = rec(o); r.custom = true; r.list = cleanStack(it.mods); r.gen = cleanGen(it.gen); r.shade = [0, 32, 180].includes(it.shade) ? it.shade : 32; show(o); }

  /* ---------- the panel ---------- */
  async function outline(file) {
    const bm = await createImageBitmap(file), k = Math.min(1, 520 / Math.max(bm.width, bm.height)), cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(bm.width * k)); cv.height = Math.max(2, Math.round(bm.height * k)); const g = cv.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, cv.width, cv.height); const w = cv.width, h = cv.height, d = g.getImageData(0, 0, w, h).data, a = new Float32Array(w * h); let clear = 0; for (let i = 0; i < a.length; i++) { a[i] = d[i * 4 + 3] / 255; if (a[i] < .1) clear++; }
    if (clear < a.length * .01) { /* no cut-out: whatever differs from the corners is the shape */ const c = [0, w - 1, (h - 1) * w, h * w - 1].map(i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]), m = [0, 1, 2].map(q => c.map(x => x[q]).sort((x, y) => x - y)[1]); let top = 1; for (let i = 0; i < a.length; i++) { a[i] = Math.hypot(d[i * 4] - m[0], d[i * 4 + 1] - m[1], d[i * 4 + 2] - m[2]); top = Math.max(top, a[i]); } for (let i = 0; i < a.length; i++) a[i] = Math.min(1, a[i] / top * 1.6); }
    let tol = .4, r; do { r = trace(a, w, h, {tolerance: tol, min: w * h * .00012}); tol *= 1.6; } while (r.reduce((s, q) => s + q.length, 0) > 3500 && tol < 12); if (!r.length) throw new Error('No clear shape in that picture. Use a cut-out, or a dark shape on a light background.'); return r.map(q => q.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]));
  }
  const pick = () => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files[0]); i.click(); });
  async function start(t) {
    try { let p = {}; if (t === 'logo') { const f = await pick(); if (!f) return; p = {rings: await outline(f)}; } const o = make(t, p); showPage('modify'); setTimeout(() => { try { frame(o); } catch (e) {} if (t === 'text' && matchMedia('(pointer:fine)').matches) { const i = document.querySelector('.mod-text'); if (i) { i.focus(); i.select(); } } }, 420); }
    catch (e) { toast(String(e.message || e), 4500); }
  }
  function field(host, o, d, p, change) {
    if (d.type === 'num') { const r = sliderRow(host, d.label, () => p[d.k], v => { p[d.k] = d.step >= 1 ? Math.round(v) : v; change(); }, d.min, d.max, d.step, d.step >= 1 ? v => String(Math.round(v)) : undefined); r.querySelector('input').setAttribute('aria-label', d.label); return; }
    if (d.type === 'axis') { host.append(el('div', 'sub', d.label)); chipRow(host, ['x', 'y', 'z'].map(v => [v, v.toUpperCase()]), v => p[d.k] === v, v => { p[d.k] = v; change(); }); return; }
    if (d.type === 'bool') { const row = el('div', 'chips'), b = el('button', 'chip', d.label); b.type = 'button'; b.setAttribute('aria-pressed', p[d.k]); b.onclick = () => { p[d.k] = !p[d.k]; b.setAttribute('aria-pressed', p[d.k]); change(); }; row.append(b); host.append(row); return; }
    if (d.type === 'pick') { host.append(el('div', 'sub', d.label)); chipRow(host, d.options.map(v => [v, v]), v => p[d.k] === v && !(d.k === 'profile' && p.points), v => { p[d.k] = v; if (d.k === 'profile') delete p.points; change(); if (d.k === 'profile') paint(o); }); return; }
    const i = el('textarea', 'mod-text'); i.rows = 1; i.value = p[d.k]; i.maxLength = d.max; i.setAttribute('aria-label', d.label); i.addEventListener('keydown', e => e.stopPropagation()); i.addEventListener('input', () => { p[d.k] = i.value.trim() ? i.value : ' '; i.rows = Math.min(4, i.value.split('\n').length); if (i.value.trim()) change(); }); host.append(i);
  }
  /* draw half of the outline; it is spun around the line on the left */
  function pad(host, o, p) {
    const cv = el('canvas', 'mod-pad'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Draw half of the shape. The line on the left is its middle.'); host.append(cv); const g = cv.getContext('2d'); let pts = null;
    const draw = () => { const w = cv.clientWidth, h = cv.clientHeight, k = devicePixelRatio || 1; if (!w) return requestAnimationFrame(() => cv.isConnected && draw()); cv.width = w * k; cv.height = h * k; g.scale(k, k); g.strokeStyle = '#fff5'; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(16, 8); g.lineTo(16, h - 8); g.stroke(); g.setLineDash([]); const q = pts || (p.points || PROFILES[p.profile]); const H = Math.max(...q.map(v => v[1])) || 1, R = Math.max(...q.map(v => v[0])) || 1, s = pts ? 1 : Math.min((h - 28) / H, (w - 40) / R); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineJoin = g.lineCap = 'round'; g.beginPath(); q.forEach((v, i) => { const x = 16 + v[0] * s, y = h - 14 - v[1] * s; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
    const at = e => { const b = cv.getBoundingClientRect(); return [Math.max(0, e.clientX - b.left - 16), b.bottom - 14 - e.clientY]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); pts = [at(e)]; draw(); }); cv.addEventListener('pointermove', e => { if (!pts) return; const q = at(e), l = pts[pts.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 5) { pts.push(q); draw(); } });
    const end = () => { if (!pts) return; let q = pts; pts = null; if (q.length > 3) { if (q[0][1] > q[q.length - 1][1]) q.reverse(); for (let n = 0; n < 2; n++) q = q.map((v, i) => i && i < q.length - 1 ? [(q[i - 1][0] + v[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + v[1] * 2 + q[i + 1][1]) / 4] : v); const lo = Math.min(...q.map(v => v[1])); p.points = q.slice(0, 400).map(v => [Math.round(v[0]) / 100, Math.round(v[1] - lo) / 100]); regenSoon(o); } draw(); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); draw();
    host.append(el('div', 'mod-empty', 'Draw here to make your own. The dashed line is the middle.'));
  }
  function paint(o) { if (shown && shown.isConnected && o && o.id === S.sel && !shown.querySelector('.mod-body input:focus,.mod-text:focus') && !dragging) panel(shown, o); else if (shown && o && o.id === S.sel) { const t = shown.querySelector('[data-tris]'); if (t) t.textContent = count(o); err(o); } }
  let dragging = false; addEventListener('pointerdown', e => { dragging = !!(e.target.closest && e.target.closest('.mod input,.mod-pad')); }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (!dragging) return; dragging = false; const o = objById(S.sel); if (o && wait.has(o.id)) flush(o); }, true);
  const count = o => (o.mods ? o.mods.tris ?? 0 : o.root.geometry.index ? o.root.geometry.index.count / 3 : o.root.geometry.attributes.position.count / 3).toLocaleString('en') + ' triangles';
  const err = o => { const h = shown.querySelector('[data-err]'); if (!h) return; const l = o.mods ? [...(o.mods.genErr ? [o.mods.genErr] : []), ...o.mods.errors] : []; h.replaceChildren(...l.map(t => el('div', 'mod-err', t))); };
  function panel(host, o) {
    shown = host; host.replaceChildren(); if (!o) { host.append(el('div', 'mod-empty', 'Tap an object to modify it.')); return; }
    if (!can(o)) { const s = sec(host, 'Modifiers'); s.append(el('div', 'mod-empty', '“' + o.name + '” is built from parts. Turn it into one mesh to bend, twist, melt or repeat it. The original is hidden, not deleted, and textures stay with it.'), btn('Turn into a mesh', 'pri', () => { try { const m = convert(o); c.select(m.id); showPage('modify'); } catch (e) { toast(String(e.message || e), 5000); } })); return; }
    const r = o.mods, box = el('div'); box.dataset.err = ''; host.append(box);
    if (r && r.gen) { const G = GENS[r.gen.t], s = el('div', 'mod'), b = el('div', 'mod-body'); const h = el('div', 'mod-head'), n = el('button', 'mod-name'); n.type = 'button'; n.innerHTML = icon(r.gen.t) + '<span>' + G.label + '</span>'; h.append(n); s.append(h, b); n.onclick = () => { b.hidden = !b.hidden; }; if (r.gen.t === 'lathe') pad(b, o, r.gen.p); if (r.gen.t === 'logo') b.append(btn('Choose another picture', '', async () => { const f = await pick(); if (f) try { r.gen.p.rings = await outline(f); regenSoon(o); } catch (e) { toast(String(e.message || e), 4500); } })); for (const d of G.params) field(b, o, d, r.gen.p, () => regenSoon(o)); host.append(s); }
    const list = r ? r.list : []; list.forEach((s, i) => {
      const d = MODS[s.t], w = el('div', 'mod'), h = el('div', 'mod-head'), b = el('div', 'mod-body'), n = el('button', 'mod-name'); if (!s.on) w.dataset.off = ''; n.type = 'button'; n.innerHTML = icon(s.t) + '<span>' + d.label + '</span>'; n.setAttribute('aria-expanded', openStep === i); b.hidden = openStep !== i; n.onclick = () => { openStep = openStep === i ? -1 : i; panel(host, o); };
      const act = (path, label, fn, off) => { const q = el('button'); q.type = 'button'; q.setAttribute('aria-label', label + ' ' + d.label); q.title = label; q.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>'; q.disabled = !!off; q.onclick = () => { fn(); show(o); done(o); panel(host, o); }; return q; };
      h.append(n, act('<path d="m6 14 6-6 6 6"/>', 'Move up', () => { list.splice(i - 1, 0, list.splice(i, 1)[0]); openStep = i - 1; }, !i), act('<path d="m6 10 6 6 6-6"/>', 'Move down', () => { list.splice(i + 1, 0, list.splice(i, 1)[0]); openStep = i + 1; }, i === list.length - 1), act(s.on ? '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/>' : '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><path d="M4 4l16 16"/>', s.on ? 'Turn off' : 'Turn on', () => { s.on = !s.on; }), act('<path d="M6 6l12 12M18 6 6 18"/>', 'Remove', () => { list.splice(i, 1); openStep = -1; }));
      for (const q of d.params) field(b, o, q, s.p, () => { later(o); if (q.type !== 'num') setTimeout(() => done(o), 0); }); w.append(h, b); host.append(w);
    });
    const add = t => { const q = rec(o); const p = defaults(t); if (['bend', 'twist', 'taper', 'stretch'].includes(t)) { const b = o.root.geometry.boundingBox || (o.root.geometry.computeBoundingBox(), o.root.geometry.boundingBox), z = b.getSize(new THREE.Vector3()); p.axis = z.x > z.y * 1.2 && z.x >= z.z ? 'x' : z.z > z.y * 1.2 ? 'z' : 'y'; } q.list.push({t, on: true, p}); openStep = q.list.length - 1; show(o); done(o); panel(host, o); navigator.vibrate?.(8); if (q.errors.length) toast(q.errors[q.errors.length - 1], 4500); requestAnimationFrame(() => host.querySelectorAll('.mod')[openStep + (q.gen ? 1 : 0)]?.scrollIntoView({block: 'nearest'})); };
    if (!list.length && !(r && r.gen)) host.append(el('div', 'mod-empty', 'Stack changes on this shape. Each one stays editable, and you can switch it off or remove it later.'));
    const groups = [...new Set(Object.values(MODS).map(m => m.group))]; for (const g of groups) { host.append(el('div', 'mod-h', g)); const w = el('div', 'mod-grid'); for (const [k, m] of Object.entries(MODS)) if (m.group === g) { const b = el('button'); b.type = 'button'; b.title = m.hint; b.dataset.mod = k; b.innerHTML = icon(k) + '<span>' + m.label + '</span>'; b.onclick = () => add(k); w.append(b); } host.append(w); }
    host.append(el('div', 'mod-h', 'Shading')); chipRow(host, [[32, 'Auto'], [0, 'Flat'], [180, 'Smooth']], v => (r ? r.shade : 32) === v, v => { rec(o).shade = v; show(o); done(o); });
    const others = S.objs.filter(q => q !== o && q.vis && can(q)); if (others.length) { host.append(el('div', 'mod-h', 'Scatter on this')); const f = el('select', 'field'), p = {count: 60, scale: .12, vary: .4, seed: 1}; f.setAttribute('aria-label', 'Object to scatter'); for (const q of others) f.add(new Option(q.name, q.id)); host.append(f); const m = el('div', 'mod-body'); sliderRow(m, 'Copies', () => p.count, v => { p.count = Math.round(v); }, 1, 600, 1, v => String(Math.round(v))); sliderRow(m, 'Size', () => p.scale, v => { p.scale = v; }, .01, .6, .01); sliderRow(m, 'Vary', () => p.vary, v => { p.vary = v; }, 0, .95, .01); sliderRow(m, 'Seed', () => p.seed, v => { p.seed = Math.round(v); }, 0, 99, 1, v => String(Math.round(v))); m.append(btn('Scatter', 'pri', () => { try { const q = objById(+f.value); if (q) spread(o, q, p); } catch (e) { toast(String(e.message || e), 4500); } })); host.append(m); }
    const foot = el('div', 'mod-foot'); if (r && (list.length || r.gen)) { foot.append(btn('Apply all', '', () => { flush(o); commit(o); panel(host, o); toast('Applied. The shape is now a plain mesh.', 2400); })); if (list.length) foot.append(btn('Remove all', '', () => { r.list = []; openStep = -1; show(o); done(o); panel(host, o); })); } const t = el('div', 'mod-empty', count(o)); t.dataset.tris = ''; t.style.margin = '12px 0 0'; host.append(foot, t); err(o);
  }
  return {targets, drive, can, snap, apply, begin, commit, make, convert, clone, spread, command, edit, save, restore, panel, start, GENS, MODS, changed: o => !plain(o.mods), info: o => o.mods && !plain(o.mods) ? {steps: o.mods.list.map(s => s.t), shape: o.mods.gen ? o.mods.gen.t : undefined} : null, geoToBytes};
}
