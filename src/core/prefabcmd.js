// prefab.* commands: make a prefab from placed entities, place instances, edit an instance and apply it back, revert, unpack, variants, share as a file.
// Data model and the override diff live in prefabdata.js (pure). Every command is one undo step (whole-entity snapshot) and either fully applies or changes nothing.
import * as THREE from 'three';
import { isDataComponent } from './components.js';
import { entropy } from './rng.js';
import { PrefabError, checkDef, resolve, dependsOn, defFromRecords, defEntitiesFromInstance, instanceSpecs, childId, diffRecord, applyPatch, patchEmpty } from './prefabdata.js';

export const PREFAB_COMMANDS = {
  'prefab.create': '{from:[entityIds] | id, name, ref?} → make a prefab from placed entities (and everything parented to them) and replace them with an instance, as one undo step. Nested prefabs are not supported yet: unpack the inner one first.',
  'prefab.variant': '{source, name, ref?} → a variant: the same parts as `source`, with its own changes. Later changes to the base reach the variant; the variant keeps what it changed.',
  'prefab.place': '{source, at?:[x,z] | position?:[x,y,z], rotationDeg?:[x,y,z], scale?, id?} → an instance of the prefab. Its parts are ordinary entities you can select and change; each change is an override of that instance only.',
  'prefab.apply': '{id (the instance or any of its parts)} → fold this instance into its prefab. Every other instance updates and keeps its own overrides. On a variant it records the changes as the variant\'s overrides.',
  'prefab.revert': '{id (instance or part), local?} → put the instance (or one part) back to what the prefab says, dropping its overrides and restoring deleted parts.',
  'prefab.unpack': '{id} → cut the link: the parts become ordinary entities and the instance root goes away. Undoable.',
  'prefab.list': '{} → the prefabs in this scene, their parts, variants and instance counts.',
  'prefab.inspect': '{id | source} → an instance: which prefab, and for each part what it overrides. Or a prefab: its parts, base and instances.',
  'prefab.delete': '{source} → remove a prefab definition. Refused while instances or variants use it.',
  'prefab.export': '{source} → Promise-free: a {format:"n0ise.prefab"} document (with its base prefabs) to move a prefab to another scene or project.',
  'prefab.import': '{doc, replace?:false} → add the prefabs of a prefab document. A ref that already exists is refused unless replace is true (then instances update, keeping their overrides).',
};

export class PrefabLib {
  constructor() { this.defs = new Map(); }
  get(ref) { return this.defs.get(ref); }
  toJSON() { return [...this.defs.values()].map(d => JSON.parse(JSON.stringify(d))); }
  load(list) { this.defs.clear(); for (const d of Array.isArray(list) ? list : []) { try { checkDef(d); this.defs.set(d.ref, JSON.parse(JSON.stringify(d))); } catch (e) { console.warn('prefab skipped', e.message); } } }
}

const fail = (code, msg, extra) => ({ ok: false, code, msg, ...(extra || {}) });
const slug = s => String(s || 'prefab').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'prefab';
const j = o => JSON.parse(JSON.stringify(o));

