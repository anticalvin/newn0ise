# Garments (one tee, now draped by a cloth solver)

Garments is a workspace tab in n0ise 3D (Scene tab > Garments). One recipe drives the flat pattern, the fitted skinned mesh on the character rig, the cloth drape, the fabric material and the texture.

![front, draped, typed text](ui/garments/front-draped-text.png)

## What is built

### Pattern and fit (`src/garment.js`)
- **Pattern** (`draftTee`): front, back and two sleeves with stable ids (`tee.front`, `tee.back`, `tee.sleeve.L`, `tee.sleeve.R`), named edges and 10 seam pairs of equal length. Inputs are **finished, laid-flat garment measurements**: chest width, body length, shoulder width, sleeve length. Neckline width and depth, hem width, sleeve opening and armhole depth are adjustments. Four measurements give a starting pattern, not a reconstruction of the original tee.
- **Fit** (`fitTee`): the starting shape. Each panel row is mapped onto a body-aligned section scaled by the garment's own ease; sleeves start as the exact armhole loop of the body panels. A garment smaller than the body is **not shrunk onto it**: it is drawn at the smallest size that stays outside the skin and the panel says so. Slivers (rows within 4 mm of a key row) are no longer generated.

### Cloth (`src/cloth.js`)
A position-based dynamics solver, written for this repo (no dependency).
- **Sewn, not stuck together.** Vertices at a seam are welded into one particle (about 160 per tee), so side seams, shoulder seams and the armhole join are single stitched lines.
- **Rest lengths come from the flat pattern.** Every edge keeps the length it has in the pattern, so the fabric cannot be stretched or shrunk to fit. Where the pattern and the fitted shape disagree a lot (the armhole, where a straight pattern edge becomes an oval hole), the fitted length wins within 0.8 to 1.25 so the solver is not asked for the impossible. The number reported in the panel is stretch against these rest lengths.
- **Gravity, stretch limit, bend, friction, thickness** per fabric. Bend keeps the cut's curvature (a shape memory) rather than flattening toward the pattern. A few hard passes limit stretch to 3% so a shirt hanging from the shoulders is not rubbery. Gravity is scaled to 0.4 g for the same reason; this is a **tuned look, not a calibrated fabric**.
- **Collision** against the character's own body mesh and its trousers: the nearest 8 vertices give a local plane, the cloth is held 4.5 mm plus the fabric thickness above it, and tangential velocity is removed on contact (friction). The plane is an average, so the 4.5 mm margin stops it sitting inside convex shapes.
- **Hung from the shoulders.** The shoulder line (the particles above the shoulder point, 158 of about 4170) is pressed onto the body and held, like a garment on a hanger. Everything else drapes from it.
- **Two phases.** Phase 1 drapes in the character's rest pose. Phase 2 runs when the character is posed: the rest drape is skinned into the pose, drapes again against the *posed* body, and the result is written back to bind space through each vertex's inverse skin matrix. That shows the posed cloth exactly and keeps it following the bones. Changing pose again re-drapes from the rest drape, never from a previous pose.
- **Smoothed skin.** After phase 1 the skin weights are transferred again for where the cloth ended up and averaged with the neighbours (two passes), so a bent joint does not pinch a sleeve.
- **Deterministic.** No randomness. Reopening a project gives the same cloth (mean vertex difference 0.00 mm in the test).
- Time: about 25 to 40 ms a frame in a headless, software-rendered Chromium; 150 frames per phase, shown as the cloth settles. A real device is faster or slower; not measured.

![arms up, draped in that pose](ui/garments/arms-up-draped-print.png)

### Fabric material (`src/fabric.js`)
Eight presets: cotton jersey, heavy cotton, cotton poplin, linen, denim, silk satin, wool knit, fleece. A preset sets **how it drapes** (bend, stretch, friction, thickness) and **how it looks**:
- A **procedural structure** (knit V-stitches, plain weave, slub linen, twill, satin, pile) generated as a tiling height field, turned into a **normal map** and a **cavity map** (dark between threads).
- The structure tiles **in real centimetres on a second UV set** (`uv1` = position in the flat pattern), so it follows the grain of each panel and is not tied to the print atlas resolution. Weave size and relief are sliders.
- `MeshPhysicalMaterial` with **sheen** (cloth fuzz, tinted by the fabric colour), roughness, and anisotropy for satin.
- **Ink finish per print** (matte, soft ink, plastisol): the roughness texture holds the fabric's roughness everywhere and the print's own finish under each print, so a gloss print catches light differently from the cloth around it.
- No textures are downloaded.

