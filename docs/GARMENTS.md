# Garments (first slice: one tee)

Garments is a workspace tab in n0ise 3D (Scene tab > Garments). One recipe drives the flat pattern, the fitted skinned mesh on the character rig, and the texture.

## What is built
- **Pattern** (`src/garment.js`, `draftTee`): front, back and two sleeves with stable ids (`tee.front`, `tee.back`, `tee.sleeve.L`, `tee.sleeve.R`), named edges and 10 seam pairs of equal length. Inputs are **finished, laid-flat garment measurements**: chest width, body length, shoulder width, sleeve length. Neckline width and depth, hem width, sleeve opening and armhole depth are adjustments. Four measurements give a starting pattern, not a reconstruction of the original tee. Drop-shoulder construction (straight armhole edge, sleeve rectangle-trapezoid).
- **Fit** (`fitTee`): the garment is a separate mesh, not the body surface offset. Each panel row is mapped onto a body-aligned section (measured from the character's torso vertices, arms excluded) scaled by the garment's own ease: chest ease comes from the chest measurement against the body's chest perimeter, shoulder ease from the shoulder width. Sleeves start as the exact armhole loop of the body panels and morph to the sleeve opening along the arm path. Skin weights are the body's own, transferred from the 4 nearest body vertices. A garment smaller than the body is **not shrunk onto it**: it is drawn at the smallest size that stays outside the skin (3% ease) and the panel says so.
- **Prints**: `{piece, x, y, w, rot, opacity, blend, flip, asset}` in the panel's own centimetres, clipped to the panel outline when the atlas is drawn, so they cannot reach skin, another panel or another garment. The PNG and transform stay editable; baking is the explicit "Export texture". Blends: normal, multiply, screen, overlay.
- **Save**: the recipe (measurements, fabric, prints, pictures as data URLs, at most 4 MB each, PNG/WebP/JPEG, remote pictures rejected) plus the character's body settings and pose are written into `project.json` (`kind:'garm'`). Reopening needs only the project file and the shipped `assets/human/` character.
- **Undo**: the recipe is part of the scene snapshot; one edit is one undo step.

## Not built yet (do not read this as shipped)
- No cloth solver: folds are not simulated; there is no drape, stretch, stiffness, gravity, or stress view.
- One garment type. No sewn-panel simulation. Fit is geometric and checked numerically (no penetration of more than 2 cm in the tested poses; not a physical result).
- Imported-garment printing, My Materials reuse for fabric, Character Creator "Wear Garment", and the posed Studio handoff with Update from 3D are later batches.
- The fabric is a colour and roughness; maps come with the My Materials batch.
- Real phone not tested.

## Open source decision (FreeSewing, GarmentCode)
Checked on the npm registry (metadata only, nothing installed or run): `@freesewing/core` 4.10.2 is MIT (229 kB unpacked, depends on bezier-js, core-plugins, hooks and lodash.get); the tee design `@freesewing/teagan` is MIT. It drafts from **body** measurements (neck, chest circumference, ...), not finished-garment dimensions, returns SVG paths, and does not give panel/seam correspondence by id without extra glue, so it would add four packages and an adapter and still need the same 3D fit. For one tee a native, tested draft was smaller and easier to verify. Revisit FreeSewing for more garment types. GarmentCode is a Python stack; it is a reference for pattern and seam data only and is not used.

## Tests
- `studio-app/test/garments.cjs`: pattern ids, seams, determinism, clamping; fit on two body presets in a neutral and a raised-arm pose: bounded mesh, no NaN, outside the skin, follows the body.
- `studio-app/test/3d-garments.cjs`: workspace from Scene, measurements, print bound to the front panel (pixel test: no change outside it), shirt not rebuilt when the print changes, fabric change keeps the print, refit keeps garment measurements, too-small tee flagged, undo/redo, save, reopen in a fresh profile.
