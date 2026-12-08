# MMA: one cage, two fighters, one round

An original MMA game built on Core as an engine benchmark. The game owns rules, content and tuning (`projects/templates/mma/`); Core owns the rig, camera helpers, audio mixer, input stack, scene loader and project package. Three slices, one PR each.

Run it: open `core.html?start=mma` (add `&touch` to force the phone controls, `&mmadebug` for `window.__mma`), or `n0.exec({cmd:'mma.start'})`.

## Slice 1: the responsive standing round (this slice)
| Control | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | W A S D | left stick / d-pad | floating stick, left half |
| Square: jab | U | Square | JAB |
| Triangle: cross | I | Triangle | CROSS |
| Cross: teep | J | Cross | TEEP |
| Circle: round kick | K | Circle | KICK |
| Modifier (variations) | Shift or L | R1 | MOD |
| Guard | Space or O | L1 | GUARD |
| Pause, rematch | Esc/P, R | Start, Cross on results | II, Rematch |

Modifier + Square/Triangle/Cross/Circle = hook, overhand, low kick, head kick. All keyboard and pad bindings are remappable (pause panel, or `{"cmd":"mma.bind","action":"SQ","key":"g"}`) and stored in `localStorage` (`n0.mma.bindings`).

### How it is built
- `sim.js`: pure fixed 60 Hz simulation (no DOM, no three). Fighters are state machines (idle, guard, attack with start-up/active/recovery, hit, guard-stun, stagger, ko). Contact is a swept sphere against the opponent's hurt circle, one hit per attack, hit-stop on contact. The cage is eight planes; positions are clamped every step, speeds are bounded, lunge and knock-back are velocities, never teleports. Stamina, round clock, KO or decision.
- `clock.js`: time-stamped input (`Controller`) and the fixed stepper. A press lands in the tick that contains its timestamp, so a recorded stream gives the same fight at any render rate. A press and release inside one tick still counts. The input buffer (`T.buffer`, default 0.14 s) remembers a press made shortly before a move can start.
- `data.js`: every move (start-up, active, duration, reach, damage, stamina, stun, push, lunge, which Core animation it plays), the tuning table and the AI levels. `mma.tune` edits them live (`T.buffer`, `moves.jab.dmg`).
- `game.js`: Core's `Character` rig plays the authored actions (`jab`, `cross`, `hook`, `front`, `round`, hit, block, down), with the clip time locked to the move's phase; a bounded lean spring is the stumble. Camera, HUD, sound and the three kinds of feedback live here.
- `camera.js`: cage-side camera, outside the fence, perpendicular to the line between the fighters, following it round with a damped, rate-limited angle; distance follows separation and aspect; panels and posts between the lens and the fight fade.
- Feedback: **miss** = air whoosh only and a grey tag; **guarded** = dull forearm thud, cold spark, small camera nudge, stamina drain; **clean** = bright slap (heavier for big hits), warm spark, flash, camera kick, 5-tick hit-stop. All through Core's shared `SynthAudio` mixer.
- `replayfile.js`: a round is seed + both fighters' input frames (run-length coded). `projects/mma/replay-round1.json` is the fixed benchmark replay (Hard vs Normal, seed 21, ends in a KO); the Watch replay button plays the last round through the same sim.

### Tests
```
node tools/mma-sim-test.mjs         # simulation proofs, no browser (27 checks)
node tools/core-smoke.mjs mma:      # real page: keys, remap, miss/guard/clean, cornered 12 s, replay, pause/rematch, live latency, 30/60/144/240 fps
node tools/mma-footage.mjs <label>  # matched stills (phone landscape + desktop) and frame/latency numbers -> docs/mma/slice1/
node tools/mma-baseline.mjs <label> # the older-project driving baseline (vehicle-yard route) -> docs/mma/baseline-<label>.json
```

### Honest limits (slice 1)
- Fighters use Core's block-figure `Character` rig (the arena and fighters are slice 2). Head kick and low kick reuse the round-kick clip; overhand reuses the cross clip at a slower pace.
- The measured latency is from the key event to the end of the render call that draws the swing. Display scan-out and the OS input path are not visible to JavaScript. Headless software GL (what these numbers come from) runs ~30 fps, so a press waits up to a whole slow frame; on a real GPU at 60 fps the same code path has one tick (16.7 ms) of quantisation plus the frame.
- Gamepad buttons are polled once per frame (browsers give pads no event timestamps), so pad presses are stamped with the poll time.
- Touch layout verified in an emulated phone viewport only; not tried on a physical phone or a real controller in this slice.
- Standing play only: no grappling, no knockdowns other than the KO, no online, one opponent.
- Settings (bindings) are local to the browser; the match result is not persisted yet (slice 3 uses Core's project/save package).

## Slice 3: drive-home loop and portable saves

Bout -> payout -> "Open the door" -> street (same character, same owned car) -> one authored encounter -> flat -> sleep -> next day, all on Core.

- **Rules** live in `projects/templates/mma/loop.js` (pure; `node --test tools/mma-loop-test.mjs`). `claimPayout` writes the claim before paying, so a bout pays exactly once across replays, rematch, reload and reopen.
- **Town** (`town.js`) is built only from Core entity commands (roads, hall, flat, car, spawn, doors). `townplay.js` runs it on Core's own Play and adds zones, fades, the `enc.stalled-van` encounter (Core's encounter `Runtime`), and persistence into Core's game save under key `mma`. The car's position is read from its physics body and mirrored into the save about once a second.
- **Portable**: `node tools/mma-portable.mjs` plays the loop in one browser, packs a `.n0project` with a save slot, and reopens it in a brand-new profile (result in `docs/mma/slice3/portable.json`). `node tools/core-smoke.mjs mmaloop:` runs the in-page tests.
- **Limits**: headless software GL only (a few fps, so long drives are shortened by placing the car; physics still runs); no physical phone or controller test; the encounter is one beat with two choices; the town is simple blocks.
