# Modeling for agents: the short guide

[Studio texture packs, Core scene assembly and path-traced MP4](studio-stage/README.md) · `node tools/n0.mjs studio help` · `node tools/n0.mjs model core-assets bench --json`

[Path-traced stills, braided geometry and live Studio compositing](LIVE_AND_TRACE.md)

Write a script, build it, look at it, fix what it tells you. No browser, no GPU, no human UI needed. Same language everywhere (reference: [MODELING.md](MODELING.md), gallery: [model-gallery/index.html](model-gallery/index.html)).

## The loop (do this)

```
node tools/model.mjs new lamp.pipe --from desk_lamp      # or start from nothing: new lamp.pipe
node tools/model.mjs build lamp.pipe --out lamp.glb      # errors, checks, file
node tools/model.mjs view lamp.pipe --out look.png       # a lit picture with materials: LOOK at it
node tools/model.mjs review lamp.pipe                    # what still looks unfinished, and the line that fixes it
```
1. Write the real sizes first, as names. Block out the big shapes and `view` before adding detail.
2. Read the errors: each has `line:col`, the source line with a caret, `expected`, and often `fix:`. Exit 0 = clean, 1 = script error, 2 = findings with `--strict`.
3. Look closer: `view --focus seat,leg_1 --zoom 2`, `--section x=0` (cut it open), `--only` / `--hide`, `--mode clay|parts|normal|wire`, `--labels`, `--az 40 --el 15`, `--view hero,front,right,top`.
4. `measure lamp.pipe seat back` gives sizes and the gap or overlap between two parts. `inspect lamp.pipe --json` identifies named parts, topology and physical texture density. Compare revisions with `diff old.pipe new.pipe --details --json` ([semantic diff](MODELING_DIFF.md)); it detects changes even when triangle counts stay constant. `watch` redraws on every save.
5. Find things: `fn round`, `looks wood`, `patterns`, `examples`, `guide` (the whole language on one page), `tools --json` (everything, for a program).
6. For games: `build x.pipe --out x.glb --lods 0.5,0.2 --collision --textures 512`. First run [LOD review](MODELING_LOD_REVIEW.md), e.g. `lod-review x.pipe --lods 0.5,0.2 --json`, to check actual triangle budgets, openings, silhouette and material boundaries. Automatically reduced grids can lose clean openings even if topology remains valid; authored lower-density variants may work better. Exported LOD nodes still require an authored runtime selection policy. Use [independent LOD packs](MODELING_LOD_PACK.md), e.g. `lod-pack x.pipe --lods .5,.2 --out new-pack`, when separately addressable render levels and collision candidates are needed. For final GLB asset memory and material density, use [texture review](MODELING_TEXTURE_REVIEW.md), e.g. `texture-review x.glb --sizes 128,256,512 --json`; this measures actual payload and estimates mip allocation, not measured device residency. After visual review, use the opt-in [per-material texture plan](MODELING_TEXTURE_PLAN.md) to retain fine detail selectively; unplanned exports remain unchanged.

For detail approval, use `view --target x,y,z --span 0.05 --ortho` for a fixed macro (scene units), diagnostic albedo/roughness/metal/UV/depth views, and real [named multi-shot audits](MODELING_SHOTS.md) with `shots model.pipe plan.json --out new-folder --json`. Save the locked camera plan and compare exact source output after edits. The 3D editor supports temporary named-layer search/inspection independent of authored visibility. In the Model panel, Inspect result provides exact per-part metrics and a fixed-scale diagnostic macro before placing the object. [Compare recipes](MODEL-COMPARE-RECIPES.md) pins an ephemeral native baseline and flips matched physical-scale before/current/difference views using the same headless semantic diff. Advanced opt-in recipes: [balanced lofts](MODEL-BALANCED-LOFT.md), [stitched geometry](MODEL_STITCH_LINE.md), [quilted padding](MODEL_QUILT_PANEL.md), [connected surface normals](MODEL-SURFACE-NORMALS.md), [localized weathering](improvements-and-polish/3d/localized-weather-atlas.md), [directional anisotropy](improvements-and-polish/3d/directional-anisotropy.md), [precision raised lettering](MODEL-PRECISION-LETTERING.md), [variable-section trim paths](MODEL-TRIM-PATH.md), and [true perforated decorative panels](MODEL-PERFORATED-PANEL.md). For deterministic neutral prop animation authoring, see the standalone [study tool](NEUTRAL_PROP_STUDY.md) and its [optional browser bench](NEUTRAL_STUDY_BROWSER.md).

