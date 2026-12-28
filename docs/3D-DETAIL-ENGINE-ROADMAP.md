# 3D detail engine: reference-led roadmap

The goal is to make the same editable asset in the 3D page and headless model CLI, inspect everything from silhouette to millimetre-scale detail, and export a standard asset without relying on a particular rendering screenshot. This is a staged upgrade, not a claim that existing art matches a current AAA game.

## The visual target

Calvin's four reference images are private visual benchmarks. They suggest four complementary tests, not objects to copy:

* **Structural depth:** a tall freestanding original sign with separate panel faces, real frame members, joints, edge seams, stains and a low grazing light.
* **Vehicle surfaces:** a South African minibus with continuously curved body sections, separate panels, plausible glass/rubber/paint/metal materials, readable lamp layers, wheels and an editable cabin. A decorative grille or visual mesh divider must have genuine openings and geometry, not bars drawn onto an opaque quad.
* **Soft material:** an original inflatable sports/leisure object with seams and controlled small wrinkles, sitting in a tiled water scene. Distinguish the object geometry, roughness, shadow and reflection; never treat texture alone as deformation.
* **Street richness:** original painted column art, weathered concrete, cable sweeps, parked vehicles, storefront joins and regional prop details under the same lighting. The goal is ordinary lived-in local variety, not copied decals or licensed assets.

## Foundation and integration rules

1. Preserve the single model evaluator used in 3D, Core and Lab and by the headless CLI. New native functions should be discoverable in its function table, generated language reference, help and worked examples. Avoid a second disconnected modeling engine.
2. Make new tools opt-in. Keep original meshes, material defaults, image exports and existing recipes reproducible. Test existing scripts, malformed input, finite geometry, degenerate faces and budgets.
3. Use actual solid or deliberately open geometry with documented topology. Add per-part identity and materials, maintain UVs/normals through edit/export, and distinguish visual thin surfaces from printable solids. Native project and GLB are different promises.
4. Inspect the real mesh in multiple views: full asset, close-up, orthographic or section, part isolation, normals, seams, material channels and scale. A renderer or export fallback is not GPU/WebGL verification. Test the user's 3D entry point where available.
5. Preserve editable sources and standard PBR export. Save before expensive operations; bounded, cancellable deterministic computation should report progress or errors rather than hang on large meshes. Profile CPU/GPU cost before choosing resolution or tessellation limits.
6. Publish small tested checkpoints on latest main. Preserve every newer character, game and Studio change. Verify deployed release separately. Keep game integration distinct from visual assets.

## Development lanes

| Lane | Near-term proof | Next once proven |
|---|---|---|
| Geometry construction | Real holes; variable-section body form; consistent caps, topology, finite normals | Closed curves and loft rails, shell/offset tooling, trimmed panel patches, support components, repeat on surfaces, non-destructive stack |
| Sculpt and mesh editing | Precision focus and brush selection; no through-surface editing on thin material | Local subdivision/remesh preserving UV seams, adaptive brushes, mask/falloff, symmetry, detail-layer and tangent-space baking, editable displacement |
| Material detail | Intentional, opt-in PBR variation retained in exported maps | Separate material masks for paint chips/rust/dirt, tiled texel density, bevel highlight baking, decals with projection/culling, scan-friendly UV islands |
| Headless inspection | Reproducible detail crops, orthographic/material diagnostics, real output | Named shot bookmarks, section planes, automatic closeup inventory, pixel-to-world scale, contact sheets with common exposure, normal/roughness comparison |
| Simulations | Deterministic, bounded deformation for harmless visual props | Cloth wrinkles from pinned seams, drape, pressure-inflated forms, gravity settling, cable sag, wind deformation and baked frames; separate authoring from runtime simulation |
| Asset benchmark | Native minibus taxi and inspectable open metal mesh | Vehicle family with identity and modular parts, facade cable runs, soft household/street props, publish only verified source/art |

## Acceptance, not marketing

For every implementation: baseline main hash; exact source and editable recipe; malformed-input and prior-output regression; geometry report and actual image(s); GLB channel/triangle and material checks; appropriate UI and CLI checks; deterministic release build if browser source changes. Use a full view plus close-up at the same controlled lighting, not a flattering replacement. Bound simulations and memory/time. Keep a backlog of uncovered limits rather than claiming perfect physical realism.

## Follow-on: cinematic first-person asset presentation

The later art benchmark emphasizes high fidelity at the camera, not functional real-world mechanical replication. Build original fictional, nonfunctional visual game props: distinctive exterior silhouettes, decorative engravings and colorways, rounded highlights, clean hand contact, separate decorative accessory pieces, and coherent animation-friendly pivots. Use ordinary neutral instrument panel and viewfinder-inspired display examples to establish a general-purpose code-to-UI artwork system first. Validate authored preview shots, camera motion, character hands and material continuity, with readable interaction states in a game. Keep it visual only: do not reproduce real weapon internals, functional optics/targeting, firearm dimensions or operational reload/mechanical procedures. First-person cinematic motion and a game interaction are a subsequent runtime workstream, not part of the modeling release.
