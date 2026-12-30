# Two living laboratories, one creative runtime
Owner direction: make Core a real game development engine, and make Neural-Net the spatial web where its capabilities become lived experiences. MZANZI and Neural-Net are different products with different art and simulation goals, not competitors for a duplicate engine. This is a production migration plan, not a claim that all features already transfer. Read [the original shared reality capability contract](../../NEURAL_UNIVERSAL_RUNTIME.md), [Core documentation](../../CORE.md), [the engine and runtime map](CORE-UNIFICATION-SYSTEMS.md), [the render and interaction map](CORE-UNIFICATION-ART.md), the [specific visual techniques and recipes](CORE-RENDERING-RECIPES.md), and the [Magnum Opus](../visual-atlas/MAGNUM-OPUS.md).

## The rule: prove in one game, extract, prove in two places
Do not move application-specific scripts wholesale into src/core. Identify stable reusable behavior, name its inputs and outputs, supply a versioned data representation, implement an adapter at the relevant engine boundary, and verify it under both hosts. Separate authored content, game rules, persistent data, authority, visual presentation, and concrete runtime implementation. Shared rendering should not force one artistic profile; shared physics should not force one game's movement feel. Asset geometry, collision representation and gameplay anchors are related but different contracts.

| Flow | Intended result | First acceptance |
|---|---|---|
| Core → Neural-Net | An authored project becomes a discoverable reality with an honest compatibility report | A real editor room transfers unchanged in supported geometry, plus a controlled physical interaction |
| MZANZI → Core | Promote roads, vehicle tuning, terrain streaming, architectural interiors and reusable gameplay contracts | Same car/road behavior in a small Core benchmark and MZANZI, no regression to saves or visits |
| Neural-Net → Core | Promote symbolic travel, per-reality camera/render/physics profiles, shared activity/identity/hosting contracts | A standalone Core scene can author a tested reversible link and an actual compatible activity |
| Room → Core/Neural-Net | Promote controllable CRT/desktop surfaces, direct picking/placement and object affordances | Same consent-checked action in the Room and a Core room; preserve actual per-app storage |
| 3D/Studio/Film → Core | Asset pipeline exports validated material, visual LOD, collision and placement metadata | Matched multi-camera captures, distinct material identity, safe editable asset import |
| Core → all games | Versioned behavior vocabulary for allowed components, save data, network and appropriate authority | Two hosts run the same capability fixture, not just matching screenshots |

## Prioritized production route
1. **Compatibility foundation:** shared capability/version registry and explicit unsupported reporting; one measured scene budget, manifest/asset integrity, old save/route IDs preserved.
2. **World building:** author a real room with doorway, surface materials and reliable collision; carry the permitted behavior, not just decorative geometry. Support a repeatable, reusable building and fixture library.
3. **Embodiment and motion:** share actual locomotion/vehicle tuning and world-gravity contracts; camera profiles, input, transition, resource disposal and fallback.
4. **Life and social:** ownership, object interaction, seating, permissioned housing, NPC schedules and parties. Shared user identity is distinct from simulation identity. Never treat a local preview as a shared room, or a client transform as authoritative transaction/combat state.
5. **Creative platform:** creator preview/validation/publishing with immutable revisions and moderation. Graduate additional capabilities through tested safe registries, not arbitrary visitor scripts. World's true runtime support decides whether it can be shared; unsupported behaviors must be flagged before publication.
6. **Scale and quality:** measurable tile/LOD/lighting budgets, stable performance, deterministic chunk loading, rich authored material/geometry, mobile-specific tests and documented known gaps.

## Non-negotiable workflow
Every proposal identifies the current implementation, consuming host, actual source path, compatibility and persistence impact, test fixture, before/after renderer evidence, and what transfers in both directions. An integration is only real when it has run inside the eventual runtime with correct authority and failure recovery. For shared modes use independent clients, not bots posing as users; for mobile describe the exact device or emulation used. Preserve the existing distinct look and behavior of MZANZI, Room and Neural-Net. Use the same engine machinery without making every place feel the same.
