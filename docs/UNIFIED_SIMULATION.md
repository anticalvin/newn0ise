# Core Unified Simulation

This migration makes generated City and Proving ground playable integration scenes for shared Core systems. The starting point was `origin/main` at `704fda4`, which already included the seeded city generator, third-person chorded input, and the SOMA balance prototype.

## Play the changes

- `core.html?start=city&seed=7` opens the district used for the before-and-after comparison. From the forecourt, approach a car and use Core's existing interaction control. Bins, benches, and crates are real rigid bodies. Nearby pedestrians react to actual car contact. The paved forecourt connects to the existing city streets and storefronts.
- `core.html?start=proving` opens the production movement course with an accessible shop, staircase, ramps, moving platform, breakable glass, NPCs, and a drivable car. It uses ordinary project entities and the same runtime as other authored scenes.
- A pistol starts down by the dominant hand. Hold Aim to raise it and place the support hand. **X** or the touch **Swap** control changes the camera shoulder. Set the dominant hand with `view.shoulder`. The usual perspective switch preserves the current item and ammunition.
- `hud.configure` and `hud.state` configure the First Light gameplay widgets. See [Making a game in Core](GAMEDEV.md) for the project fields.

## Architecture changes

| Area | Working in this migration | Remaining |
| --- | --- | --- |
| Runtime | Core owns the page loop and selects registered scene presentation from the input stack. Core Play, First Light, Horde, MMA, and Voxel use the same bounded fixed-step clock implementation. City birds update from the Core loop. | First Light, Horde, MMA, and streamed South Africa retain specialized gameplay kernels or physics backends. There is no universal character, weapon, vehicle, and physics kernel across all routes yet. |
| Aiming | Shared Core third-person carry, walk, run, aiming, recoil, reload pose, and obstruction states. Two-bone arms reach the two grips. Shoulder framing mirrors and sweeps a sphere against level geometry. Existing first-person equipment state remains shared. | Reload is a procedural pose without magazine or finger constraints. Other templates still have their own camera and weapon presentation. |
| Character physics | Nearby Core actors can enter a 13-body SOMA fall after a strong vehicle hit. Joint constraints and a short pose-matching interval shape the fall. Ground, speed, and torso orientation inform recovery. The world caps concurrent SOMA falls at four. | Authored locomotion remains the standing controller. Sustained active balance, explicit hand bracing against surfaces, general combat ragdoll activation, and adaptive mantle contact IK remain incomplete. |
| Interactions | One Rapier contact queue supplies vehicle crashes, actor reactions, breakables, and material sounds. The chassis torque assist runs at solver cadence. Actor and breakable reactions consume one aggregate per pair per Core tick. Vehicle damage and weight transfer retain native contact cadence to preserve the existing crash response. | Low-speed nonvehicle prop reactions and combat prop damage still use their existing paths. Audio profiles cover selected impacts. Footsteps and tyre traction retain their current surface systems. |
| Assets and state | Generated street furniture uses material-specific mass, friction and restitution. Loose pieces save their final transforms. Individual imported GLBs can declare physics and a conservative classifier covers a few common loose objects. | Streamed Cape Town tiles and bulk map imports do not infer arbitrary building or furniture physics. Streaming, live ragdolls, joint state, and fracture debris are outside the dynamic transform snapshot. |
| HUD | First Light and Core City/Proving ground share gameplay widgets and styling. Core scene files save visibility, corner, scale, opacity, and touch overrides. Core's existing interaction and aiming controls remain in use. | Per-project widget availability depends on supplied gameplay state. A visual HUD editor, input remapping UI, and adoption by every template remain open. |
| Scalability | City pedestrians use distance tiers with hysteresis. Near ones have capsules and far ones keep identity and state without a collider. Parked cars have a lighter far-distance render model. Resting props can sleep. | Far City pedestrians pause physical movement rather than traversing a simplified network. Full streamed physical promotion, broader pooling, and physical-device budgets remain open. |

