// Strikes: what a fighter can throw, and which one fits the moment.
//   STRIKES  timings (seconds), damage, reach and the limb that lands. `side` is the hand or foot that does the work, `role` where it belongs in a combination
//            (lead, link, finish), `near`/`far` how well it suits a close or a long target. Left and right versions come from the same record.
//   choose() picks one: distance, approach speed, what the target is doing and what was thrown last all weigh in, then the fighter's own seeded dice decide.
//            So a combination alternates sides, a clinch brings elbows and knees, a guard brings body and leg shots, and no two exchanges are the same, yet a replay is identical.
//   vary()   one swing's own copy of the record: tempo, power from the approach and the planted foot (SOMA), and small offsets the pose layer adds to hips, chest and arm.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = (anim, side, role, dur, hit, cancel, dmg, kb, stun, reach, lunge, hs, trauma, o = {}) => ({ anim, side, role, dur, hit, cancel, dmg, kb, stun, reach, lunge, hs, trauma, limb: (o.foot ? 'foot' : 'hand') + side, snd: o.foot ? 'kick' : dmg >= 11 ? 'heavy' : 'punch', w: 1, near: 1, far: 1, zone: 'head', ...o });
const flip = r => r === 'L' ? 'R' : 'L';
const base = {
  jab: S('jab', 'L', 'lead', 0.34, [0.09, 0.17], 0.19, 6, 2.4, 0.26, 1.25, 3.2, 0.05, 0.14, { w: 3, far: 1.8, near: 0.5 }),
  cross: S('cross', 'R', 'link', 0.4, [0.11, 0.2], 0.23, 8, 3.4, 0.3, 1.35, 3.6, 0.06, 0.2, { w: 2.4, far: 1.8, near: 0.6 }),
  hook: S('hook', 'L', 'finish', 0.5, [0.15, 0.26], 0.3, 12, 5.4, 0.45, 1.35, 4.0, 0.09, 0.32, { w: 2, far: 0.6, knockCombo: 3 }),
  uppercut: S('uppercut', 'R', 'finish', 0.52, [0.16, 0.27], 0.32, 13, 5.2, 0.5, 1.15, 3.0, 0.1, 0.36, { w: 1.5, near: 2.6, far: 0.15, knockCombo: 3, up: true }),
  body: S('body', 'L', 'link', 0.42, [0.12, 0.21], 0.24, 9, 3.0, 0.4, 1.2, 3.4, 0.06, 0.2, { w: 1.5, near: 1.8, far: 0.5, zone: 'belly', guard: 2.6 }),
  overhand: S('overhand', 'R', 'finish', 0.56, [0.19, 0.3], 0.36, 14, 6.2, 0.55, 1.45, 4.6, 0.1, 0.38, { w: 1.1, far: 1.6, near: 0.4, knockCombo: 3, guard: 2 }),
  elbow: S('elbow', 'R', 'link', 0.38, [0.1, 0.19], 0.23, 11, 3.4, 0.42, 0.98, 2.2, 0.08, 0.28, { w: 0.5, near: 5, far: 0 }),
  backfist: S('backfist', 'R', 'link', 0.46, [0.15, 0.24], 0.28, 9, 4.0, 0.38, 1.4, 2.8, 0.07, 0.24, { w: 0.7, far: 1.3, near: 0.6 }),
  front: S('front', 'L', 'lead', 0.46, [0.14, 0.24], 0.26, 10, 6.5, 0.38, 1.6, 2.6, 0.07, 0.24, { foot: true, w: 2, far: 2, near: 0.7, zone: 'belly' }),
  lowkick: S('lowkick', 'R', 'lead', 0.46, [0.15, 0.25], 0.27, 7, 2.2, 0.34, 1.4, 2.6, 0.06, 0.2, { foot: true, w: 1.6, zone: 'legL', guard: 2.6 }),
  knee: S('knee', 'R', 'link', 0.44, [0.13, 0.23], 0.27, 12, 3.6, 0.48, 1.0, 2.4, 0.09, 0.3, { foot: true, w: 0.5, near: 6, far: 0, zone: 'belly', snd: 'heavy' }),
  side: S('side', 'L', 'finish', 0.58, [0.19, 0.3], 0.4, 14, 9, 0.5, 1.75, 3.0, 0.1, 0.36, { foot: true, w: 1.2, far: 2.2, near: 0.3, zone: 'chest', snd: 'heavy', knockCombo: 2 }),
  round: S('round', 'R', 'finish', 0.62, [0.2, 0.33], 0.42, 16, 8.5, 0.6, 1.7, 3.4, 0.12, 0.45, { foot: true, w: 2, far: 1.3, near: 0.4, snd: 'heavy', knock: true }),
};
export const STRIKES = {};
for (const [n, d] of Object.entries(base)) {
  STRIKES[n] = d; const o = flip(d.side), m = n + o;
  STRIKES[m] = { ...d, anim: m, side: o, limb: d.limb.slice(0, 4) + o, w: d.w * 0.6, ...(d.zone === 'legL' ? { zone: 'legR' } : {}) };
}
// moments, not combinations: they come from what you were doing, never from the pool
Object.assign(STRIKES, {
  airkick: S('airkick', 'L', 'moment', 0.5, [0.08, 0.4], 0.99, 11, 7, 0.42, 1.5, 0, 0.07, 0.28, { foot: true, air: true, zone: 'chest' }),
  divepunch: S('divepunch', 'R', 'moment', 0.62, [0.16, 0.36], 0.5, 15, 7.5, 0.6, 1.5, 6.4, 0.12, 0.42, { snd: 'heavy', hop: 3.1, knock: true }),
  flyknee: S('flyknee', 'R', 'moment', 0.6, [0.14, 0.36], 0.48, 16, 7, 0.6, 1.25, 6.4, 0.12, 0.44, { foot: true, snd: 'heavy', hop: 3.4, knock: true, zone: 'chest' }),
  stomp: S('stomp', 'R', 'moment', 0.56, [0.2, 0.3], 0.44, 12, 1.4, 0.4, 1.15, 1.8, 0.09, 0.32, { foot: true, snd: 'heavy', floor: true, zone: 'chest' }),
  slidekick: S('slide', 'R', 'moment', 0.9, [0, 0.9], 0.99, 8, 5, 0.5, 0.95, 0, 0.06, 0.26, { foot: true, knock: true, zone: 'legL' }),
});

