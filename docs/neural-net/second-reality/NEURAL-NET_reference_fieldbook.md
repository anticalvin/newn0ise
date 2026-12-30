# LOVE IS NOT A DOWNLOAD

Neural-Net source and implementation reference fieldbook, 2026-12-30. Reference links and original takeaways; no game media redistributed.

## How the agent should use this


### 01 / read the design, not the surface
For every world, establish a purpose, original compositional idea, recognizable landmarks, human-scale interactions, and a spatial rule. A screenshot is only evidence of one view; production readiness requires traversal and two clients.


### 02 / reuse the engine
Inspect current docs/NEURAL_NET.md, docs/GAMEDEV.md and projects/templates/neural-net. Extend Core and SOMA via data-driven components, never a parallel engine. Existing networking, world publication, bodies, saves, rooms and gameplay matter.


### 03 / prove the life loop
Meet, sit, invite, play, travel, discover, return, reconnect. Preserve private workshop and explicit publication boundaries. Do not replace an actual person with a fake NPC.


## Owner visual direction


### Dense PS2 shopfronts and corridors
Use depth layers: shelf stock in walk-in interiors, foreground signs and awnings, rear doorways, tiled edges, side alleys. Compose readable color families per shop, use authored sign atlas/trim sheets, beveled masses and real hollow façades. Acceptance: a player can enter, see at least three depth planes and interact with one shop object.


### Painted city canyon
Stage three values: near dark walls, blue-grey middle mass, luminous far silhouette. Make sign palettes and typography specific to each business; preserve legibility at street and doorway distance. Acceptance: silhouettes and shop purpose survive muted saturation and low resolution.


### Timber round-arch living room
Build rounded arch profiles as actual geometry, thin lattice, rounded furniture and creased silhouettes; shelves use visible categories, not uniform crates. Anchor a red chair in warm window light. Acceptance: furniture has believable clearances and a sit anchor; foreground arch frames an inviting second room.


### Older 3D domestic room
CRT, lamp, photos, cabinet divider, table and wood floor build a believable household through placement rather than asset count. Use compact texture patterns at distinct scales, warm local light and softly baked contact. Acceptance: lights, seating and a cabinet can be used; two users can occupy the space without clipping.


### Dark biomechanical city
Swept forms, ribbed surfaces, asymmetrical bent silhouettes, layer fog and a limited glow hierarchy. No generic neon line wallpaper. Acceptance: at silhouette-only view, distinctive structures remain identifiable; walkable edges and door thresholds are clear.


### Saturated PS1 dream room
Original repeating purple/green/yellow tessellations, palette-controlled surfaces, deliberately low texture resolution. Contradict geometry only through approved portal/gravity mechanics. Acceptance: subdued effects option keeps navigation and prompts readable.


## Shared architecture / build order


### 01. Universal reality runtime
Versioned scene manifest, approved behavior registry (seating, door, travel, collectible, activities, vehicle anchors), strict schema, resource budgets. Adapt fromcore.js; never run imported JavaScript or turn every unsupported object into a box without explanation.


### 02. Identity and presence
Keep persistent account independent of body, world/instance and current session. Keep real-player tags exact, authorize invitations and block/mute. Separate publication from per-user preview and from game authority. Colyseus and Hubs are comparison designs, not replacement mandates.


### 03. Places people live
Property records keyed by world and property ID, owned layouts, public address vs private permission, furnishing, seat anchors, storage, lighting and environment view. Validate idempotency and reconnect; use FreeSO as object affordance research, not a code/data import.


### 04. Physical links
Stable anchor IDs, route destination and access, asset prewarm, safe commits/rollback, explicit public/private instances, party transfer and stable return. Surface links need opt-in triggers; limit recursion and never apply random travel to ordinary collision.


### 05. Compatible activities and frontier
Transport shift from polling only where needed; trusted scores and consent, spectators, reconnection. Shared Core vehicles instead of duplicate controllers. Deterministic terrain/biome chunks with persistent modifications and bounded memory.


## Seven reality families / production dossiers


