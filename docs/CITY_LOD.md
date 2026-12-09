# Mobile optimisation (gate 08) — foundation only

- `src/core/city/simlod.js` — simulation LOD tiers S0 (full physics/ragdoll, 60 Hz, 24 max) to S4 (asleep). Tier from distance with hysteresis, visibility, `forceTier`, priority, and hard per-tier budgets (surplus falls to the next tier); also decides which entities are due this frame at their tier rate.
- `tools/frame-times.mjs` — p50/p95/p99/worst and over-16.7/33.3 ms share from an array of frame times, with a 3-line in-page collector in its header.
- `node tools/simlod-test.mjs` (10 checks, all pass). Assignment of 3000 entities took about 1 ms per call in node on the build machine; that is **not** a phone number.

## Not done
Tiers are not wired into traffic, pedestrians, SOMA or physics; the S3 statistical models and S4 fast-forward on wake do not exist; no render LOD (meshes, impostors, shadows) in this PR. **No p95/p99 frame times were collected on any phone or named device**, and software-GL numbers from CI are not representative, so none are quoted. The target tiers and budgets are starting values, not tuned.
