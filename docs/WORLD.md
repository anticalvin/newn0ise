# n0ise World: South Africa

Core can open a streamed, geographically grounded world. Open it from the Core start sheet (**South Africa**) or `core.html?start=world` (`&lat=&lon=` to choose a place, `&resume=1` to continue). The island (COAST_001) and the blank scene are untouched: **Island** in the world HUD (or `{"cmd":"world.close"}`) returns to them.

## Astra desktop controls

Open `core.html?start=world`. The desktop controls below apply in Play.

| Activity | Controls |
|---|---|
| Street | WASD to walk, Shift to run, Space to jump and F to interact. J or click punches. |
| Weapons | Q opens the First Light wheel. E switches tabs. Start with a pistol. B still spawns sandbox pickups. Use 1 for fists or 2–6 for acquired weapons. Hold right mouse for shoulder aim, click or J to fire and R to reload. |
| Driving | Car brings you to the parked vehicle. F enters or exits. V changes class. Try the bakkie on rough ground. Space brakes and R recovers to a nearby road. |
| Trail bike | K mounts on foot. WASD rides, Space brakes and F dismounts. |
| Floatplane | Y starts an airborne sightseeing flight. W climbs, S descends, A/D bank, Shift boosts. Hold Space to descend onto water. F exits there or returns you to takeoff while airborne. |
| Sea Point | More → Swim starts offshore. Shift swims faster and F toggles the speedboat. |
| Table Mountain | More → Hike goes to the Platteklip Gorge trailhead. |
| Dispatch | L opens jobs, equipment and the city guide. Esc resumes. |
| Travel | M opens search across 6,696 national localities and 6,845 local entries plus ten Cape guide stops. Try CPT, JHB or DBN. Enter travels to the first result. Select a specific result to distinguish branches. |

Cape Town, Johannesburg and Durban have detailed street packs. Robben Island has terrain only. Other destinations use national relief and major roads. A local search takes you to a nearby street where one is available. Flight uses assisted terrain clearance and stays in its starting coordinate frame. The trail bike uses simplified vehicle physics. These two temporary rides are excluded from saved vehicle state.

Run `node tools/world/cape-places.mjs` after changing the street tiles. Run `node --test tools/astra-test.mjs` to check map data, input, routes, terrain and rides.

## Dispatch and the city guide

Start near a connected street. Follow the amber gates in order and stop at the final courier gate. Sprints require a bike or car. Finish with more than 32% of the time left for R100 extra. Spend credits on equipment and ammunition. Travel ends a job. Credits, best times and gear are stored in this browser under `n0ise.za.dispatch.v1`. Active jobs do not resume after reload. Commands are `world.job.start` with kind `courier` or `sprint`, `world.job.status` and `world.job.cancel`.

The original guide offers twelve trips with a short camera move. Move to skip. Waterfront Clock Tower, Hillbrow Tower, Ponte Tower, Durban City Hall and Moses Mabhida Stadium have purpose-built approximations. The other seven use mapped geometry. Street packs cover parts of the three metros. Some slopes remain too steep and routing depends on loaded roads.

### Streets and vehicles

Press **F** near the car to board. The character approaches the nearer clear door and moves into a seated pose. Wait for the door to close before using F again. Slow below 3.5 m/s to get out. The game checks the building footprint and ground height on both sides. The movement blends existing poses and does not use motion capture or full door sweep collision.

Traffic uses five Kenney models and a procedural minibus. Player vehicles retain the articulated Core bodies. Contact uses oriented vehicle rectangles, closing speed and road elevation. Near pedestrians use the rig position when available. Slow contact can interrupt a walk, medium hits can stagger a rig, and hard hits can still cause knockdowns. These are discrete contact tests, so the fastest vehicles can skip a thin obstacle between frames.

The street renderer infers entrance walls, porches, gardens and fenced rear patios where space allows. Cape Town uses regional colours and detailing around Woodstock and Blouberg. Yard props are decorative. Boundaries, access paths and paint are approximations, and the footprint remains the building collision shape.

Run `node --test tools/street-contact-test.mjs` to check contact, traffic dimensions, frontage selection and door clearance.

### Cape Town

Press L to find the ten additional guide stops. Visit Cape Town or Woodstock station on foot and press E to transfer between them. The five-car train follows a mapped rail alignment. Boarding is a fast travel action. The port vessels, airport aircraft and coastal scenery are visual approximations. Crowds use five clock-based routines with breaks and a bias towards transport hubs. Distant residents can leave the simulation.

Choose **L → After hours** to travel to a fictional stash or jewellery job in one of 16 districts. Approach on foot, hold E at the marker and release between cases. Escape through the checkpoints before time runs out. Three local crews guard these street encounters. The sites are fictional roadside sets without playable interiors. Dispatch saves payouts and personal bests locally.

To regenerate the Cape supplement with pyosmium and the existing Cape tiles, run these commands from the repository root.

```sh
python3 -B tools/world/cape-transit.py south-africa-261219.osm.pbf /tmp/cape-transit.json
node tools/world/cape-life.mjs /tmp/cape-transit.json
node --test tools/cape-life-test.mjs
node tools/build.mjs
```


### N3 road trips

In desktop Play, open **L** and choose a direction under **Road trips**. This relocates the player to the starting city in a car. The minimap shows the road ahead, the next town along the corridor and remaining distance. M shows the line nationally. Travel through the map ends navigation. The route does not recalculate when you take a detour. Rejoin the amber line or use L to stop guidance.

The Johannesburg pack has 506 one-kilometre tiles and Durban has 483. The two itineraries follow mapped road segments with separate directions and ramps. They span about 569 km southbound and 568 km northbound. Road restrictions beyond one-way tags are not simulated. The map includes local streets around Heidelberg, Villiers, Warden, Van Reenen, Estcourt, Mooirivier, Howick and Pietermaritzburg. In between metro packs, relief and buildings are approximations, roads can cross at grade and some motorway markings are inferred. Coordinate changes can pause play for streaming. The GPS is for the game only.

Pedestrians spawn on local streets. Nearby rigs sample road triangles for foot placement and use a moving Rapier terrain mesh for physical falls. The mesh uses a 4 m grid, so narrow ledges and stacked roads can still differ from the visible surface. Walking uses a support foot and downhill step tolerance. Shooting spread varies with movement, aim and recoil.

### Rebuilding Johannesburg and Durban from the repository root

Use the existing world importer environment, including pyosmium, NumPy and Pillow. Use the Geofabrik South Africa extract named in localities.json. Keep the existing Cape pack and national data in place.

```sh
python3 -B tools/world/metro.py --terrain /tmp/za-dem
python3 -B tools/world/metro.py south-africa-261219.osm.pbf /tmp/za-dem
python3 -B tools/world/metro-terrain.py /tmp/za-dem
python3 -B tools/world/n3.py south-africa-261219.osm.pbf
python3 -B tools/world/n3-edges.py
for city in johannesburg durban; do
  node tools/world/bake_roads.mjs --region "$city"
done
node tools/world/cape-shore.mjs durban
node tools/world/horizon-land.mjs johannesburg
node tools/world/horizon-land.mjs durban
node tools/build-police.mjs
node tools/world/cape-places.mjs
node --test tools/metro-test.mjs tools/astra-test.mjs tools/n3-test.mjs
```

## What you can do today

- Start in Cape Town (Adderley Street area, Table Mountain behind). Walk (WASD, Shift, Space), drive (F next to your car; W S A D, Space handbrake, R puts it back on the road).
- Press **M** or **Map** for the national map: relief, coast, trunk roads, cities, detailed regions. Search for a city or landmark to travel. Outside street packs the settlements are generated.
- Buildings gain detail as you approach (skyline, district, street facades with windows, doors and lit windows at night). One shop (the nearest mapped store with a usable footprint) has a real interior built from the existing `retail.convenience` prefab: walk in, F for the door and shelves.
- Traffic drives on the left on OSM roads; pedestrians use pavements. They keep their identity when you leave and come back.
- Everything you change (road closures, placed props, door and shelf state, your position, your car, actor positions, time of day) is saved separately from the map data and survives reload.

## Architecture (projects/templates/open-world)

| Module | Responsibility |
| --- | --- |
| `georef.js` | WGS84 ↔ UTM (Krüger series, explicit zone). `RegionFrame` = a region's local metres (x east, z south). Doubles in, floats out. |
| `data.js` | `DataProvider` (manifest, national index, coarse DEM, abortable tile fetch, LRU) and `Storage` (player-authored state). |
| `terrain.js` | Tile height grids sharing edge samples, 3 mesh LODs with skirts, land colour from height, slope and land use. |
| `ocean.js` | `GeoOcean`: Core's Gerstner `Water` (waves, shoaling, foam, swash, CPU `heightAt`) driven by the shared Environment (wind angle, sea, tide). Ground depth comes from an 8 km camera-centred window sampled from `GeoWorld.heightAt`, rebuilt after 1.5 km of travel. The old flat plane stays as cheap far water. |
| `surface.js` | `SurfaceMap`: a 2 m class raster per loaded tile (road, pavement, path, building, green, water, beach) made from the same records as the meshes. Tree scatter, terrain vertex colour and `world.surface.inspect` read it; rebuild with `rebuildTile` after an edit. Not saved. |
| `roads.js` | Vertex-level road graph (exact decimetre keys, so tiles join), A* routing, procedural road/pavement/centre-line meshes, lane inference. |
| `buildings.js` | Footprint → extruded building with roof form, facade shader, dithered fade-in, spatial index for collision, street furniture. |
| `sim.js` | Persistent actors, three tiers (near every frame, medium 4 Hz interpolated, far frozen and fast-forwarded). |
| `vehicle.js` | Walker and one drivable car (kinematic, 4-wheel ground sampling for suspension). |
| `manager.js` | `GeoWorld`: region frame, floating origin, streaming (async, cancellable, budgeted), LOD with hysteresis, store interior, persistence, HUD, `world.*` commands. |
| `map.js` | The overview sheet (2D canvas over the Core viewport). |

Reused from Core as is: Three.js renderer, sky/light (`Environment`), the stand-in character, `Entities` + the `retail.convenience` prefab, `Core.exec` and its undo history, the MCP bridge, telemetry.

### Coordinates and the floating origin
Global positions are double-precision metres in the region's UTM frame; tile geometry is stored relative to its own tile corner and the scene is positioned relative to a movable origin (`GeoWorld.origin`). The origin rebases when the player is more than 1.5 km from it (not while a store interior is active, because entity coordinates must stay within ±1000 m). Different UTM zones are handled per region; crossing regions goes through lat/lon.

### Resource budgets (`BUDGET` in manager.js)
Load radius 1.7 km, unload 2.3 km, max 26 tiles resident, 3 concurrent fetches, 5 ms per frame of mesh building, 700 actors, 400 edits.

## Data pipeline (tools/world)

```
pip install osmium numpy pillow
python3 tools/world/import.py --pbf south-africa-latest.osm.pbf --out data/world/za [--region capetown]
node tools/world/check_geo.mjs      # JS and Python projections agree
node tools/world/bake_roads.mjs     # roads into the ground, whole region at once (see below); rerun after every import
node tools/world/road_quality.mjs --check   # the gate: grade, sideways tilt, seams, roughness
```

