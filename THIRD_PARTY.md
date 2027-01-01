# Third-party components (3d.html)

Everything loads in the visitor's browser from a CDN or model host and runs locally; no image is uploaded.
Nothing here is vendored except the paper.js path core (Studio) and the Lab code editor, which is bundled into `assets/labeditor.js` so there is a single copy of its core. Versions are pinned and each is more than two weeks old. Licences were checked on the model cards / package metadata on 2026-11-13.

## Runtime libraries
| Component | Version | Licence | Source |
|---|---|---|---|
| three.js | 0.187.0 | MIT | jsDelivr |
| @sparkjsdev/spark | 2.4.0 | MIT | jsDelivr |
| @huggingface/transformers | 4.3.2 | Apache-2.0 | jsDelivr (`dist/transformers.min.js`) |
| CodeMirror 6 (`codemirror` 6.0.2, `@codemirror/view` 6.43.15, `@codemirror/state` 6.7.6, `lang-javascript` 6.2.5, `theme-one-dark` 6.1.3) | see left | MIT | bundled by esbuild into `assets/labeditor.js` (Lab code editor; the one vendored piece) |
| onnxruntime-web | 1.22.0 (released 2025-05-09) | MIT | jsDelivr |
| paper.js core (`paper`) | 0.12.18 | MIT | vendored unmodified as `studio-app/vendor/paper-core.min.js`, fetched when Studio is idle or a path tool is first used. Licence: `licenses/paper/LICENSE.txt`. Used for combining, offsetting and simplifying paths |
| pdf.js (`pdfjs-dist`) | 4.10.38 | Apache-2.0 | jsDelivr, loaded on first PDF import only (Studio). Licence: https://github.com/mozilla/pdf.js/blob/master/LICENSE |

| Supabase JavaScript browser SDK | 2.121.0 | MIT | Official pinned npm UMD, vendored unmodified as `ui/vendor/supabase-2.121.0.js`; licence `licenses/supabase-js-2.121.0.txt`. Loads on account entry/session lookup and communicates only with the configured Supabase project for authentication and online services. |

