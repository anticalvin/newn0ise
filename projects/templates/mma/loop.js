// The bout -> drive -> home -> rest loop as pure state. It lives inside Core's own game save (app.save, key `mma`), so it rides in save slots and in the
// .n0project package like everything else: no second save format. Every mutation is idempotent where it matters (a payout is claimed by bout id, once).
import { normaliseCamp } from './training.js';

export const PURSE = { win: 350, lose: 120, draw: 200, ko: 100 };   // paid in the game's wallet; "ko" is a bonus on top of a win
export const LOOK = { skin: 0xb98363, hair: 0x15110e, shorts: 0xd9d2c6, top: 0x3b4a58, shoe: 0x0d0d0f };   // same person in the cage and on the street (the top is the warm-up jacket)
export const freshLoop = () => ({ v: 1, day: 1, place: 'venue', look: { ...LOOK }, bouts: {}, payouts: [], car: { owned: 'mma.car.1', x: -86, z: 15, yaw: 1.571, scene: 'town' }, facts: {}, messages: [], seeds: 0, last: null, camp: normaliseCamp() });

export function boutId(day, n) { return 'bout.' + day + '.' + n; }

// state helpers: s is the plain object stored at save key `mma`
export function startBout(s, seed) { s.seeds++; const id = boutId(s.day, Object.keys(s.bouts).filter(k => k.startsWith('bout.' + s.day + '.')).length + 1); s.bouts[id] = { id, day: s.day, seed, result: null, claimed: false }; s.last = id; return id; }
// record the result of a bout. Safe to call twice (a reload replaying the end of the round): the first result sticks.
export function finishBout(s, id, over) {
  const b = s.bouts[id]; if (!b) return { ok: false, msg: 'Unknown bout ' + id }; if (b.result) return { ok: true, repeat: true, bout: b };
  b.result = { winner: over.winner, method: over.method, outcome: over.winner === 'mma.fighter.player' ? 'win' : over.winner === 'draw' ? 'draw' : 'lose' }; return { ok: true, bout: b };
}
export const purseFor = b => b.result ? PURSE[b.result.outcome] + (b.result.outcome === 'win' && b.result.method === 'KO' ? PURSE.ko : 0) : 0;
// grant the payout exactly once. `pay(n)` is the wallet add. The claim is written BEFORE the money moves and the caller commits the save after both,
// so a crash between them can lose a payout (the player re-claims by reopening) but never duplicate it.
export function claimPayout(s, id, pay) {
  const b = s.bouts[id]; if (!b || !b.result) return { ok: false, msg: 'That bout has no result yet.' }; if (b.claimed || s.payouts.includes(id)) return { ok: true, repeat: true, amount: 0, bout: b };
  const n = purseFor(b); b.claimed = true; s.payouts.push(id); pay(n); s.messages.push({ day: s.day, from: 'Marrow Street Hall', text: 'Purse paid: ' + n + '. Good ' + (b.result.outcome === 'win' ? 'win' : 'fight') + '.' }); return { ok: true, amount: n, bout: b };
}
export function choose(s, key, value) { s.facts[key] = value; return value; }
export function rest(s) { s.day++; s.place = 'home'; s.messages.push({ day: s.day, from: 'You', text: 'Slept. Day ' + s.day + '.' }); const m = memoryLine(s); if (m) s.messages.push({ day: s.day, from: 'Marrow Street Hall', text: m }); return s.day; }
// the line that remembers the street occurrence, shown at the venue the next day (and in messages)
export function memoryLine(s) {
  const d = s.facts.delivery; if (!d) return null;
  return d === 'helped' ? 'Hall owner: "That driver you helped came by. Said the van is moving again. Wants you on the next card."' : 'Hall owner: "A delivery van sat dead on Lime Road all night. Somebody should have stopped."';
}
export function normalise(x) { const b = freshLoop(); if (!x || x.v !== 1) return b; return { ...b, ...x, look: { ...b.look, ...(x.look || {}) }, car: { ...b.car, ...(x.car || {}) }, bouts: { ...(x.bouts || {}) }, payouts: [...(x.payouts || [])], facts: { ...(x.facts || {}) }, messages: [...(x.messages || [])].slice(-40), camp: normaliseCamp(x.camp) }; }
