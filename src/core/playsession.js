// Edit/Play separation. Pressing Play snapshots the authored scene (entities, prefab library, camera, selection, undo history);
// pressing Stop puts all of it back, so nothing a play session does (physics knocking props about, a script moving things, a console command) leaks into the project.
// To keep something on purpose: `play.apply` (during Play, or right after Stop for the last session). It is one undo step.
// Pure helpers (diffDocs, mergeDocs) are exported for node tests; the PlaySession class touches the app.

export const PLAY_COMMANDS = {
  'play.status': '{} → whether Play is running/paused, and what the last Play changed in the scene (changed, added, removed ids) and has not been kept.',
  'play.inspect': '{} → read-only local Blank playtest state, exact simulation ticks, player/mission state and measured CPU system timing.',
  'play.start': '{} → start the isolated local Blank preview.',
  'play.pause': '{} → hold the local Blank preview without advancing its fixed simulation.',
  'play.step': '{} → advance one 60 Hz simulation tick while paused (neutral input).',
  'play.resume': '{} → resume the paused Blank preview.',
  'play.stop': '{} → stop the preview and restore the authored scene.',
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
  constructor(app) {
    this.a = app; this.snap = null; this.last = null; this.selection = null; this.paused = false; this.pendingStep = false; this.ticks = 0; this.dropped = 0; this.inspecting = false;
    // Some older editor/game modules have global shortcut handlers independent
    // of InputStack (e.g. B opens the Spawn dock). Stop them before delivery
    // while paused, leaving browser focus navigation and the test controls.
    globalThis.addEventListener?.('keydown', e=>{
      if(!this.paused || this.a.ui?.modalOpen?.())return;
      if(e.target?.closest?.('[data-playtest],#ws-playtest,#mode')&&['Enter',' ','Tab'].includes(e.key))return;
      e.stopImmediatePropagation();if(e.key!=='Tab')e.preventDefault();
    },true);
  }
  localBlank() {
    const a = this.a;
    return !!(a.level && a.terrain?.preset === 'blank' && !a.geo?.active && !a.online && !globalThis.__N0_PLAYER__ && !a.worldGen && !a.engine?.capturing() && !a.sequence?.active && !a.intro?.active && !a.film?.spec && !a.lv?.rt?.job && !a.lv?.rt?.soma);
  }
  supported(){return this.localBlank()&&!this.a.shooter?.active;}
  // Preview owns a dedicated input context. Never inject gameplay actions
  // on Pause or while advancing a frame; reset latched inputs on both edges.
  clearInput() {
    const a = this.a, i = a.input;
    if (!i) return;
    i.keys?.clear(); i.clearEdges?.(); i.releaseMouse?.();
    for (const id of i.pointers?.keys() || []) { try { if (i.canvas?.hasPointerCapture?.(id)) i.canvas.releasePointerCapture(id); } catch {} }
    i.pointers?.clear(); i.endBrush?.(); i.pinch = 0;
    i.jumpEdge = i.jumpHeld = i.touchJump = i.padJump = i.dodgeHeld = i.crouchHeld = i.touchBlock = i.blockHeld = i.padGrab = false;
    if (i.stick) i.stick[0] = i.stick[1] = 0;
    if (i.mv) Object.assign(i.mv, { x: 0, y: 0, run: false, walk: false, analog: false });
    // A controller button pressed while paused must not become a fresh edge.
    if (i.pad) {
      const pad = globalThis.navigator?.getGamepads?.() && [...navigator.getGamepads()].find(p=>p?.connected);
      if (pad) { i.pad.prev ||= {}; i.pad.held ||= {}; for (let n=0;n<pad.buttons.length;n++) i.pad.prev[n] = i.pad.held[n] = pad.buttons[n].value > .5; }
    }
    a.grab?.release?.(); a.aimv?.press?.(false);
    if (a.guns) a.guns.firing = a.guns.fireEdge = false;
    const doc=globalThis.document; if (doc && i.canvas && doc.pointerLockElement === i.canvas) doc.exitPointerLock?.();
  }
  // The pause is deliberately limited to the real local Blank fixed loop.
  // Specialized engine hosts are not silently vended an unsupported debugger.
  control(action) {
    const a = this.a, bad = msg => ({ok:false,code:'playtest.unavailable',msg});
    if (action === 'stop' && this.playing && this.localBlank()) { a.setMode('edit'); return {ok:true,msg:'Stopped; authored scene restored'}; }
    if (!this.localBlank()) return bad('Playtest controls require a local Blank level.');
    if (action === 'start') { if (a.mode === 'explore' || this.playing) return bad('Already playing.'); const result=a.lv?.checkPlay?.(); if(result && !result.ok)return result; a.setMode('explore'); return a.mode === 'explore' ? {ok:true,msg:'Preview started'} : bad('Could not start preview.'); }
    if (!this.supported()) return bad('This first-person runtime can be inspected, but pause and single-step are not available.');
    if (!this.playing || a.mode !== 'explore' || !a.lv?.rt) return bad('Start Play and wait for the level runtime before using this tool.');
    if (action === 'pause') {
      if (this.paused) return {ok:true,msg:'Already paused'};
      if (a.session.owner() !== 'play' || a.ui?.modalOpen?.() || a.phone?.open || a.gamemode?.wheelOn) return bad('Close other input-owning views before pausing.');
      this.paused = true; this.pendingStep = false; this.redraw=true; a.session.enter('playtest'); a.session.pause(); this.clearInput();
      return {ok:true,msg:'Blank simulation paused'};
    }
    if (action === 'resume') { this.releasePause(); return {ok:true,msg:'Preview running'}; }
    if (action === 'step') {
      if (!this.paused) return bad('Pause the level before advancing a tick.');
      if (this.pendingStep) return bad('A tick is already queued.');
      if (a.ui?.modalOpen?.() || a.phone?.open) return bad('Close other views before stepping.');
      this.pendingStep = true; return {ok:true,msg:'Queued one 60 Hz simulation tick'};
    }
    return bad('Unknown Playtest control.');
  }
  releasePause() {
    if (!this.paused) return;
    this.paused = this.pendingStep = this.redraw = false;
    this.clearInput();
    this.a.session.leave('playtest'); this.a.session.resume();
    if (this.a.mode !== 'explore') this.a.session.setState('edit');
  }
  activePause() {
    if (this.paused && (!this.playing || !this.supported() || this.a.mode !== 'explore' || !this.a.lv?.rt)) this.releasePause();
    return this.paused;
  }
  invalidateFrame(){if(this.paused)this.redraw=true;}
  consumeRedraw(){const yes=!!this.redraw;this.redraw=false;return yes;}
  consumeStep() { if (!this.activePause() || !this.pendingStep) return false; this.pendingStep=false; return true; }
  record(steps, dropped) { if (this.playing && this.localBlank()) { this.ticks += steps || 0; this.dropped += dropped || 0; } }
  measure(on) {
    const s=this.a.session?.systems; if(!s)return;
    if (on && !this.inspecting) { this.oldMeasure=s.measure; this.inspecting=true; s.measure=true; }
    else if (!on && this.inspecting) { s.measure=this.oldMeasure; this.inspecting=false; }
  }
  inspect() {
    const a=this.a,p=a.player,r=a.lv?.rt,systems=a.session?.systems;
    const vec=v=>v&&[v.x,v.y,v.z].every(Number.isFinite)?[v.x,v.y,v.z]:null;
    const live=this.playing && !!r && a.mode==='explore';
    return {ok:true,available:this.localBlank(),supported:this.supported(),playing:this.playing,paused:this.paused,ready:live,queued:this.pendingStep,
      state:a.session?.state,input:a.session?.owner?.(),ticks:this.ticks,dropped:this.dropped,seconds:this.ticks/60,
      player:live&&p?{position:vec(p.pos),velocity:vec(p.vel),moving:Number.isFinite(p.speed)?p.speed:null,grounded:!!p.onGround,state:p.state??null}:null,
      entities:a.entities?.size??a.entities?.recs?.size??null,actors:live?(a.combat?.actors?.length??null):null,
      missions:live?(r.rules?.snapshot?.()||[]):[],systems:systems?.measure?Object.entries(systems.timing).map(([name,ms])=>({name,ms})):[],
      scene:a.name??'',last:this.status().last};
  }
  get playing() { return !!this.snap; }
  cam() { const c = this.a.cam, r = this.a.rig; return { yaw: c.yaw, pitch: c.pitch, dist: c.dist, target: c.target.toArray(), t: r ? [r.tYaw, r.tPitch, r.tDist] : null }; }
  begin() {
    if (this.snap) return; this.ticks = this.dropped = 0; const a = this.a, core = a.core;
    this.snap = { ents: a.entities.serialize(), prefabs: a.prefabs ? a.prefabs.toJSON() : [], cam: this.cam(), hist: core.hist.slice(), ptr: core.ptr, sel: this.selection ? this.selection.get() : null };
    // The native Blank authoring snapshot also owns player placement,
    // environment and economy; explicit gameplay slots still read live state.
    if(this.localBlank() && a.player?.pos) {
      const p=a.player;
      this.snap.author={pose:[p.pos.x,p.pos.y,p.pos.z,p.yaw],env:structuredClone(a.env.p),
        economy:a.economy?.toJSON?structuredClone(a.economy.toJSON()):undefined};
    }
    if(a.levelSurface==='reactive-sand'&&a.snapshotTerrain)this.snap.reactiveTerrain={...a.snapshotTerrain(),base:a.terrain.base.slice()};
    this.last = null; this.kept = null; this.orig = this.snap.ents;
  }
  restoreDoc(ents, prefabs) { const a = this.a; a.prefabs && a.prefabs.load(prefabs); return a.entities.load(ents); }
  end() {
    this.releasePause(); const s = this.snap; if (!s) return; this.snap = null; const a = this.a, core = a.core;
    const live = a.entities.serialize(), d = diffDocs(s.ents, live), dirty = d.changed.length + d.added.length + d.removed.length;
    this.last = dirty ? { base: s.ents, live, prefabs: s.prefabs, ...d } : null;
    if (dirty) this.restoreDoc(s.ents, s.prefabs);
    if(s.reactiveTerrain){a.terrain.base.set(s.reactiveTerrain.base);a.restoreTerrain(s.reactiveTerrain);if(a.sandw){a.sandw.stale=true;a.sandw.ready=false;a.sandw.extAt=performance.now();}}
    if(s.author) {
      const [x,y,z,yaw]=s.author.pose;
      if(a.player?.respawn)a.player.respawn(x,z,yaw,y);
      a.env?.set?.(s.author.env);
      if(s.author.economy&&a.economy)a.economy=new a.economy.constructor(s.author.economy);
    }
    core.hist.length = 0; core.hist.push(...s.hist); core.ptr = s.ptr;
    if (this.kept && this.kept.kept.length) { const before = this.orig, after = s.ents, pf = s.prefabs; core.push({ label: 'play.apply', undo: () => this.restoreDoc(before, pf), redo: () => this.restoreDoc(after, pf) }); }
    this.kept = null; this.orig = null; core.emit && core.emit('play.stop');
    const c = a.cam, k = s.cam; c.yaw = k.yaw; c.pitch = k.pitch; c.dist = k.dist; c.target.fromArray(k.target); if (a.rig && k.t) { a.rig.tYaw = k.t[0]; a.rig.tPitch = k.t[1]; a.rig.tDist = k.t[2]; a.rig.commit?.(); a.rig.snap?.(); }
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
  status() { const l = this.last; return { ok: true, playing: this.playing, paused: this.paused, last: l ? { changed: l.changed, added: l.added, removed: l.removed } : null }; }
}

export function playCommand(app, core, c) {
  const P = app.play;
  if (c.cmd === 'play.status') return P.status();
  if (c.cmd === 'play.apply') return P.apply(Array.isArray(c.ids) ? c.ids.map(String) : null);
  if (c.cmd === 'play.inspect') return P.inspect();
  if (['play.start','play.pause','play.resume','play.step','play.stop'].includes(c.cmd)) return P.control(c.cmd.slice(5));
  return { ok: false, code: 'play.unknown', msg: 'Unknown play command ' + c.cmd };
}
