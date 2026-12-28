# Directional PBR finish: brushed metal and satin details

Ordinary roughness produces a circular specular lobe, even when a brushed texture is visible. Directional finish adds an anisotropic reflection to existing mat()/material() surfaces. It does not increase texture contrast, imitate painted highlights, or add geometry. Use it on cabinet hardware, decorative metal strips, stainless counters, satin fabrics and sculptural props; do not apply it to everything shiny.

~~~pipe
trim = superquad(.42,.64,.10, segs=90) | mat("satin finish", "#b3b7bb", look="brushed steel", grain="y", roughness=.28, anisotropy=.68, anisotropy_angle=0)
~~~

- **anisotropy**: 0–1. Zero (or omitted) is the exact legacy path. Start around .3–.7, reserving values above .8 for visibly elongated highlights. This is material anisotropy, not the texture sampler's anisotropic filtering.
- **anisotropy_angle**: -360 to 360 degrees, normalized to an equivalent 180-degree axis. 0 runs along local projected texture U, 90 along V. This is the highlight direction, normally perpendicular to the microgrooves (e.g. brushed has lines along local V, so angle 0).
- **grain="x"|"y"|"z"** uses the existing part-local box projection to orient the texture/tangent frame. The default uses the long-axis heuristic. With no pattern, the model still receives projected tangents, but no unnecessary texture images are baked. Existing roughness, metallic, base colour, clearcoat and bump maps stay independent.
- material() accepts the same options; paint an appropriate face/trim rather than blanket-applying a finish across unrelated pieces.

The GLB uses optional KHR_materials_anisotropy with real strength and rotation and explicit normalized tangent+handedness attributes. Textureless GLBs still include the tangent frame; a consumer that does not support anisotropy can use the underlying ordinary material. The original UV convention and encoded normal maps remain unchanged, while native Three and imported glTF receive the same explicit tangent frame. Existing parts with no directional material do not receive new attributes or extensions. CPU photography uses the local geometry's tangent split, a directional GGX distribution and a simple bent studio reflection approximation. Its lighting and tone mapping differ from native Three, so the pixels are not expected to match the browser exactly.

## Reproducible inspection

~~~bash
node tools/n0.mjs model build tools/model-fixtures/anisotropic-trim.pipe --out trim.glb
node tools/n0.mjs model view tools/model-fixtures/anisotropic-trim.pipe --view hero --az 10 --el 7 --size 1320x620 --out trim-hero.png
node tools/n0.mjs model inspect tools/model-fixtures/anisotropic-trim.pipe --json
node --test tools/model-anisotropy-test.mjs
~~~

Three cabinet-panel swatches share geometry and base texture; left is isotropic, center has directional reflections stretched across grain, right deliberately rotates that axis 90 degrees as a controlled diagnostic. The center/right orientation comparison is visible under oblique lighting. Render normal, roughness, metallic and albedo channels to verify that anisotropy isn't a darkening or roughness hack. The inspection report exposes strength, angle and local projection; patternless directional UV is visible in UV mode.

## Scope and limitations

This is scalar direction and strength, not a direction texture, curved cylindrical UV unwrap, microscratch manufacturing simulator, automatic curvature wear or polar-space radial brushing. Box projection charts can show seams where a complex curved surface crosses a dominant face; isolate parts or paint selected charts for art-directed trim. The CPU samples its existing approximate per-pixel footprint, not hardware mip/PMREM sampling; its normal/detail and reflection models are intentionally inexpensive. Standard rotated instances use their local tangent and UV; exact visual handedness through mirrored/nonuniformly scaled geometry depends on the consuming renderer's transform implementation (local UV mirror tested, real-device specular parity not asserted). Flattened LOD orientation is not certified. Geometry, roughness, colour, wear atlases, and texture data are independent of this opt-in lobe.

References: [Khronos ratified extension](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_anisotropy) (tangent-frame requirement and directional distribution), [Three MeshPhysicalMaterial](https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial.anisotropy) (native property).
