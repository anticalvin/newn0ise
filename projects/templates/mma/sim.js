// MMA fixed-step simulation: pure data in, pure data out (no DOM, no three), so a recorded input stream replays identically at any render rate.
// A fighter is a state machine: idle | move (derived) | attack (start-up, active, recovery) | hit | gstun | stagger | ko. Contact is a sphere swept from the
// previous to the current striking point against the opponent's hurt circle, one hit per attack, with hit-stop on contact. The cage is eight planes; positions
// are clamped every step and speeds are bounded, so nothing tunnels, and the lunge/knockback are velocities, never teleports.
import { DT, BTN, MOVES, MAP, TUNING, AI, IDS } from './data.js';

const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const NO_INPUT = Object.freeze({ f: 0, s: 0, btn: 0 });

export function makeFighter(id, x, z, yaw, o = {}) {
  return { id, x, z, vx: 0, vz: 0, yaw, hp: o.hp || 100, maxHp: o.hp || 100, st: o.stamina || 100, maxSt: o.stamina || 100, state: 'idle', t: 0, move: null, mt: 0, hit: false, tHit: 0,
    guard: 0, wantGuard: false, prevBtn: 0, buf: null, bufT: 0, regenT: 0, stagger: 0, lean: 0, leanV: 0, hitstop: 0, build: o.build || 'a', stats: { thrown: 0, clean: 0, guarded: 0, missed: 0, taken: 0, dmg: 0, blocked: 0 }, px: x, pz: z, spx: 0, spz: 0, wall: 0 };
}

