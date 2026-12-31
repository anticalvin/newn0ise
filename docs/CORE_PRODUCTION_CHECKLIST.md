# Core / Blank — production capability checklist

**Living tracker.** Baseline main `3a03b6b` (#734, 2026-12-31). The goal is a professional browser-native game editor, not feature parity asserted against proprietary RAGE. Use the [master engineering contract](CORE_PROFESSIONAL_ENGINE_MASTER_BRIEF.md) for architecture and research, and the [capability ledger](CORE_CAPABILITY_LEDGER.md) for source-level detail. This file is the acceptance tracker for creators. Keep stable IDs. Do not check a box for a screenshot, runtime-only demo, partial import, source inspection, or a mock interface. A checked box covers only its stated narrow scope.

**States:** `[x]` verified for the named acceptance scope; `[ ]` incomplete. Annotate incomplete items with **foundation**, **authorable**, **candidate**, or **missing**, then name the real gap and how to test it. A running example alone is a foundation; a UI with no end-to-end proof is not verified. Record source/PR, tests, exact targets and remaining limitations. Verify browser/device claims independently. Do not infer full readiness from any total or fraction of checkboxes. The target is to author an independently playable neighborhood, then a MZANZI-scale experience from Blank without source edits.

## 01 Scene, components and creator UX
- [x] **SCN-01 — Basic editable scene:** place, edit, duplicate, select, undo/redo, save and reopen ordinary entities through existing editor. Evidence: `tools/core-creator-flow-browser.mjs`, `tools/core-xmb-navigation-browser.mjs`, prior Core publish checks. Does not qualify every entity as editable.
- [ ] **SCN-02 — Unified typed inspector:** attach, configure, inspect and remove every approved runtime component, with schema validation, stable IDs, meaningful errors and no dead buttons. Foundation: `components.js`, `schema.js`, `Core.exec`; test no-console workflow with 5 component families and lifecycle undo.
- [ ] **SCN-03 — Reusable prefabs:** nested variants, instance overrides, safe dependency changes and refactor/rename; test two worlds consuming one resource and portable export after changes.
- [ ] **SCN-04 — Professional workspace:** fast search/navigation, asset/content hierarchy, selection, multi-edit, keyboard shortcuts and contextual authoring, all visible and usable on supported laptop sizes. Test complete no-console workflow and keyboard accessibility.

## 02 World authoring and streaming
- [x] **WRD-01 — Authored local driving scene:** road, vehicle and reactive-sand editor starter/authoring workflows tested in earlier releases; exact verified scope is local scenes, not geospatial editing. Evidence: `tools/core-authored-driving-browser.mjs`, creator road smoke.
- [ ] **WRD-02 — General terrain/road tools:** editable splines, intersection/elevation/grade, painting, scattering and physical collider support; creator can extend a real neighborhood and reopen changes. Test road junction, hill, bridge and collision seams.
- [x] **WRD-02A — MZANZI curb/wall foundation (native mapped data):** shallow curb contact crosses ready tile seams; exact drawn curb edges queryable by stable IDs; original wall bays preserve nearest/far geometry and inferred doglegs/gates align only after ownership and clearance checks. See [curb streaming](improvements-and-polish/south-africa/MZANZI_CURB_STREAMING.md) and [mapped wall alignment](improvements-and-polish/south-africa/MZANZI_MAP_SCALE_WALL_ALIGNMENT.md). This is a verified map-level contract, not Blank world authoring or a verified skateboard session; shared skate adapter remains open.
- [ ] **WRD-03 — Streamed-world authoring:** stable absolute feature/cell IDs, world provider, edit overlays, per-cell load state, bounded memory and independent collision readiness. Test seeded 10 km route then resume parked position, and a mapped city overlay saved/exported from editor.
- [ ] **WRD-04 — Place registry:** entrances, rooms, hours, activities, authored regional identity, nav and attribution; three distinct linked venue clusters with real interiors and no blocked doors. MZANZI already has mapped geography, not yet general authoring.

## 03 Character, SOMA, animation and camera
- [x] **CHR-01 — Human/Basic choice:** existing native Blank launcher supports both and saves actual character configuration; previous `N0_CREATOR_HUMAN=1` browser gate. Not a claim that every body or animation is compatible.
- [x] **CHR-02 — Authored movement and camera profile (local Basic):** existing SOMA/Actor/Rapier, editable presets and actual profile values; integrated native Chromium proved pace, jump, stop, first-person crouch, focus release, undo, project archive and reopen (`tools/core-movement-profile-browser.mjs`). Real Human builder rig native SOMA pace, jump/land and editable archive/reopen also verified on the movement candidate; Human first-person crouch and actual standalone/offline target remain separate scope pending, see PUB-02. No hardware FPS or controller claim.
- [ ] **CHR-03 — Animation editor:** retarget/import, pose/clip preview, blend graph, animation events, grounding/feet, seat and hand anchors; verify actual runtime transitions, save and export.
- [ ] **CHR-04 — Input and view:** context-aware bindings, remapping, accessibility hold/toggle, camera target/FOV/collision/ownership and correct device hints. Proven MZANZI trackpad setting #734 is a game-specific improvement; build shared creator-owned input map. Test keyboard, trackpad, touch and controller, including blur/modal.

## 04 Gameplay and simulation composition
- [ ] **GAM-01 — Interactions:** creator-defined doors, seats, carry/drop, pickup and containers over existing shared kernels; prove reusable prefab connections and saved state, not just demo-specific behavior.
- [ ] **GAM-02 — Physics:** author colliders, masses, triggers, constraints, surface contacts and collision layers; test stacked objects, vehicle contact, stable triggers, reset/reopen and debug visualization.
- [ ] **GAM-03 — Game logic:** generic typed events, conditions, actions, finite state, inventory and progression; UI authoring over actual validated interpreter; predictable timing, visible feedback and errors. Test interactive sample in exported player. Keep fictional game actions generic; do not introduce real weapon mechanics.
- [ ] **GAM-04 — Vehicles:** editable rig, seats/doors/wheels/storage, input and suspension profiles, contact materials; prove new compatible model can be authored and driven without custom game code, using existing native subsystem.

## 05 Missions and quests
- [x] **MIS-01 — Authored checkpoint save/resume:** #733 actual Blank timed mission, once-only event and timer survive file import in fresh browser, reject corrupt data, no duplicate grant. Scope: existing authored Core rules, not specialized MZANZI Life state. See `CORE_MISSION_CHECKPOINTS.md`.
- [x] **MIS-02 — Portable authored checkpoint file (local authoring):** `.n0mission` v1 maps actual named triggers, explicit ambiguous/missing diagnostics, duplicate reuse/undo and real Play from a fresh project. Integrated native Chromium passed source download, destination keyboard completion, Stop, fresh project reopen and exported player payload parity (`tools/core-mission-asset-browser.mjs`). Scope: canonical checkpoints only; actual standalone run with imported mission and arbitrary rules remain open under PUB-02/MIS-03.
- [ ] **MIS-03 — Visual game event/mission graph:** author conditions, variables, branches, objective state, timer, fail/retry, reset and checkpoints using existing runtime without source edits. Verify editable graph execution and portable serialized semantics, plus trace.
- [ ] **MIS-04 — Game continuity:** bridge specialized MZANZI Life/NPC progress to versioned persistence; reproduce active quest at step 2/timer then restore, crash recovery, reward once. #734 welcome phase persistence is narrow; existing main quest state defect remains open.

## 06 Directed scenes and cinematic authoring
- [ ] **CIN-01 — Timeline resource:** editable camera tracks, shot cuts, lens/focus, actor binding, dialogue captions/audio, animation and event markers over `direction.*` and `sequence.js`. Existing Direct tools are foundation. Test timeline save/reopen and portable playback.
- [ ] **CIN-02 — Camera handoff:** skip, cancel, interruption, input release, authoring state restoration, collision-aware framing; #734's two optional lobby welcome sequences are narrow proven source/geometry, not a generic streamed-world sequence editor. Test actual game path in each supported host.
- [ ] **CIN-03 — Real directed mission:** author an original scene with conversation, playable objective, checkpoint, return to input and optional skip entirely in Blank. No source-coded demo, no invisible teleport or static mock; use actual actor and venue anchors.

## 07 NPCs, navigation and world simulation
- [ ] **AI-01 — Navigation tools:** author and inspect navigation bounds, links, obstacles and paths, reliable rerouting and streaming. Existing navmesh and road graph are foundation; test indoor/outdoor route and road barriers.
- [ ] **AI-02 — Composable behavior:** author NPC schedules, goals, activity/relationship states and dialogue; inspect live behavior transitions and retry. Test 10 named NPCs and cheap ambient crowd without duplicating game code.
- [ ] **AI-03 — Durable important actors:** named actor identity, location, occupation, schedule, relationships and ownership persist across region unload and reload. Existing MZANZI Sim drops important portions; verify a two-region day-cycle and reopen with stable identity.
- [ ] **AI-04 — World events:** original regional daily/seasonal activity, social and fictional faction state, bounded simulation interest; test snapshots, cancellation and deterministic replay, with player consent/private state boundaries.

## 08 Renderer, lighting, materials and detail
- [x] **RND-01 — Shared calibrated material/light capabilities:** photographic-light releases proved actual Core/MZANZI/Neural-Net renderer paths with matched captures; no full realtime ray tracing claim. Evidence: `docs/neural-net/second-reality/SHARED-PHOTOGRAPHIC-LIGHT.md`.
- [ ] **RND-02 — Authorable environment stack:** lighting, shadows, fog, localized atmosphere, reflections, sky/day-night, exposure/tone, shadow/debug views and quality presets; save/reopen and export identical authored appearance; matched camera and performance proof.
- [ ] **RND-03 — Material and asset validation:** texture maps, scale, roughness/normal/glazing, geometry, pivot, LOD, collision, license/source, performance budgets; actual imported/editor-runtime/export parity, errors before unsupported targets.
- [ ] **RND-04 — Scalable quality:** stable frame time, memory and tile budgets, shader/material cache, target device checks. Measure p50/p95 and long-run memory on named devices, not just screenshots.

## 09 Audio and soundscape
- [ ] **AUD-01 — Authorable audio:** spatial source, zones, volume/falloff, mixer groups, ambience/footsteps, cues/loops; test preview, play, pause, clear and no audio leak. Existing spatial sound and game-specific radio are foundation.
- [ ] **AUD-02 — Audio asset pipeline:** original or licensed assets with provenance, user-volume/mute/accessibility, codec/budget and portable exports; test offline and suspend/resume.
- [ ] **AUD-03 — Directed audio:** dialogue/captions, music cue, scene crossfade and runtime events integrated with timeline, not an isolated audio player. Verify skip/restoration and playback.

## 10 Debugger, profiler and quality gates
- [x] **DEV-01 — Local fixed-step Playtest controls:** real Blank Play→Pause→one 60Hz tick→Resume→Stop tested in integrated Chromium, including frozen mission timer/pose, keyboard isolation, repeated session and authored project save distinct from runtime checkpoint. `tools/core-blank-playtest-browser.mjs` and `tools/playtest-controls-test.mjs`. Unarmed first person has read-only inspection and Stop; no exact step claim for variable-rate or other hosts.
- [ ] **DEV-02 — Runtime inspection:** actionable entity/component/rule selection, event traces, watches, breakpoints and diagnostics. Candidate includes read-only telemetry, not full debugging suite. Test known invalid graph and export issue.
- [ ] **DEV-03 — Profiling:** timing, frame-rate and simulation/asset/stream/memory diagnostics and capture with real budgets. Native Human trace found empty Blank eagerly warms unrelated NPC templates (`bchars.want=10`, `BuilderChars.update`); profile and defer work until entities request them, preserving real Human and game NPC startup. Test 10 km streaming and repeated enter/exit/Play/Stop (no leaks); show hardware and profile. Existing telemetry is foundation.
- [ ] **DEV-04 — Testing:** project-authored test scenarios, deterministic fixture start, automated assertions, screenshot comparison and report UI. Existing CI is strong but creator-authored test cases need editor support. Test mission and resource round-trip in fresh isolated player.

## 11 Persistence and asset workflow
- [x] **PER-01 — Native editable project round-trip:** account-scoped local IndexedDB, project ZIP pack/open and resource archive tests; prior creator/offline workflows. Scope is local, not automatic cloud sync.
- [x] **PER-02 — Blender evaluated output:** #733 native Blender add-on produces verified GLB, 3D import/save/reopen preserves evaluated source. It is not arbitrary Python plug-ins running in a browser and does not preserve the original Blender modifier graph. See `BLENDER_BRIDGE.md`.
- [x] **PER-03 — Editable asset families:** #733 twelve independent model variants (tables, crates, windows), actual 3D picker/edit/reopen/export tests. Scope initial families, not all archived models.
- [ ] **PER-04 — Atomic versions and recovery:** full project/asset dependency transaction, save error and rollback, schema migration, revision history, autosave recovery, cross-device private projects. Test two independent accounts/devices, conflicts and quotas; explicitly distinguish local-only.
- [ ] **PER-05 — Resource graph:** content-addressed imports, dependency tracking, variants, missing/corrupt file failure and portable closure for approved components; ensure external/unsafe content never executes silently, no orphaned author data.

## 12 Packaging, multiplayer, release
- [x] **PUB-01 — Real standalone offline export:** existing `tools/core-lantern-relay-browser.mjs` verifies downloaded actual game, multi-scene travel, objective completion and offline execution; not every archetype is supported.
- [ ] **PUB-02 — Target compatibility:** authorable controller, mission, scene, interactive components and world data exported without silently degrading behavior. Candidate mission/profile export data must be tested in actual standalone; Neural-Net bridge remains limited. Explicit preflight and refusal until target supports each capability.
- [ ] **PUB-03 — Shared multiplayer:** local/test role, one or more clients, authoritative approved actions, reconnect, privacy, moderation, versioned world state and safe publishing; prove two accounts and hostile intent rejection. Existing private co-presence is not a networked editor guarantee.
- [ ] **PUB-04 — Deployment workflow:** preview, tested build artifacts, immutable revision, target/hardware checks, author-owned publish, rollback and verified live version. Existing repo deployments are operator workflow; creator publishing must be equally dependable.

## Cross-system milestone gates (never mark based on one demo)
- [ ] **MILESTONE A — Neighborhood:** creator uses Blank UI to build distinct terrain, road, real modeled venue, door, seat, NPC, Human player and a directed mission. Edit, Play, inspect, checkpoint, Stop, reopen in a clean profile, export standalone, play offline and verify same objective semantics. No source edits, no inaccessible tools.
- [ ] **MILESTONE B — Endless drive:** creator authors changing seeded road/biomes, physical car contacts, interactions at stops and persistent return. Actual 10 km drive, bounded memory/frame budget, exact parked restore, portable export and replay.
- [ ] **MILESTONE C — Shared arcade/world:** creator authors a stylized playable experience, two accounts join, score/state authority tested, reconnect, private preview, and explicitly approved publishing. Verify privacy and unsupported feature preflight.
- [ ] **MILESTONE D — MZANZI as editor-owned project:** progressively migrate proven venue/mission/actor/terrain providers and test an actual regional slice edited fully in Blank, not a separate replica. Preserve existing game and data; only claim successful migration after genuine editable save/reopen and same runtime play.

## PR evidence rule

In every relevant PR, list the stable checklist IDs addressed; report which code paths were reused; unit, native browser, exported-player and target evidence; known gaps; and add/modify the exact checkbox only when its scope is proven. If a feature regresses, uncheck it and record a repro. Keep historic verified scope separate from a specific new candidate. This is a living list, not a promise that RAGE or UE source, proprietary formats, desktop performance, or AAA production capacity have been reproduced.
