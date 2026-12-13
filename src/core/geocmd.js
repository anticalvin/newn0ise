// Geographic import commands. A geo set is a resource (kind "geo", Worlds/<name>.n0geo) that lives in the scene document: its features have persistent ids, authored overrides sit beside them,
// and geo.build turns it into entities. Re-importing newer data keeps every override whose feature still exists. All of it is undoable and scriptable.
import { readGeoJSON, mergeRead, cleanOverride, applyOverride, planSet, GeoError, MAX_FEATURES } from './geofeatures.js';
import { placeInstance } from './prefabcmd.js';

export const GEO_COMMANDS = {
  'geo.import': '{geojson:{type:"FeatureCollection",...}, name, ref?, origin?:{lat,lon}, license?:"ODbL-1.0"} → a geo set: buildings, roads, areas and places with persistent feature ids (the OpenStreetMap id when the data has one). Up to 5000 features. Nothing is placed yet: run geo.build.',
  'geo.reimport': '{set, geojson} → newer source data for the same set. Features keep their ids; overrides stay on features that still exist. Reports added, removed, changed and orphaned overrides. Undoable.',
  'geo.list': '{} → the geo sets in this scene.',
  'geo.inspect': '{set, fid?, kind?, query?, limit?:50} → the set, or one feature with its override, or a filtered list of features.',
  'geo.override': '{set, fid, patch:{hidden?, name?, levels?, height?, dx?, dz?, yawDeg?, color?, replace?:"prefabRef"}, } → author a change to one feature. null clears a field. Survives re-import. Undoable. Run geo.build to see it.',
  'geo.build': '{set, kinds?:["building","road"], bbox?:[x0,z0,x1,z1], max?:400, at?:[x,z]} → turn the set into entities under one group: buildings as boxes sized from their footprint and levels, roads as strips, replaced features as prefab instances. Rebuilding replaces the group, so the ids are stable. One undo step.',
  'geo.delete': '{set} → remove the set and its built group.',
};

