// Arsenal: the ONE weapon state machine (inventory, magazine, reserve, fire cooldown, reload timer). The third-person guns (guns.js) and the first-person
// shooter (weapons.js) are only views over it: they decide what a shot looks like and what it hits; whether a shot may happen, how ammo and reload
// work, and the events all live here. Any entity with a `weapon` component can own one (a horde mode's turret, an AI's rifle) without a view.
// def(id) -> {mag, reserve, reload, cooldown (seconds between shots), auto, name} or null. Pure: no DOM, no three, so it runs headless.
// Events (emit(type, data)): weapon.fired, weapon.empty, weapon.reload.start, weapon.reloaded, weapon.given.
export class Arsenal {
  constructor(def, emit, owner = 'player') { this.def = def; this.emitFn = emit || (() => {}); this.owner = owner; this.ammo = {}; this.cur = null; this.cd = 0; this.reloadT = 0; this.shots = 0; }
  emit(t, d) { this.emitFn(t, { owner: this.owner, ...d }); }
  has(id) { return !!this.ammo[id]; }
  list() { return Object.keys(this.ammo); }
  reset() { this.ammo = {}; this.cur = null; this.cd = this.reloadT = 0; }
  // add a weapon (full magazine and reserve) or, when already owned, two magazines of reserve. Returns true when it was new.
  give(id) { const d = this.def(id); if (!d) return false; const had = this.ammo[id]; if (!had) this.ammo[id] = { mag: d.mag, reserve: d.reserve }; else had.reserve += d.mag * 2; this.emit('weapon.given', { weapon: id, fresh: !had }); if (!this.cur) this.equip(id); return !had; }
  // n magazines of reserve for every weapon owned
  addAmmo(n) { for (const k in this.ammo) this.ammo[k].reserve += Math.ceil(this.def(k).mag * n); }
  // switch weapon; equipping the current one again is a no-op here (the third-person view treats it as holster by passing null)
  equip(id) { if (id && !this.ammo[id]) return false; this.cur = id || null; this.reloadT = 0; return true; }
  get state() { return this.cur ? this.ammo[this.cur] : null; }
  get reloading() { return this.reloadT > 0; }
  // may a shot be fired right now?
  ready() { return !!this.state && this.cd <= 0 && this.reloadT <= 0; }
  // spend one round. Returns 'fired', or why not: 'none' | 'wait' | 'reloading' | 'empty' (an empty magazine also starts a reload if there is reserve).
  fire() {
    const s = this.state; if (!s) return 'none'; if (this.reloadT > 0) return 'reloading'; if (this.cd > 0) return 'wait';
    if (s.mag <= 0) { this.cd = 0.25; this.emit('weapon.empty', { weapon: this.cur }); if (s.reserve > 0) this.reload(); return 'empty'; }
    const d = this.def(this.cur); s.mag--; this.shots++; this.cd = d.cooldown; this.emit('weapon.fired', { weapon: this.cur, mag: s.mag }); return 'fired';
  }
  reload() { const s = this.state, d = this.cur && this.def(this.cur); if (!s || this.reloadT > 0 || s.mag >= d.mag || s.reserve <= 0) return false; this.reloadT = d.reload; this.emit('weapon.reload.start', { weapon: this.cur }); return true; }
  step(dt) {
    this.cd = Math.max(0, this.cd - dt);
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) { this.reloadT = 0; const s = this.state, d = this.cur && this.def(this.cur); if (s) { const take = Math.min(d.mag - s.mag, s.reserve); s.mag += take; s.reserve -= take; this.emit('weapon.reloaded', { weapon: this.cur, mag: s.mag, reserve: s.reserve }); return 'reloaded'; } } }
    return null;
  }
  // save / load (plain JSON)
  snapshot() { return { cur: this.cur, ammo: JSON.parse(JSON.stringify(this.ammo)) }; }
  restore(s) { this.ammo = s && s.ammo ? JSON.parse(JSON.stringify(s.ammo)) : {}; this.cur = s && s.cur && this.ammo[s.cur] ? s.cur : null; this.cd = this.reloadT = 0; }
}
