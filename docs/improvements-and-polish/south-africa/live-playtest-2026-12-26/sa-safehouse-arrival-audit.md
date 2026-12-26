# Safehouses should begin on the street — source audit and implementation brief

**Scope:** documentation and asset-integration proposal only. Read-only snapshot of main at `745cbb3bebf611bad6f453ad16c83d63443fc357`. No gameplay implementation or live playtest performed. Preserve existing homes, controls, parking semantics and interiors; make their *surrounding public realm* as deliberate as the rooms themselves.

## What exists, and why the approach still feels empty

- `projects/templates/open-world/homeplan.js:3–14` declares the three actual fixed homes: Cape Town **16 on Bree**, Joburg **Goudrif Court** (Braamfontein) and Durban **Salt Air Court**. The latter two are fictional building identities. The home definitions distinguish their floor numbers and interior look, but don't define a designed arrival district.
- `homeplan.js:41–52` provides the shared local/world transform, lobby clearance/landing and doorway exclusion. The exclusion reserves approximately x ±3.2 m, z −1 to 13 m (expanded by candidate radius); it protects entry but isn't a frontage furnishing plan. Maintain that clear corridor.
- `homes.js:48–75` builds the home model at the fixed anchor. Ground elevation is sampled from the entrance pavement; `apron()` makes a blended apron covering roughly x ±8 m and z −0.05 to 4.6 m. All three currently instantiate the same `bree-lobby-shell`, differentiated by palette, sign, furniture and home interiors. The apron isn't a complete exterior.
- `homes.js:78–85,92–116` cuts the lobby aperture in the street building, creates the host and handles entry, exit and distinct rooms. Preserve the opening, lift, collision boundaries and first-person walking route.
- `homes.js:100–101` and `parking.js:8–34` handle the existing six-bay parking and vehicle return behavior. It currently returns the car to the kerb rather than operating a literal drivable garage ramp; do not disguise a new, nonfunctional driveway as a working garage.
- `homes.js:123–130` has a near/far lifecycle: build within roughly 150 m and unload beyond 260 m when outdoors, lobby visible in its relevant states and host only close to the player. `manager.js:195` rebases the home group. A larger designed public frontage needs stable tile-owned lifecycle so it does not vanish just because the player is inside, or duplicate when the origin shifts.
- `manager.js:737–745,785–824` is the actual procedural street/building pipeline: building batches, frontages, trees, lights, yard placement, named places, staged assets, clutter and graffiti. Most surroundings are generated generically. This is the primary integration seam, not a second home-rendering system.
- `stage.js:61–81,203–225`: normal stage placement uses oriented footprint sample checks against roads, buildings, water, paths, grade and free-space predicates. Doorway protection is explicitly included. Fixed venue lots, however, are directly put into the plan without the normal fits pass. **Do not inject authored safehouse props via that shortcut without the same clearance and grade checks.**
- `stage.js:229–235,264` computes collision footprints from actual kit geometry/model metadata and exposes occupied space. `clutter.js:151` checks stage reservations, building collision, roads, stalls and doorway protection. `lots.js:1–15,32+` identifies parcel ownership; `yards.js` and `yardkit.js:66,120` plan parcel-specific furnishing and paths. Use these to coordinate adjacent public/private land; don't let a random residential fence run across the apartment entrance.
- `scenes.js:2,174–195` uses the baked world kit (`data/world/za/kit.json` and binary). The home kit is separately packed into `rooms.json/.bin`. New native GLBs in the asset library are not automatically runtime models. Reuse shipped kit IDs first, then bake only selected additional assets with existing `tools/world/bake_kit.py` or the appropriate home-kit workflow. Preserve deterministic naming, material data, collision metadata and near/far representation.

## Recommended reusable architecture

Implement a pure **safehouse arrival plan** per existing home ID, with stable IDs for every authored element, anchor-local coordinates using the existing transform, per-element role, actual oriented bounds, surface/grade limit, solidity, and optional variant. The home anchor owns the plan; the world tile registry owns instantiated public-facing props. No new property ownership system, no hardcoded world coordinates in individual mesh files, and no global import of hundreds of models.

1. Survey the actual fixed building frontage, adjoining public pavement/road and neighbouring parcels at the three locations, using current map data in game. Do not replace or extend the building blindly.
2. Reserve the existing entrance and all accessible walking paths, pedestrian crossing/kerb transitions, road/parking access, facade aperture, lift opening and any existing shop doors.
3. Generate a short entrance/threshold composition inside the correct lot and a context-aware wider 20–40 m frontage composition. Distinguish paving, canopy/shelter, address, street furniture, planting, lights, public seating and service objects. Select optional pieces based on actual available frontage; no compulsory placement in impossible spaces.
4. Validate each complete oriented footprint against actual building/road geometry, surface types, elevation/grade and other reserved objects. Use the existing stage placement primitives where suitable; explicit checks for fixed placements are mandatory. Reserve successful footprints before generic clutter/yard proposals. If a candidate overlaps, reposition within its legitimate surface/parcel or omit only that candidate. Keep ground-facing detail flush with terrain instead of raising a square block.
5. Use shared geometry instancing/LOD and tile ownership; renderer and collision should share stable asset IDs and transforms. Static facade/planters remain solid as appropriate; small litter/leaf detail should be render-only where appropriate, loose furniture and objects should participate in existing knockover/reset behavior when that behavior is already supported. Do not make immovable building structure a breakable prop.
6. Preserve existing homes entry, interior, parking, vehicle save and regional travel behavior. Any real drive-in garage access is separately scoped until geometry and controller navigation are correct.

