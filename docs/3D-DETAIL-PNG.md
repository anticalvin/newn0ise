# Native detail PNG in 3D

Frame the angle you want (or recall a saved view). In **Export → Native detail**, check the displayed dimensions and press **Detail PNG**. On a narrow layout, open **Export** from the workspace menu.

- **Detail PNG** draws the current camera into a new target, with the scene's lighting, materials and Surface FX. It keeps the current framing and omits the editor guides and Screen FX. For Screen FX use the existing **PNG with look** action.
- The renderer chooses output dimensions before capture. Up to 3,072 px on the long edge on desktop, and up to 2,048 px on touch or devices reporting 4 GB or less of memory. The view shape, graphics limits, and a conservative budget can reduce those sizes. At the device limit, Detail PNG is disabled with an explanation. These are not claims about free GPU memory.
- The still uses the same color path as **PNG original**, with multisampling when the browser and the budget support it. Transmissive materials keep their separate, bounded refraction buffer. This is a true raster render, not a magnified screenshot or offline path tracing; it does not create denser geometry, higher-resolution source textures, or larger shadow maps. The existing 2× action can exceed Detail PNG on an unusually large viewport.
- Nothing is uploaded, and the new still does not resize or change the live view. The one extra render and PNG encoding may take a few seconds. A failure is reported without silently exporting a smaller image.

## Regression

- `node --test tools/detail-png-test.mjs` exercises dimension and allocation limits, a hardware-capped viewport, antialias eligibility, and bottom-up row decoding.
- Serve the built repo at `BASE`; run `BASE=http://127.0.0.1:8791 node studio-app/test/3d-detail-png.cjs` with Chromium installed. Use `DETAIL_DEVICE=phone` for the 390×844 touch fixture, `DETAIL_DEVICE=nogl` for the disabled explanation, and `DETAIL_FAIL=1` for a simulated interrupted readback after the successful download. The browser verifies a real PNG, the actual offscreen draw size, and preserved camera and viewport state.
- To reproduce matched crops from an existing VESPER project, set `DETAIL_PROJECT=/path/to/VESPER-07-Studio.n03d.zip DETAIL_VIEW="Porcelain core" OUT=/path/to/output`. The test opens the native project through the 3D menu. Compare the exported images at the same projection/magnification, not at the same arbitrary crop coordinates.
