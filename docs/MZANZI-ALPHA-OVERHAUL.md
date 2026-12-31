# MZANZI: New Year overhaul

What changed, where it lives and what is not done. Tests: `node --test tools/mzanzi-overhaul-test.mjs`.

| System | Files (`projects/templates/open-world/`) | Status |
|---|---|---|
| Supermarkets: every grocery place gets a door and a walk-in shop with stocked aisles, tills, shoppers, basket, paying, shoplifting, robbery | `grocerplan.js` (pure), `grocer.js`, hooks in `indoors.js`, `insides.js`, `places.js`, `manager.js` | Working. 970 of 1,065 grocery places in the city data get a door; the rest have no usable wall |
| Speckled, see-through-looking windows near and far | `skyline.js`, `buildings.js`, `finish.js`: per-building seeds are `flat` varyings now | Working. Never pass a hash seed through an interpolated varying |
| Invisible walls | `buildings.js` `unseen()` and `ghost`: nothing collides before it is drawn, or if it is never drawn or hangs overhead. Close squares appear at once instead of dithering in | Working |
| Landmark surfaces | `builtsurface.js`: world-space plaster, brick, concrete, metal and glazing for flat-coloured models (`cape.js`, `landmarks.js`, `icons.js`) | Working |
| Cape Town Station | `stationhall.js`, `cape.js`: walk-through concourse, forecourt, steps, collision | Working. Collision now covers every static model in `cape.js` |
| Precincts | `precincts.js`: 22 famous streets dressed on their real pavements; no derelict buildings there | Working. Dressing is generic by type, not surveyed street furniture |
| People | `minds.js`, `folk.js`: job, age, traits, four needs, thoughts, friendship kept in the save | Working. Needs drive thoughts and who stops to talk, not full daily errands |
| Hot calls | `hotcalls.js`: ten phone jobs, streaks up to six | Working as `quests.js` data; balance not playtested |
| Loading hitches | `mergeparts.js`, 45 buildings a step instead of 220 | Worst step 326 ms to 158 ms on a 2-core software renderer |
| Far ground | `horizon.js`, `skyline.js` | Working |

Checked in a software-rendered browser only: no real GPU frame rate has been measured. The December 31 playtest list (N1 merges, highway barriers, Rahima Moosa Street, houses on railways) is not addressed here.
