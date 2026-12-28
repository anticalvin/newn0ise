# Independent clearcoat microtexture (opt-in)

A glossy wooden cabinet, hand-painted enamel panel or finished decorative metal can have a fine reflection texture without making its base wood grain, pigment, roughness or base normal look coarse. `coat_micro` adds a **separate** physical clearcoat normal map. This is an authored visual finish, not a paint, strength, manufacturing, or displacement simulation.

```pipe
units("mm")
finish = material("warm lacquer","#8f5935",pattern="wood",color2="#4e291b",
                  scale=240,bump=.012,roughness=.48,coat=.96,coat_rough=.035,
                  grain="x",coat_micro=[84,80],coat_micro_depth=.15,coat_micro_seed=37)
panel = rbox(280,168,18,7,segs=9)|mat(finish)
```

- `coat_micro=[cellsU,cellsV]`: integer counts from 1 to 128 per existing texture repeat (or per localized wear atlas), with at least one >1. Equal counts suggest a fine orange-peel texture; elongated cells suggest directional finishing marks. `grain` retains the existing local projection convention. No additional UV set or change to underlying pattern scale.
- `coat_micro_depth`: required nonnegative amplitude in current scene units. Maximum 1mm **and** 10% of smallest cell pitch, to constrain this to visual surface relief. Explicit 0 preserves the exact existing underlying material and files. Positive depth needs a positive `coat`. `coat_micro_seed`: optional deterministic signed 32-bit integer, default 0.
- On a 240mm repeat the example's cell pitch is approximately 2.857mm U and 3mm V. Use artist judgement; numbers here describe texture-space scales in the fictional model only.
- A positive coat micro layer over an otherwise unpatterned material creates a plain projected base. Actual maps are seeded staggered gradient-noise fields, periodic and differentiable at repeat boundaries. A localized weather atlas clamps the coat-normal map with the other atlas channels.
- You need at least **four baked pixels per largest cell count** on either axis. At [84,80], use a bake of at least 336 pixels (512 is a convenient choice). `build --texture-plan` and `lod-pack --texture-plan` reject an insufficient selected resolution; both count the additional map against their work caps. `textures:false` intentionally omits texture detail. Old defaults remain unchanged.

## Inspect the result

`model inspect` material report has `coat_micro` with exact physical depth/pitch, cell counts, seed, minimum bake size and local UV frame. `model texture-review` reports the new linear RGB clearcoat tangent normal channel, separate from the ordinary base tangent normal, and includes its estimated mip allocation.

`model photo` uses a separate reflected coat vector and analytically faded micro-normal when the cells become too small to resolve. Albedo, base roughness, base metallic, base normal, UV and depth diagnostic channels are not changed by the micro layer on a material already patterned. Judge the actual lit surface under a grazing reflection; the normal-only base diagnostic does not show this independent coat normal by design.

Native Three uses `MeshPhysicalMaterial.clearcoatNormalMap`; native GLB exports the additional map as `KHR_materials_clearcoat.clearcoatNormalTexture`. The new texture is linear, uses the existing material UVs, composes with weather clearcoat coverage/roughness, and travels with independent LOD assets. This does not require a new shader or add triangles. The headless environment-reflection approximation is not numerically identical to a GPU BRDF; nonuniform transformed UV footprint/shading and dominant-projection seams on curved geometry still require visual review. No runtime integration or game performance claim.

## Verification

`tools/model-coat-micro-test.mjs` exercises strict input limits, zero-depth identity, periodic noise/footprint behavior, physical units, actual baked PNG channels and Three map pixels, weather/anisotropy composition, native CPU lit and channel/tile comparisons, texture planning and LOD packing including capacity bounds.

The editable ordinary-art fixture is [Basin lacquer trim](../tools/model-fixtures/basin-lacquer-trim.pipe). It is a small antique cabinet face with brass fittings and a ceramic badge. Comparing the exact same source with and without the three new parameters: 9 parts, 27,276 triangles, all 33 accessor payloads and six prior PNGs unchanged; the 512px bake adds exactly one clearcoat normal map (260,612 total additional GLB bytes with lossless deflate on this asset). Full files were 1,293,404 and 1,554,016 bytes. Measured with Node 24.24.0 and matching source/export runtime. This is a fixture result, not an estimate of browser memory or generalized art quality. The opt-in map increases estimated mip allocation by 1,398,100 RGBA8 bytes at 512px.

Independent compatibility comparison against the preceding phase9 source: 105 legacy GLBs, 66 baked map sets, 48 diagnostic/lit CPU buffers and two LOD/collision GLBs are byte-identical; no newly authored setting silently appears in the old output.
