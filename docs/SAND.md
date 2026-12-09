# Granular sand

Core's sand is a simulation, not a texture on rock. Sand pours, heaps at its angle of repose, slumps and avalanches, and takes ruts from wheels and footprints from feet.

## Model

`src/core/sandsim.js` (pure module, runs in node): a heightfield of loose sand on a fixed bedrock heightfield, 0.25 m cells over the whole 256 m world.

- `F` is the surface height, `B` the bedrock. Loose sand is `F - B`. Bedrock never moves, so sand cannot be dug below it.
- **Avalanching.** Every cell compares itself with its 8 neighbours and hands sand downhill wherever the slope is steeper than `tan(34 deg)`. A cell never gives away more than it holds, so volume is conserved to float rounding. Gauss-Seidel order with alternating scan direction: deterministic, and a slide travels many cells per pass.
- **Active tiles.** The world is cut into 32x32 cell tiles. Only tiles that moved in the last few passes are processed, so cost follows how much sand is moving. A quiet world costs nothing. Budget: 4 ms and 8 passes per frame.
- **Press** (`press`): a wheel or foot patch pushes the surface down to `ref - depth`. The removed volume, less a compaction fraction, is thrown beside the patch as berms, which then slump by the same rule. Ruts hold real sand mass.
- **Contact** (`contact`): Bekker soil for dry sand, `p = kphi z^n`. A tyre sinks until the bearing pressure matches its load (3 to 6 cm for a car), spinning wheels dig deeper (slip sinkage), rolling resistance is the work of compacting the sand under the tyre, and traction is about 0.6 of tarmac, falling as the wheel sinks.
- `pour`/`deposit`/`scoop`: sources and sinks. `pourDunes` builds the desert's dunes from seeded poured heaps relaxed to rest.

No Rust kernel yet: `step()` works on two plain `Float32Array`s and allocates nothing per pass, so a WASM port can replace it without changing callers.

## In the game

`src/core/sandworld.js` connects the sim to the rest of Core:

- **Terrain**: the sim surface is box-averaged into `terrain.h` (1 m) for mesh, placement and physics. The Rapier collider rebuilds when the heap has moved more than 2 cm and at most every 350 ms. `terrain.hb` is the height the collider was built from.
- **Shader**: the 0.25 m surface is a float texture. The terrain shader lights it (heap faces, ruts, berms) and darkens rut floors.
- **Wheels** (`vehicle.js`): a wheel rests on the sim surface less its sinkage instead of the 1 m collider, takes rolling resistance and a sand traction factor, and presses its rut. No per-car sand flag: the sim's loose-sand thickness decides.
- **Feet** (`actor.js` footstep): press a footprint, on sand only.
- **Surface class `sand`**: `app.ground.materialAt` returns `sand` where loose sand is at least 8 cm thick, which drives step audio.
- **Desert biome**: `biomes.create('desert')` pours its dunes with `SandWorld.buildDesert()`.

## Tools

- Edit dock, Surface group: **Pour sand** and **Dig sand** (hold on the ground).
- `sand.pour {at?, volume?, rate?, height?, radius?}`, `sand.dig {at, volume?, radius?}`, `sand.state {}`.
- `window.n0.app.sandw` for scripts: `.sim` (the kernel), `.pour()`, `.on = false` to fall back to the plain terrain.

## Tests and tools

- `node --test tools/sand-test.mjs`: conservation, angle of repose, slump, determinism, sinkage, drag, ruts, footprints, active tiles.
- `node tools/core-smoke.mjs sand:`: desert dunes, pour and heap, drivable car with ruts, footprints.
- `node tools/sand-clip.mjs <scenario.js> <out-dir> <name>`: GIF and contact sheet from a scripted run. `tools/sand-probe.mjs`: run a script and save screenshots.

## Limits

- The 1 m terrain mesh cannot show a heap's silhouette at full detail; heap faces are lit from the 0.25 m texture, the outline is the coarse mesh.
- Sand state is not saved separately: a saved world stores the terrain heights (dunes and heaps included), and loose sand is rebuilt from those, so ruts and footprints are not kept.
- Sand is a layer 1.25 m deep over bedrock, and only where the terrain is sand (painted sand, or low beach).
- A heap is not undoable (`sand.pour` is not in the history).
