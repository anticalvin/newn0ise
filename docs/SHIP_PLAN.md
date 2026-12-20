# n0ise ship plan: one creative suite, not seven pages

Date: 2026-12-21. Scope: everything except Core, the room and parked features ([PARKED.md](PARKED.md)). Source: main at `93b88137` plus the GPU graph merge (#279). Builds on [PRODUCT_STATUS.md](PRODUCT_STATUS.md), [LAUNCH_AUDIT.md](LAUNCH_AUDIT.md), [STUDIO_TOOLING_ROADMAP.md](STUDIO_TOOLING_ROADMAP.md) and [OPEN_SOURCE_INTEGRATION.md](OPEN_SOURCE_INTEGRATION.md); it does not repeat their per-tool backlogs, it decides what comes first and how the tools join up.

How this audit was done: read the code and docs, loaded every app at desktop and 375 px phone size in a browser, measured bundles, ran the Studio test suites, and checked licences on the web. Nothing was tested on a real iPhone, Safari or Firefox.

## 1. Verdict

The individual tools are deep (Studio alone is about 2.2 MB of source, with layers, vectors, PSD, selections, a GPU node graph, live effects and a timeline). What stops n0ise feeling like a professional tool is **the seams between them**, not missing features:

1. **Every tool keeps its own world.** There are at least seven separate browser databases (`n0studio`, `n0ise-studio`, `n0ise-proj`, `n0ise-media`, `n0ise-roll`, `n0ise-hub`, `n0fig`) and separate local lists of colours, looks and materials (`n0ise.recentColors`, `n0ise.libraryColours`, `n0.mylooks`, `n0ise.looks`, `n0.mymats`…). A colour saved in Studio does not exist in 3D; a look made in Effects is not in Studio's list.
2. **Tools talk through a one-shot, ten-minute image hand-off** (`src/handoff.js`): send a picture, the other page takes it once. Only the 3D stone panel has a real live link (`src/assetlink`, update and refresh). Everything else is copy-and-forget, so editing the source never updates the place you used it.
3. **Three separate node editors**: Studio's procedural graph (`studio-app/procgraph*.js`), 3D materials (`src/nodemat*.js`) and the project map (`src/nodeeditor.js`). Each has its own wiring, picking, keys and look.
4. **Three page shells.** Studio, Lab, Board and Nodes each draw their own header (Board uses the wordmark logo, Lab has its own nav and Save, Nodes a bare bar). Shortcuts, menus and the command palette differ per page (the shared `?` overlay was even hiding Studio's own list until #279).
5. **Weight and trust.** `studio.js` is 607 KB gzip, `index.js` (Effects) 224 KB, `figure.js` 221 KB, `labeditor.js` 166 KB; none are split by feature. Two Studio browser tests fail on main (phone lock size, shape sizing) and the test helper had rotted unnoticed, so CI was not guarding Studio.

The 100x is: **one library, live links, one shell, one node system, one command layer**, then make each tool excellent on top of that.

## 2. Inventory

| App | Page | What it is today | Biggest gaps |
| --- | --- | --- | --- |
| Hub | `hub.html` | Launcher with live tiles, recents across tools, desktop "Orchard OS" mode | Recents is a list of hand-offs, not projects; no search, no library |
| Studio | `studio-app.html` | Layers, vectors (Fabric), brushes (perfect-freehand), PSD (ag-psd), selections, adjustments, live effects, Filter gallery from Effects, GPU node graph, timeline, plugins | Text engine (no shaping, OpenType features); booleans/offset paths; colour management; video export; AI selection; per-feature loading |
| Effects | `effects.html` | 60+ image/camera effects with Hardware/Colour/Effects/Fuse tabs, presets, camera mode, embedded as Studio's Filter gallery | Effects and Studio live effects are two copies of the catalogue; looks not shared; no batch; no masks per effect |
| Lab | `lab.html` | p5 sketch workspace with params, presets, vector mode, export to Studio/3D | Sketches are not reusable as Studio generators or graph nodes without hand-off |
| 3D | `3d.html` | Scene, sculpt, materials (node editor + path tracer), character, booleans (Manifold), GLB optimize, photo to relief | Material library not shared with Studio; no hierarchy panel; heavy start |
| Board | `board.html` | Boards (moodboards) with library, starred, trash | Cannot hold live Studio/3D items, only copies; its own shell |
| Nodes | `nodes.html` | Map of what was handed to what | Read-only provenance; not connected to real links |
| Character / Human | `character.html`, `human.html` | Figure, outfits, hair, poses | Out of the design flow (sends a picture at best) |
| Camera | `effects.html?cam=1` | Live camera through effects | Shots go to a roll, not a library |

## 3. The plan

Each phase ends shippable. Effort is rough engineering weeks for one person working with Claude Code. Every item has a test that proves it, in the same PR.

### Phase 0: make what exists trustworthy (1 to 2 weeks)
| # | Work | Done when |
| --- | --- | --- |
| 0.1 | Fix the two failing Studio smoke tests (phone lock size, sizing) and run the Studio, Effects, 3D and Lab browser suites in CI on every PR | `core-smoke studio` green on main; CI fails a PR that breaks it |
| 0.2 | WebKit and a small Android profile in the Playwright suite; screenshots per app in both themes | Suite runs on Chromium, WebKit, Android emulation |
| 0.3 | Split bundles by feature: Studio's PSD, PDF, plugins, timeline, graph editor and 3D layer load on first use; same for Effects' camera and Lab's vector editor | Studio first load ≤ 250 KB gzip; measured in CI |
| 0.4 | One page shell (`ui/kit.js` header, app switcher, account/save slot, `?` list that merges the shared and the app's own shortcuts) on Studio, Effects, Lab, 3D, Board, Nodes | Same header and keys on every app; visual diff test |
| 0.5 | Error and empty states: every failed load, missing GPU, blocked storage and lost context says what happened and what to do | Fault-injection tests per app |

### Phase 1: one library, live links (3 to 4 weeks) — the core of the 100x
| # | Work | Done when |
| --- | --- | --- |
| 1.1 | **n0ise Library**: one IndexedDB/OPFS store for projects and assets of every kind (image, vector, project, look, palette, material, mesh, sketch, font, brush), with thumbnails, tags, search, trash. Migrate the seven stores and the localStorage lists into it, keeping read support for the old keys | Studio, Effects, Lab, 3D, Board read and write the same library; migration test from a seeded old profile |
| 1.2 | **Library panel** in every app (same component): drag an asset in, it lands as a linked item | Drag a 3D mesh into Studio and a Studio artboard into 3D |
| 1.3 | **Live links everywhere**: generalise `src/assetlink` (id, revision, pin, refresh, open source) from the stone panel to every asset kind. Edit the source, every user shows "Update available"; Studio's Place as smart object = a linked asset | Edit a Lab sketch, Studio layer and Board card update; undo safe |
| 1.4 | **Shared looks, palettes, swatches and materials**: one look format used by Effects, Studio live effects, the Filter gallery and 3D post; one palette store (culori for conversions and OKLCH) | A look saved in Effects appears in Studio's Filter menu and 3D |
| 1.5 | Replace the ten-minute hand-off with library items (hand-off stays only as the transport for "Open in…") | Nothing is lost if the other page opens later |
| 1.6 | Hub becomes the library home: recents = real projects, search across tools, "continue where you left off" | |

### Phase 2: professional depth in each tool (6 to 8 weeks, parallel tracks)
**Studio**
- Type: HarfBuzz shaping (harfbuzzjs), OpenType features, variable fonts, text on path, paragraph styles; outlines with opentype.js.
- Vector: boolean and offset paths, outline stroke, shape builder (Clipper2 for polygons, paper.js-style curve booleans), width profiles, symbols.
- Image: AI select subject and object (SAM-family model via Transformers.js), background removal (BiRefNet with MIT weights), upscale (Real-ESRGAN, BSD-3), content-aware fill later. All on-device, WebGPU with a WASM fallback, downloaded on first use.
- Colour: soft-proofing and ICC export (LittleCMS compiled to WASM), OKLCH pickers, CMYK preview for print.
- Motion: timeline keyframes for any parameter including graph nodes, easing curves editor, export MP4/WebM with Mediabunny (MPL-2.0, WebCodecs) instead of screen capture.
- Export: PDF/X with pdf-lib, optimised SVG (svgo), layered PSD round-trip tests.

**Graph (one node system)**
- Merge the three node editors into one component (Studio graph UI as the base: thumbnails, wire-drop, clipboard, GPU), with domains: image (Studio), material (3D), project links (Nodes).
- Graph as a reusable asset in the library: a graph becomes a live effect, a Filter gallery item, a 3D material texture, a Lab input.
- More operators: Lab sketch node (p5 in a sandboxed iframe to texture), text node, SDF shapes, audio/MIDI number sources, GLSL custom node with a safe compile and error display.

**Effects**
- One catalogue: Studio live effects and the Effects page register the same modules (today they are two lists).
- Per-effect masks and blend, batch apply to a folder, presets saved as library looks.

**3D**
- Hierarchy panel (group, visibility, lock), shared material library, Studio artboard as a live texture, viewport post using the shared looks, bake and export to Studio as a linked render.

**Lab**
- Sketches as library assets with parameters exposed as graph inputs and Studio controls; GLSL mode beside p5.

**Board**
- Live cards (link, not copy) for every asset kind; present mode; export board to PDF.

### Phase 3: together and everywhere (after launch)
- Real-time collaboration and multi-device sync on Yjs (MIT): the library and documents as CRDTs, with a small sync server; offline first stays.
- Comments and version history per project.
- Plugin store on top of the existing plugin bridge; the MCP/agent server deployed (LAUNCH_AUDIT item 6).

## 4. Open source to build on

Licences as checked on 2026-12-21; "verify" means the search did not confirm it and the LICENSE file must be read before adding.

| Need | Project | Licence | Decision |
| --- | --- | --- | --- |
| Live media export | [Mediabunny](https://mediabunny.dev/) | MPL-2.0 (changes to its own files stay MPL; fine in a closed product) | **Adopt** for MP4/WebM export and video import |
| Text shaping | [harfbuzzjs](https://npmjs.com/package/harfbuzzjs) | MIT (HarfBuzz itself "Old MIT") | **Adopt** |
| Font parsing, outlines | opentype.js | MIT (verify) | **Adopt** |
| Colour maths | [culori](https://www.npmjs.com/package/culori) | MIT | **Adopt** for OKLCH, gamut mapping, palettes |
| ICC / soft proof | LittleCMS (lcms2) as WASM | MIT (verify build) | **Adopt** in Phase 2 |
| Polygon booleans, offsets | Clipper2 (JS/WASM port) | Boost (verify port) | **Adopt** |
| Curve booleans | paper.js path booleans | MIT (verify) | **Study**, port only the boolean code if needed |
| Collaboration | [Yjs](https://github.com/yjs/yjs/) | MIT | **Adopt** in Phase 3 |
| Background removal | BiRefNet ONNX via Transformers.js; [BG0](https://github.com/opencoredev/bg0/wiki) as a reference app | BG0 Apache-2.0; weights vary, some BiRefNet fine-tunes [MIT](https://huggingface.co/hdae/karume-lucida) | **Adopt** with MIT weights only |
| Subject / object select | [SlimSAM via Transformers.js](https://huggingface.co/Xenova/slimsam-77-uniform) | demo Apache-2.0, **weights licence unclear** | **Verify** before shipping |
| Upscale | [Real-ESRGAN ONNX](https://huggingface.co/SceneWorks/real-esrgan-onnx) | BSD-3-Clause | **Adopt** |
| Animation runtime | [Theatre.js](https://github.com/theatre-js/theatre) | core Apache-2.0, studio AGPL-3.0 | **Study** only; do not ship the studio package |
| Node-based 2D editor | [Graphite](https://graphite.rs) | Apache-2.0 | **Study** its node/layer model; it is a whole app, not a library |
| Design app | [Penpot](https://github.com/penpot/penpot) | MPL-2.0 | **Study** for vector UX, components, design tokens |
| Whiteboard (Board) | Excalidraw | [MIT](https://selfhosting.sh/compare/excalidraw-vs-tldraw/) | **Study** interactions; Board keeps its own canvas |
| Whiteboard SDK | [tldraw](https://tldraw.dev/blog/license-update-for-the-tldraw-sdk) | commercial licence needed for production since 4.0 | **Avoid** |
| Shader snippets | [LYGIA](https://npmjs.com/package/lygia) | Prosperity / Patron (not free for commercial use) | **Avoid** unless sponsored |
| Already in n0ise | Fabric.js, perfect-freehand, ag-psd, three.js, Manifold, three-mesh-bvh, glTF Transform, three-gpu-pathtracer | MIT / Apache | Keep; pin versions; move heavy ones behind first use |
| Node editor libraries | litegraph.js, Rete.js, cables.gl | MIT (verify) | **Study** only (decided in #276; our editor carries undo, touch and GPU) |
| Image ops on CPU | wasm-vips, OpenCV.js | MIT / Apache-2.0 (verify) | **Later**, for huge files and batch |

Rules: pin exact versions at least two weeks old, vendor or load from a pinned CDN, add every one to `THIRD_PARTY.md` with its licence, and never load model weights whose licence is non-commercial or unknown.

## 5. How we know it is 100x

| Measure | Now | Target |
| --- | --- | --- |
| Steps to use a 3D render in a Studio poster and update it | Export, hand-off within 10 minutes, re-do on every change | Drag from Library once; edits update with one click |
| Places a colour, look or material lives | 2 to 4 per kind | 1 |
| Node editors | 3 | 1 |
| Studio first load (gzip) | 607 KB | ≤ 250 KB |
| Graph at 1080p, blur r20 | 20 ms on GPU (was 475 ms on CPU) | keep, extend GPU to all image nodes |
| Browser suites guarding the design tools in CI | none fully green | Studio, Effects, Lab, 3D, Board on Chromium + WebKit |
| Real-device checks before launch | none | iPhone and a small Android for every sheet, tool and export |

## 6. First three PRs

1. Phase 0.1 + 0.2: green Studio suite in CI on Chromium and WebKit.
2. Phase 1.1: the Library store, schema and migration, with Studio and Effects reading it (no UI change yet).
3. Phase 1.4: shared looks and palettes, visible in Effects, Studio's Filter menu and 3D.

## 7. Progress

**Round 1 (branch `suite`)**
- Phase 0.1: the Studio smoke suite is green again. The zoom lock is 26px with a 44px hit area on phones, and the sizing test reads the selected layer.
- Phase 1, Library: `ui/library.js` (one IndexedDB store, BroadcastChannel sync, revisions, trash, one-time migration of the old per-tool lists) and `ui/library-panel.js` (search, kind tabs, trash, phone layout).
  - Studio: Library button, File and Add entries, Ctrl/Cmd Shift L. Places images and graphs as linked layers, and Layer > Update from Library pulls newer versions in (undoable). Saves layers, artwork and palettes. The colour library is shared.
  - Effects: To Library saves the picture, and saving again updates the same item. Looks live in the Library, and Studio's Filter menu lists them under My looks.
  - 3D: My looks and My materials live in the Library.
  - New `library.html`, listed in the launcher, Hub, phone launcher and desktop.
- Not yet: loading heavy Studio features on demand (Phase 1.3), one page shell (Phase 2), and merging the node editors (Phase 2).
