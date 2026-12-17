# 3D scene and render pipeline: status and limits

What changed in this round, what was measured, and what is still open.

## Lights
- Types: point, spot, sun, area (rect), ambient (hemisphere). Scene tab, "Scene lights". Drag the dot in the viewport; spots and suns also have an aim diamond.
- Options: colour, strength, warmth (2000 to 10000 K), softness (point and spot) or panel size (area), falloff (point and spot), cone angle and edge softness, shadows on or off.
- Render: the path tracer reads every light in the scene (12 floats per light in `n0-trace`): spot cones, soft radius for soft shadows, extra suns as parallel beams, ambient lifts the sky.
- Limits: area lights are sampled as a soft sphere with a wide cone, not true rectangles, so they have no visible shape in reflections. Ambient adds to the sky colours and is not a separate bounce. Up to 24 lights.

## Render
- Shape (View, 1:1, 4:5, 16:9, 9:16) and Auto-frame, which fits the scene to the picture. Auto-frame keeps the view direction.
- Neon / rim patterns now bake into renders. Surface shader looks bake per corner (see PR 242).
- Measured in Chrome on an 8-core Mac: 12 materials at standard quality (48 passes, 7 threads) 8 to 12 s; the lights test scene 8 to 10 s.

## Walk mode and shots
- On phones the scene takes the whole screen in walk mode; the header and dock no longer sit underneath the controls.
- Shot: lens (18 to 85 mm on a 36 mm sensor), shape frame, blur (f/1.8, f/4, f/8), Take photo. The photo is one render with the exact camera, focus distance read from the centre of the view.

## Not done in this round
- WebGPU compute path: not started. No speed numbers exist for it. The wasm multi-thread path is the only renderer.
- Real texture sampling in the tracer (textures are still averaged per triangle), normal, roughness and metal maps, subsurface for skin, MIS, ACES/AgX tone mapping choice, a better environment than the flat studio gradient.
- Studio stress test with a character, props and a full light rig, and the before/after renders under docs/.
- Not verified: WebKit, a real iPhone, real Metal, 320 px width.
