# MZANZI cloud clarity under the performance governor
Baseline: `2fddb832` (Jan 1, 2027). The governor introduced by `c3eda328` shrank the entire render target, while the streamed look independently set cloud scale to 3 on the cheaper full-composer tiers. The nine-tap cloud reconstruction blur then spread over more display pixels before the final edge-directed upscale. A half-size world at 640×400 therefore raymarched clouds at 107×67, approximately 1/6 of display dimensions. The low-device optical dome also used a relatively large (±.34 of a layer) high-frequency angular jitter; its sparse seven layers showed visible stipple. Those are concrete contributors to the reported painterly clouds.

## Change

- The photographic cloud pass now derives effective cloud resolution and reconstruction footprint from the **actual drawing buffer**, not just the world buffer. Keep at least 1/4 of each display dimension (before integer rounding), cap to the existing requested quality and never exceed the unshed half-size reference. The filter footprint is bounded at 1.8 display pixels per offset axis rather than expanding with reduced quality.
- Preserve legacy target/filter exactly, and only apply the revised policy while photographic volume is active. The full-size normal cloud path remains exactly as before. Cheaper-device lean dome retains seven layers but narrows angular phase jitter to ±.08 of a layer. Existing 3D noise, density, weather, cloud ground shadow, moon/sun positions, Cape tablecloth, depth occlusion, tone mapper, geographic color grade and sky exposure are not changed.
- More marched pixels than the old extreme adaptive volume tier are intentional; **no** higher-than-unshed cloud target and no added shader passes, noise textures or integration steps. Lean tiers still bypass the expensive volume. Hardware frame-time impact is not established; monitor governor behavior in actual mapped play.

## Native comparison
`tools/mz-cloud-quality-browser.mjs` is a same-camera Chromium WebGL fixture using the real Environment, Skies (Cape Town and Johannesburg), regional grade, composer, CloudPass, and depth-tested foreground blocker. It is **not a full streamed city screenshot**. Run at 640×400:

    CHROME=/path/to/chromium node tools/mz-cloud-quality-browser.mjs

Use `--baseline` on the pre-change source to collect matching reference images. The test records all frames including size, representative color, occluder RGB, clip fraction, sky-only luma mismatch and errors. With the same fixture on baseline and candidate:

| Measure | Baseline | Candidate |
| --- | ---: | ---: |
| Full-size volume target | 320×200 | 320×200 |
| Adaptive half-world volume target | 107×67 | 160×100 |
| Adaptive sky mean absolute luma error vs native reference (0–255) | 2.2339 | 0.4069 |
| Lean sky adjacent-pixel absolute luma variation | 0.9596 | 0.7575 |
| Full-size reference hash | 2041484926 | 2041484926 |
| Legacy hash | 2133410673 | 2133410673 |

Full-resolution and legacy sky hashes matched in the same software-rendered fixture. The adaptive cloud image reproduced identically when stationary. Day/twilight/night, clear night, Johannesburg day, lean fallback and near-silhouette occlusion rendered with no WebGL errors; the adaptive occluder RGB exactly matched the full-size test's [50,69,87]. The deliberate geometry/filter change is not a claim of physical-GPU performance or photographic parity.

Focused Node suite:

    node --test tools/{cloud-quality-test,core-atmosphere-state-test,atmosphere-profile-test,governor-test,daylight-test}.mjs

27 tests passed, including actual CloudPass target and filter sizes, all governor rungs, exact legacy/full settings, day/night optical state and water-holder restoration.
