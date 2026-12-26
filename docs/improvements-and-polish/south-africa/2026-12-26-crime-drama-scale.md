# South Africa: make the crime-drama layer feel present
**Creator feedback, 26 Dec 2026 — implementation handoff; pinned main df4f6eac131e6203b7fbc62e72f70a61ada40887**

> The creator feels the current crime side is only a small fraction of the intended game. They want substantially more recurring fictional crews, story locations, and dynamic crime drama countrywide. The “10%” is a playtest impression, not a statistical estimate.

## Start with the real bottleneck
There is already a substantial original art library: **314 GLBs** in packs 246–262, including multilevel conversions, warehouse lofts, weathered housing, a motel and cinema, ornamental violet room art, invented note/carryall props and abstract theatrical dressing. These are **design-time candidates**, not 314 playable crime locations. The next major update must actually use them through the existing gameplay systems instead of merely adding archives or multiplying generic attackers.

Source inspection at the pinned main:
- `projects/templates/open-world/dens.js:19–23`: `choose` selects a very small bounded set of crew and ruin candidates per tile. `plan` (63–70) evaluates a limited candidate list, and excludes certain owned/walk-in properties. Increasing the cap blindly would increase repetition, mapped-property misattribution, and streaming work. Replace appearance-based attribution with an authored fictional venue registry; keep the proven interior/clearance and loading parts.
- `dens.js:74–85`: the visible facade is largely procedural box dressing of an existing shell. The library now contains actual original shells and interior assemblies. Give each authored venue an art recipe instead of using one facade treatment with a new identifier.
- `turf.js:9` exposes just three existing fictional crew identities, `Nightjars`, `Glass Tide`, `Kestrels`. Preserve compatible existing story state, and give crews individual recurring characters and story arcs rather than just color and dialogue swaps. Do not tag real districts, people, businesses or demographic groups as criminal.
- `incidents.js:15–21`: one active ambient incident, a narrow set of incident families, and broad eligibility gates. This is valuable for preventing conflicts but makes the variety bottleneck visible. Keep a single authoritative active encounter per player where needed; add a catalogue of distinct serialized episodes and lightweight background narrative state. No extra uncontrolled spawn loops.
- `mood.js:28–36`: one fame axis and a broad event throttle cannot express multiple relationships or reliably reconcile event identity. Use the existing [consequential notoriety](2026-12-26-consequential-notoriety.md) contract rather than another reputation meter.
- Existing police, NPC, indoors, custody and rescue systems should remain the source of actor ownership and recovery. Reconcile the [current continuity audit](2026-12-26-regression-reconciliation.md) and [Boxing Day playtest](2026-12-26-encounters-continuity.md) before expanding active combat.

## Make the places real as game art, not actual criminal locations
The [48-venue candidate matrix](2026-12-26-fictional-venue-matrix.csv) is a production queue, not generated world coordinates. All 48 identifiers and names are invented, placed only in explicitly fictional authored game parcels. City/region labels are **art palettes**; no geographical crime or threat inference. Use reusable art modules (not a whole baked assembly plus its component meshes again). Orient and fit geometry to the parcel, use route/door/stair metadata with existing collision, test real in-engine floor support and transitions. Maintain ordinary lawful equivalents with the same architectural surfaces.

- Cape: old terraces, converted shops, weathered lodging and small industrial spaces; worn plaster/facebrick, ironwork and layered posters.
- Johannesburg: concrete/facebrick commercial conversions, civic-era architecture, lobbies and larger former entertainment rooms.
- Durban: shaded salt-weathered exteriors, muted turquoise/cream paint, Deco forms, commercial and workshop architecture.
- Regional variants: distinctive original fictional small-city and provincial forms, with placements and material palettes selected from real public architectural research, not crime data.

Existing asset guides:
- [Cinematic story sets](../../../asset-library/south-africa/references/SA-CINEMATIC-STORY-SETS.md), models 246–251.
- [Derelict story art](../../../asset-library/south-africa/references/SA-DERELICT-STORY-ART.md), models 252–257.
- [Fictional cinematic dressing](../../../asset-library/south-africa/references/SA-FICTIONAL-CINEMATIC-DRESSING.md), models 258–262.
- [Visual fidelity](2026-12-26-visual-fidelity-and-tool-index.md): material roughness/normal maps, grounding shadows, lighting and fog; register actual engine lights, don't mistake violet material for emission.

Art should support the existing in-game first-person exploration, tangible goods and flashlight. Keep decorative story tokens distinct from inventory and avoid representations of functional illicit production, weapons mechanisms, real hiding methods or real criminal operations. Create cinematic readability with art, lighting, character interaction and sound; not real-world tactical layouts.

## 12 authored scene / ambient incident families
Make the setting feel consequential even between encounters:
1. Fictional crew introduction: personality and motive revealed through original dialogue.
2. Recurring rivalry: remembered conflict or moral choice, with a different conversation on return.
3. Scripted confrontation: a contained game action beat with a clear resolution. Shared combat, NPC continuity and recovery only.
4. Fictional theft incident: victim account, abstract game interaction and optional return of an ordinary item.
5. Property-crime aftermath: affected resident, visible repair work and story memory.
6. Street disagreement: a conversation that can end quietly or turn into an authored game conflict.
7. Business pressure storyline: character-driven consequences, fictional reputation, no actionable criminal process.
8. Fictional corruption drama: conflicting testimony or authored cutscene; no real named people/institutions implicated.
9. Abandoned-set discovery: mystery and original environmental storytelling, not an actual target or criminal location.
10. Rival character reappearance: persisted identity and reason for change, not a fresh hostile clone.
11. Emergency aftermath: support an affected NPC, preserve ambulance animation and proper hospital destination.
12. Community recovery: reopened business, repaired surroundings or changed relationships, while ordinary players continue jobs/sport/shopping.

