# Precinct destination and custody vignette — game flow handoff

**User request:** match the hospital sequence's visual ambition. Players should recognize that custody resolves at an actual destination in the fictional game world, with a substantial building exterior, public arrival, distinguishable interior and short holding-room vignette rather than an unexplained teleport. The assets are original fictional representative scenes: not real police station floor plans, security layouts or facility operations.

## Current main, checked 26 December

At main `b9c76bc345bcc75c710eef6f52879da0fe1d3e7f`:

- `projects/templates/open-world/custody.js` already owns fines, arrears, custody, vehicle yard and release. `arrest()` resolves a chosen station and uses `shell.fade()` to settle, clear the incident, advance the clock and put the player outside via `release()`. `front()`/ `release()` already resolve a public exterior position and retry while the world loads. **There is no separate visual journey or furnished precinct scene in that path.**
- The earlier incapacitation regression was addressed in the latest source by `out` guards in update/aim/act/arrest and the fade callback. Keep these. The injured player remains owned by `rescue.js`, not custody.
- `police.js: load()` already derives station records; `places.js` includes the police amenity, `work.js` has a police role anchor. Preserve all stable existing place/actor IDs. Existing mapped public points can provide a region label and public-facing context; use original fictional representative visual art, not a replica of actual interiors or sensitive locations.
- `indoors.js`, `insides.js` and `graffiti.js` already exclude/protect public services. Keep this. Holding-room scenery is a separate authored cinematic stage and **not** a free-roam robbery/combat/escape venue.

Source blobs: custody `8b58790fa29fa7a6055bc73c314d34bdd61207b3`, police `8d8278f382267828b3cba69b015a7b661e88fcdc`, rescue `2310d94ff5fc74654205b9c77dfa87ec936f4e2e`. Reconcile with the latest implementation branch before modifying anything.

## Presentation and state contract

1. **Conscious game-defined surrender/catch:** retain the existing encounter's decision and guarded custody ownership. Freeze conflicting prompts and transition ownership once, without rerolling player identity or discarding inventories. Continue current fine/owed/vehicle-yard logic; don't duplicate those systems.
2. **Visible destination:** a short cinematic transit beat can reuse existing game vehicle camera/animation, followed by a clear fictional station exterior shot and public-facing arrival vignette. Let players see the change of place rather than a random house or prop clipping through a car. If the streamed public approach cannot be validated, use a short fade/cut to the abstract scene rather than phasing or inventing a real-world facility route. Keep the sequence paced; a long compulsory trip through a national map is unnecessary.
3. **Interior vignette:** attach a region-matching furnished public lobby model to a verified visual entrance where feasible. Play the short holding-room cutaway as an independent fictional cinematic stage, chosen from the art kit; it need not or should not represent an operational station floor plan or a traversable secured area. Use a distinct scene camera, character placement and controlled pose that don't overlap the furniture or floor. Avoid real-world operational procedures.
4. **Resolution:** game-defined elapsed time and the existing settlement occur **once**, with a clear release message, restored controls and public exterior/camera anchor. Preserve arrears and vehicle yard records across streaming and save/reopen. A player with R0 still completes the same story sequence; they may owe a balance under existing game rules, not become stuck in a loop.
5. **Recovery remains separate:** if the player becomes incapacitated before a committed custody transition, cancel its visual timeline and let existing hospital recovery own the outcome. No simultaneous hospital and precinct sequences, repeat payment, repeated arrests or duplicate actor instantiation.

## Art and integration

- The asset-library guide links three regional fictional precinct exteriors, public forecourt art, public interior scenes, modular props and isolated decorative holding-room stages. Use the kit as design-time reference, not a whole-map automatic replacement. Individual modules can be reused for smaller fictional regional stations. Keep their front-facing architectural character specific to region and neighborhood.
- Preserve real terrain, legal public-service use, public POI identity, road/path clearance and door openings. Snap exterior/frontage to grade; do not parent a whole second floor slab or duplicate campus master + modules. If ground/LOD/collider and visible art disagree, resolve through the shared placement system instead of patching one site.
- No actual station restricted-area layouts or custody/security controls are provided by these assets. The isolated room visual stage is fictional scene dressing without functional confinement mechanisms.

## Acceptance scenarios for the implementation agent

- Conscious custody on foot and from a game vehicle, controller and keyboard: one transit/arrival/room/release presentation, same incident and settlement. No input lock afterward.
- A no-cash game state still resolves; one owed record and no duplicate money or vehicle changes.
- Knockout/shot before the transition or during a fade: mutually exclusive recovery and custody, existing hospital animation retained.
- Regional choice, absent/streaming destination and reload mid-vignette: reliable fallback, one terminal outcome, no pop through terrain.
- Visible player and vehicle anchors outside/inside match rendered ground and camera. Walkable public entry remains clear; neither the cinematic actor nor player is forced through walls or other objects.
- Repeat at several fictional precinct variants rather than one landmark; public mapped facilities retain existing protections. Measure frame pacing and don't regress smooth free-roam movement.

Documentation-only handoff; no runtime, data, asset registration, actual custody implementation, or security procedure changes.