The same options exist on the MCP tool `n0ise_model_3d` (`views`, `focus`, `only`, `hide`, `section`, `mode`, `labels`, `zoom`, `az`, `el`, `lods`, `collision`); it also returns `review` and `parts`. The older flags (`--render sheet.png --svg part.svg --report --all`) still work.

From code: `import { check, model } from './src/model/agent.js'`; `check(script)` returns `{ ok, clean, errors, findings, summary, report, sheet:{png}, svg }` (everything in one call); `model(script)` returns `{ ok, meshes:[{name, positions, indices, bbox}], materials, report, errors }`. In a page console: `N0Model.check(...)`, `N0Model.place(script, {name})`. In Core: `n0.exec({cmd:'modelscript.build', id, script, place:[x,z]})`. Deterministic: same script, same bytes.

## Cheat sheet (token-cheap)

```
# units: metres, Y up. one statement per line; a line starting with | continues the line above
name = expr                       # named solids that nothing else uses become parts; _name hides
box(w,h,d) cyl(r,h) cone(r,h) sphere(r) torus(R,r) plane(w,d)
rect circle ngon star rrect gear poly(points)      # 2D profiles
profile | extrude(h)   loft(h, p1, p2)   revolve([[r,y],...])   circle(r) | sweep(path(p1,p2,..., bend=0.2))
a | cut(b)  cut(tool, at=[(x,z),...])  union(a,b)  intersect(a,b)  join(a,b)  # join = one part, overlap allowed
a | bevel(0.02, top_rim)  shell(0.05, open=top)  solidify(0.05)  mirror("x")  pattern_linear(n,(dx,dy,dz))  pattern_radial(n)
a | move(x,y,z) rot(x,y,z) scale(s) center() ground()  on(base, top|bottom|left|right|front|back, dx,dy,dz)  align("y","min",0)
selectors: top bottom sides front back left right up down all | sharp vertical horizontal top_rim bottom_rim rim   (join with +)
shape | mat("name","#rrggbb",metallic,roughness)   # paints a shape
m = material("name","#rrggbb",metallic,roughness)   # a reusable material, used as shape | paint(top, m)
# detail (new)
fn leg(i, h = 0.5) = box(0.1, h, 0.1) | move(i, 0, 0)     # user functions: one expression, defaults, recursion up to 40 deep
legs = join(map(range(4), leg))                         # map(list, f), len, lerp, rand(seed), noise(x,y,z), linspace(a,b,n)
a | subdivide(2)  refine(0.05)  displace(0.02, 6, seed)  twist(30)  taper(0.5)  bend(20)   # smooth surfaces, organic forms
a | extrude_face(top, 0.1)  inset(top, 0.05, depth=0.02)          # face ops: pull out, or recess a panel
spline([[x,y],...], 8)  revolve(profile, 64, smooth=6)  profile | sweep(path(...))        # round things without facets
a | scatter(40, seed=1)  grid(4, 3, dx, dz)  along(12, path(p1, p2))                      # many copies, joined, deterministic
rbox(w,h,d,r) capsule superquad tube wedge spring thread knurl text3d("NAME",size,depth) svg_solid("M…Z",size,depth)
a | blend(b, 0.05)  blend_cut  blend_all(r, a, b, …)  blob([[x,y,z,r],…], blend)  hull(a, b)       # organic joins and limbs
surface(f)  terrain(f)  implicit(f)  a | deform(f)      # shapes from formulas: fn f(u, v) = [x, y, z]
a | offset(d) remesh(d) relax() simplify(0.4) wire(r)   scatter_on(ground, tuft, 80)
a | mat("walnut")   mat("seat", "#224466", look="leather")   mat("wall", "#ddd", pattern="brick", scale=0.9, bump=0.008)
if(w > 1, a, b)   < > <= >= == !=   and or not          # and block functions: fn name(a) … last line is the answer … end
mesh("name")                                            # a mesh brought in from a p5 sketch or a bundle file (see below)
```

