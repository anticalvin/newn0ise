// The Glass Jaw's rules. Contact, damage, stamina and the guard are the MMA simulation (../mma/sim.js), fed a punches-only move set; this file adds what makes it boxing:
// corners, rounds and rests, slips, knockdowns with a count you have to beat, and three judges' worth of scoring. Pure data, 60 steps a second, the same code on the server and in the page.
import { createSim, NO_INPUT } from '../mma/sim.js';
import { BTN, MOVES, DT } from '../mma/data.js';
import { RING } from './data.js';

export { DT, BTN };
export const SLIP = 64;   // an extra button beside the MMA ones: a sideways slip
const M = structuredClone(MOVES);
export const PUNCHES = {
  jab: { ...M.jab, dmg: 4 }, cross: { ...M.cross, dmg: 8 }, hook: { ...M.hook, dmg: 9, stam: 7 }, overhand: { ...M.overhand, name: 'Overhand', anim: 'overhand', animDur: 0.56 },
  teep: { ...M.hook, dmg: 9, stam: 7 },   // the simulation's third and fourth buttons: hook and uppercut instead of kicks
  round: { ...M.cross, name: 'Uppercut', anim: 'uppercut', animDur: 0.52, dur: 0.56, start: 0.2, active: 0.08, reach: 0.86, r: 0.25, dmg: 12, stam: 9, stun: 0.42, gstun: 0.26, push: 1.5, lunge: 0.14, breaks: 1.5 },
};
PUNCHES.low = PUNCHES.hook; PUNCHES.head = PUNCHES.overhand;

