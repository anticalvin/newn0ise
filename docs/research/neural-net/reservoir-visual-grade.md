# First Light Reservoir: restrained dawn grade

The screenshot audit identified a genuine overexposed scene, not a portal transition. The exact current focused renderer was built from source `b401390699874ac86dc0e143e378a26131e98add`, with native Film/Realms/Paint, 720×480 Chromium SwiftShader, fixed camera eye `[0,1.8,15.5]` looking at `[0,1.2,-12]`. Travel overlay, flash and scan were explicitly reset.

The existing scene specifies sunrise, haze, fog `.028`, pale ceramic, without a local `look.light` value. The core renderer multiplies the sky exposure by local `look.light` and uses `look.fog`, `haze`, and `air` for local fog density, volumetric lamps, and sun shafts. Unmodified First Light pushed its beautiful horizon and two ceramic sails toward white, flattening their silhouettes. The correction uses the already-supported local profile only: `light:.56,haze:.0015,air:.003,fog:.55`. Actual postprocess exposure is `.925` and scene fog density `.01078`. All other visual style fields stay the same, and the scene's `spec` is unchanged.

Matched actual-render comparison:

| Metric | Before | After |
|---|---:|---:|
| Median RGB luminance | 222.9 | 195.2 |
| Pixels luminance >230 | 39.61% | 15.19% |
| Pixels all RGB >235 | 22.21% | 0.49% |
| Film scene triangles | 14,166 | 14,166 |

The brighter horizon remains, while the water edge, bronze trim, benches, sail curvature and cloud shapes become readable. This is a local visual correction, not a global lighting change. Geometry positions, normals, UVs, triangle materials, packed materials and copy transform hash before/after: `3c2e278a7151a154b5b1de85fe5fd9626c4cf9427f66a950998a00e170b06819`, unchanged. 6,974 unique triangles, 18 copies, 7 meshes, 8 materials, unchanged. Sea -0.22, spawn, both seats, and return to Unsent remain unchanged. Unsent's independent `.48` exposure and `.0018` haze remain unchanged.

The archive contains the baseline screenshot. The matched revised rendering is a focused runtime test, not a production deployment screenshot or phone-performance proof. See `tools/neural-net-liminal-test.mjs` for existing reciprocal route, seat/collision, deterministic compile, and new scoped grade regression.
