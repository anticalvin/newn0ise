# Living files

A living file is a picture that behaves. Open `living.html`, type a word or choose a picture, and it comes alive in that shape. Touch it, cut it, breed it, close the page, and it goes on when you come back.

## What you can do

| Part | What it does |
| --- | --- |
| **Shape** | A word, a cut-out, or a photo with a plain background. The shape is stored cell by cell, so it is the same on a device without the font |
| **Life** | Seven kinds: Coral, Folds, Slime, Vines, Swarm, Flock, Cracks. Changing one makes a new life from birth |
| **Look** | Eight sets of colours and four surfaces. This never changes the life itself |
| **Senses** | Touch, sound, tilt and time of day. Each has its own switch, and nothing leaves the device |
| **Family** | Nine children of two parents. Tap one to keep it, hold two to cross them. Lives you replace go to a shelf in this browser |
| **Take** | A `.n0live` file, a single web page, a picture with the life inside, a film from birth to now, or a core sample: every moment stacked into one solid as GLB or STL |

## How it works

`state = f(genome, log, tick)`. The genome is what it is: seed, kind, settings and shape. The log is everything that happened to it: `[tick, kind, a, b]` in whole numbers. The same genome and log give the same state, bit for bit, in Node and in Chrome. **Take → Live it again** replays the whole past and compares.

- `src/living/core.js` steps, logs, hashes, replays and restores. `rules/` has one file per kind of life.
- `body.js` makes shapes, `skin.js` draws them on the GPU, `player.js` keeps one alive in a canvas, `senses.js` writes to the log.
- `file.js` packs and opens files. `solid.js` stacks a life into a mesh. `breed.js` crosses two recipes, never their pixels.

## Rules for changing it

1. `step()` uses only `+ - * /` and `sqrt`. No `Math.random`, clock, `sin` or GPU value may reach the state. A test reads the source to check.
2. Runtime 1 is released. `tools/living-trial.mjs` holds the hash of one life of each kind. If a hash changes, old files change: add a new rule or a new runtime instead.
3. Anything from outside enters through the log.

## The file

`.n0live` is a ZIP: `life.json` (genome, log, look, senses, family), `state.bin` (the exact state), `memories.bin` (up to 64 small pictures of its past) and a thumbnail. Fields and files this version does not know are kept. A damaged state is grown again from birth. A file whose genome was altered is refused.

While it is away it lives one moment for every second, up to 6,000, and catches up when it is opened.

## Honest limits

- A picture with a life inside keeps it only while the file is untouched. Most chat and social apps rewrite pictures and remove it. Send the `.n0live` file or the page instead.
- The film replays a young life exactly. Past 14,000 moments it blends between memories.
- Nothing stops someone copying a file. The id says which life it is, not who owns it.
- Tested in Chrome on a Mac at phone size, not on a real phone. Sound and tilt have not been tried on a device.

Earlier work this stands on: Gray and Scott (reaction and diffusion), Jonathan McCabe (Turing patterns at many sizes), Jeff Jones (slime mould), Adam Runions and others (space colonisation), Jeffrey Ventrella (Clusters), Craig Reynolds (Boids) and Jared Tarbell (Substrate). The code here is our own.

Tests: `npm run test:living`.
