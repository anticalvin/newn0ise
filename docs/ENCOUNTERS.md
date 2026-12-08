# Encounters (First Light, the Cape Town block)

An encounter is authored data: where it happens, who is in it, when it can start, what is said, and every way it can end. One runtime plays them (`src/core/encounters.js`); nothing about a particular encounter is in code.

## Try it
```
node tools/build.mjs            # only if you changed src/
python3 -m http.server 8765     # then open:
http://localhost:8765/core.html?start=first-light
```
Enter world. The game starts at home in the evening (16:42). Walk or drive to Tide Market (east, about 60 m), or run `__fl.session.player.x=20` (console, `?fldebug`) to stand on the street at x 20, z 35.
1. **Street:** a courier stands outside the market. Press **F** (or tap Use), pick **1** or **2** (keys or taps). Redirect him or walk away.
2. **Shop:** go inside and talk to the shopkeeper at the counter. Her lines change with what you did. **Esc** closes a conversation.
3. **Edit:** Esc, Settings, **Encounter editor**. Pick an encounter, tap **Move here** (moves it to where you stand), change the trigger radius, time of day or weather, add an outcome (name, optional `fact=value`), Undo/Redo. **Why things happened** shows why each encounter is ready, blocked or running.
4. Pause, Settings, Save game; reload; Resume saved game. The outcome, the shopkeeper's memory and the one-shot rule are kept. Editor changes are stored separately and survive even without a save.

## Data
Authored set: `{format:'n0ise.encounters', version:1, seq, encounters:[...]}` (key `n0ise.encounters.first-light.v1`; defaults in `projects/templates/first-light/encounters.js`). Ids are stable and never reused (removed ids are retired). Beats, choices and outcomes have counter ids, so renaming never breaks a reference. Progress (`facts`, per-encounter count/outcome/last-end, clock, seed) lives only in the game save under `encounters`, never in the authored set. Older saves without it open with fresh progress; a save from a newer version is refused.

## Commands (editor and agent share them)
`encounter.list / get / validate / create / set / move / outcome.add / outcome.remove / remove / undo / redo / reset / export / import` (authoring, work with or without the game running) and `encounter.explain / state / start / choose / cancel / seed / progress.reset` (need the running world). Every edit is validated whole and is one undo step; a bad one changes nothing and says how to fix it. `{"cmd":"describe"}` lists them.
Example, no code: `encounter.outcome.add {id:"enc.delayed-delivery", label:"Gave a lift", set:{delivery:"lift"}, choice:{label:"I can drive you there."}}`.

## Runtime rules
- **Start:** `player` (a prompt appears inside the trigger radius, F starts it) or `ambient` (starts by itself; chosen by weighted random from the saved seed).
- **Conditions:** time window (wraps midnight), weather, on foot, mission state, fact tests. Each blocked reason is plain text.
- **Reservation and cap:** actors (existing people by id, or spawned ones) are reserved while it runs; one encounter at a time (`cap`).
- **Repeat:** `once` or `repeatable` with cooldown and max count. **Timeout** and **leave** (walking away, or driving off) either pick an authored outcome or just cancel: a cancel consumes nothing, so returning offers the same encounter, never a second copy.
- **Presence:** spawned actors exist only while the encounter is not finished, conditions allow it and the player is within 45 m. Outcomes can walk them to a point and remove them.

## Measured (PR 1, 2026-12-08)
MacBook (Apple M2, 8 GB), the Claude desktop app's built-in browser pane, 846x997, real GPU, vsync 60 Hz. Route: home spawn, street (courier present), street conversation open, shop counter, shop conversation open (5 to 8 s each).

| | home | street | shop |
|---|---|---|---|
| before (main) | 60 fps, worst frame 18.5 ms | 60 fps, 18.8 ms | 60 fps, 18.7 ms |
| after | 60 fps, 18.7 ms | 60 fps, 18.7 ms | 60 fps, 18.7 ms |

No frame over 33 ms in either run (vsync caps at 60, so only spikes are informative). The encounter step costs 0.00009 ms per 60 Hz step and 0.0009 ms per full evaluation pass (node 22 microbenchmark). Phone emulation was only a 375x812 viewport (layout check), not phone performance. The headless test browser uses software GL (2 to 6 fps) and says nothing about speed.

## Limits (honest)
- Gym, garage, radio, pool and home legs of the route do not exist yet (later PRs); this run covers shop, street encounter, save and reopen.
- The courier and shopkeeper are the simple procedural people; no gestures or voices. Dialogue is text.
- Mid-conversation saves reopen with the encounter idle (offered again), not resumed mid-line.
- Fact tests are edited through commands (`encounter.set when.facts`), not yet in the editor UI. Dialogue variants are editable; adding new beats is by command.
- Core's own entity scenes do not run encounters; they are First Light's runtime (the engine host is a small adapter in `projects/templates/first-light/encounters.js`).
- Step 0: the safe-saves session (`local_2fc9fa95`) has uncommitted work in `src/core/projects.js`, `mapimport.js`, `gamesave.js`, `projectstore.js`. This PR touches none of them. Encounter authored data and progress are stored under their own keys, independent of those fixes; the requested proofs (saving one scene keeps the others, a second map import keeps the first's assets) belong to that PR and are not claimed here.