const HAND = Object.keys(STRIKES).filter(n => STRIKES[n].role !== 'moment' && STRIKES[n].limb.startsWith('hand')), FOOT = Object.keys(STRIKES).filter(n => STRIKES[n].role !== 'moment' && STRIKES[n].limb.startsWith('foot'));
export const MAX_CHAIN = 4;
// kind: 'p' | 'k'. c: { dist, speed, guard, floor, low (target nearly beaten), chain (strikes already thrown), last: [names, newest last], skill 0..1 }. dice: () => 0..1
export function choose(kind, c, dice) {
  if (c.floor && kind === 'k') return 'stomp';
  if (!c.chain && c.speed > 4.6 && c.dist > 1.1) return kind === 'p' ? 'divepunch' : 'flyknee';
  const near = clamp((1.15 - c.dist) / 0.35, 0, 1), far = clamp((c.dist - 1.35) / 0.5, 0, 1), last = c.last || [], prev = STRIKES[last[last.length - 1]];
  const want = c.chain <= 0 ? 'lead' : c.chain === 1 ? 'link' : 'finish'; let sum = 0; const pool = [];
  for (const n of kind === 'k' ? FOOT : HAND) {
    const d = STRIKES[n]; let w = d.w * (1 + (d.near - 1) * near) * (1 + (d.far - 1) * far);
    w *= d.role === want ? 2.6 : want === 'lead' && d.role === 'finish' ? 0.18 : want === 'finish' && d.role === 'lead' ? 0.35 : 0.8;
    if (prev && c.chain > 0) w *= d.side === prev.side ? 0.22 : 1.5;   // hips are already loaded for the other side
    if (c.guard && d.guard) w *= d.guard; if (c.low && d.role === 'finish') w *= 1.6;
    const ago = last.lastIndexOf(n), kin = last.length && STRIKES[last[last.length - 1]].anim.replace(/[LR]$/, '') === d.anim.replace(/[LR]$/, ''); if (ago >= 0) w *= 0.12 + 0.12 * (last.length - 1 - ago); if (kin) w *= 0.3;
    if (w > 0.001) { pool.push([n, w]); sum += w; }
  }
  let r = dice() * sum; for (const [n, w] of pool) if ((r -= w) <= 0) return n; return pool[pool.length - 1][0];
}
// s: { approach (m/s toward the target), plant (-1..1 which foot carries the weight), tired 0..1, chain }
export function vary(name, s, dice) {
  const d = STRIKES[name], u = () => dice() * 2 - 1, right = d.side === 'R' ? 1 : -1, tempo = clamp(1 + u() * 0.07 - 0.03 * Math.min(2, s.chain || 0) + 0.12 * (s.tired || 0), 0.86, 1.18);
  const load = clamp(1 + 0.045 * clamp(s.approach || 0, -2, 5) + 0.1 * (s.plant || 0) * right + u() * 0.05 - 0.15 * (s.tired || 0), 0.78, 1.3);
  return { ...d, name, tempo, dur: d.dur * tempo, hit: [d.hit[0] * tempo, d.hit[1] * tempo], cancel: d.cancel * tempo, dmg: d.dmg * load, kb: d.kb * load, power: load,
    style: { hip: 1 + u() * 0.16 + (load - 1) * 0.6, lean: u() * 0.07, dip: u() * 0.03, arm: u() * 0.07, wide: u() * 0.09, head: u() * 0.12 } };
}
