// Wave director: a round counter, a spawn budget per round, a break between rounds and a game-over latch. Pure logic (no DOM, no three), so it
// can be tested without a renderer and reused by any mode that wants "round N has M enemies".
// The curves follow the shape of a round-based survival mode: the count climbs with the round and the health climbs linearly, then by +10 % per round.
export const WAVE_DEFAULTS = {
  breakTime: 6,              // seconds between a cleared round and the next one
  firstDelay: 3,             // seconds before round 1
  maxAlive: 24,              // enemies alive at once (the rest wait in the budget)
  spawnEvery: (r) => Math.max(0.35, 1.6 - r * 0.07),
  count: (r) => Math.round(6 + 2.4 * (r - 1) + 0.2 * (r - 1) ** 2),
  health: (r) => r < 10 ? 150 + 100 * (r - 1) : Math.round(950 * 1.1 ** (r - 9)),
  // speed class mix by round: 0 shamble, 1 walk, 2 jog, 3 run (weights are normalised)
  speedMix: (r) => r <= 1 ? [1, 0, 0, 0] : r === 2 ? [0.5, 0.5, 0, 0] : r <= 4 ? [0.15, 0.55, 0.3, 0] : r <= 7 ? [0, 0.3, 0.5, 0.2] : [0, 0.1, 0.4, 0.5],
};
export class Waves {
  constructor(opt = {}, rng = Math.random) {
    this.o = { ...WAVE_DEFAULTS, ...opt }; this.rng = rng; this.onEvent = opt.onEvent || null; this.reset();
  }
  reset() { this.round = 0; this.phase = 'break'; this.timer = this.o.firstDelay; this.budget = 0; this.total = 0; this.spawned = 0; this.killed = 0; this.alive = 0; this.cool = 0; this.hp = 0; this.over = false; this.goal = this.o.rounds || 0; this.won = false; }
  emit(t, d) { if (this.onEvent) this.onEvent(t, d); }
  pickSpeed() { const w = this.o.speedMix(this.round), s = w.reduce((a, b) => a + b, 0); let x = this.rng() * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return 0; }
  begin() {
    this.round++; this.phase = 'spawn'; this.total = this.budget = this.o.count(this.round); this.spawned = 0; this.killed = 0; this.hp = this.o.health(this.round); this.cool = 0.8;
    this.emit('round.start', { round: this.round, count: this.total, health: this.hp });
  }
  kill() { this.killed++; this.alive = Math.max(0, this.alive - 1); }
  // advance by dt; `alive` is how many enemies the caller has right now; returns an array of spawn requests [{hp, speed}] the caller should try to place
  tick(dt, alive) {
    this.alive = alive; const out = [];
    if (this.over) return out;
    if (this.phase === 'break') { this.timer -= dt; if (this.timer <= 0) this.begin(); return out; }
    this.cool -= dt;
    while (this.budget > 0 && this.cool <= 0 && this.alive + out.length < this.o.maxAlive) { out.push({ hp: this.hp, speed: this.pickSpeed() }); this.budget--; this.spawned++; this.cool += this.o.spawnEvery(this.round); }
    if (this.cool < 0 && this.budget > 0) this.cool = 0;
    if (this.budget <= 0 && this.alive + out.length === 0 && this.killed >= this.total) {
      this.emit('round.end', { round: this.round });
      if (this.goal && this.round >= this.goal) { this.over = true; this.won = true; this.phase = 'won'; this.emit('game.won', { round: this.round }); }
      else { this.phase = 'break'; this.timer = this.o.breakTime; }
    }
    return out;
  }
  fail() { if (this.over) return; this.over = true; this.phase = 'over'; this.emit('game.over', { round: this.round }); }
  remaining() { return this.budget + this.alive; }
}
