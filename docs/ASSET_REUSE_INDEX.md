# N0ISE asset reuse index — search before modeling

**Owner's production decision: reuse our models and discovered assets, do not create another pack just to organize them.** This is the cross-project entry point into the existing asset registries, authoring archives and model generators. Before building a new prop, vehicle, room, landscape, or interactive scene, search this index, inspect the actual source/mesh and choose the best existing asset. Use the complete assembly **or** its modules, not both. Reuse source and stable IDs; make new geometry only when the existing vocabulary cannot meet the brief.

This inventory was checked against repository tree `a2b41808eb6fc18f6bf45748bcdadd6355a616fe` (2026-12-31). Counts are snapshots of the named registries, not frame-render measurements or a total of unique assets across N0ISE. Run the queries below against current HEAD; do not treat an old count as a target.

## 1. Choose the correct library

| Need | First place to look | What's there now / status |
|---|---|---|
| Everyday game props, furniture, retail fixtures, architecture and recreation; rapid Core placement | [Core catalog](../assets/core/catalog.json), [model kit](../src/core/modelkit-list.js), [furniture](../src/core/furniture.js), [Room props registration](../src/core/roomprops.js). Core **Models / Build**. | 37 base records (27 bundled GLB, 10 generated), 32 furniture definitions, 228 original Model Kit definitions and 17 bundled photographed Room props exposed to Core. 313 distinct registry IDs altogether after the duplicate `street.bench` ID resolves to the later Model Kit definition. They are available to place, not all present in any scene. |
| Already packed South African open-world scenery at efficient game scale | [Street kit](../data/world/za/kit.json) + matching `kit.bin`, [shared loader](../projects/templates/open-world/stage.js) | 1,490 model keys with measured bounds, packed vertices/indices and full/far LOD ranges. Actual runtime library used by the MZANZI streaming stage; being in the library does not prove a particular model is spawned. |
| South African authored asset archive: full-detail, modifiable hero models, household life, brands and natural regions | [Archive README](../asset-library/south-africa/README.md), [complete catalog](../asset-library/south-africa/catalog.json), [reference notes and model indexes](../asset-library/south-africa/references/) | 592 ZIP records; 10,990 listed GLB outputs total, 10,988 tagged candidate-not-integrated, 2 archived-superseded. Includes assemblies and constituents, alternate versions, multipart files and art studies. **Not** 10,990 distinct installed game assets. Some selected names already survive in the separate packed runtime; see section 3. |
| Dense dramatic lighting, film compositions, environments, nature, architecture, vehicles and props | [Film source](../src/film/film.js), [kit folders](../src/film/kit/), [place templates](../src/film/places.js), [Film guide](FILM.md) | 104 original named kit generators and 15 place recipes. Procedural geometry generated on request, not 104 downloadable GLBs. |
| Neural-Net authored realms, fantastical avatars and retro scenery | [Neural library](../assets/neural/library.json), [per-file license](../assets/neural/LICENSE.md), [AFTER/LINE](../assets/neural/after-line/manifest.json) | 362 CC0 prop GLBs and 63 CC0 body GLBs; 25 original AFTER/LINE prop GLBs with separate manifest. Body file count is not the number of current playable selector options. |
| Humans, fitted clothing, materials, morphs, hair, eyes, animation | [Character assets](../assets/human/library.json), [credits](CHARACTER_ASSETS.md), [human runtime](../src/human.js), [wardrobe](../src/wardrobe-kit.js) | Packed base/morph and fitted asset data; 34 hair, 235 clothes, 12 brows, 4 lashes and 13 skin entries. Not standalone rigid GLBs; preserve the Character Builder identity/outfit path. |
| Photographed bedroom/cinema/electronics clutter | [Room props](../assets/room-props/), [Room world](../src/room/world.js), [Core adapter](../src/core/roomprops.js) | 21 tracked local glTF + bin + texture sets; 17 advertised in Core as `photo.*`, 4 heavier Room scans intentionally excluded. |
| Editable 3D source, hero material and geometry studies | [Model script examples](../src/model/examples.js), [part/scene registry](../src/model/parts.js), [modeling guide](MODELING_AGENT.md), [3D detail benchmarks](../asset-library/3d-detail-benchmarks/README.md) | 18 complete model example IDs and 13 native part/scene recipe IDs; original art ZIPs with source and exports. Not all are assets with mapped interactions or realtime LODs. |
| Online photographed assets not yet in the project | [Poly Haven model browser integration](../src/phmodels.js), Core model search source `polyhaven` | On-demand CC0 discovery and retrieval. Local Room copies are separate. Not a claim that every online result is installed, cached, or usable offline. |

