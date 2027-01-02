# n0ise

![n0ise. Independent creative systems. Make one thing. Take it somewhere else.](docs/media/n0ise-overview.svg)

**A browser-native creative suite for graphic design, live visuals, procedural art, 3D, and playable worlds.** Keep the work editable where each handoff supports it: a sketch can become geometry, a model can become artwork, and an asset can end up in a game.

[**Open n0ise**](https://n0ise.art) · [What's shipped vs. what's in development](docs/DECEMBER_BUILD.md) · [Feature and code map](docs/PRODUCT_STATUS.md) · [Developer / agent entry points](AGENTS.md)

## Choose a workspace

| Make | Start here | What to try |
| --- | --- | --- |
| **Artwork** | [Studio](https://n0ise.art/studio) | Start a poster with editable type, shapes, photo masks, adjustments, artboards, Graph, and Timeline. Open PSD, PDF-compatible AI, SVG and PDF; [save layered PSD](docs/STUDIO_PSD.md) within format limits. |
| **Live images** | [Camera](https://n0ise.art/effects?cam=1) · [Effects](https://n0ise.art/effects) | Apply and adjust looks on a sample, camera feed, photo, or video where browser support allows. |
| **Procedural art** | [Lab](https://n0ise.art/lab) | Run a p5 sketch, generate editable vectors, and publish compatible geometry to 3D. |
| **Objects & people** | [3D](https://n0ise.art/3d) · [Character](https://n0ise.art/character) | Model, import, light and paint a scene; draw in Sigil; shape, pose and dress characters. |
| **Ideas & links** | [Board](https://n0ise.art/board) · [Nodes](https://n0ise.art/nodes) | Arrange references on an infinite board or inspect cross-workspace links. |
| **Playable worlds** | [Core](https://n0ise.art/core) | **Desktop-web beta.** Build, direct, test, save and package games. Try Blank, a template, or streamed South Africa; capabilities differ by route. |
| **Explore** | [Room](https://n0ise.art/?room) · [Orchard OS](https://n0ise.art/desktop) | Explore an interactive desktop-web room or launch the tools in a windowed workspace. Neither is a native macOS app. |

## Core · real-time engine showcase

| The Archive · early-web atmosphere | First Light Reservoir · calibrated photographic light |
| --- | --- |
| [![A shadowed vaulted gallery with warm practical lighting, reflective floors and a dark central runner.](docs/media/core-showcase/archive.jpg)](docs/media/core-showcase/early-web-before-after.jpg) | [![An open-air reservoir with monumental bronze sculptures, textured paving, water and long directional shadows.](docs/media/core-showcase/first-light-reservoir.jpg)](docs/media/core-showcase/reservoir-before-after.jpg) |

These are **actual browser-engine frames**, not AI-generated concept art. The Archive uses a deliberately early-CGI raster profile; First Light Reservoir uses calibrated exposure, material response and directional shadowing. Both are authored Neural-Net worlds built on Core/FilmKit. Select an image for its matched-camera comparison. The engine also has an independent offline path tracer (see below); these realtime frames are not presented as full path tracing.

[More visual proof and reproducible techniques](docs/media/core-showcase/README.md) · [Open Core](https://n0ise.art/core.html) · [Neural-Net](https://n0ise.art/neural-net.html)

[![Real-time low-angle forest floor material study: textured bark, ochre mushrooms, weathered stones, fallen leaves and blades of grass.](docs/media/core-showcase/forest-floor-live.jpg)](docs/media/core-showcase/README.md#forest-floor--real-time-material-study)

**Forest floor · real-time FilmKit geometry.** A new browser-rendered close-up of actual bark, earthen ground, weathered rocks, grass and mushroom meshes. [The editable scene](docs/media/core-showcase/forest-floor-study.json) and [more angles](docs/media/core-showcase/README.md#forest-floor--real-time-material-study) use the existing live WebGL geometry and materials with camera-dependent detail; this is a stylized material study, not a photograph or a MZANZI location.


## Worlds and film · rendered by n0ise

[![The word n0ise in polished gold letters on a studio floor with a bench, chrome and glass spheres and a red ball.](docs/media/film/n0ise-gold.jpg)](docs/FILM.md)

Every picture here is geometry, materials and light made by n0ise's own path tracer (Rust, compiled to WebAssembly). No image generator, no downloaded scenes. One short JSON file describes a place, the things in it, the weather and the camera shots:

```json
{"place": "forest", "time": "golden hour", "things": [{"kit": "car", "at": [2, 0]}], "shots": [{"on": "car", "move": "orbit", "lens": 50}]}
```

```bash
node tools/n0.mjs film render world.json --out world.png
node tools/n0.mjs film render world.json --out world.mp4
```

![Nine places from the same tool: an autumn forest, a downtown, snowy mountains, a harbour, a coast, desert dunes, a moon base, a living room and a meadow.](docs/media/film/places.jpg)

### Material and world detail

| Autumn forest · bark, mushrooms & leaf litter | Meadow · dense grass geometry |
| --- | --- |
| [![Orange autumn foliage, textured trunks, small mushrooms, leaf litter, grass and rocks on the earth.](render-files/forest.png)](render-files/forest.png) | [![Dense individually modelled grass blades across a sunlit meadow.](render-files/meadow.png)](render-files/meadow.png) |

| Rocky coast · weathered stone & sand | Harbour · docks, water & working buildings |
| --- | --- |
| [![Weathered coastal rocks, rippled sand, sparse beach grass and the ocean.](render-files/coast.png)](render-files/coast.png) | [![Working harbour with concrete docks, boats, timber railings, warehouses and freight containers.](render-files/harbour.png)](render-files/harbour.png) |

These four are **original Film path-tracer outputs**, not screenshots of MZANZI gameplay. Each is made from an editable [world scene file](render-files/README.md) and the existing Film geometry/material kit; the full-size pictures are linked. The same authored material and geometry families can be used in the live Core/3D workflow where the real-time budget permits.


| A cutscene, shot 1 | The same cutscene, shot 2 |
| --- | --- |
| ![A police car follows a red car down a wet brick street at night, seen from above.](docs/media/film/rain-chase-opening.jpg) | ![The red sports car close up, headlights on, neon signs blurred behind it.](docs/media/film/rain-chase-hero.jpg) |

- **By hand:** [3D](https://n0ise.art/3d) → **World**. Pick a place, tap things into it, set the shots, then render or save a movie. It works on phones.
- **By an agent:** `n0 film guide` prints the whole format on one page. Over MCP it is `n0_film_guide` and `n0_film`.
- **In a game:** in Core, `{"cmd":"film.world","spec":{"place":"street","time":"night"}}` builds the same scene live, with ground and walls you can bump into. `film.still` path-traces what the camera sees. Ten finished places (forest, mountains, coast, harbour, moon base and more) are under **Create** in Core, or `{"cmd":"film.place","name":"forest"}`.

The pictures, scene files and 3D models are in [render-files](render-files/README.md), free to use in other projects.

**In 3D:** faces, edges and points with move, turn and size handles; slice, bridge, join, smooth and fill; flat front, side and top views; line up, space, stack, measure; and
**Draw a shape**, where an outline drawn with a finger is spun into a vase or pushed out into a sign. See [docs/3D_EDIT_MODE.md](docs/3D_EDIT_MODE.md).

![Eight Lab sketches: a night city flight, mountains, clockwork, a kaleidoscope garden, a growing maze pattern, a flock drawn as ribbons, bubbles and a flag.](docs/media/film/lab-sketches.jpg)

**In Lab and Effects:** 41 new simulations and worlds as editable p5 code, eight vector families with sixteen logo marks, sixteen effects from snowfall to a neon sign, and 32 more
screens and cameras in Hardware.

The full guide is [docs/FILM.md](docs/FILM.md); the cutscene is [examples/film/rain-chase.json](examples/film/rain-chase.json).

## How the work travels

![Lab makes a vector, sketch or form; a compatible result travels into 3D, then to Studio or Core. Board collects references and Library links supported assets.](docs/media/n0ise-workflow.svg)

Try **Lab → 3D** to turn a compatible sketch into geometry. Save the editable 3D project before exporting. In **Studio**, supported Library graphs and images can be placed with a link: update explicitly or **Save as new** to keep a variation. A rendered PNG, a GLB and a native project preserve different things. See the [build and verification notes](docs/DECEMBER_BUILD.md) before relying on a particular handoff.

## Featured study · VESPER-07

[![An ivory n0body with three plus eyes inside a brass signal vault, surrounded by fern fronds above a velvet inset.](docs/media/vesper-07-hero.webp)](docs/media/vesper-07-open-vault.webp)

**The Fern Vault** is a fictional signal instrument with a dithered porcelain ghost, curved fern fronds, and a velvet table. Built with the n0ise Model CLI, then lit and rendered in n0ise 3D. [How it was made](docs/GALLERY.md#featured--vesper-07) · [Full-size render (WebP)](docs/media/vesper-07-open-vault.webp).

## Featured study · AFTERIMAGE / Receiver 03

[![n0body in n0ise Lab, surrounded by 27 signal rings with the p5 editor open.](docs/media/afterimage-lab.jpg)](docs/GALLERY.md#featured--afterimage--receiver-03)

One ghost, three treatments: a live Lab sketch, an original pocket receiver built and previewed with the n0ise CLI, and a companion vector poster. [See the three outputs side by side](docs/GALLERY.md#featured--afterimage--receiver-03).

## See it in use

[![An editable n0body poster in Studio, with the layer list and inspector visible.](docs/ui/after-studio/design-opened-in-studio.png)](docs/GALLERY.md#01--studio)

| 3D Blank · Sphere | Core Blank / Editor · Placed object |
| --- | --- |
| [![The selected n0body Reference Sculpt with dithered folds and three plus eyes in the 3D editor.](docs/media/3d-reference-sculpt.jpg)](docs/GALLERY.md#02--3d) | [![A sparse Core editor scene with an object on its grid.](docs/ui/xmb/desktop-3-editor.png)](docs/GALLERY.md#03--core-blank--editor) |

| n0body in Effects | Drawn in Sigil |
| --- | --- |
| [![n0body graded with Cross Process in the Effects editor.](docs/media/effects-ghost-preview.jpg)](docs/GALLERY.md#05--effects) | [![A chrome n0body drawn on the Sigil canvas.](docs/media/sigil-ghost-drawing.jpg)](docs/GALLERY.md#07--sigil) |

[**See the full product gallery**](docs/GALLERY.md) for Studio Graph, Lab, Camera, Effects, Sigil, Character, HUMAN, Board, Nodes and Room, plus the Midnight Mischief CLI model. The gallery distinguishes current editor captures, archived shots, CLI views, and rendered artwork.

## Run from a checkout

The public site serves static files. Visitors do not need Node, Rust, or a build step. To work locally, serve the repository root over HTTP rather than opening the HTML through `file://`:

```sh
python3 -m http.server 8000
# Open http://localhost:8000/hub.html
```

For changes to bundled JavaScript, use Node 22 (as CI does), run `npm ci` and `npm run build`. Edit the source, not the generated bundles. The [current code map](docs/PRODUCT_STATUS.md#code-map-and-build) covers what ships statically, what must be rebuilt, and which workflows have tests. An installed web app is not a native iPhone/App Store build.

## Developer references

- [Core game authoring](docs/GAMEDEV.md), [route capability matrix](docs/CORE_CAPABILITIES.md), [Scout / Direct / Play](docs/DIRECT.md), and [scene APIs](AI.md)
- [Studio design API and MCP](docs/design-api.md) and [n0ise LINK for ChatGPT](docs/CHATGPT_LINK.md)
- [Plugins and tools](PLUGINS.md), [AI plugin guide](docs/ai-plugin-guide.md), and [Studio adjustment plugins](docs/STUDIO_PLUGINS.md)
- [Creator kit](docs/creator-kit/README.md): `.n0world` ([file format](docs/N0WORLD_FORMAT.md)), [editable procedural vectors](docs/creator-kit/vector-guide.md), [procedural forms](docs/creator-kit/form-guide.md), and the [text-to-model CLI](docs/MODELING_AGENT.md)
- [Licensing](LICENSE) and [third-party code and asset credits](THIRD_PARTY.md). Model catalog entries can have their own terms; preserve attribution and check the license before redistributing an asset.

## Page addresses

The public site shows clean addresses: `/studio`, `/3d`, `/lab`, `/board`, `/character`, `/core`, `/effects`, `/hub`. GitHub Pages serves `lab.html` at `/lab`, so the files keep their names and every old `.html` address still works; a small script in each page (written by `tools/build.mjs`) hides the `.html` in the address bar, and `?query` and `#hash` are kept. Two pages differ from their file: `/studio` is `studio-app.html` and `/3d` is `3d.html` (it was `studio.html`; the build writes `studio.html` as a copy of the editor and sends the old `studio.html` address to `3d.html`). Locally, use the `.html` names. `node tools/clean-url-test.mjs` checks all of this over https with Pages rules. `sitemap.xml`, `robots.txt` and the canonical and share tags are generated by the build too.
