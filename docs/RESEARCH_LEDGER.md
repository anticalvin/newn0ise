# Research and dependency ledger (Project Ascension)

One row per project actually looked at. Decisions: adopted / adapted / offline tool / research-only / rejected / deferred. "Evidence" is what was run in this repository; anything not run says so.

| Project | URL | Version | Licence (code / assets) | What it provides | Browser | Approach | Cost | Evidence | Decision |
|---|---|---|---|---|---|---|---|---|---|
| recast-navigation-js | https://github.com/isaac-mason/recast-navigation-js | 0.44.0 (2026-10-30) | MIT (upstream Recast/Detour: zlib) | Navmesh generation (solo and tiled), queries, crowd, off-mesh links | wasm, runs in Chrome headless | `src/core/navmesh.js`, lazily loaded `assets/nav.js` (767 KB, 233 KB gzip) | build 30 to 60 ms for a house scene (node); crowd update per frame | `tools/nav-test.mjs` (9 pass), `core-smoke nav:` (4 pass) | adopted |
| three ConvexHull (three/addons) | https://github.com/mrdoob/three.js | 0.187.0 | MIT | Convex hull from collider points for ramps | yes | Hull colliders become mesh geometry for the navmesh | negligible | `tools/nav-test.mjs` routes over a hull ramp | adopted (already a dependency) |
| MakeHuman assets | https://github.com/makehumancommunity/makehuman | pinned in `assets/human/human.json` | CC0 assets / AGPL code | Base mesh, morph targets, skeleton, weights | yes | Already used by `src/human.js`; code not copied | existing | see `docs/CHARACTER_AUDIT.md` | adopted (assets only) |
| three-pathfinding, navcat, Yuka | npm | 1.3.0 (three-pathfinding) | MIT | JS navmesh pathfinding | yes | Not integrated: no tiled navmesh, crowd or off-mesh support in the first; Recast covers all of it | n/a | listed, not run | rejected for now |
| Quaternius Universal Animation Library | https://quaternius.itch.io/universal-animation-library (mirror: https://github.com/J-Ponzo/gltf-universal-animation-library@e24c23c) | standard free pack, 46 clips | CC0 1.0 | Humanoid locomotion, crouch, jump, swim, sit, driving, interact, hit, death clips on a Rigify-style skeleton | baked offline | Retargeted by limb direction onto the 16-bone rig, stored as Euler tracks (295 KB) | none at runtime beyond one fetch | `node tools/core-smoke.mjs clips:` (3 tests, measured foot slip), `node --test tools/clipanim-test.mjs`, side contact sheet `docs/ascension/clips/states-side.png` | adopted |

## Ongoing Daily Scout research
See [the dated Daily Scout archive and searchable resource index](research/daily-scout/README.md) for the original public research candidates, links and proposed experiments. This archive is separate from the above dependency decisions; validate each idea against current source and actual tests before adoption.
