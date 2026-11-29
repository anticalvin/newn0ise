// Game save: what the PLAYER accumulates while playing (wallet, vehicles owned and their odometers, phone settings and messages, race rewards and best laps).
// It is deliberately separate from authoring data: the project's entity records never change in Play, and Stop never touches this. Stored in localStorage under one
// key per project; a failed write (private mode, quota) is reported, never thrown. `get`/`set` take dotted paths; every change publishes `save.changed`.
const KEY = 'n0.save.';
const base = () => ({ v: 1, wallet: 250, vehicles: { owned: ['coupe'], odo: {} }, phone: { app: 'home', music: 0, volume: 0.6, brightness: 1, messages: [], photos: 0, seen: [] }, race: { claimed: [], best: {} }, stats: { playSeconds: 0, distance: 0 } });
export class GameSave {
  constructor(app, name = 'default') { this.a = app; this.name = name; this.k = KEY + name; this.d = this.load(); this.dirty = false; this.t = 0; this.error = null; }
  load() { try { const raw = localStorage.getItem(this.k); const d = raw ? JSON.parse(raw) : null; return d && d.v === 1 ? { ...base(), ...d, phone: { ...base().phone, ...d.phone }, vehicles: { ...base().vehicles, ...d.vehicles }, race: { ...base().race, ...d.race }, stats: { ...base().stats, ...d.stats } } : base(); } catch (e) { return base(); } }
  use(name) { if (name && name !== this.name) { this.commit(); this.name = name; this.k = KEY + name; this.d = this.load(); } }
  get(path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), this.d); }
  set(path, v) { const ks = path.split('.'), last = ks.pop(); let o = this.d; for (const k of ks) { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; } o[last] = v; this.dirty = true; this.a.events && this.a.events.emit('save.changed', { path, value: v }); return v; }
  add(path, n) { return this.set(path, (+this.get(path) || 0) + n); }
  push(path, v, max = 80) { const a = (this.get(path) || []).slice(); a.push(v); while (a.length > max) a.shift(); return this.set(path, a); }
  commit() { if (!this.dirty) return true; try { localStorage.setItem(this.k, JSON.stringify(this.d)); this.dirty = false; this.error = null; return true; } catch (e) { this.error = 'Could not save progress: ' + (e && e.message || e) + '. Free some browser storage and play on.'; this.a.ui && this.a.ui.toast && this.a.ui.toast(this.error); return false; } }
  reset() { this.d = base(); this.dirty = true; this.commit(); this.a.events && this.a.events.emit('save.changed', { path: '', value: null }); }
  update(dt) { this.t += dt; if (this.dirty && this.t > 2) { this.t = 0; this.commit(); } }
}
