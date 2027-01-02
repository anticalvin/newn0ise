# MZANZI: expanded staged launch art
The first three approved launch captures remain byte-for-byte and ordered first. New scenes use original MZANZI vehicles, fitted character presets, exact packed map tiles and real regional sky/horizon assets. They are art-directed, in-engine stills, not live gameplay or external/generated concept art.

The repeatable native Chromium harness is `tools/mz-expanded-launch-capture-browser.mjs`; run it from the repository root with `CHROME=/path/to/chromium MZ_LAUNCH_OUT=/tmp/mz-cinema node tools/mz-expanded-launch-capture-browser.mjs`. To capture just the vehicles in the Cape/Highveld set, set `MZ_ONLY=strand,illovo MZ_SUBURB=1 MZ_NO_HUMAN=1`. It checks map SHA256 and fitted Human asset Git blob hashes. Character frames use actual fitted and rigged runtime Human templates, not a generic stand-in. Studio lighting, time, camera framing, mild optical depth and film grading are deliberate staging choices, not changes to the world.

The reel remains bounded to 12 local images. It keeps two alternating decoded image elements, pre-existing reduced-motion handling, decode error fallback and the independent actual scene-loading gate. No extra game simulation, geometry or lighting is activated during loading.

The final Durban night image supersedes the earlier direct-lit preview; Core composer studies use the native AO, slight photographic lens softness, restrained grain and warm/cool grade. A later staging-only correction sampled rendered roads at wheel contact for follow-up vehicle studies. Per-shot metadata identifies the capture type and renderer source revision. A final composer pass reports a fullscreen triangle, not the upstream world triangle count.

Native launcher regression passed desktop/mobile fit, still-frame reduced motion, active reel rotation, confirmed loading-gate resolution/rejection and non-MZANZI isolation (Core destination fixture). Full asset-rotation test verifies exact SHA256 against every manifest entry and two decoded layers, not an unbounded slideshow.

Final curated reel: eight 1280x720 JPEGs (the original three plus five new), 1,352,860 total bytes, all decoded/rotated in native Chromium using the two-layer fixture. Five new stages represent actual Cape Town, Johannesburg and Durban; two actor presets appear in three foreground stills. No failed/awkward bakkie or raw composition drafts were shipped.
