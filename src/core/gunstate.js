// Gun state machine, no rendering: magazine and reserve, fire gate, spread with bloom, recoil kick, timed reload (mag out, mag in, chamber), per-shell
// reload for pump guns, swap in and out, and ADS blend. Stats come from weapondata.js; `view` carries the feel numbers (recoil, bloom, ADS time).
// The view layers (first-person viewmodel, third-person body, HUD, audio) only read this object and subscribe to `on(event)`.
// Reload math: the transfer happens when the magazine goes in (phase `commit`), so cancelling before it changes nothing.
export class GunState {
  constructor(id, stats, view = {}) {
    this.id = id; this.s = stats; this.v = { adsTime: 0.18, swapTime: 0.45, bloom: 0.004, bloomMax: 0.05, bloomRecover: 0.12, recoil: [1.1, 0.35], commit: 0.62, perShell: false, shellTime: 0.42, ...view };
    this.mag = stats.mag; this.reserve = stats.reserve; this.state = 'ready'; this.t = 0; this.cool = 0; this.ads = 0; this.bloom = 0; this.shots = 0; this.listeners = []; this.committed = false; this.shellsLeft = 0; this.queued = false;
  }
  on(f) { this.listeners.push(f); return this; }
  emit(t, d) { for (const f of this.listeners) f(t, d); }
  get empty() { return this.mag <= 0; }
  get full() { return this.mag >= this.s.mag; }
  get reloading() { return this.state === 'reload'; }
  get busy() { return this.state !== 'ready'; }
  get total() { return this.mag + this.reserve; }
  // 0..1 through the current reload (drives the viewmodel animation); per-shell reloads report progress of the whole sequence
  get reloadT() { return this.state === 'reload' ? Math.min(1, this.t / this.reloadDur) : 0; }
  reloadLength() { const s = this.s; return this.v.perShell ? 0.3 + Math.min(s.mag - this.mag, this.reserve) * this.v.shellTime + 0.3 : s.reload; }
  canReload() { return this.state === 'ready' && this.mag < this.s.mag && this.reserve > 0; }
  reload() {
    if (!this.canReload()) return false;
    this.state = 'reload'; this.t = 0; this.committed = false; this.loaded = 0; this.reloadDur = this.reloadLength(); this.shellsLeft = Math.min(this.s.mag - this.mag, this.reserve); this.emit('reload.start', { dur: this.reloadDur, empty: this.mag === 0 }); return true;
  }
  cancelReload() { if (this.state !== 'reload') return false; this.state = 'ready'; this.t = 0; this.emit('reload.cancel', {}); return true; }
  // spread half-angle in radians right now
  spread(moving = false, sprint = false) { const s = this.s; const hip = s.spread * 3 + (moving ? 0.012 : 0) + (sprint ? 0.03 : 0), ads = s.spread * 0.6 + (moving ? 0.003 : 0); return hip + (ads - hip) * this.ads + this.bloom; }
  canFire(sprint = false) { return !sprint && this.cool <= 0 && (this.state === 'ready' || (this.state === 'reload' && this.v.perShell && this.mag > 0)); }
  // returns null (nothing happened) or {pellets:[[ax,ay],...], kick:[pitch, yaw], dry:false}; a dry click returns {dry:true}
  fire(rand = Math.random, moving = false, sprint = false) {
    if (!this.canFire(sprint)) return null;
    if (this.mag <= 0) { this.cool = 0.25; this.emit('dry', {}); return { dry: true, pellets: [], kick: [0, 0] }; }
    if (this.state === 'reload') { this.state = 'ready'; this.emit('reload.cancel', {}); }
    this.mag--; this.shots++; this.cool = 1 / this.s.rps; const sp = this.spread(moving, sprint), pellets = [];
    for (let i = 0; i < this.s.pellets; i++) { const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * sp; pellets.push([Math.cos(a) * r, Math.sin(a) * r]); }
    this.bloom = Math.min(this.v.bloomMax, this.bloom + this.v.bloom);
    const k = 1 - this.ads * 0.35, kick = [this.v.recoil[0] * k * (0.85 + rand() * 0.3), (rand() - 0.5) * 2 * this.v.recoil[1] * k];
    this.emit('fire', { mag: this.mag, kick }); if (this.mag === 0) this.emit('empty', {});
    return { dry: false, pellets, kick };
  }
  swapOut() { if (this.state === 'reload') this.cancelReload(); this.state = 'out'; this.t = 0; this.emit('swap.out', {}); }
  swapIn() { this.state = 'in'; this.t = 0; this.cool = Math.max(this.cool, 0); this.ads = 0; this.emit('swap.in', {}); }
  addAmmo(n) { const cap = this.s.reserve; const before = this.reserve; this.reserve = Math.min(cap, this.reserve + n); return this.reserve - before; }
  refill() { this.mag = this.s.mag; this.reserve = this.s.reserve; if (this.state === 'reload') this.cancelReload(); }
  update(dt, adsWant = false, moving = false) {
    this.cool = Math.max(0, this.cool - dt); this.bloom = Math.max(0, this.bloom - this.v.bloomRecover * dt / Math.max(0.05, 1) * 0.5);
    const rate = dt / this.v.adsTime, want = adsWant && (this.state === 'ready' || (this.state === 'reload' && this.v.perShell)) ? 1 : 0; this.ads += Math.sign(want - this.ads) * Math.min(Math.abs(want - this.ads), rate);
    if (this.state === 'in' || this.state === 'out') { this.t += dt; if (this.t >= this.v.swapTime * 0.5) { if (this.state === 'in') { this.state = 'ready'; this.emit('swap.done', {}); } else { this.t = this.v.swapTime * 0.5; } } return; }
    if (this.state !== 'reload') return;
    this.t += dt;
    if (this.v.perShell) {
      // 0.3 s to open the action, one shell per shellTime, 0.3 s to close it; the player can fire between shells
      const done = Math.max(0, Math.floor((this.t - 0.3) / this.v.shellTime) + 1);
      while (this.shellsLeft > 0 && this.mag < this.s.mag && this.reserve > 0 && (this.loaded || 0) < done) { this.mag++; this.reserve--; this.shellsLeft--; this.loaded = (this.loaded || 0) + 1; this.emit('reload.shell', { mag: this.mag }); }
      if (this.t >= this.reloadDur) { this.loaded = 0; this.state = 'ready'; this.t = 0; this.emit('reload.done', { mag: this.mag, reserve: this.reserve }); }
      return;
    }
    if (!this.committed && this.t >= this.reloadDur * this.v.commit) {
      this.committed = true; const take = Math.min(this.s.mag - this.mag, this.reserve); this.mag += take; this.reserve -= take; this.emit('reload.commit', { take });
    }
    if (this.t >= this.reloadDur) { this.state = 'ready'; this.t = 0; this.emit('reload.done', { mag: this.mag, reserve: this.reserve }); }
  }
}
