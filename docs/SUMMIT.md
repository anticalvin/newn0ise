# Table Mountain hike (Core, Cape Town)

Open `/core.html?start=world`. The world starts at Company's Garden; use the Map, or the command `{"cmd":"world.summit.goto","station":"trailhead"}`, to reach Platteklip Gorge. The hiking HUD appears whenever you are on or near the mountain.

## What is surveyed, inferred, generated

| Thing | Status | Source |
|---|---|---|
| Platteklip Gorge route (334 vertices, 2054.2 m) | **surveyed** (mapped OSM ways, 0.1 m quantised) | OSM ways 23750040, 221908338, 479583040, 221908339, ODbL |
| Ground height | **surveyed at about 30 m**, resampled to a 10.4 m grid in the tiles | AWS Terrain Tiles (SRTM) |
| Rock relief, sandstone terraces, cliff texture | **synthesised** (`mountainDetail`, a few metres of amplitude above 110 m, fades to zero at tile edges and on the tread) | this repo |
| Maclear's Beacon position | **inferred** from the highest DEM sample on the table (1084 m, the beacon is 1086 m), within about 30 m | DEM |
| Cableway stations | **inferred**, approximate | placed against the DEM |
| Tread, steps, ladders, chains, stations, photo spots | **designed** on the surveyed route | this repo |
| Plants (fynbos shrubs, restios, proteas) and rocks | **generated** by elevation, slope and aspect; no species survey | this repo |
| Weather, tablecloth, wildlife | **simulated** | this repo |

## The game

* Walk past the trailhead (or press Start timed ascent) to start the clock. Five stations along the gorge; the first four are checked in order, the fifth is the top of the gorge. Taps at Lower slope, Gorge and Plateau refill stamina (90 s cooldown).
* The summit objective is Maclear's Beacon, across the table from the top of the gorge. Medals for an on-foot ascent: gold under 22 min, silver under 32, bronze under 48. The cableway gets you up, but rides do not count for a medal.
* Stamina drains on steep ground, when running, on scrambles, and faster in wind and cold. At zero you are exhausted: slow, no running, until stamina climbs back to 25.
* Three steepest stretches of the route are ladders and chains (hold forward). Elsewhere ground steeper than about 45 degrees stops you unless it is a low ledge: the walker mantles ledges up to 1.75 m using the same limits as the shared traversal profile (`MOTION.mantle`).
* Collect eight photo spots (face the landmark, press P) and photograph rock dassies. Baboons grow curious, then bold, then steal a snack (stamina) once; charge at them to scare them off.
* Weather cycles through clear, breezy, tablecloth (cloud above about 800 m, thick fog on the table, cold) and rain. Wind gusts on the table stagger you.
* Progress (summits, best time, photos, titles) is saved in `localStorage` under `n0ise.summit.v1`.

Commands: `world.summit.status|start|goto|photo|cable|weather|stamina|reset` (see `describe`).

## Tests
`node --test tools/summit-test.mjs` (rules, trail length and continuity, stations reachable, medals, wildlife, weather) and `node tools/core-smoke.mjs summit:` (real page: tread, detail, no plants on the tread, a full on-foot walk of the route, scrambles, cableway, photos).
