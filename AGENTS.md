# Agents: start here
n0ise Core is a no-build web game engine (three + Rapier, bundled by `node tools/build.mjs`). Work in `src/core`. Phone-first.

- Making a game: read [docs/GAMEDEV.md](docs/GAMEDEV.md). Everything is `n0.exec({cmd,...})`; `{"cmd":"describe"}` lists the commands.
- Scene API: [AI.md](AI.md). Overhaul programme order and status: `docs/CORE_OVERHAUL.md`. Engine map and status: `docs/ENGINE_MAP.md`, `docs/ENGINE_ROADMAP.md`, `docs/INTERACTION.md`.
- Rebuild after editing `src/`: `node tools/build.mjs` (commit the bundle and cache-bust hashes).
- Tests: `npm run test:project <id>` (gameplay of one starter), `node tools/core-smoke.mjs <prefix>:` (one group), `npm run check:cycles`, `npm run check:projects`, `npm run docs:gamedev` (regenerates the vocabulary tables).
- Authoring programme (PROJECT CORE): [docs/CORE_ARCHITECTURE.md](docs/CORE_ARCHITECTURE.md), [capability ledger](docs/CORE_CAPABILITY_LEDGER.md), [resource model](docs/CORE_RESOURCE_MODEL.md), [roadmap](docs/CORE_AUTHORING_ROADMAP.md), [technology assessment](docs/CORE_TECHNOLOGY_ASSESSMENT.md). Rule: if CORE can do it, a creator can author, save and publish it from the editor. Resources have guids (`resource.*` commands); prefab parameters of type `asset` are tracked as dependencies; tests: `node --test tools/resources-test.mjs`, `node tools/core-smoke.mjs resources:`.
- Rules: never delete Studio, Effects, Lab, Nodes or Character pages; entities stay plain JSON; no new dependency without a pinned version, copied LICENSE and a `THIRD_PARTY.md` line; keep Working / Approximated / Planned tables honest.

## Core: Scout, Direct, Play
Authoring (scenes, sequences) and engine work are separate: change a project through `direction.*` commands, change the engine in `src/core`. Details: [docs/DIRECT.md](docs/DIRECT.md), routes: [docs/CORE_CAPABILITIES.md](docs/CORE_CAPABILITIES.md) (generated; ask the app with `capabilities`).
- Ownership: input and session `src/core/engine/session.js` (owner stack; `viewfinder` is transparent, `sequence` and `direct` are pushed) · runtime `sequence.js`, `stage.js`, `projects/templates/first-light/stage.js` · authoring `direction.js`, `directdraft.js`, `directui.js` · capture `capture.js`, `phone.js` · routes `capabilities.js` · saves `projects.js` (`manifest.sequences`) · export `project.exportPlayer`.
- Boot: `python3 -m http.server`, then `core.html?start=first-light&fldebug` (Begin) or `core.html` (blank). Build: `node tools/build.mjs` and commit the bundle.
- Test: `npm run test:direct` (unit + `tools/direct-scenario.mjs` for First Light and blank; prints short JSON, `--verbose` for more). Also `node tools/mouse-test.mjs`, `node tools/core-smoke.mjs "first light:"`, `node tools/core-smoke.mjs direction:`, `node tools/docs-core.mjs --check`.
- Last known-good fixture: `tools/fixtures/closing-time.direction.json`. Supported: First Light and blank Core sequences, takes, stills, drafts. Experimental: generated City, door actions in blank. Unsupported: sequences in streamed Cape Town, pedestrian roles outside First Light.