## Ported algorithm (not a dependency)
| Component | Licence | Source | Use |
|---|---|---|---|
| OpenRigLogic (RigLogic + DNA libraries), Copyright (c) 2026 Epic Games, Inc. | MIT (checked 2026-12-16 via the GitHub licence API and the repo's `LICENSE`; full text in `licenses/openriglogic/LICENSE`) | https://github.com/EpicGames/OpenRigLogic | The evaluation maths (GUI to raw conditional table, PSD products, blendshape passthrough, animated maps, joint matrices) is re-implemented in JS in `src/hx/riglogic.js` from the published source and design doc. No Epic code is compiled or copied verbatim. |

**MetaHuman character data is not covered by that licence.** DNA files, meshes, textures and the Faceboard are Epic content under Epic's own terms (MetaHuman EULA / Fab licence). n0ise ships none of it; the only DNA in the repo is `data/riglogic/demo.dna.json`, a synthetic 8-channel rig written by `tools/riglogic-fixture.mjs`. Do not add MetaHuman assets unless the licence clearly allows redistribution.

Edge-directed upscaling in `src/core/upscale.js` follows the EASU pass of AMD FidelityFX Super Resolution 1 (MIT, Copyright (c) 2021 Advanced Micro Devices, Inc.; text in `licenses/fidelityfx-fsr1/LICENSE.txt`), rewritten in GLSL for three.js. Not a dependency.

## Models (downloaded on first use, then cached by the browser)
| Model | Used for | Licence | Revision | Size |
|---|---|---|---|---|
| U-2-Netp (`BritishWerewolf/U-2-Netp`) | Default subject cut-out (general objects) | Apache-2.0 | `7112208d…dc8` | 4.6 MB |
| U-2-Net (`BritishWerewolf/U-2-Net`) | "Accurate" cut-out | Apache-2.0 | `c08042b4…c5c` | 176 MB |
| MODNet (`Xenova/modnet`) | "People" cut-out (portrait matting) | Apache-2.0 | `fa2fa546…333fca12` | ~26 MB q8 |
| BiRefNet-lite (`onnx-community/BiRefNet_lite-ONNX`) | Optional, needs WebGPU with enough storage buffers | MIT | `de15b22b…e3ac1` | 115 MB fp16 |
| Depth Anything V2 Small (`onnx-community/depth-anything-v2-small`) | AI depth, runs automatically after the cut-out, result cached per photo in IndexedDB | Apache-2.0 | `4472b736…ca1b` (code loads `main`) | ~25 MB |

## The n0ise desktop (`desktop.html`)
Adds no third-party code, fonts, images or downloads. The window look is ported from the Rotten Orchard demo supplied by the project owner; icons and wallpapers are original SVG drawn in `src/desktop/icons.js`; sound is synthesised with Web Audio. Every app it hosts is a first-party page, and those pages keep the entries above.

## Deliberately not used
- RMBG-1.4 / RMBG-2.0: non-commercial licence.
- @imgly/background-removal: AGPL.
- ISNet ONNX conversions on the Hub: tagged AGPL-3.0.
- Depth Anything V2 Base/Large: CC-BY-NC.

## Notes
- MODNet scored poorly on non-person subjects in our check (IoU 0.43 to 0.54), so it is not the default.
- BiRefNet-lite failed on the test machine's WebGPU (storage-buffer limit) and ran out of memory on WASM, so it is opt-in only and never the default.
- SlimSAM (`Xenova/slimsam-77-uniform`, Apache-2.0) and MediaPipe Image Segmenter are verified permissive but not wired in yet; tap-to-pick uses colour region growing for now.

## Build tooling (not shipped to users)

| Tool | Version | Licence | Use |
|---|---|---|---|
| esbuild | 0.25.5 | MIT (verified in the package's LICENSE.md) | bundles `src/` into `assets/index.js` and `assets/studio.js`. Dev dependency only; three.js and Spark stay on their pinned CDN URLs via the import map. |

## Subject matte (Step 1)

| Item | Version | Licence | Use |
|---|---|---|---|
| @mediapipe/tasks-vision | 1.2.0 (published 2026-10-27), from jsDelivr | Apache-2.0 (`license` field of the package's package.json, read from the pinned version) | Image Segmenter for live person matting, in `seg.worker.js` (module worker, GPU delegate with CPU fallback). WASM files from the same pinned package (about 14 MB, cached by the browser). |
| selfie_segmenter.tflite (float16, folder `1`) | `https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite` | Apache-2.0 per Google's MediaPipe model documentation. **The model card PDF could not be machine-read here, so confirm the licence text before launch.** | Default person model, 256 px input, about 0.25 MB |
| selfie_multiclass_256x256.tflite (float32, folder `1`) | `https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite` | same as above, same caveat | Optional "Detailed" model, about 16 MB |

Model files are fetched once, kept with the Cache API (`n0ise-models-v1`) with visible progress, and are never uploaded anywhere: frames stay on the device. On mobile data (Save-Data, cellular, 2G/3G) the page asks before downloading.

## Added with the world editor and simulation

| Component | Version | Licence | Where it is used |
|---|---|---|---|
| Rapier (`@dimforge/rapier3d-compat`) | 0.14.0 (jsDelivr, pinned) | Apache-2.0 | Rigid-body physics in `src/sim.js`, loaded at runtime when Play is first pressed |
| `@modelcontextprotocol/sdk`, `ws`, `zod` | 1.12.1, 8.18.2, 3.25.30 | MIT | `tools/mcp` bridge only; not shipped to the browser |
| Kenney Starter Kits (FPS, City Builder, 3D Platformer): `assets/core/kenney/*.glb`, `*.ogg` | repo `main`, checked 2026-11-27 | MIT, (c) Kenney; copy at `assets/core/kenney/LICENSE.md` (from `KenneyNL/Starter-Kit-FPS`; the other two repos carry the same text) | Core weapons: first-person viewmodel (`src/core/weapons.js`) and the third-person hand prop (`src/core/guns.js`), plus levels and sounds. Stylised low-poly, redistribution permitted with the licence notice. |
| Weapon models `assets/core/weapons/*.glb` (pistol, revolver, SMG, rifle, repeater, shotgun, machete) | downloaded 2026-12-11 | CC0 1.0 (Quaternius; Pichuliru for the machete) | Core first-person and third-person weapons. Per-file sources in `docs/CORE_THIRD_PARTY.md`. |
| `assets/models/human.glb` | n/a | **Not stated. Supplied by the project owner; confirm the licence before launch.** | The "Human" object in the World tab |
| Poly Haven textures, HDRIs and models (`api.polyhaven.com`, `dl.polyhaven.org`) | n/a, fetched on demand, nothing bundled | CC0 1.0 | Material tab in 3D: photographed PBR texture sets and environment lighting; Build tab: furniture and props (`src/phmodels.js`); the home-page room (`src/room/world.js`) lazily fetches a few CC0 props (boombox, plant, bin, basket, clock, radio, pillows, spray cans, stool), and 17 of those same props are offered in Core's model library as `photo.*` (`src/core/roomprops.js`); authors are shown in the panel |
| Poly Haven HDRI `studio_small_09` (1k .hdr, by Sergej Majboroda) via `api.polyhaven.com` | n/a, fetched on demand by the Character editor's Cinematic quality tier only, never bundled; offline it falls back to the built-in room environment | CC0 1.0 | Image-based lighting for the portrait rig (`src/figure.js`). Skin pore detail, eye textures and the subsurface approximation are generated in code (`src/portrait.js`), no scan data or third-party textures. |
| `RGBELoader`, `RoomEnvironment` (three.js examples) | 0.187.0 (jsDelivr, pinned) | MIT | Material tab environments |
| `three-gpu-pathtracer` | 0.0.27 (jsDelivr, pinned) | MIT | Path-traced preview in the Material tab, loaded only when switched on |
| `KTX2Loader` and the Basis Universal transcoder (`examples/jsm/libs/basis`, three.js examples) | 0.187.0 (jsDelivr, pinned, same URL scheme as the Draco decoder) | MIT (three.js); Basis Universal transcoder Apache-2.0 | Reads KTX2 (Basis) textures in imported glTF models in 3D, loaded only when a model uses them (`src/gltfplus.js`) |
| `three-mesh-bvh` | 0.9.17 (jsDelivr, pinned) | MIT | Needed by the path tracer, same lazy loading |

## Character, Sculpt and pen (this batch)
No new dependencies. The Character page and Sculpt are our own code on three.js (MIT) with GLTFExporter from the same pinned three examples. We looked at M3-org Character Studio (MIT, VRM and trait packs) and chose not to bundle it: it needs large downloaded asset packs.

## MakeHuman core assets (Character creator 2.0)
- Source: https://github.com/makehumancommunity/makehuman at commit a8bc2d54ff0ac92e78ff71431b1023eda42bf482 (`makehuman/data`).
- Used: base mesh, skeleton, skin weights, modifier list, morph targets. Licence: **CC0 1.0** for assets (their LICENSE.md, section C).
- Not used: any MakeHuman program code (AGPL-3.0). `jontechlabs/makehuman-web` (AGPL-3.0) and `kblood/CharacterCreator` (GPL-3.0) were studied only.
- Packed by our own `tools/pack-human.mjs` into `assets/human/`.

## MakeHuman CC0 asset packs (hair, clothes, skins, brows, lashes)
- Packs: `makehuman_system_assets_cc0.zip` and `suits05_cc0.zip` from https://static.makehumancommunity.org/assets/assetpacks.html (each `.mhclo` header states: released as CC0 in September 2020).
- Not included: CC-BY packs (they would need attribution per author) such as suits03 and suits04.
- Packed by our `tools/pack-assets.py` (textures resized, hair and brows greyscaled so a tint colours them) into `assets/human/a/`.
- Balaclava, beanie, mask, headband, scarf and glasses are our own procedural shapes.

## Manifold, glTF Transform, three-mesh-bvh (modelling and assets)
- manifold-3d 3.5.5, Apache-2.0, https://github.com/elalish/manifold , loaded on demand from jsDelivr (Combine shapes).
- @gltf-transform/core and /functions 4.5.1, MIT, https://github.com/donmccurdy/glTF-Transform , loaded on demand (smaller GLB export).
- three-mesh-bvh 0.9.17, MIT, already used by the path tracer; now also accelerates picking on heavy meshes.

## Sketchfab (model browser)
The 3D model browser calls the Sketchfab Data API v3 from the visitor's browser. Models belong to their authors and carry their own Creative Commons licences, shown in the browser and in the import message. Nothing is bundled; the visitor supplies their own API token.

## Core runtime (vendored, bundled by esbuild; no CDN at runtime)
Checked 2026-11-28 against each package's own LICENSE and package.json.
- three 0.187.0, MIT, https://github.com/mrdoob/three.js : renderer, addons (GLTFLoader, TransformControls, post passes). Bundled into `assets/core.js`.
- @dimforge/rapier3d-compat 0.14.0, Apache-2.0, https://github.com/dimforge/rapier.js : physics; wasm embedded in the package, bundled into `assets/core.js`. (0.21.0 exists; kept at 0.14.0 so physics behaviour is unchanged. Upgrading is a separate, tested step.)
- fflate 0.8.2, MIT, https://github.com/101arrowz/fflate : `.n0project` zip import and export. Checked 2026-11-28.
- recast-navigation 0.44.0 (`@recast-navigation/core`, `generators`, `wasm`), MIT, https://github.com/isaac-mason/recast-navigation-js : navigation mesh, path queries and crowd steering (Recast and Detour by Mikko Mononen compiled to wasm; the upstream C++ is zlib licensed). Wasm inlined and bundled to `assets/nav.js`, loaded lazily on the first `nav.*` command (about 767 KB, 233 KB gzip, not part of the core bundle). Licence copied to `licenses/recast-navigation/LICENSE`. Checked 2026-12-12; published 2026-10-30.

`studio-app/vendor/three.mjs` is rebuilt from the pinned three.js 0.187.0 (MIT, licence copied beside it) by `node tools/build-studio-three.mjs`: only the pieces Studio's Spatial renderer needs, tree-shaken.

## Design server (tools/design, optional, runs on your machine or host)
No npm dependencies: MCP (JSON-RPC over HTTP and stdio), REST and the link routes are plain Node. The headless preview uses Playwright (Apache-2.0), resolved from `PLAYWRIGHT_MODULE` or `node_modules`; it is a tool for the server, not a dependency of the site. Image generation calls the OpenAI Images API (`gpt-image-1`, transparent PNG) with a server-side `OPENAI_API_KEY`, only when asked.

## SDF modelling (src/sdf, original code)
No dependency. The distance formulas for the primitives and the polynomial smooth minimum are public formulas by Inigo Quilez (https://iquilezles.org/articles/distfunctions/, https://iquilezles.org/articles/smin/); the code is written for n0ise. The surface-nets mesher follows the published algorithm (Gibson 1998; Mikola Lysenko's 0fps write-up). Credit only, nothing is copied.

## Map (src/geomap.js, src/geomap-ui.js, src/core/mapimport.js, original code)
No dependency and no code copied. The idea (pick a place, pull open data in the browser, build a 3D city) follows **OpenGeoWorld** by Urban Geo Analytics, MIT licence, https://github.com/perezjoan/opengeoworld (itself based on awe by oncyber, MIT). We read its README and approach; the projection, parsing and geometry here are our own, smaller reimplementation.
Data at run time, fetched by the user's browser, no key: **OpenStreetMap** map data © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright) through the Overpass API and Nominatim search, plus OSM raster tiles for the small picker map; **Terrarium elevation tiles** (Mapzen, hosted as AWS open data, https://registry.opendata.aws/terrain-tiles/). Generated geometry is a derived database: keep the attribution when you share it. `data/geomap-sample.json` is synthetic and not OSM data.

## Horde (projects/templates/horde, original code)
No new dependency. Hero characters reuse the MakeHuman CC0 assets already in the repo (`src/human.js`). Guns are built procedurally from primitives, all sounds are synthesised at runtime, textures are generated on canvas. Nothing was downloaded.
- Procedural hair cards, skin layers and tattoos (src/hairgen.js, src/skinlayers.js): our own code, no new third-party assets.

## Rust engine (engine/, built to assets/engine/*.wasm by tools/engine/build.mjs)
Direct crates, all pinned exactly in `engine/Cargo.toml` and locked in `engine/Cargo.lock` (79 packages in the wasm build, all MIT and/or Apache-2.0 or Zlib); licence texts for the direct crates are copied to `engine/licenses/`. Each has one job: **glam** 0.29.2 (vectors, matrices, quaternions for the scene store), **bytemuck** 1.21.0 (safe slice-to-byte casts for GPU uploads), **serde** 1.0.217 and **serde_json** 1.0.138 (scene serialization and GPU capability reports), **wasm-bindgen** 0.2.130 and **wasm-bindgen-futures** 0.4.80 (JS/WASM interop; the CLI is pinned to the same version), **wgpu** 24.0.5 (WebGPU: device, compute pipelines; WGSL is passed to the browser, no shader translator is linked into the wasm), **web-sys** 0.3.107 (canvas handle for the WebGPU surface; already a dependency of wgpu), **pollster** 0.4.0 (dev only: blocks on wgpu futures in native tests). Not used yet: Rapier in Rust (Rapier 0.14.0 for JS stays the physics engine) and Rayon (threads need cross-origin isolation, which GitHub Pages cannot send).

## Table Mountain hike (Core open world, Cape Town)
| Item | Source | Licence | Use |
|---|---|---|---|
| Platteklip Gorge route: 334 vertices, 2054 m, OSM ways 23750040, 221908338, 479583040, 221908339 | OpenStreetMap, © OpenStreetMap contributors, https://www.openstreetmap.org/copyright | ODbL 1.0 | `data/world/za/capetown/summit.json`, decoded from the SUMMIT field-lab preview by `tools/world/summit_import.mjs`. Derived database: keep the attribution when you share it. |
| Elevation under the mountain | AWS Terrain Tiles / Terrarium (SRTM about 30 m, resampled to 10.4 m in the Cape Town tiles); attribution https://github.com/tilezen/joerd/blob/master/docs/attribution.md | public and open sources, see the link | Real heights. Rock relief, sandstone terraces, plants, rocks, tread and steps are synthesised on top (`mountainDetail` in `terrain.js`); see `docs/SUMMIT.md`. |
| Cableway stations, summit point, photo spots, scrambles, wildlife | designed for this game | MIT with the repository | Placed by hand against the DEM. Positions are approximate and labelled inferred, not surveyed. |

## Core city: CC0 PBR textures (assets/core/tex/*.webp)
Downloaded from ambientCG (https://ambientcg.com, all assets CC0 1.0) on 2026-12-10 at 1K JPG, then reduced offline with ImageMagick/cwebp to ONE packed RGB webp per set: R = albedo luminance (normalised to a mean of 0.8, so each material's own base colour still tints it), G = roughness, B = displacement (used as a height field for the normal perturbation in the shader). Total 640 KB. The packed files are derived data, not the originals; the originals were not kept in the repo.
| file | source asset | author / licence |
| --- | --- | --- |
| `asphalt.webp` (1024x1024) | Asphalt031 https://ambientcg.com/a/Asphalt031 | ambientCG, CC0 1.0 |
| `concrete.webp` (1024x512) | Concrete034 https://ambientcg.com/a/Concrete034 | ambientCG, CC0 1.0 |
| `brick.webp` (1024x512) | Bricks105 https://ambientcg.com/a/Bricks105 | ambientCG, CC0 1.0 |
| `plaster.webp` (1024x512) | PaintedPlaster017 https://ambientcg.com/a/PaintedPlaster017 | ambientCG, CC0 1.0 |
Looked at and rejected: PavingStones070 and PavingStones131 (moss in the joints, which would put green on pavement), RoofingTiles014A (flat, no usable relief at city distances).

## Core city: CC0 street props (assets/core/props/*.glb)
Poly Haven models (https://polyhaven.com, all assets CC0 1.0), downloaded as 1K glTF on 2026-12-10, decimated to a few thousand triangles in Blender 4.2 (Decimate collapse), textures resized to 512 px, exported as plain GLB with JPEG textures (no extensions, no Draco). Total about 1.2 MB. If they fail to load the city draws its box props instead.
| file | Poly Haven asset | author | triangles (source -> shipped) |
| --- | --- | --- | --- |
| `painted_wooden_bench.glb` | Painted Wooden Bench | Kirill Sannikov | 630 -> 630 |
| `metal_trash_can.glb` | Metal Trash Can | GurJas Studios | 13 960 -> 2 494 |
| `fire_hydrant.glb` | Fire Hydrant | Gonçalo Felício | 86 316 -> 2 488 |
| `sofa.glb` (Sofa 02) | https://polyhaven.com/a/sofa_02 | Kirill Sannikov | 2 728 as shipped |
| `chair.glb` (Painted Wooden Chair 01) | https://polyhaven.com/a/painted_wooden_chair_01 | Kuutti Siitonen | 724 as shipped |
| `table.glb` (Painted Wooden Table) | https://polyhaven.com/a/painted_wooden_table | Kirill Sannikov | 600 as shipped |
Also conditioned but not shipped (not wired in): street_lamp_02 (Josh Dean), painted_wooden_nightstand and painted_wooden_cabinet (Kirill Sannikov), potted_plant_04 and planter_box_01 (James Ray Cock; the planter reads as an empty crate, so it was dropped).
The three interior pieces replace the box sofa, wooden chairs and uncloth tables inside generated enterable buildings; their collision stays the old box shapes. Poly Haven has no vehicle models, and its trees are 1.7 to 17 million triangles each (decimating them destroys the foliage), so no vehicle or tree model is shipped.
- Quaternius Universal Animation Library (standard, free), CC0 1.0, https://quaternius.itch.io/universal-animation-library, taken from https://github.com/J-Ponzo/gltf-universal-animation-library at commit e24c23c (CC0): 27 humanoid clips (idle, walk, jog, sprint, crouch, jump, swim and others) baked offline by `tools/clips/bake-ual.mjs` into `assets/core/clips/ual.json` (Euler tracks for n0ise Core's own 16-bone rig, root motion removed). Licence copy in `licenses/quaternius-ual/LICENSE`. The source gltf is not bundled.

- Neural-Net library `assets/neural/` (362 props, 63 bodies): CC0 1.0. Quaternius (https://quaternius.com, from https://github.com/trebeljahr/quaternius-showcase at commit e47a86c) and Kay Lousberg / KayKit (https://kaylousberg.com, from https://github.com/KayKit-Game-Assets at commits pinned in `tools/neural-net/picks.mjs`). Per-file maker, licence and source in `assets/neural/library.json`; notes in `assets/neural/LICENSE.md`.

## Modeling language: Sculta, studied only (nothing used)
Sculta (https://github.com/wrong-nebula/sculta, GPL-3.0) is a headless Rust 3D modeling engine for agents. It was read and its ideas were noted. **No Sculta code, WASM, npm package, example or documentation text is in this repository.** Its licence is GPL-3.0, so copying anything would bind this project; `src/model/` is written from scratch from the ideas below and is MIT with the repository. No dependency was added for it.
Ideas taken (as ideas): a compact pipe syntax for solids; semantic face and edge selectors instead of indices; strict, watertight booleans that fail with a clear message instead of repairing silently; a lint pass (size, manifold, wall thickness, contact and clearance between parts); `on` and `align` placement; named parts and PBR materials carried through to GLB; an evaluator an agent can call as a pure function. The syntax, the CSG (BSP on convex polygons), the bevel, shell and lint code, and the ten examples are our own.
Agent tooling added on top (renderer, CLI, parts registry, gallery) is also our own code: the PNG writer, software rasteriser and SVG blueprint use no library and no Sculta material. No dependency was added.

### Character • MakeHuman Community fitted collections

The [MakeHuman Community asset packs](https://static.makehumancommunity.org/assets/assetpacks.html) supply 42 additional meshes in the first batch, more in the second, and 81 dresses, skirts, outfits and hats in the third (packs dress01, dress02, dress03, skirts02, suits03, hats03, hats04). See [item credits and archive hashes](docs/CHARACTER_ASSETS.md) and the machine-readable sources in `assets/human/library.json`. Elvaerwyn's Hair 02 entries are **CC BY**. Preserve author, original link, licence and modification notices in derivatives. The included entries from Shirts 01, Pants 01, Shoes 01, Hats 01 and Glasses 01 are CC0. Original topology was triangulated, bound to the n0ise rig and packed into binary buffers. Textures and preview thumbnails were resized and re-encoded, and hair colour was processed for tinting. No MakeHuman program code was imported.

## Photoshop files (Studio)
Vendored, loaded only when a PSD is opened or saved: **ag-psd 34.2.3** (MIT, Copyright (c) 2016 Agamnentzar, https://github.com/Agamnentzar/ag-psd; published 2026-11-22) as `studio-app/vendor/ag-psd.min.js`. It is the package's own `dist/bundle.js` minified with esbuild, no code changed, and it contains **pako 2.1.0** (MIT AND Zlib) and **base64-js 1.5.1** (MIT). Licence texts: `licenses/ag-psd/LICENSE`, `pako-LICENSE`, `ZLIB-NOTICE`, `base64-js-LICENSE`. See `docs/STUDIO_PSD.md`.

### South Africa metro data

Building outlines in and around Blouberg that OpenStreetMap does not have come from **Overture Maps** (release 2026-12-16.0), ODbL 1.0 (https://docs.overturemaps.org/attribution/): © OpenStreetMap contributors, Microsoft, Esri Community Maps contributors, Google Open Buildings. They are marked `ov:1` in `data/world/za/capetown/`.

Cape rail and runway geometry and street-derived game sites in `cape-life.json`, Johannesburg and Durban street packs, N3 corridor roads and itineraries, place names, stations and landmark locations in `data/world/za` include [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data from [Geofabrik South Africa](https://download.geofabrik.de/africa/south-africa/index.html), extract `south-africa-261219.osm.pbf`. The derived map database is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See `docs/WORLD.md` for the import steps. Elevation uses AWS Terrain Tiles in Terrarium format with [source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

### South Africa country data

`data/world/za/country/` (streets, building footprints, land areas and named places for the whole country) is a derived database of [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data from the [Geofabrik South Africa](https://download.geofabrik.de/africa/south-africa/index.html) extract `south-africa-261121.osm.pbf`, made by `tools/world/country.py`. It is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

### South Africa traffic models

[Kenney Car Kit 3.1](https://kenney.nl/assets/car-kit) by Kenney is [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [source mirror at 153591d](https://github.com/Arslan12216775/kenney_car-kit/tree/153591d606970058a4d0e44aeadf435c2d3f89ed) supplied the sedan, hatchback-sports, truck, delivery and van OBJ files and colour atlas. The [licence](assets/core/kenney/car-kit/License.txt) is included. The derived `traffic.json` stores normalised vertex coordinates in thousandths, followed by triangles with sampled RGB or a paint mask and three vertex indices. The game scales each body to its traffic dimensions and applies instance paint.

`data/world/za/venues/` (runways, aprons, piers, pontoons, motor circuits and their names) and `data/world/za/coast.json` are derived databases of [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data from the same Geofabrik extract, made by `tools/world/venues.py` and distributed under ODbL 1.0. The harbour water in the Cape Town and Durban tiles is cut from that coastline by `tools/world/harbours.mjs`.

`data/world/za/relief/` and `national_dem.bin` are ground heights resampled from [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Terrarium; SRTM over South Africa, GEBCO at sea), attribution: https://github.com/tilezen/joerd/blob/master/docs/attribution.md. Made by `tools/world/relief.py`.

Building heights marked `hs: "estimate"` in `data/world/za/{capetown,johannesburg,durban}` are derived from [Google Research Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/) v1 (2023), offered under CC BY 4.0 or ODbL 1.0 and used here under ODbL 1.0. Contains modified Copernicus Sentinel data. Made by `tools/world/heights.py`.

### South Africa production kits (supplied by the project owner)

`assets/world/brands.webp` packs forty of the ninety-seven fictional brand cards in the owner's *SA Complete Production Kit*: original n0ise concept artwork, text outlined from typefaces under the SIL Open Font Licence (no font file is shipped). `tools/world/brands.py` builds it. The minibus taxi, the police double-cab, the pavement stalls and the cable car follow the look of the owner's *Refined Vehicles*, *Iconic Hero Assets* and *Production Kit* models, but are built again in code (`src/core/carlivery.js`, `projects/templates/open-world/market.js`, `cableway.js`); no kit mesh is shipped. No maker's, operator's or police service's real badge is used.

assets/place/capetown.json: roads © OpenStreetMap contributors, Open Database License (ODbL) 1.0, https://www.openstreetmap.org/copyright. Derived from the map tiles in data/world/za by tools/place-pack.mjs.

`assets/neural/web-day.json`: titles, short descriptions and opening sentences of about a hundred articles from [Wikipedia](https://en.wikipedia.org), by their contributors, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cut short; view counts from the Wikimedia Analytics API (CC0). Neural-Net's Open City also reads Wikipedia and Wikimedia Commons live from the visitor's browser and names the source, maker and licence beside what it shows.

## Neural-Net Halls: live sources

Nothing here is copied into the site except short lists of titles and addresses. Every item links back to where it is kept.

- Films: public-domain films hosted by Wikimedia Commons, found through Wikidata (`assets/neural/films.json`, checked 2026-12-31). Each has its own page and statement on Commons, linked in the programme.
- Books: texts from English Wikisource (`assets/neural/books.json`), public domain or CC BY-SA 4.0 as marked on each page.
- Art: The Metropolitan Museum of Art Open Access, CC0 (`assets/neural/art.json`).
- Weather: Open-Meteo.com, CC BY 4.0. Free for non-commercial use; a commercial launch needs their paid plan.
- Coastlines: Natural Earth 1:110m land, public domain, from world-atlas 2.0.2 (`assets/neural/land.json`).
- Earthquakes: United States Geological Survey feeds, public domain.
- Space station position: wheretheiss.at.
- Homepage Lane: the official Hacker News API. Comments belong to the people who wrote them, are shown as plain text with their names, and link back.
- Radio: station list from Radio Browser, public domain. Sound plays straight from each station.

## Core / MZANZI recorded ambience
- Eight CC0 1.0 field-recorded game sound samples from Freesound contributors
  Sadiquecat, alppdcjr12, soundofsong, microman502, billgrip, TheLittleCrow,
  Iridiuss, and soundjoao. Source pages, direct
  sample provenance, edits, licensing, credits and hashes:
  [assets/core/recordings/README.md](assets/core/recordings/README.md).
- No new library, music, or external playback service; procedural fallback
  remains available in Core's existing Web Audio graph.
