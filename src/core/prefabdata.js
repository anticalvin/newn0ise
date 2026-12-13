// Prefab data (pure, no three.js): definitions, variants, instantiation and the override diff.
//
// A prefab DEFINITION is plain JSON: {ref, name, rev, entities:[{local, prefab, parent (a local id or null), transform, parameters, components, tags}], base?, overrides?}.
// An INSTANCE in a scene is ordinary entity records: one root {prefab:"prefab.instance", parameters:{source:ref}} and one child per definition entity, id `${root}.${local}`,
// each carrying link:{inst, local}. Because instance children are real records, colliders, saves, the editor and Play all work with no special case.
//
// Overrides are NOT stored. They are the difference between a linked child and its definition entity, computed on demand (diffRecord). Editing a child in the inspector therefore
// is an override by construction; "Apply" folds the instance into the definition; propagation re-applies each instance's own difference on top of the new definition.
// A VARIANT is a definition with base:<ref> and overrides:{local: patch}: it resolves to the base's entities with the patch applied, then behaves like any definition.
export const MAX_DEPTH = 8, MAX_ENTITIES = 400;
const clone = o => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
export class PrefabError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (code, msg) => { throw new PrefabError(code, msg); };

// ---- patches: nested {transform:{position}, parameters:{color}, components:{health:{max}|null}} ----
export function diffRecord(base, cur) {
  const out = {};
  for (const sec of ['transform', 'parameters']) {
    const a = base[sec] || {}, b = cur[sec] || {}, d = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[k], b[k]) && b[k] !== undefined) d[k] = clone(b[k]);
    if (Object.keys(d).length) out[sec] = d;
  }
  const a = base.components || {}, b = cur.components || {}, c = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (b[k] === undefined) { c[k] = null; continue; }
    if (a[k] === undefined) { c[k] = clone(b[k]); continue; }
    if (isObj(a[k]) && isObj(b[k])) { const d = {}; for (const f of new Set([...Object.keys(a[k]), ...Object.keys(b[k])])) if (!same(a[k][f], b[k][f]) && b[k][f] !== undefined) d[f] = clone(b[k][f]); if (Object.keys(d).length) c[k] = d; }
    else if (!same(a[k], b[k])) c[k] = clone(b[k]);
  }
  if (Object.keys(c).length) out.components = c;
  if (!same(base.tags || [], cur.tags || [])) out.tags = clone(cur.tags || []);
  return out;
}
export const patchEmpty = p => !p || !Object.keys(p).length;
export function applyPatch(rec, patch) {
  const r = clone(rec); if (!patch) return r;
  for (const sec of ['transform', 'parameters']) if (patch[sec]) r[sec] = { ...(r[sec] || {}), ...clone(patch[sec]) };
  if (patch.components) { r.components = { ...(r.components || {}) }; for (const [k, v] of Object.entries(patch.components)) { if (v === null) delete r.components[k]; else r.components[k] = isObj(v) && isObj(r.components[k]) ? { ...r.components[k], ...clone(v) } : clone(v); } }
  if (patch.tags) r.tags = clone(patch.tags);
  return r;
}

