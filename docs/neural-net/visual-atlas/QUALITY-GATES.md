# The inhabited web: visual and experience quality gates
**LOVE IS NOT A DOWNLOAD / design operating manual, 2100 direction**

Every release should answer one question: would another person choose to return to this place? Extraordinary technology should become everyday life. A neighborhood, an isolated landscape, an underground room and a public party may use different artistic languages but belong to the same continuous society. The reference atlas is a production tool, not a moodboard or permission to copy a whole scene.

## 1. Start a reality with a design contract
Record a one-page brief before creating assets or code. Do not use only a location name and a color palette.

| Field | Required concrete answer |
|---|---|
| Address, family, scope | Stable ID, existing/new, real destination type, connectivity and ownership |
| Central contradiction | The one impossible or distinctive idea that gives the place meaning |
| Human routine | Who comes here, what they do, what changes when others are present, why return |
| Visual evidence | Three to six exact linked reference figures, and a sentence about what each contributes |
| Camera composition | Arrival frame, intermediate landmark, eye-height resting view, distinctive silhouette, an approach to a door |
| Architectural rules | Plausible spans, thicknesses, fit, opening dimensions, normal rooms vs intentional portals |
| Material palette | Three to six real materials, grain/scale, wear locations and texture resolution standards |
| Lighting | Practical sources, local pools/shadows, contrast and a restrained grade, stability during travel |
| Audio | Source zones, distance/occlusion, quiet areas and silence; original/authorized sound only |
| Embodiment & society | Avatar clearance, seats, social clustering, personal exposure and privacy |
| Play & creation | At least one functioning interaction; how a creator can modify or add content safely |
| Failure & persistence | Lost network, failed transition, reconnect, versioned IDs, preserved furnishings and data |
| Budget & proof | Platform, actual triangle/instancing/texture/lighting budgets, acceptance tests, measured timing where available |

## 2. Look at composition before looking at triangles
The ideal console-era image is readable at 320–480 raster rows: strong foreground silhouette, visual hierarchy in the midground, distant architecture and meaningful negative space. Design three distinct depth layers. Do not mistake heavy dithering, smeared textures, constant fog, bloom or camera instability for art direction.

- **City at night:** dark neutral building mass, legible warm and cool practical signs, localized pools, shop signs at different depths and heights, actual recesses/frames, overhead cable runs only where plausible. A useful test: grayscale still retains the street's geometry; signs read at walking distance. No generic neon grid or randomly placed glowing panels.
- **Narrow corridors:** depth comes from repeated structural treatment, ceiling rails, conduits, door jambs, scuffed surfaces, floor seams, wall notices and distinct lights. A 2–3 metre-wide passage should feel different from a plaza. Preserve movement clearance and never teleport on ordinary collision.
- **Homes and venues:** composed clusters (a group conversation lounge, separate eating/working/reading corner, view bench), doors and real divisions allowing one room to see the next. Build walls, floors, ceiling edge, baseboard, window opening, exterior view; fitted cubbies and drawers with edges, separate recognizable objects; practical shaded lamp rather than a giant wash. Place artwork on solid walls. Use tables at plausible height relative to seat supports, distinct chair silhouettes and real leg clearance.
- **Console texture quality:** coherent texel density, hand-painted/pixel-sampled or photographic textures at plausible scale; use geometric bevels selectively on visible silhouette and contact edges, not massive polygon counts on hidden details. Stable texture sampling, no wandering tiling/UV seams, avoid the flat cube look. Different render identities may use cel, print, film, console or original profiles. Examine the rendered effect, not just its name.
- **Surreal rooms:** a recognizable ordinary room containing one bold impossible physical rule. Let a particular threshold, mirror, telephone or stair make sense as a symbol. Use ordinary materials to anchor it and avoid placing random dream symbols everywhere.
- **Liminal spaces:** traversable depth, readable exits, layered repetition with small differences, opportunities to pause; no painted far wall passed off as walkable depth, no fake infinity. Repeat deterministic structure and stream/load within bounded resource use; test backwards paths, exit from every segment, multiplayer party arrival and re-entry. A space may be eerily quiet without having an empty feature list.
- **Frontier:** geology and ecology coherent across adjacent regions, terrain continuity, distinct skyline and accessible landmarks, a route with changing topography, plants or creatures grounded in actual environmental rules, shelter and meaningful discovery. Do not claim a seamless planet if only linked regions exist.
- **Interior contrast:** mark each actual light source. Test eye-level views facing into/out of the room, at shadowed corners and a close-up. Fixed exposure should not erase wood/ceramic detail or leave everything black. Grain can be deliberate, but static view must not flicker in stable-print/quiet style; props should read as shapes, not as rectangles with labels.

