# Lightmap baking without frame-sized stalls
Baseline: exact #762 tree 105fc06d71d452af36e520c7751aa9fe256298d8.

Profiled native CPU stages on nine tracked Cape Town tiles, using the existing mapped roadside lamp generator and deterministic early/late shop inputs at mapped building vertices. Whole-tile lamp-map jobs took 11–75 ms in the first pass, while shop-channel jobs took 2–10 ms. Detailed terrain geometry also showed spikes; it is a separate stateful terrain/LOD/contact transition and is unchanged here.

Lightmap work now cooperates with the existing frame-budgeted predictive tile scheduler. The full 500×500 RGBA texture is still produced from every lamp and every shop; no light radius, geometry, shadow, texture quality, draw count or renderer setting changed. Initial light is published only when all channels are ready. Late shop blue-channel work computes into a private buffer and commits together with exactly one texture-version bump, so the prior road light (red/green) and visible shop channel never go dark or partially upload.

Exact prior-source differential test:
- All 18 initial and late full-texture SHA-256 values match byte for byte across nine tiles (3,162 mapped lamp posts).
- Initial computations skip only mathematical-zero irradiance exponentials. Calls fell from 6,750,000 to 1,235,858 across the fixture, 81.7% fewer.
- In a paired native run, monolithic initial calls measured 12.7–107.6 ms; the new stage ran in 154–274 slices per tile, worst observed individual slice 8.3 ms, per-tile p95 0.07–1.81 ms. Late updates ran in 65 slices, worst 7.2 ms. Shared CPU/JIT/GC noise means these numbers describe the fixture, not a promised real-time bound or GPU frame rate.
- Actual GeoWorld.runJobs native fixture proves existing material binding and physical lamp instance/shadow ownership only appear after complete publishing. The existing optical and stationary light-window regressions remain green.

Run node --test tools/mz-lightmap-performance-test.mjs tools/mz-lamp-stream-test.mjs tools/street-light-glare-test.mjs tools/mz-drive-stream-performance-test.mjs (28 tests). Run node tools/mz-lightmap-performance-bench.mjs for current CPU stage metrics. Full mapped browser/GPU gameplay frame pacing and high-speed/low-speed visual comparison are not claimed here.
