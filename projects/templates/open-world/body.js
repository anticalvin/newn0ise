// Your body and the fight ladder, as plain numbers: what training, food, running and rest do to you. Pure functions, no DOM and no three (tools/body-test.mjs).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* muscle, wind and fat run 0 to 100; energy is what you have left to train with today; food is how full you are */
export const fresh = () => ({ muscle: 20, wind: 20, fat: 22, energy: 100, food: 80, wins: 0, losses: 0, rank: 0, sets: 0, bestBag: 0, bestBar: 0, bestMill: 0, bestPads: 0 });
export function clean(b) { const o = fresh(); if (b && typeof b === 'object') for (const k in o) if (Number.isFinite(b[k])) o[k] = clamp(b[k], 0, k === 'wins' || k === 'losses' || k === 'sets' ? 1e6 : k === 'rank' ? LADDER.length : 100); o.rank = Math.floor(o.rank); return o; }
export const RECORD = Object.freeze({ bag:'bestBag', bar:'bestBar', mill:'bestMill', pads:'bestPads' });
export const WORK = {
  bag: { name: 'Heavy bag', does: 'Punching power', reps: 12, cost: 14, muscle: 1.6, wind: .8, fat: .5 },
  bar: { name: 'Pull-ups', does: 'Muscle', reps: 10, cost: 18, muscle: 2.8, wind: .2, fat: .4 },
  mill: { name: 'Treadmill', does: 'Stamina, and it burns fat', reps: 20, cost: 16, muscle: .1, wind: 2.6, fat: 1.8 },
  pads: { name: 'Hold the pads', does: 'Paid work', reps: 20, cost: 8, muscle: .3, wind: .7, fat: .4 },
};
/* training somebody: the pads game. Each punch comes from one side; the right pad, in time, is worth a point */
export const CAUGHT = .42;
export const beat = (n, lvl = 0) => Math.max(.72, 1.3 - n * .018 - lvl * .05);
/* side: the key you pressed, want: where it comes from, left: seconds until it lands */
export const catchPad = (side, want, left) => side !== want || left > CAUGHT || left < -.12 ? 0 : left < .2 ? 1 : .7;
export const padPay = (score, lvl = 0) => Math.round((60 + score * 160 + lvl * 25) / 5) * 5;
/* the fighter you train has a match after every fourth good set: likelier to win the better you trained them, and you get a cut */
export const card4 = (sets, avg, r, lvl) => sets % 4 ? null : { won: r < .3 + avg * .5, cut: 250 + lvl * 110 };
/* a finished set. score 0 to 1 is how well it was done. The stronger you are, the slower it goes. Returns what changed, or null when you are too tired. */
export function train(b, kind, score) {
  const w = WORK[kind]; if (!w || b.energy < w.cost) return null; const s = clamp(score, 0, 1), was = { ...b }; b.energy -= w.cost; b.muscle = clamp(b.muscle + w.muscle * s * (1.15 - b.muscle / 110), 0, 100); b.wind = clamp(b.wind + w.wind * s * (1.15 - b.wind / 110), 0, 100); b.fat = clamp(b.fat - w.fat * s, 4, 100);
  const key=RECORD[kind], old=b[key]||0, best=Math.round(s*100); b.sets=Math.min(1e6,(b.sets||0)+1); b[key]=Math.max(old,best);
  return { muscle: b.muscle - was.muscle, wind: b.wind - was.wind, fat: b.fat - was.fat };
}
/* food gives energy back; what you do not have room for turns to weight */
export function eat(b, health, drink = false) { const e = health * (drink ? .25 : .6), room = 100 - b.energy, spare = Math.max(0, e - room); b.energy = Math.min(100, b.energy + e); b.food = Math.min(100, b.food + health * (drink ? .5 : 1.5)); b.fat = clamp(b.fat + spare * .11 + health * .01, 4, 100); return b; }
/* seconds of running on the street */
export function run(b, s) { b.fat = clamp(b.fat - s * .006, 4, 100); b.wind = clamp(b.wind + s * .0025 * (1 - b.wind / 100), 0, 100); }
/* hours of the game's clock: energy comes back, unused muscle slowly goes */
export function pass(b, h, asleep = false) { b.food = Math.max(0, b.food - h * (asleep ? 2.2 : 4.4)); b.energy = Math.min(100, b.energy + h * (asleep ? 16 : 5) * (b.food < 12 ? .3 : 1)); b.muscle = Math.max(Math.min(b.muscle, 12), b.muscle - h * .012); }
/* health a second: a fed body mends once it has been left alone for a while; an empty one slowly fails, but hunger alone never kills you. share is health left, 0 to 1 */
export const mend = (b, share, quiet) => b.food <= 0 ? (share > .3 ? -.25 : 0) : quiet > 9 && share < 1 && b.food > 30 ? .5 + b.food * .012 : 0;
/* 0 fine, 1 peckish, 2 hungry, 3 starving */
export const hunger = b => b.food > 30 ? 0 : b.food > 12 ? 1 : b.food > 0 ? 2 : 3;
/* what it means in the street */
export const power = b => .92 + b.muscle * .0075 + Math.min(b.fat, 60) * .0008;
export const health = b => Math.round(108 + b.muscle * .45 + b.wind * .25 + b.fat * .12);
export const speed = b => clamp(.985 + b.wind * .0009 - Math.max(0, b.fat - 30) * .0022 - Math.max(0, 12 - (b.food ?? 80)) * .008, .8, 1.075);
/* the builder's own 0 to 1 shapes */
export const shape = b => ({ muscle: +clamp(.3 + b.muscle * .0068, 0, 1).toFixed(2), weight: +clamp(.3 + b.fat * .0115 + b.muscle * .001, 0, 1).toFixed(2) });
export const word = b => (b.fat > 62 ? 'Heavy' : b.fat > 40 ? 'Solid' : b.fat < 14 ? 'Lean' : 'Average') + (b.muscle > 70 ? ', very strong' : b.muscle > 42 ? ', strong' : '');

