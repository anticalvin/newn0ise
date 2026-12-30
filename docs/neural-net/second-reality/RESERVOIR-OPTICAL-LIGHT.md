# First Light Reservoir: photographic light hierarchy

Source baseline: `324efa0dd2a961be442d7f53e0e73155363cf9a1`. Original dream-space design and routes retained. Visual study: [JIP, Empty swimming pool at Kuntatalo, Helsinki (2026), CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Empty_swimming_pool_at_Kuntatalo.jpg), already credited in the local visual atlas. It is an **interior** photograph with darker wood ceiling/wall planes, defined rectangular light sources, pale tiled pool reflecting local warm highlights and readable dark areas. We apply this light hierarchy, not reproduce the photograph or turn the open-air Reservoir into the depicted interior. No reference pixels are used in runtime materials.

## Cause and response

* `liminal.js`: the previous sunrise sky yielded bright warm sails, broad horizon fog and ocean-coded water, with cream deck material mixing with the haze. Replace sea scatter with calmer pool-type material, satin ceramic tiles with independent grout/roughness and matte mineral sails. The light source is a low directional dawn, not a global grade trick: sky elevation 7.5°, heading 118°, partly clouded, low turbidity; four real warm physically falling-off Film lamps, powered separately from subdued lantern emission.
* `realms.js`: existing Film HDR environment and sun remain actual lighting. Reservoir alone specifies reduced environment reflection intensity and post bounce/lamp weights. Reduced local fog and volumetric air avoid piling scattering on the existing sky. Defaults unchanged elsewhere; Unsent/source geometry remains byte-identical.
* `paint.js`: optical style is explicit, no water-view sway, brush or ink, low bloom (.12), full continuous colour. This is not a screen filter; it allows actual Film PBR lighting and material maps to remain readable. Existing deep and photographic styles unchanged.
* Identical geometry: 14,166 authored triangles, 6,974 unique, 18 copies, seven meshes, SHA-256 of compiled positions/normals and copy transforms `f59033f31966bd1bf0d3d2c65029c86df36fcf01fa595dd5ad3328167f8c0ad7` before and after. Four lights, 12 materials versus eight. No new geometry, network roles, account data, traversal, bounds, anchor/seat coordinates, water height, IDs, or changes to Sulphur. There is no claim of planar-mirror perfection or path-traced/global-illumination equivalence.

## Matched runtime proof

720×480 Chromium SwiftShader via existing Realms -> FilmKit -> Paint renderer, PCF shadows enabled, exact matched 65° camera, same post stack and settled frame. The launch fixture is a real engine camera, not a full interactive client/playthrough. Measured display-space luma `Y=.2126R+.7152G+.0722B`, 8-bit channels, same dimensions. Y≥220 is near-highlight coverage, **not exact clipping**. Baseline had zero exact near-white RGB≥245 pixels despite flattened tonal contrast. Photo reference thumbnail median 98.1 and p10 45.8, but it has fundamentally different architecture and framing; do not optimize numerically to match it.

| View | median before→after | p10 before→after | Y≥220 before→after | Y≤15 after |
|---|---|---|---|---|
| Arrival | 197.5→121.7 | 152.4→67.2 | 26.650%→1.249% | 0.262% |
| Water | 187.2→114.9 | 78.0→39.7 | 24.796%→0.004% | 0.600% |
| Seat-side | 189.2→143.2 | 84.2→43.3 | 20.029%→1.274% | 0.147% |

Actual comparison shows a clear separation between soft lit floor, readable long cast shadows, dark unlit sail face, cool water with constrained practical reflections, and sky behind. Texture on the deck is legible; bare ocean horizon is still intentionally surreal. Water reflection remains the existing real-time environment/screen approximation, not ray-traced reflection or photoreal equivalence. No browser console errors in any of six captured views. Software renderer evidence does not certify physical mobile hardware frame rate. No mobile claim.

Regression: existing Dream Field and Interline flow tests, continuous route probes/72 ring samples, local seats and reciprocal links. Updated previous grade assertion to enforce the new localized parameters and geometry hashes. Run `node --test tools/neural-net-liminal-test.mjs`.
