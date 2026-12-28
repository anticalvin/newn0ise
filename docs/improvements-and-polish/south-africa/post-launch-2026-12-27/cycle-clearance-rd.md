# Bicycle handoff needs actual clearance before the rack disappears

**Priority P2, direct current-source reproduction.** Main audited `0bdf5bc3a9239b2f6ca7a9cebed385995ecf9b57` (runtime from merged #676). The user previously asked for rideable street bicycles. That system already exists; this is a source-specific missing safety/continuity gate, not a new bicycle feature request. It is distinct from the previously audited owned-car door animation (#652).

## Reproduction in synthetic actual-method fixtures

The portable probe drives real `GeoWorld.interact()`, `Venues.reach/rack`, `parked`, `Touring.board/stop`, `Stage.hide/boxes`, `BuildingIndex`, `Life.boxes/push`, actual Three cycle geometry and native collision resolver. The small fixture uses a synthetic tile, baked prop triangle range and explicit solid boxes/building footprints, no real saved game, live city placement, visual GPU or personal data. Three yaws: 0°, 90°, 180°. All 349 transitive imported repo-file blob hashes were matched to current main. Existing cycle tests 5/5 pass, including an ordinary rack relocation; this probe covers missing negative states.

| Case (3 orientations each) | Actual result |
|---|---|
| Clear rack + clear dismount | 3/3 successful, no correction; one replacement, old visual and collider hidden. |
| Ordinary rack obstructs original centre; nearby valid space | 3/3 successfully relocate 1.3 m and mount. |
| Pedestrian fits in 0.8 m walkway but existing .5 m-radius bike placement has no valid point | 3/3 incorrectly claim mounted; all 64 sampled fallback points per orientation are rejected. Old scene mesh blanked, old collider marked gone, replacement busy and rider pose activated at obstructed original place. Resolver requests 0.10 m bike clearance correction. |
| One actual scenery prop blocks +side dismount, opposite side clear | 3/3 return `On foot`, selecting occupied first endpoint rather than clear second side; existing full walker resolver needs 0.58 m correction. |
| Scenery props block both dismount sides | 3/3 still report `On foot` at blocked first side (0.58 m correction). |
| Building footprint alone blocks +side; opposite side clear | 3/3 correctly use alternate side, no correction. |

The narrow fixture is deliberately synthetic, not a claim that a specific real rack is broken. A .34 m walker fits; the existing .5 m bike rule does not. Correction is a clearance violation, not proof of a visible collision animation or actual save loss. Reproduce with Node 24: `node cycle-clearance-probe.mjs /repo > observed.json`; exact repeated SHA256 `b2c45b653b32f7f44c42c25c8d188dcccbeb84b2c043dd7a32a79532b3fd6744`.

## Cause and implementation advice (no runtime changes in this PR)

- `cycle.js:51–53`: unpark clears `from`, removes the scene visual/collider, and adds venue runtime item BEFORE testing whether a position exists. If all candidates fail, function falls through without result; `touring.js:124–130` mounts unconditionally and moves the character there anyway. Plan validated transfer and destination **first**; only then hide the original exactly once and commit active vehicle + pose. Ignore only this identified source prop when planning; preserve all rack/other obstruction. When no valid point exists, leave every source item, visibility, player position, camera and input mode intact, and show a readable “Not enough room here” message. Don't manufacture ownership/checkpoint state or silently lose a bike.
- `touring.js:151–158`: stop checks only building containment, not full walker landing and nearby colliders; `manager.js:1185` unconditionally returns success. Separate deliberate rider release from forced teardown. Test each side through existing resolver with floor support, actual occupied geometry and swept approach, try the other side if valid. If both fail, remain mounted with useful feedback or choose separately validated nearby safe space. Do not weaken ordinary teardown/load/recovery; forced exit needs its own scoped safe fallback. Preserve bike pose, models, control semantics and true traffic behaviour.
- Use common clearance contracts from the earlier car handoff rather than duplicating helpers; keep bicycle-specific compact envelope, slope support, rack identity and pedestrian access. Ensure tile/material/LOD transitions do not reintroduce a hidden rack visual or duplicate collider.
- Acceptance: positive controls above; blocked mount keeps unchanged original mesh bytes/collider/home/item count; repeat mount later when clear creates exactly one venue bike; blocked side tries clear opposite; both blocked no dishonest success or stuck input; verify actual gameplay outdoors, controller/keyboard, slope, curb, parked car and time-of-day/streaming. This probe does not test those yet.

## Place-specific experience opportunities (proposals, after repair)

The City of Cape Town's [walking/cycling route guide](https://www.capetown.gov.za/family-and-home/transport-and-vehicles/greener-travel/walking-and-cycling-routes/) describes connections in the central city, Khayelitsha, the CBD–Table View corridor, and public transport links; its [Woodstock NMT lane repair announcement](https://www.capetown.gov.za/media-and-news/woodstock-nmt-lane-repaired-and-open-for-use-again/) is genuine evidence of a commuting connection to Woodstock and Paarden Eiland. Its [roads/stormwater guidelines](https://www.capetown.gov.za/media/43wnttmh/standards_guidelines_rsw.pdf#page=64) prioritize walking/cycling integration and appropriate crossing points. These are public infrastructure references, not a claim that each route is already mapped in MZANZI.

1. **Rack-to-route continuity**: existing `blocks.js` bicycle prop families and `Stage` + `Venues` can generate a stable pocket at public transport, parks or commercial destinations only where terrain/clearance/real mapped routes support it. Existing material atlas and repair-shop models can dress it. Acceptance: approach via pedestrian path with open mount/dismount side; no rack in the carriageway or doorway, no cross-tile duplicates. High priority, payoff ordinary mobility without phasing.
2. **Ride and return a day bike**: use existing `cycle.js` rider, `Venues` and existing service/economy UI; a fictional day rental or borrowed bike is a clearly identified object with return at a marked rack, reusable play pattern. No real-world payment, no arbitrary removal of other bikes, no generic reset on stream. Acceptance: two different bikes cannot accidentally settle the same return, no obstructed rack receives a returned bike. Lower priority after clearance.
3. **On-the-way repair stop**: existing `streetplay.js` street sprint and `cycle.js` rolling/fatigue differentiate a relaxed ride and optional challenge. Have a lawful low-stakes repair or delivery stop near a mapped cycling connection as a repeatable ambience/activity, with a real parking/dismount endpoint. Do not duplicate already-planned Bicycle Courier mission. Acceptance: route/arrival respect actual accessible paths and existing mission state, preserve unrelated activity on cancel. Medium after fix.

## Optional small business art directions (not new aliases yet)

Build on current 79 bespoke native identities, preserve existing Pedal Again/RideWell art; five standalone original *candidate* fictional labels, not cleared trademarks and not mapping any real shop:
- **Spoke & Somewhere** — navy/tan travel-ticket typography, original spoke-route glyph; route maps/workshop board, “A little further.”
- **Flat Chance** — orange/charcoal bold stamp, punctured-circle symbol; patch displays and repair receipts, “Probably repairable.”
- **Patch & Pace** — steel blue/ivory narrow serif plus offset stitch motif; local commuter service decal, “Back on two.”
- **Small Gear Bureau** — olive/cream utilitarian type and custom three-step cog silhouette; parts boxes and price tags, “The small things turn.”
- **Bell, Then Go** — cream/coral public-bicycle tag and abstract bell outline; fictional borrow/return UI and reusable signage, “Ring once, roll easy.”

These are distinct concept styles, not copied logos or new runtime art. Reconcile existing fictional catalog before naming/placement; no new inventory or real payment functions proposed in this document.

Source and repeatable evidence only. No production gameplay changed.
