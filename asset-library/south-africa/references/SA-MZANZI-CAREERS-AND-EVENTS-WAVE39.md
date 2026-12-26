# Mzanzi: city life, careers and events / Wave 39

98 original static game-art candidates across six related packs, 12 scene studies. The visual foundations follow the [City Action Director](../../../docs/improvements-and-polish/south-africa/2026-12-26-city-action-director.md) and the user’s goal of a city that lives even when the player is not involved. **These are not playable career systems or rigged character/vehicle assets.** They are editable source and GLB candidates only. No gameplay files changed.

| Pack ID | Group | Outputs | Scene intent |
|---|---|---:|---|
| 302 | Minibus cabin | 16 | Two open cutaway studies of contrasting original seating and interior trim; keep them as review art until the existing vehicle's live geometry and door/seat/camera anchors are measured. |
| 303 | Public hospitality roles | 15 | Fictional guide, café, retail and kitchen displays; host corner and staff shift corner. |
| 304 | Neighbour Care | 16 | Public wellbeing and community support popups, original care vests/scrub displays, welcome and textile/hydration objects; Cape and KZN public gathering studies. |
| 305 | BLOCKDAY | 17 | Daytime community maker market and street sports event, original signs, pavilion, portable stage, trophy/podium, simple visual game props. |
| 306 | Driver service waiting | 18 | Two distinguishable fictional workshop reception/waiting rooms, public service furniture and original status boards. |
| 307 | Still Together | 16 | Observatory-inspired verse night and Jozi tabletop gathering: lectern, inert mic, board and domino sets, zines, books and café table props. |

All 98 GLB payloads have distinct SHA-256 hashes, including against the prior catalog. The full wave independently checked each indexed POSITION and triangle reference for finite values and nondegenerate area; exact native re-export and sampled static support/clearance checks are documented in each archive. Contact sheets and local public source links are included in the first part of each multipart pack. Unpack each part of a matching numbered family into one folder before use. Native .n0project ZIP containers are preserved as their exact project.json payload for compact append-pack storage; reconstruct a native project archive containing that project.json when needed. Some original CSV ledgers are stored with .csv.txt extension. Photos/actual venue copies, real insignia, executable gameplay and audio are not part of these candidate assets. The CLI is a design-time tool; decorative contacts and thin surfaces are documented, not print-ready or physics-certified.

## Implementation priorities

- Taxi: use existing persistent vehicle and actor IDs, real seat and doorway anchors in the already authored minibus model. The cabin scenes are art studies, not seat-count or collision standards. Choose the appropriate upholstery and attach passenger belongings as separately named scenery; never bake one scene into every taxi. Verify existing capacity and fare logic, boarding, disembarkation and continuity instead of building another transport system.
- Careers: keep actual character rig and wardrobe separate from these unrigged mannequin displays. Distinguish hospitality, community support/medical and ordinary service workers through costume materials and badges with original fictional marks. Public staff can help rather than automatically become hostile.
- Event days: an event venue can have a maker table, sports sign and social seating when the event ledger marks it active. Reuse existing city parcels and actual walkable ground assets, with removable placement IDs and no actor pop-in. Validate clear routes, view-distance budgets and ordinary public accessibility before activating a scene.
- Vehicle/customer progression: use the existing work and inventory systems first; props in the customer waiting area should show recognizable service state, not implement a real-world procedure.
- Poetry and tabletop: opt-in noncombat social activities with clear controls and visible feedback. Use original or permitted audio only if added later; these source assets are silent.
- Always preserve existing terrain, shared state, movement and collision contracts. Inspect all bounds and pivots per asset and treat composed scene outputs as placement references, not automatic compound colliders. Generate useful LODs and validate in-engine as a separate step.

[Model index](SA-WAVE39-MODEL-INDEX.csv) gives exact archives/member paths and hashes for the coding agent. Detailed researched public references are in each pack's original README.
