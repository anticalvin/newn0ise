// Handling profiles: ONE source of vehicle handling numbers for every driving route (the Rapier raycast car in vehicle.js, the streamed route's kinematic car in the open-world template,
// and any project built on them). A value is resolved through four layers, last one wins, and every field remembers which layer it came from:
//   engine  : neutral defaults (every multiplier 1)                     -> source 'engine'
//   profile : a shared, VERSIONED profile, e.g. 'drive.default@1'       -> source 'profile'   (a project may PIN a version; a newer shared version never changes a pinned project)
//   project : overrides stored with the project (mechanics.set scope:'project')   -> source 'project'
//   object  : overrides on one vehicle entity (mechanics.set scope:'object')     -> source 'object'
// Fields are multipliers on each route's own baseline, so "arcade vs sim" is a profile choice, not a second code path:
//   braking (brake force / decel), accel (engine power / throttle accel), grip (tyre grip), steering (steer range), topSpeed (the kinematic car's cap; the Rapier car's top speed is emergent and ignores it).
// Compatibility: with no overrides and the default profile every multiplier is 1, so old projects and saves drive exactly as before.
export const FIELDS = { braking: [0.2, 3], accel: [0.3, 3], grip: [0.3, 2.5], steering: [0.4, 1.8], topSpeed: [0.4, 2], landing: [0.5, 2], contactSpeed: [0.5, 2] };   // landing: hard-landing roll threshold multiplier; contactSpeed: prop-hit damage speed multiplier (both read from 'contact.default')
export const DEFAULTS = Object.fromEntries(Object.keys(FIELDS).map(k => [k, 1]));
export const PROFILES = {
  'drive.default': { 1: { braking: 1, accel: 1, grip: 1, steering: 1, topSpeed: 1, landing: 1, contactSpeed: 1 } },
  'contact.default': { 1: { braking: 1, accel: 1, grip: 1, steering: 1, topSpeed: 1, landing: 1, contactSpeed: 1 } },
  'drive.arcade': { 1: { braking: 1.3, accel: 1.15, grip: 1.25, steering: 1.1, topSpeed: 1 } },
  // vehicle classes (LEVIATHAN): multipliers on the same baselines, so sports, sedan, taxi, bakkie, van and truck differ in a way you can feel (see src/core/vehclasses.js)
  'drive.sports': { 1: { braking: 1.25, accel: 1.4, grip: 1.25, steering: 1.1, topSpeed: 1.3 } },
  'drive.sedan': { 1: { braking: 1, accel: 1, grip: 1, steering: 1, topSpeed: 1 } },
  'drive.taxi': { 1: { braking: 0.8, accel: 0.62, grip: 0.82, steering: 0.78, topSpeed: 0.88 } },
  'drive.bakkie': { 1: { braking: 0.92, accel: 0.85, grip: 0.9, steering: 0.9, topSpeed: 0.92 } },
  'drive.van': { 1: { braking: 0.82, accel: 0.7, grip: 0.86, steering: 0.8, topSpeed: 0.85 } },
  'drive.truck': { 1: { braking: 0.65, accel: 0.42, grip: 0.8, steering: 0.62, topSpeed: 0.72 } },
};
const clone = o => JSON.parse(JSON.stringify(o));
export const latest = id => { const v = Object.keys(PROFILES[id] || {}).map(Number); return v.length ? Math.max(...v) : 0; };

export class Handling {
  constructor() { this.rev = 0; this.tweak = {}; this.state = { pins: {}, project: {}, objects: {} }; this.listeners = new Set(); }
  bump() { this.rev++; for (const f of this.listeners) f(this.rev); }
  // 'drive.default' or 'drive.default@1' -> {id, version}; unknown profiles fall back to drive.default
  parse(ref) { let [id, v] = String(ref || 'drive.default').split('@'); if (!PROFILES[id]) id = 'drive.default'; const pin = this.state.pins[id]; return { id, version: v ? +v : (pin || latest(id)) }; }
  // layered resolution; returns {values, source, profile, version}
  resolve(ref, objectOverride) {
    const { id, version } = this.parse(ref), prof = (PROFILES[id] && PROFILES[id][version]) || PROFILES[id][latest(id)], proj = this.state.project[id] || {}, obj = objectOverride || {};
    const values = {}, source = {};
    for (const k of Object.keys(FIELDS)) { values[k] = DEFAULTS[k]; source[k] = 'engine'; if (prof && prof[k] != null && prof[k] !== DEFAULTS[k]) { values[k] = prof[k]; source[k] = 'profile'; } if (proj[k] != null) { values[k] = proj[k]; source[k] = 'project'; } if (obj[k] != null) { values[k] = obj[k]; source[k] = 'object'; } const tw = this.tweak[id]; if (tw && tw[k] != null) { values[k] = tw[k]; source[k] = 'tweak'; } }
    return { values, source, profile: id, version };
  }
  values(ref, objectOverride) { return this.resolve(ref, objectOverride).values; }
  check(field, value) { if (!FIELDS[field]) throw new Error('Unknown handling field "' + field + '". Fields: ' + Object.keys(FIELDS).join(', ')); if (!(typeof value === 'number' && isFinite(value))) throw new Error(field + ' must be a number'); const [lo, hi] = FIELDS[field]; if (value < lo || value > hi) throw new Error(field + ' must be between ' + lo + ' and ' + hi); }
  // project-level override of one field of one profile (null clears it). Returns the previous value for undo.
  setProject(id, field, value) { id = this.parse(id).id; if (value != null) this.check(field, value); const p = this.state.project[id] || (this.state.project[id] = {}), old = p[field] == null ? null : p[field]; if (value == null) { delete p[field]; if (!Object.keys(p).length) delete this.state.project[id]; } else p[field] = value; this.bump(); return old; }
  pin(id, version) { id = this.parse(id).id; if (version != null && !(PROFILES[id] && PROFILES[id][version])) throw new Error('No ' + id + '@' + version + '. Versions: ' + Object.keys(PROFILES[id]).join(', ')); const old = this.state.pins[id] || null; if (version == null) delete this.state.pins[id]; else this.state.pins[id] = version; this.bump(); return old; }
  // override on one vehicle (by entity / car id); null clears
  setObject(oid, field, value) { if (value != null) this.check(field, value); const o = this.state.objects[oid] || (this.state.objects[oid] = {}), old = o[field] == null ? null : o[field]; if (value == null) { delete o[field]; if (!Object.keys(o).length) delete this.state.objects[oid]; } else o[field] = value; this.bump(); return old; }
  forObject(ref, oid) { return this.resolve(ref, oid != null ? this.state.objects[oid] : null); }
  // Play tweaks: temporary, never saved, never undoable; they sit on top of every layer until cleared or applied to the project
  setTweak(id, field, value) { id = this.parse(id).id; if (value != null) this.check(field, value); const t = this.tweak[id] || (this.tweak[id] = {}); if (value == null) delete t[field]; else t[field] = value; this.bump(); }
  clearTweaks() { this.tweak = {}; this.bump(); }
  tweaks() { return clone(this.tweak); }
  export() { const s = this.state; return (Object.keys(s.pins).length || Object.keys(s.project).length || Object.keys(s.objects).length) ? clone(s) : undefined; }
  import(d) { this.state = { pins: { ...(d && d.pins) }, project: clone((d && d.project) || {}), objects: clone((d && d.objects) || {}) }; this.bump(); }
  reset() { this.tweak = {}; this.state = { pins: {}, project: {}, objects: {} }; this.bump(); }
}
// one shared instance: the Core app, the streamed-route template and tests all read it, so a change made once reaches every route
export const HANDLING = new Handling();