## p5 sketches, the second way in

The same CLI takes a p5 3D sketch (a `.js` / `.p5` file, `--p5`, or anything that defines `setup()` / `draw()`). It runs headlessly in a small p5 subset (`box sphere cylinder cone torus ellipsoid plane`, transforms, `beginShape/vertex/endShape`, `buildGeometry`, `p5.Vector`, seeded `random` and `noise`), records the geometry, and builds it like a script.

```
node tools/model.mjs sketch.js --render out.png --out out.glb --report --json
```
- `publishMesh(name, geometry, {color})` sends a mesh out as its own part. If you publish nothing, whatever you draw becomes one part per fill colour.
- `buildModel("cyl(0.5, 1) | bevel(0.02, top_rim)")` runs the model language from inside the sketch and returns a `p5.Geometry`, so you can deform, repeat or combine it with p5 code.
- Units: p5 is pixels, Y down; the model is metres, Y up. The bridge turns them upright and scales 100 px to 1 m. Draw things in the hundreds of pixels.
- `--emit-script` prints the model script a sketch becomes (the published meshes become `mesh("name")` calls). `--bundle x.n0model.json` writes the script and meshes into one file; `--from x.n0model.json` builds it again. The 3D page opens the same file (Model tab, Import) and Lab's "Create in 3D" hands a sketch over live. An edit in Lab then updates the object with "Update linked object".
- Errors carry the sketch line, and an empty sketch says what to draw. A runaway loop is stopped after 8 seconds.
- In a browser the sketch stays in a sandboxed iframe (no same-origin) and can only send validated mesh messages (size-limited).

**Which to use.** Choose the pipe script for anything with exact sizes, holes, bevels, fits and printing (hardware, furniture, buildings, parts). Choose p5 when the shape is a formula or random (shells, terrain, coral, rocks, flowing surfaces, anything built from a loop over a surface). Mix them: build the organic form in p5, publish it, then `mesh("name")` it into a script that drills, mounts and labels it. Both give the same checks, renders and exports.

**JSON output** (`--json`): `{ ok, kind: "script"|"sketch", errors: [{line, col, message, hint, snippet, suggestion}], findings, parts: [{name, triangles, bbox}], script (for sketches), files }`. Exit codes: 0 clean, 1 error, 2 findings with `--strict`.

## Assemblies: groups with anchors, real instances

An `assembly` is a named group of parts with its own origin and named anchors. Define it once, instance it as often as you like; every instance shares the definition's geometry, and the GLB keeps them as named groups with shared meshes (a node per instance, a matrix per node).

```
assembly chair(width = 0.44, leg = 0.04)        # parameters have defaults; the body is ordinary statements
  seat = box(width, 0.04, width) | move(0, 0.47, 0)
  legs = join(...)                                # named solids become parts; _name hides one
  anchor("base", [0, 0, 0])                       # a point other things attach to
  anchor("seat_top", seat, "top")                 # or the centre of a face of a shape: top bottom left right front back center
end
chair_1 = chair() | move(2, 0, 0) | rot(0, 90, 0) # parts are chair_1.seat, chair_1.legs
island = island()
tap = tap() | attach(island.tap_base)             # island.tap_base is an anchor; the tap's own "base" anchor lands on it
stool = stool() | attach(island.front, dz = 0.35) # dx dy dz nudge after attaching
c = chair() | attach(table.seat_2, orient=true)   # orient=true also turns it to the anchor's axes (anchor("seat_2", pos, rot=[0, 90, 0]))
set = group(top_slab, post)                       # an assembly from shapes you already named
stools = map(range(3), place_stool)               # a list of assemblies becomes stools_1, stools_2, stools_3
```
- `move`, `rot`, `scale`, `center`, `ground`, `align`, `on` and `mat` work on a whole assembly, and its anchors move with it. To make things follow, put them inside: an island assembly that contains `sink = basin() | attach(rim, from="rim")` carries the sink wherever the island goes (`rim = anchor("sink_rim", …)` returns the anchor, so you can use it at once). Things attached *outside*, like `tap = tap() | attach(island.tap_base)`, use the island where it is when that line runs, so place the island first.
- `island.top_center` is an anchor, `island.worktop` a part (as a solid you can `on(...)` or `cut(...)` with), `kitchen.island` a sub-assembly. Assemblies can contain assemblies.
- Other solid operations (`bevel`, `cut`, ...) work on one part, not the whole assembly: use `island.worktop`. Mirror an assembly with `scale(-1, 1, 1)` only if the parts are symmetric.
- Names are stable: `assembly_instance.part`, nested `a.b.part`. Same script, byte-identical GLB.
- Same arguments give the same definition (cached), so `chair()` four times builds the chair once.

