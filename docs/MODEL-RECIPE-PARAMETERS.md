# Numeric recipe controls: Model editor and headless CLI

A detailed model is often a recipe whose proportions, repeat counts and corner radii depend on a few numbers, not hundreds of mesh edits. The Model tab now has **Recipe parameters**, an opt-in control panel driven by the same native source used by the headless model tools. Try the **Adjustable display block** example.

```pipe
units("mm")
panel_width = 200 # @param 120 400 10
panel_height = 120 # @param 80 250 5
rounding = 8 # @param 2 15 1
panel = rbox(panel_width, panel_height, 40, rounding) | mat("paint", "#218275")
```

- Format: `name = current_literal # @param minimum maximum step` (or `// @param …`). The values are in script units. Each declaration is one unique, top-level, single-line numeric literal. Negative values and exponent notation are supported. The minimum and maximum bound proposed values; step is a convenience increment, not a grid or automatic rounding rule.
- Metadata is a comment. It does not change the grammar, evaluator, underlying source representation or GLB format. Unannotated values are not silently inferred as editable controls; computed expressions, nested declarations, reused binding names and malformed controls are refused. At most 32 controls per script. Direct script editing remains available.
- Enter values in the Model tab, or use −/+; **Apply values** builds the whole candidate before adopting any edits. If the numeric range allows a combination that fails the model build, its old source and preview stay intact. A successful edit replaces only changed literal spans in the exact source, refreshes the Model preview, and adds a single Model Undo step. **Discard edits** restores the current displayed source values. Model Undo/Redo, built-in authoring checks and export remain available. Editing parameters does not automatically update an already placed scene object: use **Update selected** or **Add to scene** explicitly.
- The source is still the source of truth. Save a native scene or export a **Bundle** to retain editable controls. The GLB is the evaluated mesh and materials, not an editable parametric recipe.

## Headless workflow

```sh
node tools/n0.mjs model params adjustable_display_block --json
node tools/n0.mjs model param-set adjustable_display_block --set width=0.32 --set corner=0.012 --out display-wide.pipe
node tools/n0.mjs model build display-wide.pipe --out display-wide.glb
node tools/n0.mjs model inspect display-wide.pipe --json
```

`params` reads the metadata contract (not a geometry check). `param-set` validates every change and evaluates the candidate through the normal model engine before creating a **new** .pipe file. Existing files will never be overwritten, even with `--force`. No output is produced for an invalid value or failed build. Use the ordinary bundle/project tools for recipes with external mesh inputs; this headless command works on plain .pipe source and does not fabricate missing meshes.

The pure helpers `recipeParameters(source)` and `rewriteRecipeParameters(source, changes)` live in `src/model/recipe-parameters.js` and are exported by `src/model/index.js`. Browser console equivalents are `N0Model.parameters(source)` and `N0Model.rewriteParameters(source, changes)`. The rewriter verifies the declaration contract and numerical bounds only; it returns new text to be evaluated explicitly, not a mutation of the open model. The editor/CLI both perform full candidate evaluation before committing.

## Verification

- Literal replacement preserves whitespace, comments, line endings and all other bytes; unchanged values retain their original literal formatting.
- A single transaction checks all requested values. Reject undeclared names, expression or local bindings, duplicates, nonfinite values, invalid ranges and invalid candidate geometry.
- Focused unit and headless command tests cover exact-source, metadata, bundle and GLB parity, unchanged existing files and output refusal on failed builds.
- Browser proof drives the actual desktop and touch Model tab, verifies successful application and failed-value/candidate behavior, exact source Undo/Redo, and generated Bundle/GLB content without altering the preexisting native scene or full-scene export. Touch emulation is not a claim of testing physical iOS hardware.

## Real hero art example: GROUNDLINE HALL 12

`tools/model-fixtures/groundline-adjustable.pipe` is an editable derivative of the original visual-only community-hall speaker hero (asset pack PR #634). It exposes the decorative grille columns, rows, aperture radius, and amplifier face columns/rows; the rest of the scene is unchanged. The default 512-map CLI export is byte-identical to the original GLB (`51adbe6ef960a312242f613e7ef5fa0ebb4d80c4f38f587d431f4b3cb4facdcb`, 48 parts, 288,356 triangle references). A real alternate authored via `param-set --set face_columns=26 --set face_rows=36 --set face_aperture=.0042 --set amp_columns=14 --set amp_rows=6` exports 48 parts and 237,116 triangles. This is a static decorative art recipe, not acoustics or functional electronics. Original asset remains intact; test actual variants before any placement.
