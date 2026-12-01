# Agents: start here
n0ise Core is a no-build web game engine (three + Rapier, bundled by `node tools/build.mjs`). Work in `src/core`. Phone-first.

- Making a game: read [docs/GAMEDEV.md](docs/GAMEDEV.md). Everything is `n0.exec({cmd,...})`; `{"cmd":"describe"}` lists the commands.
- Scene API: [AI.md](AI.md). Engine map and status: `docs/ENGINE_MAP.md`, `docs/ENGINE_ROADMAP.md`, `docs/INTERACTION.md`.
- Rebuild after editing `src/`: `node tools/build.mjs` (commit the bundle and cache-bust hashes).
- Tests: `npm run test:project <id>` (gameplay of one starter), `node tools/core-smoke.mjs <prefix>:` (one group), `npm run check:cycles`, `npm run check:projects`, `npm run docs:gamedev` (regenerates the vocabulary tables).
- Rules: never delete Studio, Effects, Lab, Nodes or Character pages; entities stay plain JSON; no new dependency without a pinned version, copied LICENSE and a `THIRD_PARTY.md` line; keep Working / Approximated / Planned tables honest.
