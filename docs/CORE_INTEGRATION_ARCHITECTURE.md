# N0ISE CORE — integration architecture and production crosswalk
Baseline main 234d006b (Jan 1, 2027). Companion to the [master brief](CORE_PROFESSIONAL_ENGINE_MASTER_BRIEF.md), [production checklist](CORE_PRODUCTION_CHECKLIST.md), and [resource model](CORE_RESOURCE_MODEL.md). This is a proposed integration contract, not a claim of RAGE internals or AAA parity. Keep the existing games and their working systems; extend their authoring paths, do not rebuild them.

## One authoring model, multiple runtimes

```text
Nodes (cross-tool lineage) ── Studio / 3D / Blender / Film
                 │ native documents + evaluated artifacts
                 ▼
Core resource registry: GUID · ref · revision · hash · dependencies
                 │
Core Pipelines: validated recipes, explicit build plans, preview/apply
                 │ typed versioned resources
Blank: scene · content · inspector · graphs · timeline · Playtest
                 │ Core.exec transaction/undo boundary
Core Runtime: session · input · rules · physics · contact · presentation
    World       SOMA        Simulation      Story       Render
    terrain     character   NPC/vehicle     missions    materials
    roads       animation   navigation      dialogue    atmosphere
    streaming   contact     schedules       sequences   lights
                 │
      adapters: Blank · MZANZI · Neural-Net · Room
                 │
      validated preview → offline player / hosted target
```

Names are logical ownership, not proposed module renames. Reuse working kernels and introduce narrow versioned adapters only when a verified capability needs them. Distinguish authored state, evaluated artifacts, live state, cache and publishing output. Preview does not mutate the saved world until explicit undoable Apply/Keep. Legacy games retain defaults. No separate scene/mission interpreter.

## Evidence crosswalk

Rockstar's public [animation tools role](https://www.rockstargames.com/br/careers/openings/position/7618407003) describes exporters, asset processing, UI tools and CI; its [mission writing role](https://www.rockstargames.com/careers/openings/position/8235603003) shows that mission design, writing and motion capture are coordinated disciplines. A [2013 technical interview](https://mcvuk.com/development-news/inside-rockstar-north-part-3-the-tech/) describes nearby world, mission assets and AI navigation loading together. These establish principles, not internal file formats. No leaked materials used. Unreal's documented implementations below are transferable patterns, not required dependencies.

