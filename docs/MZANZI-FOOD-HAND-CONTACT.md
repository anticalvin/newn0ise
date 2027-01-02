# Ordinary hand contact and food presentation

The previous unarmed MakeHuman fist compounded the existing bind curvature with about 210° of added curl, drawing distal skin through the palm. The unarmed-only pose now bounds the four finger chains and brings the thumb in with opposition. Weapon grip/support/trigger targets and the existing flat-object grip are unchanged. This is a calibrated animation correction, not a universal hand collision solver.

Native actual Sienna and Jules (143 hash-verified assets), independently testing both left and right hands, with the original unarmed curl applied to the same fitted skin:
- Sienna, each hand: 398/499 distal samples projected >2mm behind the fitted palm surface before, 2 after; worst 28.39→2.99mm.
- Jules, each hand: 398/499→2; worst 33.77→3.42mm.
The metric uses actual skinned Body vertices and palm-dominant triangles, and is a conservative projection rather than a watertight volume intersection. The remaining two samples are disclosed. Diagnostic close-ups show native deformed hand geometry cropped from the original mesh, with recomputed diagnostic normals rather than full-body game rendering.

Previously the food was located using forearm direction + actor yaw, and an interior camera could detach it into view space. The new ordinary-food path reads the actual fitted wrist palm frame (Basic fallback uses its real end joint), supports shape-dependent contact and upright dishes, and keeps existing inventory/consumption. Food has a separate low rest pose, raises for the existing bite/drink, and returns low. The hidden-body path hides the prop rather than moving it out of the hand. Wrist supination for a dish blends in/out, only in ordinary food mode. No other carried object's action is changed.

Native real Sienna/Jules food fixture calls Daily.pose/late, uses actual food meshes, and tests Cold drink, Gatsby, Naartjie, Milk tart, Bobotie and rice. Can/roll/fruit rest wrist ~.897–.921m vs 1.295–1.297m previously; low dish support ~1.05m vs 1.291–1.293m. Bite reaches 1.44–1.52m and returns within 6mm. Actual palm normal ray intercept 9.6–27.25mm; grip transform remains exactly attached. Dish palm normal points up. Native WebGL captures and measurement harnesses are available, not a full-world browser playthrough.

Run:
- `node --test tools/mz-food-hand-test.mjs tools/goods-test.mjs tools/soma-arm-clearance-test.mjs tools/soma-walk-test.mjs`
- `CHROME=/path/to/chromium node tools/mz-human-fist-browser.mjs`
- `CHROME=/path/to/chromium node tools/mz-human-food-browser.mjs`

The browser fixtures use exact tracked fitted assets and write diagnostic screenshots to HAND_OUT (default /tmp/mz-hand-study).
