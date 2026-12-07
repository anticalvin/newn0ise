# Map: a real place as 3D objects

Code: `src/geomap.js` (data, projection, geometry; no dependencies), `src/geomap-ui.js` (the sheet, small map, scene objects, hand-off), `src/core/mapimport.js` (Core side). Sample and tests: `data/geomap-sample.json` (synthetic, made by `tools/make-geomap-sample.mjs`), `node --test studio-app/test/geomap.test.mjs` (geometry, no browser) and `node studio-app/test/geomap.cjs` (browser: needs `node studio-app/test/serve.cjs 8793` from the repo root). Screenshots: `docs/ui/map/`.

**Credit.** The idea follows [OpenGeoWorld](https://github.com/perezjoan/opengeoworld) by Urban Geo Analytics (MIT): pick a place, pull open data in the browser, build a 3D city. We read its README and approach and wrote our own smaller version; no code was copied. Data: © OpenStreetMap contributors (ODbL), Terrarium elevation tiles (Mapzen, AWS open data). The sheet shows this credit. Details in `THIRD_PARTY.md`.

## Use
3D page, Scene tab, Map, **Open map**. Search a place or tap the small map, pick Small (250 m radius), Medium (500 m) or Large (1 km), **Build map**. Progress shows with Cancel. Terrain, buildings, roads, water and green areas arrive as five scene objects (`Map · terrain` and so on) you can select, hide, recolour, move or delete. **Try the sample** builds a bundled synthetic town with no network. **Open in Core** sends the layers into a blank Core scene (`core.html?start=blank&from=map`), where each is an ordinary asset entity you can select and move, and you keep building around them.

Free sources, no key: Nominatim (search), Overpass (`overpass-api.de`, then `overpass.kumi.systems`), OSM raster tiles (picker only), Terrarium tiles on `s3.amazonaws.com/elevation-tiles-prod`. If a server is unreachable the sheet says so and offers **Try again**; if only elevation fails the ground is flat and a note says so.

## How it works
1. Overpass returns ways (and water/park relations) as geometry in the picked square. Terrarium tiles are stitched and sampled (zoom picked from the size, at most four tiles).
2. Local metres around the pin (x east, y up, z south). Terrain is a grid (72 to 104 per side by size) whose lowest point is 0.
3. Buildings are extruded footprints (ear-clipped roofs, flat), roads and waterways are ribbons draped on the terrain, water is flat polygons, green areas are polygons split into small triangles and draped.
4. Everything runs in slices of about 10 ms with progress and cancel; counts are capped by size (for example 1500 buildings at Medium), nearest the pin first, and the sheet says when something was left out.
5. Hand-off: one GLB per layer in the existing IndexedDB hand-off store (key `geomap`, ten minutes), imported by Core through the normal `asset.import` (licence ODbL recorded) and placed with `asset.place` at the layer's own pivot so they line up. Only terrain and buildings collide.

| Feature | Status | Notes |
|---|---|---|
| Search a place, tap a small map, three sizes | Working | Search is Nominatim; the picker map is raster tiles with pan, tap and zoom buttons. |
| Terrain from elevation tiles | Working | Relative height (lowest point 0), about 5 to 20 m per cell depending on size. |
| Buildings, roads, waterways, water, green areas as separate objects | Working | Tested on the synthetic sample and on mocked Overpass. |
| Progress, cancel, network error with Try again, offline sample | Working | Unit and browser tests. |
| Save and reopen in the 3D page | Working | Stored as custom geometry; colour and roughness return, double-sided and depth offsets do not. |
| Open in Core: blank scene, editable entities | Working | Five asset entities; select, move, delete, add more. |
| Building heights | Approximated | `height`, then `building:levels`, else 6.5 m for houses or 10 m, varied per building. Flat roofs only; no roof shapes, `min_height` or building parts. |
| Multipolygons | Approximated | Outer rings only; holes (courtyards, islands) are filled. Rings over 160 points are skipped. |
| Roads | Approximated | Draped ribbons with a width by class (or the `width` tag); no junction joins, bridges, tunnels, lanes, sidewalks or markings. |
| Water | Approximated | Flat at the ring's lowest ground height; the terrain is not carved. Waterways are ribbons. |
| Features that cross the edge | Approximated | Points are clamped to the square, so the shapes bend at the border; roads are cut. |
| Large cities | Not verified | Caps keep the count down, but only the sample and mocked data are tested here; no real device. |
| Facades, roofs textures, trees, sidewalks, imagery, GLB or GeoJSON export, Overpass retries by tile | Planned | OpenGeoWorld has these; we do not. |
| Map objects in Core after a reload | Not verified | They are ordinary asset entities, so they should save with the Core scene, but this was not tested. |
