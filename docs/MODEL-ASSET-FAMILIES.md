# Native asset families — editable variants, not copied models

Initial production slice: twelve original recipes derived from the existing native Table, Crate and Window worked examples (source audit at 62e8e13). Keep existing catalogue IDs and old authored scenes untouched. The source is [asset-variants.js](../src/model/asset-variants.js), discovered through the same shared `EXAMPLES` list used in 3D and Core Model panels. No new dependency, archive pack, external art, textures or opaque GLB copies.

| Family | IDs (suffix after `variant_`) | Geometry/material identity |
|---|---|---|
| Tables | cafe_table, communal_table, low_table, work_table | Round, eased, tapered and square supports; furniture-specific dimensions; separate top/base materials. Existing top and four leg names. |
| Crates | produce_crate, warehouse_crate, retail_crate, wide_crate | Actual slat spacing/count, corner posts, solid bottom, varying proportions and separate boards/posts finish, one joined crate part. |
| Windows | cottage_window, workshop_window, stair_window, shop_window | Actual voids cut through the frame; cross, wide upper divisions or stacked horizontal bars; translucent glazing, sill and four stable part names. |

Edit directly in **3D → Model → Examples & model families**. Recipe parameters change dimensions of the entire assembly coherently, not by non-uniformly scaling each mesh. Add to scene explicitly. The source includes family and parent-example attribution; the editable model bundle and native 3D project retain it. GLB exports stable part names and material slots, not editable source. Core Model → Build exposes the same source; `modelscript.examples` lists family/parent IDs, `modelscript.build` makes a reusable model with explicit mesh/bbox/no collision choice.

Preserve separate sources when creating additional asset families. Use known native shapes and registry sources first. Test each variant's default and safe parameter bounds using the same evaluator, validate geometry and materials, assert no warning regression, round-trip the source, compare matched previews, and test the real 3D picker + placement + project restore. A variation is not an inferred gameplay prefab; these are static props. Door/seat/vehicle interaction, collision in actual game hosts, and remote asset synchronization must use the appropriate existing runtime contracts separately. No imported rig or model is modified, and no claim that Mzansi or Neural-Net scenes automatically spawn these models.

Verification commands: `node --test tools/model-test.mjs`, `node tools/model-docs.mjs --check`, `node tools/model-asset-variants-browser.mjs` after generating the real build.
