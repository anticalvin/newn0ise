# The Hollow Blocks — fictional multi-storey game environments

## Direction

Creator feedback calls for larger, more memorable crime-drama venues: whole fictional weathered buildings with multiple floors, distinct rooms and tangible objects, rather than a small repeated room or an empty shell. This pack is original static game art for that purpose. It does not represent real gangs, actual rail-adjacent facilities or private premises. The rail-inspired architecture is fictional period industrial language, not a real building plan or a location recommendation.

The art set explores observably different architectural forms: masonry industrial mill, goods-era long hall and annex, multi-level former commercial office, worn lodging, workshop block, ordinary small scene details. Contrast rough rendered concrete, facebrick, faded enamel, exposed wood, patched plaster, older glazing, original generic signs, worn floor finishes and neutral everyday belongings. For broader design context, the [Durban Art Deco Society](https://durbandeco.co.za/about/) documents geometric pilasters and historic material character; reference ordinary historic industrial and urban architecture only. No actual premises are reproduced or associated with crime.

## For the implementation agent

Read the [48-venue expansion and density audit](../../../docs/improvements-and-polish/south-africa/2026-12-26-crime-drama-scale.md) and its [matrix](../../../docs/improvements-and-polish/south-africa/2026-12-26-fictional-venue-matrix.csv), [previous cinematic story sets](SA-CINEMATIC-STORY-SETS.md) and [derelict art](SA-DERELICT-STORY-ART.md). The new art expands the range of synthetic authored game parcels available for those story episodes.

- Build three genuinely different, explicitly fictional venue IDs first using these and earlier assets. Keep the building, floor, room, actor, decorative object and story state IDs independent. Don't infer criminal activity from poverty, building condition, rail proximity, actual neighborhood, or demographic characteristics. All criminal premises and crews must be original fiction.
- Choose full shell/cutaway visual reference OR reusable modules with compatible floor/transitions. Do not stack whole assemblies and their children. Fit to the in-game parcel (metres, actual terrain, appropriate elevation and rotation). Re-use existing floor and stair traversal. Verify reachability, room/door clearance and collider alignment in the engine before labeling as playable.
- Stage ordinary physical objects, fictional currency and abstract story tokens as art. Keep collectible objects distinct from purely scenic decor, bind approved ordinary goods and fictional game reward IDs through the existing inventory; ensure no repeat reward after streaming, save/reload or an already resolved incident. This is neither illicit equipment design nor a guide to handling real substances or valuables.
- The narrative engine should provide cinematic tension, persistent characters, abstract game action and consequences, not real-world criminal methodology, actual criminal locations, operational procedures, tactical layouts or security/evasion information. Safe return routes and legitimate free-roam remain working.
- Render lighting with installed engine lights, plausible roughness and grounding shadows; colored surfaces alone do not emit runtime light. Maintain flashlight readability, avoid identical grime everywhere, keep active animation/physics separate from static art.
- Test the multi-level threshold/stair journey, actual actor and prop continuity, item selection/collection, knockovers, police and ambulance collision and resolution, controller input and save/reload. Measure streaming cost and active actor budget with existing tools. Do not take raw GLB counts as proof of runtime integration or polygon counts as proof of collision.

Original visual references are included as renders of the actual geometry, editable native recipes and validation reports; no external photos, copied logos, real weapons, real currency or functional illicit equipment.


## Verified pack map

| Pack | Models | Triangle references |
|---|---:|---:|
| [270-after-the-whistle](../packs/270-after-the-whistle.zip) | 23 | 27,960 |
| [272-ash-court-hotel](../packs/272-ash-court-hotel.zip) | 22 | 23,324 |
| [269-ashbrick-mill](../packs/269-ashbrick-mill.zip) | 24 | 96,096 |
| [273-old-workshop-block](../packs/273-old-workshop-block.zip) | 23 | 25,080 |
| [271-dustline-commercial-ruin](../packs/271-dustline-commercial-ruin.zip) | 24 | 41,604 |
| [274-fable-after-hours-part01](../packs/274-fable-after-hours-part01.zip) | 12 | 230,832 |
| [274-fable-after-hours-part02](../packs/274-fable-after-hours-part02.zip) | 19 | 16,172 |
| **Total** | **147** | **461,068** |

Independent GLB finite/index/degenerate checks and per-pack source validation are included. Native projects that consist solely of project.json may be stored as that JSON in repository archives. Some intentional scenic joins/layer overlaps or gaps can produce advisory lint findings: inspect each model report, not a runtime clearance certification. Split archives must be extracted together. See the [model index](SA-HOLLOW-BLOCKS-MODEL-INDEX.csv).