/* the ladder: made-up fighters, each harder than the last */
export const LADDER = [
  { name: 'Kettle', line: 'Boils fast. Cools faster.', hp: 70, power: .65, skill: .22, fee: 50, purse: 300 },
  { name: 'Padkos', line: 'Brings snacks to weigh-ins.', hp: 88, power: .8, skill: .32, fee: 80, purse: 500 },
  { name: 'Two Tone', line: 'Left hand says hello, right hand says goodbye.', hp: 100, power: .95, skill: .42, fee: 120, purse: 800 },
  { name: 'The Plumber', line: 'Works the body. Always finds the leak.', hp: 118, power: 1.05, skill: .5, fee: 180, purse: 1200 },
  { name: 'Fynbos', line: 'Small, dry, and catches fire.', hp: 126, power: 1.15, skill: .62, fee: 250, purse: 1800 },
  { name: 'Moonbag', line: 'Nobody has seen what is in it.', hp: 145, power: 1.3, skill: .7, fee: 350, purse: 2600 },
  { name: 'Stormberg', line: 'You hear it before you see it.', hp: 170, power: 1.45, skill: .78, fee: 500, purse: 4000 },
  { name: 'Oom Granite', line: 'Forty years, no losses, bad knees.', hp: 200, power: 1.6, skill: .88, fee: 800, purse: 7500 },
];
/* who you can fight now: the next one up, and the last one you beat again for less */
export function card(b) { const l = [], n = LADDER[b.rank], p = LADDER[Math.min(b.rank, LADDER.length) - 1]; if (n) l.push({ ...n, i: b.rank }); if (p) l.push({ ...p, i: Math.min(b.rank, LADDER.length) - 1, again: true, purse: Math.round(p.purse * .4 / 10) * 10 }); return l; }
/* time is up: whoever has the larger share of their health left. A draw goes to the one who landed more. */
export const judge = (me, them, landed, taken) => Math.abs(me - them) > .02 ? me > them : landed > taken;
export function settle(b, f, won) { b.energy = Math.max(0, b.energy - 20); if (!won) { b.losses++; return 0; } b.wins++; if (!f.again && f.i === b.rank) b.rank++; b.muscle = clamp(b.muscle + .8, 0, 100); b.wind = clamp(b.wind + .8, 0, 100); return f.purse; }

/* one press on the timing bar: the mark runs there and back once every `period` seconds. 1 dead centre, .6 inside the band, 0 outside. */
export const mark = (t, period) => { const u = t / period % 1; return u < .5 ? u * 2 : 2 - u * 2; };
export function press(at, zone, half) { const d = Math.abs(at - zone); return d < half * .35 ? 1 : d < half ? .6 : 0; }
/* the treadmill: left and right in turn, and at the belt's pace. Same foot twice counts for nothing. */
export function stride(last, foot, gap, want) { if (last === foot) return 0; const e = Math.abs(gap - want) / want; return e < .22 ? 1 : e < .5 ? .6 : .15; }
