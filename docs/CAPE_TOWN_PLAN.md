# Cape Town first

## Visual direction from the ten supplied references

Aim for early-2000s open-world art direction with accurate Cape Town geography. Keep the scale, gradients and sightlines of the real streets. Use simple silhouettes, softly weathered textures and strong colour separation. Spend geometry on things that break the skyline or cast a shadow at walking height. Keep the phone overlays out of the game.

**First visual test — one uphill Bo-Kaap block.** Frame it from pavement height with a parked hatchback, a seated resident and two walkers. The kerb follows the slope while each front door has a level landing. Check the same block at noon, sunset and blue hour before expanding the kit. At noon, white trim should hold detail. At sunset, warm light should strike one side of the street while the other stays cool. At blue hour, shop windows and lamps should draw the eye.

| Photo | What to carry into the world |
| --- | --- |
| 1 | Long road perspective, repeating guardrail posts, worn wheel tracks, gravel shoulders and distant ridges softened by dust. Reserve the dry palette for inland routes. |
| 2 | Bo-Kaap plaster in coral, turquoise, ochre and lime. Raised parapets, sash windows, individual stoep steps and cobbles where mapped. Keep colour stable per house. |
| 3 | Working harbour with striped awnings, painted hulls, mooring ropes, nets, crates and seals on the quay. Boats rock gently in sheltered water. |
| 4 | Rugby grounds with upright posts, worn grass, moving players and spectators along the touchline. Keep views through to the mountain. |
| 5 | Backyard braai with glowing coals, drifting smoke, mismatched chairs and neighbours facing each other around a table. |
| 6 | Preserve Table Mountain’s stepped profile from hiking paths and the penthouse. Layer dark foreground rock, readable city blocks and hazy distant docks. |
| 7 | Clear blue midday sky, dark teal Atlantic, small wind ripples and short white wakes. Kites lean with the same wind that drives the water. |
| 8 | A takeaway hatch at dusk, hand-painted menu, friends sharing a Gatsby by a parked car, passing cyclist and warm streetlight. |
| 9 | Promenade palms rooted on the paved side, open sand, scattered groups on towels, a darker wet strip and narrow breaking foam. |
| 10 | Minibus taxi queues with visible passengers, sliding doors, boarding gestures and kerbside waiting space. Keep through traffic moving. |

Use shared activity points for sitting, queuing, serving and talking. Place them at usable seats, counters and stops with clear approaches. Test in motion from a car and on foot. Capture matching portrait views with the HUD hidden and check that the location and activity read at phone size. These are proposed art and behaviour targets.

**Proposed first playable milestone** — Leave your penthouse at 16 on Bree, take the lift to reception, walk out onto the correct street, drive through the Foreshore into Woodstock, park, enter a mapped restaurant, order, and return home after dark. Save halfway and resume at the same door with the same car. A second drive along Sea Point to Clifton tests the coast. Check tile coverage before locking routes, especially the western edge.

## One world, two ways in

Core is the engine. On the locally tracked origin/main, src/core/leviathan.js selects a denser late-afternoon Salt River start in the same GeoWorld used by South Africa. This south-africa-upgrade checkout has newer local map work and no Leviathan selector. Preserve both sets of work. Compare source and tile schemas on a clean integration branch before rebuilding. Never merge generated bundles by hand. Offer one South Africa map with Explore and Leviathan starts, shared home and map edits, separate activity progress and selectable traffic budgets. Keep old links working. Generated City remains a useful sandbox for testing individual rooms and street props.

## Baseline and evidence

Run node tools/world/cape-audit.mjs and node tools/world/road_quality.mjs against the same tile revision. Local snapshot, including uncommitted data:

- 338 baked tiles, 1,900.3 km of drivable ways, 629 bridge ways including paths. The 95th percentile grade change across tile borders is 6.02 percentage points. RMS road roughness is 7.5 cm. These are geometry metrics, not a measurement of handling.
- 32,746 building records. Only 170 have direct height tags, 9,185 use levels and 23,391 infer height. Even tagged values need checking. Measure missing footprints against an independent reference.
- Of 751 restaurant, café and fast-food point records, 616 fall in one footprint, 134 in none, one in several. This test includes neighbouring tiles. It cannot verify tenancy, floor or entrance. Count building-tagged venues separately and deduplicate.
- 104 beach polygon pieces. A mapped exclusion already exists. Reproduce the reported trees before changing scatter density.

