# FIELD / 07 — material systems service bay

Optional original Core WebGL study, not a game-level replacement or a shipping new district. It deliberately combines real existing Model texture baking with the shared runtime micro-surface profiles using a fixed, native world scene.

The authored cabinet has rounded chassis, raised vent housing, actual lips, bolt heads, indicator panel, hinges, latch, a curved hose, and guard rail with bolted foot collars. The grate has ten physical bars and open slots. The shared original Core sports-car model and its mechanical geometry are untouched. A small curb, galvanized vertical cladding and original signage anchor the space. The car licence seed is held constant across captures.

The two variants share the same scene geometry, light, camera, shadows and car. Plain uses native constant materials on the new test props. Detailed uses the *existing* Model baker and the new runtime profiles: separated base pigment, substrate roughness / metallic maps, normal relief, chipped paint with separate coat wear and distinct coat-normal texture, anisotropic brushed cabinet panel, crystalline zinc, cast concrete and rubber. Asphalt blends actual baked granite and cracked Model channels only in localized repair pockets, preserving a gritty road rather than a uniformly cracked clay floor. This is normal relief; not a fabricated parallax/displacement claim. The road atlas is a proof texture, not a production streaming texture set; broader tiling seam review is still needed.

Run `CHROME=/path/to/chrome node tools/surface-witness-browser.mjs ./surface-witness-output`. It runs an isolated HTTP page and saves matching browser PNGs plus JSON counters; no game data, server account, CLI or public publishing. It tests actual WebGL materials, not a path-traced concept image.

Measured in Chromium SwiftShader, 1200×800, three camera pairs:
- All six renders: identical 97,958 authored scene triangles and 224 mesh instances, WebGL error 0 / no console errors.
- Overview: 399 draws, average max-channel delta 12.19/255, 55.77% pixels differ by more than five.
- Cabinet detail: 273 draws, 15.66/255, 74.39%.
- Road detail: 262 draws, 13.17/255, 68.45%.
- Both variants: 196 geometries. Plain 7 textures, detailed 28 resident textures (bounded, optional study; do not apply this quantity to every streamed object). Draw counts identical per camera.

The new optional art witness is materially different, unlike merely tinting the existing scene. It does not claim AAA fidelity: roof/sky and terrain context here are deliberately sparse and cabinet brush projection is still an authoring detail candidate. Future game rollout needs measured per-device texture budgets and collision/LOD integration, not mass replacement.
