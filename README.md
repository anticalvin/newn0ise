# n0ise

**A browser-native creative suite and game engine for making artwork, live visuals, 3D scenes, characters, and playable worlds.**

[Open n0ise](https://n0ise.art) · [Current features and development status](docs/PRODUCT_STATUS.md) · [Developer and agent entry points](AGENTS.md)

n0ise is a collection of connected workspaces. Make a layered poster in Studio, build an effect around live footage, write a procedural sketch in Lab, model an object in 3D, or walk through a scene in Core. Supported handoffs carry editable data or a model snapshot, not just a screenshot; capabilities vary by route and asset type.

| Start here | What you can do |
| --- | --- |
| [Studio](https://n0ise.art/studio-app.html) | Compose with editable type, vectors, images, artboards, adjustments, masks, procedural Graph and a timeline. |
| [Camera](https://n0ise.art/effects.html?cam=1) / [Effects](https://n0ise.art/effects.html) | Shoot through live looks, or process existing photos and video. |
| [Lab](https://n0ise.art/lab.html) | Write and run p5 sketches, generate editable vectors and build procedural forms. |
| [3D](https://n0ise.art/studio.html) / [Character](https://n0ise.art/character.html) | Model, import, light, paint and stage objects; customize a character, pose it and dress it. |
| [Board](https://n0ise.art/board.html) / [Nodes](https://n0ise.art/nodes.html) | Collect references and sketch on an infinite canvas, or inspect cross-workspace links in Nodes. |
| [Core](https://n0ise.art/core.html) | **Desktop web beta.** Build, play, direct and package 3D game projects. World and cinematic features differ by route. |
| [Room](https://n0ise.art/?room) / [Desktop](https://n0ise.art/desktop.html) | Enter the interactive desktop-web room or use the windowed workspace and file launcher. |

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
- [Creator kit](docs/creator-kit/README.md): `.n0world`, [editable procedural vectors](docs/creator-kit/vector-guide.md), [procedural forms](docs/creator-kit/form-guide.md), and the [text-to-model CLI](docs/MODELING_AGENT.md)
- [Licensing](LICENSE) and [third-party code and asset credits](THIRD_PARTY.md). Model catalog entries can have their own terms; preserve attribution and check the license before redistributing an asset.
