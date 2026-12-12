# LEVIATHAN

The flagship configuration of CORE's shared open-world runtime. It is the same geo manager, streamer, sim, vehicle, character and UI as South Africa; `src/core/leviathan.js` supplies the district and population settings. See `docs/LEVIATHAN-MATRIX.md` for the technology audit.

## Launch
- Direct: `core.html?start=leviathan`
- In CORE: launcher menu, Examples, **LEVIATHAN**
- WASD walk, Shift sprint, Space jump, F enters the nearest car, M map. Same keys as South Africa and Blank.

## Capability status (slice 2, measured on Apple M2, Chrome in the Claude desktop browser pane, host under heavy load)
| Capability | Status | Evidence |
|---|---|---|
| Boots on the shared runtime in a Salt River / Woodstock spawn | working and tested | page loads, `geo.profile.name === 'LEVIATHAN'`, region `capetown`, 16 tiles streamed, player and car spawn |
| Denser population | working and tested | 931 actors (31 cars, 52 peds near/medium, 848 far) vs 388 in plain South Africa at the same coordinates |
| Frame rate | unverified | 60 FPS with intermittent 23 FPS samples in the pane while the host was loaded; plain South Africa read 60. Not a valid benchmark |
| Peak-challenge panel hidden | working and tested | `ranger.hud` hidden |
| Dense SA district look, interiors, taxis/bakkies, signals, event propagation, spatial audio, activities, handling classes | planned | later slices |

Honest note: slice 2 changes population and entry only. The ground, buildings and materials are still those of South Africa, and the spawn lands in open ground rather than a street. Visual and gameplay upgrades come in the following slices.
