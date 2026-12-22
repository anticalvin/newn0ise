// The model library for Core: one API (app.models) behind the Models tab, the n0.exec commands and the MCP tools.
//   search / resolve   one list over the bundled catalog, furniture, models you imported and (online) Poly Haven, with fuzzy names and "did you mean" errors
//   add / set          place a model with exact metres: position, yaw, height or size, floor and wall snap, colliders from the real geometry
//   scale.*            check and fix sizes against the real-world table in scalekit.js
//   scene.library      the scenes, worlds and projects that already exist, loadable as a template
//   character.*        bring in a rigged character and make it the player or a fighter (rigimport.js does the rigging)
import * as THREE from 'three';
import { KINDS, kindOf, check, kindNames } from './scalekit.js';
import { loadFiles, toFiles } from './modelfiles.js';
import { prepareTemplate, instantiate, ROLES } from './rigimport.js';
import { actorVisual } from './levelkit.js';

const fail = (code, msg, extra = {}) => ({ ok: false, code, msg, ...extra });
const r3 = n => +(+n).toFixed(3), fin = (...v) => v.every(x => Number.isFinite(+x) && x !== null && x !== '');
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const lev = (a, b) => { const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(c[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };

export function createModels(app) {
  const M = { templates: new Map(), playerModel: null };
  const A = () => app.assets, core = () => app.core;
  M.kinds = kindNames;

  // ---------- library ----------
  const rec = m => { const sz = m._size || m.declared || m.size || null; return { id: m.id, name: m.name, category: m.category, kind: m.kind || kindOf(m), size: sz ? sz.map(r3) : null, tags: m.tags, source: m.imported ? 'imported' : m.category === 'furniture' ? 'furniture' : m.format === 'glb' ? 'catalog' : 'procedural', license: m.license, ...(m.rig ? { rig: m.rig } : {}), ...(m.mount ? { mount: m.mount, elev: m.elev } : {}) }; };
  M.categories = () => { const c = {}; for (const m of A().items.values()) c[m.category] = (c[m.category] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([category, count]) => ({ category, count })); };
  function score(m, q, toks) {
    const id = norm(m.id), nm = norm(m.name), tg = (m.tags || []).map(norm), hay = id + ' ' + nm + ' ' + tg.join(' ');
    if (id === q || nm === q) return 100; if (id.endsWith(' ' + q) || nm === q + 's') return 90;
    let s = 0; for (const t of toks) { if (id.split(' ').includes(t) || nm.split(' ').includes(t)) s += 30; else if (tg.includes(t)) s += 20; else if (hay.includes(t)) s += 8; else s -= 40; }
    return s;
  }
  M.search = (o = {}) => {
    const q = norm(o.query || o.name), toks = q.split(' ').filter(Boolean), lim = Math.min(200, Math.max(1, +o.limit || 30));
    if (o.source === 'polyhaven' || o.source === 'online') return M.searchOnline(o);
    let list = [...A().items.values()].filter(m => (!o.category || norm(m.category) === norm(o.category)) && (!o.kind || (m.kind || kindOf(m)) === o.kind) && (!o.source || rec(m).source === o.source));
    if (!toks.length) list.sort((a, b) => (b.category === 'furniture') - (a.category === 'furniture'));
    if (toks.length) list = list.map(m => [m, score(m, q, toks)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const offset = Math.max(0, Math.floor(+o.offset || 0));
    const out = list.slice(offset, offset + lim).map(rec); for (const x of out) if (!x.size) { try { x.size = A().size(x.id).map(r3); } catch (e) { /* not loaded */ } }
    return { ok: true, count: list.length, shown: out.length, models: out, hint: out.length ? 'Add one with {"cmd":"model.add","name":"' + out[0].id + '","at":[0,0]}' : 'Nothing matched. Try model.categories, a shorter word, or source:"polyhaven" for online models.' };
  };
  let ph = null;
  M.searchOnline = async (o = {}) => {
    try { if (!ph) ph = await (await import('../phmodels.js')).modelList(); } catch (e) { return fail('model.offline', 'Could not reach Poly Haven (' + e.message + '). Bundled and imported models still work offline: drop source.', {}); }
    const q = norm(o.query || o.name), toks = q.split(' ').filter(Boolean), lim = Math.min(100, Math.max(1, +o.limit || 30));
    const list = ph.filter(m => (!o.category || m.cats.includes(o.category)) && toks.every(t => norm(m.name + ' ' + m.tags.join(' ')).includes(t)));
    return { ok: true, count: list.length, shown: Math.min(lim, list.length), models: list.slice(0, lim).map(m => ({ id: 'ph:' + m.id, name: m.name, category: m.cats[0] || 'model', tags: m.tags.slice(0, 6), source: 'polyhaven', license: 'CC0 (Poly Haven)' })), hint: 'Add one with {"cmd":"model.add","name":"ph:<id>","at":[0,0]}. Needs a network when placed.' };
  };
  // exact id, ph:<id>, exact name, then best fuzzy match; throws a structured error with suggestions
  M.resolve = name => {
    const raw = String(name || '').trim(); if (!raw) throw Object.assign(new Error('Give a model name or id, for example "chair" or "furniture.sofa".'), { code: 'model.name', path: 'name' });
    if (/^ph:[a-z0-9_]{2,64}$/.test(raw)) return { id: raw, online: raw.slice(3) };
    if (A().has(raw)) return { id: raw }; const q = norm(raw), toks = q.split(' ').filter(Boolean);
    const all = [...A().items.values()], exact = all.find(m => norm(m.name) === q || norm(m.id) === q); if (exact) return { id: exact.id };
    const ranked = all.map(m => [m, score(m, q, toks)]).sort((a, b) => b[1] - a[1]);
    if (ranked[0] && ranked[0][1] >= 30 * toks.length - 5 && (!ranked[1] || ranked[0][1] > ranked[1][1])) return { id: ranked[0][0].id, matched: ranked[0][0].name };
    if (ranked[0] && ranked[0][1] >= 30 * toks.length - 5) return { id: ranked[0][0].id, matched: ranked[0][0].name, alternatives: ranked.slice(1, 4).filter(x => x[1] === ranked[0][1]).map(x => x[0].id) };
    const near = all.map(m => [m, Math.min(lev(q, norm(m.name)), lev(q, norm(m.id).split(' ').pop()))]).sort((a, b) => a[1] - b[1]).slice(0, 5).filter(x => x[1] <= Math.max(3, q.length / 2)).map(x => x[0].id);
    throw Object.assign(new Error(`No model called "${raw}".` + (near.length ? ' Did you mean ' + near.join(', ') + '?' : ' Run {"cmd":"model.search","query":"' + (toks[0] || 'chair') + '"} or {"cmd":"model.categories"}.')), { code: 'model.unknown', path: 'name', suggest: near });
  };

  // ---------- placement ----------
  const phys = () => app.phys;
  function castDir(o, d, max) {
    const p = phys(); if (!p || !p.ready) return null; const R = p.R; const ray = new R.Ray({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z });
    const f = R.QueryFilterFlags ? R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC : undefined, pl = app.player;
    const h = p.world.castRayAndGetNormal(ray, max, true, f, undefined, undefined, pl && pl.body || undefined); return h ? { t: h.timeOfImpact, n: h.normal } : null;
  }
  M.floorAt = (x, z, fromY) => { const base = app.terrain.hAt(x, z), y0 = Number.isFinite(fromY) ? fromY : base + 1.6, h = castDir({ x, y: y0, z }, { x: 0, y: -1, z: 0 }, 60); return h ? Math.max(base, y0 - h.t) : base; };
  M.wallNear = (x, y, z, reach = 4) => {
    let best = null; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, d = { x: Math.sin(a), y: 0, z: Math.cos(a) }, h = castDir({ x, y, z }, d, reach); if (h && Math.abs(h.n.y) < 0.35 && (!best || h.t < best.t)) best = { ...h, p: { x: x + d.x * h.t, z: z + d.z * h.t } }; }
    return best;
  };
  // size of an asset (metres, scale 1) without placing it
  const unitSize = id => A().size(id);

  M.add = async (c = {}) => {
    const warnings = []; let res;
    try { res = M.resolve(c.name != null ? c.name : c.id != null && !c.entityId ? c.id : c.assetId); } catch (e) { return fail(e.code || 'model.unknown', e.message, { path: e.path, suggest: e.suggest }); }
    const id = res.id; const matched = res.matched ? `"${c.name}" matched ${res.matched} (${id})` + (res.alternatives ? '; other matches: ' + res.alternatives.join(', ') : '') : undefined;
    const E = app.entities;
    // exact metres in, validated
    const pos = Array.isArray(c.position) ? c.position.map(Number) : null, at = Array.isArray(c.at) ? c.at.map(Number) : null;
    if (pos && (pos.length !== 3 || !pos.every(Number.isFinite))) return fail('model.position', 'position must be [x,y,z] in metres, for example [2,0,3].', { path: 'position' });
    if (at && (at.length < 2 || !at.slice(0, 2).every(Number.isFinite))) return fail('model.at', 'at must be [x,z] in metres, for example [2,3] (y comes from the floor).', { path: 'at' });
    for (const k of ['height', 'width', 'depth', 'scale', 'yawDeg']) if (c[k] != null && !Number.isFinite(+c[k])) return fail('model.number', `${k} must be a number (metres, or degrees for yawDeg).`, { path: k });
    if (c.size != null && !(Array.isArray(c.size) && c.size.length === 3 && c.size.every(v => v === null || Number.isFinite(+v)))) return fail('model.size', 'size must be [width, height, depth] in metres (use null to keep a side), for example [1.2,0.8,0.6].', { path: 'size' });
    let unit, kind, meta, spec;
    if (res.online) {
      meta = { id, name: res.online, category: 'online', tags: [] }; unit = null; kind = kindOf({ id: res.online, name: res.online });
      spec = { prefab: 'model.online', parameters: { id: res.online, scale: Number.isFinite(+c.scale) ? +c.scale : 1 } };
    } else {
      meta = A().meta(id);
      try { await A().ensure(id); } catch (e) { return fail(e.code || 'model.load', 'Could not load ' + id + ': ' + e.message, { path: 'name' }); }
      unit = unitSize(id); kind = meta.kind || kindOf(meta); spec = { prefab: 'asset', parameters: { assetId: id } };
    }
    // scale: height / width / depth / size are exact metres; scale is a multiplier; the catalog size is the default
    let s = [1, 1, 1];
    if (unit) {
      if (c.size) s = c.size.map((v, i) => v == null ? null : (+v) / (unit[i] || 1)).map((v, i, a2) => v == null ? (a2.find(x => x != null) || 1) : v);
      else if (c.height != null) { const k = +c.height / (unit[1] || 1); s = [k, k, k]; } else if (c.width != null) { const k = +c.width / (unit[0] || 1); s = [k, k, k]; } else if (c.depth != null) { const k = +c.depth / (unit[2] || 1); s = [k, k, k]; }
      else if (c.scale != null) { const k = +c.scale; s = [k, k, k]; }
      if (s.some(v => !(v > 0.001 && v < 1000))) return fail('model.scale', 'That size would scale the model by ' + s.map(v => +v.toFixed(3)).join(' x ') + ', outside 0.001 to 1000. Check the numbers are in metres.', { path: 'size' });
      const w = [unit[0] * s[0], unit[1] * s[1], unit[2] * s[2]], chk = check(kind, w);
      if (!chk.ok) { if (c.autoscale === true && !c.size && c.height == null) { const k = chk.factor; s = s.map(v => v * k); warnings.push(`Resized by x${k.toFixed(3)} to a realistic ${kind}.`); } else warnings.push(`Size looks off for a ${kind}: ${chk.issues[0]}. Pass autoscale:true, or {"cmd":"scale.fix","id":"<id>"} afterwards.`); }
    } else if (Number.isFinite(+c.scale)) s = [+c.scale, +c.scale, +c.scale];
    const dim = unit ? [unit[0] * s[0], unit[1] * s[1], unit[2] * s[2]] : [1, 1, 1];
    // where
    const f = app.focusPoint(), ax = at ? at[0] : pos ? pos[0] : f.x + (app.mode === 'explore' ? Math.sin(app.player.yaw) * 3 : 0), az = at ? at[1] : pos ? pos[2] : f.z + (app.mode === 'explore' ? Math.cos(app.player.yaw) * 3 : 0);
    const snap = c.snap || (pos ? 'none' : 'floor'); if (!['none', 'floor', 'wall'].includes(snap)) return fail('model.snap', 'snap must be "floor", "wall" or "none".', { path: 'snap' });
    let y = pos ? pos[1] : M.floorAt(ax, az, undefined), x = ax, z = az, yaw = Number.isFinite(+c.yawDeg) ? +c.yawDeg * Math.PI / 180 : Array.isArray(c.rotationDeg) ? (+c.rotationDeg[1] || 0) * Math.PI / 180 : Number.isFinite(+c.rotationDeg) ? +c.rotationDeg * Math.PI / 180 : 0;
    if (snap === 'floor' && pos) y = M.floorAt(x, z, pos[1] + 0.6);
    const elev = c.elevation != null ? +c.elevation : meta.mount === 'wall' ? meta.elev : null;
    if (Array.isArray(c.facing) && c.facing.length >= 2 && c.facing.every(Number.isFinite)) yaw = Math.atan2(+c.facing[0] - x, +c.facing[1] - z);
    if (snap === 'wall' || meta.mount === 'wall' && c.snap !== 'none') {
      const w = M.wallNear(x, y + 0.9, z, c.reach || 4);
      if (w) { const n = w.n, dist = (x - w.p.x) * n.x + (z - w.p.z) * n.z, half = dim[2] / 2 + 0.005; x -= n.x * (dist - half); z -= n.z * (dist - half); yaw = Math.atan2(n.x, n.z); if (elev != null) y = M.floorAt(x, z, y + 0.6) + elev; }
      else warnings.push('No wall within ' + (c.reach || 4) + ' m, so it was placed on the floor. Build a wall first, or pass position.');
    }
    if (elev != null && snap !== 'wall' && !pos && !(meta.mount === 'wall')) y += elev;
    const rot = [0, yaw, 0]; if (Array.isArray(c.rotationDeg) && c.rotationDeg.length === 3) { rot[0] = c.rotationDeg[0] * Math.PI / 180; rot[2] = c.rotationDeg[2] * Math.PI / 180; }
    const comp = c.collider === 'none' || c.solid === false ? { collider: { type: 'none' } } : c.collider === 'dynamic' ? { collider: { type: 'dynamic' } } : undefined;
    const r = core().createEntity({ ...spec, ...(c.entityId ? { id: c.entityId } : c.newId ? { id: c.newId } : {}), position: [r3(x), r3(y), r3(z)], rotation: rot.map(r3), scale: s.map(v => +v.toFixed(5)), ...(comp ? { components: comp } : {}), tags: ['placed', 'model', ...(kind ? [kind] : [])] }, 'model.add');
    if (!r.ok) return r;
    try { app.phys && app.phys.ready && app.phys.refreshQueries(); } catch (e) { /* next step */ }
    app.ui && app.ui.updHist && app.ui.updHist();
    const b = r.entity.bounds, boxes = unit ? (A().colliderBoxes(id) || []).length : 0;
    return { ok: true, msg: `Placed ${meta.name || id} at ${r3(x)}, ${r3(y)}, ${r3(z)}`, id: r.id, asset: id, kind: kind || null, position: [r3(x), r3(y), r3(z)], yawDeg: +(yaw * 180 / Math.PI).toFixed(1), size: unit ? dim.map(r3) : null, bounds: b, ...(matched ? { matched } : {}), collider: c.collider === 'none' ? 'none' : unit ? `${boxes} boxes from the real geometry` : 'built when the model has loaded', ...(warnings.length ? { warnings } : {}), next: `Move it: {"cmd":"model.set","id":"${r.id}","position":[x,y,z]}. Resize: {"cmd":"model.set","id":"${r.id}","height":1.2}.` };
  };
  M.set = (c = {}) => {
    const E = app.entities, id = String(c.id || ''); if (!E.recs.has(id)) return fail('entity.unknown', `No entity "${id}". Run {"cmd":"entity.list"}.`, { path: 'id' });
    const r = E.get(id), T = r.transform, patch = {};
    let unit = null; if (r.prefab === 'asset') { try { unit = unitSize(r.parameters.assetId); } catch (e) { /* ignore */ } }
    if (Array.isArray(c.position)) { if (!(c.position.length === 3 && c.position.every(Number.isFinite))) return fail('model.position', 'position must be [x,y,z] in metres.', { path: 'position' }); patch.position = c.position.map(Number); }
    else if (Array.isArray(c.at)) { if (!(c.at.length >= 2 && c.at.slice(0, 2).every(Number.isFinite))) return fail('model.at', 'at must be [x,z] in metres.', { path: 'at' }); patch.position = [+c.at[0], M.floorAt(+c.at[0], +c.at[1], T.position[1] + 0.6), +c.at[1]]; }
    if (Number.isFinite(+c.yawDeg)) patch.rotation = [T.rotation[0], +c.yawDeg * Math.PI / 180, T.rotation[2]]; else if (Array.isArray(c.rotationDeg) && c.rotationDeg.length === 3) patch.rotation = c.rotationDeg.map(d => +d * Math.PI / 180);
    if (unit) { let s = null; if (Array.isArray(c.size)) s = c.size.map((v, i) => v == null ? T.scale[i] : +v / unit[i]); else if (c.height != null) { const k = +c.height / unit[1]; s = [k, k, k]; } else if (c.width != null) { const k = +c.width / unit[0]; s = [k, k, k]; } else if (c.depth != null) { const k = +c.depth / unit[2]; s = [k, k, k]; } else if (c.scale != null) { s = [+c.scale, +c.scale, +c.scale]; }
      if (s) { if (s.some(v => !(v > 0.001 && v < 1000))) return fail('model.scale', 'Scale outside 0.001 to 1000. Check the numbers are in metres.', { path: 'size' }); patch.scale = s.map(v => +v.toFixed(5)); } }
    else if (c.scale != null && Number.isFinite(+c.scale)) patch.scale = [+c.scale, +c.scale, +c.scale];
    if (c.collider != null) patch.components = { collider: { type: c.collider === 'none' ? 'none' : 'static' } };
    if (!Object.keys(patch).length) return fail('model.nothing', 'Nothing to change. Pass position, at, yawDeg, height, width, depth, size, scale or collider.', {});
    const out = core().exec({ cmd: 'entity.set', id, ...patch }); if (!out.ok) return out; app.ui && app.ui.updHist && app.ui.updHist();
    return { ok: true, msg: 'Updated ' + id, id, position: out.entity.transform.position, scale: out.entity.transform.scale, bounds: out.entity.bounds, size: unit ? unit.map((u, i) => r3(u * out.entity.transform.scale[i])) : null };
  };

  // ---------- scale ----------
  const entInfo = id => {
    const E = app.entities, r = E.get(id), b = E.inspect(id).bounds; if (!b) return null; const size = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
    let kind = null, name = r.prefab; if (r.prefab === 'asset') { const m = A().meta(r.parameters.assetId); kind = m.kind || kindOf(m); name = m.name; } else if (r.prefab.startsWith('actor.')) kind = 'character'; else if (r.prefab === 'vehicle.car') kind = 'car'; else if (/^prop\.(crate|barrel)$/.test(r.prefab)) kind = 'crate'; else if (r.prefab === 'build.wall') kind = 'wall'; else kind = kindOf({ id: r.prefab, tags: r.tags || [] });
    return { id, prefab: r.prefab, asset: r.parameters.assetId, name, kind, size: size.map(r3) };
  };
  M.scaleCheck = c => {
    const E = app.entities, ids = c.id ? [String(c.id)] : E.list().map(x => x.id), out = [];
    if (c.id && !E.recs.has(ids[0])) return fail('entity.unknown', `No entity "${ids[0]}".`, { path: 'id' });
    for (const id of ids) { let i; try { i = entInfo(id); } catch (e) { continue; } if (!i || !i.kind) continue; const ch = check(i.kind, i.size); out.push({ ...i, ok: ch.ok, issues: ch.issues, fix: ch.ok ? null : { scale: ch.factor, targetHeight: ch.expected.typical } }); }
    const bad = out.filter(x => !x.ok); return { ok: true, checked: out.length, off: bad.length, entities: c.all || c.id ? out : bad, msg: bad.length ? `${bad.length} of ${out.length} objects look the wrong size. Fix: {"cmd":"scale.fix"}` : `All ${out.length} checked objects have plausible real-world sizes.`, standards: 'kinds: ' + kindNames().join(', ') };
  };
  M.scaleFix = c => {
    const rep = M.scaleCheck(c); if (!rep.ok) return rep; const fixed = [];
    for (const x of rep.entities) { if (x.ok) continue; if (x.prefab !== 'asset' && !c.id) continue; const r = app.entities.get(x.id), f = c.height ? +c.height / x.size[1] : x.fix.scale; if (!(f > 0.001 && f < 1000)) continue; const s = r.transform.scale.map(v => +(v * f).toFixed(5)); const o = core().exec({ cmd: 'entity.set', id: x.id, scale: s }); if (o.ok) fixed.push({ id: x.id, name: x.name, from: x.size, scale: s, factor: +f.toFixed(3) }); }
    app.ui && app.ui.updHist && app.ui.updHist(); return { ok: true, fixed, msg: fixed.length ? `Rescaled ${fixed.length} object(s). Undo with {"cmd":"undo"}.` : 'Nothing needed fixing.' };
  };
  // every catalog asset and the main prefabs, measured and compared with the table
  M.scaleAudit = async c => {
    await Promise.all([...A().items.values()].filter(m => m.format === 'glb' && !m.imported).map(m => A().ensure(m.id).catch(() => null)));
    const rows = []; const row = (name, kind, size) => { const ch = check(kind, size); rows.push({ name, kind, size: size.map(r3), ok: ch.ok, issues: ch.issues, expected: ch.expected }); };
    for (const m of A().items.values()) { try { const k = m.kind || kindOf(m); if (k) row(m.id, k, A().size(m.id)); } catch (e) { /* skip */ } }
    for (const k of ['brawler', 'heavy']) { const o = actorVisual(k, app.shared); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); row('actor.' + k, 'character', [b.x, b.y, b.z]); }
    const E = app.entities; for (const [prefab, kind, params] of [['prop.crate', 'crate'], ['prop.barrel', 'crate'], ['vehicle.car', 'car', { model: 'coupe' }], ['vehicle.car', 'car', { model: 'utility' }], ['build.wall', 'wall', {}]]) { try { const r = E.create({ prefab, ...(params ? { parameters: params } : {}), position: [0, 0, 0] }); const i = E.inspect(r.id); if (i.bounds) row(prefab + (params && params.model ? '.' + params.model : ''), kind, [i.bounds[3] - i.bounds[0], i.bounds[4] - i.bounds[1], i.bounds[5] - i.bounds[2]]); E.remove(r.id); } catch (e) { /* not available */ } }
    const bad = rows.filter(r => !r.ok); return { ok: true, checked: rows.length, off: bad.length, rows: c && c.all ? rows : bad, msg: `${rows.length} things measured, ${bad.length} outside the real-world table.` };
  };

  // ---------- scenes that already exist ----------
  M.sceneLibrary = async (c = {}) => {
    const q = norm(c.query), items = [];
    try { for (const p of await app.projects.registry()) items.push({ name: p.id, kind: 'project', title: p.name, about: p.about, template: p.template, load: `{"cmd":"scene.template","name":"${p.id}"}` }); } catch (e) { /* registry unavailable */ }
    try { for (const p of await app.projects.store.listProjects()) items.push({ name: 'saved:' + p.id, kind: 'saved project', title: p.name, load: `{"cmd":"scene.template","name":"saved:${p.id}"}` }); } catch (e) { /* none */ }
    for (const w of WORLDS) items.push({ name: 'world:' + w[0], kind: 'world', title: w[1], about: w[2], load: `{"cmd":"scene.template","name":"world:${w[0]}","mode":"merge","at":[0,0]}` });
    items.push({ name: 'sample-level', kind: 'level', title: 'Sample level', about: 'Stairs, ramp, crates, pickups, fighters and a car.', load: '{"cmd":"scene.template","name":"sample-level"}' });
    const list = q ? items.filter(i => norm(i.name + ' ' + i.title + ' ' + (i.about || '') + ' ' + i.kind).includes(q)) : items;
    return { ok: true, count: list.length, scenes: list, hint: 'Load one: {"cmd":"scene.template","name":"<name>"}. mode:"merge" adds worlds and projects to the current scene at at:[x,z].' };
  };
  const WORLDS = [['room-with-door', 'Room with a door', 'One room, a door, a table.'], ['two-rooms', 'Two rooms', 'Two connected rooms.'], ['garden', 'Garden', 'A walled garden.'], ['night-station', 'Night station', 'A small station at night.'], ['platform-course', 'Platform course', 'Jumping platforms.'], ['proving-ground', 'Proving ground', 'Ramps, walls and obstacles.']];
  const shift = (cmd, dx, dz) => { const c = structuredClone(cmd); if (Array.isArray(c.position)) { c.position[0] += dx; c.position[2] += dz; } if (c.transform && Array.isArray(c.transform.position)) { c.transform.position[0] += dx; c.transform.position[2] += dz; } if (Array.isArray(c.at)) { c.at[0] += dx; c.at[1] += dz; } if (Array.isArray(c.center)) { c.center[0] += dx; c.center[1] += dz; } if (c.x != null && c.z != null) { c.x += dx; c.z += dz; } return c; };
  M.sceneTemplate = async (c = {}) => {
    const name = String(c.name || ''); if (!name) return fail('scene.name', 'Give a scene name. Run {"cmd":"scene.library"} for the list.', { path: 'name' });
    const merge = c.mode === 'merge', at = Array.isArray(c.at) && c.at.length >= 2 ? [+c.at[0], +c.at[1]] : [0, 0]; if (!at.every(Number.isFinite)) return fail('scene.at', 'at must be [x,z] in metres.', { path: 'at' });
    const core2 = core();
    if (name === 'sample-level') { if (!merge) core2.exec({ cmd: 'level.new' }); return core2.exec({ cmd: 'level.sample' }); }
    if (name.startsWith('world:')) {
      const id = name.slice(6); if (!WORLDS.some(w => w[0] === id)) return fail('scene.unknown', `No world "${id}". Run {"cmd":"scene.library"}.`, { path: 'name' });
      let doc; try { const r = await fetch('worlds/' + id + '.n0world'); if (!r.ok) throw new Error('HTTP ' + r.status); doc = await r.json(); } catch (e) { return fail('scene.load', 'Could not load world ' + id + ': ' + e.message); }
      if (!merge) core2.exec({ cmd: 'scene.new', preset: 'blank' }); return core2.exec({ cmd: 'world.import', world: doc, at, name: id });
    }
    if (name.startsWith('saved:')) { if (merge) return fail('scene.merge', 'Saved projects can only replace the scene (mode:"replace").', { path: 'mode' }); return core2.exec({ cmd: 'project.open', id: name.slice(6) }); }
    const reg = await app.projects.registry().catch(() => []), p = reg.find(x => x.id === name);
    if (!p) { const near = reg.map(x => x.id).filter(i => lev(i, name) <= 4); return fail('scene.unknown', `No scene "${name}".` + (near.length ? ' Did you mean ' + near.join(', ') + '?' : ' Run {"cmd":"scene.library"}.'), { path: 'name', suggest: near }); }
    if (!merge) return core2.exec({ cmd: 'project.open', id: name });
    let doc; try { doc = await (await fetch(p.manifest)).json(); } catch (e) { return fail('scene.load', 'Could not read ' + p.manifest + ': ' + e.message); }
    const cmds = (doc.startScene && doc.startScene.commands) || []; let n = 0; const errs = [];
    for (const cmd of cmds) { if (!/^(entity\.create|asset\.place|prefab\.build|actor\.spawn|boulder\.drop|scatter\.add|weapon\.place)$/.test(cmd.cmd)) continue; const r = await core2.exec(shift(cmd, at[0], at[1])); if (r && r.ok) n++; else errs.push(r && r.msg); }
    const sc = doc.scenes && Object.values(doc.scenes)[0]; if (sc && sc.entities) for (const e of sc.entities) { const r = core2.exec({ cmd: 'entity.create', ...shift({ prefab: e.prefab, parameters: e.parameters, position: e.transform.position, rotation: e.transform.rotation, scale: e.transform.scale, components: e.components, tags: e.tags }, at[0], at[1]) }); if (r.ok) n++; else errs.push(r.msg); }
    return { ok: true, msg: `Merged ${n} objects from ${name} at [${at}]` + (errs.length ? `, ${errs.length} skipped (${errs[0]})` : ''), added: n };
  };

  // ---------- characters ----------
  M.templateFor = async id => {
    if (M.templates.has(id)) return M.templates.get(id);
    const it = app.importer.items.get(id); let input;
    if (it) input = [{ name: id + '.glb', bytes: it.bytes }]; else { const m = A().meta(id); if (!m.url) throw Object.assign(new Error(`"${id}" is not an imported model, so it has no skeleton to use.`), { code: 'character.source' }); input = m.url; }
    const L = await loadFiles(input), m = A().meta(id), T = await prepareTemplate(L, { height: m.charHeight || 1.7, humanMap: m.humanMap }); M.templates.set(id, T); return T;
  };
  M.applyToActor = async (actor, id, o = {}) => {
    const T = await M.templateFor(id); if (o.height && +o.height > 0 && +o.height !== T.height) { T.height = +o.height; }
    const drv = instantiate(T, actor.character); actor.character.useModel(drv); actor.modelAsset = id; return drv;
  };
  M.clearActor = actor => { actor.character.clearModel(); actor.modelAsset = null; };
  M.character = async (c = {}) => {
    const out = { ok: true };
    if (c.data || c.url || c.files || c.bytes) {
      const id = String(c.id || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z]+/, ''); if (!id) return fail('character.id', 'Give an id for the character, for example "hero". It is how you refer to it afterwards.', { path: 'id' });
      const height = +c.height > 0 ? +c.height : 1.7; if (!(height > 0.3 && height < 6)) return fail('character.height', 'height must be the character\'s height in metres, for example 1.7.', { path: 'height' });
      let r; try { r = await app.importer.import({ ...c, height, id, category: 'character', kind: 'character', collider: 'none', tags: ['character', 'rigged', ...(c.tags || [])] }); } catch (e) { return fail(e.code || 'character.import', e.message, { path: e.path }); }
      Object.assign(out, { id, imported: r });
      const m = A().meta(id); m.charHeight = height; M.templates.delete(id);
    }
    const id = String(c.model || c.asset || out.id || ''); if (!id) return fail('character.model', 'Give model:<imported character id>, or import one with data, url or files.', { path: 'model' });
    if (!A().has(id)) return fail('asset.unknown', `No model "${id}". Import it first: {"cmd":"character.import","id":"${id}","url":"...","license":"own"}`, { path: 'model' });
    let T; try { T = await M.templateFor(id); } catch (e) { return fail(e.code || 'character.load', e.message, { path: 'model' }); }
    if (+c.height > 0) T.height = +c.height;
    const target = c.target || (c.apply === false ? 'none' : 'player'), applied = [];
    try {
      if (target === 'player') { await M.applyToActor(app.player, id, { height: T.height }); M.playerModel = { asset: id, height: T.height }; applied.push('player'); core().dirty && core().dirty(); }
      else if (target === 'all') { for (const a of app.combat.enemies()) { await M.applyToActor(a, id, { height: T.height }); applied.push(a.kind); } }
      else if (target !== 'none') { const ent = app.entities.recs.get(String(target)); if (!ent || !ent.prefab.startsWith('actor.')) return fail('character.target', `target must be "player", "all", "none" or the id of an actor entity (actor.brawler, actor.heavy, actor.dummy), not "${target}".`, { path: 'target' }); core().exec({ cmd: 'entity.set', id: ent.id, parameters: { assetId: id } }); applied.push(ent.id + ' (shows when you press Play)'); }
    } catch (e) { return fail('character.apply', e.message); }
    const d = T.rigged ? 'rigged' : 'plain';
    return { ...out, ok: true, model: id, mode: d, mapped: T.how, bones: Object.fromEntries(Object.entries(T.map).map(([k, b]) => [k, b.name])), missing: ROLES.filter(r => !T.map[r] && /^(hips|head|upArm|lowArm|upLeg|lowLeg|foot)/.test(r)), height: T.height, facing: T.facing ? 'turned round (it faced -z)' : 'faces +z', clipping: T.clip ? { layers: T.clip.layers, verticesMovedUnderClothes: T.clip.pushed } : null, applied, ...(T.warnings.length ? { warnings: T.warnings } : {}), msg: d === 'rigged' ? `Rigged ${id} (${T.how}) and applied to ${applied.join(', ') || 'nothing yet'}. It walks, runs, fights, falls and gets up with the built-in animation.` : `${id} has no usable skeleton: it moves as a plain rigid model. ${T.warnings[0] || ''}` };
  };
  M.characterReset = (c = {}) => { const t = c.target || 'player'; if (t === 'player') { M.clearActor(app.player); M.playerModel = null; core().dirty && core().dirty(); return { ok: true, msg: 'The player is the built-in character again.' }; } if (t === 'all') { for (const a of app.combat.enemies()) M.clearActor(a); return { ok: true, msg: 'All fighters are built-in characters again.' }; } return fail('character.target', 'target must be "player" or "all".', { path: 'target' }); };
  M.characterList = () => ({ ok: true, characters: [...A().items.values()].filter(m => m.imported && (m.rig === 'skinned' || (m.tags || []).includes('character'))).map(m => ({ id: m.id, name: m.name, rig: m.rig, height: m.charHeight || null })), player: M.playerModel, hint: 'Import: {"cmd":"character.import","id":"hero","url":"https://.../hero.glb","license":"own"}. Roles looked for: ' + ROLES.join(', ') });
  // after a scene load: put the saved player model back (the imported asset is restored at boot)
  M.restore = async d => { if (d && d.player && A().has(d.player.asset)) { try { await M.applyToActor(app.player, d.player.asset, { height: d.player.height }); M.playerModel = d.player; } catch (e) { console.warn('player model not restored:', e.message); } } else if (M.playerModel && !(d && d.player)) { M.clearActor(app.player); M.playerModel = null; } };

  // ---------- commands ----------
  M.exec = (c, core2) => {
    switch (c.cmd) {
      case 'model.search': { const r = M.search(c); return r; }
      case 'model.categories': return { ok: true, categories: M.categories(), kinds: kindNames(), sources: ['catalog (bundled)', 'furniture', 'imported', 'polyhaven (online)'] };
      case 'model.add': return M.add(c);
      case 'model.set': return M.set(c);
      case 'model.import': return app.importer.import({ category: 'Imported', ...c }).catch(e => fail(e.code || 'asset.invalid', e.message, { path: e.path }));
      case 'scale.check': return M.scaleCheck(c);
      case 'scale.fix': return M.scaleFix(c);
      case 'scale.audit': return M.scaleAudit(c);
      case 'scene.library': return M.sceneLibrary(c);
      case 'scene.template': return M.sceneTemplate(c);
      case 'character.import': case 'character.setup': return M.character(c);
      case 'character.reset': return M.characterReset(c);
      case 'character.list': return M.characterList();
    }
    return fail('command.unknown', 'Unknown command ' + c.cmd);
  };
  void toFiles;
  return M;
}
