# Reuse original Film stone in mapped harbour rock armour

The reusable FilmKit nature stone shape already generates irregular cut/weathered boulders. The existing mapped MZANZI mole rock armour used a flat, single-colour 36-triangle dodecahedron. Reuse the same original Film stone generator at its bounded 80-triangle subdivision, centred and normalized inside the previous unit-radius placement envelope. The material is the existing MZANZI real-time triplanar rock colour/relief atlas, not a new external asset. The full Film default terrain rock remains 5,120 triangles (or its original higher-detail variant); the new optional helper detail does not change established Film outputs.

All existing mapped rock instance matrices, counts, clearances, quays, deck geometry and collision behavior are unchanged. One shared rock geometry/material, one instanced draw per tile. No new async assets, no extra draw pass. Actual SHA-verified packed tile counts: Cape Town 0_3 = 676, Cape Town 1_3 = 205, Durban -2_5 = 40; +44 triangles/instance (29,744 maximum extra geometry triangles in the tested tile). No new instance placement or map rebuild.

Native WebGL witness uses actual quays, mapped heightfield/decks, existing rock atlas, identical cameras/instance matrices and an explicitly simplified sea/terrain context:
- Cape Town 0_3: total submitted triangles including shadow pass 155,038 → 214,526, draws 10→10. Visible stones gain actual layered colour/relief and irregular shape rather than plain geometric blocks.
- Durban -2_5: 53,922 → 57,442, draws 10→10. This camera has only a few exposed stones; no broad Durban visual-art claim.
- No GL/console errors. Software-rendering timings were variable (Cape median ~1.4→.8ms, Durban .5→.7ms); these do not establish a performance gain or full-world FPS. Exact bounded geometry and unchanged draws are the budget evidence.

Run:
- `node --test tools/mz-harbour-rock-test.mjs tools/quays-test.mjs` (actual packed mole tiles; 7/7 in native fixture)
- `node --test tools/film-test.mjs` (28/28)
- `CHROME=/path/to/chromium node tools/mz-harbour-rock-browser.mjs` (matched native witness, optional ROCK_OUT)

This is a narrow valid original asset reuse, not an autumn forest transplantation, whole-city texture overhaul, or a new dock collision system.
