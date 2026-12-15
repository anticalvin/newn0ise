# Studio tools and workspace roadmap

Status: proposed backlog, not a claim that these tools ship. Source inventory checked against main at `09eea80ed9b768a4b68574b3acca1d1c619f5a12` on 2026-12-15. Companion to [Studio fundamentals](STUDIO_FUNDAMENTALS.md), [workspaces](STUDIO_WORKSPACES.md), and [plugins](STUDIO_PLUGINS.md). Colour selection is tracked separately in [PR #210](https://github.com/anticalvin/newn0ise/pull/210); it was not in the inspected main revision.

## Product direction

Studio should be a fast, editable creative workspace for vector illustration, raster editing, layout, procedural design and mixed-media work. Make everyday drawing and editing excellent before adding more demo pages. Use familiar editing semantics, not a visual clone of Illustrator or Photoshop. Every tool should be discoverable, keyboard-accessible, touch-friendly, customizable and usable with real saved documents. Preserve the existing Studio canvas, renderer, document/history model, Graph, Lab handoffs and workspace system.

### Status key

- **Present**: an existing implementation was identified in the source or current project documentation; not independently play-tested in this audit.
- **Extend**: existing foundations, but missing a substantial part of the proposed workflow.
- **Planned**: no dedicated implementation identified in the inspected Studio code; verify current main before building.
- **PR**: implementation proposed in a separate PR, not assumed merged.
- P0 = foundation / immediate usability; P1 = professional vector and image editing; P2 = advanced creative workflows; P3 = specialist/longer-term.

## Tool inventory and backlog

### Selection and navigation

| Priority | Tool / operation | Status | Target behavior |
| --- | --- | --- | --- |
| P0 | Selection / move / transform | Present | Hit-test actual geometry, multi-select, rotate, resize, select through overlaps, lock and hide. Improve disambiguation of overlapping objects. |
| P0 | Direct selection | Present / Extend | Edit anchors and handles without accidentally converting or moving unrelated objects; allow multi-anchor selection. |
| P0 | Rectangle marquee | Present | Retain selection gesture; add contain/intersect switch and add/subtract/intersect modes. |
| P0 | Lasso | Present / Extend | Retain freehand object selection; add polygonal lasso and anchor selection. |
| P0 | Select same fill / similar fill / inverse / isolate / remove colour | PR #210 | Exact fill matching and tolerance, inversion, undoable isolation/removal. Review tests and mobile interactions; expose in a discoverable Select menu. |
| P0 | Magic Wand | Planned | One-click matching objects by solid fill, stroke, opacity or type. Raster mode selects pixels by tolerance and optional contiguous region. Keep vector and pixel modes distinct. |
| P1 | Select same properties | Planned | Stroke colour, width, style, object kind, appearance; scope to selection/group/artboard. |
| P1 | Quick selection / object selection | Planned | Brush-based bitmap region selection and optional local segmentation with clear fallback; no forced AI dependency. |
| P1 | Rectangular/elliptical pixel marquee; polygon/magnetic lasso | Planned | Pixel masks, feather, antialias, grow/shrink, invert, clear, save/load selection; independent of layer selection. |
| P0 | Hand / zoom / fit | Present / Extend | Keep space-drag, pinch and zoom; dedicated discoverable Hand and Zoom tools, fit selection and zoom to cursor. |

### Paths, drawing and geometry

| Priority | Tool / operation | Status | Target behavior |
| --- | --- | --- | --- |
| P0 | Pen / Bézier | Present / Extend | Predictable click/drag handles, close/open, continue path, preview next segment, corner/smooth switching and snapping. |
| P0 | Curvature | Planned | Click points for smooth curves, toggle corners, edit and continue using the same native path geometry as Pen. |
| P0 | Anchor add/delete/convert | Present / Extend | Current point editing supports adding/removing/smoothing; expose explicit tool variants and keyboard modifiers, multi-point edits and independent handles. |
| P0 | Line segment | Present / Extend | Existing Line (U); add length/angle entry, endpoints, constraints, arrowheads, joining and styling. |
| P0 | Rectangle, ellipse, triangle, diamond, hexagon, star | Present / Extend | Existing shape outlines; introduce live editable shape parameters and ensure serialization preserves every variant. |
| P1 | Rounded rectangle, polygon, arc, spiral, grid, custom shapes | Planned | Numeric sides, radius, inner radius, turns, angle and dimensions; per-corner radius and reusable presets. |
| P0 | Pencil / freehand vector brush | Present / Extend | Existing pressure-based vector stroke; separate thin editable centerline pencil from expanded brush outlines; adjustable smoothing and fidelity. |
| P1 | Smooth / simplify / reshape | Extend | Reuse existing path maths; show live tolerance and preserve corners/holes. |
| P1 | Join / average / reverse / offset path | Planned | Open/close, weld endpoints, reverse winding, offset with joins and self-intersection handling. |
| P1 | Scissors / knife | Planned | Split a path at a point or along a drawn cut; handle compound paths. |
| P1 | Shape Builder | Planned | Select overlapping shapes, hover regions, drag to unite, modifier to subtract; preserve holes, transformed coordinates and editable output. |
| P1 | Boolean / Pathfinder operations | Planned | Union, subtract, intersect, exclude, divide, trim, merge; preferably live/non-destructive with explicit Expand. |
| P1 | Compound paths / release compound | Extend | Native path breaks and even-odd rendering already exist; expose explicit authoring and release commands without losing holes. |
| P1 | Vector eraser | Extend | Current eraser uses a vector destination-out stroke; add true geometry trimming, selected-object-only and non-destructive erase modes. |
| P2 | Blend tool (between objects) | Planned | Interpolate shape, colour, transforms along a spine; live steps/distance and Expand. Distinct from existing layer compositing blend modes. |
| P2 | Width / warp / envelope / perspective | Planned | Editable width points; vector deformation with reset/expand and path validity checks. |
| P2 | Pattern / repeat / symmetry | Planned / integrate | Editable grid, radial and mirror repeat; reuse Lab procedural vectors rather than duplicate its generator system. |

### Appearance and strokes

| Priority | Tool / operation | Status | Target behavior |
| --- | --- | --- | --- |
| P0 | Fill and stroke | Present / Extend | Current solid colour and width fields; explicit None, swap fill/stroke, default colours, mixed-selection editing, swatches and keyboard controls. |
| P0 | Stroke inspector | Extend | Width with units, butt/round/square caps, miter/round/bevel joins, miter limit, editable dash/gap pattern and dash phase, open/closed-aware alignment, arrowheads and scale-stroke toggle. |
| P1 | Variable-width strokes | Planned | Pressure profile, custom width handles, taper and saved profiles; distinguish native stroke from expanded outline. |
| P1 | Multiple fills and strokes / appearance stack | Planned | Reorder, toggle, duplicate, independently style appearance entries; integrate with existing effects and Graph without flattening. |
| P0 | Gradient | Present / Extend | Existing gradient tool; verify object-fill support, add on-object gradient handles, multiple stops, opacity, angle, linear/radial and repeat. |
| P2 | Mesh / freeform gradient, pattern fill, live paint | Planned | Editable mesh or region paint and pattern transforms; avoid destructive raster fallback without warning. |
| P0 | Eyedropper and swatches | Present / Extend | Existing sampling and palette extraction; add fill/stroke/appearance sampling, shared libraries and import/export. |
| P1 | Appearance styles | Planned | Save/reapply a named stroke, fill, effects and opacity recipe; allow linked or detached styles. |
| P1 | Outline stroke / expand appearance | Planned / Extend | Preserve a source where useful; convert appearance to editable paths with accurate joins/caps/dashes; existing procedural expansion is not generic appearance expansion. |

### Raster and image editing

| Priority | Tool / operation | Status | Target behavior |
| --- | --- | --- | --- |
| P0 | Image Trace / Expand | Extend | StudioTrace currently traces alpha outlines for text; add actual bitmap colour quantization, preview, threshold, palette count, noise and simplification, transparent background handling, editable colour paths with holes, keep original as hidden layer option. |
| P0 | Raster Magic Wand / remove background | Planned | Select matching pixels using tolerance, contiguous/all matching, alpha and antialias; preview before removal, delete or mask, invert, one undo. Preserve foreground of same colour when contiguous is enabled. |
| P1 | Raster brush / pencil / eraser | Planned | Paint directly into a raster layer, pressure, brush tips, opacity, flow, spacing, hardness, stabilization and selection/mask constraints. Existing brush makes vectors, not raster paint. |
| P1 | Bucket fill | Planned | Contiguous/non-contiguous, tolerance, sample current/all layers, selection constrained. |
| P0 | Crop | Present / Extend | Keep reversible layer crop; distinguish canvas crop, straighten, ratios and crop-to-selection. |
| P1 | Layer masks / clipping masks | Extend | Existing adjustment clipping is not a general layer mask; add editable raster/vector masks, link/unlink, invert, disable and non-destructive clipping. |
| P1 | Clone / healing / patch | Planned | Sample source explicitly, soft brushes, new-layer output, bounded neighbourhood processing. |
| P2 | Blur / sharpen / smudge / dodge / burn brushes | Planned | Local adjustable raster operations; reuse adjustment maths where appropriate. |
| P2 | Perspective transform / liquify | Planned | Non-destructive or clearly labeled baked output; handles and reset. |

### Layout, text and document editing

| Priority | Tool / operation | Status | Target behavior |
| --- | --- | --- | --- |
| P0 | Transform / align / distribute | Present / Extend | Existing transform and alignment; add reference object, even spacing, distribution, flip, shear and pivot. |
| P0 | Group / arrange / lock / hide | Present / Extend | Existing flat groups; add group transforms and carefully migrate to nesting, isolation mode, select inside groups. |
| P0 | Text | Present / Extend | Editable point text, font/size, fill and warp exist; add area text, text on path, tracking, leading, paragraph alignment, style runs, font fallbacks. |
| P1 | Outline text | Present / Extend | Existing alpha-based outlines; offer reliable font geometry conversion where available and preserve original text optionally. |
| P0 | Artboard / rulers / guides / snapping | Present / Extend | Existing multiple artboards, grid and snap; add dedicated artboard tool, ruler drag guides, smart guides, alignment and measurement overlays. |
| P1 | Symbols / components / assets | Extend | Connect existing reusable procedural vectors, assets and material libraries; reusable linked 2D components with overrides, detaching and versioning. |
| P1 | Export | Present / Extend | Preserve editable SVG where representable, alpha PNG and native project; add export selection/artboards and explicit warnings for rasterized features. |
| P2 | Repeat actions / macros | Planned / integrate | Record stable editing commands; replay with explicit selection context and undo, integrate existing Effects recipes where appropriate. |

## Toolbar and workspace overhaul (P0)

Do not replace the existing dockable toolbar or reset users' layouts. `studio-app/workspace.js` and `layout.js` already support docking on four desktop edges, order/visibility controls, named workspace presets, layout export/import and mobile footer positioning. Extend those systems.

Proposed default tool families (individual variants can be pinned separately):

- Select: Selection, Direct Selection, Marquee, Lasso, Magic Wand.
- Draw: Pen, Curvature, Pencil, Add/Delete/Convert Anchor.
- Shapes: Rectangle, Ellipse, Triangle, Polygon, Star, Rounded Rectangle, Line, Arc.
- Paint: Vector Brush, Raster Brush, Eraser, Fill Bucket, Eyedropper.
- Geometry: Shape Builder, Boolean commands, Scissors, Knife, Blend.
- Appearance: Gradient, Width, Fill/Stroke.
- Text: Point, Area, Path.
- Canvas: Hand, Zoom, Crop, Artboard, Measure.

Interaction requirements:

- Tap/click activates the last-used family member; a small corner marker indicates variants. Hold (initially 350-450 ms, tune with tests) or explicit chevron opens a family flyout; right-click and keyboard equivalent also available. Never require holding as the only access route.
- Release after a hold must not draw on canvas or activate a second unintended tool. Support cancel on movement, Esc, pointercancel, scroll and multi-touch. Separate toolbar drag handles from tool activation.
- Flyout opens toward canvas, stays within viewport and works with all four docking edges and phone footer. Each tool has a consistent icon, name, optional shortcut and accessible label. No fake HUD or gratuitous animation.
- Contextual options follow active tool: small quick controls first, detailed inspector on demand. Allow numeric entry, presets, reset, and modifier hints. Tool settings persist across projects without marking artwork dirty.
- Customize: drag reorder, create/rename groups, pin/unpin variants, assign shortcuts with conflict checks, restore one family or entire default, search all tools including hidden ones, save named workspaces, share layouts. Keep Select and a route to All Tools accessible.
- Mobile/tablet: independent phone/tablet arrangement with the same tool registry; touch targets around 44 CSS px, handedness, stylus pressure when supported, pinch navigation without accidental edits, no hover-only functionality. No need for native rewrite to prove this.
- Presets: Essentials, Vector Illustration, Image Editing, Layout, Procedural/Graph and user-defined. Only expose actually implemented tools; planned entries belong in this roadmap, not dead buttons.

## Extensible tool architecture (P0 design, P1 implementation)

Introduce one versioned tool registry consumed by toolbar, shortcut map, command palette, menus, contextual controls and workspace layouts. Replace duplicated hard-coded tool lists incrementally, preserving stable IDs and old shortcuts. Avoid a second editing runtime.

Suggested conceptual descriptor (not an existing API): stable namespaced ID, label, category/family, icon (validated), supported target kinds, default shortcuts, typed option schema with limits and defaults, lifecycle (activate, pointer down/move/up/cancel, deactivate), command or operation identifier, availability predicate, undo/preview policy. Built-in tools use trusted host code; third-party manifests must not supply arbitrary executable lifecycle code.

User-created tools in stages:

1. **Make Tool**: compose approved built-in commands, Graph recipes, effects, brush presets and procedural generators; choose exposed parameters and defaults, name/icon/family, preview, assign to toolbar. This should be useful with no coding. Reuse Effects' existing .n0fx Make Tool concepts without assuming they already register Studio tools.
2. **Import/export**: extend the validated plugin container with a new versioned Studio tool/recipe kind or a deliberately documented companion format; include stable ID/version, author, licence, dependencies and capability list. Validate against schema and refuse unknown APIs with useful errors. Don't silently install from a project or a workspace import.
3. **Advanced authoring**: constrained declarative operations against explicit document targets. If executable plugins are ever necessary, use a separately designed sandbox with resource/time bounds, permissioned host messages, explicit installation and no default DOM/network/files/storage access. No eval or arbitrary JS in main Studio. Preserve existing plugin safe mode.
4. **Tool library**: install/update/disable/remove, local tool presets, search and categories, export/import, dependency handling. Missing/disabled plugins preserve document parameters and layout IDs without silently changing artwork; render safe fallback where possible.

The existing `docs/STUDIO_PLUGINS.md` explicitly states Studio plugins add adjustments, not tools or panels. Effects already has a Make Tool recipe facility. Bridge these deliberately; do not mislabel current adjustment plugins as arbitrary editor extensions.

## Engineering rules

- Use the document/history model and renderer, stable layer IDs, existing graph and vector maths. Tool activation and layout edits must not change artwork. Preview during gestures, commit one undo step, cancel without mutation; undo/redo restores geometry, pixels, visibility and relevant selection.
- Respect hidden and locked objects/groups, active artboard, object transforms, compound paths, alpha and clipping. Never accidentally delete hidden artwork through selection inversion. Clearly separate whole-object deletion, clearing fill and pixel masking.
- Prefer existing permissively licensed open-source geometry/raster libraries for robust polygon clipping, Bézier operations and quantization if needed. Evaluate curved-path fidelity, holes, numerical robustness, bundle size, maintenance and licence; document real integration in THIRD_PARTY.md. No dependency just to make a toolbar.
- Keep editable source data; explicit Expand/Flatten where a conversion loses editability. Version document additions and layout migrations; preserve older project files and plugin IDs. Keep renderer/export parity.
- Profile large canvases and complex paths on real devices. Workers or Rust/WASM for demonstrably costly geometry, tracing and raster masks; do not rewrite the UI just for a language choice. Bound allocations and work; cancel stale jobs; keep interactions responsive.

## Suggested delivery sequence

- **A — Selection fundamentals:** review PR #210, integrate only after tests; dedicated vector Magic Wand, Select menu, undo and selection consistency, toolbar registry and hold-to-expand families for current tools. No placeholders.
- **B — Professional vector essentials:** Curvature, stroke inspector, live shape parameters, Shape Builder/booleans, join/offset/outline, editable line controls. Add geometry fixtures before expanding the catalogue.
- **C — Image essentials:** multi-colour Image Trace and Expand, pixel-selection masks, raster Magic Wand, mask-based background removal, raster brush/eraser and general masks.
- **D — Personal workspace:** complete group editing, drag reordering, shortcut editor, independent mobile layouts, exportable presets, user Make Tool and manifest registry. Registry foundation starts in A; D completes the user-facing authoring flow.
- **E — Advanced illustration:** blend between objects, advanced appearance stack, width tool, text on path, patterns/repeat, advanced image retouch and optional compute acceleration.
- **F — Ecosystem:** reuse these shared tool definitions and editable asset types in n0ise Board where suitable; Board is a separate product surface, not a prerequisite for basic Studio editing.

Each batch should be a reviewable PR with an actual editing demo in the existing Studio, not an isolated mockup.

## Acceptance checklist for each batch

- [ ] Existing projects load and save unchanged unless intentionally edited; new fields round-trip and undo/redo works.
- [ ] Keyboard, mouse, touch and pen input tested where relevant; toolbar flyouts stay visible and dismiss correctly.
- [ ] Hidden/locked/grouped objects, multiple artboards, rotated/scaled geometry and transparent/compound paths tested.
- [ ] Unit tests for pure selection/geometry/raster operations; browser tests for actual toolbar and canvas gestures. Use existing `studio-app/test/model.test.cjs`, `toolbar.cjs`, `workspace.cjs`, `interaction.cjs`, `trace.test.cjs` and `npm test` as applicable.
- [ ] Verify shortcut conflicts and all four dock edges, phone footer, narrow screen, reset and layout persistence.
- [ ] Compare preview/export, include SVG/native editable round-trip where relevant, report rasterization limits.
- [ ] Check performance on representative artwork and a physical mobile device; distinguish emulation from device verification.
- [ ] No newly visible placeholder tools, no hidden feature claims, no redundant engine; update this ledger with source links and actual test evidence.

## Where to start in the source

- `studio-app.html`: initial toolbar and menus.
- `studio-app/app.js`: tool state, gestures, history, context/command menus, inspector, shape picker, shortcut reference, toolbar construction, path and procedural expansion.
- `studio-app/document.js`, `render.js`: persistent layers and actual rendering; use for new stroke/appearance fields and export consistency.
- `studio-app/pathedit.js`, `vector.js`, `trace.js`, `palette.js`: Bézier editing, outlines, pressure strokes, alpha tracing and palette extraction.
- `studio-app/layout.js`, `workspace.js`: toolbar and panel persistence, presets and layout files.
- `studio-app/plugins.js`, `src/adjexpr.js`, `PLUGINS.md`: current trust boundary and extension foundations.
- `studio-app/test/`: existing regression coverage; extend it rather than creating a disconnected demo.

Maintainers: change status only when an implementation is merged, with a commit/PR and relevant verification. This is a source-informed backlog, not a complete runtime audit.
