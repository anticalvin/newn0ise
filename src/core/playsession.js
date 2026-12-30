// Edit/Play separation. Pressing Play snapshots the authored scene (entities, prefab library, camera, selection, undo history);
// pressing Stop puts all of it back, so nothing a play session does (physics knocking props about, a script moving things, a console command) leaks into the project.
// To keep something on purpose: `play.apply` (during Play, or right after Stop for the last session). It is one undo step.
// Pure helpers (diffDocs, mergeDocs) are exported for node tests; the PlaySession class touches the app.

export const PLAY_COMMANDS = {
  'play.status': '{} → whether Play is running, and what the last Play changed in the scene (changed, added, removed ids) and has not been kept.',
  'play.apply': '{ids?:[entityIds]} → keep changes from Play in the authored scene: all of them, or just the ids you list. During Play it takes what is true now; after Stop it takes the last Play. One undo step.',
};

const key = r => JSON.stringify(r);

// what differs between two entity lists, by id
export function diffDocs(base, live) {
  const b = new Map(base.map(r => [r.id, key(r)])), l = new Map(live.map(r => [r.id, key(r)]));
  const changed = [], added = [], removed = [];
  for (const [id, k] of l) { if (!b.has(id)) added.push(id); else if (b.get(id) !== k) changed.push(id); }
  for (const id of b.keys()) if (!l.has(id)) removed.push(id);
  return { changed, added, removed };
}

// base with the chosen ids taken from live (changed: replaced, added: appended, removed: dropped). ids null = all of them.
export function mergeDocs(base, live, ids) {
  const d = diffDocs(base, live), pick = new Set(ids || [...d.changed, ...d.added, ...d.removed]), L = new Map(live.map(r => [r.id, r]));
  const out = [], seen = new Set();
  for (const r of base) { if (d.removed.includes(r.id) && pick.has(r.id)) continue; out.push(pick.has(r.id) && L.has(r.id) ? structuredClone(L.get(r.id)) : structuredClone(r)); seen.add(r.id); }
  for (const id of d.added) if (pick.has(id)) out.push(structuredClone(L.get(id)));
  return { doc: out, kept: [...pick].filter(id => d.changed.includes(id) || d.added.includes(id) || d.removed.includes(id)) };
}

