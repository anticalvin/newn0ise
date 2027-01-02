# Actual n0ise Core renderer showcase

These authored native engine captures are supplied as evidence of the renderer, not illustrations of imagined future features. The JPEGs are visually faithful encodings of captured frames; the matched boards show the exact same camera before and after the applicable source change. No generative image replacement.

- [The Archive](archive.jpg): after frame from the early-web channel pass; [three matched existing channels](early-web-before-after.jpg). Actual FilmKit/WebGL geometry and Paint. Vault geometry, dark readable materials, lamp contrast, stable ordered raster character; distinct from the photographic channel.
- [First Light Reservoir, arrival](first-light-reservoir.jpg) and [water](first-light-water.jpg): after the photographic profile was integrated into shared native rendering. [Matched evidence](reservoir-before-after.jpg). Same geometry and cameras; direct shadows, material-scale detail, calibrated tone curve and reduced bloom preserve luminance separation. At arrival, median luma went from 197.5 to 121.7 and the fraction at or above 220 fell from 26.65% to 1.25%.
- Source context: [shared photographic lighting](../../neural-net/second-reality/SHARED-PHOTOGRAPHIC-LIGHT.md), [practical shadows](../../lighting/PRACTICAL-SHADOWS.md), [material surface path](../../neural-net/MATERIAL-SURFACE-PATH.md), [rendering recipes](../../neural-net/second-reality/CORE-RENDERING-RECIPES.md).

The visual comparison is not a claim of global ray-traced illumination, full photorealism on every device, or universally applicable color grading. Each world retains authored style. The offline [Film path tracer](../../FILM.md) is separate.


## Forest floor · real-time material study

[![A low view of a forest floor showing textured trunks, grass blades, mushrooms, rocks and fallen leaves.](forest-floor-live.jpg)](forest-floor-live.jpg)

| Bark and undergrowth | Autumn canopy |
| --- | --- |
| [![Bark texture and individual grass blades beneath orange and green foliage.](bark-undergrowth-live.jpg)](bark-undergrowth-live.jpg) | [![Layered autumn foliage and birch trunks lit by direct sun.](autumn-canopy-live.jpg)](autumn-canopy-live.jpg) |

New actual WebGL framebuffer captures of [forest-floor-study.json](forest-floor-study.json), assembled from the existing original FilmKit tree, grass, mushroom, leaf-litter, log and rock meshes. The live material baker uses the checked-in n0trace WebAssembly for bark, earth and rock texture response; the native camera-dependent detail update, directional sun, sky, and shared film tone curve are active. This is an **authored, deliberately stylized real-time scene**, not an offline path-traced frame or a mapped MZANZI biome.

### Reproduce

Use the existing Core Film scene import with the JSON above, or run the isolated native browser witness:

```sh
CHROME=/path/to/chromium node tools/forest-floor-showcase-browser.mjs
```

The witness compiles the source scene, applies the live detail update for each exact authored camera, bakes the original material textures, meters exposure through the usual FilmKit function, and captures the actual browser framebuffer as JPEG without image generation or post-editing. Native witnessed 1,020,062 triangles/190 calls (forest floor), 1,037,754/198 (bark/undergrowth), 875,020/222 (canopy); compiled geometry counted 531,090 triangles, 329 copies, 29 meshes and 11 materials. Render stats include live submissions/shadows. All three frames completed with zero GL/console errors and no compiler warnings. These counts are diagnostic, not a frame-rate claim.
