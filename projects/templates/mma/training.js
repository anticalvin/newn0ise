// Training Camp scores actual fixed-step ring events and movement. It has no
// second fighter simulation, no real-world guidance and no purse payout.
import { DT, BTN, IDS } from './data.js';
import { NO_INPUT } from './sim.js';

export const DRILLS = Object.freeze({
  precision: { name: 'Target circuit', short: 'Land clean game hits', seconds: 24, goal: 8, gap: 1.2, unit: 'hits', description: 'Keep a streak. Clean contacts score; misses break the streak.' },
  defense: { name: 'Guard circuit', short: 'Read the partner', seconds: 24, goal: 6, gap: 1.2, unit: 'blocks', description: 'Press guard during each amber game cue. Timed blocks score; a held button alone does not.' },
  conditioning: { name: 'Movement circuit', short: 'Visit the glowing markers', seconds: 24, goal: 6, gap: 2.6, unit: 'gates', description: 'Reach each glowing gate while your energy bar stays above 35%.' },
});
const GATES = Object.freeze([[-2.5,-1.7],[1.6,-2.5],[2.5,1.5],[-1.6,2.5]]);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const grade = n => n >= 100 ? 'Gold' : n >= 75 ? 'Silver' : n >= 45 ? 'Bronze' : 'Keep training';
export function normaliseCamp(raw) {
  const safe = (n, max = 1000000) => Number.isFinite(n) ? clamp(Math.floor(n), 0, max) : 0;
  const best = {}, completed = {};
  for (const id of Object.keys(DRILLS)) { best[id] = safe(raw?.best?.[id], 100); completed[id] = safe(raw?.completed?.[id]); }
  return { v: 1, xp: safe(raw?.xp), best, completed, last: raw?.last && DRILLS[raw.last.id] ? { id: raw.last.id, score: safe(raw.last.score, 100), xp: safe(raw.last.xp, 100) } : null };
}
export const campRank = xp => xp >= 700 ? 'Main card' : xp >= 350 ? 'Contender' : xp >= 120 ? 'Club fighter' : 'Rookie';
export function recordDrill(camp, result) {
  const next = normaliseCamp(camp);
  if (!DRILLS[result?.id] || !Number.isFinite(result.score)) return next;
  const score = clamp(Math.round(result.score), 0, 100), xp = Math.min(40, Math.round(score * .4));
  next.xp = Math.min(1000000, next.xp + xp); next.best[result.id] = Math.max(next.best[result.id], score);
  next.completed[result.id] = Math.min(1000000, next.completed[result.id] + 1); next.last = { id: result.id, score, xp };
  return next;
}
// Practice partner uses the ordinary game controls. The amber cue is an
// intentionally generous game signal, not a coaching or fighting lesson.
export function drillInput(drill, sim) {
  if (sim.phase !== 'fight' || sim.over) return NO_INPUT;
  const d = Math.hypot(sim.a.x - sim.b.x, sim.a.z - sim.b.z);
  if (drill.id === 'precision') return { f: d < .95 ? -.45 : d > 1.25 ? .7 : 0, s: 0, btn: 0 };
  if (drill.id === 'conditioning') return { f: d < 1.65 ? -.6 : d > 3.1 ? .3 : 0, s: 0, btn: 0 };
  const cycle = Math.floor(sim.time / 1.7), phase = sim.time - cycle * 1.7;
  // A single abstract attack per cycle, readable indicator before the pulse.
  return { f: d > 1.27 ? .7 : 0, s: 0, btn: phase >= .72 && phase < .72 + DT * 2 ? BTN.SQ : 0 };
}
export class DrillSession {
  constructor(id) {
    if (!DRILLS[id]) throw Error('Unknown training drill');
    this.id = id; this.value = 0; this.streak = 0; this.bestStreak = 0; this.errors = 0; this.seen = -1; this.result = null; this.lastGuard = false; this.guardCycle = -1;
  }
  observe(sim) {
    // Multiple presentation frames and duplicate callbacks cannot score a tick twice.
    if (this.result || sim.tick <= this.seen) return;
    this.seen = sim.tick;
    if (sim.phase !== 'fight' || sim.time <= 0) return;
    if (this.id === 'conditioning') {
      const a = sim.a, travel = Math.hypot(a.x - a.px, a.z - a.pz);
      const [x,z]=GATES[this.value % GATES.length];
      if (this.value < DRILLS.conditioning.goal && travel / DT >= .45 && a.state === 'idle' && a.st / a.maxSt >= .35 && Math.hypot(a.x-x,a.z-z)<.66) this.value++;
    } else {
      const cycle=Math.floor(sim.time/1.7), phase=sim.time-cycle*1.7, guard=!!(sim.a.prevBtn & BTN.GUARD);
      if (this.id==='defense' && guard && !this.lastGuard && phase>=.28 && phase<.74) this.guardCycle=cycle;
      this.lastGuard=guard;
      for (const e of sim.events) {
      const good = this.id === 'precision' ? e.type === 'clean' && e.who === IDS.player : e.type === 'guarded' && e.vs === IDS.player && this.guardCycle === cycle;
      const bad = this.id === 'precision' ? ['miss', 'guarded', 'gassed'].includes(e.type) && e.who === IDS.player : ['clean','guarded'].includes(e.type) && e.vs === IDS.player && !good;
      if (good) { this.value++; this.bestStreak = Math.max(this.bestStreak, ++this.streak); }
      if (bad) { this.errors++; this.streak = 0; }
      }
    }
  }
  view(sim) {
    const d = DRILLS[this.id], cue = this.id === 'defense' && sim.phase === 'fight' && !sim.over && sim.time % 1.7 >= .28 && sim.time % 1.7 < .72;
    return { id: this.id, name: d.name, value: this.value, goal: d.goal, unit: d.unit, bestStreak: this.bestStreak, errors: this.errors, cue, target: this.id === 'conditioning' && this.value < d.goal ? [...GATES[this.value % GATES.length]] : null };
  }
  finish() {
    if (this.result) return this.result;
    const quality = this.id === 'conditioning' ? 1 : this.value / Math.max(1, this.value + this.errors);
    const score = clamp(Math.round(Math.min(1, this.value / DRILLS[this.id].goal) * quality * 100), 0, 100);
    return this.result = { id: this.id, score, grade: grade(score), value: this.value, bestStreak: this.bestStreak, errors: this.errors };
  }
}