### Civilization / Sulphur, Elm Close
Occupation, residence, walking routes, market and nightlife. Illustrated signage, warm interior thresholds; accessible doors, stocked fixtures and real seats.


### Frontier / Viridian
One substantial streamed region first. Geology and flora correlate, weather obeys region rules, survey and photography, habitat and rover; visible horizon is not a claim of infinite scale.


### Motion / Long Road
Road crown, curves, shoulder, garage, roadside diner and real passenger anchors; preserve road safety and return paths across instances.


### Dream / Reservoir
Quiet ordinary pools with impossible reflections. Tile scale and water volume are clear; logical safe exits; a subtle motif recurs across portals.


### Play / Glass Jaw
Activity in actual venue, ready state and spectators, consent and authorized scoring; normalized avatars. Seating/round timers/replay tools reuse shared components.


### Archive / Library
Art as navigable curatorial space: works, rooms, labels and private notes. Preserve source permissions, no arbitrary downloaded media.


### Substrate / Unused Block
Original discard machinery and archives; collect fictional lost items, contextual clues and physical sorting. Never delete accounts or inventory as narrative.


## Ranked code reading / exact snapshots


### 01 Colyseus
MIT | `60def283c67fdb77303df287b91acc2253a5505c` | `packages/core/src/Room.ts`

Use room lifecycle and reconnect patterns for independent activity sessions; compare server authority with existing SQL polling.


### 02 Hubs
MPL-2.0 | `b6af537fb11e90d9eb0b21361b34b9d6595a7a7b` | `src/scene-entry-manager.js; src/components/media-loader.js; src/components/player-info.js`

Spatial room entry, media handling and presence; maintain existing identity and model constraints.


### 03 FreeSO
MPL-2.0 | `2cf94cc76082d5fac47082ed22a06284601e1a67` | `TSOClient/tso.simantics/VM.cs; Engine/VMThread.cs`

Study affordance and lot patterns, not the proprietary EA content.


### 04 glTF Transform
MIT | `18cd42c548ffce8b7697fada34bd334816a86c33` | `packages/cli/src/cli.ts`

Validation and staged optimization, compare original vs output renders.


### 05 meshoptimizer
MIT | `f098fa617d9e063e47b1729a05bd15ba6e1db9e7` | `gltf/gltfpack.h; src/`

Geometry compression and LOD with silhouette measurements.


### 06 open.mp
MPL-2.0 | `fd3bacab4365612d141031b23492c7deaf2e6d2d` | `Shared/NetCode/; Server/`

Study boundaries and scoped presence; no proprietary GTA code/client/media.


### 07 Godot Voxel
MIT | `6e520932e288a6e255eca977fb2a580351f0acf3` | `terrain/variable_lod/voxel_lod_terrain.cpp`

Chunk/LOD policy for streamable planetary terrain; no engine import.


### 08 VRM spec
license review pending | `94e82dd346fa6cf0337c4421728640e5252dd38e` | `specification/0.0/schema/vrm.humanoid.schema.json`

Metadata/rig specification; keep body identity separate, never assume asset license.


## PDF reading room / spatial systems


## PDF reading room / authorship and atmosphere


## Primary creative sources / visual language


## Primary creative sources / dream and society


## Repository reading room / reuse


## Asset and specification reading room


### Manifest rule
Every asset requires source URL, creator, exact license, attribution, revision/hash, geometry and texture size, intended world and modifications. No downloaded game files, music, scripts, or unauthorized external media. Assets never become public by default.


## Production gates / no empty maps


### Creative gate
A room passes only if a matched screenshot demonstrates a clear composition, multiple layers of detail, unique silhouette and intended human-scale activity. Art direction can vary from PS1 to hyperdetailed while collision and identity remain stable.


### Embodiment gate
Walk exact paths with human and nonhuman avatars, verify stairs/doorway/camera/seat anchors, safe exits, repeated transitions, physics limits and mobile touch layout.


### Network gate
Two independent browser clients log in and meet; explicit invitation, accepted party, shared activity with valid scores, presence and departure; reconnect retains permitted state. Detect denial and timeout; do not claim live if isolated.


