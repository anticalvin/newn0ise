# Contact haze / tire surface witness — shared Core capability

The reference goal is readable contact between a moving vehicle and its environment rather than a fixed visual shell. The old Core `DriveFx` emitted skid points, but ordinary wheel contact over dry sand did not generate a grounded wake; MZANZI used a separate wide dust emitter and climate spray pool. This slice unifies these as a bounded renderer driven by actual contact samples, without changing either driving controller or applying a global shader/post-processing change.

## Shared implementation
- `src/core/wheelwake.js`: fixed particle and mark rings, per-wheel surface/speed/slip/load/wet emissions, deterministic jitter, perspective-correct irregular noise cloud with feathered edges, directionally stretched water droplets, grounded tread/pair traces with normal-aware geometry, camera-depth ordering and origin rebase. Dry rolling asphalt cannot produce dust; wet surfaces produce spray rather than dust; airborne wheels don't create effects. Trails reset continuity after teleport; mark lifetime and resources are bounded. No new textures need downloading.
- Core `DriveFx`: actual Rapier wheel contact, chassis orientation and suspension compression ground the effects in Blank/drive bench and other Core worlds, including real granular terrain where available (suppresses decorative duplicate terrain marks). Existing audio/HUD odometer preserved.
- Shared streamed `Dust`: actual vehicle wheel rest transforms or physics fallback and terrain sampling, surface classification, six nearby actor budget; `Dust.raise()` remains unchanged for compatibility. Removes duplicated climate spray emission.
- Green Distance `ForestDrive`: same streamed adapter, rebase-safe after scenery/vehicle update and camera positioning, independent of ForestArt asset changes.

## Renderer evidence
Native WebGL browser using actual source `CoreCar` Rapier chassis, `DriveFx`, existing Blank `levelSurface`, and actual streamed `Car`/`Dust` in the same authored test field. Software GPU, not physical iPhone or full live host screenshot. Same pose/camera comparisons: `previews/core-sand-before.jpg` (new effect disabled; measured zero skid, so the old rolling dry-sand effect contained no wake) / `core-sand-after.jpg`; `core-wet-after.jpg`; `stream-before.jpg` (exact f25c5f3 legacy Dust module) / `stream-after.jpg`. Images inspected visually: soft irregular trailing cloud, paired grounded tracks and wet contact spray; old streamed dust has broader billboard-like brown haze. This does not claim reference-photo or AAA fidelity.

| Scenario | distance Z, m | final speed m/s | emissions | active particle / mark capacity |
|---|---:|---:|---|---|
| Core dry sand | 96.87 | 21.97 | 522 dust, 0 spray | 261/360, 1000/1000 |
| Core wet practice surface | 63.35 | 14.96 | 0 dust, 245 spray | 48/360, 607/1000 |
| Streamed gravel | 80.12 | 16.39 | 352 dust, 0 spray | 167/420, 1200/1200 |

Both Core runs had four grounded wheels. Rebase and discontinuity tested directly; drive physics, surface classification and resource saturation unit-tested. Existing dust compatibility plus vehicle ride (3), tilt (4), walls (3) checks pass. `tools/wheelwake-test.mjs` runs four focused tests. `tools/wheelwake-browser.mjs` reproduces the witness; the optional old `dust-baseline.js` exists only in local scratch and should not ship. Without it, the harness captures a disabled-wake ablation instead.

## Boundary
This adds visible contact effects and surface traces, not physical terrain displacement, puddle simulation, refracted/planar reflection, water caustics or real tire wear. Existing physics and base materials are untouched. Forest wetness intentionally remains current authored mist value (.12); before enhancement, separate planet/forest art and actual GPU/mobile checks still matter. Whole-repo combined build and deployment remain parent integration gates.