![denim, linen, satin, wool](ui/garments/fabrics-denim-linen-satin-wool.png)

### What you can print on it
| | |
|---|---|
| **Works** | PNG, WebP or JPEG, up to 4 MB (downscaled to 1536 px on its longest side). A transparent PNG keeps its transparency. |
| **Works** | **Type directly** (Add text): the words, typeface (sans, serif, mono, heavy, script), weight, italic, alignment, ink colour, letter spacing, line height. The pixels are generated; the file stores the words and the style, so the text stays editable after save and reopen. Capped at 240 characters; markup is only ever drawn as letters. |
| **Works** | Per print: panel, position, size, rotation, flip, opacity, blend (normal, multiply, screen, overlay), ink finish. Drag the selected print on the flat pattern, or use the sliders. |
| **Works** | A print belongs to one panel and is clipped to it (tested: zero pixels change outside the panel), so it cannot reach skin, another panel or another garment. |
| **Not yet** | SVG, PDF, AI: export a PNG first. |
| **Not yet** | One print across the front and a sleeve, or an all-over repeat pattern. |
| **Not yet** | Painting on the 3D shirt, or dragging a print in the 3D view: place it on the flat pattern. |
| **Not yet** | Pulling a Studio design in directly. Export it as a PNG from Studio and add it here. |
| **Not yet** | Printing on an imported garment with UVs; My Materials as fabric; Character Creator "Wear Garment"; posed Studio handoff and Update from 3D. |

### Save and reopen
The recipe (measurements, fabric preset and colour and sliders, drape on/off, prints with their words or pictures) plus the character's body settings and pose are written into `project.json` (`kind:'garm'`). The drape itself is not stored: it is recomputed on open and is the same. Older projects (no preset) open as cotton jersey.

## Not built (do not read this as shipped)
- **No self-collision**: cloth can pass through cloth (a sleeve through the torso in an extreme pose).
- **Not calibrated**: the stiffness numbers and the 0.4 g are tuned by eye against a standing tee, not measured from real fabric. There is no stress or strain view beyond the average stretch number.
- A posed drape is a result for that pose, recomputed when the pose changes. There is no animation or live simulation while the character moves.
- No wind, no tearing, no layering of garments, no pockets, collars, hems or topstitching, no seam allowance.
- In the raised-arm pose a few particles (about 0.3%) end inside the body; the rest are outside. Sleeves of a very loose tee hang from the shoulder as sheets; that is the pattern being wide, not a fit error.
- One garment type (a drop-shoulder tee).
- Real phone not tested; the performance numbers above are for software GL in a headless browser.

## Open source decision (FreeSewing, GarmentCode)
Checked on the npm registry (metadata only, nothing installed or run): `@freesewing/core` 4.10.2 is MIT (229 kB unpacked, depends on bezier-js, core-plugins, hooks and lodash.get); the tee design `@freesewing/teagan` is MIT. It drafts from **body** measurements (neck, chest circumference, ...), not finished-garment dimensions, returns SVG paths, and does not give panel/seam correspondence by id without extra glue, so it would add four packages and an adapter and still need the same 3D fit. For one tee a native, tested draft was smaller and easier to verify. Revisit FreeSewing for more garment types. GarmentCode is a Python stack; it is a reference for pattern and seam data only and is not used. The cloth solver is native position-based dynamics (Müller et al. 2007 is the method); no physics engine was added.

## Tests
- `studio-app/test/garments.cjs`: pattern ids, seams, determinism, clamping; fit on two body presets in a neutral and a raised-arm pose: bounded mesh, no NaN, outside the skin, follows the body.
- `studio-app/test/cloth.cjs` (new): on two bodies, three fabrics: seams welded, no NaN, no particle inside the body or trousers, mean stretch under 8%, no torn edges, only the shoulder line held, hem hangs where a tee does, bit-identical repeat, skin weights sum to 1, finishes in the frame budget.
- `studio-app/test/3d-garments.cjs`: workspace from Scene, measurements, print bound to the front panel (pixel test), shirt not rebuilt when the print changes, fabric change keeps the print, refit, too-small tee flagged, undo/redo, save, reopen in a fresh profile.
- `studio-app/test/3d-garments-cloth.cjs` (new): drape in the Studio, material maps and the weave on `uv1`, presets change look and physics, typed text (panel-bound, editable without re-draping, stored as words, injection, 240-character cap), ink finish in the roughness atlas, PNG next to text, raised-arm re-drape (distance to the posed body), return to neutral, save and reopen (preset, colour, words, same cloth).
