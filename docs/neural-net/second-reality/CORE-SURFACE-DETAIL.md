# Shared runtime surface detail: first implementation

Source baseline `fdfed4626973bf6579b4fcc32ecdcfc94e0ef0cd`. A bounded material upgrade, not a new renderer or a change to character meshes.

* **Blank/Core**: existing dry and wet pavement material gets aggregate colour, material roughness variation and independent derivative-relief normal perturbation. Wet reflection logic and editor grid remain intact. Texture coordinates are absolute world metres.
* **Core vehicle and MZANZI**: existing shared car paint receives optical metallic micrograin and normal variation in body-local coordinates, underneath its preexisting physical dielectric clearcoat. MZANZI street-reflection/dust shader still composes on top; existing clearcoat normal maps remain intact. This is filtered micrograin, not individual ray-traced metallic flakes or dynamic reflection geometry.
* **MZANZI vegetation**: shared bounded, tinted thin-leaf backlight helper replaces the existing additive approximation. Wind, atlas cutouts, near/far foliage, geometry and shade masks are unchanged. This is approximate transmission, not full volumetric subsurface scattering.
* **Neural-Net**: explicit Night Market Film opt-in, only opaque non-emissive brushed metal with no authored albedo/normal override. Its existing Rust-baked base colour, normal and ORM maps remain. The new sampler-free microstructure supplements those. Other realms and native PS2 material/paint styles are intentionally untouched.

The three material profiles attach to supported Three standard materials, preserve existing onBeforeCompile and cache key, and are idempotent. No new textures, uniforms, render targets, geometry or draws. Fragment noise is deterministic, and screen-footprint filtering suppresses near-subpixel slopes. The existing low quality setting skips the enhancement at material creation; already-built materials adopt it on next rebuild. No equivalent claim for Core's separate Rust/WGSL backend, which keeps original materials. No parallax occlusion or mesh displacement. World-space projection transitions are footprint-filtered; no UV requirement for original procedural bodies.

## Evidence and limitations

Actual Three r187 WebGL/SwiftShader 960×640 captures matching geometry, camera, lighting and environment show:
- Dry pavement: maximum-channel average absolute change 2.87/255, 33.29% pixels exceed 3/255; close asphalt is more granular, not a different road mesh.
- Car whole: 0.43/255 mean absolute difference; close crop 0.61/255, 5.11% pixels exceed 3/255. MZANZI material composition 0.60/255, 4.44% exceed 3. This deliberately leaves the paint identity and coherent reflection unchanged rather than injecting fake glitter.
- Exact focused render counts (baseline/new): ground 1 call/2 triangles/3 textures; whole car 120/5,666/4; close car 103/5,404/4; MZANZI finish 103/5,404/6. WebGL error 0; no console/GLSL errors. Focused source entrypoint capture, not full gameplay.
- Actual Night Market build with the rebuilt Film kit, Rapier + Paint, 720×480: 4 brushed materials enabled. 1,308,180 compiled triangles and 29 placed AFTER/LINE models/125,812 native triangles unchanged. Two matched cameras changed only 251 and 1,457 pixels (max channel differences 32 and 24) of 345,600 pixels each; no console errors. This is a very localized metal finish refinement, deliberately not a global change to the painted world. Dedicated material macro view remains the better way to judge microfinish.

`node --test tools/surface-detail-test.mjs tools/model-coat-micro-test.mjs tools/car-tilt-test.mjs`: 19/19. Covers explicit profile selection, cache composition, idempotence, clone reattach, original transparent/basic materials, original wet and grid paths, low fallback, existing physical coat and MZANZI reflection hooks, foliage alpha/geometry/wind, Film opt-in and authored map protection, plus existing independent coat-map and car grounding regressions.

Next: profile on a physical phone/desktop GPU and evaluate a proper bounded displacement/parallax prototype with separate authored height data, broad material LOD, true environment probes and shadow-aware thin transmission. No device FPS improvement claimed. Separate lane must own post processing and actual dynamic lighting.