export function createBout(a, b, o = {}) {
  const T = { ...RING, ...(o.rules || {}) };
  const sim = createSim({ seed: o.seed || 1, moves: PUNCHES, tuning: { cage: T.cage, round: 1e9, startGap: 3.2, hp: 100, stagger: 11, walk: 2.4, side: 2.3, back: 1.9 } });
  const bout = { sim, corners: [a, b], phase: 'countdown', t: 3, round: 1, downs: [0, 0], roundDowns: [0, 0], cards: [[], []], mark: [snap(sim.a), snap(sim.b)], over: null, events: [], count: 0, downed: -1, rise: 0, slipT: [0, 0], prev: [0, 0] };
  const F = [sim.a, sim.b], ev = (type, x = {}) => bout.events.push({ type, ...x });
  const ai = o.ai ? sim.ai(o.ai, (o.seed || 1) * 7 + 3) : null, ai0 = o.both ? sim.ai(o.ai, (o.seed || 1) * 13 + 5) : null; bout.isAi = i => (i ? !!ai : !!ai0);
  function snap(f) { return { dmg: f.stats.dmg, clean: f.stats.clean }; }
  const place = () => { const g = 1.6; [[-1, 0], [1, 1]].forEach(([s, i]) => { const f = F[i]; f.x = f.px = s * g; f.z = f.pz = 0; f.vx = f.vz = 0; f.yaw = s < 0 ? Math.PI / 2 : -Math.PI / 2; f.state = 'idle'; f.move = null; f.buf = null; f.hitstop = 0; f.guard = 0; f.lean = f.leanV = 0; f.spx = f.spz = 0; }); };
  // 10-point must: the round goes to whoever landed more, minus one for every time you were on the floor
  const score = () => {
    const w = F.map((f, i) => (f.stats.dmg - bout.mark[i].dmg) + (f.stats.clean - bout.mark[i].clean) * 1.5), d = w[0] - w[1];
    const c = Math.abs(d) < 1 ? [10, 10] : d > 0 ? [10, 9] : [9, 10]; bout.cards[0].push(Math.max(6, c[0] - bout.roundDowns[0])); bout.cards[1].push(Math.max(6, c[1] - bout.roundDowns[1]));
    bout.mark = F.map(snap); bout.roundDowns = [0, 0];
  };
  const finish = (winner, method) => { bout.phase = 'over'; bout.t = 6; bout.over = { winner, method, round: bout.round, cards: bout.cards.map(c => c.reduce((x, y) => x + y, 0)) }; ev('over', bout.over); };
  bout.forfeit = i => { if (!bout.over) finish(1 - i, 'Walkover'); };
  // one 60 Hz step. in0/in1: {f, s, btn} (f toward the other boxer, s around them)
  bout.step = (in0 = NO_INPUT, in1 = NO_INPUT) => {
    bout.events.length = 0; const ins = [ai0 ? ai0(sim.a, sim.b) : in0, ai ? ai(sim.b, sim.a) : in1];
    if (bout.phase === 'countdown' || bout.phase === 'rest') {
      bout.t -= DT; for (const f of F) { f.px = f.x; f.pz = f.z; f.spx = f.spz = 0; if (bout.phase === 'rest') { f.st = Math.min(f.maxSt, f.st + 30 * DT); f.hp = Math.min(f.maxHp, f.hp + 2.2 * DT); } }
      if (bout.t <= 0) { place(); bout.phase = 'fight'; bout.t = T.round; sim.phase = 'fight'; ev('bell', { round: bout.round }); }
      return bout;
    }
    if (bout.phase === 'count') {
      const i = bout.downed, f = F[i]; bout.t += DT; const n = Math.floor(bout.t * 1.15); if (n > bout.count) { bout.count = n; ev('count', { n, who: i }); }
      // get up by hitting any punch again and again; each knockdown asks for more. The Kid gets up on a coin that is weighted by how often he has been down.
      const b = ins[i].btn, press = (b & 15) & ~bout.prev[i]; bout.prev[i] = b & 15; if (bout.isAi(i)) { if (sim.rand() < 0.052 - bout.downs[i] * 0.012) bout.rise++; } else if (press) bout.rise++;
      const need = 6 + bout.downs[i] * 4; bout.need = need;
      if (bout.rise >= need && bout.count < T.count) { f.state = 'idle'; f.hp = Math.max(18, 46 - bout.downs[i] * 10); f.st = 60; sim.over = null; const o2 = F[1 - i]; const dx = f.x - o2.x, dz = f.z - o2.z, l = Math.hypot(dx, dz) || 1; o2.vx = -dx / l * 3; o2.vz = -dz / l * 3; bout.phase = 'fight'; bout.t = bout.left; ev('up', { who: i }); }
      else if (bout.count >= T.count) finish(1 - i, 'Knockout');
      return bout;
    }
    if (bout.phase === 'over') { bout.t -= DT; sim.step(NO_INPUT, NO_INPUT); return bout; }
    // fight
    for (let i = 0; i < 2; i++) {
      const f = F[i], o2 = F[1 - i], b = ins[i].btn; bout.slipT[i] = Math.max(0, bout.slipT[i] - DT); let side = 0;
      if (b & SLIP && !(bout.prev[i] & SLIP) && bout.slipT[i] <= 0 && (f.state === 'idle' || f.state === 'guard') && f.st > 8) side = ins[i].s < 0 ? -1 : 1;
      if (bout.isAi(i) && o2.state === 'attack' && o2.mt < 0.03 && f.state === 'idle' && bout.slipT[i] <= 0 && f.st > 25 && sim.rand() < 0.10) side = sim.rand() < 0.5 ? -1 : 1;
      if (side) { const dx = o2.x - f.x, dz = o2.z - f.z, l = Math.hypot(dx, dz) || 1; f.vx += dz / l * side * 7.4; f.vz += -dx / l * side * 7.4; f.st -= 8; bout.slipT[i] = 0.5; ev('slip', { who: i, side }); }
      f.hurtR = bout.slipT[i] > 0.16 ? 0.02 : undefined;   // while the head is off the line only a punch that follows it lands
      bout.prev[i] = b;
    }
    sim.step(ins[0], ins[1]);
    for (const e of sim.events) {
      const who = e.who === sim.a.id ? 0 : 1;
      if (e.type === 'ko') {
        bout.downs[who]++; bout.roundDowns[who]++; ev('down', { who, n: bout.downs[who] });
        if (bout.downs[who] >= T.downs) finish(1 - who, 'Technical knockout'); else { bout.left = bout.t; bout.phase = 'count'; bout.t = 0; bout.count = 0; bout.downed = who; bout.rise = 0; bout.need = 6 + bout.downs[who] * 4; }
      } else if (e.type !== 'end' && e.type !== 'time') ev(e.type, { who, move: e.move, dmg: e.dmg && Math.round(e.dmg), side: e.side, at: e.at && e.at.map(v => +v.toFixed(2)) });
    }
    if (bout.phase === 'fight') {
      bout.t -= DT;
      if (bout.t <= 0) { score(); if (bout.round >= T.rounds) { const [x, y] = bout.cards.map(c => c.reduce((p, q) => p + q, 0)); finish(x === y ? -1 : x > y ? 0 : 1, x === y ? 'Draw' : 'Decision'); } else { bout.round++; bout.phase = 'rest'; bout.t = T.rest; place(); ev('rest', { cards: bout.cards }); } }
    }
    return bout;
  };
  const r3 = v => Math.round(v * 1000) / 1000;
  bout.view = () => ({ phase: bout.phase, t: r3(bout.t), round: bout.round, count: bout.count, downed: bout.downed, rise: bout.rise, need: bout.need, over: bout.over, cards: bout.cards, corners: bout.corners,
    f: F.map((f, i) => ({ x: r3(f.x), z: r3(f.z), yaw: r3(f.yaw), hp: Math.round(f.hp), st: Math.round(f.st), state: f.state, move: f.move, mt: r3(f.mt), t: r3(f.t || 0), tt: r3(f.tTot || 0), side: f.hitSide || 0, vx: r3(f.spx), vz: r3(f.spz), g: f.guard > 0.5 ? 1 : 0, slip: r3(bout.slipT[i]), lean: r3(f.lean) })) });
  place(); return bout;
}