## Verification

Browser evidence uses the same seeded generated city at desktop and phone-sized viewports. The measurement harness records 75 rendered frame intervals and a separate telemetry snapshot. Chrome uses SwiftShader, so the timings describe this software-rendered workload and cannot be used as physical phone FPS.

Run the browser evidence collector with `N0_CITY_FRAMES=1 node tools/core-smoke.mjs --city-capture=tools/out/city-after`. It saves screenshots, frame samples, and gameplay frames for assembly into a clip.

Run `node tools/core-smoke.mjs unified:` for the real-scene acceptance checks. The group covers the carry pose, both hands, shoulder switching, perspective equipment persistence, moving-platform support, Rapier vehicle contact, SOMA recovery, displaced-prop save/load, Play teardown, and shared First Light HUD configuration.

| Viewport | Frame p50 before → after | Frame p95 before → after | Draw calls before → after | Rigid bodies before → after | Physics system ms before → after | JS heap MB before → after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280 × 720 | 933.3 → 699.9 ms | 3100.0 → 1466.5 ms | 3452 → 1936 | 47 → 103 | 2.26 → 2.48 | 78.1 → 81.9 |
| Phone viewport 390 × 844 | 300.0 → 700.0 ms | 983.3 → 1749.9 ms | 2359 → 1410 | 47 → 103 | 2.08 → 2.32 | 73.7 → 86.1 |

The updated city reported 25 active rigid bodies in both snapshots. The before capture did not record the active subset. These runs had other browser checks on the same host and measurable contention. Draw calls fell, the phone-sized frame timings worsened, and sustained phone FPS remains an open release gate. The timings cover the city simulation and rendering slice. The final camera initialization and HUD placement were checked separately in still captures.

### Regression results

- Generated City passed the carry, aiming, shoulder swap, equipment persistence, real vehicle collision, 13-body fall, recovery, displaced prop save/load, and repeated Play teardown checks.
- The production proving ground moving-platform check and First Light shared-widget check passed in Chrome.
- The upstream T-bone rollover gate, First Light browser gameplay, Voxel browser checks, Horde browser checks, and generated aim regressions passed in the tested groups.
- Streamed Cape Town opened, loaded tiles, and returned to the island. Escape now cancels the Edit prompt before the workspace can consume it.
- The existing FPS starter passed four gameplay checks. The First Light, MMA, and engine unit selection passed 21 tests. The standing SOMA prototype test, dependency-cycle check, and project registry check passed.

The complete repository-wide suite and physical-device profiles remain outstanding.

### Apple M2 hardware run

A separate paired run used Chrome's ANGLE Metal renderer on the Apple M2, 42 frames per viewport, with the same city seed. The 390 × 844 result is still an emulated viewport running on the Mac.

| Viewport | Frame p50 before → after | Frame p95 before → after | Draw calls before → after | Physics system ms before → after | JS heap MB before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280 × 720 | 33.3 → 16.7 ms | 50.0 → 16.8 ms | 3422 → 1911 | 2.43 → 5.55 | 99.6 → 107.7 |
| Phone viewport 390 × 844 | 16.7 → 16.7 ms | 33.2 → 16.7 ms | 2368 → 1404 | 2.32 → 4.85 | 174.3 → 149.3 |

The after snapshots had 103 total and 92 active rigid bodies. The baseline snapshots had 47 total bodies. This is a short render-throughput sample, not a sustained driving benchmark.

On macOS, use `node tools/core-smoke.mjs --city-gpu --city-capture=tools/out/city-gpu-after`. For the baseline, extract the upstream bundle with `git show 704fda4:assets/core.js > tools/out/baseline-core.js` and use `N0_CITY_BASELINE_BUNDLE=tools/out/baseline-core.js node tools/core-smoke.mjs --city-gpu --city-capture=tools/out/city-gpu-before`. Confirm the renderer in each JSON file before comparing.
