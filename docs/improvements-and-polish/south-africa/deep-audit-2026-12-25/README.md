# Six deeper systems audits — 25 December 2026

This is a research-only supplement to the [Christmas playtest](../2026-12-25-christmas-playtest.md) and [living-world roadmap](../2026-12-25-living-world-roadmap.md). All six lanes independently inspected main through PR #441. Source evidence is dated; recheck findings against the current HEAD. One parcel experiment is a synthetic pure-function probe, not a real-world gameplay reproduction. No gameplay code was modified.

## Where to read first

| Audit | Most important verified gap |
|---|---|
| [Identity](identity-depth.md) | A movement seed is mutated and also used to name characters; some appearance/activity state isn't serialized. Give identity a separate immutable owner. |
| [Population](population-depth.md) | The broad shift role and near/medium/far actor simulation exist, but real destination journeys and durable seat/portal ownership are incomplete. |
| [Parcels and blank space](parcel-depth.md) | Multiple generators compete for boundary ownership; a 25% downhill synthetic lot truncates a 13m rear extension to 6m, and a 4m drop rejects it entirely. Explicit shared lot/level and boundary ownership matters. |
| [Living economy](economy-depth.md) | Goods have unique locations, but home storage is global across some deed contexts, vehicle references are based partly on class/color rather than durable identity, and physical stock is disconnected. |
| [Physical interactions](interaction-depth.md) | Core has mature reservation/affordance primitives; the geographic game uses more specialized spot dispatch. Some keyboard/pad paths and physical state disagree. |
| [World continuity](world-continuity-depth.md) | Independent persistence keys, region reinitialization, independent time paths, capped catch-up and tile-reset props need a consistent state/clock contract. |

## Before anyone writes code, agree on the shared seams
These contracts are design choices, not hard-coded APIs. The implementing agent can adapt them to the actual repo. Avoid introducing six competing replacement systems.

1. **Identity and ownership.** Stable actor, place, parcel, item, vehicle, event and transaction IDs. Keep appearance, movement randomness, save state and visual representation separate. Don't create duplicate ownership registries; migrate or project existing records.
2. **Place and traversal.** A shared location graph connects map POIs, entrances, floor/door/seat/service anchors, parcel zones and rendered/collision geometry. Regions and terrain levels are first-class. Single-boundary rule and physical clearances must survive streaming.
3. **Time and event lifecycle.** One authoritative game calendar and bounded event scheduler with persistent state; nearby animation follows logical activity. Custody/medical recovery, physical ownership and transactions remain one-shot, and no second subsystem owns the same player state.
4. **Affordances.** Use a common eligibility/reservation/execute/finish/release pattern for ordinary action contexts, with one input owner, cancellation, actual visual/physical feedback and keyboard/controller parity.
5. **Representation.** Meshes, pose, navigation/collision and item/actor/vehicle records are related but distinct. Near simulation can be detailed; far events can be analytical. No claim of completed runtime from an art pack or design doc.

## Order for noticeable progress
- Fix playability blockers and object/world continuity risks first, especially police through-wall damage, recovery soft-lock, control ownership and traffic overlap. Preserve SOMA #435.
- Perfect one real neighborhood block: grounded clear entrance, no double walls, separated backyards and a purposeful alley. Include split-level upper-street/lower-garden geometry, and an independent lower-street property.
- Verify a full resident commute and shop routine with stable identity, physical entry, shared venue reservations and no duplicate NPC.
- Demonstrate a physical item from stock through sale, carry, storage/sale; persistent property-local vehicle identity and repair/service. Lawful activities must be worthwhile.
- Revisit after time, region/LOD travel and save/reopen; prove that ordinary people, stock, conditions, construction phases and world time still agree.
- Only expand countrywide after scalable performance and a baseline test district. Show footage, state traces and metrics, not just count claims.

Use the six files as independent engineering research lanes. They deliberately retain source-level facts, tradeoffs, proposed designs and acceptance criteria. No private identities, no real-world police/entry/evasion methods, no demographic or housing status threat rules. Build fictional gameplay and respectful, locally grounded ordinary life.