The raw PBF and the DEM downloads are **not** in git (`*.pbf`, `tmp/world-cache/` are ignored). The importer reads the PBF once (about 3.5 minutes for the whole country), keeps roads, buildings, land use, water, POIs for each configured region, and a national index (simplified coastline, motorway/trunk/primary roads, cities and towns). Elevation comes from AWS Terrain Tiles (Terrarium), not OSM. Output: `data/world/za/manifest.json` (counts, sha256 of every file, source versions), `national.json`, `national_dem.bin` (0.025° grid), and 1 km tiles `capetown/t_<x>_<z>.json` (40×40 height grid, roads cut exactly at tile edges, buildings, areas, POIs). Cape Town pilot: about 8 km × 10 km, 16,225 road ways, 22,540 buildings, 6.8 MB.

Every building carries its OSM id; heights have a source (`hs`): `tag` (mapped), `levels` (levels × 3.2 m), `estimate` (satellite estimate, see `tools/world/heights.py`) or `inferred` (deterministic guess from building type and id). Inferred heights, roofs and lane counts are labelled as such by `world.building.inspect` and `world.road.inspect` and are never presented as survey data.

## Roads on real ground (`tools/world/bake_roads.mjs`)

Roads used to be carved into each tile on its own at load time. A tile cannot see its neighbour, so a road crossing a tile edge met itself at a kink, the border samples were never carved, each way chose its own height at a junction, and two roads close together fought over the same 10 m grid cells. The carve now happens **offline, over the whole region**, and is stored in each tile as `hc` (int16 centimetre offsets added to the untouched DEM `hm`). `HeightField` adds it; baked tiles skip the runtime carve (`roads.js carveRoads` stays as the fallback for a region that has not been baked).

1. Every way is joined across tile edges into one chain, resampled to 4 m.
2. Its elevation is the DEM along the road, smoothed along the road (odd reflection at the ends so a real hill slope survives and only DEM noise goes) and limited to 20% grade.
3. Every junction (an OSM vertex shared by two chains) gets one elevation, weighted to the wider road; each chain is bent to meet it.
4. The network is levelled: stations of different roads (or far apart on one road) that are within 24 m may differ by at most `0.05 m + 3% of the distance`. Without this, nearby roads on a slope end up as a tilted blend in a cell.
5. Each road is flattened across its width (a level shelf), blended into the land, on the global grid, so shared tile borders get the identical value in both tiles.

Measured on the 120 Cape Town tiles (888 km of road), on the surface as rendered (`tools/world/road_quality.mjs`), per-tile runtime carve then the bake:

| | before | after |
|---|---|---|
| road steeper than 12% | 10.8% | 6.9% |
| samples tilted more than 6% sideways | 12.6% | 5.2% |
| grade break where a road crosses a tile edge (median / p95) | 4.1% / 17.5% | 1.35% / 7.7% |
| surface roughness (RMS of the second difference at 4 m) | 17 cm | 9.9 cm |

**Not solved, said plainly:** the ground is a 10.4 m grid, so a road is still a shelf in a grid cell and not a surface of its own. Roads alone on a slope are clean (under 1% tilted); the remaining tilt is where roads lie within about 25 m of each other, and a few hundred samples sit on real cliffs in the DEM (worst grade 83%). Pavements and ribbons still follow the terrain heights, not an exact profile. The decoupled design (road surface at its exact profile, terrain cut beneath it, a ground query that returns the road surface) is Planned. Coarse terrain LODs are not baked specially. The bake is deterministic, takes under 2 s for Cape Town, and never touches `hm`.

