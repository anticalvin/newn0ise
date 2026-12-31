import {localWorkspaceKey,workspaceScope} from './creator-workspace.js';
import {gameStorage, isEphemeralGame} from './game-storage.js';
import {validateMissionCheckpoint} from './rules.js';
// Game save: what the PLAYER accumulates while playing (wallet, vehicles owned and their odometers, phone settings and messages, race rewards and best laps).
// It is deliberately separate from authoring data: the project's entity records never change in Play, and Stop never touches this. Stored in localStorage under one
// key per project; a failed write (private mode, quota) is reported, never thrown. `get`/`set` take dotted paths; every change publishes `save.changed`.
//
// Save SLOTS (new): a slot is a snapshot taken mid-play and stored WITH its project: the scene document (which carries entity state, so picked-up items stay picked up), the player (position, facing,
// health), the game-save progress above (wallet, vehicles, race), the mission state, the camera and a screenshot thumbnail. Slots live in IndexedDB next to the project, are included in its .n0project file,
// and export alone as .n0save. Honest limits: moving physics props and fighters mid-air are not snapshotted (they restart from the scene document), and code-generated goal missions (not authored logic.mission) still restart.
import { putSlot, getSlot, listSlots, deleteSlot, saveFile, readSaveFile, loadProject, saveProject, newManifest, slug } from './projectstore.js';
const KEY = 'n0.save.';
const base = () => ({ v: 1, wallet: 250, vehicles: { owned: ['coupe'], odo: {} }, phone: { app: 'home', music: 0, volume: 0.6, brightness: 1, messages: [], photos: 0, seen: [] }, race: { claimed: [], best: {} }, stats: { playSeconds: 0, distance: 0 } });
export class GameSave {
  constructor(app, name = 'default') { this.a = app; this.name = name; this.k = localWorkspaceKey(KEY + name); this.d = this.load(); this.dirty = false; this.t = 0; this.error = null; }
  load() { try { const raw = gameStorage.getItem(this.k); const d = raw ? JSON.parse(raw) : null; return d && d.v === 1 ? { ...base(), ...d, phone: { ...base().phone, ...d.phone }, vehicles: { ...base().vehicles, ...d.vehicles }, race: { ...base().race, ...d.race }, stats: { ...base().stats, ...d.stats } } : base(); } catch (e) { return base(); } }
  use(name) { if (name && name !== this.name) { this.commit(); this.name = name; this.k = localWorkspaceKey(KEY + name); this.d = this.load(); } }
  get(path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), this.d); }
  set(path, v) { const ks = path.split('.'), last = ks.pop(); let o = this.d; for (const k of ks) { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; } o[last] = v; this.dirty = true; this.a.events && this.a.events.emit('save.changed', { path, value: v }); return v; }
  add(path, n) { return this.set(path, (+this.get(path) || 0) + n); }
  push(path, v, max = 80) { const a = (this.get(path) || []).slice(); a.push(v); while (a.length > max) a.shift(); return this.set(path, a); }
  commit() { if(workspaceScope().locked)return false;if (!this.dirty) return true; try { gameStorage.setItem(this.k, JSON.stringify(this.d)); this.dirty = false; this.error = null; return true; } catch (e) { this.error = 'Could not save progress: ' + (e && e.message || e) + '. Free some browser storage and play on.'; this.a.ui && this.a.ui.toast && this.a.ui.toast(this.error); return false; } }
  reset() { this.d = base(); this.dirty = true; this.commit(); this.a.events && this.a.events.emit('save.changed', { path: '', value: null }); }
  // ---- slots ----
  async snapshot() {
    const a = this.a, p = a.player, r = n => +(+n).toFixed(3);
    const rules = a.lv?.rt?.rules, missionState = rules?.checkpoint(), snap = {
      player: { x: r(p.pos.x), y: r(p.pos.y), z: r(p.pos.z), yaw: r(p.yaw), hp: r(p.hp), maxHp: r(p.maxHp) },
      progress: JSON.parse(JSON.stringify(this.d)), missions: rules ? JSON.parse(JSON.stringify(rules.snapshot())) : [],
      inventory: a.inventory ? a.inventory().length : 0, mode: a.mode, cam: { yaw: r(a.cam.yaw), pitch: r(a.cam.pitch), dist: r(a.cam.dist) } };
    snap.scene = await a.core.serialize({runtime:true});
    if (missionState) { validateMissionCheckpoint(missionState, snap.scene.entities); snap.missionState=missionState; }
    return snap;
  }
  async saveSlot(n, label) {
    if(isEphemeralGame())return {ok:false,msg:'Save slots are unavailable in the private online preview.'};
    const a = this.a, P = a.projects; n = Math.max(1, Math.min(99, n | 0));
    try {
      if (!P.current || !P.current.id) { const r = await P.save(a.name, undefined, { quiet: true }); if (!r.ok) return r; }
      const cur = P.current, snap = await this.snapshot(), thumb = a.files ? a.files.captureThumb() : null;
      const rec = { project: cur.id, projectName: cur.name, slot: n, sceneId: cur.scene || undefined, at: Date.now(), label: label || (a.name + ' · ' + (a.mode === 'explore' ? 'playing' : 'editing')), thumb, ...snap };
      await putSlot(rec); this.commit(); return { ok: true, slot: n, bytes: rec.bytes, msg: 'Saved to slot ' + n + ' (' + (rec.bytes / 1024).toFixed(0) + ' KB)' + (snap.missions.length && !snap.missionState ? ' · This mission type will restart on load.' : '') };
    } catch (e) { return { ok: false, msg: e.code === 'quota' ? e.message : 'Could not save the game: ' + (e.message || e) }; }
  }
  async loadSlot(pid, n) {
    if(isEphemeralGame())return {ok:false,msg:'Save slots are unavailable in the private online preview.'};
    if(this.loadingSlot)return {ok:false,msg:'A save is already loading.'};
    this.loadingSlot=true;
    try { return await this.resumeSlot(pid,n); } finally { this.loadingSlot=false; }
  }
  async resumeSlot(pid,n) {
    const a = this.a; let rec; try { rec = await getSlot(pid, n); } catch (e) { return { ok: false, msg: 'Could not read the save: ' + e.message }; }
    if (!rec) return { ok: false, msg: 'Slot ' + n + ' is empty.' };
    // Reject damaged checkpoint data before replacing the current scene or starting rules.
    const checkpoint=rec.missionState;
    try {
      if (checkpoint !== undefined) {
        validateMissionCheckpoint(checkpoint, rec.scene?.entities);
        if (rec.mode !== 'explore') throw new Error('Mission checkpoint requires a Play save.');
        if (!rec.player || !['x','y','z','yaw','hp'].every(k=>Number.isFinite(rec.player[k])) || rec.player.hp<0) throw new Error('Mission checkpoint has an invalid player pose.');
        a.core.checkScene(rec.scene);
      }
    } catch (e) { return {ok:false,msg:'Could not load that save: '+e.message+' Nothing was changed.'}; }
    try {
      if (a.geo && a.geo.active) a.geo.close();
      // A loaded authored scene needs a new Play baseline, never another scene's undo snapshot.
      if (checkpoint && a.mode === 'explore') a.setMode('edit');
      if (checkpoint) a.restoreMissionCheckpoint=checkpoint;
      await a.core.load(rec.scene); a.name = rec.scene.name || rec.projectName; { const sp = await loadProject(pid) || {}, was = a.projects.current; a.projects.current = { id: pid, name: rec.projectName, file: sp.file || null, scene: rec.sceneId || (was && was.id === pid && was.scene) || (sp.manifest && sp.manifest.startScene && sp.manifest.startScene.scene) || 'main' }; }
      const installProgress=()=>{this.use('slot:' + pid); this.d = { ...base(), ...rec.progress, phone: { ...base().phone, ...(rec.progress || {}).phone }, vehicles: { ...base().vehicles, ...(rec.progress || {}).vehicles }, race: { ...base().race, ...(rec.progress || {}).race }, stats: { ...base().stats, ...(rec.progress || {}).stats } }; this.dirty=true; this.commit();};
      if (!checkpoint) installProgress();
      if (rec.mode && a.mode !== rec.mode) a.setMode(rec.mode);
      if (checkpoint) {
        // Physics/vehicle asset preparation may defer creation of the Play runtime.
        for (let i=0; i<300 && !a.lv?.rt?.rules && a.mode==='explore'; i++) await new Promise(r=>setTimeout(r,50));
        if (!a.lv?.rt?.rules?.restoring) throw new Error('the saved mission runtime did not start');
      }
      const p = a.player, q = rec.player; if (q) { p.pos.set(q.x, q.y, q.z); p.prev.copy(p.pos); p.yaw = q.yaw; p.hp = Math.min(q.hp, p.maxHp); p.vel.set(0, 0, 0); a.phys && a.phys.teleport && a.phys.teleport(p); }
      if (rec.cam && a.rig) { a.rig.setView(rec.cam.yaw, rec.cam.pitch, rec.cam.dist); a.rig.snap(); }
      if (checkpoint) { installProgress(); a.lv.rt.rules.resumeCheckpoint(); }
      a.ui.brand(); a.workspace && a.workspace.markClean && a.workspace.markClean(); window.n0 && window.n0.workspace && window.n0.workspace.markClean();
      return { ok: true, slot: n, msg: 'Loaded slot ' + n + ' of ' + rec.projectName + (!checkpoint && rec.missions?.length ? ' · This older/unsupported mission checkpoint will restart.' : '') };
    } catch (e) {
      if (checkpoint && a.mode==='explore') a.setMode('edit');
      return { ok: false, msg: 'Could not finish loading that save: ' + (e.message || e) + '. Your saved slot was not changed.' };
    } finally { delete a.restoreMissionCheckpoint; }
  }
  allSlots() { return isEphemeralGame()?Promise.resolve([]):listSlots(); }
  listSlots(pid) { return isEphemeralGame()?Promise.resolve([]):listSlots(pid); }
  deleteSlot(pid, n) { if(isEphemeralGame())return Promise.resolve(false); return deleteSlot(pid, n); }
  async exportSlot(pid, n, onProgress) {
    if(isEphemeralGame())return {ok:false,msg:'Save slots are unavailable in the private online preview.'};
    const rec = await getSlot(pid, n); if (!rec) throw new Error('Slot ' + n + ' is empty.'); onProgress && onProgress(0.4, 'Writing the save');
    const bytes = new TextEncoder().encode(JSON.stringify(saveFile(rec))), name = slug(rec.projectName) + '-slot' + n + '.n0save';
    await this.a.files.deliver(name, bytes, 'application/json', 'n0ise save'); onProgress && onProgress(1, 'Done');
    return { ok: true, bytes: bytes.length, name, msg: 'Exported ' + name + ' (' + (bytes.length / 1024).toFixed(0) + ' KB)' };
  }
  // a .n0save from outside: validate, make sure its project exists (a stub made from the save's own scene when it does not), store the slot
  async importSave(file) {
    if(isEphemeralGame())return {ok:false,msg:'Save slots are unavailable in the private online preview.'};
    let j; try { j = JSON.parse(await file.text()); } catch (e) { throw new Error('Could not read ' + file.name + ': it is not valid JSON, so it is not an n0ise save.'); }
    const rec = readSaveFile(j); if (!(await loadProject(rec.project))) { const m = newManifest(rec.projectName || 'Imported save'); await saveProject({ id: rec.project, manifest: m, scenes: { main: rec.scene } }); }
    await putSlot(rec); return { ok: true, project: rec.project, slot: rec.slot, msg: 'Imported save: slot ' + rec.slot + ' of ' + (rec.projectName || rec.project) };
  }
  update(dt) { this.t += dt; if (this.dirty && this.t > 2) { this.t = 0; this.commit(); } }
}
