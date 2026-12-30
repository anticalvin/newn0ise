# AFTER / LINE — a Neural-Net reference asset library

An original modular set for a dense, authored social internet world. The design is warm ceramic, ink, aged brass, green enamel, plum fabric, and quiet indicators: intentionally stylized shapes rather than simulated photo surfaces. The forms are actual meshes with purposeful apertures, trim, lips, curves and layered silhouettes. No protected episode names, visual character design, recordings, models, images or textures have been used.

**This is an art and source package, not a runtime integration.** Existing Neural-Net gameplay, networking, moderation, portal logic, asset index and collision remain unchanged.

## Files

- `glb/AL*.glb`: independent GLB 2.0 models, each named for its use.
- `manifest.json`: exact IDs, metre dimensions, triangles, bytes, material batches, source part counts, collision design notes and example art placement.
- `AFTERLINE-editable.blend`: semantic editable collections, assembly example and cameras. Enable an individual hidden source collection; hide the sample collection to edit a model alone. Original pieces are separate editable objects, exports are grouped by material.
- `generate.py`: the deterministic source factory, actual procedural authored geometry using Blender 4.3.2. It rebuilds the asset library, editable source and renders without internet, CLI or third-party assets.
- `contact-sheet.jpg` / `reverse-sheet.jpg`: individual front/rear inspection. `AFTERLINE-concourse.jpg` / `AFTERLINE-walkthrough.jpg`: art-directed sample composed from the independent assets, with a simple stage added to show context. They are Blender reference renders, not actual gameplay.
- `validation.json`: GLB format, serialized bounds, dimensions and mesh validation.

## Integration

Each model's authored coordinate system is metres. GLB uses right-handed Y-up, with x width, y height, z depth. The Blender source is Z-up. The pivot is the **centred floor footprint**, not the mesh centroid. Front points along Blender -Y / glTF +Z and the signage reads correctly when seen from that direction. Physical dimensions in manifest are measured after procedural normalization and verified directly from GLB position accessors. Do not rescale independently by axes. Material definitions retain authored solid colours, roughness/metalness and quiet emissive indicators; light-emitting surfaces are not actual lamps and need matching capped environment lights if desired.

For placement in n0ise, import one GLB via the existing Core / 3D asset import path and register an asset-library ID, then place models as explicit data in the Neural-Net scene. Existing Neural-Net uses `projects/templates/neural-net/{data,districts,worlds,realms,fromcore}.js`, not a direct GLB import into arbitrary dialogue worlds. Use the documented `.n0world` publication flow for authored worlds only with the owner's authorization. Do not automatically overwrite player data, map ports, save formats, or realm definitions. The sample layout is an art placement recipe, not an `.n0world` document or a public multiplayer map.

For gameplay:
- **AL01** and **AL02**: use left/right pier and top-arch colliders, not a full bounding box across the opening. Reserve central floor route and align a real portal trigger separately; only the decorative front geometry is supplied.
- **AL03, AL22**: simple boundary collision for the separator/guard, not each individual louver/rail; do not assume walkability through them.
- **AL04** canopy: separate columns and seat bounds; keep waiting approach clear; add no overhead collider on a walkable area unless required at avatar height.
- **AL05/06** seating: static approximate base plus real seat interaction, not an automatic seat. Place a sitting pose/support anchor on the upholstery surface and reserve walking room around it.
- **AL07–12, AL18, AL20–21, AL23, AL25**: low-complexity convex hull or one/two bounded primitive colliders and actual art silhouette; use explicit interaction anchors for market, cabinet, or reading functionality.
- **AL13–17, AL19, AL24**: capsule/cylinder or narrow box, plus actual prompt if relevant. The phone, terminal and validator are art shells, not working navigation interfaces.
- Render placement and collision should be tested at standing avatar eye and ground levels, including small bodies. Bake ideal visible collision only where the engine budget permits. Preserve portal destinations, moderation, and existing authoritative interaction state.

The visual sample uses a limited repeating architectural vocabulary, plus real non-box props. Suggested placement: common area or night-market branch first, maintain walkable negative space and meditative zones rather than filling everything with decorations. For distant instance LOD, use one existing material per batch and keep silhouette-critical openings; no auto-reduction of a working arch/rail opening just to hit an arbitrary number.

## Reproduce

```
blender -b -t 6 --python generate.py
python3 clean_glb.py
python3 validate.py
python3 sheets.py
```

All geometry and typography are created by the script; Blender's built-in vector font is used for original signs and converted into geometry. No external asset licence is required. The original package is intended for the user's n0ise project.
