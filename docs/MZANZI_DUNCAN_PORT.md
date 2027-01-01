# Duncan Road: mapped Cape Town harbour

Duncan Road at the port is a working industrial corridor, not a continuously built commercial street. The separate Sea Point road is outside this change. Read-only OpenStreetMap API extracts found 28 named port-road ways and all 281 mapped building ways within 200 m already present in the packed map. We do not add invented houses or warehouses to legitimate open rail, dock and storage yards.

## Source and implementation
Four existing mapped OSM polygons (ways 422641596, 423037310, 423189691 and 424495911) are normalized into a small region-coordinate sidecar. Each quantized vertex exactly matches the corresponding existing packed geometry, at decimetre precision. Attribution: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright); [API](https://wiki.openstreetmap.org/wiki/API_v0.6). Actual harbour and explicitly concrete/asphalt industrial port/depot grounds are available to each intersected tile rather than the centroid tile only. Existing roadway, water, building, and vegetation ownership takes precedence; above-sea-height ground is required. Harbour parcel protection prevents unrelated synthetic infill there. Future imports classify those explicit tags and index them across intersected tiles.

Mapped storage tanks and silos use metal shells and roofs based on their actual mapped polygons, heights and radial normals, without invented occupied-building windows, doors or HVAC. Named lit multi-lane service roads use the existing street-prop path; driveways and unlit service roads are excluded. No roads, colliders, map scale or vehicle physics are changed. Distant skyline substitutes remain approximate.

No additional imagery or footprint dataset was incorporated. Overture dataset access was blocked by remote endpoint/DNS; municipal GIS reproduction was not authorized; Microsoft machine-generated footprints were not imported without validation against port cargo/containers.

## Verification
- Five packed-map tests passed: 16 inherited port area fragments, 393,412 m² concrete and 8,308 m² asphalt; occupied raster classes remain unchanged; 502 mapped buildings preserved and 507 exterior infill candidates outside the protected parcels.
- Twelve mapped tank polygons produced 552 triangles without fictitious windows or roof fixtures. Six actual lit service ways generated 19 eligible lamp proxies.
- Native Chromium/WebGL rendered four actual mapped Cape Town tiles with source renderer and atlases in three matched road, tank and yard views. Baseline: no mapped port hardstand detail, tank metal vertices or eligible lamp proxies. Candidate: 74,850 hardstand cells, 2,480 metal vertices, 23 lamp proxies, 76,928 triangles (baseline 85,188); zero GL errors, 19 draws in both.
- This is local mapped renderer/geometry proof, not a full-world browser playthrough or nationwide port building census.
