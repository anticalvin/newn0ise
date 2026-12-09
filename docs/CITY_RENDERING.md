# Production rendering (gate 07) — measurement and one building block only

This PR does **not** change how Core looks. It adds two things the rendering work needs and that were missing:

- `src/core/city/exposure.js` — eye-like exposure adaptation (slow when it gets darker, fast when brighter) driven by scene luminance, plus `sceneLuminance({hour, indoor, overcast})` for an indoor/outdoor and day/night estimate. Not hooked into the renderer yet.
- `tools/frame-stats.mjs` — dependency-free PNG reader and frame statistics: mean/p5/p50/p95 luminance, contrast ratio, clipped shadows/highlights share, mean saturation, and the mean difference between two frames. `node tools/frame-stats.mjs frame.png [reference.png]`.

Verified (`node tools/exposure-test.mjs`, 8 checks): luminance ordering, adaptation direction and speed, limits, PNG decoding on synthetic images, stats and diff on known inputs.

## Not done, and said plainly
No PBR material pass, shadows tuning, GI/probes, volumetrics, post stack, decals or wetness shading. No reference photographs are in the repo, so there is **no photoreal comparison and no claim of it**: `frame-stats` measures a frame against numbers or against a reference the reviewer supplies. Nothing was measured on a phone.
