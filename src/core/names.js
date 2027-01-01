// What a thing in the scene is called on screen: the name its author gave it, or its kind and a number ("Block 3"). Ids stay the reference everywhere else.
export function nameOf(E, id) {
  const r = E.recs.get(id); if (!r) return id; if (r.name) return r.name;
  const base = baseName(E, r); let n = 0, all = 0; for (const o of E.recs.values()) if (!o.name && o.prefab === r.prefab && baseName(E, o) === base) { all++; if (o.id === r.id) n = all; }
  return all > 1 ? base + ' ' + n : base;
}
export function baseName(E, r) {
  const p = r.parameters || {}; if (r.prefab === 'logic.zone') return p.zone; if (r.prefab === 'logic.mission' || r.prefab === 'logic.talk') return p.title; if (r.prefab === 'logic.cutscene') return p.title;
  if (r.prefab === 'asset') { try { const m = E.a.assets.meta(p.assetId); return m.name || p.assetId; } catch (e) { return p.assetId; } }
  const d = E.prefabs.get(r.prefab), l = d && d.label; return l || r.prefab.split('.').pop().replace(/^\w/, c => c.toUpperCase());
}