These are game narrative families, not real methods. Some should be optional non-combat moments. The story can require crime-related action; free-roam must retain independent lawful progression and a meaningful ability to decline unrelated drama. Use invented dialogue and abstract outcomes; never copy actual incidents or attribute violence to real populations. A city should have recognizable street life with real human stakes, not combat on every corner.

## Country-scale architecture (proposal; no runtime code in this PR)
**Separate four layers:** art/parcel ID → fictional venue/role ID → episode ID → actor/outcome records. A consistent venue identity carries art recipe and allowed fictional episode family; actor identity and state are independent of render mesh, simulation tier and region transition. A resolved event is not reactivated by LOD or reload. Give every scene a readable beginning and conclusion; allow optional non-story scenes to be declined. Game-wide encounter arbitration should check existing gameplay ownership (driving, interiors, hospital, custody, dialogue, minigame) rather than each system spawning independently. Use the same original character across encounters with stable relationships and personal reputation memory. Add a small set of authored fictional new crews only after validating existing three: e.g. Pale Current, Copper Chorus, Midnight Choir, none associated with real groups or places. Give each distinct original personality and visual language, with internal disagreements and evolving relationships, not threat scores based on demographics.

Keep a lightweight episode inventory when far away, instantiate render/physics only when required by the existing budget. Author variation in levels, ordinary props, narrative phases and outcomes; do not increase physical actors indiscriminately. Test candidate budgets at 30/60/120 Hz and verify physical gamepad before calling this stable. Police/car collisions, persistent KOs, occlusion-aware prompts, real hospital recovery, zero cash and pause routing remain release blockers. Legal free roam is a control condition, not optional polish.

## Production targets (not a claim about actual crime rates)
- **Checkpoint A:** three real integrated synthetic fictional test venues (one art identity per major city), four families, one persistent return encounter; compare baseline performance and save restore. Demonstrate full episode and peaceful control on a test save.
- **Checkpoint B:** 12 authored venues, six distinct scene families and six recurring invented crew members, across three major-city art palettes. All 12 get actual preview, scene-specific art, narrative identity and a tested completion state rather than identical clones.
- **Checkpoint C:** 24 then 48 authored venue candidates across major-city and regional art palettes, all 12 families and varied script outcomes; add only after prior regression gates. The CSV is a curated authoring queue. The implementation agent must fit each actual model and add the correct runtime bindings. No coordinates, real-world crime mapping, criminal targets or automatic hostility by building type.
- **Playtest feel:** compare same seeded 20-minute synthetic fictional playthroughs before/after, log distinct opted-in scenes seen (not total attackers), completed/declined, repeat fingerprints, active actor counts, pose continuity, legitimate objectives completed, and p95 frame time. Target substantially more distinct choices and persistent story moments without increasing hangs, duplication or frame-time budget. Tune frequency by player experience and authored story beat, not any real statistic.

## Release tests
1. Every enabled venue has a fictional authoring ID and valid art/level reference, never automatically appropriates a real home/shop/public facility; mutually exclusive scene/parcel ownership.
2. Every variant from matrix has a locally valid entry, interior return, reachable surface, supported props, unobstructed doors and no wall/vehicle overlap; confirm real in-engine rendering and physics.
3. Complete two different authored episodes with keyboard and PS5; all state transitions resolve once, no legacy pause and no controller dead-end.
4. Finish an optional conversation peacefully, leave and revisit; same known characters, correct changed dialogue, no forced combat.
5. Resolve a scripted conflict then cross tile/region boundary, save/reopen, return. Actor identity and outcome remain, no repeat rewards or endless KO.
6. Ordinary NPCs remain in their routines; no sudden crowd or replacement appearance after combat or interior transition.
7. Every attributed reputation consequence applies exactly once and to correct character; relationship/fear/respect distinct from wanted; unrelated ordinary residents are not omniscient.
8. Police and ambulance already active: no duplicate vehicle/actor or collision; recovery route/zero-cash payment completes and returns input.
9. Legitimate day: commute, shop, gym, home, lawful job, transport, park and recovery work without forcing optional story incidents.
10. Check 48-row content authoring manifest against current asset catalog, then report only actual integrated locations, tested families and runtime benchmark. Do not claim art archive counts as live content.

## National context, not a geographical blueprint
The [Stats SA 2025/26 Governance, Public Safety and Justice Survey](https://www.statssa.gov.za/publications/P0341/P03412026.pdf) distinguishes experienced victimization, reported cases and perceptions of safety; the [national summary](https://www.statssa.gov.za/?p=19867) indicates property-related crime is significant and many incidents go unreported. [SAPS national statistics](https://www.saps.gov.za/services/crimestats.php) measure recorded cases, a distinct measure. Neither is a target map nor a gameplay incident-per-minute formula. Use high-level categories and human consequences, then use original authored fiction. [Restorative justice overview](https://www.justice.gov.za/rj/rj.html) supports the narrative distinction between punishment, repairing harm and community recovery. No operational or localized crime data were used.

This supplement expands [the earlier crime-drama brief](2026-12-26-crime-drama-and-fictional-story-venues.md). Asset files already exist; this PR adds a curated implementation queue and acceptance contract only, not active gameplay or new models.