| Area | Public reference | Existing system | Required editor proof / checklist |
|---|---|---|---|
| Asset pipeline | [Asset Management](https://dev.epicgames.com/documentation/unreal-engine/asset-management-in-unreal-engine) | Core resource GUIDs, pack/export, Studio/3D | PER-04/05/RND-03: import, validate, prefab, inspect dependencies, preview revision, apply and export with exact inputs. |
| World | [World Partition](https://dev.epicgames.com/documentation/unreal-engine/world-partition-in-unreal-engine), [Data Layers](https://dev.epicgames.com/documentation/unreal-engine/world-partition-data-layers-in-unreal-engine), [PCG](https://dev.epicgames.com/documentation/unreal-engine/using-pcg-with-world-partition-in-unreal-engine) | mapped MZANZI, terrainservice, road-stream, curbs | WRD-02/03/04: author hill, junction, bridge and venue over provider layer; stable feature IDs, separate visual/collision/nav readiness across streamed boundaries, saved overrides. |
| SOMA | [Animation Rewind Debugger](https://dev.epicgames.com/documentation/unreal-engine/animation-rewind-debugger-in-unreal-engine), [Enhanced Input](https://dev.epicgames.com/documentation/unreal-engine/enhanced-input-in-unreal-engine) | SOMA, Actor/Rapier, editable movement profiles, Human/Basic | CHR-02/03/04: same authored profile used in Blank and supported game adapters; time-stamped input/contact/animation tracing, gait/blend/retarget, stance/jump/focus/ownership. |
| Simulation | [Gameplay Framework](https://dev.epicgames.com/documentation/unreal-engine/gameplay-framework-in-unreal-engine), [Gameplay Abilities](https://dev.epicgames.com/documentation/unreal-engine/gameplay-ability-system-for-unreal-engine) | entity/components, rules, vehicles/NPC providers | GAM-01–04/AI-01–04: author ordinary prop, door, seat, passenger vehicle and scheduled NPC with lifecycle, stream-out and restore tests. |
| Story | [Sequencer](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-sequencer-movie-tool-overview), [Shots and Takes](https://dev.epicgames.com/documentation/unreal-engine/sequences-shots-and-takes-in-unreal-engine) | #742 Story UI, rules, sequence, .n0mission | MIS-03/04/CIN-01–03: portable authored mission with actor bindings, camera handoff, conversation, skip/retry, exact progress and no duplicate grants. |
| Rendering | [Performance Profiling](https://dev.epicgames.com/documentation/unreal-engine/introduction-to-performance-profiling-and-configuration-in-unreal-engine) | shared photographic renderer, #745 looks, #746 FSR/shader prewarm | RND-02–04: asset material/LOD/light parity, no texture loss, frame and memory budgets on named hardware, preserve regional looks. |
| Editor | [Play/Simulate](https://dev.epicgames.com/documentation/unreal-engine/ineditor-testing-play-and-simulate-in-unreal-engine), [Gameplay Debugger](https://dev.epicgames.com/documentation/unreal-engine/using-the-gameplay-debugger-in-unreal-engine), [Unreal Insights](https://dev.epicgames.com/documentation/unreal-engine/unreal-insights-in-unreal-engine) | Core.exec, Content, #744 editing tools, fixed-step Playtest | SCN-02–04/DEV-02–04: schema inspector, event trace, live watches, performance history, fixtures, pointer/touch/keyboard proof. |
| Build | [Automation Test Framework](https://dev.epicgames.com/documentation/unreal-engine/automation-test-framework-in-unreal-engine) | real offline Lantern Relay, local project registry | PUB-02–04: target-aware build report, exported gameplay and movement, private cloud revisions, validated multiplayer authority and reconnect. |

## Shared graph experience, distinct execution domains

Use a common visual language, typed ports, stable resource IDs, undo, error
reporting and navigation. Do not use one universal runtime for all graphs.

- **Build DAG:** deterministic asset transformations from pinned hashes and tool versions; outputs GLB, maps, collision/LOD data, prefabs and reports.
- **Studio/Materials:** image/signal dataflow with explicit frame feedback.
- **World:** bounded cell/seed generation with stable feature IDs, authored overlays, derived draw/collision/nav data.
- **SOMA:** movement/pose state, blend trees, contacts/events in fixed runtime order; one owner at each transition.
- **Story/gameplay:** typed events, conditions, actions and explicit bounded recurrence over existing interpreter; timeline resources, no arbitrary user code.
- **Nodes:** cross-tool lineage and exact native document reopening.

Current `src/nodeeditor.js` visualizes project handoffs, not a scheduler.
`studio-app/graph-model.js` provides typed connections, atomic edits and cycle
checks; [Studio Graph](studio-node-graph.md) has previews and GPU/CPU operators.
The [Nodes reopen audit](research/node-studio-reopen.md) identified native
document identity gaps. Never claim editable restore from preview-only blobs.

Proposed recipe contract: graph ID/version, node IDs/type/version, declared
ports/parameters, resource references and display-only layout. Build plan
records input hashes, tool version, limits, outputs and diagnostics. Cache
not authoritative; reject unresolved, stale or cyclic build before changing
project. Native Blender operations use the existing explicit bridge; arbitrary
Python add-ons don't run in the browser. Keep asset rights/provenance. Apply
successful outputs atomically; no hidden flattening or reimport loss.

### First slice, then real cooking

Content > select a resource > View pipeline shows actual inputs and consumers,
including variant model dependencies and missing links. Nodes navigate the
existing inspector; derived graph, not a separately saved document. It does
not compile meshes or prove target compatibility. Registry still has
incomplete multi-scene prefab/behavior coverage. New model-to-prefab-to-scene
and rename tests must pass before claiming this narrow slice.

Next exact recipe: import 3D model → validate bounds, material and rights →
evaluate GLB → author existing collider/LOD support → light component →
prefab → place. Revision changes identify impacted instances, preview,
apply as one undoable transaction, save/export/reopen and verify physical
light and collision in a fresh player. Add graph authoring only after this
recipe is genuinely functional; no placeholder nodes.

## Non-regressive milestones

1. Asset dependency closure and native cross-tool reopening; real build recipe.
2. SOMA profile parity across supported game modes, animation and contact trace;
   reuse vehicle/interaction providers, leave old controller paths until tested.
3. Shared world provider and editor overlay; map data/source attribution
   preserved, exact two-region save/restore, independently ready collision.
4. Entire original playable neighborhood authored in Blank: door, seat,
   NPC, mission, cinematics, checkpoint, save/reopen, offline export,
   without custom source-coded scene workaround.
5. Endlessly changing streamed route with real 10 km drive and bounded
   memory; target device budgets, separate networked/standalone proofs.

Every PR names existing source/kernel and behavior preserved, stable
checklist items, actual user entry point, save/reopen and output proof,
performance where relevant, and limitations. No full capability checkbox
based on a screenshot or one local demo. #746 measured 13.9→26.1 FPS on one
M2 drive, not 60 FPS; #747 still documented residual roadway defects.
The current [SOMA profile](CORE_MOVEMENT_AUTHORING.md) is verified principally
in local unarmed Blank; expanded hosts remain open.