export class GeoLib {
  constructor() { this.sets = new Map(); }
  get(ref) { return this.sets.get(ref); }
  toJSON() { return [...this.sets.values()].map(s => JSON.parse(JSON.stringify(s))); }
  load(list) { this.sets.clear(); for (const s of Array.isArray(list) ? list : []) if (s && typeof s.ref === 'string' && s.features) this.sets.set(s.ref, JSON.parse(JSON.stringify(s))); }
}
const slug = s => String(s || 'geo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'geo';
const fail = (code, msg, extra) => ({ ok: false, code, msg, ...(extra || {}) });
const groupId = ref => 'geo_' + ref;

export function geoCommand(app, core, c) {
  const E = app.entities, lib = app.geoSets;
  const snap = () => ({ ents: E.serialize(), sets: lib.toJSON() }), restore = s => { lib.load(s.sets); E.load(s.ents); };
  const tx = (label, fn) => {
    const before = snap();
    try { const out = fn(); const after = snap(); core.push({ label, undo: () => restore(before), redo: () => restore(after) }); return out; }
    catch (e) { restore(before); if (e instanceof GeoError || (e && e.code)) return fail(e.code, e.message, e.path ? { path: e.path } : undefined); throw e; }
  };
  const need = ref => { const s = lib.get(String(ref)); if (!s) throw new GeoError('geo.unknown', `No geo set "${ref}". Run {"cmd":"geo.list"}.`, 'set'); return s; };
  const summary = s => ({ ref: s.ref, name: s.name, rev: s.rev, origin: s.origin, license: s.license, features: Object.keys(s.features).length, overrides: Object.keys(s.overrides || {}).length, built: E.recs.has(groupId(s.ref)) });
  const groundAt = (x, z) => { try { return app.terrain.hAt(x, z); } catch (e) { return 0; } };
  try {
    switch (c.cmd) {
      case 'geo.list': return { ok: true, sets: [...lib.sets.values()].map(summary) };
      case 'geo.inspect': {
        const s = need(c.set);
        if (c.fid) { const f = s.features[c.fid]; if (!f) return fail('geo.feature', `No feature "${c.fid}" in ${s.ref}.`); return { ok: true, fid: c.fid, feature: f, override: (s.overrides || {})[c.fid] || null }; }
        let list = Object.entries(s.features); if (c.kind) list = list.filter(([, f]) => f.kind === c.kind); if (c.query) { const q = String(c.query).toLowerCase(); list = list.filter(([id, f]) => id.toLowerCase().includes(q) || (f.name || '').toLowerCase().includes(q)); }
        const lim = Math.max(1, Math.min(500, +c.limit || 50));
        return { ok: true, ...summary(s), total: list.length, features: list.slice(0, lim).map(([fid, f]) => ({ fid, kind: f.kind, name: f.name, type: f.type || f.class || '', levels: f.levels, overridden: !!(s.overrides || {})[fid] })) };
      }
      case 'geo.import': return tx('geo.import', () => {
        const read = readGeoJSON(c.geojson, { origin: c.origin }), name = String(c.name || 'Geo set').slice(0, 60); let ref = c.ref ? String(c.ref) : slug(name);
        if (!/^[A-Za-z0-9_.-]{1,48}$/.test(ref)) throw new GeoError('geo.invalid', 'ref must be 1-48 characters: letters, digits, . _ -', 'ref');
        if (lib.get(ref)) { if (c.ref) throw new GeoError('geo.exists', `A geo set "${ref}" already exists. Use geo.reimport to update it.`, 'ref'); let n = 2; while (lib.get(ref + '-' + n)) n++; ref += '-' + n; }
        const set = { ref, name, rev: 1, origin: read.origin, license: String(c.license || 'ODbL-1.0').slice(0, 24), source: String(c.source || 'GeoJSON import').slice(0, 80), features: read.features, overrides: {} };
        lib.sets.set(ref, set); return { ok: true, ref, features: Object.keys(read.features).length, counts: read.counts, skipped: read.skipped.length, origin: read.origin, msg: `Imported ${Object.keys(read.features).length} features into "${name}" (${read.counts.building} buildings, ${read.counts.road} roads, ${read.counts.area} areas, ${read.counts.poi} places).${read.skipped.length ? ' ' + read.skipped.length + ' items were skipped.' : ''}` };
      });
      case 'geo.reimport': return tx('geo.reimport', () => {
        const s = need(c.set), read = readGeoJSON(c.geojson, { origin: s.origin }), m = mergeRead(s, read); lib.sets.set(s.ref, m.set);
        return { ok: true, ref: s.ref, rev: m.set.rev, added: m.added.length, removed: m.removed.length, changed: m.changed.length, unchanged: m.unchanged, orphanedOverrides: m.orphaned, msg: `Updated "${s.name}": ${m.added.length} new, ${m.changed.length} changed, ${m.removed.length} gone, ${m.unchanged} the same.${m.orphaned.length ? ' ' + m.orphaned.length + ' override(s) belong to features that no longer exist.' : ' Every override was kept.'}` };
      });
      case 'geo.override': return tx('geo.override', () => {
        const s = need(c.set), fid = String(c.fid || ''); if (!s.features[fid]) throw new GeoError('geo.feature', `No feature "${fid}" in ${s.ref}. Run {"cmd":"geo.inspect","set":"${s.ref}","query":"..."}.`, 'fid');
        const patch = cleanOverride(c.patch); const next = applyOverride((s.overrides || {})[fid], patch); s.overrides = s.overrides || {}; if (next) s.overrides[fid] = next; else delete s.overrides[fid];
        return { ok: true, fid, override: next, msg: next ? `Override saved on ${fid}. Run geo.build to see it.` : `Override cleared on ${fid}.` };
      });
      case 'geo.build': return tx('geo.build', () => {
        const s = need(c.set), id = groupId(s.ref), room = 1900 - E.recs.size + [...E.recs.values()].filter(r => r.id === id || r.parent === id).length;
        const plan = planSet(s, { kinds: c.kinds, bbox: c.bbox, max: Math.max(1, Math.min(room, +c.max || 400)) });
        if (E.recs.has(id)) E.remove(id);
        const at = Array.isArray(c.at) ? [+c.at[0], +c.at[1]] : [0, 0];
        const root = E.create({ prefab: 'prefab.group', id, position: [at[0], groundAt(at[0], at[1]), at[1]], tags: ['geo'], state: { geo: { set: s.ref, rev: s.rev } } });
        let n = 0;
        for (const it of plan.items) {
          const eid = `${id}_${it.key}`, state = { geo: { set: s.ref, fid: it.fid } };
          if (it.replace) placeInstance(app, it.replace, { id: eid, parent: id, position: it.position, rotationDeg: it.rotationDeg, state }); else E.create({ prefab: it.prefab, id: eid, parent: id, position: it.position, rotationDeg: it.rotationDeg, parameters: it.parameters, tags: ['geo'], state });
          n++;
        }
        return { ok: true, id: root.id, entities: n, skipped: plan.skipped, msg: `Built ${n} entities from "${s.name}".${plan.skipped.hidden ? ' ' + plan.skipped.hidden + ' hidden by overrides.' : ''}${plan.skipped.limit ? ' ' + plan.skipped.limit + ' left out at the limit: pass a bbox or a higher max.' : ''}` };
      });
      case 'geo.delete': return tx('geo.delete', () => { const s = need(c.set); if (E.recs.has(groupId(s.ref))) E.remove(groupId(s.ref)); lib.sets.delete(s.ref); return { ok: true, msg: `Deleted geo set "${s.name}".` }; });
    }
  } catch (e) { if (e instanceof GeoError || (e && e.code)) return fail(e.code, e.message, e.path ? { path: e.path } : undefined); throw e; }
  return fail('geo.unknown', 'Unknown geo command ' + c.cmd);
}
export { MAX_FEATURES };