## Native editable model families

For original furniture and architecture derivatives, 3D → Model → **Examples & model families** now offers 12 editable examples across Tables, Crates and Windows. The same Model picker and `modelscript.examples` discovery are used by Core. These are source recipes, not duplicated archive meshes. Select a family, change dimensions with Recipe parameters (in 3D), then explicitly Add to scene. Export a model bundle to keep editable source; GLB carries named geometry and materials. See [Native asset families](MODEL-ASSET-FAMILIES.md) for stable IDs, provenance and acceptance gates.

## 2. Core's existing placeable asset library

In the current Core editor, use its Models/Build search. The documented Core **browser** command interface exposes the same catalogue; only use it on an authorized project. Find the ID, inspect its evidence and bounds, then place deliberately:

```js
await n0.exec({cmd:"model.search",query:"bench",source:"catalog",limit:25});
await n0.exec({cmd:"asset.catalog",category:"nature",limit:50});
await n0.exec({cmd:"asset.inspect",id:"nature.tree.pine"});
// After checking the scene/ground/ownership and selecting the intended model:
await n0.exec({cmd:"asset.place",assetId:"nature.tree.pine",at:[12,8],id:"garden_pine_01"});
await n0.exec({cmd:"model.add",name:"furniture.sofa",at:[2,3],yawDeg:90,newId:"lounge_sofa"});
await n0.exec({cmd:"entity.inspect",id:"lounge_sofa"});
```