## Checks that understand intent

A big scene has hundreds of contacts that are on purpose (a worktop sits on its carcass, a rug lies on the floor). Say so once and the report ignores them; everything else is a real finding.

```
joint("island.worktop", "island.carcass")    # glued or screwed: touching or overlapping is fine
rests_on("sofa", "floor")                    # sits on it
inset_in("island.sink", "island.worktop")    # set into it
layered("rug", "floor")                      # a layer on a surface
fixed_to("handle_*", "door_*")               # fixed to it
allow_overlap("sofa", "rug", 0.02)           # overlap allowed up to 2 cm deep
```

- Names are part names, an assembly name (all its parts) or a glob: `*` is any run of letters except a dot, `**` includes dots. `"chair_*.seat"` is every chair seat.
- Inside an `assembly` the names are relative to it and follow every instance. At the top level they are absolute.
- `attach()` between assemblies already implies the contact, so you do not declare it again.
- The report lists unexpected findings only, worst first, with exact part names and a fix: zero-area and duplicate triangles, open meshes, collisions (deepest first), declared joints that are not touching, declarations that match nothing (`RELATION_UNMATCHED`, usually a typo), assemblies that float (the message says how far they hang from what), parts far from the rest of their assembly, then tiny gaps and thin walls. Collisions between two assemblies are one finding.
- `--strict` exits 2 only when there are unexpected findings. `--json` returns `findings` (ranked), `counts` (`unexpected`, `declared`), `declared` (by kind) and `timings`. `--all` lists every finding in text mode.
- Speed: bounding boxes are swept first, so only close pairs are examined. About 270 ms for 23,000 triangles and 200 parts.
- Worked example: `node tools/make-apartment-fixture.mjs` writes `tools/model-fixtures/apartment.pipe` (about 200 parts, six planted faults); `node tools/model.mjs tools/model-fixtures/apartment.pipe --report` shows a seven-line report.

## Lab bundle -> CLI -> native project

```
node tools/model.mjs --from sketch.n0model.json --diagnose --json          # validate: same recipe, names, colours and metre scale as the browser
node tools/model.mjs --from sketch.n0model.json --project body.zip         # a native, editable 3D project (open it in 3D)
node tools/model.mjs --from sketch.n0model.json --update-project body.zip --object "body"   # replace one object's geometry, keep its place, look and everything else
```

- Part names from Lab are display names. The script uses safe ids (`01 Draped ivory` -> `p_01_Draped_ivory`; ids never start with `_`, never shadow a function, never repeat). `diagnostics.parts[]` gives both `id` and `name`.
- `diagnostics`: `success`, `dimensions`, `triangles`, `parts[]` (id, name, material, color, size, triangles, openEdges, nonManifoldEdges), `openEdges`, `nonManifoldEdges`, `warnings[]`, `next` (what to do), and on failure `stage`, `part`, `line`, `message`, `next`. `survives` says what each export keeps: the project keeps everything; a GLB keeps geometry, names, base colours and scale but not the surface shader; the CLI sheet is a flat-colour CPU render and does not show the surface shader.
- A failed build or a wrong `--object` leaves the project file untouched (the last good object stays).
- One evaluation is shared by the check, the preview, the export and the project step in a command.

## Make 3D from a closed path

