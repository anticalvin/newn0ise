# Marrow Street: Training Camp

The existing Core MMA Development now includes an original sports mini-game loop. Start Core → Developments → Marrow Street: Training Camp (or the existing `core.html?start=mma` route), then choose Training camp from the ready screen. The hall in Marrow Street also has a dedicated camp entrance. The ordinary competitive bouts still use the original fighter rig, fixed-step simulation, camera, controls, replay and purse path.

Three 24 s circuits use that same unarmed game simulation:
- Target circuit: clean game contacts vs practice partner; accuracy changes the medal score; misses break the streak.
- Guard circuit: generously telegraphed game cue; timed defended game events count, continuous button holding does not.
- Movement circuit: physically move the avatar to six sequential illuminated ring markers. Holding a key against the ring wall does not count; each gate requires actual displacement, a valid locomotion state, and the in-game energy bar above 35%.

Each completed circuit awards at most 40 club XP (no purse), saves personal bests and completed count in Core's existing MMA progress, and shows a medal and rank. Exit before finishing does not award XP. The completed practice result is idempotent within a session; competitive bout payouts are unchanged. Practice is a fictional sporting arcade activity, not real-world training guidance. The ring props outside the cage are visual design, not new physical gym equipment. No real athlete, brand, music or sports-game asset was copied.

## Contract for future authoring

`projects/templates/mma/training.js` is a pure data/simulation adapter:
- `DRILLS` defines id, display labels, bounded clock seconds, goal, start gap, scoring unit, and description (in code, not editable project data yet).
- `DrillSession(id)` observes actual fixed-step game events and authoritative position, stores score/streak/errors, consumes each tick once and returns a stable result on `finish()`. `view(sim)` contains current goal/progress/cue and optional two-dimensional world marker.
- `drillInput(session, sim)` provides a practice-partner control frame; the existing MMA sim remains the single gameplay executor.
- `normaliseCamp` / `recordDrill` operate on a versioned v1 progress object containing bounded XP, per-id personal bests/completed counts and last result; the existing `mma` game-save record owns persistence. No training award goes through wallet/purse.
- `mma.training {drill}` selects one of the three built-in circuits only while ready or finished; omit drill to return to a normal bout. `mma.camp` reads progress. `mma.export` packages the real standalone game using Core's own player exporter (no editor in the downloaded HTML, and no embedded personal save).

The town leg continues using ordinary Core scene entities and Play, but this specialized sporting module is NOT yet buildable/fully editable from Blank. The next creator adapter should validate authored sport drill definitions, expose named marker references and launch actions in Blank, preserve current host behavior, and round trip through project, preview, export and save. Avoid a parallel fighter simulation or a duplicate custom save format.
