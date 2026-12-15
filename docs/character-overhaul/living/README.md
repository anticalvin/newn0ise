# Character • living preview

Open Character and choose Body → Make yourself → Try Sienna. For a personal likeness, load a local reference image and adjust the body and face. Click the image to remove it. The image is excluded from saved looks and exports. Select categories to preserve when using Random. In Hair, choose a living cut or an authored fitted asset. The controls for length, texture, loose strands, wind, clumping, wetness and hairline affect living cuts. In Pose, Living temporarily drives the stance, gaze, blink and breathing. Leave Pose or choose Still to return to your saved pose.

| Front | Three-quarter |
|---|---|
| ![Front](front.png) | ![Three-quarter](angle.png) |
| ![Profile](profile.png) | ![Back](back.png) |
| ![Fitted hair](fitted.png) | ![Narrow viewport](phone.png) |

## Scope and limits

- Character and Lab share the same strand simulation and anatomical stance. Lab retains its own diagnostics and deformation experiments. Living cuts use a fitted approximation at Low and for GLB. Imported Elvaerwyn styles are authored meshes, separate from moving hair.
- The editable v3 file retains the look, credit information and preview settings. V1 and v2 still load. Human Lab has a separate save key. The edit shortcut transfers the current Lab look within the same tab.
- Open in 3D stores a paired GLB and recipe in IndexedDB. The newly imported rig's Pose panel can open its original look in a new tab. This snapshot does not capture later free-rig edits or survive saving/reloading Studio as a native editable rig.
- Full outfits occupy both clothing slots. Choose a fitted shirt or pants to replace a full outfit. The old basic cuts, experimental armour and saved cloth toggle remain accessible. Garments in Studio is Beta. Some combinations can still intersect in extreme poses or body shapes. There is no general layered collision solver.
- The browser tests use local Chrome. A narrow viewport does not certify iOS or physical gamepad behaviour. No measured phone frame-rate claim. Asset checks exercise both bases and validate skin weights and bounds, without certifying every combination.

## Tests

Run `node studio-app/test/serve.cjs 8945`. Set BASE to http://127.0.0.1:8945/ and CHROME_CHANNEL to chrome, then run each of portrait, wardrobe, living-creator and creator-handoff with `node studio-app/test/NAME.cjs`. Set PLAYWRIGHT_MODULE if Playwright is external. Also run tools/hx-test-hair.mjs, tools/hx-test-motor.mjs and tools/hx-test-state.mjs with Node.
