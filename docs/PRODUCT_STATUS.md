# n0ise: current features, code map, and development status

**Source baseline:** [`2cca5a7`](https://github.com/anticalvin/newn0ise/commit/2cca5a70315c215ba74d5e7e919856979753ec5c), 17 December 2026. Status is about the inspected source, not necessarily the commit serving n0ise.art. This index summarizes major user-facing features and their code owners. It is not a claim that every route, GPU path, asset or device has been independently tested.

**Available** means reachable in the normal product or SDK described below. **Limited** means the implementation is present but scoped to particular formats, routes, permissions or supported hardware. **Preview / dev** means experimental, opt-in, separately hosted, or an open PR; it is not a default production feature. **Parked** means code kept intentionally outside the normal product UI. When older plans conflict with current code, start with the named entry point and test, not the plan's original status table.

## Studio: editable graphic design and motion

Entry: [`studio-app.html`](../studio-app.html). App state and commands live in [`studio-app/app.js`](../studio-app/app.js); documents and compositing in [`document.js`](../studio-app/document.js) and [`render.js`](../studio-app/render.js).

| Area | Available on the source baseline | Scope and limits |
| --- | --- | --- |
| Document and artboards | Blank and starter documents; preset/custom sizes; multiple artboards with add, duplicate, rename and selection; image/PDF ingest; editable project JSON; PNG, SVG and timeline video export paths. | Editable save is different from rendered export. Some SVG output contains rasterized content; not a promise of all-vector output. Video capture depends on browser support. |
| Layers and history | Transparent raster or solid layers, images, text, shapes, paths, gradients, adjustment and procedural layers; ordering, groups, visibility and locks; transform, alignment and snapping; undo/redo and named document snapshots. Merge down, merge visible and flatten are explicit operations. | Merge/flatten do not support every layer type. Named snapshots are document history tools, not cloud version history. |
| Drawing, text and selections | Shapes, Pen, direct anchor editing, freehand, line, eyedropper, gradient, crop and eraser. Type has font, size, weight, live warp presets and conversion to outlines. Pixel marquee and magic-wand selections support selection modes and refinements; masks, fill and copy-to-layer operations exist. | Native paths, pixel selections and rendered/outlined text are distinct objects. Outlining trades live type for geometry. See [tooling backlog](STUDIO_TOOLING_ROADMAP.md) for proposed extensions, not a definitive list of missing tools. |
| Appearance and adjustments | Blend catalogue, opacity, layer masks and styles (shadow, glow, outline, overlay). Tone: Levels, Curves, brightness/contrast, Exposure, shadows/highlights and Equalize. Colour: Vibrance, hue/saturation, colour balance, B&W, photo filter, channel mixer, desaturate, gradient map, replace colour, LUT lookup. Stylise/filters include invert, threshold, posterize, grain and unsharp mask. | Many adjustment definitions are shared between layers and Graph, but an adjustment layer is not automatically a node and not every operation is a graph node. Clip to Layer uses the named target's alpha. Picker Lab/HSB/CMYK views and print preview are not ICC-managed CMYK document conversion or profile embedding. |
| Graph and timeline | Canvas, Split and Graph views; typed procedural inputs/outputs, templates, node controls, adjustable preview resolution and a separate full-resolution export path. Timeline has layer clips, playback, trimming/scrubbing and video export. | Time-based procedural output and layer clips are present; this is not a general-purpose motion editor with universal keyframing. Keep an eye on preview scale with multiple panels open. |
| Workspace and plugins | Named layouts, dock/stack/tab/resize panels, customizable toolbar, and mobile Layers/Canvas/Inspector controls. `.n0fx` adjustment plugins can appear as layers and graph nodes after installation. | Desktop docking and mobile sheets are different layouts over the same editor. A plugin document is interpreted using bounded formulas, not a general JavaScript extension. |
| 3D and spatial | Selected 3D objects can arrive as layers with separate camera controls; supported projects expose Spatial tools. Lab procedural vectors can be sent to Studio and refreshed. | 3D preview needs WebGL; source scene, camera framing, and handed-off snapshot are distinct. Not every material, light, rig or procedural effect makes a lossless round trip. |

Source entry points: [adjustments](../studio-app/adjust.js), [procedural Graph](../studio-app/procgraph.js), [colour and swatches](../studio-app/colourkit.js), [pixel selection](../studio-app/pixelsel.js), [layer effects](../studio-app/layerfx.js), [snapshots](../studio-app/snapshots.js), [layout](../studio-app/layout.js), [timeline](../studio-app/timeline-view.js). See [fundamentals](STUDIO_FUNDAMENTALS.md), [workspaces](STUDIO_WORKSPACES.md) and [plugin authoring](STUDIO_PLUGINS.md).

## Camera, Effects, Lab, and Nodes

| Surface | Available | Where it lives / limits |
| --- | --- | --- |
| Camera | Camera mode in the Effects workspace: live look preview, supported camera capture, shooting view and capture controls. | [`effects.html?cam=1`](../effects.html?cam=1), [`src/app.js`](../src/app.js), camera/recording modules in `src/`. Device permission, camera selection and encoder support determine the available path. |
| Effects | Image/video/live inputs, stack-based looks and presets, analogue/CRT, film, noise, glitch, dither, print and Toon (Cel Shade, Comic Ink, Clean Halftone) looks. Plugin format and plugin host for supported kinds. | [`src/engine.js`](../src/engine.js), [`src/looks.js`](../src/looks.js), [`PLUGINS.md`](../PLUGINS.md). Not all Effects operators are Studio adjustment layers. |
| Lab | p5 code/preview, gallery and adjustable sketch workflows; editable vector generation and handoff; FORM recipes can create editable procedural objects. | [`lab.html`](../lab.html), `src/lab-*.js`, [vector guide](creator-kit/vector-guide.md), [form guide](creator-kit/form-guide.md). Geometry handoff needs a geometry or vector output; arbitrary canvas pixels are not automatically a 3D mesh. |
| Nodes | Separate cross-workspace project/link workspace. Read and navigate registered items and their relationships. | [`nodes.html`](../nodes.html), [`src/nodeeditor.js`](../src/nodeeditor.js). Distinct from Studio's procedural Graph, the material graph and the Board document. |

## 3D: objects, stages, materials, and shared assets

Entry: [`studio.html`](../studio.html); main runtime: [`src/studio3d.js`](../src/studio3d.js). WebGL 2 is required for the main viewport; a rendered editor on one device does not establish support on every device.

- **Create and arrange:** primitives, SDF shapes, mesh combinations, transforms and exact scale in metres, pivot tools, snapping, per-part visibility/isolation, sculpting, Sigil drawing, and Build kits with walls, openings and props. The latest Build placement tool previews a ghost with wall alignment before commitment. [Scene kit](3D_SCENE_KIT.md) · [SDF](SDF.md) · [modelling](MODELING.md).
- **Import and generate:** GLB/glTF, OBJ, STL and supported point/splat sources; browser-side Sketchfab search, token-gated model download, and preserved source/licence information. Separate **Model** tab builds editable text recipes; **Models** is the catalogue. Photo relief and turntable scanning tools are present; these are not a blanket photogrammetry guarantee. [Imported models](3D_IMPORTED_MODELS.md) · [agent modelling and CLI](MODELING_AGENT.md).
- **Light and surface:** environment/HDRI and scene lights, studio portrait rig, Sun and Sky, PBR channels, paint, texture sets, procedural material graphs, and Evolve variations. **My materials** saves reusable material definitions locally and exchanges `.n0mat.json`; object paint stays in the object/project. Persistence of individual imported model parts and edit history are format-dependent. See [lighting and scene tests](../studio-app/test/3d-lights.cjs) and [material flow](../studio-app/test/3d-material-flow.cjs).
- **Walk, simulate and share:** scene checkpoints, camera framing, play as a supported rigged character, object collision/fall tests, map-to-scene workflow, file save and export, and sending an object to Studio. The explicit **Stone panel** proof adds worker-backed geometry generation with fallback and a saved source revision. Core and Studio can refresh, pin or open that source while keeping destination placement/framing. This is a specific linked asset type, not universal live asset sync. [Play tools](PLAY_TOOLS.md) · [Map](MAP.md) · [Shared assets](SHARED_ASSETS.md).

Implementation: [scene kit](../src/scenekit.js), [Build](../src/build.js), [procedural model](../src/model/index.js), [materials](../src/matsys.js), [paint](../src/matpaint.js), [material graph](../src/nodemat.js), [lighting](../src/lighting.js), [handoff](../src/handoff.js), [asset link registry](../src/assetlink/registry.js).

## Character, HUMAN, and garments

- **Character** ([`character.html`](../character.html), [`src/figure.js`](../src/figure.js), [`src/human.js`](../src/human.js)): body and face controls, sculpt/morph editing, skin and eye appearance, fits/outfits and shoes, multiple hair paths, and rigged export. Normal is the default pose; A-pose and Bind remain technical references. The pose library, refine/mirror controls and living hair add motion over the authored shape. The audited tip adds changes to waistbands, cuffs, fabric response, hands and hair. [Pose and hair](CHARACTER_POSES_HAIR.md) · [Body](BODY_CUSTOM.md) · [Face sculpt](FACE_SCULPT.md) · [Outfits](CHARACTER_OUTFITS.md).
- **Garments** (3D workspace, [`src/garment.js`](../src/garment.js), [`src/cloth.js`](../src/cloth.js)): measurement-led tee pattern, fitted mesh, cloth drape and graphics on the garment. The tee is a worked garment pipeline; it is not arbitrary garment drafting from four numbers or a complete clothing CAD system. [Garment model and boundaries](GARMENTS.md).
- **HUMAN** ([`human.html`](../human.html), [`src/hx/lab.js`](../src/hx/lab.js)): a human simulation lab with shared anatomy, grooming, strand simulation, face/gaze and physiology experiments. A working experiment here does not imply identical behavior in Character or Core. [HUMAN programme](HUMAN_PROGRAMME.md).
- **Dev-only RigLogic**: JS evaluator and DNA loader, synthetic fixture/demo, face bridge and existing face-morph fallback. No MetaHuman characters, meshes, textures or DNA are bundled; the implementation has not been validated against a real MetaHuman DNA. [RigLogic status](RIGLOGIC.md).

## Board, launcher, Desktop, and brand

- **Board v2** ([`board.html`](../board.html), [`src/board/main.js`](../src/board/main.js)): infinite local-first canvas, text, shape, image and ink objects, grouping/locks, browsing a local library, a demo, and `.n0board` import/export. A custom Canvas2D renderer plus a packed spatial index culls offscreen content. This is not a synchronized Figma-style collaboration service or an automatic mirror of each Studio artboard. [Board model and feature details](BOARD.md).
- **Launcher / web Desktop**: [`hub.html`](../hub.html) is the app-first home for phones, with an alternate Grid view; [`desktop.html`](../desktop.html) is the windowed web shell, with its own app registry, windows, file and project views. The launcher and Desktop are not native desktop binaries. [Desktop guide](DESKTOP.md) · [Launcher performance](LAUNCH_PERF.md).
- **Room**: desktop-web interactive bedroom with CRT workspace access, lighting/dusk, interactive props and spray wall. Phone visitors normally go to the app launcher. [Room guide](ROOM.md).
- **Brand and mascot**: the shared header uses a ghost brand mark; animated n0body in Studio is a distinct interface component. The standalone [n0body creator](../studio-app/n0body-creator.html) and [Signature builder](../studio-app/n0body-signature.html) have their own procedural controls/exports. Brand consistency needs review across equivalent header placements; a solid header glyph and a dithered mascot are visible variants, not evidence by themselves of the same asset failing to load.

## Core: desktop web beta and route boundaries

Entry: [`core.html`](../core.html). Code: [`src/core/main.js`](../src/core/main.js) for integration, [`core.js`](../src/core/core.js) for semantic commands, [`engine/`](../src/core/engine) for reusable session/clock/ECS/module primitives. Three.js supplies the ordinary scene/render path; Rapier supplies physics for supported runtime paths. Core commands are used by the editor, tests and agent tooling. Scenes use plain records with stable IDs; render meshes and collider state can be derived from those records.

| Path | What exists on main | Do not infer |
| --- | --- | --- |
| Blank / authored levels | Scene/project editor, primitives and prefabs, import/placement, Play, set dressing/building/lighting, reactions and interactions, player/vehicle setups, triggers/rules and starter project modules. | A Play-session physics change is not automatically a persistent edit. Systems have varying template coverage. |
| Generated City / Proving Ground | Seeded neighborhood generation, building/access/props, vehicles and pedestrians, physics contact, navigation and shared simulation acceptance scenes. | Generated City working does not mean streamed Cape Town inherited all of its controllers, collisions, camera, interiors or editor affordances. |
| Streamed South Africa / LEVIATHAN | Tiled geographic terrain and city data, roads, traffic and people with distance budgets, environment and route-specific density/activities. | Not a complete real-world reconstruction; no universal live full-city interior/actor simulation or verified mobile release target. |
| First Light / Direct | Phone scouting, stills and camera takes; editable shots, timing, lens/roles, dialogue and audio; bounded agent draft/review/apply; tested closing-time sequence with matching skip outcome. | A take records camera transforms, not an ambient physics/traffic replay. Playback, skip, roles and audio differ by route; the streamed route does not support sequence playback/skip in the checked matrix. |
| Other games and labs | After Hours night driving, MMA prototype/loop, Horde, arcade/platformer/top-down/sandbox, physics and SOMA experiments, and voxel world are in the repo. | Demos do not establish universal engine parity. SOMA is a project-specific movement/physics effort, not an integration of proprietary middleware. |
| Projects and distribution | Scene/project/save files, IndexedDB-backed storage, content resources with stable IDs and dependencies, portable `.n0project` archive and standalone-player export for supported projects. | Browser storage is origin/device scoped. Confirm long-term backup with portable export/reopen. Do not assume an offline export contains arbitrary streamed data or every integration. |

Start with [Game authoring](GAMEDEV.md), [route capabilities](CORE_CAPABILITIES.md), [Direct](DIRECT.md), [resource model](CORE_RESOURCE_MODEL.md), [Unified Simulation](UNIFIED_SIMULATION.md), [streaming](STREAMING.md), [LEVIATHAN](LEVIATHAN.md), [After Hours](AFTER_HOURS.md), [MMA](MMA.md), [SOMA](SOMA.md) and [voxel world](WORLD_VOXEL.md). Where they disagree, the route capability table and route-specific test are stronger evidence than an old roadmap.

## Interchange, storage, and agent surfaces

| Surface | Current contract |
| --- | --- |
| Studio / Board | Studio editable JSON (`n0studio.json`); Board `.n0board` versioned documents plus embedded, hash-deduplicated images. Layout and other device preferences are separate from project files. |
| 3D / Character / materials | Native project state, portable mesh exports such as GLB where supported, `.n0character` identity, `.n0mat.json` material exchange and `.n0form` recipes. The editable source is not equivalent to a baked mesh. |
| Core / World | `.n0world` authored world data, Core scene records, `.n0save` progress and `.n0project` project/archive. Versioned schemas and importers decide compatibility. |
| Modelling and plugins | [Text model CLI](MODELING_AGENT.md) and browser model panel share a recipe evaluator; distinct from Studio's [bounded `.n0fx` adjustment](STUDIO_PLUGINS.md) and the [Effects plugin host](../PLUGINS.md). |
| Studio Design API | [Node HTTP/REST/OpenAPI and MCP](design-api.md) create/edit structured poster drafts with actual layers and stable IDs; local stdio is an alternate entry point. Optional image generation is a separately configured service; static hosting alone does not expose this API. |
| Core MCP / LINK | Core commands and Direct drafts can be bridged by a local/private service; hosted LINK world authoring is a separate Node service. [LINK documentation](CHATGPT_LINK.md) describes its limits and deployment. No claim of a public hosted ChatGPT integration, OAuth rollout, or a published App Store listing. |

## In development and release boundaries

| Status | Area | What is unfinished or needs proof |
| --- | --- | --- |
| Open PR at audit | [#237: mobile Studio Adjust tray and cross-tool pass](https://github.com/anticalvin/newn0ise/pull/237) | Not part of the main baseline. Verify merged/deployed status separately. Choose a real iPhone test for keyboard, low-height viewport, gestures, VoiceOver, rotation, background/resume and long GPU sessions. |
| Native iPhone not established | iOS / App Store | Web layout, a web manifest and service worker are present, but this audit found no native iOS target or App Store build in the source tree. Normal mobile entry is the creative launcher. Core, After Hours, Physics and SOMA gate mobile; the 3D bedroom is desktop-web. The `?mobile=1` test route is not native coverage. |
| Preview / limited | Rust/WASM and WebGPU | Rust already powers selected computation, including Core terrain/voxel work and shared displacement. Opt-in Core `?rs=render` mirrors the three.js scene to Rust/wgpu; source includes material texture tiers and GPU skinning, with limitations in transparency, overlays and renderer parity. It is not the default runtime and does not replace JS gameplay. |
| Partial | Unified simulation | Shared clocks, input/session primitives, reactions and physics interfaces are in the repo. Full character, vehicle, physics and presentation parity across all generated, authored and streamed routes is not complete. See [migration acceptance checks](UNIFIED_SIMULATION.md). |
| Scoped prototype | Shared asset revisions | Stone-panel refresh/pin qualifies only for that asset flow. Checkpoint/return across 3D → Studio, exact parity of multi-material handoffs and robust refresh while an asset rebuilds need broader proof. |
| Product backlog | Studio UX, cross-workspace editing and print | Keep artwork visible during adjustments, make nested panels and dismiss actions predictable, and verify advanced editing in real projects. Full profile conversion, universal editable vector fidelity and universal effect interchange should not be advertised. |
| Dev / validation | Character realism and cloth | Current hair, fits, pose and fabric layers are incremental. Real-device performance, broad garment support and real DNA integration are not established. |
| Parked | 3D **Build a game** launcher card | Hidden by flag; the 3D World tab and desktop Core routes remain separate. See [parked features](PARKED.md). |

## Code map and build

| Directory / file | Responsibility |
| --- | --- |
| Root HTML, `ui/`, `sw.js` | Static page entry points, shared shell/tokens/device routing, update/service-worker behavior, and web manifests. |
| `studio-app/` | 2D editor and renderer; document, layer, graph, layout, plugins, export and Studio-specific tests. |
| `src/` | Effects, camera and recording, Lab, 3D, Character, material, geometry, map and interchange modules; `src/board/`, `src/desktop/`, `src/hx/`, `src/model/` for focused domains. |
| `src/core/`, `projects/`, `worlds/` | Game runtime, authoring, route/profile modules, fixtures/templates, scene archives and world schema/examples. |
| [`engine/`](../engine) | Rust workspace: `n0-math`, `n0-assets`, `n0-scene`, `n0-engine`, `n0-render`, `n0-wasm`. JS bridges and workers use checked-in WASM bundles under `assets/engine/`. |
| `tools/`, `docs/`, `.github/workflows/` | Builds, schemas/validators, CLI/MCP, tests/benchmarks, design notes and CI. Reference repositories or research ledgers do not imply shipped implementation. |
| `assets/`, `data/`, `dist/` | Generated bundles, third-party assets, runtime/world data and selected build output. Bundle source entry points are in [`tools/build.mjs`](../tools/build.mjs). |

- `npm run build` builds browser bundles with esbuild; root pages can also load source modules directly. Some bundles/cache-bust hashes are checked in. Do not hand-edit or commit generated output for a docs-only change.
- `npm run check:cycles`, `npm run check:projects` and `npm run check:bundles` are repo checks. Focused suites: `npm run test:models`, `npm run test:3d`, `npm run test:board`, `npm run test:direct`, `npm run test:riglogic` and `node tools/core-smoke.mjs <group>:`. See [package scripts](../package.json) and the relevant guide for browser prerequisites.
- `npm run build:engine` uses the Rust/WASM toolchain; `npm run test:engine` exercises selected crates and the Core integration. `npm run docs:gamedev` refreshes generated command vocabulary; `node tools/docs-core.mjs --check` checks the route capability docs.
- Use [third-party credits](../THIRD_PARTY.md) and per-asset licence information when reusing content. A successful static build, source scan or software-rendered smoke run is not physical-device acceptance.
