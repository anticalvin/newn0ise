# Universal reality runtime — first compatibility milestone

The Neural-Net Atlas is an inhabited network, not an arcade world selector. Its seven families (Civilization, Frontier, Motion, Dream, Play, Archive and Substrate) classify places, not separate save games. A single identity crosses all compatible families. This milestone is deliberately narrower: the existing Core-to-Neural place bridge now keeps composed static transforms and reports what does not transfer instead of treating scenery as a working simulation.

## Actual adapter and limits

- `reality-capabilities.js` defines `n0.reality-capabilities/1`, an immutable capability vocabulary and a fail-closed check on requested capabilities for this Core-document route. It is not a permission grant. A private Workshop GLB path has different validation and capabilities.
- `fromCoreWithReport(document, options)` returns the same native place manifest as `fromCore()` plus a separate assessment. Existing calls use the same API and format. `assessCoreImport()` is useful before presenting an author with a preview.
- Group transforms are flattened by matrix multiplication. Core XYZ Euler rotation is converted to Film YXZ; scalar/axis scale, named prefab parameters and world-space spawn anchors survive when representable. Shear or invalid/cyclic group nesting is reported and omitted instead of inventing a different shape.
- This path imports static scenery, *not* a drivable vehicle, behavior, simulated physical object, multi-user residence, private inventory, activity or live script. A vehicle is explicitly a static saloon stand-in. A door is a static open representation. Ladder and target geometry are not game mechanics. Imported Core rules never execute. Core materials preserve base color, roughness, metalness and coarse emissive/glass approximation; pattern data is reported as simplified. Film/manifests passed through are explicitly unverified, awaiting current validators.
- The existing authorized publishing CLI prints the assessment and still runs its independent manifest and compile checks, including triangle limits. No new network capability, remote import, user permission or publication API is implied.
- The capability registry is data-only and versioned, rejects arbitrary capability names, and is not an invitation to execute arbitrary user JavaScript.

## Reuse existing systems, not parallel engines

| Shared system already present | Boundary for next integration |
| --- | --- |
| `src/world-schema.js` / `src/world-build.js`: v1 declared shapes/prefabs, bounded triggers and actions, hierarchy, real Core interaction build | Extend an explicit portable component list, independent of Core editor-specific objects. Build validation and tests before mapping each behavior; world authors supply data; server owns authorization. |
| `src/core/activities.js`: reusable local activity rules/lifecycle | Give each run a server-authorized stable ID, membership, ready state, fixed rules version, score/result and idempotent settlement. Reuse activity calculations rather than reimplementing each minigame in Neural-Net. |
| `src/core/vehicle.js` and Core physical runtime: actual vehicle stepping and scene/physics coupling | Define compatible vehicle adapter with fixed-step simulation, seat occupancy/permissions and persistent vehicle identity. Reuse driving physics rather than treating an imported mesh as a car. |
| SOMA actor control and rig/gait | Shared actor adapter for locomotion and animation; measure camera, terrain contact and transition reliability before changing avatar systems. |
| Film static world compiler and Neural-Net renderer | Continue compiling static scenery and material definitions where suitable. Keep render meshes separate from physics/collision proxies, and stream bounded sectors. |
| Existing Neural-Net network presence, room and database | Keep identity, friends and membership stable. Bind each runtime object/session to the current realm and permission scope; do not send high-rate simulation through presence polling. |

## Next coherent vertical slice

1. Establish a **versioned behavior registry** for approved anchors (seat, entrance, portal, pickup, activity venue); all declarations have stable IDs and bounded data. Server authorizes actions, and controls destination allow-lists. Preview is local and cannot grant ownership, execute code, modify public progress or fetch arbitrary URLs.
2. Add **multiple properties** as identity-owned records scoped to a world, stable property ID and entrance anchor. Include furnishings, access policy, layout version, storage and primary residence. Migrate existing home by preserving its stable identity instead of wiping data. First slice: two homes, invited guest entry, reconnect with furnishings retained, access revoked correctly.
3. Introduce **one shared driving adapter** in an authored neighborhood and adjacent frontier route: one legitimate two-seat vehicle, server-authorized seat assignment, deterministic car physics, collision and reconnect/exit. State remains bound to vehicle/realm; never conflate client input with authority. No unsupported vehicle types advertised.
4. Ship **one substantial frontier region**, with deterministic seeded sectors (terrain, flora, geology and discovery nodes), streamed render/collision resources, persistent discovery records and a habitat. Verify sector transition and resource cleanup. This is not a claim of seamless planetary scale.
5. Ship **one complete noncombat activity** using reusable sessions and rules, with discover/invite/ready/run/score/results/reconnect/return; start with a cooperative expedition or time-trial where two clients can verify one shared result. Exercise retries and stale authorizations. Retain peaceful-world interaction defaults.
6. Make publication user-accessible only after schema validation, private preview, capability approval, moderation, asset rights and resource budgets, with version/revision rollback, limits and explicit publishing action.

The acceptance bar is two truly independent clients who meet, visit a home, travel, share an activity, return and reconnect without loss or cross-realm leakage. Client-only fixtures and screenshots are useful evidence of render and UI behavior, not proof of live multiplayer.
