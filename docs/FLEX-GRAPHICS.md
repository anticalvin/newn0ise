# The look of MZANZI, 27 December 2026

Five changes, one pull request each, stacked in this order. Merge from 1 to 5.

| | Pull request | What you see |
|---|---|---|
| 1 | [#570](https://github.com/anticalvin/newn0ise/pull/570) | Clouds with real volume, and the tablecloth over Table Mountain |
| 2 | [#571](https://github.com/anticalvin/newn0ise/pull/571) | Cones of light under street lamps, headlights and tail lights on the traffic |
| 3 | [#572](https://github.com/anticalvin/newn0ise/pull/572) | Interiors with planks, wood grain, plaster, polished floors and sun in the air |
| 4 | [#573](https://github.com/anticalvin/newn0ise/pull/573) | Solar panels, geysers, dishes, chimneys, water tanks, washing lines, weathered flat roofs |
| 5 | [#574](https://github.com/anticalvin/newn0ise/pull/574) | Everybody gets wet in the rain, hair shines, and the sun comes through skin |

## 1. Sky
![The tablecloth at dusk](shots/flex/tablecloth-dusk.jpg)
![The tablecloth over the city](shots/flex/tablecloth-city.jpg)

## 2. Night
![A wet night in Darling Street](shots/flex/night-rain.jpg)

## 3. Rooms
![Sun in a living room](shots/flex/room-sun.jpg)

## 4. Roofs
![Hillbrow](shots/flex/roofs-hillbrow.jpg)
![Sea Point](shots/flex/roofs-seapoint.jpg)

## 5. People
![Soaked in the rain](shots/flex/person-rain.jpg)

## Where it lives
| | File |
|---|---|
| Clouds and tablecloth | `src/core/cloudpass.js`, `projects/templates/open-world/skies.js` |
| Lamp cones and car lights | `projects/templates/open-world/beams.js` |
| Room surfaces, sun shafts | `projects/templates/open-world/roomlight.js`, `sunshaft.js` |
| Roofs | `gear()` and `rooftop()` in `buildings.js`, the flat roof finish in `finish.js` |
| People | `src/core/alive.js` |

## Taking pictures
`node tools/world/look.mjs OUT tablecloth,rainnight,house,tops,soaked` saves pictures of the running game. Add `--cost` to time a frame with the clouds and the beams on and off.