export class PlaySession {
  constructor(app) { this.a = app; this.snap = null; this.last = null; this.selection = null; }
  get playing() { return !!this.snap; }
  cam() { const c = this.a.cam, r = this.a.rig; return { yaw: c.yaw, pitch: c.pitch, dist: c.dist, target: c.target.toArray(), t: r ? [r.tYaw, r.tPitch, r.tDist] : null }; }
  begin() {
    if (this.snap) return; const a = this.a, core = a.core;
    this.snap = { ents: a.entities.serialize(), prefabs: a.prefabs ? a.prefabs.toJSON() : [], cam: this.cam(), hist: core.hist.slice(), ptr: core.ptr, sel: this.selection ? this.selection.get() : null };
    if(a.levelSurface==='reactive-sand'&&a.snapshotTerrain)this.snap.reactiveTerrain={...a.snapshotTerrain(),base:a.terrain.base.slice()};
    this.last = null; this.kept = null; this.orig = this.snap.ents;
  }
  restoreDoc(ents, prefabs) { const a = this.a; a.prefabs && a.prefabs.load(prefabs); return a.entities.load(ents); }
  end() {
    const s = this.snap; if (!s) return; this.snap = null; const a = this.a, core = a.core;
    const live = a.entities.serialize(), d = diffDocs(s.ents, live), dirty = d.changed.length + d.added.length + d.removed.length;
    this.last = dirty ? { base: s.ents, live, prefabs: s.prefabs, ...d } : null;
    if (dirty) this.restoreDoc(s.ents, s.prefabs);
    if(s.reactiveTerrain){a.terrain.base.set(s.reactiveTerrain.base);a.restoreTerrain(s.reactiveTerrain);if(a.sandw){a.sandw.stale=true;a.sandw.ready=false;a.sandw.extAt=performance.now();}}
    core.hist.length = 0; core.hist.push(...s.hist); core.ptr = s.ptr;
    if (this.kept && this.kept.kept.length) { const before = this.orig, after = s.ents, pf = s.prefabs; core.push({ label: 'play.apply', undo: () => this.restoreDoc(before, pf), redo: () => this.restoreDoc(after, pf) }); }
    this.kept = null; this.orig = null; core.emit && core.emit('play.stop');
    const c = a.cam, k = s.cam; c.yaw = k.yaw; c.pitch = k.pitch; c.dist = k.dist; c.target.fromArray(k.target); if (a.rig && k.t) { a.rig.tYaw = k.t[0]; a.rig.tPitch = k.t[1]; a.rig.tDist = k.t[2]; }
    if (this.selection) this.selection.set(a.entities.recs.has(s.sel) ? s.sel : null);
    if (dirty && a.ui && a.ui.toast) a.ui.toast(`Play changed ${dirty} thing${dirty === 1 ? '' : 's'}. They are back as you left them. Keep them from the Scene panel.`, 7000);
  }
  // keep changes: during Play it adopts the current scene's state for the ids now; after Stop it uses the last session
  apply(ids) {
    const a = this.a, core = a.core, E = a.entities;
    if (this.snap) { const live = E.serialize(); this.kept = mergeDocs(this.kept ? this.kept.doc : this.snap.ents, live, ids); this.snap.ents = this.kept.doc; return { ok: true, kept: this.kept.kept, msg: `Will keep ${this.kept.kept.length} change${this.kept.kept.length === 1 ? '' : 's'} when Play stops.` }; }
    const l = this.last; if (!l) return { ok: false, code: 'play.nothing', msg: 'Nothing from Play to keep. Press Play, change something, Stop, then Keep.' };
    // Compare against Stop's change set, never interpret later editor additions as Play deletions.
    const changes = new Set([...l.changed, ...l.added, ...l.removed]);
    const chosen = ids ? ids.filter(id => changes.has(id)) : [...changes];
    const before = E.serialize(), prefabs = a.prefabs ? a.prefabs.toJSON() : [], m = mergeDocs(before, l.live, chosen); if (!m.kept.length) return { ok: false, code: 'play.nothing', msg: 'None of those ids changed in Play.' };
    const original = new Map(l.base.map(r => [r.id, key(r)]));
    const current = new Map(before.map(r => [r.id, key(r)]));
    const conflict = m.kept.find(id => current.get(id) !== original.get(id));
    if (conflict) return { ok: false, code: 'play.conflict', msg: conflict + ' was edited after Stop. Uncheck it or undo that edit first.' };
    const present = new Set(m.doc.map(r => r.id));
    const orphan = m.doc.find(r => r.parent && !present.has(r.parent));
    if (orphan) return { ok: false, code: 'play.parent', msg: 'Keep ' + orphan.id + ' and its parent ' + orphan.parent + ' together.' };
    const problems = this.restoreDoc(m.doc, prefabs);
    if (problems?.length) {
      this.restoreDoc(before, prefabs);
      return { ok: false, code: 'play.restore', msg: 'Could not restore ' + problems[0].id + '. No changes kept.' };
    }
    core.push({ label: 'play.apply', undo: () => this.restoreDoc(before, prefabs), redo: () => this.restoreDoc(m.doc, prefabs) });
    this.last = null; return { ok: true, kept: m.kept, msg: `Kept ${m.kept.length} change${m.kept.length === 1 ? '' : 's'} from Play.` };
  }
  status() { const l = this.last; return { ok: true, playing: this.playing, last: l ? { changed: l.changed, added: l.added, removed: l.removed } : null }; }
}

export function playCommand(app, core, c) {
  const P = app.play;
  if (c.cmd === 'play.status') return P.status();
  if (c.cmd === 'play.apply') return P.apply(Array.isArray(c.ids) ? c.ids.map(String) : null);
  return { ok: false, code: 'play.unknown', msg: 'Unknown play command ' + c.cmd };
}
