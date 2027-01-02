# MZANZI launch reel: native mapped renderer camera studies

The three supplied 1280x720 JPEGs are frames from the original n0ise WebGL renderer and actual MZANZI map/asset system, not AI art, publisher screenshots, photography, or simulated full-world gameplay. Source main revision 5470882af67e428d063a51933cc97803ee5d73d3; release version 605bdcf397 was verified on the actual public site. Fresh guest full-world startup reached the real MZANZI host and four loading map tiles, but did not complete within the bounded loading attempt, so it is not the source of these frames.

Native fixture loads SHA-authenticated packed Cape Town -2_4 and regional skyline/horizon, exact shared car mesh models, terrain and road meshes, detailed building model, generated street lamps and original city/surface atlases. It uses the real Environment sky/time, reflection environment, near/far sun-shadow placement and FILM tone mapping. Street actors are deliberately staged stock models on real mapped roads in the native renderer, not live NPC simulation. No HUD is rendered. The current game art style is visible; these are not photorealism or full city-density claims.

- Taxi at dusk: real Long Street 134294081 at 17.3 game hour, current Quantum-style minibus, 1,499,815 submitted triangles including shadow, 416 draw calls.
- After hours: real Long Street 62324144 at 21.3 game hour, current Gusheshe saloon and supporting stock cars, 1,552,511 submitted triangles including shadows, 776 calls.
- The city stretches out: aerial Cape Town CBD at 16.8 game hour, near mapped 837 building meshes plus 4,506 separately sampled mapped regional skyline instances, 1,468,559 submitted triangles including shadows, 25 calls. A fourth Johannesburg suburban fixture witness was captured for comparison but omitted: its composition is too close to the tile edge and its frame is not suitable as a launch billboard.

Native WebGL captured all four validation frames with zero GL and browser console errors. `assets/mzanzi/launch/reel.json` records exact selected file hashes, location/time/camera coordinates, dimensions and provenance. JPEG bytes are the original framebuffer data URLs at quality .92, not post-edited. Draw counts are proof of actual rendering, not full gameplay performance.

Reproduce using `CHROME=/path/to/chromium node tools/mz-launch-capture-browser.mjs`; optional `MZ_LAUNCH_OUT` selects capture directory. Requires exact tracked packed map/atlas files. This is a capture fixture only, not a runtime or gameplay modification.