`body = outline_volume([[x, y], …], depth=0.6, roundness=0.2, bias=0.2, mode="rounded", folds=[[x1, y1, x2, y2, depth, width]])` turns a traced outline (X right, Y up) into a watertight solid whose thickness runs along Z. `mode="extrude"` keeps flat faces and straight walls; `"rounded"` rolls the edges over (radius `roundness`, never more than the shape allows). `bias` -1…1 moves the thick side to the back or front. Each fold is a pressed (negative depth) or raised line with a soft width, so a cloth gets real creases. Every source point stays a vertex. Open or self-crossing outlines are refused with the exact segment and a next step. `detail` 0.15…1 gives a lighter preview mesh; the 3D page uses it while a slider moves.

In Lab: `publishPath(points, {closed: true})` then **Make 3D body**. In 3D the Model tab shows Rounded volume / Extrude, Depth, Edge roundness, Front / back, Fold guides and Front / Three-quarter views. **Update** in Lab rebuilds the same object in place.

## Place on surface

`eye = place_on(cloth, "ellipse", at=[-0.35, 0.15], size=0.2, aspect=1.4, mode="inset", depth=0.03, label="Eye L") | mat("eye", "#111")`

Lays a shape onto a body so it follows the body's curve: the shape is triangulated, then every vertex is dropped onto the surface along the view axis. `mode="conform"` is a thin skin on the surface, `"inset"` a pocket filled flush (recessed by `depth`), `"raise"` a relief standing `height` above it. Shapes: circle, ellipse, plus, rounded, diamond, star, or `svg="M … Z"` (lines and curves). Use the body's own coordinates, before moving it. If any part of the insert would be off the body, the build stops and says which insert and where; nothing is moved for you. Put the body and its inserts in one `assembly`, and `group(eye, plus)` so a plus travels with its eye; declare `inset_in`, `layered` or `fixed_to` so the checks stay quiet.

In the 3D page, the Model tab's "Place on surface" lists the inserts: mode, shape, position (or tap the body), size, stretch, turn, height or depth, colour, "Sits on" (the body or another insert: a child moves with its parent), Duplicate, Mirror (a linked copy reflected about the body's axis) and Remove. A change that makes an insert miss the body keeps the last good shape and marks the insert.

## Surface look and square picture (3D page)

Model tab, "Surface look": **Dither the body only** opens Material, Surface shader with the look applied to the cloth part alone. "Applies to:" at the top of that section says whether the look is on the whole object or on named parts; parts you did not choose keep their own colour. Parts that share one material cannot be told apart, and the panel says so. The look lives in the object's material (it turns with the object and reacts to the lights); the Effects tab is the whole-screen version. Dither has **Grain size**, **Amount**, **Keep highlights** and **Keep shadows**.

Model tab, "Square picture": **Show circle guide** draws the square that will be saved with the circle that fits inside it; **Fit to circle** moves the camera until the selected object sits inside the circle; **Save PNG** renders at 512, 1024 or 2048 pixels into its own target, with a transparent background by default. Helpers, grid and sky are left out and the paper disc is never in the picture. In a browser without WebGL 2 the section says so and the model can still be saved as GLB or as a project. The Render button (path tracer) keeps a look to the parts it was chosen for.

## Updating a body from a new outline

When Lab sends a new outline for a body that came from it, the 3D page does not replace anything. Model shows "New outline from Lab" with the size change and which attached parts would no longer fit, by name and why. **Apply update** swaps the geometry in one step (one undo) and leaves the object's place, camera, colours and looks alone; **Keep current** drops it. Attachments that no longer fit are kept with their settings but held out of the build, marked "Not built", and are never moved for you: change them and press Try again. Part ids come from the insert's id, not its visible name, so renaming "Eye" does not rename its part. Undo and redo bring back the script and settings of a model object together.

## Ten rules

1. Name every part; let names carry meaning (`leg_fl`, `door_slab`).
2. Put parameters in the first lines (`w = 1.2`) and derive the rest from them.
3. Build one thing at a time and check it; do not write 80 lines before the first build.
4. Place with `on(...)`, `align(...)` and selectors, never by guessing coordinates when you can avoid it.
5. Cut tools must be longer than what they cut (`cyl(0.2, 2)` through a 0.4 plate).
6. Use `join(...)` for assemblies where overlap is intended (a wheel and its hub). Parts that merely touch are fine; parts that overlap by accident are a bug.
7. Bevel last, after cuts. `bevel(size, edges)`: size must be smaller than the faces next to the edge.
8. Use `at=[...]` to cut many holes in one batch instead of chaining cuts.
9. Keep round shapes at 24 to 48 segments; more rarely helps and slows booleans.
10. Read the Checks lines. Walls under 1 mm, floating parts and accidental overlaps are the usual problems.

