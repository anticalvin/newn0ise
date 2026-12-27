# MZANZI: Mixed-use streets / Wave 46

103 unique original editable visual model candidates across six regional architectural families. These are locally informed fictional scene studies, not replicas or operating building plans. Static scenery only.

| Family | Models | Visual intent |
|---|---:|---|
| 347 | 18 | Cape Woodstock and Salt River mixed-use heritage shop-house and studio |
| 348 | 20 | Johannesburg vertical corner block with public retail interior |
| 349 | 16 | Durban shaded art deco mixed-use apartment retail frontage |
| 350 | 16 | Soweto neighborhood mixed-use homes, backyard rooms and local storefront |
| 351 | 16 | Provincial main-street veranda and multi-tenant storefront architecture |
| 352 | 17 | Eastern Cape coastal-city commercial street and covered public entrance |

## Integration handoff

- Map each visual family using existing building, parcel, neighborhood and venue classifications rather than placing it everywhere. In projects/templates/open-world, buildings.js already provides facadeStyle, truthOf, buildGeometry, openShops and BuildingIndex; places.js provides frontageRoads, shopWall and Places. Build on these rather than replacing mapped geometry or inventing a competing shop registry. Preserve current roads, terrain, house layouts and authored landmarks. Treat upper windows, shop thresholds, balconies, roofs and rear yards as a coherent site; not a stack of unrelated objects.
- Pick a complete assembly OR its component models, never both. Place on supported ground and reserve full transformed footprints. Validate sidewalk and street clearance, property boundaries, visible doors and continuous pedestrian paths. Move overlapping props to valid locations without erasing intended detail.
- Register furnished interiors through the current shop/venue systems with correct entrance/exit coordinates; match interior and exterior floor heights. Upper floors depicted in exterior shells are not automatically navigable. Verify reachable doors, actual collision, and sufficient clear paths before making them playable. Stock and furnishings are static art unless separately integrated.
- Use native editable sources for variation. Keep buildings visually distinct by frontage, materials, roofline, scale and stock, not random recoloring. Preserve varied cultural and economic contexts without stereotypes. No real logos or copied images.
- Test an approach from street level, visible coherent façade, entry into a public shop, leaving and returning, and correct placement after streaming. Test controller and keyboard, tall and sloped parcels, street seams and performance. Static support and geometry checks are not proof of gameplay collision/navigation.

[Model index](SA-WAVE46-MIXED-USE-INDEX.csv) lists archive paths, model members and SHA256 fingerprints.

### Reviewed scene families
- 347 Kiln & Kind: two-storey Woodstock shop-house, separate studio cutaway and rooftop terrace, 18 models. 1,326 sampled actual GLB bounds entry checks.
- 348 Cornerline Court / Shelf Control: Johannesburg four-storey street block, grocery/café cutaway with produce, pastry and coffee furniture; 20 models. 1,326 sampled actual geometry route/support checks.
- 349 Mallow Court: four-storey Durban Deco corner, Leaf Before tea/spice and Odd Cup craft retail, separate apartment view; 16 models. 3,400 sampled source-box support/headroom checks.
- 350 Hem Street: Soweto adjacent home-business and brick home, shared rear lane and annex, furnished alteration shop and rear textile workroom; 16 models. 7,293 actual geometry bounds samples.
- 351 Jacaranda Arcade: Pretoria two-storey veranda frontage, Paper Trail bookstore and Mend Again haberdashery; 16 models. 3,172 sampled support/clearance checks.
- 352 Algoa Terrace: Gqeberha terrace and three separately stocked shops (Bay Brew, Page Turn, Clay Day), 17 models. 3,978 sampled support/clearance probes.

The 103 exact native reexports and 2,574,984 indexed triangle references passed independent geometry validation with no nonfinite or degenerate triangles. The authors reported 20,495 total sampled static placement/support/clearance checks across 16 composed studies; the checks are not physics certification. Real final model render sheets were visually reviewed. Each archive contains source/rights notes; no protected images or real-brand copies. All names are fictional design candidates. No gameplay code or release marker changed.