## 3. Physical and social acceptance
A good image must survive walking into it. A doorway that isn't explicitly a supernatural transition stays in the same sector and can be approached from both sides; rendered jambs, walls, ceilings, doors and collision share the same physical boundaries. Clear traversal for differently sized playable forms; actual floor heights and standing locations.

- Each advertised seat has real mesh support, an approachable interaction anchor and clear standing position. Test two inhabitants sitting in distinct seats; do not allow stealing occupied seats. Avoid decorative chairs being mistaken for functional ones. Space to face each other and talk without blocking entrance.
- Pickups/props and social interactions have feedback, legitimate reach validation, real shared state when required. A TV, desk or kitchen can remain atmospheric but shouldn't be announced as functional unless it is.
- Rooms able to host others have explicit invitations/guest permissions, not globally opened doors. Private/local rooms are labeled and not exposed in world rosters. Do not silently alter existing furnished property layouts; add versioned, optional or separately addressed space variants. Never overwrite previous shared-home furniture on login from a second device.
- Public world presence is distinct from private party text, private homes and creator workspaces. Account identities are separate from bodies; user names over visible peers must be occluded correctly. Do not infer real people from NPCs. Missing backend, solo or denied access must be visible.
- Travel: reliable routes to home/friends/street, collective links keep an admitted party together unless opted out, deliberate dream portals express their physical logic, every failure returns to a safe known state. Test repeated transitions, movement collision, viewpoint and render resource disposal.
- Play: a shared activity owns a consent/ready/start/result/reconnect state machine and server-side permissions as appropriate. No fabricated progress, real-money gambling, non-consensual PvP, or fake multiplayer. Begin with completed loops that give people a reason to return.

## 4. Review in the renderer, not only in a model editor
Keep an exact evidence ledger. Capture the code revision, scene address, projection/device/quality, time, camera FOV/position, and whether the image was a live browser frame, isolated renderer fixture or offline mesh approximation. Do not label a static mesh render as gameplay. Use original frames, preserve composition when comparing, and don't use synthetic image enhancements as proof.

| Required frame | What must be visible |
|---|---|
| Arrival | A specific point of interest, coherent ground, scale and readable route |
| Walking approach | Authentic normal door or distinct disclosed dream portal; no clipped assets |
| Threshold / reverse | Open passage, plausible frame thickness, floor and wall joins, clear route |
| Interior social frame | Several differentiated seating choices; actual interaction anchors and coherent lighting |
| Close-up object | Cylindrical/open or curved geometry where needed, thin hardware, clear text, fit and texture scale |
| Alternate angle | No intersecting surfaces, back holes, floating things or façade without depth |
| Motion / stable-frame | Measured static identity for temporal stability; repeated cross-world transitions and recovery |

A proof screenshot alone doesn't prove features. Use automated traversal and collision, two-client browser tests for network, database fixture permissions, persistence/reload and failed-load rollback where relevant. Physical phone claims require physical-device evidence. Frame-rate targets require measurements; software WebGL is useful for correctness, not device certification.

## 5. Keep it editable and extensible
Read the Core capability ledger and existing Film/Model/Studio guides. Author reusable geometry and material identities before stamping many buildings. Use actual model import and authoring features if available, respect protected CLI authorization, keep source manifests, asset provenance and deterministic IDs. Prefer named presets, bounded data manifests and approved behaviors to arbitrary untrusted code. Add only capability contracts that are actually consumed; report unsupported vehicles, activities, interaction or animation behavior rather than silently flattening it.

For each PR: preserve unrelated projects and existing saves; write a brief reference-to-implementation table; include before/after proof and clear limitations, run targeted tests and existing regressions, rebuild generated bundles deterministically, verify required workflows and deployment separately. A release may be a substantial vertical slice, not everything in the vision. Keep a living ledger of what is done, partially working, planned, blocked, and known defects.

## 6. The final creative test
Two real people enter after dinner. They can recognize each other, talk privately, find a familiar place, pass through an ordinary building, experience an extraordinary threshold, participate in a complete activity, sit together and create something. They decide where to be tomorrow. When they leave, their identities and consented state remain intact. If the update does not create at least one more meaningful part of that evening, it isn't an inhabited-world update yet.