## Common mistakes

| You wrote | Problem | Do this |
| --- | --- | --- |
| `cut(box(1,1,1))` flush with a face | The tool shares a face; strict mode refuses or nudges | Make the tool bigger than the part on that side |
| `a + b` | No operators on shapes | `union(a, b)` or `join(a, b)` |
| `box(1,1,1) \| box(2,2,2)` | A pipe feeds the left shape into the next call | Name each: `a = box(...)`, `b = box(...)` |
| `cut(...)` on a `plane` | Planes are open surfaces | `solidify(0.05)` first |
| Tool placed at z=0 but the part is at z=-2 | `cut` uses world coordinates after `on(...)` | Move the tool to where the part really is |
| `bevel(0.5, rim)` on a thin plate | Larger than the neighbouring face | Smaller size, or pick edges |
| Hundreds of tiny pieces | Slow and noisy | Use `pattern_linear`, `pattern_radial` or one cutter with `at=` |
| Angle arguments in radians | Trig and `rot` use degrees | `sin(90)` is 1 |
| `top = box(...)` | A shape named like a selector shadows it (you get a warning) | Name it `top_plate` |
| `material("oak", "#a67c52")` piped, or `mat(...)` assigned | `mat` paints a shape, `material` makes a reusable colour; the kit now accepts either way round | Use `mat` after a pipe, `material` for a named value |
| Round things look faceted | Too few segments or a plain polyline profile | `revolve(profile, 64, smooth=6)`, `spline(...)`, `subdivide(1)` |
| A part renders grey | No `mat(...)` | Parts without one get a neutral grey, never black; paint them anyway |

## Reusable parts

`node tools/model.mjs --parts` lists 29 ready scripts: fifteen worked examples (the kitchen is the assemblies example: `--part kitchen`; the others newest are a parametric chair, a desk lamp, a gear train built from one function, and a six-storey tower), ten small parts (stairs, bolt, grille, railing, window frame, pipe run, crate, wall panel, cable, gear train), three scenes (car, pistol, furnished room) and one p5 sketch (`--part shell`: a seashell on a plinth). `--part stairs` prints one. Copy, edit the parameters in the first lines, rename, build. Compose by pasting several into one script and moving them with `move`/`on`; give each a distinct name.

## Limits (be honest in your plan)

Textures are projected from the side each face points to (no hand-made UV layout or painting in a script; use the 3D page for that). `text3d` has one built-in alphabet (Latin letters, digits and common signs) in two styles; for a font, export its outline from Studio and use `svg_solid`. LODs and collision hulls come from `build --lods` and `--collision`, not from the script. Copies are real geometry unless they are assemblies, there is no skeleton or animation, and there is no constraint solver. `subdivide` and `displace` work on closed or open meshes but cost time: keep results under about 80,000 triangles in the 3D page and 200,000 as imported meshes. The p5 runner is a recorder for the 3D subset above, not full p5: no images, text, shaders or pixel work. A `revolve` with `ring=true` and a high `smooth=` can pinch thin walls; check THIN_WALL. Renders shade curved parts smoothly with interpolated normals. Booleans are strict: if a cut cannot be made cleanly you get an error instead of a damaged mesh.

For artist-facing editable controls, [recipe parameters](MODEL-RECIPE-PARAMETERS.md) expose explicitly annotated numeric values in the GUI and CLI without overwriting source. For existing curved surfaces, [curve art](MODEL-CURVE-ART.md) creates actual solid decorative artwork along a checked path; preserve source support geometry and inspect actual macro views.

[Regional polish](MODEL-REGION-POLISH.md) supports bounded connected-surface sculpt refinement while protecting sharp boundaries, material seams and nearby nonselected shells. Use explicit max travel and inspect real close-ups.
