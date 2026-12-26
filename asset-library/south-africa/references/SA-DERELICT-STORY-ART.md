# Derelict story environments — modular original game art

## The brief

The creator wants more distinctive, worn and broken fictional buildings for story encounters and cinematic atmosphere. This wave supplies originally authored static 3D concept environments and reusable visual modules, rather than reskinning ordinary residential assets. These are not real gang-linked sites, nor copies of particular properties; no real-world affiliations or activities are implied. **Runtime integration, lighting, navigation, collision and interaction are not included.** Distinct authored story identities should be assigned by the game's narrative system, independent of actual neighborhoods or resident demographics.

### City-specific design language

- **Cape Town:** older terrace character, painted masonry, chipped plaster and timber, ironwork and worn neutral upholstery. Cape Town municipal heritage guidance and the Woodstock Residents' Association discuss the character of terrace architecture. Use this as a morphology/material reference, never as a real criminal location: [City smart living handbook](https://resource.capetown.gov.za/documentcentre/Documents/Procedures%2C%20guidelines%20and%20regulations/CCT_Smart_Living_Handbook.pdf), [Woodstock building and renovating](https://www.woodstock.org.za/building-renovating/).
- **Johannesburg:** original fictional converted commercial/office architecture: concrete frames, red facebrick, dated large glazing and broken plaster surfaces. Architectural context only: [Joburg public heritage register](https://arts-culture-heritage.joburg/heritage-sites/salisbury-house/).
- **Durban:** salt-worn paint, louvres and shaded frontage, original stepped geometric trim and industrial character. See [Durban Art Deco Society](https://durbandeco.co.za/about/) for broad stylistic reference; no named building depicted.
- **Shared ruin details:** irregular edge profiles, bevelled fragments, exposed brick, timber/metal frame silhouettes, worn ordinary objects and neutral graphic marks. Keep fragments visibly connected to the material they represent; pair damaged props with maintained counterparts when appropriate.

## Integration contract

1. Read each pack's local README and model validation alongside catalog entries. Use the complete assembly as a staging example **or** compose with modular pieces, not both. Treat the models as fictional authoring candidates; choose a location intentionally rather than setting any entire suburb's threat level.
2. Preserve meter-based grounding, source model IDs and material slots. Use shared terrain/parcel planner and existing interaction registration. Individual chipped masonry/render-only scraps should not create a collider for every tiny fragment. Create simplified colliders and validate floor support, basic traversal and clearance using the actual runtime diagnostics. Outdoor assets remain opt-in with coherent surface-to-ground blending.
3. Ordinary doors, windows and furnishings may receive existing visual physics and interaction systems after engine validation. Do not infer dynamic simulation or breakable geometry from a static cutaway. Use the shared behavior with grounded placement, bounded instance count and appropriate distance reset.
4. Good art reads at midday and night. Use existing PBR material response, shadows and lighting systems rather than relying on uniformly dark albedo; no claim that scene materials emit actual runtime illumination. Pair with the visual fidelity roadmap already in docs. Use selective procedural details with near/far LOD and deterministic variation (stable/fresh condition separate from authenticity).
5. The stage design is purely fictional scenery. Any authored encounter is separate gameplay, with abstract fictional interactions, ordinary NPC continuity and no connection to actual criminal groups or facilities. Preserve legitimate free-roam and ordinary surrounding life.
6. Required implementation acceptance: stable parcel anchors and identities after streaming and revisiting; no terrain or prop overlap; existing door/inventory/controller interactions remain correct; correct interior/outdoor atmosphere; same model and metadata surviving save/reopen; actual playable walk-through and performance measurements. Repo assets are not automatically spawned.

## References and related packs

Earlier neutral story venues (Wave26B, Wave32B), Woodstock built forms, the urban conversion and dereliction modules, and household personality sets provide variant furniture and detail. Combine logically with the [asset library index](../README.md), not by blindly instancing entire assemblies. The existing renderer plan is [Visual fidelity and technical R&D](../../../docs/improvements-and-polish/south-africa/2026-12-26-visual-fidelity-and-tool-index.md).


## Pack map and validation
| Pack | Model count | Triangle references |
|---|---:|---:|
| 252 Cape weathered terrace | 16 | 10,284 |
| 253 Jozi weathered office | 15 | 16,080 |
| 254 Durban Salt & Silt | 16 | 15,480 |
| 255 derelict scenic details | 26 | 32,460 |
| 256 Forgotten Stoep motel | 14 | 27,156 |
| 257 derelict cinema | 14 | 217,572 |
| **Total** | **101** | **319,032** |

All 101 GLBs have SHA-distinct file content against the prior catalog; actual GLB primitive position/index checks found zero nonfinite or degenerate triangles. The packs include CLI source recipes or native source and the model builders' roundtrip checks. Some scenic layered intersections, near gaps and disconnected components are deliberately retained; see individual reports. Not a strict collision, navigation or 3D-print certification. Original delivery ZIPs preserve native archive files; repository copies store nested project JSON when native archives contained only project.json. Recreate the original native container from the included JSON if needed. No gameplay changes or deployment changes intended.