## 1. Protect driving and rebuild the worst crossings

Record fixed-input runs on a hill, a tile seam, a ramp and both levels of a flyover. Log wheel contacts, speed, body pitch, suspension travel, surface ID and frame times. Freeze vehicle.js handling. Keep the regional bake in tools/world/bake_roads.mjs and original height grid. Rank abrupt changes by traffic class and inspect the worst 20 before smoothing anything. Target a seam p95 below 2 points while retaining real hill profiles.

In projects/templates/open-world/roads.js, bridge ribbons currently interpolate local endpoints above terrain. manager.js groundAt samples terrain in detailed tiles. Bake continuous distance-based deck profiles across way and tile boundaries, constrained at abutments and checked against lower roads. Import OSM node IDs for junction topology. Use layer, bridge and tunnel tags to flag conflicts. Never connect roads merely because their projections cross. Keep unknown clearance for review.

Build mesh, tyre contacts, walker floor and traffic splines from the same indexed triangles. Carry previous deck and elevation through movement, spawn and save. Switch via connected ramps. Test driving under and over the same point, reversing across seams, reloading on a deck and leaving a car on it. No floor swaps or floating wheels. Keep the old terrain path for ordinary roads until replay parity.

Then rebuild a Foreshore interchange with tapering merges, painted islands, shoulders, parapets, piers clear of traffic, lane arrows, destination boards and continuous dash phase across tiles. Import turn:lanes, directional lane counts, destination, width and surface. Use [SARTSM freeway signing](https://www.transport.gov.za/wp-content/uploads/2023/02/V2C5.pdf) for sign placement. At street level join kerbs around corners, cut driveways, align crossings with pedestrian routes and place stop lines before the crossing. Add drain grates, repaired asphalt and cat's eyes only near the camera.

## 2. Make each block recognisable

Pilot CBD towers, Woodstock rows and hillside homes. Compare [municipal 2D footprints](https://citymaps.capetown.gov.za/agsext/rest/services/Theme_Based/Basic_Services_Infrastructure/MapServer/19) with OSM by polygon overlap and address. Review split buildings and podiums manually. Check redistribution terms and ODbL compatibility before importing. Keep feature IDs, dates, source and confidence per field. Use [City 5 m contours](https://citymaps.capetown.gov.za/agsext/rest/services/Theme_Based/ODP_SPLIT_2/FeatureServer/0) derived from 2024–25 LiDAR to check slopes against the resampled ~30 m DEM. Contours cannot supply roof heights or kerb profiles. Seek licensed ground and surface elevations for those.

Keep real footprints, roof parts and setbacks. Sample foundation corners and step plinths on hills. Generate frontage from street-facing edges with entrances, stoep steps, boundary walls, gates, garages, balconies and meters. Select materials and roof families from mapped tags and reviewed neighbourhood examples. Hand-author prominent silhouettes first. Audit a fixed 30 buildings per pilot for footprint, floors, roof, entry side and street-view alignment. Report verified, estimated and unknown fields separately.

## 3. Open the doors

Replace places.js nearest-facade search within 30 m with a shared venue index. Join point to polygon across tile borders, then mapped entrance and walkable pavement. Resolve shared malls by unit or lobby. Queue ambiguous records for review. Never attach an unmatched business to a neighbour automatically.

Generalise manager.js single geo.store to a pool keyed by region, building, unit and floor. Cut only the active doorway, preserve upper floors, pin the entrance tile and transform local colliders on rebase. Use src/core/city/interior.js compileInterior and walkGraph for layouts, src/core/buildingkinds.js furnish for meshes, existing retail interactions and Leviathan indoor audio. Fit rectangles inside polygons and test furniture clearance after placement. Fall back to an authored foyer for irregular footprints. Generate one active room and prefetch the next. Save only changes and stable IDs.

Start with a café, sit-down restaurant, office reception, apartment lobby and shop. Restaurants need host, seating, service aisle, kitchen pass, till, toilets, order and payment. Give larger buildings a staffed desk, directory and lift. Houses get domestic layouts. Use fictional interiors unless a licensed plan exists. Test arriving, ordering, leaving, unloading and returning with state intact. Scale by validated entrances, not generated room count.

## 4. Your home at 16 on Bree

Use local building 1125233758, upper part 1420022504, tagged 118 m and parent tagged 36 levels. The footprint crosses a tile edge. Anchor in region coordinates and retain both tiles. Design an original residence inside the upper plate, with the roof and facade cut only around the occupied level. Check actual sightlines in engine before fixing glazing. Preserve the streamed city outside.

| Space | Design and interaction |
| --- | --- |
| Arrival | Reserved parking bay, brass lift controls, concierge, private lift vestibule, ribbed oak pivot door, key tray and a lit artwork alcove. Call the lift from either end. |
| Living room | Recessed curtain tracks, full-height corner glazing, wide linen sectional, stitched cushions, travertine table, record player, sleeve collection and dimmable reading lamp. Sit and listen as city noise falls with closed sliders. |
| Kitchen | Veined stone waterfall island, three stools, brushed steel tap, espresso machine, stacked ceramics, under-cabinet lighting and a concealed pantry. Make coffee and carry it outside. |
| Studio | Nearfield monitors, keyboard, camera shelf and a wall of saved in-game Cape Town photographs. Select a print from your captures. |
| Suite | Slatted screen, low bed, bedside switches, dressing room with outfit mirror, fluted glass shower and stone bath. Sleep advances the clock and saves. |
| Terrace | Recessed loggia with wind screens, built-in bench, braai, succulent planters, edge lighting and drainage. Open the doors for wind and distant traffic. |

Target a 20 × 16 m envelope after fitting to the rotated tower plate. Reserve a continuous 1.2 m walking path. Author furniture as reusable groups with close-up detail only indoors. Persist blinds, lights, music, outfit, photos and parked vehicle. Test sunrise, sunset, rain, lift return, phone touch targets and reload inside. No duplicate tower shell across windows.

## 5. Coast and city life

Trace both manager.js streetProps and Flora.build. Render debug overlays for beach, water, green, slope and rejected placements. Ensure sand survives overlapping land-use polygons. Bake neighbouring tile margins and test canopy radius against dry sand and the high-water band. Keep promenade palms behind the boundary. Separate tree exclusion from low dune grass and rock placement. Assert zero tree overlaps at all detail levels and after tile reload.

Feed one signed shore-distance field to terrain.js, surface.js and ocean.js. Distinguish sandy coves, granite shelves, seawalls and harbour edges. Blend dry sand, tide-darkened reflective sand and receding foam. Use existing Gerstner waves with depth-driven breaking, local shelter and wind. Avoid surf through piers. Compare fixed low and high tide views at Clifton, Sea Point and the harbour. Add footsteps by surface, wind exposure and spatial breakers.

Bring Leviathan traffic, audio and pedestrians into this same route. Give people destinations, queues, crossing phases and opening hours. Let the player recognise the same receptionist and find the parked car after dinner. Use coarse simulation beyond view.

## Release gates and expansion

Measure on a named midrange phone before setting density. Target 30 fps with p95 frame time under 33.3 ms on each route. Repeat five loops and check memory plateaus, origin shifts, draw calls and streaming stalls. Batch repeated props, use facade atlases and drop unseen interiors first. Run world-test, road_quality, check_surface and browser replays for both launches. Rebuild and commit bundles and cache hashes with engine edits.

Expand outward through the peninsula, Cape Flats, airport and N1/N2 corridors in downloadable packs. Validate each boundary, left-hand routing and saves before adding Durban and Gauteng. Keep national relief and trunk roads as fallback. Publish coverage by district with separate measures for terrain, footprints, height evidence and accessible venues. Never label generated interiors as surveyed replicas.

## First playable visual pass

[Compare actual captures](cape-views/index.html). Open South Africa, then select **Home** or use `n0.exec({cmd:'world.goto',place:'16 on Bree'})`. This fast-travels the car and player and opens a fictional rooftop suite. **Street** returns to the nearby road. The furniture, records and lift doors are visual props. There is no staffed lobby yet. The palette uses a rough Bo-Kaap boundary. Traffic includes decorative minibus models. Barriers are visual, and bridge physics still need the deck work above.

After importing Cape Town, bake roads and then run `node tools/world/cape-shore.mjs` to derive estimated offshore depth. The original 2026 tiles needed a one-time repair before baking. Future imports filter missing pixels before resampling. Run `node tools/world/cape-visual-test.mjs` to verify hashes, borders and geometry. Beach polygons now repeat across touched tiles, so count unique area IDs when measuring coverage.