### Three different arrivals, not one recolored lobby

| Home | Art direction | Surrounding context |
|---|---|---|
| 16 on Bree, Cape Town | Modern urban apartment tower threshold: stone/metal/glass accents, integrated address, recessed canopy, clean broad planters, warm lighting, tactile/smooth transition from public pavement | Varied CBD frontage, cycle parking, pedestrian seating or compatible neighbouring café frontage where the actual block supports it. Do not create private landscaping in a live road lane. |
| Goudrif Court, Johannesburg | Established brick/concrete city apartment entrance, more pronounced frame, original address plate, durable shaded threshold, restrained repair/weathering variants | Continuous Braamfontein urban pavements, street-service hardware, nearby retail only where supported by actual building use, seating and shade where space allows. Keep maintenance/condition independent of household wealth. |
| Salt Air Court, Durban | Humid coastal city architecture: shaded entry, verandah/overhang forms where appropriate, painted masonry, salt-weathered details, greenery chosen for available planting beds | Public pavement layers, seating, street-light/bin group, coastal vegetation and shade. No assumption that every Durban home faces the beach. |

## Verified existing art library candidates

Look in `asset-library/south-africa/README.md` at the pinned main; the following indexed packs already exist. These are asset libraries, not a claim that every model is already wired in-engine. Inspect source manifests and bounds before selecting named models.

| Pack | Existing indexed model count | Suggested use |
|---|---:|---|
| 04-bree-penthouse | 8 | Existing home visual vocabulary |
| 05-bree-lobby | 13 | Reuse established lobby/entry components |
| 06-joburg-starter | 8 | Jozi material/identity context |
| 07-durban-coastal | 10 | Durban material/identity context |
| 08-garage | 12 | Parking visuals; no automatic drivable access |
| 12-street-detail / 24-street-objects | 16 / 12 | Threshold, kerb and sidewalk details |
| 22-everyday-stoep / 38-residential-thresholds | 16 / 24 | Entry, canopy, door and paving modules |
| 29-roadlife-three-cities | 12 | City-specific public realm |
| 41-municipal-hardware / 43-urban-interfaces | 45 / 46 | Street hardware, transitions, edge modules |
| 66-durban-everyday-details / 67-jozi-facades | 48 / 54 | Regional frontage vocabulary |
| 79-residential-parcels-wave14 / 80-apartment-edges-wave14 | 16 / 20 | Land/edge coordination, apartment approach |
| 86-common-areas-wave15 | 48 | Shared public/residential circulation |
| 145-jozi-retail-corridors | 45 | Appropriate neighbouring commercial frontage |
| 147-street-service-patina / 151-street-waste-containers | 42 / 48 | Credible maintenance/service details in suitable spaces |
| 236-hillbrow / 237-melville / 238-glenwood | 30 / 30 / 30 | Contextual apartment, sidewalk, greenery or retail details; reference vocabulary rather than transplant whole districts |

Borrow individually, not entire prebuilt street scenes. The aim is memorable variation and a continuous walkable world, not maximum object count.

## acceptance tests — ask the implementing agent to prove

- **Geometry:** for each actual home anchor, entrance/kerb/door/lift corridor is clear. Transforms roundtrip; every authored footprint fits legal parcel/surface, respects road boundaries at all corners and sampled heights, avoids duplicate geometry and remains grounded on slopes. No double walls, no clipping through neighbouring facades or cars through fence lines.
- **Lifecycle:** approach from both directions, cross a tile seam and rebase; repeatedly leave/re-enter the lobby, return from the upstairs home and travel between cities. Same stable exterior IDs, positions and appearance; no disappearing frontage at a visible boundary, no duplicate props/colliders.
- **Traversal and regression:** walk each street threshold into the lobby, use lift and exit, test controller and keyboard existing interactions, park/retrieve/save a vehicle as the build currently supports. Do not regress the apartment, shared wardrobe, property-specific garage state, or host.
- **Image proof:** take matched before/after street-eye, approach, side-profile and overhead frames for all three actual sites, at normal near and far camera distances. Verify day/night and rain. Show a populated route from adjoining street to the door, not only interior or a close-up.
- **Performance:** compare the same walk and drive route at the same settings before/after: frame time, worst stalls, mesh/instance counts and tile load/reload; record actual results. No unbudgeted full-library runtime load.
- Existing useful tests to run as baselines where relevant: `tools/homes-test.mjs`, `tools/penthouse-geometry-test.mjs`, `tools/penthouse-audio-test.mjs`, `tools/street-placement-test.mjs`, `tools/core-smoke-yards.mjs`, `tools/core-smoke-surface.mjs`, `tools/surface-scope-test.mjs`, `tools/yardpacks-test.mjs`, `tools/home-computer-test.mjs`, `tools/home-tv-test.mjs`, `tools/mobile-home-test.mjs`. Add a dedicated fixed-home frontage test because current generic yard/street tests do not prove these three arrivals.

**Implementation order:** one real Bree arrival first, compare and photograph; reuse the contract for Goudrif and Salt Air, then integrate wider neighbourhood context. Keep art library imports selected and traceable. A house should feel like a place in a city before the player reaches the door.