Exact API shapes: [GAMEDEV.md](GAMEDEV.md#commands-134) (search for `model.search`, `asset.inspect`, `asset.place`, `model.import` and `scale.check`), [Assets class](../src/core/assets.js). `Assets` uses registered metadata, a cached importer, floor-normalized models, shared procedural geometry and an 8 MiB GLB cap. An unloaded GLB may show placeholder bounds/triangles: await actual asset load before evaluating size, collisions or rendering. Unknown IDs fail rather than magically matching another registry. The static catalogue JSON is **not** the whole runtime catalogue; the constructor also registers furniture, model kit and local Room props. Avoid replacing existing IDs. Entity IDs and asset IDs are different.

Useful exact Model Kit / furniture IDs:

- Nature: `nature.tree.oak`, `nature.tree.birch`, `nature.tree.pine`, `nature.tree.cypress`, `nature.rock`.
- Towns: `street.lamp`, `street.lamp.old`, `street.trafficlight`, `street.bench`, `building.cottage`, `building.townhouse`, `building.shopfront`.
- Shops and inventories: `retail.shelf`, `retail.product.can`, `retail.product.bottle`, `retail.product.box`, `shop.vending`, `shop.arcade`, `shop.jukebox`, `shop.display`. Existing store prefab: `retail.convenience` (separate interactive runtime).
- Lived-in rooms: `furniture.chair`, `furniture.stool`, `furniture.armchair`, `furniture.sofa`, `furniture.sofa.two`, `furniture.table`, `furniture.bed`, `furniture.bookshelf`, `furniture.dresser`, `home.piano`, `office.laptop`, `office.monitor`.
- Sport / wilderness / frontier: `sport.hoop`, `sport.goal`, `sport.ring`, `camp.tent`, `camp.logseat`, `camp.picnic`, `farm.fence`, `harbour.boat`, `harbour.dock`, `beach.lounger`, `scifi.terminal`, `scifi.door`.
- Photo-quality tabletop details: `photo.alarm_clock_01`, `photo.boombox`, `photo.portable_cassette_player`, `photo.filmstrip_projector_8mm`, `photo.vintage_video_camera`, `photo.wicker_basket_01`, `photo.wooden_stool_01`. Local Poly Haven CC0 glTF sets; retain dependent textures/bin.
- Original Core code-based models are in `src/core/modelkit-list.js` (with dimensions, tags, category and a builder). Original furniture in `src/core/furniture.js`. Kenney shipped GLBs under `assets/core/kenney/` follow the MIT evidence in the catalogue, and traffic-kit assets separately have CC0 evidence. Read [Core asset ledger](CORE_ASSETS.md) and [THIRD_PARTY.md](../THIRD_PARTY.md).

## 3. Reuse MZANZI's already packed models first

The street library is separate from the Core editor registry. It is real existing optimized authoring: `data/world/za/kit.json` gives each ID's `b` (bounds), `v/i` (full vertex/index ranges), `V/I` (far), `s` (position quantization), and its binary is `kit.bin`. These are flattened, vertex-coloured, metre-scale models, not the full original textured GLBs. The old bake script selects specific archive members; it is not a blanket auto-import. The other packed catalogues `home.json`, `resale.json`, `station.json`, `ward.json` have corresponding `.bin` files and are loaded in their own actual runtime systems; search each by exact model key. Do not merge their ID namespaces or guess a name from an archive filename.

Exact existing street-kit examples: `01-forest-slat-bench` (204 full/198 far triangles, bounds [-0.9,0,-0.266,0.9,1.01,0.266]), `01-cast-quay-bollard`, `01-cooldrink-can-upright`, `01-mini-builder-skip`, `01-shade-cloth-shelter`, `01-taxi-bay-gabled-roof`, `02-minibus-duty-wheel`, `02-open-picnic-table`, `02-secondhand-book-stoop`, `03-heavy-gusset-skip`, `worn_brown_sofa`, `yard-cooking-table`. The exact same packed library is supported by the native Studio/3D Stage composer in [model-stage.mjs](../tools/model-stage.mjs): **`core:01-forest-slat-bench`** (prefix is for Stage only), `lod:"far"` or `"full"`. Example stage input:

```json
{"assets":[{"name":"woodland_rest","model":"core:01-forest-slat-bench","lod":"full","instances":[{"at":[8,0,4],"rotate":[0,20,0]}]}]}
```

See [Studio stage guide](studio-stage/README.md). The documented protected command `node tools/n0.mjs model core-assets bench --json` searches that packed catalog when authorized, not Core's interactive asset registry. Stage uses the packed library's simplified materials; inspect the source GLB/native archive when authored texture detail matters.

Runtime: use the existing `Kit` class (`projects/templates/open-world/stage.js`) and its `get(id)` returning cached `full/far` data. `weld(...)` batches placements; Stage handles bounded streamed cells, grounding and collision. Reuse the relevant gameplay adapter, not just its visual geometry:
- Street kit: `stage.js`, `clutter.js`, `flora.js`, `buildings.js`; actual regional vegetation / surface and rules for clear footpaths.
- Domestic: `homes.js` (`Room`, `Homes`), `homeplan.js` (source floor and door contract), `indoors.js`, `penthouse.js` (actual Bree suite). An archived penthouse GLB is not authoritative for the current live apartment.
- Vehicles: `src/core/carmodel.js` (`buildCarModel`, `carMesh`; visual profiles such as `metro`, `suv`, `citi`, `estate`, `cross`, `dcab`, `courier`, `panelvan`); `projects/templates/open-world/vehicle.js` real Car runtime, `traffic-models.js` and `craftmodels.js` visual craft factory (`craftMesh`, `craftBody`; scenic `launch`, `kayak`, `yacht`, `moto`, `quad`). A new static taxi mesh does not create a working vehicle. Keep actual vehicle class, interaction and ownership semantics.
- Archive source selection and license lineage: [tools/world/bake_kit.py](../tools/world/bake_kit.py), source package member matching against the catalog. It rebuilds the *whole* packed library, so do not run blindly just to reuse an existing model. The binary/current gameplay adapters must remain compatible.

## 4. Authoring archive: exact member discovery before adding anything new

The source of truth is [South Africa catalog JSON](../asset-library/south-africa/catalog.json), not ZIP filenames in a chat, old model counts, or preview renders. Each pack includes `id`, archive path, SHA-256, provenance, status and exact GLB members with individual bytes/hash: lookup first; use a compact already packed counterpart if appropriate. Inspect the original editable/native source and the local reference documents (CSV per wave, proofs, reports) for hero art. Only extract the one member and needed dependencies into a staging area after verification; do not unzip hundreds of archives or duplicate whole libraries in runtime assets. Multipart packs require their accompanying instructions. Superseded assets should not displace newer revisions.

A few concrete starting points (exact pack IDs and member basenames; the catalog gives the **full internal path**):

| Direction | Existing starting point |
|---|---|
| Road, train, street markets | `28-short-left-spaza` / `hero-spaza-overstock.glb`; `30-country-roads-padstal` / `country-farm-gate.glb`; `278-taxi-rank-signcraft-part03` / `01-taxi-bay-gabled-roof.glb`; `39-waste-works` / `01-mini-builder-skip.glb`; `40-street-litter` / `01-cooldrink-can-upright.glb`; `130-woodstock-street-litter-wave23` / `WL01-gatsby-paper-remnant.glb` |
| Intricate dwellings and everyday routines | `04-bree-penthouse` / `bree-chaise.glb`, `bree-roof-bar.glb`; `05-bree-lobby` / `bree-waiting-sofa.glb`; `09-koppie-motel` / `room-furniture.glb`; `10-swallow-venue` / `swallow-bar.glb`; `wave53-393-fold-makhanda-a` / `01-feld-fold-projecting-sign.glb`; `409-corner-carry-part01` / `01-daily-price-a-frame.glb` |
| Pantry / everyday packaging | `19-grocery-core` / `bakery-sliced-loaf.glb`, `boerewors-roll.glb`; `279-pantry-reference-goods-part02` / `baked-beans-tin.glb`; native artwork and current fictional brand manifests under [brand rework](improvements-and-polish/south-africa/brand-rework-2026-12-28/README.md). Keep canonical fictional brand registry and material mapping rather than restarting visual branding. |
| Forest, parks, botany, coastal terrain | `49-living-ground-part01` / `V01-king-protea.glb`; `49-living-ground-part04` / `V23-wild-olive.glb`; `404-veld-lines-part01` / `01-cape-milkwood-wind-sculpted.glb`; `405-dune-drift-part01` / `01-sour-fig-yellow-mat.glb`; `407-eastern-threads-part01` / `01-henkel-yellowwood-drooping-straps.glb`; `408-fynbos-stone-part01` / `01-common-sunshine-conebush.glb`; `412-northern-canopy-part01` / `01-velvet-bushwillow-rounded.glb`. Prefer packed flora/Film for distant repeated vegetation; dense authoring originals belong near camera or offline. |
| Detailed original everyday collectibles and vehicles | `hero-karoo-link-detail` / `karoo-link-hero-minibus-final.glb`; `hero-koppie-run-scooter-rev-b` / `koppie-run-hero-scooter-revb.glb`; `hero-stoeplight-field-camera` / `stoep-light-field-camera.glb`; `hero-kasi-wave-radio` / `KASI-WAVE-KW88-256.glb`; `hero-blue-route-passenger-bench` / `taxi-passenger-bench.glb`; `hero-block-line-barber-station` / `block-line-station.glb`; `hero-kleinwerk-city-care-van` / `kleinwerk-city-care-van.glb`; `hero-stoep-post-commuter` / `stoep-post-commuter.glb`; `hero-stoep-tea-kettle` / `stoep-tea.glb`; `hero-groundline-hall-12` / `groundline-hall-12.glb` |
| Original artistic materials and sculptural props | [3D detail benchmarks](../asset-library/3d-detail-benchmarks/README.md): KELP-LOOM, AURIC-WEFT, STAR-POP and SOFT-PROPS source archives; previews are offline, not gameplay evidence. |

Archive rights: catalog `licenseNotes` specifies original authored art/geometry for n0ise, plus individual pack notices; bundled fonts carry SIL OFL notices where included. Preserve those notices and original provenance. Not all archive contents are independent assets; "candidate" is a design-time status even when a lower-detail derivative exists in runtime. No stock imagery or audio may be inferred to be reusable merely from a model's source.

## 5. Film kit — authored shapes and entire visual scenes, not more cubes

The Film code includes original geometry (branching trees, curved forms, textured surfaces, built environments), reusable materials and lighting. Read `src/film/film.js` (`KIT`, `params`, `compile`) and `src/film/kit/*.js`; don't rebuild a competing nature library. It already includes:

| Family (source) | Verified examples |
|---|---|
| Nature (25) | `oak`, `birch`, `pine`, `spruce`, `cypress`, `willow`, `deadtree`, `bush`, `rock`, `cliff`, `grass`, `fern`, `reeds`, `flowers`, `log`, `stump`, `mushrooms`, `leaflitter` |
| Props (41) | `bench`, `streetlamp`, `wheeliebin`, `dumpster`, `barrel`, `pallet`, `fence`, `screen`, `marketstall`, `phonebooth`, `vending`, `tv`, `bottles`, `table`, `sofa`, `bookshelf`, `stairs`, `scaffold` |
| City (15) | `building` (brownstone, brick, european, mediterranean, concrete, office, glass, warehouse, neon styles), `tower`, `house`, `cottage`, `warehouse`, `road`, `junction`, `bridge`, `pier`, `temple` |
| Vehicles (7) | `car`, `bus`, `train`, `track`, `bicycle`, `boat`, `sailboat` |
| People (2) | `person`, `astronaut` (Film posing; not a substitute for the player's persisted Character Builder body) |
| Sci-fi (14) | `corridor`, `bulkhead`, `console`, `hologram`, `dome`, `dish`, `robot`, `crystal`, `monolith`, `planet`, `landingpad` |

The 15 place recipes include `street`, `downtown`, `forest`, `meadow`, `desert`, `mountains`, `coast`, `canyon`, `village`, `suburb`, `harbour`, `spacestation`, `moonbase`, `room`, `studio`. Use a Film scene with `things:[{kit:"fern",size:.8,at:[3,5],seed:19}]` rather than hardcoding another fern. See [Film examples](../examples/film/), [material definitions](../src/film/materials.js), and the full [Film guide](FILM.md). Film transforms use metres, Y up, front +Z, turn in degrees. Recipes are deterministic with their seed. A cinematic movement, animated lamp or imported model does not automatically carry a real Core interaction, collision, persistence or network authority. For runtime integration use an approved scene component and original physics contract.

## 6. Neural-Net — existing props, bodies, actual built worlds

[Neural library JSON](../assets/neural/library.json) is the machine-readable source for all 362 props and 63 body GLBs, with group, tags, metre dimensions, triangles, bytes, local file, maker, original URL, CC0 and file hash. Props are grouped by home (65), nature (56), things (53), city (41), machine (38), old (36), food (30), space (18), dream (17), sea (8). Existing converted models are vertex-painted (not arbitrary high-resolution photos); their original license/source is preserved.

Concrete IDs: `pinetree_1`, `pinetree_3`, `pinetree_5`, `birchtree_1`, `commontree_1`, `rock_moss_2`, `grass`, `bush_1`, `woodlog`, `treestump`, `bench`, `sign_1`, `houseplant_1`, `book1_open`, `bookshelf`, `car_hatchback`, `bathroom_sink`, `bed_single`. All are geometry, not necessarily functioning gameplay entities. `projects/templates/neural-net/avatars.js` exposes the existing `library()`, `shapeOf(id)` (cached grounded vertex-coloured prop geometry), `prop(id,sky,options)` (actual mesh), and body loaders `creature`, `wearer`. Use a shared geometry and correct per-realm material when instancing many objects; do not instantiate a duplicate library or retarget a quadruped to a humanoid skeleton. `data.js` `AVATARS` governs allowed runtime body IDs and locomotion; the manifest alone is not the selection or networking contract. CC0 provenance: Quaternius and Kay Lousberg/KayKit in the manifest and [license](../assets/neural/LICENSE.md).

The **AFTER / LINE** original library is separate: [manifest](../assets/neural/after-line/manifest.json), [original notes](../assets/neural/after-line/README.md), contact sheet and 25 actual GLBs. Examples: `AL01_switchgate`, `AL02_open_bay`, `AL03_louver_screen`, `AL05_crescent_sofa`, `AL07_orbit_table`, `AL09_market_display`, `AL12_fan_planter`, `AL13_dial_phone`, `AL14_index_terminal`, `AL21_memory_basin`. Source has an existing explicit curated placement bridge in [afterline-layout.js](../projects/templates/neural-net/afterline-layout.js) and [afterline-film.js](../projects/templates/neural-net/afterline-film.js); the older package README describes the initial art-only state. Do not claim all 25 installed as interactions. `realms.js` builds current places through Film and uses validated static model authoring; check the actual allowed scene/placement route, not handcrafted arbitrary executable scripts. Preserve public address and private world permissions.

## 7. Character / Room / native models

- Character Builder is the authoritative human workflow. Use `character.html` and its existing **Send to Core** / saved look handoff; `src/human.js`, `src/wardrobe-kit.js`, `src/core/rigimport.js`, `projects/templates/neural-net/avatars.js`. The `.n0character` stores editable appearance, not an unpacked generic mesh; use real fitted assets instead of manufacturing multiple mannequin copies. Example IDs: `short01`, `bob01`, `braid01`, `eyebrow001`, `eyelashes01`, `male_casualsuit01`, `female_casualsuit01`. For garments use actual per-slot fitted topology/compatible base and skin weights. MakeHuman has both CC0 and CC BY items; use [CHARACTER_ASSETS.md](CHARACTER_ASSETS.md), `licenseOf(id)` and per-file metadata; preserve author/source/license/changes, respect body fit, and do not assume CC0 for everything.
- Local Room has 21 photo-model directories (e.g. `boombox`, `book_encyclopedia_set_01`, `potted_plant_01`, `vintage_radio_transceiver`, `vintage_video_camera`, `filmstrip_projector_8mm`, `wicker_basket_01`). Read [world.js](../src/room/world.js), including intended physical heights and visual fallbacks. Import complete local GLTF sets with `.bin` and textures; don't move just `model.gltf`. Cross-project reuse of the 17 registered `photo.*` IDs needs no new download. See [SHARED_ASSETS.md](SHARED_ASSETS.md) for the supported 3D-to-Core/Studio revisioned asset-link flow; it preserves local revision and undo semantics.
- The editable model language has examples `chair`, `desk_lamp`, `kitchen`, `door`, `window`, `crate`, `building`, `tower`, plus part recipes `stairs`, `railing`, `window_frame`, `pipe_run`, `crate_detail`, `panel`, `cable`, `room`. Use normal editable Model workspace and native `.pipe` / `.n0model.json` source when details need changes, not a rebuilt rough duplicate. See [MODELING_AGENT.md](MODELING_AGENT.md), [Model examples](../src/model/examples.js), [part/scene registry](../src/model/parts.js), [Studio stage](studio-stage/README.md).

## 8. Deterministic, read-only search (no protected CLI needed for metadata)

The following is normal repository source/manifest inspection, not an invocation or substitute for the protected CLI. It reads text records from the current checkout (or exact tracked Git blob in sparse worktrees) and makes no project edits. From the repo root change the search term. It returns complete member paths, bytes/hash/asset status for ZIP candidates, exact packed runtime keys/triangle ranges, per-file Neural-Net sources, and base Core static records. Search the code registries separately for generated IDs.

```bash
python3 - 'bench' <<'PY'
import json, pathlib, subprocess, sys
term = sys.argv[1].casefold()
def read(path):
    p = pathlib.Path(path)
    if p.is_file(): return json.loads(p.read_text())
    return json.loads(subprocess.check_output(['git','show','HEAD:'+path]))
def matches(*values):
    return term in ' '.join(str(v) for v in values).casefold()
def show(family, **row): print(json.dumps(dict(family=family, **row), ensure_ascii=False))
d = read('asset-library/south-africa/catalog.json')
for p in d['packs']:
    for g in p['glbs']:
        if matches(p['id'],g['member']):
            show('archive', pack=p['id'], zip=p['file'], archive_sha256=p['sha256'], **g)
for name in ['kit','home','resale','station','ward']:
    for k,r in read('data/world/za/'+name+'.json')['models'].items():
        if matches(k): show('packed:'+name,id=k,bounds=r['b'],full_tris=r['i'][1]//3,
                            far_tris=(r.get('I') or r['i'])[1]//3)
d = read('assets/neural/library.json')
for cat in ['props','bodies']:
    for a in d[cat]:
        if matches(a['id'],a.get('tags',[]),a.get('group','')):
            show('neural:'+cat,id=a['id'],file=a['file'],size=a['size'],tris=a['tris'],
                 license=a['licence'],creator=a['by'],source=a['page'])
d = read('assets/core/catalog.json')
for a in d['assets']:
    if matches(a['id'],a['name'],a.get('tags',[])): show('core:base',**{**d['defaults'],**a})
PY
# Code-generated IDs (no asset extraction or builds):
rg -in 'bench' src/core/modelkit-list.js src/core/furniture.js src/core/roomprops.js \
  src/film/kit src/film/places.js src/model/examples.js src/model/parts.js
```

For quick tracking metadata without opening large ZIPs: `git ls-tree -r --name-only HEAD asset-library/south-africa/packs`, `git ls-tree -r --name-only HEAD assets/neural`. Replace the first line's search term with `fern`, `lobby`, `cobbles`, `radio`, `arcade`, `taxi`, `window`, `pantry`, `plant`, `chair`, etc. Match exact path and correct category; similar names in different registries are not automatically interchangeable.

**Authorization:** the repository's [AGENTS.md](../AGENTS.md#private-cli-access) defines the required private authorization for `tools/n0.mjs`, `tools/model.mjs` and related protected entry points. Obtain it through the approved confidential workflow before invoking those tools. Never print or store the credential, never call a lower-level wrapper to evade the guard. Ordinary source/metadata inspection and documented authorized editor operations are allowed independently; if an operation needs the protected CLI, do not bypass it. Prefer source inspection when just deciding what is already available.

## 9. Reuse acceptance gate

Every integration handoff should state: exact registry + ID/file/member and originating SHA/license; intended placement/use; physical scale/pivot/forward axis; screenshot from the actual game (and near/medium/far as appropriate); material/lighting and missing dependencies; triangles/instances/draw calls/bounds and texture sizes under realistic density; collision and interaction mapping; unchanged saved IDs and explicit fallback.

1. **Preserve ownership and provenance.** For CC0/MIT/CC BY carry source and applicable author/notice/changes; for original n0ise art use its original notice. Do not import leaked/ripped commercial assets or arbitrary executable code. Do not claim archive/online availability equals deployment. Preserve sensitive user project data and credentials.
2. **Choose fidelity by purpose.** Full-detail hero originals suit one close shot, not every streamed tree. Prefer already packed far meshes, real LOD selection, batching or instancing; inspect silhouette, apertures, UVs, material boundaries and mip allocation rather than relying on a triangle reduction percentage alone. See [LOD review](MODELING_LOD_REVIEW.md), [LOD pack](MODELING_LOD_PACK.md), [texture review](MODELING_TEXTURE_REVIEW.md), [texture plan](MODELING_TEXTURE_PLAN.md), [semantic model comparison](MODELING_DIFF.md). Profile actual browser/device when claiming measured performance. Never infer device FPS from file size.
3. **Make visual meshes physically meaningful.** Use consistent metres and grounded pivot, retain semantic part names and interaction anchors. Preserve independently traversable door openings, stairs, seat-height, tables, pool edge and roads; use appropriate primitive/hull/static mesh collision and distinct passive leaves/cloth. Avoid invisible giant boxes across open portals or phasing through solid rocks. Actual render geometry alone is not a collider. See [imported model collisions](3D_IMPORTED_MODELS.md), `src/core/meshcol.js`, and current game collision system.
4. **Keep body, vehicle and gameplay authority separate from art.** A GLB can be a candidate shell, not a playable avatar, working lift, functioning sport venue, car drivetrain or networked activity. Use the existing engine's compatible component, controllers, saved state and validation. Do not duplicate working identity, physics, economy, permissions or multiplayer systems merely to place an asset.
5. **Check lifecycle.** Share/cache immutable geometry and textures; dispose locally owned resources when unloading, not another world's shared assets. Bound streaming and LOD window, handle missing/oversized files with truthful fallback, check repeated transitions without unbounded GPU/CPU memory. For new archive art attach exact lineage, review and a deliberate registration/placement path.
6. **Make the note permanent.** When a new reusable model lands, update its existing authoritative catalog/manifest and relevant path documentation, not a new standalone asset bundle whose contents become stale. Add a new cross-project source pointer to this page only if needed. In the root and game-specific AGENTS guides, link this note and require a search before creating new assets.

Reference audit: counts derived from actual registry imports/JSON and tracked paths; not a full render or binary revalidation of 10,990 archive members. No new asset downloads, generated packs, edits to protected entry points or deployment were needed. For any production claim independently verify the specific selected asset and modern HEAD.
