# Production rendering (gate 07) — measurement and one building block only

This PR does **not** change how Core looks. It adds two things the rendering work needs and that were missing:

- `src/core/city/exposure.js` — eye-like exposure adaptation (slow when it gets darker, fast when brighter) driven by scene luminance, plus `sceneLuminance({hour, indoor, overcast})` for an indoor/outdoor and day/night estimate. Not hooked into the renderer yet.
- `tools/frame-stats.mjs` — dependency-free PNG reader and frame statistics: mean/p5/p50/p95 luminance, contrast ratio, clipped shadows/highlights share, mean saturation, and the mean difference between two frames. `node tools/frame-stats.mjs frame.png [reference.png]`.

Verified (`node tools/exposure-test.mjs`, 8 checks): luminance ordering, adaptation direction and speed, limits, PNG decoding on synthetic images, stats and diff on known inputs.

## Not done, and said plainly
No PBR material pass, shadows tuning, GI/probes, volumetrics, post stack, decals or wetness shading. No reference photographs are in the repo, so there is **no photoreal comparison and no claim of it**: `frame-stats` measures a frame against numbers or against a reference the reviewer supplies. Nothing was measured on a phone.

## Staying smooth and sharp

- **One picture size, one governor.** The canvas stays at screen sharpness. Only the size the world is drawn at inside changes (`src/core/governor.js`, `RUNGS`), and `src/core/upscale.js` brings it back up. The governor first asks what the brake is: a slow graphics card gets fewer pixels, then fewer passes; a slow processor gets less work (`perf` 0 to 3) and keeps its picture. A step that buys nothing is taken back.
- **Stills come from the game's own passes** (`app.picture()`), so a screenshot and the game look the same.
- **Never build a shader in the middle of a frame.** `warm.js` builds them for the target they will be drawn into, and waits for them. `steadylights.js` keeps the number of lights constant, because three.js rebuilds every lit material when it changes: add and hide lights freely, it fills the gap. Lights that give a pixel nothing are skipped.
- **Load ahead of the car.** `open-world/lead.js` looks up to 15 s along the way you are going. Long work is a generator with a `yield` every few ms (`rasterizeSteps`, `tileJobs`, `boilSteps`, the skin bake).
- **Measure it:** `node tools/drive-bench.mjs --seconds=12` drives the N2 and prints frame times, late shaders and how far off things first appear. `--cpu=3` slows the processor, `--hour=21` is night, `--spikes` names what held up a frame, `--passes` counts draws. Compare two builds back to back on a quiet machine.
