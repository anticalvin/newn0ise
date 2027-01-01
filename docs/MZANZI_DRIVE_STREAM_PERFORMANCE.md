# High-speed map streaming: avoid whole-tile prop hitches

Baseline: exact #759 tree 252561d236455b0c0c2fc8d637274be9b056a2b0. This already contains bounded speed look-ahead, corrected late dressing priority, and single-owner early streamed lamp standards. Do not remove those or reduce graphics/shadows.

Native CPU stage profile on eight exact tracked Cape Town tiles (12,372 road nodes and 14,301 edges) found street-prop placement occasionally takes far longer than the 5–9 ms per-frame construction budget. The original synchronous job builds a road spatial index, then all lamps and park tree positions; measured whole-tile calls were 14–160 ms in an initial run (shared cloud CPU is variable). This makes the scheduler's budget ineffective in that stage. The new incremental road index and street-prop generator yields at a bounded number of road/segment/sample operations, and the actual GeoWorld tile job now consumes it under the existing deadline and predictive tile priority. No partial prop result is registered; the same synchronous streetProps entry remains available. No new allocation of extra props, no missing pole/tree, no lower shadow limit or movement/road/collision change.

The eight sliced tile results match the exact previous algorithm's serialized SHA-256, including every one of 2,952 lamp positions and 1,185 tree positions. They required 43–193 generator slices. One shared-CPU run had worst observed slice 22.8 ms (most slices well below 1–3 ms); this is an improvement to the scheduling granularity, not a real-time guarantee. Clock timing was noisy during concurrent CI/builds.

The player-contact clearance pass also used to resolve actual terrain height for every near pedestrian before even checking horizontal overlap. It now checks for overlap first, retaining the same deck/height filter for candidates. In a 2,000-frame native stress fixture using mapped Cape Town road and terrain data at 42m/s, with up to 900 synthetic actors, the same actor and contact counts were observed, while height queries fell from 10,038 to 530 (94.7% fewer). This is an operation-count improvement, not a claim about rendered FPS.

Checks:
- node --test tools/mz-drive-stream-performance-test.mjs tools/lead-test.mjs tools/mz-road-sign-contact-test.mjs tools/mz-ped-sweep-test.mjs tools/mz-occupied-car-boundary-test.mjs tools/street-contact-test.mjs (34 tests).
- node tools/mz-drive-cpu-bench.mjs runs the eight-tile native stress fixture, timed update/traffic/player/draw submission stages and placement slices; no WebGL or GPU output is involved.
- Full-world browser profiling on actual target GPU and physical high-speed drive remain needed. Other heavy indivisible jobs (e.g. detailed terrain/building generation, lamp lightmaps) could still cause hitches.
