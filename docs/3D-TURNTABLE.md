# Export a turntable in 3D

1. Open your editable scene. Orbit or recall a saved view to choose the starting angle. The spin circles the current orbit focus, not the last object selected.
2. Open **Export → Turntable**. Keep **Current view** or pick **Portrait (9:16)**, **Square (1:1)** or **Wide (16:9)**. These formats fit the visible meshes across the whole turn, preserving the starting viewing direction rather than cropping its sides. Choose the long edge, length and frame rate, then **Export spin**. Your existing camera and selection stay in place.
3. Save the resulting **WebM**. The desktop download starts automatically; **Save spin video** remains available. On touch devices, tap that link yourself. The last angle sits one frame short of 360° so the loop does not hold at its seam.

This is a silent, geometric turntable: scene lighting, materials, physical glass and Surface FX are included. The current pose is held still. Editor guides, screen-space Looks, sound and playing simulations are not included. **Record live** remains a separate real-time option for them (the 3D live recorder captures the viewport, not an audio mix).

The long edge is 640, 1280 or 1920 native pixels (640 or 1280 on touch devices); the other dimension follows the framing format (the viewport aspect ratio for Current view). Phone drawer displacement is not part of the shot. Timing is independent of render speed: a 4-second, 24-fps export contains 96 angles even on a slow GPU. No upload or service is needed. Cancel discards an incomplete take. Browsers need WebGL 2 and either a VP8 WebCodecs encoder or a native lossy WebP encoder.

### Reproduce

Run `node --test tools/turntable-video-test.mjs`. With a local static server and Playwright, run `BASE=http://127.0.0.1:8791 node studio-app/test/3d-turntable.cjs`; set `SPIN_PHONE=1 SPIN_WEBP=1` for the touch path and fallback encoder. For the final Fern Vault project, set `SPIN_PROJECT` to its editable ZIP and `SPIN_VIEW='Open vault'`. The browser test clicks the real controls, cancels once, then downloads and decodes the complete clip. It also compares the editor camera, selection and object transforms before and after.