### Licence
OpenStreetMap data is ODbL 1.0: © OpenStreetMap contributors. The HUD and the map show the attribution. The committed `data/world/za` files are a Produced/Derived database from OSM; if you redistribute them, keep the attribution and make the derived database available under ODbL (see https://opendatacommons.org/licenses/odbl/). Elevation: AWS Terrain Tiles, see https://github.com/tilezen/joerd/blob/master/docs/attribution.md . Review before any public release.

## Robben Island (DEM-only region)
`core.html?start=world&lat=-33.80&lon=18.37` opens Robben Island: a real island at true scale with real elevation (peak about 31 m) and a sea-level coast. It is built with `python3 tools/world/import.py --dem-only --region robben` (no OSM pass, no pbf needed), so it has **no roads, buildings or land use**, and its coast is only as detailed as the DEM (AWS Terrarium zoom 14 resampled from about 30 m SRTM; offshore depth is coarse, down to about -6 m in this window). The manifest records `source: dem-only`, the DEM name, licence and native resolution. Roads, buildings and a surveyed coastline need an OSM pass (`--pbf`, Robben Island is already a region key).

## Commands (`Core.exec`)

`world.open`, `world.close`, `world.goto`, `world.region.describe`, `world.region.load`, `world.region.generate` (explains the offline step), `world.road.inspect`, `world.road.edit` (closed, speed, name; `dryRun`; undoable), `world.building.inspect`, `world.building.populate` (`dryRun`; undoable), `world.assets.place` (`dryRun`; undoable), `world.simulation.inspect`, `world.performance.report`, `world.save`, `world.mode` (play|edit), `world.view.god` (Edit only). Errors are `{ok:false, code, msg, path}`. `describe` lists them with the limits.

## Play, Edit and God view
- **Play** is the default: walk, drive (F), enter the shop, open the map (M). Only the essentials are on screen.
- **Edit** (press E, then E or Enter to confirm, Esc to stay; E again returns to Play at once) adds: God view (G), time of day and day cycle, go to a city, place props, close or slow the nearest road, add a crowd, put a car beside you, car boost, undo.
- **God view** flies a free camera from street level up to 4,200 km. Above 45 km the streamed ground is hidden and a full-size relief mesh of South Africa (about 1,750 x 1,550 km at true scale, hillshaded, height exaggerated 6x, 30 city labels, a marker where you stand) takes over. Enter or "Drop here" puts you at that spot anywhere in the country.

## The rest of the country (`wilds.js`)
Outside a detailed region the ground is generated, not surveyed: national DEM (about 1.3 km grid, finer in the mountains) plus deterministic fractal detail keyed to lat/lon, OSM trunk, primary and motorway centrelines (41k polylines) as drivable roads, sparse trees by rough climate, and towns and cities as clusters of simple buildings sized by population. 1 km chunks stream within 6.5 km, share edge samples (no seams), and the frame re-projects (new UTM zone) when you are more than 3.3 degrees from its central meridian. Real streets, buildings, traffic and the shop interior exist only in Cape Town until more regions are imported.

## Roads and ground
Roads sit on the highest ground across their width plus pavements, are smoothed along their length, and have a 1.2 m bank on both sides so they never float on a slope or let land poke through. Bridges follow a straight line between their ends but never below the ground. Coarse terrain LODs use the lowest nearby sample so they stay under roads and buildings.

## Tests

`npm run test:world` (projection check + 12 browser tests: streaming, seams, road continuity, origin rebasing, LOD hysteresis, resource release, store interior, NPC identity, save/reload, command validation, island still works). `npm run test:core` runs everything.

## Honest status and known limits

- **Verified:** the tests above in headless Chrome (software GL), plus manual runs in the Claude browser pane. Frame rates on software GL are a floor, not a target; **no real-GPU or phone profiling has been done**, and 60 FPS is unproven. Visible geometry in the pilot is about 350k triangles at once.
- **Vehicle:** a kinematic arcade car, not a Rapier raycast vehicle. A Rapier benchmark was not done.
- **Buildings:** LOD 0 (skyline), 1 (extrusion + roof), 2 (shader facade, doors, windows, street furniture) work. LOD 3 interiors exist for **one** store, built from the existing prefab sized to the OSM footprint (clamped to the prefab's 8–24 × 6–16 m); it is not the real interior. No balconies, no per-region architectural grammar beyond colour and roof form. Multipolygon buildings and holes are ignored.
- **Roads** use mapped or inferred lane counts, intersection patches, selected bridge decks and simple traffic signals. Some junctions, turn restrictions and grade separations remain approximate.
- **Simulation** follows the road graph with local contact checks and Cape crowd schedules. Pedestrians lack a full navigation mesh.
- **Terrain:** Cape Town is a 96×96 grid per 1 km tile (about 10.4 m), Catmull-Rom resampled from AWS Terrarium zoom 14. The underlying source is still SRTM-class (~30 m), so the grid is smoother and better placed, not truly surveyed at 10 m. For real detail, give the importer a local DEM/DTM: `python3 tools/world/import.py --terrain-only --dem cape.tif --dem-license "..."` (needs `pip install rasterio`; recorded as non-redistributable in the manifest, Terrarium stays the committed fallback). Provenance lives in `manifest.json` under `regions.capetown.terrain`. LODs are strides 1/3/8 of the grid (`lodStride`), `heightAt` always reads the full grid. No terrain editing in the world. The far relief is a 1.5 km grid; the national relief is 2.7 km, so outside Cape Town the ground is smooth and blocky-looking.
- **Not done:** admin boundaries, MapLibre (the 2D map is a plain canvas), KTX2/meshoptimizer/BatchedMesh evaluation, Recast/Yuka evaluation, regions generated on demand.


## Street life and the pause screen (December 2026)

Every outside dataset, its terms and what it made is listed in `data/world/za/sources.json`, along with the ones left out because their terms are not confirmed.

| What | Status | Where |
|---|---|---|
| City identity | **Working.** Cape Town, Johannesburg and Durban each have their own film grade, air, soil, planting and grass. | `identity.js`, `foliage.js`, `flora.js` |
| Roads | **Working, still approximated.** Decks clear the street below, carry barriers, meet the land at the same height, and pieces that meet at a bend share one cut. A few steps over 0.12 m remain (13 in the shipped cities when last measured). | `decks.js`, `roads.js` |
| Road grades and bridges | **Working, still approximated.** `bake_roads.mjs` caps grade per road class, blends cut and fill, and repairs holes in the survey; steep hill streets stay steep. `bake_decks.mjs` limits how high ramps that wind over themselves can lift each other (airport parkade ramps used to stand 70 m up). Footpaths follow cliffs instead of bridging out from them. Rebuild order: roads, shore, decks, horizon. A few surveyed grades remain over the class limit. |
| Petrol stations | **Working, partly invented.** Forecourt, canopy, pumps, price board and a walk-in shop fitted to the mapped site. 537 of 573 mapped stations are placed; 243 shops and 98 canopies are made up where the map has none (`made: true`). |
| Penthouse | **Working, invented.** Living room, kitchen, bedroom, bathroom, braai terrace and a roof garden you look at but cannot walk on. |
| Spaza shops | **Working, designed.** Up to four per tile on residential streets, always in the same place. Buy food that heals, or rob the till: the shop then stays shut for ten minutes. Positions and names are invented. | `stalls.js`, `life.js` |
| Small towns | **Real, see "The whole country" below.** The invented main streets (`dorp.js`) are only used where the country data cannot load. | `country.js` |
| Durban harbour | **Working, approximated.** The bay is open water joined to the sea by its ship channel. The elevation data had it at 0 m and blurred the mouth shut, so the channel is opened by hand in `cape-shore.mjs`; depths are estimated. Cranes, ships and the liner are invented and stand at the real pier, Point and roadstead. | `cape.js`, `tools/world/cape-shore.mjs` |
| Blackwater Jewellers | **Working.** Beside streets where OpenStreetMap has a jeweller, when there is room. The brand is fiction. | `stalls.js` |
| Cash vans | **Working, simple.** One at a time. Ram it and it stops, two guards get out, then take the cash or the van. | `life.js` |
| Missions | **Working.** Four per city at real coordinates, given by one person at the hub, plus side jobs from people on corners, trails and farm roads. Rules are data in `quests.js`. | `quests.js`, `life.js` |
| Traffic contact | **Working, simple.** Cars give way when two would reach a crossing together, and push each other apart when they meet. Panicking drivers crash more easily. No overtaking. | `sim.js` |
| Animals | **Working, simple shapes.** Eighteen species by rough habitat; they graze, wander and flee. Ranges are simplified, not a survey. | `fauna.js` |
| Cars | **Original lofted bodies** close in shape to an eighties saloon, a minibus taxi and a bakkie, plus a cash van and a marked police saloon and double-cab with a canopy. No maker's names or badges. | `src/core/carmodel.js` |
| Pause screen and HUD | **Working on desktop.** Esc pauses the world. Missions, travel, map, controls and settings. | `shell.js`, `streetplay.js` |

Tests: `node --test tools/quests-test.mjs tools/dorp-test.mjs`, `node tools/core-smoke.mjs "life: " --city-gpu`.

## The whole country, and a day in it (December 2026)

Outside the three detailed cities, every tile is now built from OpenStreetMap: 1.94 million streets, tracks, rivers and rails, 3.41 million building footprints, 335 thousand areas and 73 thousand named places, packed by `tools/world/country.py` into 2,101 quarter-degree cells (81 MB, 2.4 MB the largest). The game loads only the cells around you, and the same tile pipeline as the cities builds them.

| What | Status | Where |
|---|---|---|
| Streets, buildings, places | **Real positions and names.** Buildings are stored as a rotated box with a height, and the 1.92 million that are not plain rectangles also keep their mapped corners; most heights are inferred. Wall and roof colours follow the climate and are invented. Where OpenStreetMap has streets but no houses, plain houses fill the plots: those are invented. | `country.js` |
| Air (`src/core/airpass.js`) | **Working.** Haze that lies low, warms toward the sun, thickens at dawn and in rain, and shafts of light behind trees and buildings. The haze is one layer over the ground you stand on, so it does not fill each valley separately. | `manager.js` (`breathe`) |
| Mountains and rocky coasts | **Real relief, coarse.** 756 quarter-degree cells (30 MB) hold ground heights every 55 or 110 m, from SRTM through AWS Terrain Tiles. Roads are graded into it. Rock beds, ribs, boulders and ledges are drawn, not surveyed. Tunnels under 700 m are open cuttings; longer ones are not drawn. | `relief.js`, `tools/world/relief.py` |
| Flatter ground outside the cities | **Approximated.** Heights come from a grid of about 1.3 km with invented small-scale relief on top. | `wilds.js`, `terrain.js` |
| Wild plants | **Approximated.** Each climate has its own mix: fynbos, Highveld and Drakensberg grass, bushveld, coastal bush, Karoo. The mix follows region and height, not a vegetation map. | `foliage.js` (`veld`), `flora.js` |
| Building heights in the three cities | **Estimated for 318,166 buildings** that had only a guess, from Google Open Buildings 2.5D Temporal (2023), calibrated per city on mapped heights (`hs: "estimate"`). On mapped buildings held out of the fit, the mean error is 1.5 m in Cape Town, 4.3 m in Johannesburg and 4.1 m in Durban; the old guess was out by 3.4, 9.1 and 7.9 m. | `tools/world/heights.py` |
| Farmland, vineyards, dams | **Real outlines, invented planting.** | `countryside.js` |
| Food | **Working.** Shops, cafes and takeaways at their mapped places. What you buy is held in the hand and eaten bite by bite; H puts it away or takes it out, X drops it. Menus follow the province; menus and prices are invented. | `daily.js`, `daily-rules.js` |
| Petrol | **Working.** The tank runs down, a dry tank stops the car, and an attendant at a mapped station fills it. A tank lasts about 60 km of game driving. Forecourt layouts are invented, and each station takes its band colour from its name. | `daily.js`, `places.js` |
| Home | **Working.** The Bree Street flat has a street door, a bed that passes the night and saves, a fridge, a wardrobe, a desk, a record player and a lift. | `daily.js` |
| Jobs and sights | **Working, generated.** People at real shops, schools and libraries send you to other real places nearby. The errands and the people are fiction and do not speak for those businesses. | `daily-rules.js`, `life.js` |
| Map and routes | **Working.** Streets, places, search, filters and road routes with turn directions. Turn restrictions are not known, and times are estimates. | `map.js`, `router.js` |

Tests: `node --test tools/country-test.mjs tools/daily-test.mjs`, `node tools/core-smoke.mjs "day:" --city-gpu`. Rebuild the data: `python3 -B tools/world/country.py south-africa-261121.osm.pbf` (about six minutes).

## Airfields, harbours, circuits, night and radio (December 2026)

| Area | Status | Where |
| --- | --- | --- |
| Venues | **Working.** Runways, taxiways, aprons, piers, pontoons and motor circuits across the country at their mapped shapes, from `tools/world/venues.py`. Widths, markings, kerbs, jumps and which craft stand there are designed. | `venues.js`, `data/world/za/venues/` |
| Craft | **Working, simplified handling.** Fourteen kinds with their own numbers: three propeller planes, an airliner, a helicopter, speedboat, jet ski, kayak, sloop, motor yacht, trawler, motocross bike, quad and superbike. Not simulators: no stall model, no gears, no damage. Models are built from code and are not real makes. | `crafts.js`, `craftmodels.js`, `touring.js`, `coast.js` |
| Railway bridges | **Approximated.** The 2,735 railway bridges in the national data stand where they are mapped, at their mapped length. Steel truss, girder or concrete viaduct is chosen from length and height, not from what is there. You can walk across them. No trains yet, and the three city regions have no railway data. Where the height data shows no valley, a long bridge is raised by up to 7 m. | `railbridges.js` |
| Moored boats | **Approximated.** Mapped pontoons fill with sloops, motor yachts and speedboats, sized to the berth, sails furled. Which berths are taken is drawn from the position, not from a survey. They stop a swimmer or another boat, and only the boats from `venues.js` can be taken out. | `moorings.js` |
| Lap times | **Working.** A full lap of a closed circuit is timed and the best is saved. No opponents. | `venues.js` |
| Harbour basins | **Working, approximated.** Water is cut to the mapped coastline by `tools/world/harbours.mjs`. The ground grid is 10.4 m, so the shore between quay and water can still look sloped. | `data/world/za/coast.json` |
| Street lighting | **Working.** Lamps by road class: 5.6 m on streets, 8.4 m on main roads, 12.6 m and brighter on highways. Each tile has one light map that ground, roads and walls read. No pole stands where a road, ramp or footbridge passes above it. Lamp places are generated, not surveyed. A pool of six real lights follows you. | `lighting.js`, `manager.js` |
| Ambient shading | **Working.** Half-resolution depth shading with a depth-aware blur, on in the world only. | `src/core/ambient.js` |
| Radio | **Working.** Five music stations and one talk station, composed in code. Comma and full stop change station. News lines only report things that are true in your save. Speech uses the computer's own offline English voice when there is one, otherwise words on screen. | `radio.js` |
| Map | **Working.** Filters for airports, harbours and race tracks. | `map.js` |

| Things you own | **Working.** Every thing is one record with one place (bag, hand, home, worn, shelf or market), so it cannot be copied or lost. Found in the street, bought at real clothes, book, music, craft, sport, furniture, electronics and second-hand shops, given by people you help, or taken. Older food bags move over once. | `goods.js`, `belongings.js` |
| Stoep Market | **Working, fiction.** On the phone and in the pause menu. A listed thing is reserved, can be taken back, and always sells after 1 to 96 game hours depending on price. Paid once. No network and no real money. | `goods.js`, `src/core/phone/apps-world.js` |
| Shelf at 16 on Bree | **Working.** Eight places for things you want to see. One home only so far. | `belongings.js` |

Tests: `node --test tools/crafts-test.mjs tools/goods-test.mjs tools/water-test.mjs`, `node tools/core-smoke.mjs "things:" --city-gpu`, `node tools/core-smoke.mjs "venues:" --city-gpu`, `node tools/core-smoke.mjs "lights:" --city-gpu`.

## People at places, and shopfronts (December 2026)
`streetlife.js` puts people where people gather: queues at taxi ranks, seats at spazas and cafés, groups outside shops, fruit tables on busy roads, neighbours on residential streets. Each has fixed hours, a stable id (`tile#s…`) and a place clear of walls and carriageways. E says hello. Fright (a hit, a shot) turns them into ordinary pedestrians who run. Schools, clinics, hospitals and places of worship get no group. Up to 120 a tile in the three cities, 70 elsewhere, all within the simulation's own cap.

`market.js` holds the nine kinds of pavement stall (fruit, vegetables, clothing, shoes, a drum braai, vetkoek, coffee, a barber, shades and chargers). Each has its keeper and customer, sells what the shop rules know for its kind, is solid, and is drawn as instances, so a row at a rank costs one draw per kind. `brands.js` lists the forty invented brands on the billboards. `cableway.js` is the Table Mountain line: two round cars with a floor that turns once a trip, four ropes and open docks at both ends. The shapes are original and approximate the real ones; the barber does not cut hair yet. A car that hits a stall takes it down until the square kilometre is next loaded. When a street holds more than 640 people or 320 cars, the farthest are left out first.
Walking crowds now favour streets with real shops and cafés (`Sim.draw`), so a high street is busier than a side road.
The nearest twelve people wear one of fourteen Character Builder bodies: no two nearby share a body while one is spare, and clothes are dyed per person. Everyone further away is an instanced figure with a head, forearms, hands and shoes. Backed against a wall, the camera hides your own body instead of cutting through it. **Approximated:** bodies repeat across a city, and the two kinds of person differ visibly at the changeover.

The sea's colour comes from depth: sunlight loses red on the way down to pale sand or dark weed and back, so shallows are turquoise and deep water is blue. The east coast is set greener than the Atlantic. Foam is a bright edge with lace behind it. Granite boulders stand in outcrops in the shallows, and sand has ripples, hollows and a dark tide band. **Approximated:** the sea bed is a smooth slope, not surveyed depth; weed, outcrops and boulders are invented; boulders do not stop you.

Pylons are the real ones: `tools/world/power.py` takes every mapped transmission line of 88 kV and up from OpenStreetMap (about 74,000 km, 253,000 mapped towers) into `power.json`, and `pylons.js` draws those within 2.6 km. The file is 2.3 MB, about 660 KB compressed, and loads once after the world is ready. **Approximated:** tower shape, height and wire sag follow the voltage, not a survey; a line tagged above 800 kV, or with no voltage, counts as 88 kV.

Grass within 13 m is thin bent blades with seed heads; further out it is painted cards. Dams take their level from the ground along their shoreline, not from their middle, which used to flood part of Bergville.

Where a street or flyover crosses a mapped building (`crossings.js`), the building stops below the deck, or the street gets a gap or an archway through it. Mapped roofs in the three cities stand on posts instead of being solid blocks. This is worked out at load; the map data and ids do not change. The shape of each gap is ours, not surveyed.

Roadside bulb signs (`marquee.js`) name eight places that do not exist; they light up after dark. Woods have ferns or tall grass, brush and fallen logs under the trees. The delivery van is a panel van with the same skin in traffic and when you drive it; so is the light truck, a cab with a box behind it. Timber taverns with a veranda (`taverns.js`, four invented names) stand on open level plots beside main roads, at most two in a square kilometre; you cannot order at them yet. Drivers brake for you on foot as well as for your car; they still cannot stop in no distance. Table Mountain's trail plants are the same species as everywhere else, and its slopes grow proteas and shrubs, not cactus.
`places.js` gives every named shop, café, bank and bar its own front: painted frame, glass with a room of that trade behind it (eight painted rooms, not enterable), a door, a fascia and sometimes a hanging sign. `shopWall` picks a wall that faces a road and keeps shops from overlapping. Up to 320 a tile; a shop with no free street wall gets none.
**Limits:** people do not yet walk to and from these spots; they appear and leave at a distance. There are no households. Most shops cannot be entered.

## Façades, street clutter and weather (December 2026)

| Part | State |
|---|---|
| Façades (`finish.js`, `buildings.js`) | **Invented on real footprints.** Eight wall styles (ribbon, curtain wall, plaster sash, face brick, piers, balconied flats, house, shed) picked from the building's kind, size and climate. Rooms and shop shelves behind the glass are drawn in the shader: you cannot walk into them. |
| Present-day cars (`src/core/carmodern.js`) | **Working.** A sedan, a hatchback and an SUV with curved bodies drive in traffic, stand parked and can be driven, with opening doors, bonnet and boot. The Gusheshe saloon and the police car use the same kind of body with an eighties shape. So do the minibus taxi, the cash van and the bakkie, whose tailgate folds down over an open bed. No makers' names. |
| Dust and splashes (`dust.js`) | **Working.** Your car raises dust on gravel, sand and veld, smoke when it slides on tar and spray in water; other cars raise dust on dirt roads. None in the wet. |
| Driving into rivers and dams | **Working in the country tiles.** A ford slows the car to a crawl and deep water nearly stops it. Inland water inside the three cities has no such drag yet. |
| Street clutter (`clutter.js`) | **Approximated.** Parked cars, poles and wires, street trees, bins, benches, hydrants, signs, billboards and murals are placed by rule from the real streets, not from a survey. So are fruit and clothes stalls on busier streets, picnic tables in mapped parks, umbrellas and lifeguard huts on mapped sea beaches, and paint on bridge columns. Railings stand near junctions on main city roads, wires drop from poles to low houses, and some flat city roofs carry a billboard. The twelve brands on the billboards are invented. Near ones are solid. |
| Weather (`climate.js`) | **Seeded, not live.** Each region has its own habits: afternoon storms on the Highveld, wind and winter-style rain at the Cape, a dry Karoo. The first day is always dry. A thunderstorm darkens the day and the street lamps and windows come on. Rain wets the tar, fills puddles, lowers grip and brings out umbrellas. Settings → Weather, or `world.weather`, holds one sky. Hikes run their own weather while you are on the route. Lightning is a picture and a sound: it hits nothing. After dark, wet ground goes darker under a lamp and mirrors it as one streak, and shops that are open at night spill light onto the pavement (`openShops` in `buildings.js`, the blue channel of `lampMap`). This is approximated from a light map: signs, windows upstairs and headlights do not show in the reflection. |
| Cars (`carfinish.js`) | Paint and glass mirror a sky, a skyline and a road **drawn by formula**, not the real street around them. Moving cars light their lamps after dark. Drivers go round the car you left standing. |
| Trees (`foliage.js`, `flora.js`) | A full version within 120 m of you, with shadows; a light one beyond that. |
| Phone | Held in the character's own hand with no finger over the glass, with RotOS and a sound for every press. |

Tests: `node --test tools/clutter-test.mjs tools/climate-test.mjs tools/dust-test.mjs`, `node tools/core-smoke.mjs "weather:" --city-gpu`.

## Being stopped, and being driven (December 2026)
`custody.js`: at one star an officer walks over and writes a fine: pay it, owe it, or walk away (two stars). At two stars and up, E near an officer puts your hands up. Arrest costs a fine and some hours; you come out at the nearest real station, and a car parked near you goes to its yard for R 450. Earlier fines and arrests raise the next fine, up to double. Nothing you own is taken.
`rides.js`: wave down a minibus with E, or use a mapped taxi rank or bus station, pick from nearby landmarks or towns further off, and it drives there on the route the map draws. E sleeps through the rest, F gets out when it is slow. Your own car waits where it was. The minibus follows its line exactly (it is not a physics car), slows for bends and for cars in front, but does not stop at red lights.
Close-up people used to be unable to walk under their own power more than 124 m from the region's origin, a limit from Core's island. The streamed world no longer has it, so officers, angry drivers and crews can chase you.

## Ground fill, real places, fighting (December 2026)

| Thing | Status | Where |
|---|---|---|
| National roads on generated land sit on the ground | **Working.** Each road follows one profile (`Wilds.roadY`: DEM plus only the 700 m octave of the fractal), the 25 m chunk grid (was 50 m) is cut to just under it along a corridor, and `groundAt` returns the road profile on the asphalt, so wheels and feet ride the ribbon. The old ribbon took the highest ground across its width and could only drop 0.5 m per 16 m, so it floated over dips while the car drove on the terrain under it. Measured near Worcester: ground query off the road profile at 10 of 1727 samples (junction overlaps), terrain above the road at 20 of 1727 (1.2%). | `wilds.js` |
| Car never sinks into the road | **Working.** Ride height follows the highest of the centre and the axle averages immediately going up, eases down. The old 5-point average lagged on climbs and dipped below crests. | `vehicle.js` |
| Flora and clutter | **Generated, no species survey.** Stone pines, gums, oaks, palms, fynbos shrubs, proteas, restio tufts, sandstone and granite boulders, burnt snags; chosen per sample from OSM land use, height, slope and distance to the sea, never on roads, pavements, paths, buildings or water. Full density on near tiles, trees and rocks only on mid tiles, none far. National chunks get climate-scaled bushes, stones and trees (full within 1.3 km, trees and rocks to 2.4 km). About 22 ms per tile in software GL. | `flora.js` |
| Roadside motels | **Invented.** Seven rooms, an office, numbered bays and a bulb sign on a level plot by a main road outside the cities, at most one in a square kilometre. The walls are solid. You cannot book or enter a room. | `motels.js`, `clutter.js` |
| Trains | **Mapped lines, invented trains.** Outside the three city regions one train at a time (freight or coaches) runs the line nearest you, over the mapped bridges, sounds its horn at crossings and leaves. Drivers wait at level crossings. It hits you or your car if you stand in the way; you cannot ride it. No timetable, stations or signals. The city regions and rail tunnels have no rail data, so a line ends there. | `trains.js` |
| Farm fences | **Mapped roads, invented fences.** Posts and wire, or timber rails on some farms, 8 m off main, minor and national roads in country squares, with a gap at every junction and at least every 195 m. Not a wall: driving through takes the posts down until the square reloads. People walk through them. | `fences.js` |
| Church towers | **Mapped churches, designed towers.** Four in five church buildings get a tower with a spire, a stone tower or a bell arch on the end nearest a street. Cathedrals, landmarks and buildings with mapped parts get no added tower. Church walls are plain with tall arched windows (façade style 8), and no shopfront is put on them. | `steeples.js` |
| Storefronts | **OSM names, designed look.** Restaurants, cafés, fast food, bars, shops, banks and pharmacies get a lit name sign and an awning on the street face of their building (party walls are skipped), cafés and restaurants get tables; up to 128 signs per tile in one atlas texture and one mesh. Fuel stations get a forecourt canopy, pumps and a name board beside the nearest road. Names as plain text, no logos. | `places.js` |
| Punch and shoot | **Working, simple.** 1 fists (jab, cross, hook via the character's own action overlays and `ATTACKS` timings), 2 pistol (shared `weapondata` numbers, the one `Arsenal`), click or J to attack or fire, hold right mouse to aim, R reloads. Hit pedestrians fall and get up; people near a fight or shot panic and run; a shot car stops then speeds off. Pedestrians have 100 hit points: every hit shoves them back along the blow (jab 0.7 m, cross 1.2 m, hook 1.8 m, shot about 1 m), a head or knee shot usually knocks them down, a body shot or jab rarely, hurt people (under 30) go down more easily; anyone with life left gets up after a few seconds, at 0 they stay down. Imported character models get loose eye, tooth and arm meshes re-parented to their bones (`adoptLooseParts`, rigimport.js). No police, ragdoll or NPC fighters yet. | `brawl.js`, `sim.js` |

Countrywide street detail, full interiors and manufacturer-specific vehicle replicas remain outside this implementation.

## Street life, spray paint and things that break (December 2026)

**Nothing hangs in the air.** `tools/world/stand_buildings.mjs` (run after `clear_roads.mjs`) brings down building pieces that OSM maps only from an upper storey; pieces that bridge a road stay up. It also gives back the main body of buildings whose mapped pieces cover less than half their outline (Gardens Centre, Sandton City, Golden Acre): before that only the tower was drawn and the shop fronts stood alone. 238 corrections across the three cities. The height of a body is inferred, not mapped. Station outlines stay open. Mapped canopies are a slab on posts with an underside. Entering a city region while driving loads the ground round the car and keeps the last picture up meanwhile (1.0 s in one measured run on the N2, 8.4 s before).

**Mountains, ground and the far view.** Working: `ground.js` dresses all open land with five generated texture layers (`tools/world/surfaces.py`: sandstone, scree, fynbos, veld, tar; original, nothing downloaded), and a height map of each city region darkens the kloofs and casts the mountains' shadow over the land and buildings as the sun moves. `tools/world/peaks.mjs` gives the distant relief the shape of the survey (up to 149 m of cliff was being rounded off). `tools/world/blocks.mjs` lists every building of real volume (39,957 in Cape Town, 42,041 in Durban, 32,817 in Johannesburg) for `skyline.js`, which draws them past the streamed tiles in one call, with lit windows and street lights after dark. Run both after any change to heights or buildings; `--check` says whether they are current. Approximated: rock beds, scrub and colours are drawn, not surveyed; distant buildings are turned boxes; distant street lights stand by buildings, not at mapped lamps. Not done: people, cars and trees are not yet darkened by a mountain's shadow, only by nearby shadows.

**Road surfaces.** Working: every ribbon in `roads.js` says what it is made of (`FINISH`: tar, cobble, paver, gravel, paint) in the third number of `aRoad`, and `finish.js` dresses it in region metres: tar with stone, stains and manhole covers, worn paint, gravel on dirt roads, and pavements in the same pavers as the built-up ground beside them. Junction patches match the roads they join. Streets with two to four lanes each way get lane arrows. Approximated: manholes, stains and wear are placed by hash, not surveyed; arrows do not reflect real turning rules. The mountains' shadow now also falls on people, traffic, trees, stalls and street furniture (`ground.js: inShadow`); fences, signal poles and animals do not take it yet. `tools/road-finish-test.mjs`.

**Maps and routes.** Working: both maps share one palette (`mapink.js`): relief, sea, parks, sand, buildings, and roads coloured by rank. The minimap draws each loaded square kilometre into one picture once. A route is a blue line on both maps, a row of arrows on the road ahead in your lane (`guide.js`), and a beam over the pin you dropped once it is within 1.5 km. Approximated: outside the cities the minimap shows ground without relief. Tests: `tools/mapink-test.mjs`, `tools/guide-test.mjs`.

**On foot.** `walker.js` turns what you ask for into a body with weight: it builds to a run (5.2 m/s) and, held straight, to a sprint (6.7 m/s), leans into turns, plants a foot to turn back and slides along a wall, losing only the speed that goes into it. `parkour.js` reads the solid boxes of the street (parked cars, benches, bins, low walls) and gives a vault up to 1.12 m or a climb up to 2.3 m; running at something low vaults it, jumping at it climbs it, with the hands held on its edge. `contact.js` handles bumps: palms against a wall, shoulders against people, who are pushed, look round and can fall at a sprint. A gun is held low and ready until you aim or fire. Approximated: building footprints are walls of any height, so house and garden walls that belong to a building cannot be climbed; mapped fences are not solid. Tests: `tools/walker-test.mjs` and the "on foot" browser test.

**Fist fights.** Blows on a rigged person go through Core's own `receiveHit`: they flinch where they were hit, stagger, block, parry or go down, and the player's body answers the same way (reels, slides back, loses the punch in progress). Hold the right mouse button to block (at the last moment it is a parry), Space with a direction while facing an opponent rolls, with a third of a second when nothing lands. A press late in a punch is remembered, contact holds the motion for a few hundredths of a second, and guards and mission crews can be hit with fists and guns. Test: "a fight goes both ways".

**Guns and armed crews.** The gun in the hand, on the ground and in an enemy's hand is Core's own model, with the shared reload motion. In a guard detail or a mission crew every second person carries a pistol (`armed.js`): they keep their distance, raise it where you can see it, need a clear line past the buildings and fire one to three shots at a time. The chance of a hit falls with distance and with how fast you cross the line of fire, and is zero during a roll. A beaten one drops the pistol part loaded. Going down ends the mission you are on and costs up to R150. Approximated: only buildings block a line of fire, not cars or walls, and they do not shoot at a car you are driving. Tests: `tools/armed-test.mjs` and the "guns are real models" browser test.

**Gun shops, parts and wraps.** About nine in ten loaded squares with houses have a gun shop you can walk into, and a third have two (designed places with fictional names, not real shops), marked on the small map; "Gun shop" on the Travel page points the way to the nearest. The bench sells the five guns, ammunition, sights, muzzles, magazines and grips, and seven wraps drawn in the gun's own metres (`gunkit.js` holds the prices and effects, `gunsmith.js` the models and the turning preview). What you fit changes the numbers, shows on the gun in your hand and is saved in this browser. The wheel (`wheel.js`) shows your own guns: tap Q and click or press a number, or hold Q, point and let go. The world stands still while a panel is open. Trees and bushes no longer grow through a shop or its door. Approximated: a suppressor shrinks how far a shot carries but does not change its sound. Tests: `tools/gunkit-test.mjs` and the "a gun shop sells guns" browser test.

**Fight gyms and your body.** Where a level 14 by 10 m plot is free beside a street, about two in five loaded squares have a gym (designed places, made-up names): a ring, a heavy bag, a pull-up bar and a treadmill under one roof. Each station is a short timing game; a clean set adds strength or stamina and costs energy, which food, time and sleep bring back. Food you have no room for becomes weight, running takes it off. Strength changes how hard you hit and your health, stamina and weight change your pace, and the character builder's own muscle and weight shapes follow, so you look like it (`body.js` rules, `gym.js` place and games). The trainer runs a ladder of eight fighters: an entry fee, two minutes, hands only, a knockout or a decision, and a purse. A loss costs the fee, not a clinic bill, and nobody calls the police. Your body is on the Things page and saved in this browser. Approximated: there is no grappling and no crowd, and a new body appears in one step. Tests: `tools/body-test.mjs` and the "a fight gym trains you" browser test.

**Crashes and flight.** Every car in the streamed world is a box with a mass (`crash.js`). A hit passes momentum and spin between both cars, so a tail shunt turns a car and a heavy one throws a light one; the struck car slides on its tyres, hits walls and other cars, and can go over onto its side or roof. Parked cars come loose the same way above about 12 km/h. Bodywork is cut finer the first time it is hit and bent where it was hit, on both cars. A hurt engine loses power and smokes, a hard corner hit leaves the steering pulling to one side, and a hard crash costs you health. A car that can still drive finds its lane again after a few seconds; at most 12 cars are loose at once. When the ground falls away faster than gravity can follow (a ramp, a hump, a crest), the car flies, cannot steer until it lands, and sinks on its springs when it does. On foot you cannot stand inside a car. Approximated: collisions are flat boxes, your own car never rolls over, bent bodywork is only drawn, and traffic does not fly. Tests: `tools/crash-test.mjs`, `tools/car-walls-test.mjs` and the "cars crash like cars" browser test.

**Taking a parked car.** Every parked car can be opened. The door is a timing game on a ring (press when the mark crosses the gap; each hit turns it round and speeds it up; three misses set off the alarm), and the engine is another (hold, let go inside the band, twice; too far floods it). Dearer cars have more turns and a narrower gap, and every car you start makes the next a little easier. They are abstract games: nothing about them describes a real lock or engine (`theft.js`). Someone who sees it reports it, and nobody notices a quiet one. Your old car stays where you left it, and pulling a driver out now uses the door. Tests: `tools/theft-test.mjs` and the "a parked car opens with one game" browser test.

**Spray shops.** Where a level plot is free beside a street, about half of the loaded squares have a drive-in spray shop (designed places, made-up names). The roller door goes up as your car comes, you drive in, and the bench opens on whatever car you are in, a stolen one too: 20 colours, 4 finishes, 7 wraps with a second colour, wheels, glass, and panel beating that straightens bodywork, engine and steering. You see every choice on the car and pay only for what you change; driving out without paying puts it back. With fewer than three stars and nobody watching, new paint ends the search. The look is saved with the car. Patterns are drawn over the body in the car's own metres (`style.js`), the building and bench are `garage.js`. Tests: `tools/style-test.mjs` and the "a spray shop opens its door" browser test.

**Water that answers.** Within 48 m of you the sea is also a small wave field stepped on the graphics card (`src/core/wake.js`, 384 by 384 cells of 25 cm, shared with Core's own water): swimmers, waders, cars and hulls press it down and let it up behind them, so rings, bow waves, wakes and rain rings come out of the water itself. It sleeps when nothing touches it. Hulls are springs on the water under five points (`float.js`): light boats hop off crests and slam, heavy ones plough through, and turning slides before the keel bites. The sea is not drawn inside the six nearest hulls. Swimming is a rolling front crawl; hold C to dive (up to 9 m, or the seabed) and Space to come up, with about 26 seconds of breath. Approximated: the wave field changes how the surface is lit and foams, not its outline; the view under water is tinted by distance with drawn light rays; nothing lives down there yet. Tests: `tools/float-test.mjs`, `tools/crafts-test.mjs` and the "the sea answers" browser test.

**No stalls while the map arrives.** A new square used to be prepared in one go, and every material seen for the first time stopped the picture while the graphics driver built its shader. Now `initTile`, `tileJobs` and `propSteps` in `manager.js` are generators run a few milliseconds a frame, grass is rewritten a few rows a frame (nearest first), and `src/core/warm.js` notices whatever joins the scene, has its shader built off the main thread, sends its pictures one a frame and shows it when both are ready (at most 0.9 s later; 0.23 s was the longest seen in an 18 s glide). No detail, distance or density was lowered. Gliding 25 m/s through Cape Town at 1280 × 720 on the same Mac: worst frame 164 to 180 ms before, 51 to 68 ms after; slowest 1% 59 to 62 ms before, 39 to 48 ms after; the middle frame is unchanged at 16.7 ms. Still open: frames of 40 to 60 ms do happen, mostly the driver finishing a shader. Browsers without `KHR_parallel_shader_compile` keep the old behaviour for shaders. Test: `node tools/warm-test.mjs`.

**Harbours, bridges and pavements.** `tools/world/quays.mjs` turns the surveyed harbours of Cape Town and Durban into quays: ground at 1.92 m, a wall and deep water beside it, with the humps left by ships and helicopters taken out. A road that runs out over water stands on a mole with rock armour. Low land the survey put under the sea, which the N1 ran through, is raised to a metre unless it is a mapped dam, river or vlei. `quays.js` draws the walls, kerbs, bollards, tyres and ladders. Which level of a bridge a wheel or a foot rests on is decided in `decks.js`; `node tools/world/drive_decks.mjs` drives every raised road in the three cities, ramps included, and reports each run that ends up under its own road (3 of 75,000, all in Johannesburg). `walkway.js` keeps people on the pavement: they walk one side of the street, stop at the kerb, wait for a gap and cross straight over. A person becomes a contact only after you have talked to them. Rails in a city tile are drawn wherever a train runs.

**Street scenes.** `scenes.js` describes about 75 small scenes (a barber under a canopy, a scrapyard, a car wash, a kickabout, a pool behind a house) as plain data: parts, people, what is sold and what you can do. `stage.js` lays them out for each square kilometre along the streets, in open lots, in the ground between buildings, under bridges and beside railway lines, and adds boundary walls and fences. What a place gets follows from the map: how large and close its homes are, its sheds, shops, sea and rails (`zones`). Every plot is tested against the surface raster, so nothing stands on a road, path, water or building, and it is the same on every visit. Models come from the asset packs (`tools/world/bake_kit.py` packs 136 of them into `data/world/za/kit.bin`) and from `kitmore.js`. Each 100 m square is one mesh, full close by and simple further off. The people of a scene join the simulation within about 230 m of you and leave past 300 m. `errands.js` holds the things to do: hoops, penalties, dancing, dominoes, washing cars, a haircut, searching skips, forcing containers, selling what you found. `debris.js` cuts a model into its own parts when it is hit; at most 120 pieces lie about, until you are 95 m away. Placement is procedural: the scenes are not records of what stands at those addresses.

**What a frame leaves out.** Working: `lod.js` skips people and traffic that are behind the camera and too far off to throw a shadow into view. People more than 60 m away, cars more than 110 m away and boulders more than 120 m away are drawn with lighter shapes. The far land is cut into 6 km sectors so the hills behind you are not drawn. On an Apple laptop at Helen Suzman Boulevard, 14:00: 10.9 million triangles a frame before, 6.1 million after; median frame 25 ms before, 18 ms after. Known limit: a new square kilometre arriving still costs a hitch, 56 ms at the 99th percentile when gliding at 25 m/s. Test: `tools/lod-test.mjs`.

**Spaza shops are rooms.** Every spaza (`stalls.js`) has a doorway, a counter, shelves and a keeper; walls and counter are separate solids (`SPAZA`), and the camera goes to first person inside because the room is 4.4 x 3.2 m. The barred hatch still works from outside. **Clothes can be tried on** in a clothing shop: *Try* dresses your character, one fitting at a time, and leaving without buying puts your own clothes back. Other shops still trade from a panel at the door.

| Thing | Status | Where |
| --- | --- | --- |
| Graffiti | **Working, invented.** Tags, throw-ups and pieces are drawn stroke by stroke as spray (soft edge, overspray, drips) and put on alley and shop walls by rule. Places of worship, schools, hospitals, museums and memorials are left clean. The writers' names are fiction. | `graffiti.js` |
| Spraying | **Working.** Key 7 or the gear wheel. It works like a gun: a crosshair in the colour of the can, hold and move freely, and the line runs on from one wall to the next. Building walls, yard walls, containers and spazas within 5.2 m take paint. R changes colour, `[` and `]` the cap (skinny, fat, roller), Backspace undoes. Your paint is saved in this browser only. | `graffiti.js`, `aim.js` |
| Moving on foot | **Working, checked in node at 30, 60 and 120 steps a second.** A little stick is a careful walk, a whole one or W a jog, and about 0.6 s of keeping going becomes a sprint by itself; Shift or L3 sprints at once and Z walks slowly. Settings has by itself, hold and press. It never starts by itself in a room, while you aim or in a fight. One button jumps, vaults, climbs over and climbs up; a press up to 0.14 s before you land or 0.12 s after an edge still counts. A low hurdle keeps 95% of your speed and a chest-high one at least 75%. After a high ledge you come out at 3.2 m/s if you keep asking, from a 6.7 m/s run. | `stride.js`, `walker.js`, `parkour.js` |
| Controller | **Working.** Everything you can do with the keyboard while you play is on the pad, except handing yourself a free gun (B). The bike, floatplane and ramp are on the dispatch board, D-pad right. The Controls page shows the names on your own pad. In the car hold circle to go back on the road. | `src/core/geo-pad.mjs` |
| Streets still loading | **Working, simple.** You and the car slow down before a piece of the world that has not arrived, instead of stopping dead at it. | `manager.js`, `stride.js` |
| Oddities | **Working.** Ten one-off things with no marker and no hint, from a heart of shells at Blouberg to a phone ringing in the veld. Each does something and counts once; all ten hand over a golden Kewer. Invented, in real places. | `oddities.js` |
| Home and work | **Invented routines.** In the morning people come out of real front doors, find the way round the garden wall to the pavement and walk off, or get into the car outside and drive away. In the evening they walk in with a bag or pull up at the kerb. Offices fill at eight and empty at five. They are drawn from people already in the square, only from where you cannot see them. Approximated: a door does not swing open, and somebody who leaves is not followed to one particular job. | `lives.js`, `habits.js` |
| Friends on the pavement | **Invented.** Now and then two people coming towards each other stop, talk for a while and go on their way, and somebody stands still to take a call. If one is frightened off, the other goes too. | `habits.js` |
| Trouble after dark | **Working, simple.** Near works yards and business streets, from about 19:30: a stranger falls in behind you, stops while you look at them, and gives up if you keep looking, get away or have a gun out; caught, you can pay, walk on or hit first. Two crews meet over a bag and really fight each other; you can take the bag, and whoever is still standing comes for you. Where it happens comes from what the land is used for, never from who lives there. | `prowl.js`, `incidents.js` |
| Crew corners | **Invented.** A corner a crew holds has a fire in a drum and old seats round it while they are out, and they are solid. Pieces that do not fit the pavement are left out. | `prowl.js`, `turf.js` |
| Holding a gun | **Working.** A long gun sits with its stock in the shoulder, the chest side on and the head down to the sights; a handgun is held out in both hands. The wrists of the skinned hand turn to the grip and the fore-end. | `src/core/weaponpose.js`, `src/core/rigimport.js` |
| Kinds of gun | **Invented.** 19 invented kinds of the five guns, each with its own numbers and shape. In the weapon wheel L1 and R1, `[` and `]` or the mouse wheel go through the ones you own. Shops sell them and armed people drop them. The shapes are cut from five models, so parts are stretched, not modelled. | `variants.js`, `wheel.js` |
| Crouch, slide, roof edges | **Working.** C, or cancel on a controller. Low is slow and quiet and people cannot see you behind a car; from a run it is a slide; over the edge of a roof you turn and hang. Leaps on a wall run into each other. Not tried with a physical controller. | `walker.js`, `climb.js` |
| Landmarks | **Approximated.** 24 more places in Cape Town, Johannesburg and Durban stand where the map has them: stadiums built round their real pitches with a field you can walk onto, lighthouses, the grain silo, the wheel, the Mandela Bridge pylons, sugar sheds and more. The shapes, colours and details are ours, with no logos. The sunglasses, the frame, the unfinished road, the headgear, the mast and the phantom ship are set on the nearest open ground, not surveyed. The first visit pays; most have a golden vuvuzela. They cannot be climbed. | `icons.js` |
| Seven more vehicles | **Working.** A little square hatch, crossover, estate, people carrier, long saloon, double cab and high-roof courier van. All drive in traffic, park at the kerb and can be taken, sold or stored. Sizes follow the wave 14 library models; the bodies are our own code, so doors, damage and interiors work. | `carmodern.js`, `carmodel.js`, `vehclasses.js` |
| Cover | **Working.** Containers, yard walls, parked cars and the houses on the plots stop bullets, yours and theirs. Somebody shooting at you has to see the part of you that shows, so crouching behind a low wall hides you and they come round it. Rounds leave a hole and a puff of what they hit, car windows break, light things fall apart and cases fall out of the gun. Approximated: solids are boxes, moving traffic hides you only when you crouch, and indoors a round leaves no hole. | `cover.js`, `brawl.js`, `armed.js` |
| Walk-in plots | **Working.** Empty plots can hold a whole house with its own yard: ten kinds, chosen by city and by the size of the homes round them. The gate, stoep and rooms are really there, so you walk in off the street without a loading screen, and can go through the rooms once a day; at night somebody is more often home. Ten kinds of flats have a hall you can stand in. Tyre shops, wash bays, a detail studio and a paint shop have bays open to drive in. Bicycles, scooters and delivery riders wait outside shops. Upstairs floors in the two-storey houses are not reachable yet. | `blocks.js`, `stage.js`, `errands.js`, `tools/world/bake_kit.py` |
| Driving with style | **Working.** The handbrake throws the tail out and the throttle holds it there; opposite lock or lifting off brings it back. Drifts, near misses, jumps and flat-out runs build a score that pays when you settle and is lost in a crash. They also fill a boost: Shift, or the left stick button. Tyres leave rubber on tar for 45 seconds. People on foot never count as near misses. The feel on a physical controller has not been checked. | `flair.js`, `vehicle.js`, `dust.js` |
| People notice | **Working.** Climb high and passers-by stop to film or point; hold a drift or land a jump and some cheer, which adds to the run. Drive at someone on foot and most jump clear. About one in seven does not look up. | `onlookers.js` |
| Takedowns and counters | **Working.** Crouch behind a crew member or guard who has not noticed you and one hit puts them out quietly, unless a mate is looking. Block at the last moment and your next hit always lands and floors them. The hit that ends a fight slows down. | `takedown.js` |
| Working ground | **Invented.** 23 more scenes on empty plots: freight yards, a quay crane, truck depots, reef courtyards and shift canteens (Johannesburg only), artists' yards, a concert outside the hall, campsites, beach chalets and roundhouses. They are chosen by what the map says the land is for. None copies a real business or site. | `grounds.js`, `tools/world/bake_kit.py` |
| Keeping it quick | **Working.** Somebody walking a planned route follows the pavement directly instead of being tested against every wall (they are still solid, and a hit or a fall puts them back in the full physics); people behind you are drawn from fewer frames; the ground under someone who has hardly moved is remembered. The picture only loses sharpness when that really buys speed: a step down that gains less than 7% is undone. Measured on one Mac on Long Street at midday, 1280 by 720: the world's own work per frame went from about 14 ms to about 11 ms, and the picture stays at full resolution at about 40 frames a second, where it used to drop to half resolution for about 48. | `src/core/phys.js`, `src/core/main.js`, `rig.js`, `manager.js` |
| Sitting down | **Working.** Benches, chairs, crates and low walls of a street scene, and the sofas, chairs and beds of a room. You face the way the seat faces, get your breath back, and stand up by moving. | `sitting.js` |
| Hotels | **Invented.** A share of the tall buildings that carry no name on the map are hotels with made-up names and a lit sign over the door. Pay at reception and a room is yours until the morning. Or rob it: rooms are locked, some floors have a guard, and the guard at the lift asks who you are; you can talk your way past, pay him, or not. A named hotel is never one of these. | `hotel.js`, `indoors.js` |
| Stop streets | **Designed, not surveyed.** Where streets meet without a traffic light the smaller one gets a sign, a line and STOP on the tar, and traffic stops, looks and goes. Which street gives way is worked out from the street classes, so it can differ from the real corner. | `stops.js` |
| Parking level | **Working.** Each home has one, through the door beside the lift: six bays with the cars you keep. The same cars are at every mechanic. | `parking.js` |
| Buying a house | **Working.** Make an offer in an ordinary house you got into. The price comes from its size. Bed, fridge and wardrobe are then yours, it is marked on the small map, and it can be sold again for a little less. | `deeds.js` |
| Street events | **Working.** Every few minutes, on foot and not wanted, somebody grabs a bag and runs, or two people corner a third. Catch, give back or keep; walk on or step in. Who does it is random, never by area or looks. | `incidents.js` |
| Stalls | **Working.** They pack up when they close, and none stands without its seller. | `streetlife.js` |
| Alleys | **Approximated.** Wheelie bins, bags and cartons stand along narrow gaps between real buildings, clear of every wall. | `clutter.js` |
| Things that break | **Working, simple.** A car breaks bins, benches, signs and stalls into at most 90 pooled pieces, and shakes leaves off shrubs. Trunks and boulders stop the car. A punch breaks small things. Buildings do not break, and things are whole again when the tile is loaded again. | `smash.js` |
| Beaches | **Invented people on mapped sand.** Sunbathers, paddlers, swimmers, ball games, an ice cream cart, surfboards and sandcastles, from 07:00 to 18:00. Swimmers stand in the water; they do not swim strokes. Close up they are the simple figures, not the full characters. | `leisure.js` |
| Park braais | **Invented.** About half the picnic tables have people, a drum braai and smoke in the afternoon. | `leisure.js` |
| Your engine | **Working, synthesised.** Built from single firings of 4, 6 or 8 cylinders at three speeds, cross-faded by revs and opened up by load. No recordings. | `src/core/city/engine-voice.js` |
| Buildings in streets | **Corrected in the three cities.** Mapped footprints that crossed a street are cut open, roofs under flyovers are lowered, and walls that leaned into a lane stand behind the kerb. About 7,000 outlines moved and about 1,200 very small ones were dropped, so these outlines no longer match OpenStreetMap exactly (they carry `cut: 1`). Run after `bake_decks.mjs`. | `tools/world/clear_roads.mjs` |
| Homes | **Working.** Each city has one: 16 on Bree, Goudrif Court (Johannesburg) and Salt Air Court (Durban). The lobby is cut into the real footprint at street level, so you walk in without a cut. You stand in the lift, press E, watch the doors close and the floor counter run, and the screen fades once to the flat. The buildings are real outlines; the interiors, names and staff are fiction. The Cape Town flat has a roof garden with a pool. | `homeplan.js`, `homes.js` |
| Walled yards and back doors | **Working.** `plots.js` works out the ground behind and beside each suburban house from its real footprint and what lies round it (streets, paths, water, neighbours), puts one to four home scenes in it, and walls it with one of the local kinds of fence. Every yard has a gate beside the house or a gap in the wall, and the walls can be climbed; `tools/plots-test.mjs` walks into 400 made-up ones. The walls stand on guessed plot lines, not surveyed ones. Larger houses have a back door on the wall where the inside passage ends; you can knock, force it, walk in and walk out into the yard.
| Asset waves 09 to 12 | **Partly used.** 206 of about 1,150 new models are packed by `tools/world/bake_kit.py` (kit.bin grew from 18 to 25 MB) and used by the scenes in `locale.js`: street stalls, places that open at night, the promenade and beach, courts, local plants, farms and homesteads, and back yards. The Woodstock and Johannesburg façade pieces, broken boundaries, road scars and clinic, school and cinema interiors are not used yet. | `locale.js` |
| Light and rooms indoors | **Working.** `roomlight.js` cancels the street's light inside and adds daylight from each window, sun patches and up to eight lamps that stay in their own room; `roomstyle.js` gives each room its own paint, tiles, frames, shelves and rugs. People indoors are still lit as if outdoors.
| Nights | **Working, approximated.** Street lamps light the ground, walls and people near them through one lamp texture, far windows are lit by rule, and Table Mountain is floodlit. The moon has no highlight on wet or shiny ground. Each region has its own mild colour grade. | `lighting.js`, `ground.js`, `src/core/env.js`, `identity.js` |
| Yards, open lots, guard rails | **Invented, by rule.** Back yards and empty plots get scenes that suit the area. Rails stand where a fast road has a drop beside it. | `scenes.js`, `stage.js`, `roads.js` |
| Health and hunger | **Working.** Health mends slowly up to a share while you are fed; with no food it falls slowly. Food fills it again. | `body.js`, `gym.js` |
| Screen while you play | **Working.** Health and food sit over the small map, petrol joins them in a car, with a card for the next turn and one naming the vehicle. Wanted stars say whether anyone sees you. Settings, Screen turns each part off. | `hud.js`, `shell.js` |
| Pause music and sounds | **Working, synthesised.** An original slow score plays while the game is paused, and buttons, money, stars and vehicles have short sounds. No recordings. Settings, Sound has four volumes. | `score.js` |
| Radio | **Working, with a limit.** Game stations start by themselves in every car. Online stations open the official player, which has no way for a page to start it, so you press Play in it once; game radio goes on until then. | `radio.js` |
| Real stations | **Working, not all tried.** 28 South African stations with a public iono.fm player, the ones near you first, in the car and on the phone (Pulse, Radio). The stations are theirs and can change or go off air; the player and its Play button are iono.fm's own. | `radio.js`, `shell.js` |
| Mechanics | **Working, approximated.** Beside a mapped petrol station wherever there is level open ground, and in most squares with houses. Drive in to repair, respray, or leave a car (at most six) and take another. Kept cars are listed at every mechanic, wherever you left them, and dents show as condition, not as bent panels, when a car comes back. Placed by rule in about four of five squares with a level plot. | `garage.js`, `stalls.js` |
| Map filters | **Working.** 15 kinds of place, the closest useful ones, and all three homes. Mapped places come from OpenStreetMap; mechanics, gyms, gun shops and spazas with the white pin are the game's own. | `map.js` |
| Number plates | **Invented numbers in each province's format.** No crests. | `src/core/plates.js` |
| Distant buildings | **Approximated.** One box per building beyond the loaded streets, the real outline nearer. Windows fade into floor bands, bays and roof edges as they shrink, and some of those are lit at night. | `skyline.js`, `finish.js` |
| Distance flicker | **Changed.** The depth buffer runs reversed where the browser has `EXT_clip_control`, so far surfaces keep their order from 0.06 m to 140 km. Other browsers keep ordinary depth. | `src/core/depth.js` |
| Inside buildings | **Working, invented by rule.** Walk up to almost any building and it plans its floors, rooms, furniture, stairs and lift inside its real outline as you reach the door; nothing is stored but what you took. Of 910 sampled buildings 878 can be entered; the rest are too small. Houses, flats, offices, shops and warehouses. Knock, go in when it is open, or work the lock; drawers, safes, alarms, people at home and asleep. Mapped names, places of worship, schools, clinics, museums and real named shops are left out. The rooms are not the real ones. | `insides.js`, `indoors.js` |
| Crowds and traffic | **Approximated.** People and cars are kept round you by kind of street, area and hour, added out of sight and removed behind you. Numbers are set by hand, not counted. People also meet in groups: queues, choirs, brass bands, markets, car meets, workouts, board games. Ranks, car parks and food courts stand on concrete; braais, kickabouts and scrapyards on bare earth. | `flow.js`, `scenes.js`, `stage.js`, `streetlife.js` |
| Side jobs | **Working, invented.** About 40 written jobs from people in the street, by area, that use homes, garages, gyms, paint, the phone camera, boats and minibuses. Time limits follow the road distance. A job is only offered where what it needs exists. `tools/core-smoke-jobs.mjs` plays each one from start to finish, though it reports what happens inside a step (a photo, a won bout) instead of performing it. | `quests.js`, `life.js` |

## Playtest fixes (24 December 2026)
- **Strobing over the city.** Every two seconds the sky re-lit itself and wrote its own, far thicker haze for one frame. The streamed world now holds the haze (`env.fogHeld`). A still photo could not show it; it was found by comparing frame with frame.
- **Land spikes.** `tools/world/despike.py` repairs broken survey points (a 3,510 m needle near Macassar, a peak and a pit by Bloubergstrand). `--check` fails if one comes back.
- **Airfields.** `airfields.js` with `data/world/za/airfields.json` (1,146 fields, made by `tools/world/airfields.mjs`) levels the ground under every mapped runway. Boarding a plane lines it up on a long enough runway; holding W takes off.
- **Knocked out.** `ko.js`: you stay down as long as you like, E lets three hours pass, then you get up. A dressed body now lies on the ground (its hips used to stay at standing height).
- **Hills.** The foot planner (`soma/gait.js`) carries the speed of the ground, so the hips no longer sink into a slope and the legs no longer whirl. A steep climb slows a sprint.
- **Paths** follow the ground at both edges, 4.5 cm proud, instead of lying level 18 cm up. Trail steps are set into the slope.
- **Sitting.** `seats.js` reads the seat height from the shape of the chair or bench and folds the legs to fit. One seat, one person.
- **Full bodies.** The 20 nearest people wear one (18 dressed), whatever they are doing, and the nearest take them over from the furthest. Beach-goers still use the simple figure.
- **Hooting** by stuck cars is gone, and a stuck car now finds its way out after 7 seconds. **Stars**: about a third as many.

## No empty blocks (24 December 2026)
- **Houses on bare city streets.** `infill.js: fillStreets()`. OpenStreetMap has the streets of Cape Town and Johannesburg, but on many of them nobody has drawn the buildings. Free plots beside such streets now get a house the size of its neighbours, or a shed in an industrial area. **These buildings are invented by rule, not mapped** (`hs: 'infill'`). Parks, woods, rock, water, pitches, airfields and steep ground stay empty. Not in the national land cover or the far horizon, so they appear when a square loads.
- **Edges of the detailed cities.** 129 squares that lay outside a city's data were blank and hid the country's own map. They are out of the manifest, so the national data shows there; squares the edge runs through are joined (`joinEdge()`).
- **Open ground and country roads** have their own scenes (`scenes.js`, zones `open` and `road`): building sites, half-built houses, farm stalls, truck stops, tyre places, container yards, boats on trailers, road crews.
- **Proving ground.** `tools/world/proving.mjs` writes `venues/made.json`: a 4 km circuit, a kart loop, a dirt track, a 1 km drag strip and two paddocks of cars on the empty land east of Cape Town International. **Designed, not a real place.** The three loops time your laps.
- **Paint.** Names on highway barriers, bigger pieces on ramp walls (`graffiti.js: roadside()`), and more walls in town.
- **Mechanics buy cars** (`garage.js: worth()`): by model and condition, less without papers, and less for each one you bring in quickly.
- **The sea outside the cities.** The national survey has the sea at 0 m, level with the waves, so its sand showed through along the whole coast. `wilds.js: seabed()` lets the ground fall away below one metre; buildings and roads at the water's edge keep dry ground.
- **Place systems (packs 33 to 38).** Public parks get play areas, outdoor gyms, lapas and braais; working harbours get catch sorting, net mending and fish stalls; streets get open-fronted repair shops and each city's own bus stops; towns in each province get a library, hall, clinic or farm store in that region's building style. Those town buildings are set dressing, **not mapped facilities**. Kalk Bay, Gansbaai and Lambert's Bay are placed by hand because the map has no harbour shape there.
- **Petrol stations.** Measured: 509 of the 533 in the three detailed cities have a shop you can walk into. The other 24 have no room for one.
- **Traffic.** Up to 130 cars per square in the cities (was 95) and 64 in the country (was 44).

## Streets with habits, and a phone worth opening (24 December 2026)

Working: 23 new street scenes from asset packs 39 to 44 (skips, wheelie bins, a tyre bay, café tables, a drinking point, a potjie on the coals and more; `scenes.js`, baked by `tools/world/bake_kit.py`). Drivers pick their next street before the junction, brake for the corner and drive round it on a curve (`sim.js`: `turn`, `corner`, `cornerSpeed`); after seven seconds behind something that will not move they pull out round it; minibus taxis stop at the kerb. People on foot go into shops and come out again, look in windows, get onto a taxi that has stopped, jog early and late, and walk faster in rain (`habits.js`).

The phone's home screen shows the time, weather, place, what matters now and your money, every app by name, and four apps on a shelf. New apps: Nearby (work, shops and finds around you, one tap sets the route), Lift (a minibus to well-known places at the usual fares, or your own car brought to the kerb for R 120) and Logbook. A pin dropped in Maps now also sets the route on the road. Place names and key prompts stay off the screen while you read it.

Every room of a roadside motel can be knocked at, forced and searched, and four in ten or so have a safe behind the picture (`rooms` in `motels.js`); you and your car stand on the motel's paving, and grass no longer grows through it. Your own car's body leans out of bends on its springs, dips under the brakes and sits back under power, with the wheels flat on the road (`sway` and `squat` in `vehicle.js`).

Gyms and drive-in mechanics choose their level plots before the small shops, and look along every street of a square (`plan` in `stalls.js`). The door you stand at beats a bench or a passer-by beside it, and the door your job sends you to beats everything (`aimFoot` in `daily.js`).

Fixed: walls that shared one place flickered against each other (`stepsBack` in `buildings.js` moves the lower one back 7 cm; 106 of 837 buildings in the square at the middle of Cape Town). A body was shown before the pictures on its clothes had arrived, so people stood bare for a few seconds (`dressed` in `builderchars.js`). The phone was held by the stand-in hand if your body loaded after you opened it.

Approximated: people who go into a shop are simply not drawn until they come out; nobody follows a full day from home to work and back. Not measured: the effect of any of this on frame rate.

## Night crews, old cars and deep water (24 December 2026)
- **Water you can swim in.** `tools/world/lakes.mjs` digs a bed under 714 mapped lakes, dams and vleis in the three cities, down to 6 m (the depths are **invented by rule**; the survey records only the surface). `lakes.js` holds the levels. Run it last of the ground tools.
- **Lit windows.** `finish.js`: about 60% of house windows and 44% of office windows are lit after dark, and walls go darker around them.
- **Police ranks.** `police.js: RANK`. One star: a car and officers on foot. Two: more of them. Three: they shoot. Four: rifles and road blocks. Five: a helicopter with a searchlight. Towns without a mapped station send a patrol from two stars up.
- **Crews.** `turf.js`: three made-up crews hold corners in industrial and commercial land, mostly after dark, shown as a red ring on the small map. Pay, walk on, or fight; win and their stash is yours and the corner stays quiet for 40 minutes. Corners come from mapped land use and the clock, never from who lives nearby.
- **Finds.** `finds.js`: about six in ten 3 km patches of country hide one thing, always the same one: a shed with an old car, a strongbox (R9,000 to R70,000), a crate, a crashed plane or a diamond claim. Cities have fewer. Each can be emptied once; a question mark shows on the small map within 420 m. All invented.
- **Old cars.** Karoo GT, Kewer 1300 and Ouma 62: original shapes, found in sheds, worth R28,000 to R74,000 to a mechanic, never in ordinary traffic.
- **People.** `looks.js: CAST`: 22 bodies dressed from the Character page's wardrobe instead of random suits. Officers, workers, crews and people who live outside each have their own. Bags and heights vary per person.
- **People who live outside** have bedding, a trolley and a name. Money or food gets you a tip about the nearest find. They are never hostile.
- **Animals.** Eleven more kinds, more groups at once, and flocks overhead (`fauna.js: Sky`).

## WorldTruth (buildings)
Each imported building keeps sourced facts and their provenance apart from the mesh. Fields: `h`/`hs` (tag, levels, inferred), `mh` min height, `rs`/`rh`/`rd` roof shape, height, direction, `col`/`rc`/`mat`/`rm` appearance, `parts` (OSM `building:part`, which replace the outline's massing), `ps` per-field source, `tt` tier. Tiers: T1 real footprint (height inferred), T2 real footprint + sourced height or parts, T3 T2 + appearance tags, T4 authored landmark (`GeoWorld.landmarks` holds OSM ids whose procedural mesh is skipped; the asset is placed by those coordinates). `world.building.inspect` returns `truth` with every field's source. Roofs: flat, pyramidal, hipped, skillion and a true gabled form for four-corner footprints; with no roof tag only small houses get the old inferred pyramid.

Cape Town today (OSM, 22,540 buildings): 8,133 T2, 53 T3, the rest T1. 1,007 parts, 16 min heights, 57 roof tags. OSM is simply sparse here, so most massing is still inferred. Better coverage needs another legal building dataset conflated in `tools/world` (not added yet). Zone-based facade grammar (Phase 3) and mid-LOD roof simplification are not done.

## Gate 01 (city foundation), first slice: surface classification
Verified (node, 107 committed Cape Town tiles, `node tools/world/check_surface.mjs`): park trees standing on a road, pavement, path or building went from 646 of 17,609 (3.67%) to 0; buildings whose foundation hovered more than 5 cm over the ground under their own footprint went from 133 of 22,540 (0.59%) to 0 (foundations now reach the lowest ground sampled along the edges and inside, not only at the vertices); road centreline points classify as road 99.99% (52,508 of 52,511).
Verified (headless Chrome, software GL, `node tools/core-smoke.mjs "world: green"`): the same camera over the densest cluster of old offenders, with `?surface=0` (rules off) against the default: green pixels at the old tree spots 39% to 45% before, 0% after; `--shots-surface` writes matched frames to `docs/city/`.
Not done yet: the surface data does not drive the Core (island) grass scatter or any shader; roads still have no junction geometry, lanes, markings, crossings or kerbs; the importer drops `width`, parking, railways and entrances, so those classes do not exist; no adaptive terrain LOD; Studio's Map-to-Core GLB import (`src/core/mapimport.js`) is a separate path that bakes geometry with no semantics and was not changed. Nothing here was run on a phone.

Junction patches (slice 2, `roads.js: junctionNodes`): a vertex shared by 3+ drivable segments gets a round asphalt patch as wide as its widest road, so square ribbon ends no longer leave corner wedges. 2,587 junctions across the first 40 committed tiles. Verified: renders without errors and road tests pass; one frame in `docs/city/junction-after.png` (shadowed, no matched before frame, so the visual improvement is NOT measured). Still no markings, crossings, kerbs or turn geometry.

### Each city's own kerbs, and a spaza you can walk into

Scenes in `scenes.js` can name a `city` (they appear nowhere else) and a `most` (how many a square kilometre may have). Cape Town has parking terminals and bicycle hoops, Johannesburg stone-filled benches round a street tree and hand deliveries, Durban covered pavement bays with fruit sellers and delivery cages. Models are from asset pack 29.

`shortleft` is the furnished shop of asset pack 28, baked into one model by `spaza()` in `tools/world/bake_kit.py` from the maker's own layout, with the goods simplified. Its walls and fittings are listed in `ROOM` in `stage.js`, so the doorway is open and the aisle can be walked. You buy at the hatch or at the counter inside; the fridges do not open, and every one carries the same name board.

Street trees are planted before the scenes. Once a square's scenes stand, any tree that would grow through a stall or a wall is taken out (`Stage.fell`); the others stay as shade.

## Level ground and a clean horizon (2026-12-25)
- `python3 tools/world/level_bumps.py` runs after `despike.py`: it takes rooftops, cranes, ships and single false survey points out of the ground in the three cities and along the coast. Real hills stay. `--check` reports without writing. Follow it with `airfields.mjs` and `lakes.mjs`.
- The far sea turns into the sky above it with distance (`meltIntoSky` in `src/core/glsl.js`), so there is no grey bar where they meet.
- Measured in the game at Cape Town, Johannesburg and Durban airports: about 117,000 points on runways and taxiways, none with grass and none with ground above the tar.

## Shooting, hits, falls, faces and going somewhere at once (2026-12-25)
- `aim.js` owns the mouse. Click the world once and it is captured: move to look, left to fire or punch, right to aim, Esc for the menu. Your character stands to the left of the reticle, both walking and aiming. Every gun has its own kick, zoom, spread and mark. A small aim help bends the shot, never the camera.
- `vitals.js` decides what a hit does. Head and chest: down for good. Belly: down and staying down. Leg: hurt, limping, cannot run. Arm: hurt and drops what they hold. Hurt people recover after about a minute and a half. The mark turns white, amber or red to say which.
- `src/core/soma/limp.js` gives every fall its own plan: how long each part keeps its strength and how the body comes to rest, with hard joint ranges in the physics. Bench of 60 falls (`tools/limp-test.mjs`): before, 30 ended in a ball; now none, and no two are alike.
- `faces.js` decides who somebody is once, the first time they are needed. The far figure, the near figure and the full body are the same person in the same clothes. People who come and go by the clock only do it where you are not looking.
- `travel.js` covers a jump across the map: the street pulls away into the grainy map, the map glides there, and it opens when the new place has loaded. Under a quarter of a kilometre there is no cover. Reduced motion gets a plain dissolve.
- `climb.js`: jump at any building wall and hold forward to climb it, hand over hand. Left and right go along it and round corners, jump leaps, back and jump lets go. In the air you catch the wall you fly into. The wall is the drawn one, read out of the city when you touch it, so you go round balconies and the roof is a real floor. Landmarks cannot be climbed yet.
- A fall hurts from about five metres, and from about eight and a half you do not land on your feet. When you go down the camera comes round to look at you from a clear side.
- `police.js`: heat does not fade while anybody in uniform can see you, and running from them earns more stars, up to four. Out of sight they search where they last saw you; after twelve seconds it starts to fade. A car whose officers are all down is replaced. Officers, guards and crews can be shot and run over like anybody else.
- `guards.js`: banks always have a guard at the door, supermarkets and jewellers nearly always, other shops sometimes. They walk a short beat and react to a crime near them. Hold a gun on one from close by or from behind and he may kneel and put his down; get it wrong and he shoots and calls it in. What they carry differs, and it stays on the ground.
- `invented.js`: every bank and cash machine from the map gets an invented name, because banks can be robbed here.
- Banks (`bankjob.js`, the plan is `bank` in `insides.js`): open from 8 to 17. Point a gun and it starts: the public kneel, each guard has about two seconds, and a gun held on him from close by may bring him to his knees. The alarm runs for forty seconds; the panel is by the door. Drawers, the vault (the dial) and what is in it. Out with the alarm stopped is two stars, out with it ringing is three or more. Shut for the rest of the day afterwards.
- Aiming and shooting now work indoors, in every building: over the shoulder, stopped by walls and closed doors, and the people inside can be hit.
- Junctions (`claim`, `plan` and `over` in `sim.js`): where there is no light, whoever gets there first goes, together with anybody whose way does not cross theirs. Junctions a few metres apart, as on a dual road, count as one, and nobody drives into one they cannot leave. Cars wait in a queue rather than pull out round it; they go round something that really stands still. `node tools/traffic-flow-test.mjs` runs real streets with as many cars as the game puts there and measures how long cars spend inside one another. Means over eight runs, before and after: Long Street 1.63 to .41 seconds a car a minute, Johannesburg's centre .91 to .40. It is less, not none.