// ---- definitions ----
const LOCAL = /^[A-Za-z0-9_-]{1,24}$/;
export function checkDef(d) {
  if (!d || typeof d !== 'object') bad('prefab.invalid', 'A prefab is an object like {ref, name, entities:[...]}.');
  if (typeof d.ref !== 'string' || !/^[A-Za-z0-9_.-]{1,48}$/.test(d.ref)) bad('prefab.invalid', 'ref must be 1-48 characters: letters, digits, . _ -');
  if (d.base != null && typeof d.base !== 'string') bad('prefab.invalid', 'base must be the ref of another prefab.');
  const es = d.entities || []; if (!Array.isArray(es) || (!d.base && !es.length)) bad('prefab.invalid', 'A prefab needs at least one entity.');
  if (es.length > MAX_ENTITIES) bad('prefab.invalid', `A prefab holds at most ${MAX_ENTITIES} entities.`);
  const seen = new Set(); for (const e of es) { if (!e || !LOCAL.test(e.local || '') || seen.has(e.local)) bad('prefab.invalid', 'Each entity needs a unique local id (letters, digits, _ -, up to 24).'); seen.add(e.local); if (typeof e.prefab !== 'string') bad('prefab.invalid', `Entity ${e.local} needs a prefab.`); }
  for (const e of es) if (e.parent != null && !seen.has(e.parent)) bad('prefab.invalid', `Entity ${e.local} has parent "${e.parent}", which is not in the prefab.`);
  if (d.overrides != null && !isObj(d.overrides)) bad('prefab.invalid', 'overrides must be an object keyed by local id.');
  return d;
}
// a variant resolves to concrete entities; lib(ref) -> def | undefined
export function resolve(def, lib, depth = 0, trail = []) {
  if (depth > MAX_DEPTH) bad('prefab.depth', `Prefab variants nest at most ${MAX_DEPTH} deep.`);
  if (!def.base) return (def.entities || []).map(clone);
  if (trail.includes(def.ref)) bad('prefab.cycle', 'A prefab cannot be its own base.');
  const b = lib(def.base); if (!b) bad('prefab.base', `The base prefab "${def.base}" is not in this project.`);
  const ents = resolve(b, lib, depth + 1, [...trail, def.ref]);
  for (const [local, patch] of Object.entries(def.overrides || {})) { const i = ents.findIndex(e => e.local === local); if (i >= 0) ents[i] = { ...applyPatch(ents[i], patch), local, parent: ents[i].parent }; }
  return ents;
}
export function dependsOn(def, lib, ref, depth = 0) { if (!def || depth > MAX_DEPTH) return false; if (def.base === ref) return true; return def.base ? dependsOn(lib(def.base), lib, ref, depth + 1) : false; }

// ---- from scene records to a definition ----
// recs: Map id -> record. tops: ids that become the roots of the definition. Everything below them comes along. The first top's position is the origin, so the instance lands where the selection was.
export function defFromRecords(recs, tops, { ref, name }) {
  const ids = [], kids = id => [...recs.values()].filter(r => r.parent === id).map(r => r.id), local = new Map(); let n = 0;
  const walk = id => { if (!recs.has(id)) bad('prefab.unknown', `No entity "${id}".`); if (local.has(id)) return; local.set(id, 'n' + n++); ids.push(id); kids(id).forEach(walk); };
  const topSet = new Set(tops); tops.forEach(walk);
  for (const id of tops) { let p = recs.get(id).parent; while (p) { if (topSet.has(p)) bad('prefab.select', 'Pick only the top of a group; its children come with it.'); p = recs.get(p).parent; } }
  const o = recs.get(tops[0]).transform.position, origin = [o[0], 0, o[2]];
  const entities = ids.map(id => { const r = recs.get(id), isTop = topSet.has(id);
    const t = clone(r.transform); if (isTop && !r.parent) t.position = [t.position[0] - origin[0], t.position[1] - origin[1], t.position[2] - origin[2]];
    return { local: local.get(id), prefab: r.prefab, parent: isTop ? null : local.get(r.parent), transform: t, parameters: clone(r.parameters || {}), components: clone(r.components || {}), tags: clone(r.tags || []) }; });
  return { def: checkDef({ ref, name: String(name || ref).slice(0, 60), rev: 1, entities }), origin };
}
// the entity specs of one instance. root: the instance root id. Children that exist already can be skipped by the caller.
export const childId = (root, local) => `${root}.${local}`;
export function instanceSpecs(ents, root) {
  return ents.map(e => ({ id: childId(root, e.local), prefab: e.prefab, parent: e.parent ? childId(root, e.parent) : root, transform: clone(e.transform), parameters: clone(e.parameters || {}), components: clone(e.components || {}), tags: clone(e.tags || []), link: { inst: root, local: e.local } }));
}
// the definition entities as they stand in a live instance (children carry link). Unlinked descendants are added with fresh local ids ("apply" folds them in).
export function defEntitiesFromInstance(recs, root) {
  const out = [], linked = new Map(), kids = id => [...recs.values()].filter(r => r.parent === id);
  const used = new Set(); for (const r of recs.values()) if (r.link && r.link.inst === root) { linked.set(r.id, r.link.local); used.add(r.link.local); }
  let n = 0; const fresh = () => { let l; do l = 'a' + n++; while (used.has(l)); used.add(l); return l; };
  const walk = (id, parentLocal) => { for (const r of kids(id)) { let l = linked.get(r.id); if (!l) { l = fresh(); linked.set(r.id, l); } out.push({ local: l, prefab: r.prefab, parent: parentLocal, transform: clone(r.transform), parameters: clone(r.parameters || {}), components: clone(r.components || {}), tags: clone(r.tags || []) }); walk(r.id, l); } };
  walk(root, null); return { entities: out, locals: linked };
}