export function prefabCommand(app, core, c) {
  const E = app.entities, lib = app.prefabs, get = ref => lib.get(ref);
  const snap = () => ({ ents: E.serialize(), defs: lib.toJSON() });
  const restore = s => { lib.load(s.defs); E.load(s.ents); };
  // run fn as one undo step; any throw puts everything back
  const tx = (label, fn) => {
    const before = snap();
    try { const out = fn(); const after = snap(); core.push({ label, undo: () => restore(before), redo: () => restore(after) }); return out; }
    catch (e) { restore(before); if (e instanceof PrefabError) return fail(e.code, e.message); if (e && e.code) return fail(e.code, e.message, e.path ? { path: e.path } : undefined); throw e; }
  };
  const rootOf = id => { const r = E.get(String(id)); if (r.link) return r.link.inst; if (r.prefab === 'prefab.instance') return r.id; throw new PrefabError('prefab.notinstance', `"${id}" is not a prefab instance or one of its parts.`); };
  const defOf = root => { const ref = E.get(root).parameters.source, d = get(ref); if (!d) throw new PrefabError('prefab.missing', `Instance "${root}" uses prefab "${ref}", which is not in this scene. Import it again or unpack the instance.`); return d; };
  const resolved = d => resolve(d, get);
  const instances = ref => [...E.recs.values()].filter(r => r.prefab === 'prefab.instance' && r.parameters.source === ref).map(r => r.id);
  const instancesUsing = ref => [...E.recs.values()].filter(r => r.prefab === 'prefab.instance').filter(r => { const d = get(r.parameters.source); return d && (d.ref === ref || dependsOn(d, get, ref)); }).map(r => r.id);

  // bring one instance in line with entity list `now`, keeping the difference it already had from `was` (an empty `was` = drop all overrides). only: restrict to one part.
  function syncInstance(root, was, now, only) {
    const specs = instanceSpecs(now, root), byLocal = new Map(specs.map(s => [s.link.local, s])), wasBy = new Map(was.map(e => [e.local, e]));
    for (const s of specs) {
      if (only && s.link.local !== only) continue;
      const cur = E.recs.get(s.id), old = wasBy.get(s.link.local);
      if (!cur) { if (!E.recs.has(s.parent)) continue; E.create(s); continue; }
      if (cur.prefab !== s.prefab) { E.remove(cur.id); E.create(s); continue; }
      const ov = old ? diffRecord(old, cur) : {}, target = applyPatch(s, ov), d = diffRecord(cur, target);
      if (patchEmpty(d)) continue;
      const comps = { ...target.components }; for (const k of Object.keys(cur.components || {})) if (!(k in comps) && isDataComponent(k)) comps[k] = null;
      E.set(s.id, { transform: target.transform, parameters: target.parameters, components: comps, tags: target.tags });
    }
    if (!only) for (const r of [...E.recs.values()]) if (r.link && r.link.inst === root && !byLocal.has(r.link.local) && E.recs.has(r.id)) E.remove(r.id);
  }
  const propagate = (beforeRes, skip) => { for (const r of [...E.recs.values()].filter(x => x.prefab === 'prefab.instance')) { const d = get(r.parameters.source); if (!d || r.id === skip) continue; const was = beforeRes.get(d.ref) || [], now = resolved(d); syncInstance(r.id, was, now); } };
  const resolveAll = () => { const m = new Map(); for (const d of lib.defs.values()) { try { m.set(d.ref, resolved(d)); } catch (e) { /* a broken base is reported when used */ } } return m; };
  const place = (d, at, o = {}) => {
    const ents = resolved(d); if (!ents.length) throw new PrefabError('prefab.empty', 'That prefab has no parts.');
    const p = at || [0, 0, 0], root = E.create({ prefab: 'prefab.instance', ...(o.id ? { id: o.id } : {}), position: p, ...(o.rotationDeg ? { rotationDeg: o.rotationDeg } : {}), ...(o.scale ? { scale: o.scale } : {}), parameters: { source: d.ref } });
    if (root.id.length + 26 > 64) throw new PrefabError('prefab.id', 'That id is too long for an instance. Use 30 characters or fewer.');
    for (const s of instanceSpecs(ents, root.id)) E.create(s); return root;
  };
  const freeRef = (base, want) => { let ref = want || (slug(base) + '-' + entropy().toString(36).slice(0, 3)); if (!/^[A-Za-z0-9_.-]{1,48}$/.test(ref)) throw new PrefabError('prefab.invalid', 'ref must be 1-48 characters: letters, digits, . _ -'); if (get(ref)) throw new PrefabError('prefab.exists', `A prefab "${ref}" already exists.`); return ref; };
  const groundAt = (x, z) => { try { return app.terrain.hAt(x, z); } catch (e) { return 0; } };

  switch (c.cmd) {
    case 'prefab.create': return tx('prefab.create', () => {
      const tops = (Array.isArray(c.from) ? c.from : c.id ? [c.id] : []).map(String); if (!tops.length) throw new PrefabError('prefab.select', 'Pick the entities to turn into a prefab: {"from":["id1","id2"],"name":"Crate"}.');
      const all = new Set(); const walk = id => { all.add(id); [...E.recs.values()].filter(r => r.parent === id).forEach(r => walk(r.id)); }; tops.forEach(id => { E.get(id); walk(id); });
      for (const id of all) { const r = E.recs.get(id); if (r.link || r.prefab === 'prefab.instance') throw new PrefabError('prefab.nested', 'Nested prefabs are not supported yet. Unpack the inner prefab first.'); }
      const ref = freeRef(c.name, c.ref), { def, origin } = defFromRecords(E.recs, tops, { ref, name: c.name });
      for (const id of tops) if (E.recs.has(id)) E.remove(id);
      lib.defs.set(ref, def); const root = place(def, origin);
      return { ok: true, ref, instance: root.id, parts: def.entities.length, msg: `Made prefab "${def.name}" with ${def.entities.length} part${def.entities.length === 1 ? '' : 's'}. The selection is now an instance (${root.id}).` };
    });
    case 'prefab.variant': return tx('prefab.variant', () => {
      const base = get(String(c.source)); if (!base) throw new PrefabError('prefab.missing', `No prefab "${c.source}". Run {"cmd":"prefab.list"}.`);
      const ref = freeRef(c.name, c.ref), d = checkDef({ ref, name: String(c.name || ref).slice(0, 60), rev: 1, base: base.ref, overrides: {}, entities: [] }); resolved(d); lib.defs.set(ref, d);
      return { ok: true, ref, base: base.ref, msg: `Made variant "${d.name}" of "${base.name}". Place it, change an instance and Apply to record the changes.` };
    });
    case 'prefab.place': return tx('prefab.place', () => {
      const d = get(String(c.source)); if (!d) throw new PrefabError('prefab.missing', `No prefab "${c.source}". Run {"cmd":"prefab.list"}.`);
      const at = Array.isArray(c.position) ? c.position : Array.isArray(c.at) ? [c.at[0], groundAt(c.at[0], c.at[1]), c.at[1]] : [0, groundAt(0, 0), 0];
      const root = place(d, at, { id: c.id, rotationDeg: c.rotationDeg, scale: c.scale }); return { ok: true, id: root.id, source: d.ref, msg: `Placed ${d.name} (${root.id}).` };
    });
    case 'prefab.apply': return tx('prefab.apply', () => {
      const root = rootOf(c.id), d = defOf(root), beforeRes = resolveAll(), { entities, locals } = defEntitiesFromInstance(E.recs, root);
      if (d.base) {
        const baseEnts = resolve({ ...d, base: d.base, overrides: {} }, get), byLocal = new Map(baseEnts.map(e => [e.local, e])), ov = {};
        for (const e of entities) { const b = byLocal.get(e.local); if (!b) throw new PrefabError('prefab.variant_add', 'A variant can change the parts of its base but not add parts. Add the part to the base prefab, then apply there.'); const p = diffRecord(b, e); if (!patchEmpty(p)) ov[e.local] = p; }
        d.overrides = ov;
      } else d.entities = entities;
      d.rev = (d.rev || 1) + 1; lib.defs.set(d.ref, d); checkDef(d);
      // every instance (including this one, which re-links new parts) follows the new definition; each keeps its own difference
      for (const [id, local] of locals) { const rec = E.recs.get(id); if (rec && !rec.link) E.set(id, { link: { inst: root, local } }); }   // parts added in this instance join the prefab
      propagate(beforeRes, root);
      const n = instances(d.ref).length; return { ok: true, ref: d.ref, rev: d.rev, instances: n, msg: `Applied to "${d.name}". ${n} instance${n === 1 ? '' : 's'} updated; their own overrides were kept.` };
    });
    case 'prefab.revert': return tx('prefab.revert', () => {
      const root = rootOf(c.id), d = defOf(root); syncInstance(root, [], resolved(d), c.local ? String(c.local) : undefined);
      return { ok: true, msg: c.local ? `Part ${c.local} is back to the prefab.` : 'The instance is back to what the prefab says.' };
    });
    case 'prefab.unpack': return tx('prefab.unpack', () => {
      const root = rootOf(c.id), rr = E.get(root), top = [...E.recs.values()].filter(r => r.parent === root);
      const worlds = new Map(); for (const k of top) { const o = E.rt.get(k.id).object; o.updateMatrixWorld(true); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); o.matrixWorld.decompose(p, q, s); const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); worlds.set(k.id, { position: p.toArray(), rotation: [e.x, e.y, e.z], scale: s.toArray() }); }
      for (const k of top) E.set(k.id, { parent: rr.parent || null, transform: worlds.get(k.id) });
      for (const r of [...E.recs.values()]) if (r.link && r.link.inst === root) E.set(r.id, { link: null });
      E.remove(root); return { ok: true, msg: `Unpacked ${root}: its ${top.length} top part${top.length === 1 ? ' is' : 's are'} now ordinary entities.` };
    });
    case 'prefab.list': return { ok: true, prefabs: [...lib.defs.values()].map(d => ({ ref: d.ref, name: d.name, rev: d.rev, base: d.base || null, parts: (() => { try { return resolved(d).length; } catch (e) { return 0; } })(), instances: instances(d.ref).length })) };
    case 'prefab.inspect': {
      try {
        if (c.source) { const d = get(String(c.source)); if (!d) return fail('prefab.missing', `No prefab "${c.source}".`); return { ok: true, ref: d.ref, name: d.name, rev: d.rev, base: d.base || null, parts: resolved(d).map(e => ({ local: e.local, prefab: e.prefab, parent: e.parent })), instances: instances(d.ref), variants: [...lib.defs.values()].filter(x => x.base === d.ref).map(x => x.ref) }; }
        const root = rootOf(c.id), d = defOf(root), ents = resolved(d), by = new Map(ents.map(e => [e.local, e])), parts = [], missing = [];
        for (const r of E.recs.values()) if (r.link && r.link.inst === root) { const b = by.get(r.link.local), ov = b ? diffRecord(b, r) : null; parts.push({ id: r.id, local: r.link.local, overrides: ov || {}, overridden: !!ov && !patchEmpty(ov) }); }
        for (const e of ents) if (!E.recs.has(childId(root, e.local))) missing.push(e.local);
        return { ok: true, instance: root, source: d.ref, name: d.name, rev: d.rev, parts, missing, overrides: parts.filter(p => p.overridden).length };
      } catch (e) { return e instanceof PrefabError ? fail(e.code, e.message) : fail(e.code || 'prefab.error', e.message); }
    }
    case 'prefab.delete': {
      const ref = String(c.source), d = get(ref); if (!d) return fail('prefab.missing', `No prefab "${ref}".`);
      const used = instancesUsing(ref), vars = [...lib.defs.values()].filter(x => x.base === ref).map(x => x.ref);
      if (used.length || vars.length) return fail('prefab.inuse', `"${d.name}" is used by ${used.length} instance${used.length === 1 ? '' : 's'}${vars.length ? ' and variant ' + vars.join(', ') : ''}. Unpack or delete those first.`, { instances: used, variants: vars });
      return tx('prefab.delete', () => { lib.defs.delete(ref); return { ok: true, msg: `Deleted prefab "${d.name}".` }; });
    }
    case 'prefab.export': {
      const d = get(String(c.source)); if (!d) return fail('prefab.missing', `No prefab "${c.source}".`);
      const defs = [], add = x => { if (defs.some(y => y.ref === x.ref)) return; if (x.base) { const b = get(x.base); if (b) add(b); } defs.push(j(x)); }; add(d);
      return { ok: true, doc: { format: 'n0ise.prefab', version: 1, prefabs: defs }, msg: `Exported ${defs.length} prefab${defs.length === 1 ? '' : 's'}.` };
    }
    case 'prefab.import': return tx('prefab.import', () => {
      const doc = c.doc && typeof c.doc === 'string' ? JSON.parse(c.doc) : c.doc; if (!doc || doc.format !== 'n0ise.prefab' || !Array.isArray(doc.prefabs)) throw new PrefabError('prefab.invalid', 'Not a prefab file: it needs {"format":"n0ise.prefab","prefabs":[...]}.');
      if ((+doc.version || 1) > 1) throw new PrefabError('prefab.version', 'This prefab was made by a newer n0ise. Update Core to open it.');
      const beforeRes = resolveAll(); const added = [];
      for (const d of doc.prefabs) { checkDef(d); if (get(d.ref) && !c.replace) throw new PrefabError('prefab.exists', `A prefab "${d.ref}" already exists here. Import with replace:true to update it (instances keep their overrides).`); lib.defs.set(d.ref, j(d)); added.push(d.ref); }
      for (const ref of added) resolved(get(ref));
      propagate(beforeRes, null); return { ok: true, refs: added, msg: `Imported ${added.join(', ')}.` };
    });
    default: return fail('prefab.unknown', 'Unknown prefab command ' + c.cmd);
  }
}

// place an instance of a prefab straight on the entity registry, with no history entry: for callers that run their own transaction (geo.build)
export function placeInstance(app, ref, o = {}) {
  const E = app.entities, d = app.prefabs.get(ref); if (!d) throw new PrefabError('prefab.missing', `No prefab "${ref}". Make it first, or clear the replace override.`);
  const ents = resolve(d, r => app.prefabs.get(r)); if (!ents.length) throw new PrefabError('prefab.empty', 'That prefab has no parts.');
  const root = E.create({ prefab: 'prefab.instance', ...(o.id ? { id: o.id } : {}), ...(o.parent ? { parent: o.parent } : {}), position: o.position || [0, 0, 0], ...(o.rotationDeg ? { rotationDeg: o.rotationDeg } : {}), state: o.state || {}, parameters: { source: d.ref } });
  for (const s of instanceSpecs(ents, root.id)) E.create(s); return root;
}
