# MZANZI: Round Club
Original fictional sporting competition and training, building on the existing
Gyms / body / Brawl / Core actor system. No new combat engine, licensed music,
real-world training claims, or recreation of another game.

## Player path

Find a gym via the phone or map. Stations show painted practice labels. Existing
J/click timing, alternate keys and pad controls remain. Bag, pull-ups, treadmill
and coached pads now report streak, grade and personal-best accuracy. The body
record retains number of sets and per-station bests. Numeric values migrate
through the original body cleaner. The existing exercise energy, strength,
wind, food, payout and character shape rules still apply.

Talk to the trainer and select the existing ladder opponent. The same 120
active seconds now run across three 40-second rounds, with short corner breaks.
The round HUD shows health, the player's explicitly fictional energy meter,
round, opponent's animation state and rolling scorecard. Each committed
in-game action spends energy; time and the breaks replenish it. Breaks disable
sport inputs and stop the opponent's animation/intent, not world timing.
Health is carried across rounds, and knockout can finish at any active point.
A final scorecard decision breaks ties using remaining health/hit count, as
before. Existing fees, rank, quest 'bout' event, purse and settlement guard
are retained; the ring doesn't increment street kill statistics.

The world keeps its existing ring geometry and fall-only Cage. The ordinary
on-foot action path still selects its usual targets everywhere outside the
gym. All sports changes are gated by an actual fight/training record.

## Evidence

- `node --test tools/gym-sport-test.mjs tools/body-test.mjs`: 13 focused tests,
  including all three rounds, no duplicate points, invalid time handling,
  energy recovery, scoring, old saves, existing food/shape/ladder behavior.
- `CHROME=/path/to/chromium node tools/gym-sport-browser.mjs`: native source
  modules and 3D gym fixture with actual DOM, keyboard and trainer click,
  12 perfect reps, persistent 100% best, exact cost; real unarmed input budget,
  unrelated target exclusion, first-round 10–9 card, inactive corner input,
  round-two knockout with no street kill counter, and exactly one payout.
  Fixture uses a small deterministic world/actor host; not an entire
  mapped-region walk or physical animation benchmark.
- Actual mapped gym route remains in `tools/core-smoke-world.mjs`.
  Do not claim full-map, hardware/controller/touch test, AI improvements,
  voice, or standalone export without separate evidence.
