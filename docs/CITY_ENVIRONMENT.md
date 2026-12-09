# Physical environment (gate 06) — foundation only

`src/core/city/envstate.js`: one pure, deterministic store for persistent world changes (doors, windows, tracks, scorch, moved props, wetness) with a hard record budget, per-kind expiry, priority eviction (expired, then lowest priority, then oldest), id-keyed overwrite, radius queries and JSON save/restore. Rain wets uncovered ground per 16 m cell, saturated cells form puddles that outlast wetness; footsteps leave tracks only on wet or soft ground.

Verified in node (`node tools/env-test.mjs`, 13 checks): budget never exceeded, doors/broken windows survive eviction, tracks expire, covered ground stays dry, drying, save/restore, a full 2000-record save is about 178 kB.

**Not done:** nothing is wired to the game. No wetness shader or darkened materials, no water bodies or swimming, no sand/snow deformation, no breakable physics, no wind on vegetation or cloth (wind is stored only), no cross-tile persistence, nothing measured on a phone. Record size (about 90 bytes each) is JSON, not a compact binary format.
