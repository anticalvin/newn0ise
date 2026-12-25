# SOMA Flow acceptance contract / proof before merge

## How to use
Run `node soma-flow-probe.mjs /path/to/newn0ise > baseline.json` against the exact baseline and repeat candidate. The included baseline was executed on e7c034a with identical Walker bytes in #425. This small diagnostic directly imports real Walker and exercises flat-ground/forced mantle and pre-landing edge behavior. It does not render, discover obstacles, poll hardware, test collisions or simulate the actual user. A substantial rewrite may change the API: preserve equivalent fixtures through an explicit adapter, not by editing old results. Automatic sprint tests must use true new user input behavior, not merely pass run=true in the probe. Verify actual input path in browser. Use same 30, 60, 120 Hz timestamps. Preserve seeded replay and archive raw traces.

## Baseline findings (verified in synthetic fixtures)
| Hz | full input w/o run | held run | low hurdle exit/approach | high mantle exit/approach | prelanding pulse rebound |
|---:|---:|---:|---:|---:|---|
| 30 | 1.9 m/s | 6.7 m/s | 0.95 | 0.2388 | no |
| 60 | 1.9 m/s | 6.7 m/s | 0.95 | 0.2388 | no |
| 120 | 1.9 m/s | 6.7 m/s | 0.95 | 0.2388 | no |

The lower speed during elevated climbs can be appropriate. What is unacceptable is unintended lockout, artificial glide, position pop, or no controllable continuation. The old low hurdle already exits with good retained velocity: don't regress it. Baseline is not a target for changing pace blindly.

## Matrix / release gate
| Case | Evidence and expected behavior |
|---|---|
| A01 normal jog/full-stick sprint | Measure input→first move and speed curve; first valid intent by next simulation step; reach tuned sprint without modifier; avoid threshold flicker. |
| A02 25%, 50%, 100% stick plus keyboard | Distinct precise walk, jog and committed sprint; no diagonal faster than straight; hold/toggle/auto preferences work. |
| A03 release/reverse/90° corner | No slide-on or yaw snap unless intended; grounded planted pivot; stopping distance/final path within 10% across 30/60/120 Hz. |
| A04 consecutive 0.15–0.38m kerbs | No hitch, jumping pose or velocity spike where valid walking floor exists; sloped/uneven steps and sidewalk. |
| A05 0.50–0.75m clean narrow hurdles | Five consecutive obstacles; each valid exit retains at least 80% approach speed; no double-trigger, no invisible wall, no silent velocity reset. |
| A06 0.9–1.15m vault | Distinct hand-supported move, safe clearance; body matches trajectory and lands facing intended movement. |
| A07 1.4–1.75m deliberate mantle | Reach/grip/pull/plant/push pose; hands remain on ledge during contact; robust on varied dimensions. At completion next valid input is available within 1 simulation step. |
| A08 jump early, jump slightly late | Input queue/coyote tuned from shared profile, initially ~100–150ms; buffered jump fires exactly once on landing within window, not when expired. |
| A09 invalid target | Wall with blocked destination, low ceiling, thin unstable prop, steep face, unsupported drop, unloaded surface: safe reject or fall, no through-world snap. |
| A10 traversal recovery | Moving or deleted target and interrupted action; safe recovery, no locked input; report rejection reason. |
| A11 vehicle transition | Approach, enter, drive, brake, exit, immediately walk/run; correct seat/door pose, no teleport/launch or stale steering. |
| A12 city driving | Low-speed slalom, 90° junctions, motorway lane changes, slope/ramp, wet/gravel, different car classes. Compare steering onset, brake/reverse, slip and trajectory against baseline; no new collision tunneling. |
| A13 streaming | Helen Suzman Boulevard/Cape CBD and N2 terrain boundary, with stream lag deliberately injected in scratch; no terrain/road/collider mismatch, no unjustified speed cliff; recover if unavailable. |
| A14 game combat | Move into/out of stance, dodge, interrupted recovery, return to run. One input event per action; no accidental lunge through obstacles; retain gym and other gameplay. |
| A15 context/device | Keyboard and DualSense Cross jump, existing interaction/vehicle buttons, touchpad Edit, menus, text focus, disconnect/reconnect, map, radio and seated TV. No stale action on close; prompts correctly switch. Distinguish mocked and physical. |
| A16 preserve world | Existing travel, store interiors, wardrobe, TV, garage/vehicle customization, parcel/road collisions, trains, boats/swimming, save/reload, known streets and story progress; do not modify saved projects for testing. |
| A17 character rig | Both protagonist types / current supported imported rigs; hand/foot contacts fit scale, no limbs stretched unrealistically; gate unsupported rigs safely. |
| A18 rendering/perf | Matched capture at 60fps target on same physical device and synthetic 30/60/120 loop. No added major hitch or frame regression; report p50/p95/p99 and longest stall, hardware, graphics preset and exact commit. |

## Instrumentation suggestion
Capture one per tick: monotonic sim time, input event ID + timestamp, device, intent vector and held/edge action, state and state owner, accepted/rejected action reason, position/velocity (actual + desired), ground normal and height, obstacle clearance, hand/foot contact target error, pose phase, camera yaw/pitch/target, tile readiness, frame time. Export bounded JSON/CSV in debug only. Every step and state transition must be traceable against a replay, no personally sensitive data. Record matched before/after clips and slow-motion clips around the actual contact points.

Use existing `tools/core-smoke-moves.mjs`, `tools/soma-walk-test.mjs`, `tools/core-smoke-character.mjs`, `tools/core-smoke-world.mjs`, current movement/vehicle/world suites, `npm run test:release-focused`, `npm run check:cycles`, `npm run check:projects`, `npm run check:bundles` and all required CI from the latest repo. Inspect npm scripts because the project evolves. Run full applicable tests on the final candidate, not only isolated pure fixtures.

**Stop gate:** no regressions, no existing feature removed without explicit owner direction, all required checks green, actual matched gameplay evidence. Any unresolved regression is a blocker, not a reason to lower the acceptance bar. Numerical targets are design starting points; if changed, explain evidence. Never substitute passing unit tests for visual, device and continuous play verification.

### A19 — traffic queue non-overlap (additional Dec 25 player report)
When a car stops, following cars sometimes merge through it or through each other. No vehicle should overlap another at a jam, light, junction, lane merge or tile/LOD transition. Verify physical longitudinal spacing, stopped lead, restart, several vehicle classes, and rollback/reload into a jam; clear collision and stable IDs. The older baseline predates #435; rerun against current implementation and preserve movement gains.
