# Navigation (Recast navmesh, walkers, doors, stairs)

Files: `src/core/navmesh.js` (service, geometry), `src/core/navwalk.js` (walker brain), `src/core/navcmd.js` (commands), `src/core/nav/recast-entry.js` (bundle entry, built to `assets/nav.js`). Library: recast-navigation 0.44.0 (MIT), loaded lazily on the first `nav.*` command.

## What it does
The mesh is built from the scene's real fixed colliders (boxes, cylinders, spheres, convex hulls) plus the ground, not from a hand-drawn grid. Walls and furniture block; stairs, ramps, decks and landings are walkable where the step height (0.45 m) and slope (48 deg) allow it.
- **Doors** are gates. A closed door is not solid in the mesh; the walker lines up on the door's centre line, opens it with the same `interact` `open` action the player uses, waits while the leaf swings, and walks through. An open, settled leaf becomes a solid slab in the mesh.
- **Stairs** are climbed along the mesh (tested: 14 steps of 0.2 m to a 2.8 m deck).
- **Off-mesh links** (`nav.link`, prefab `nav.link`) let a walker cross a gap or ledge the mesh cannot (jump, climb, drop). Experimental: the crowd animates the agent across and the person is carried with it (no jump or climb animation yet).
- **Crowd avoidance** is Detour's (agents steer round each other). The actor follows its agent; if the body falls behind (blocked, knocked down) the agent is pulled back to it.
- **Rebuilds**: the scene geometry is hashed. A swinging door or a moved prop does not rebuild; a moved wall does (debounced 400 ms while people are walking).

## Commands
`nav.build`, `nav.status`, `nav.path`, `nav.debug`, `nav.link`, `nav.pedestrians`, `nav.assign`, `nav.walkers` (see `{"cmd":"describe"}` or `docs/GAMEDEV.md`). Pedestrians are ordinary `actor.brawler` entities with `state.nav`, so they save, undo and export like anything else.
```js
n0.exec({cmd:'scene.new', preset:'blank'});
// ... build walls, a door, stairs with the normal entity.create commands ...
await n0.exec({cmd:'nav.build'});                                   // triangles, walkable m2, build ms
n0.exec({cmd:'nav.path', from:[0,0,10], to:[-2,0,0]});             // points, length, doors crossed
await n0.exec({cmd:'nav.pedestrians', count:8, center:[0,0], radius:25, seed:7});
n0.exec({cmd:'nav.debug', on:true});                                 // mesh overlay; then level.play
```

## Status (honest)
| Part | Status |
|---|---|
| Mesh from real colliders, routes round walls, through door gaps, up stairs | Working and tested (`node --test tools/nav-test.mjs`, `node tools/core-smoke.mjs nav:`) |
| Walkers: wander, route, open doors, deterministic seeds, save with the scene | Working and tested in the Blank scene (one house, 5 walkers, 2400 fixed steps) |
| Off-mesh links | Experimental: route planning tested; carrying a walker across is not yet covered by a browser test |
| Dynamic obstacles | Working but limited: rebuild, not tile-cache obstacles; props and vehicles are not in the mesh |
| Crowd avoidance with the player or vehicles | Not done (walkers avoid each other only) |
| Generated city, streamed South Africa worlds | Not verified: the mesh uses `app.propCols` and world colliders; city scale needs the tiled path measured |
| Hierarchical planning, multi-agent-size meshes | Planned |
| Walk animation | The existing procedural gait. Real clips and a locomotion state machine are the next slice |

Measured (headless Chrome, software GL, this machine, not a phone): house scene build 30 to 60 ms in node; see the PR for browser numbers.

## Limits that matter
- One agent profile per mesh (radius 0.38 m, height 1.7 m). The Blank wall door opening is 1.1 m wide, which leaves about 0.3 m of walkable corridor at the doorway: that is why the walker steers on the door centre line.
- Stairs must have risers of 0.45 m or less. Taller steps need an off-mesh link.
- The physics test harness steps synchronously: collider refreshes are `queueMicrotask`, so tests must `await` between steps (see `tools/core-smoke-nav.mjs`).
