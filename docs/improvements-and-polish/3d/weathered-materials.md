# Shared procedural PBR surface layers

High-detail scene art needs actual material contrast, not a single diffuse tint. This first tranche extends the same Model Script evaluator used by the 3D workspace and headless model CLI. It does **not** change existing look defaults or add geometry.

## New base looks
| Look | Finish |
|---|---|
| `fleet paint` | Fine metallic flake, separate glossy clearcoat |
| `galvanised steel` | Crystalline zinc mottling with metal roughness and very shallow relief |
| `moulded rubber` | Matte pebbled rubber |
| `embossed vinyl` | Fine embossed grain under soft gloss |

They also appear in discovery via `n0 model looks` and the existing Model Script materials search. Use `look=` to preserve a preset's material relationships while changing the main colour.

## Layered weathering

```pipe
body_finish = material("green painted panels", "#315e49", look="fleet paint", scale=0.48, coat=0.9, coat_rough=0.06, weather="chips", wear=0.28, wear_color="#a0a5a2", wear_seed=26, wear_depth=0.0002)
metal_finish = material("zinc trim", look="galvanised steel")
rubber_finish = material("dusty trim", look="moulded rubber", weather="dust", wear=0.25, wear_color="#776c5d", wear_seed=31)
```

These are ordinary material values and can be passed into `mat()` or `paint()`.

- `weather="chips"`: irregular paint loss reveals substrate colour/metalness and reduces local coat.
- `weather="scuffs"`: directional broken abrasion, less saturated highlights.
- `weather="dust"`: soft irregular matte residue, not baked shadow or black speckles.
- `weather="runoff"`: soft directional staining, default vertical grain on upright surfaces (override with `grain="x|y|z"`).
- `wear=0..1`: artistic intensity, not measured percentage of area. 0 means no weather; 1 means fully worn.
- `wear_color`: sRGB exposed substrate or residue colour.
- `wear_depth`: physical surface depth in scene units, default submillimetre. Use actual geometry for deep gouges, seams, grilles or holes.
- `wear_seed`: signed integer for repeatable variation across authored material values.
- `wear_metallic=0..1` (chips only): underlying substrate, 1 for metal by default; choose 0 for chipped paint over plastic.
- `scale`: base pattern and weather share one tile size. If an ordinary base colour has no pattern, the evaluator supplies a plain tile when weather is enabled.

## Verify, do not guess

```sh
node tools/n0.mjs model build tools/model-fixtures/weathered-surfaces.pipe --textures 512 --out /tmp/weather.glb
node tools/n0.mjs model view tools/model-fixtures/weathered-surfaces.pipe --view front --size 900x530 --out /tmp/weather.png
node --test tools/model-weather-test.mjs
```

Fixture order (top row, then bottom): clean green paint, chipped green paint, scuffed green paint, galvanised steel; dusty rubber, scuffed vinyl, stained concrete, smoked glass. Individual parts support close-up inspection.

The GLB carries PNG colour, metallic/roughness and tangent-space normal maps. Coated weathered materials also carry a packed map shared by `KHR_materials_clearcoat.clearcoatTexture` (red = coat coverage) and `clearcoatRoughnessTexture` (green = absolute roughness); these are linear data maps, not sRGB. The three.js model adapter binds the same baked values and accounts for coat parameters in the map cache. `--textures 0` retains the uniform material fallback without weather textures.

**Scope and limitations:** this is local surface shading, not a simulation of structural damage, age, fluid flow, tyre tread geometry or arbitrary UV unwrapping. Current box projection and tiling remain; larger assemblies should mix a few material variants or seeds to avoid a visibly repetitive finish. Pattern and weather share a repeat and grain direction. Dust on glass can vary the base colour/roughness but does not yet alter transmission itself. Weather masks do not imply measurable physical wear or mechanical properties. Preserve separate physical glass/polymer/steel pieces and actual open geometry whenever their silhouettes or occlusion matter.

The regression tests verify deterministic weather, periodic sampling, monotonic intensity, physical depth conversion, zero-wear equivalence, actual GLB image channels and the real three.js material bindings without requiring WebGL. A successful CPU contact sheet is not proof of identical GPU lighting. Review close-ups under multiple camera angles and check real browser/device rendering before declaring a production-quality look.
