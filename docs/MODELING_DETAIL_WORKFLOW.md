# High-detail n0ise model workflow

A practical handoff for the MZANZI implementation and art agents. The native Model Script is the editable source of truth; a GLB is the evaluated visual asset. The same operations run in the 3D Model tab and the headless CLI. Do not infer gameplay placement, collision, navigation, moving parts, animation or device performance from a good-looking hero model.

## Author, inspect, vary

1. Start with the meaningful physical silhouette, named subassemblies, appropriate material separation, and a coherent fictional identity. Use real geometry where close-up parallax matters; original vector graphics and layered materials for fine surface detail. Look at the asset from front, profile, rear, and detail cameras. Preserve the original source and publish a versioned variant rather than overwrite it.
2. Use the modeling [function reference](MODELING.md) and [agent guide](MODELING_AGENT.md). For true openings, use `open_grid` or `perforated_panel` with independent opening/backing measurements rather than drawing dark circles. For curved solid decorative branding use `curve_art`; for molded edge trim use `trim_path`; for upholstery use `quilt_panel` and `stitch_line`. Use `surface_normals` only where the original art needs it. These tools describe visual art, not engineering or operational devices.
3. In the Model tab use the Model inspector to select a named part, examine its dimensions/triangle/material report, and render orthographic channel and surface detail at a fixed physical scale. In the CLI, `model inspect` and `model view` provide corresponding reports and images. Pin the original in [Compare recipes](MODEL-COMPARE-RECIPES.md) to examine exact semantic changes and matched before/current/difference views; use matched camera and lighting to compare before/after; a flattering hero image alone is not a geometry check.
4. Expose genuinely useful editable numeric values using [Recipe parameters](MODEL-RECIPE-PARAMETERS.md). `model params` lists the authored controls and `model param-set` creates a new candidate recipe. In the Model tab Apply evaluates the complete recipe before adopting it; Undo restores its old source. The GROUNDLINE fixture shows how a change to five grille controls changes just the two intended meshes, not the rest of the authored asset. Keep good existing defaults exact. Separate [clearcoat micro-normal finish](MODELING_COAT_MICRO.md) can refine the reflected finish without altering the base pigment, roughness or normal maps. [Region polish](MODEL-REGION-POLISH.md) is intended for bounded connected surface cleanup, not global shrinking or smoothing seams away.
5. After macro review, use the [independent texture review](MODELING_TEXTURE_REVIEW.md), then an opt-in [texture plan](MODELING_TEXTURE_PLAN.md). Budget specific maps instead of blanket reducing all textures. Real [kiosk and service van trials](MODEL_TEXTURE_TRIALS.md) found a safe-looking 256px paper-stock candidate but a visibly softer van tray candidate; do not call these VRAM or FPS measurements. For geometry LODs, use [LOD review](MODELING_LOD_REVIEW.md) and the [independent LOD pack](MODELING_LOD_PACK.md), checking silhouette, apertures, support and significant material transitions. Do not render all LODs simultaneously.
6. Verify source/export round trips, indices/finite normals, closed geometry where requested, exact material and UV payloads for unaffected parts, and reasonable named contact/clearance checks. Use actual matched 4K/8K images for close-ups where warranted. Document intended decorative overlap and thin artwork separately from structural geometry or runtime collision.

## Useful hero art in the South Africa asset catalog

All are original static candidates, not automatically placed objects. Find them by ID in `asset-library/south-africa/catalog.json` and the associated pack README. The model sources, verified GLBs and review imagery are bundled; a split pack may contain complementary modules of one asset, not two different vehicles.

| Pack | Reusable high-detail techniques |
|---|---|
| `hero-kleinwerk-city-care-van` | Actual open metal grids, upholstery seams, vehicle macro views |
| `hero-next-stop-rank-info` | Open service hatch, stocked shelf, continuous trim, original fictional signs |
| `hero-groundline-hall-12` | 1,379 genuine decorative apertures; editable recipe variant in phase 9 test fixtures |
| `hero-dorp-run-body-exterior` + `hero-dorp-run-cab-cargo` | Common origin; exact named geometry/material union, original full recipe and full-quality reassembly |

For DORP RUN, load both full-quality complementary GLBs at their common authored origin. Do not double-load either part, rescale only one, or treat the catalog's two GLB outputs as two different vehicles. A matched Blender import checked pixel-identical decoded RGB against the full model at the measured camera. The fully assembled 519,038-triangle source is a hero visual, not directly suitable as mass-spawned traffic. Keep lower-distance alternatives independent, validate collision/streaming in context, and preserve native/project metadata.

## Runtime acceptance is a separate task

Choose a suitable authored place and scale, align to ground and support, verify entrances and walkable approaches for architectural props, use simplified collision shapes where appropriate, and profile actual target devices. Keep game behavior, inventory and save state in existing authoritative systems. Inspect the real rendered object after placement, not just the library thumbnail. A model being merged or exported is never evidence that it is live in the world or interactable.

The separate neutral Motion Study and stock-character ordinary handset measurements are authoring/visual research. Native-scale skin, sleeve and hand fit must remain coherent across different stock characters; numeric overlap reduction alone is not enough if a fingertip visibly floats or intersects a case. No incomplete research pose should replace a working gameplay animation.
