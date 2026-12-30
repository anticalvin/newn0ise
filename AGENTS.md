# Agents: start here
n0ise Core is a no-build web game engine (three + Rapier, bundled by `node tools/build.mjs`). Work in `src/core`. Phone-first.

- Making a game: read [docs/GAMEDEV.md](docs/GAMEDEV.md). Everything is `n0.exec({cmd,...})`; `{"cmd":"describe"}` lists the commands.
- Working on Neural-Net / LOVE IS NOT A DOWNLOAD: first read its [scoped production guide](projects/templates/neural-net/AGENTS.md), [visual atlas](docs/neural-net/visual-atlas/README.md) and [quality gates](docs/neural-net/visual-atlas/QUALITY-GATES.md). Review the actual world captures and preserve the inhabited-web design standard.
- Improving Core or porting capabilities between templates: read [Core unification](docs/neural-net/second-reality/CORE-UNIFICATION.md), [runtime source map](docs/neural-net/second-reality/CORE-UNIFICATION-SYSTEMS.md), [art and rendering map](docs/neural-net/second-reality/CORE-UNIFICATION-ART.md) and [visual recipes](docs/neural-net/second-reality/CORE-RENDERING-RECIPES.md). Extract tested reusable capabilities instead of copying whole game controllers; keep each experience's art, data and authority distinct.
- Before creating or importing a model: search the [asset reuse index](docs/ASSET_REUSE_INDEX.md) for existing Core, Film, MZANZI, Neural-Net, Character and Room assets, exact IDs, source paths, licensing, and runtime readiness. Reuse the existing libraries rather than duplicating asset packs.
- Art-direct Neural-Net districts and meaningful liminal journeys with [Dreams, presence and place](docs/neural-net/second-reality/DREAMS-PRESENCE-AND-PLACE.md) and the [liminal city visual atlas](docs/neural-net/visual-atlas/liminal-city-visual-atlas/README.md). Treat each existing district’s topology, elevation, materials, light, sound and activities as original design commitments.
- Making any picture, movie or design from one JSON recipe (sketch, 3D, effects, text): `node tools/n0.mjs guide`. Details: [docs/AGENT_PLUGIN.md](docs/AGENT_PLUGIN.md)
- Making a whole world, cinematic shots or a cutscene movie (streets, forests, cities, cars, people, weather, camera moves) from one JSON file: `node tools/n0.mjs film guide`, then `film new street --out scene.json` and `film render scene.json --draft`. Look at the sheet, fix, repeat. Details: [docs/FILM.md](docs/FILM.md)
- Making 3D models from text (any page, Node CLI, Core): [docs/MODELING_AGENT.md](docs/MODELING_AGENT.md), index in [llms.txt](llms.txt). `node tools/model.mjs guide`, then `new`, `build`, `view`, `review`; older form `node tools/model.mjs script.pipe --render x.png` builds and shows you the result with no browser.
- Scene API: [AI.md](AI.md). Overhaul programme order and status: `docs/CORE_OVERHAUL.md`. Engine map and status: `docs/ENGINE_MAP.md`, `docs/ENGINE_ROADMAP.md`, `docs/INTERACTION.md`.
- Rebuild after editing `src/`: `node tools/build.mjs` (commit the bundle and cache-bust hashes).
- Tests: `npm run test:project <id>` (gameplay of one starter), `node tools/core-smoke.mjs <prefix>:` (one group), `npm run check:cycles`, `npm run check:projects`, `npm run docs:gamedev` (regenerates the vocabulary tables).
- Authoring programme (PROJECT CORE): [docs/CORE_ARCHITECTURE.md](docs/CORE_ARCHITECTURE.md), [capability ledger](docs/CORE_CAPABILITY_LEDGER.md), [resource model](docs/CORE_RESOURCE_MODEL.md), [roadmap](docs/CORE_AUTHORING_ROADMAP.md), [technology assessment](docs/CORE_TECHNOLOGY_ASSESSMENT.md). Rule: if CORE can do it, a creator can author, save and publish it from the editor. Resources have guids (`resource.*` commands); prefab parameters of type `asset` are tracked as dependencies; tests: `node --test tools/resources-test.mjs`, `node tools/core-smoke.mjs resources:`.
- Rules: never delete Studio, Effects, Lab, Nodes or Character pages; entities stay plain JSON; no new dependency without a pinned version, copied LICENSE and a `THIRD_PARTY.md` line; keep Working / Approximated / Planned tables honest.

## Parked features
Parked features are hidden and frozen: **do not update, refactor or fix them, and skip them in audits and tests unless the user asks.** List, locations and how to re-enable: [docs/PARKED.md](docs/PARKED.md) (flags in `ui/parked.js`). Currently parked: Build a game.

## Mobile
Phones and narrow screens get only the launcher (`desktop.html`); the room, intro and Core (and After Hours, Physics, SOMA) are desktop only and redirect there. Shared check: `ui/device.js` (`window.n0Device.mobile`; `?desktop=1` / `?mobile=1` to force). New pages that need WebGL, Core or the room add `<script src="ui/device.js" data-gate></script>` in `<head>`; do not load room, Core or three.js bundles on mobile.

## Core: Scout, Direct, Play
Authoring (scenes, sequences) and engine work are separate: change a project through `direction.*` commands, change the engine in `src/core`. Details: [docs/DIRECT.md](docs/DIRECT.md), routes: [docs/CORE_CAPABILITIES.md](docs/CORE_CAPABILITIES.md) (generated; ask the app with `capabilities`).
- Ownership: input and session `src/core/engine/session.js` (owner stack; `viewfinder` is transparent, `sequence` and `direct` are pushed) · runtime `sequence.js`, `stage.js`, `projects/templates/first-light/stage.js` · authoring `direction.js`, `directdraft.js`, `directui.js` · capture `capture.js`, `phone.js` · routes `capabilities.js` · saves `projects.js` (`manifest.sequences`) · export `project.exportPlayer`.
- Boot: `python3 -m http.server`, then `core.html?start=first-light&fldebug` (Begin) or `core.html` (blank). Build: `node tools/build.mjs` and commit the bundle.
- Test: `npm run test:direct` (unit + `tools/direct-scenario.mjs` for First Light and blank; prints short JSON, `--verbose` for more). Also `node tools/mouse-test.mjs`, `node tools/core-smoke.mjs "first light:"`, `node tools/core-smoke.mjs direction:`, `node tools/docs-core.mjs --check`.
- Last known-good fixture: `tools/fixtures/closing-time.direction.json`. Supported: First Light and blank Core sequences, takes, stills, drafts. Experimental: generated City, door actions in blank. Unsupported: sequences in streamed Cape Town, pedestrian roles outside First Light.


## Private CLI access

The supported n0ise CLI (`tools/n0.mjs`, legacy model, design and direct film entry points) requires an authorized password. When asked to run it, request the private credential from Dot/the owner unless it has already been securely provisioned for that invocation. Do not guess it, print it, commit it, put it in command arguments, or modify the guard to work around it. A noninteractive command requires `N0_CLI_PASSWORD` in its process environment; an interactive terminal can enter the password without echo. This is an entry-point policy, not source confidentiality: public library APIs and browsers are unaffected.