export function createSim(opts = {}) {
  const T = { ...TUNING, ...(opts.tuning || {}) }, moves = opts.moves || MOVES, sim = { T, moves, tick: 0, over: null, seed: opts.seed || 1, events: [], time: 0 };
  let R = rng(sim.seed);
  sim.rand = () => R();
  sim.reset = (seed = sim.seed) => {
    sim.seed = seed; R = rng(seed); sim.tick = 0; sim.time = 0; sim.over = null; sim.events.length = 0;
    const g = T.startGap / 2; sim.a = makeFighter(IDS.player, -g, 0, 0, { hp: T.hp, stamina: T.stamina }); sim.b = makeFighter(IDS.rival, g, 0, Math.PI, { hp: T.hp, stamina: T.stamina });
    sim.a.yaw = faceYaw(sim.a, sim.b); sim.b.yaw = faceYaw(sim.b, sim.a); sim.phase = 'ready'; sim.bell = 0; sim.hitMarks = [];
    return sim;
  };
  const faceYaw = (f, o) => Math.atan2(o.x - f.x, o.z - f.z);   // yaw 0 faces +z, positive turns toward +x
  const fwd = f => [Math.sin(f.yaw), Math.cos(f.yaw)];
  const dist = (f, o) => Math.hypot(o.x - f.x, o.z - f.z);
  const ev = (type, o = {}) => sim.events.push({ type, tick: sim.tick, ...o });

  // the striking point of a fighter's current move, along the facing, with the move's reach extended by the lunge so far
  const strikePoint = f => { const m = moves[f.move], [fx, fz] = fwd(f); return [f.x + fx * m.reach, f.z + fz * m.reach]; };
  const canAct = f => (f.state === 'idle' || f.state === 'guard') || (f.state === 'attack' && f.mt >= moves[f.move].dur * moves[f.move].cancel && (f.hit || true) && f.mt >= moves[f.move].start + moves[f.move].active);
  const startMove = (f, key, o) => {
    const m = moves[key], tired = f.st / f.maxSt < T.tired, st = m.stam; if (f.st < 1) { ev('gassed', { who: f.id }); return false; }
    f.state = 'attack'; f.move = key; f.mt = 0; f.hit = false; f.t = 0; f.guard = 0; f.st = Math.max(0, f.st - st); f.regenT = T.regenIdleDelay; f.stats.thrown++; f.tired = tired; f.stretch = tired ? T.tiredSlow : 1;
    f.prevSx = null; ev('swing', { who: f.id, move: key, vs: o.id }); return true;
  };
  const damage = (att, def, m, info) => {
    const tired = att.tired ? T.tiredDmg : 1;
    if (info.guarded) {
      const chip = m.dmg * T.chip * tired, drain = m.dmg * T.guardDrain * (m.breaks || 1);
      def.hp = Math.max(1, def.hp - chip); def.st = Math.max(0, def.st - drain); def.state = 'gstun'; def.t = def.tTot = m.gstun; def.hitstop = T.hitstopGuard; att.hitstop = T.hitstopGuard;
      att.stats.guarded++; def.stats.blocked++; def.regenT = T.regenIdleDelay;
      if (def.st <= 0) { def.state = 'stagger'; def.t = def.tTot = T.breakStun; def.stagger = 1; ev('break', { who: def.id }); }
      ev('guarded', { who: att.id, vs: def.id, move: att.move, at: info.at });
    } else {
      const d = m.dmg * tired; def.hp = Math.max(0, def.hp - d); att.stats.clean++; att.stats.dmg += d; def.stats.taken += d;
      def.hitstop = T.hitstopClean; att.hitstop = T.hitstopClean; def.guard = 0; def.state = 'hit'; def.t = def.tTot = m.stun; def.hitSide = info.side; def.move = null; def.regenT = T.regenIdleDelay + 0.2;
      if (m.dmg >= T.stagger) { def.state = 'stagger'; def.t = def.tTot = T.staggerTime; def.stagger = 1; }
      if (m.slow) def.slow = m.slow;
      ev('clean', { who: att.id, vs: def.id, move: att.move, dmg: d, at: info.at, level: m.level, side: info.side });
      if (def.hp <= 0) { def.state = 'ko'; def.t = 0; ev('ko', { who: def.id }); sim.over = { winner: att.id, method: 'KO', tick: sim.tick }; }
    }
    // knock-back as a bounded velocity away from the attacker (the cage then absorbs it: no tunnelling)
    const dx = def.x - att.x, dz = def.z - att.z, l = Math.hypot(dx, dz) || 1, k = m.push * (info.guarded ? 0.5 : 1); def.vx += dx / l * k; def.vz += dz / l * k; def.leanV += (info.guarded ? 2 : 5) * (m.dmg / 10 + 0.4);
  };
  const decide = (f, inp) => {   // buttons -> buffered move, guard
    const b = inp.btn, edge = b & ~f.prevBtn; f.prevBtn = b;
    const face = b & (BTN.SQ | BTN.TR | BTN.CR | BTN.CI);
    if (edge & (BTN.SQ | BTN.TR | BTN.CR | BTN.CI)) { const key = MAP[(edge & (BTN.SQ | BTN.TR | BTN.CR | BTN.CI)) | (b & BTN.MOD)] || MAP[edge & (BTN.SQ | BTN.TR | BTN.CR | BTN.CI)]; if (key) { f.buf = key; f.bufT = T.buffer; } }
    void face; f.wantGuard = !!(b & BTN.GUARD);
  };
  // one fighter's intent: movement, guard, starting a buffered move
  const control = (f, o, inp) => {
    if (f.state === 'ko') { f.vx *= 0.8; f.vz *= 0.8; return; }
    if (f.hitstop > 0) return;
    if (f.bufT > 0) { f.bufT -= DT; if (f.bufT <= 0) f.buf = null; }
    if ((f.state === 'idle' || f.state === 'guard') && f.buf) { const k = f.buf; f.buf = null; startMove(f, k, o); }
    else if (f.state === 'attack' && f.buf && canAct(f)) { const k = f.buf; f.buf = null; startMove(f, k, o); }
    if (f.state === 'idle' || f.state === 'guard') {
      if (f.wantGuard) { f.state = 'guard'; f.guard = Math.min(1, f.guard + DT / T.guardUp); } else if (f.state === 'guard') { f.state = 'idle'; f.guard = 0; }
    }
    // desired velocity in the fight frame: f toward the opponent, s clockwise around them
    const dx = o.x - f.x, dz = o.z - f.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, px = uz, pz = -ux;   // perp: positive s goes clockwise seen from above
    let wx = 0, wz = 0, free = f.state === 'idle' || f.state === 'guard' || (f.state === 'attack' && f.mt > moves[f.move].start);
    if (f.state === 'attack') free = f.mt >= moves[f.move].start + moves[f.move].active;   // locked in the swing; the lunge is the movement
    if (free || f.state === 'guard') {
      const sp = inp.f > 0 ? T.walk : T.back, gm = f.state === 'guard' ? T.guardMove : 1, slow = f.slow ? 1 - f.slow : 1;
      wx = (ux * inp.f * sp + px * inp.s * T.side) * gm * slow; wz = (uz * inp.f * sp + pz * inp.s * T.side) * gm * slow;
      const m = Math.hypot(wx, wz), cap = Math.max(T.walk, T.side) * gm; if (m > cap) { wx *= cap / m; wz *= cap / m; }
    }
    if (f.state === 'attack') { const m = moves[f.move]; if (f.mt < m.start) { const sp = m.lunge / m.start; wx += ux * sp; wz += uz * sp; } }
    const stunned = f.state === 'hit' || f.state === 'gstun' || f.state === 'stagger';
    if (!stunned) { const a = Math.min(1, T.accel * DT); f.vx += (wx - f.vx) * a; f.vz += (wz - f.vz) * a; }
    else { const k = Math.exp(-5 * DT); f.vx *= k; f.vz *= k; }
    // facing: turn toward the opponent at a bounded rate (slower mid-swing), so there is no pose snap when they cross over
    const want = faceYaw(f, o), tr = (f.state === 'attack' ? T.turnAtk : T.turn) * DT; f.yaw += clamp(wrap(want - f.yaw), -tr, tr);
  };
  const advance = (f, o) => {
    f.px = f.x; f.pz = f.z;
    if (f.hitstop > 0) { f.hitstop--; return; }
    if (f.slow) f.slow = Math.max(0, f.slow - DT * 0.8) || 0;
    // bounded stumble: lean is a damped spring, never more than ±0.7
    f.leanV += (-60 * f.lean - 9 * f.leanV) * DT; f.lean = clamp(f.lean + f.leanV * DT, -0.7, 0.7); if (f.stagger > 0) f.stagger = Math.max(0, f.stagger - DT * 2);
    if (f.state === 'attack') {
      const m = moves[f.move], prev = f.mt; f.mt += DT / (f.stretch || 1) * (f.tired ? 1 : 1); void prev;
      if (f.mt >= m.dur) { if (!f.hit) { f.stats.missed++; ev('miss', { who: f.id, move: f.move }); } f.state = f.wantGuard ? 'guard' : 'idle'; f.move = null; f.mt = 0; f.guard = 0; }
    } else if (f.state === 'hit' || f.state === 'gstun' || f.state === 'stagger') { f.t -= DT; if (f.t <= 0) { f.state = 'idle'; f.t = 0; } }
    // stamina
    f.regenT = Math.max(0, f.regenT - DT);
    if (f.state !== 'attack' && f.regenT <= 0) f.st = Math.min(f.maxSt, f.st + (f.state === 'guard' ? T.regenGuard : T.regen) * DT);
  };
  // active frames: sweep the striking point and test it against the opponent's hurt circle
  const resolve = (a, d) => {
    if (a.state !== 'attack' || a.hit || a.hitstop > 0 && false) return;
    const m = moves[a.move]; if (a.mt < m.start || a.mt > m.start + m.active + DT) return;
    const [sx, sz] = strikePoint(a), px = a.prevSx == null ? sx : a.prevSx, pz = a.prevSz == null ? sz : a.prevSz; a.prevSx = sx; a.prevSz = sz;
    // distance from the defender's centre to the swept segment
    const vx = sx - px, vz = sz - pz, wx = d.x - px, wz = d.z - pz, L = vx * vx + vz * vz, t = L > 1e-9 ? clamp((wx * vx + wz * vz) / L, 0, 1) : 0, cx = px + vx * t, cz = pz + vz * t, dd = Math.hypot(d.x - cx, d.z - cz);
    if (dd > m.r + (d.hurtR ?? T.bodyR)) return; if (d.state === 'ko') return;
    a.hit = true;
    // is the defender's guard covering the attacker? guard must be raised and the attacker inside the arc in front
    const toA = Math.atan2(a.x - d.x, a.z - d.z), arc = Math.abs(wrap(toA - d.yaw)), guarded = d.state === 'guard' && d.guard >= 1 && arc <= T.guardArc;
    const side = Math.sign(wrap(Math.atan2(sx - d.x, sz - d.z) - d.yaw)) || 1;
    damage(a, d, m, { guarded, at: [cx, 1.2, cz], side });
  };
  const confine = f => {   // eight cage planes (octagon), then speed integration happens before this
    const A = T.cage - T.bodyR; f.wall = 0;
    for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, nx = Math.sin(ang), nz = Math.cos(ang), d = f.x * nx + f.z * nz - A; if (d > 0) { f.x -= nx * d; f.z -= nz * d; const vn = f.vx * nx + f.vz * nz; if (vn > 0) { f.vx -= nx * vn; f.vz -= nz * vn; } f.wall = Math.max(f.wall, 1); } }
  };
  const integrate = f => { if (f.hitstop > 0) return; f.x += f.vx * DT; f.z += f.vz * DT; };
  const separate = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1e-6, pen = T.sepR - l; if (pen <= 0) return;
    const nx = dx / l, nz = dz / l, aw = a.wall, bw = b.wall, wa = aw ? 0.15 : 1, wb = bw ? 0.15 : 1, s = wa + wb, ma = pen * wa / s, mb = pen * wb / s;
    a.x -= nx * ma; a.z -= nz * ma; b.x += nx * mb; b.z += nz * mb;
  };
  sim.step = (ia = NO_INPUT, ib = NO_INPUT) => {
    sim.events.length = 0; const a = sim.a, b = sim.b;
    if (sim.over || sim.phase !== 'fight') { if (sim.phase === 'ready' && (ia.btn || ib.btn || Math.hypot(ia.f || 0, ia.s || 0) > .01 || Math.hypot(ib.f || 0, ib.s || 0) > .01)) { sim.phase = 'fight'; ev('bell', {}); } else { for (const f of [a, b]) { f.px = f.x; f.pz = f.z; } sim.tick++; return sim; } }
    if (sim.over) { for (const f of [a, b]) { f.px = f.x; f.pz = f.z; advance(f, f === a ? b : a); control(f, f === a ? b : a, NO_INPUT); integrate(f); confine(f); } separate(a, b); sim.tick++; return sim; }
    decide(a, ia); decide(b, ib); control(a, b, ia); control(b, a, ib);
    advance(a, b); advance(b, a); integrate(a); integrate(b); confine(a); confine(b); separate(a, b); confine(a); confine(b);
    // actual horizontal speeds for the animation (what the feet really did)
    for (const f of [a, b]) { f.spx = (f.x - f.px) / DT; f.spz = (f.z - f.pz) / DT; }
    resolve(a, b); resolve(b, a);
    sim.time += DT; sim.tick++;
    if (!sim.over && sim.time >= T.round) {
      const sa = a.stats.dmg + a.hp * 0.2, sb = b.stats.dmg + b.hp * 0.2, w = Math.abs(sa - sb) < 0.5 ? 'draw' : sa > sb ? a.id : b.id;
      sim.over = { winner: w, method: w === 'draw' ? 'Draw' : 'Decision', tick: sim.tick }; ev('time', {});
    }
    if (sim.over) ev('end', { over: sim.over });
    return sim;
  };
  // the AI is just another controller: it emits the same input frames a player does
  sim.ai = (level = 'normal', seed = 7) => {
    const P = typeof level === 'string' ? AI[level] || AI.normal : level, r = rng(seed), q = []; let cd = 0, mode = 'approach', mt = 0, lastSeen = null, gT = 0, eT = 0;
    return (f, o) => {
      // reaction delay: the AI sees the opponent's state `react` seconds late
      q.push({ st: o.state, mv: o.move, mt: o.mt }); const lag = Math.round(P.react / DT); const seen = q.length > lag ? q.shift() : q[0]; lastSeen = seen;
      const d = Math.hypot(o.x - f.x, o.z - f.z); cd -= DT; mt -= DT; let inp = { f: 0, s: 0, btn: 0 };
      if (f.state === 'ko' || sim.over) return inp;
      const tired = f.st / f.maxSt < 0.25;
      if (seen.st === 'attack' && seen.mt < 0.045 && d < 1.9 && r() < P.guard) { if (r() < 0.55) gT = 0.45; else eT = 0.36; }   // spot a swing: guard, or step back out of range
      if (eT > 0) { eT -= DT; inp.f = -1; return inp; }
      if (gT > 0) { gT -= DT; inp.btn |= BTN.GUARD; if (d > 1.1) inp.f = -0.4; return inp; }
      if (mt <= 0) { mode = tired ? 'retreat' : d > 1.8 ? 'approach' : d < 1.9 && r() < P.guard * 0.55 ? 'guard' : r() < P.aggr + (d > 1.5 ? 0.15 : 0) ? 'attack' : r() < 0.5 ? 'circle' : 'retreat'; mt = 0.25 + r() * 0.5; }
      if (mode === 'guard') { inp.btn |= BTN.GUARD; inp.f = d > 1.2 ? 0.3 : 0; }
      else if (mode === 'approach') inp.f = 1; else if (mode === 'retreat') inp.f = -0.7; else if (mode === 'circle') { inp.s = r() < 0.5 ? 0.9 : -0.9; inp.f = d > 1.4 ? 0.4 : 0; }
      else if (mode === 'attack') { inp.f = d > 1.15 ? 0.6 : 0; }
      const pd = d + (r() - 0.5) * 0.9 * (1.25 - P.acc);   // the AI misjudges range a little, so it whiffs sometimes
      const probe = d > 1.5 && d < 1.95 && r() < 0.012 * P.aggr / DT * DT * 6;   // now and then throw from just out of range: a probe that whiffs
      if (mode === 'attack' && cd <= 0 && (d < 1.55 || probe) && f.st > 12) {
        const roll = r(), key = probe ? BTN.SQ : pd > 1.3 ? (roll < 0.4 ? BTN.CR : BTN.CI) : roll < 0.45 ? BTN.SQ : roll < 0.75 ? BTN.TR : roll < 0.9 ? BTN.SQ | BTN.MOD : BTN.CI; inp.btn |= key; cd = 0.55 + r() * (1.9 - P.aggr); if (r() > P.acc) inp.btn = 0;
      }
      return inp;
    };
  };
  // a compact fingerprint of everything that matters, for replay equality
  sim.hash = () => { let h = 2166136261 >>> 0; const mix = v => { h = Math.imul(h ^ (Math.round(v * 1000) | 0), 16777619) >>> 0; }; for (const f of [sim.a, sim.b]) { mix(f.x); mix(f.z); mix(f.yaw); mix(f.hp); mix(f.st); mix(f.mt); mix(f.t); mix(f.stats.clean); mix(f.stats.guarded); mix(f.stats.missed); mix(f.state.length); } mix(sim.tick); return h >>> 0; };
  sim.reset(sim.seed); return sim;
}
// run a recorded input stream (array of [ia, ib]) and return what happened: used by tests and the replay button
export function replay(frames, o = {}) {
  const s = createSim(o), log = []; s.phase = 'fight'; for (let i = 0; i < frames.length; i++) { s.step(frames[i][0], frames[i][1]); for (const e of s.events) log.push(e); if (s.over && o.stopOnEnd) break; }
  return { sim: s, log, hash: s.hash() };
}
