# Mobile optimisation (gate 08) — foundation only

- `src/core/city/simlod.js` — simulation LOD tiers S0 (full physics/ragdoll, 60 Hz, 24 max) to S4 (asleep). Tier from distance with hysteresis, visibility, `forceTier`, priority, and hard per-tier budgets (surplus falls to the next tier); also decides which entities are due this frame at their tier rate.
- `tools/frame-times.mjs` — p50/p95/p99/worst and over-16.7/33.3 ms share from an array of frame times, with a 3-line in-page collector in its header.
- `node tools/simlod-test.mjs` (10 checks, all pass). Assignment of 3000 entities took about 1 ms per call in node on the build machine; that is **not** a phone number.

## Not done
Tiers are not wired into traffic, pedestrians, SOMA or physics; the S3 statistical models and S4 fast-forward on wake do not exist; no render LOD (meshes, impostors, shadows) in this PR. **No p95/p99 frame times were collected on any phone or named device**, and software-GL numbers from CI are not representative, so none are quoted. The target tiers and budgets are starting values, not tuned.

# City frame time: 10 fps to 60 fps (measured on an M2 in headless Chrome, Metal)

`node tools/city-perf.mjs [--settle=12] [--seconds=5] [--street] [--split] [--cpu] [--shot=file.png]` boots the generated city and reports fps, p50/p95, draw calls and where the time goes.

Before: about 10-13 fps, 1250-1450 draw calls, and the fixed 60 Hz step costing ~14 ms so each slow frame ran 3 catch-up steps (a spiral). After: 57-70 fps on the street, p95 about 18 ms, 1000-1500 draw calls.

What changed:
- **Character controller (the big one).** Rapier's `computeColliderMovement` costs 0.3-0.5 ms per actor per step with the city's colliders. Walking pedestrians more than 9 m from the player, and everyone in sim tier 1+, now follow the ground analytically (they keep their collider, so shots still hit). The player, fighters and anyone knocked down keep the full controller.
- **Catch-up cap.** The fixed stepper runs at most 2 steps per frame and 50 ms per frame, so a slow frame drops sim time instead of making the next frame slower.
- **Vehicle sub-steps.** The 2x physics sub-step only runs while a car is awake within 45 m of the player or being driven.
- **Matrix pass.** Three walked ~12,500 nodes every frame. Frozen with `matrixWorldAutoUpdate = false`: the batched city chunks, district roots, the editor's hidden placeholder cars/people/props, far people and far cars (they refresh when shown again). ~2,200 nodes remain.
- **Props start asleep** in the city, so ~250 props do not stay awake for 10 s after load.

Not done: the first few seconds after load are still around 25-45 fps (shader compile, the pixel-ratio governor climbing back), and the first pixel-ratio change causes one ~350 ms hitch. Not measured on a phone. The `urban:` and `surface:` Core smoke tests fail the same way without this change.
