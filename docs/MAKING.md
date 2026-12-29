# Sculpt, Time, Breed and behaviour brushes

Four ways to make things that behave. Each runs in the browser, keeps your files on your device, and ends in something you can open, print or send.

| Page | What it does |
| --- | --- |
| [Sculpt](../sculpt.html) | A hum becomes a solid that rings when you tap it. Two words or pictures become one object with two shadows. A word stands on Table Mountain |
| [Time](../time.html) | A clip is a block of moments. Draw a line across it, paint it, tilt it or ring it, and every part of the picture comes from another moment. Everything that moved can also be stacked into one solid |
| [Breed](../breed.html) | Cross two things that have nothing in common: a word, picture, sound, living file or mountain. Nine children: living pieces, solids, and drawings that behave |
| [Living, Brushes](../living.html?rule=brushes) | A stroke lays down a rule, not a colour. Strokes stay objects, and react where they meet |

## Where two brushes meet

| Pair | What happens |
| --- | --- |
| Grow and Burn | Fire runs through the growth, leaves ash, and it comes back |
| Melt and Crack | The melt fills the cracks with light |
| Grow and Crack | Growth comes up through the cracks |
| Flock and Grow | The flock carries seeds away and plants them |
| Flock and Burn | The flock flees the heat |
| Flock and Magnet | The flock circles |
| Melt and Magnet | The drips bend |
| Rot and Grow | The rot eats a path, and growth closes it |
| Rot and Melt | The melt washes the rot out |
| Listen and Grow, Listen and Burn | Ripples speed up growth and feed the flames |

## How it is kept honest

- Children are made from genes (a shape, a height, a voice, colours, a rule), never from their parents' pixels. A recipe makes the same child again. Children keep the ids of both parents.
- A child that is blank, frozen, flickering or slow is replaced before you see it settle.
- `brushes` is a new living rule. The seven released rules are untouched and their test hashes have not moved.
- Living pictures on the Board change each other through their own logs, so each can still be replayed to the same state. Their progress is kept on this device; the board file keeps the picture as it was added.
- A shadow sculpture is carved so both shadows read the right way round on the two walls of a corner. Lamp from the front for the first, from the side for the second.

## Working, approximated, planned

| | |
| --- | --- |
| Working | Everything in the first table, GLB and STL export, Open in 3D, the family tree on the Board, living pictures as film textures |
| Approximated | On phones Time holds a clip at up to 400 pixels on its long side (560 on a computer), 240 moments and 20 seconds, and exports at twice that size. A moving solid finds what moved by comparing with a still background, so the camera must stay still. A living texture in a film is one moment of the life, not a moving one |
| Planned | Your own brush written as a formula. Re-reading full-size frames for export. Studio, Lab and 3D projects as parents without saving a picture first. Live weather and location |
| Not tested | A real phone, Safari, a real microphone, and a real print |

## Files

`src/make/` (pages and genes), `src/living/rules/brushes.js`, `src/living/flat.js`, `src/board/alive.js`, `assets/place/capetown.json` (made by `tools/place-pack.mjs`). Tests: `npm run test:make`.

Roads © OpenStreetMap contributors, under the ODbL. The credit is written into the names of exported models and must stay with them.