### Creator gate
Import GLB safely, private preview, place and persist; reject external URLs, scripts, oversize geometry and textures. Publish intentionally using existing Core world format; versioned immutable revisions, abuse report path and ownership check.


### Performance gate
Set world-specific draw call, triangle, decoded texture and resident memory budgets; record desktop and actual mobile separately. Compare median/p95 frame time and repeated travel disposal. Test low-resolution/dither profile and high-detail alternatives with actual devices.


## Linked source ledger


- **P01 Portal visibility in Game Developer, March 1998** — [PDF](https://media.gdcvault.com/GD_Mag_Archives/GDM_March_1998.pdf#page=28)
  - Historical portal clipping and culling. Use for rooms/doorway budgets, not seamless cross-instance claims.
  - Read/link only

- **P02 Portal design, Game Developer January 2008** — [PDF](https://media.gdcvault.com/GD_Mag_Archives/GDM_January_2008.pdf#page=14)
  - Portal rendering and bounded recursion; preserve ordinary collisions, cap view recursion.
  - Read/link only

- **P03 Valve: Post-Processing in the Orange Box** — [PDF](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PostProcessingInTheOrangeBox.pdf#page=49)
  - Reference for controlled distortion and visual transition; add a no-motion path.
  - Read/link only

- **P04 Stanford advanced OpenGL teaching slides** — [PDF](https://graphics.stanford.edu/courses/cs248-08/advopengl.pdf#page=48)
  - Frustum/portal culling; test portal visibility and avoid drawing unseen rooms.
  - Read/link only

- **P05 Stanford eye-to-cell visibility slides** — [PDF](https://graphics.stanford.edu/courses/cs468-08-winter/slides/ewen1.pdf#page=28)
  - Visibility cell organization; independent of network room membership.
  - Read/link only

- **P06 Losasso and Hoppe: Geometry Clipmaps** — [PDF](https://icg.gwu.edu/sites/g/files/zaxdzs6126/files/downloads/geomclipmap.pdf)
  - Nested grids centered on viewpoint; frontier regions with bounded terrain memory.
  - Read/link only

- **P07 Hoppe: GPU-based geometry clipmaps** — [PDF](https://www.hhoppe.com/gpugcm.pdf)
  - GPU terrain update strategy; benchmark seam continuity and storage on phone.
  - Read/link only

- **P08 Parish and Mueller: Procedural Modeling of Cities** — [PDF](https://cgl.ethz.ch/Downloads/Publications/Papers/2001/p_Par01.pdf)
  - Road network and rule-based architecture; curate frontage and interventions in Sulphur.
  - Read/link only

- **P09 Prusinkiewicz and Lindenmayer: Algorithmic Beauty of Plants** — [PDF](https://algorithmicbotany.org/papers/abop/abop.pdf)
  - L-system structures for original alien ecology and identifiable silhouettes.
  - Author-hosted, copyrighted; link only

- **P10 Bakshi era interview: Animation World Magazine, September 1997** — [PDF](https://www.awn.com/mag/issue2.6/AWMissue2.6.pdf#page=58)
  - Historical context for adult animation and early virtual identity.
  - Publisher PDF; link only

- **P11 MoMA: Magritte juxtaposed scenes** — [PDF](https://www.moma.org/momaorg/shared/pdfs/docs/learn/mondays/Rene-Magritte-Juxtaposed-scenes.pdf)
  - Compose ordinary interior and incompatible exterior as one original threshold.
  - Museum PDF; no asset reuse

- **P12 MoMA education: Meet Me, module 7** — [PDF](https://www.moma.org/momaorg/shared/pdfs/docs/meetme/Modules_7.pdf#page=2)
  - Surreal visual juxtaposition; build rooms as lived architecture first.
  - Museum PDF; no asset reuse

- **P13 Art Institute of Chicago: Hopper resource** — [PDF](https://archive.artic.edu/homer_exhb/assets/Rsrc_001087.pdf#page=70)
  - Light, separation, solitude and human scale; favor spatial framing over neon.
  - Museum PDF; no asset reuse

- **P14 NVIDIA Ada GPU artistry whitepaper** — [PDF](https://images.nvidia.com/aem-dam/Solutions/geforce/ada/ada-lovelace-architecture/nvidia-ada-gpu-artistry.pdf#page=9)
  - High-end contrast reference only; do not adopt desktop demands as baseline.
  - Publisher PDF; link only

- **P15 Hanan: Parametric L-systems dissertation** — [PDF](https://www.algorithmicbotany.org/papers/hanan.dis1992.pdf)
  - Parametric grammar for organic shapes, reproducible seeds and species families.
  - Author-hosted, link only

- **C01 Bakshi Studio: Spicy City** — [Creator](https://www.bakshistudio.com/projects-1/spicy-city)
  - Adult-animation atmosphere, virtual identity as normal society; original characters and signage.
  - Link only

- **C02 HBO: Love Is a Download** — [Publisher](https://www.hbomax.com/ad/en/show/dfd6c8aa-baec-4fbc-b30c-cd7097eff562/s1/e1-love-is-a-download/c7c8a7ac-2749-48cc-b353-21723072883e)
  - Episode provenance; inhabited virtual life, not objective-driven level selection.
  - No images, dialogue or audio copied

- **C03 Osamu Sato: Red Bull Music Academy interview, 2017** — [Creator interview](https://daily.redbullmusicacademy.com/2017/11/osamu-sato-interview/)
  - Author's dream-diary and surface-triggered transport ideas; make intentional links and stable returns.
  - Link only

- **C04 Sato interview on OTOTOY, 2018** — [Creator interview](https://ototoy.jp/feature/2018072601)
  - Creative approach across unusual media and visual systems; do not import original soundtrack.
  - Link only

- **C05 Art Institute: Hopper's Nighthawks** — [Museum](https://archive.artic.edu/hopper/artwork/111628)
  - Warm establishment against exterior isolation; windows show activity, not flat posters.
  - Reference only

- **C06 MoMA: Magritte, Palace of Curtains** — [Museum](https://www.moma.org/collection/works/80137)
  - Ordinary sign and representation differ; object links can have symbolic addresses.
  - Reference only

- **C07 MoMA: Empire of Light II** — [Museum](https://www.moma.org/collection/works/78456)
  - Day/night contradiction; separate sky from interior time rules.
  - Reference only

- **C08 MoMA: False Mirror** — [Museum](https://www.moma.org/collection/works/78938)
  - Mirrors as new vistas; avoid reproducing painting composition.
  - Reference only

- **C09 Kunstmuseum Den Haag: Escher, Relativity** — [Museum](https://www.kunstmuseum.nl/en/collection/relativity)
  - Conflicting orientations; deliberate gravity zones and readable movement.
  - Reference only

- **C10 Museum Escher: Relativity** — [Museum](https://www.escherinhetpaleis.nl/en/about-escher/masterpieces/relativity)
  - Three orientations; prototype only one controlled boundary first.
  - Reference only

- **C11 Manifold Garden developer: portals and world** — [Developer](https://williamchyr.com/gdc-talk-portals-and-world-002-wip/)
  - Impossible spatial joins require coherent traversal and repeatable landmarks.
  - Reference only

- **C12 Sakuba Metal Works: Garage Bad Dream Adventure** — [Developer](https://store.steampowered.com/app/1946430/Garage_Bad_Dream_Adventure/)
  - Biomechanical form, body modification and fishing as ordinary routine in a strange society.
  - Official store description, no game media

- **C13 Stanford VHIL: The unbearable likeness of being digital** — [Research](https://vhil.stanford.edu/publications/avatars-and-agents/unbearable-likeness-being-digital-persistence-nonverbal-social)
  - Observed avatar spacing and gaze norms in Second Life; test physical attention and personal distance.
  - Primary lab, link only

- **R01 open.mp** — [Cloned repository](https://github.com/openmultiplayer/open.mp)
  - MPL-2.0; learn server component and SA multiplayer boundaries; no Rockstar assets or client dependency.
  - Code patterns only; no engine transplant

- **R02 FreeSO** — [Cloned repository](https://github.com/riperiperi/FreeSO)
  - MPL-2.0; object affordances, lots and domestic simulation; requires proprietary original game files.
  - Code architecture only; do not fetch EA content

- **R03 Hubs Foundation/Hubs** — [Cloned repository](https://github.com/Hubs-Foundation/hubs)
  - MPL-2.0 browser social rooms, media permissions and avatar presence; compare to existing room/hud.
  - Do not copy bundled external assets without checking rights

- **R04 Colyseus** — [Cloned repository](https://github.com/colyseus/colyseus)
  - MIT; authoritative rooms, state schema/reconnect patterns; benchmark existing transport before replacing it.
  - Potential dependency, preserve notice

- **R05 glTF Transform** — [Cloned repository](https://github.com/donmccurdy/glTF-Transform)
  - MIT; deterministic optimization and validation staging for creator GLBs.
  - Potential dependency, preserve notice

- **R06 meshoptimizer** — [Cloned repository](https://github.com/zeux/meshoptimizer)
  - MIT; geometry LOD/mesh compression candidate; verify silhouette and materials before use.
  - Potential dependency, preserve notice

- **R07 Godot Voxel** — [Cloned repository](https://github.com/Zylann/godot_voxel)
  - MIT; terrain/variable_lod/voxel_lod_terrain.cpp. Study variable LOD terrain meshing and chunk streaming, not a parallel engine.
  - No package imported; separate license review.

- **R08 VRM specification** — [Cloned repository](https://github.com/vrm-c/vrm-specification)
  - Specification reference; no top-level license file identified; treat as read-only pending terms. Study rig and expression metadata only; nonhuman locomotion remains independent.
  - No package imported; separate license review.

- **R09 OpenTS2** — [Repository lead](https://github.com/LazyDuchess/OpenTS2)
  - MPL-2.0 Sims 2 reimplementation patterns for lots; proprietary game install required.
  - No clone or assets in dossier

- **R10 Vircadia World** — [Repository lead](https://github.com/vircadia/vircadia-world)
  - Apache-2.0 work-in-progress social-world platform; compare permission and persistent-object concepts.
  - Lead only, not production-tested

- **R11 Colyseus three.js examples** — [Repository lead](https://github.com/colyseus/docs/blob/master/pages/learn/examples/threejs.mdx)
  - Comparative room transport prototype; validate compatibility to Core before adopting.
  - Lead; inspect individual license

- **R12 Poly Haven** — [Asset library](https://polyhaven.com/license)
  - CC0 candidate HDRI/textures/props; curate individual assets and store provenance.
  - Check each artifact and retain source metadata

- **R13 Kenney** — [Asset library](https://kenney.nl/assets)
  - Modular props, roads, UI and prototype meshes; use imagery only after individual license check.
  - Verify asset pack license

- **R14 Quaternius** — [Asset library](https://quaternius.com/)
  - Creature/rig/prop candidate packs; use locomotion and anchors for nonhuman bodies.
  - Verify pack license and source hash

- **R15 Poly Pizza** — [Asset library](https://poly.pizza/)
  - GlTF low-poly candidates; inspect exact CC license and attribution per model.
  - Not blanket CC0

- **R16 ambientCG** — [Asset library](https://ambientcg.com/)
  - Material candidates: slate, timber, paint, ceramic and fabric; derive compact atlases.
  - Confirm asset terms, source and hash

- **R17 Khronos glTF Registry** — [Spec](https://registry.khronos.org/glTF/)
  - Portable model schema; deny scripts, external fetches, excessive decoded texture budgets.
  - Spec only; asset copyright separate

- **R18 N0ISE Core game development docs** — [Original repo](https://github.com/anticalvin/newn0ise/blob/main/docs/GAMEDEV.md)
  - Existing project/scene/world formats and shared capabilities remain canonical.
  - Owner project

- **R19 N0ISE Neural-Net documentation** — [Original repo](https://github.com/anticalvin/newn0ise/blob/main/docs/NEURAL_NET.md)
  - Current world importer, identity, room and activity contracts; inspect HEAD before edits.
  - Owner project
