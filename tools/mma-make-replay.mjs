// Writes the fixed benchmark replay: a scripted "player" (the Hard AI on the player's side) against the Normal rival, seed 21, until the round ends.
//   node tools/mma-make-replay.mjs   -> projects/mma/replay-round1.json
import { createSim } from '../projects/templates/mma/sim.js';
import { pack } from '../projects/templates/mma/replayfile.js';
import fs from 'node:fs';
const seed = 21, s = createSim({ seed, tuning: {} }); s.phase = 'fight'; const pl = s.ai('hard', 31), rv = s.ai('normal', 8), frames = [];
for (let i = 0; i < 7200 && !s.over; i++) { const a = pl(s.a, s.b), b = rv(s.b, s.a); frames.push([a, b]); s.step(a, b); }
// the stored frames are quantised, so the hash is taken from a replay of the stored frames, not of this run
import { unpack } from '../projects/templates/mma/replayfile.js'; import { replay } from '../projects/templates/mma/sim.js';
const doc = pack(frames, { seed, name: 'Round 1: benchmark', note: 'Hard vs Normal, seed 21. Used for the before/after comparison.' }), r = replay(unpack(doc), { seed });
doc.expect = { hash: r.hash, over: r.sim.over, clean: [r.sim.a.stats.clean, r.sim.b.stats.clean], guarded: [r.sim.a.stats.guarded, r.sim.b.stats.guarded], missed: [r.sim.a.stats.missed, r.sim.b.stats.missed] };
fs.writeFileSync('projects/mma/replay-round1.json', JSON.stringify(doc)); console.log('replay-round1.json', doc.ticks, 'ticks', JSON.stringify(doc.expect), fs.statSync('projects/mma/replay-round1.json').size, 'bytes');
