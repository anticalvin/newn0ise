# Core city performance

Measured with `node tools/city-bench.mjs` (seeded 5x5 cities, seeds 7, 11 and 23; a fixed camera path at street level and from a rooftop with pedestrians and traffic running; 1280x720 at the pixel ratio the game picks).
Hardware: Apple M2 (10-core GPU) through headless Chrome 158 on ANGLE/Metal (real GPU, not software GL). Raw JSON: `docs/bench/city-before.json`, `docs/bench/city-after.json` (one of three runs each).

## Before / after

"Before" is main plus the city correctness PR (the tree this work started from); "after" adds the changes below. Median of 3 alternating runs per cell, 8 s per view.
**The machine was busy with other sessions' browsers during these runs (load average about 77 on 10 cores), so absolute numbers are pessimistic and noisy; before and after saw the same conditions.**

| seed / view | p50 ms | p95 ms | p99 ms | max ms | draw calls | frames over 50 ms |
| --- | --- | --- | --- | --- | --- | --- |
| 7 street | 21.2 -> 12.9 | 36.2 -> 23.8 | 71.0 -> 33.5 | 451.8 -> 40.1 | 1220 -> 1007 | 6 -> 0 |
| 7 rooftop | 26.9 -> 14.5 | 43.7 -> 30.0 | 49.7 -> 34.4 | 58.9 -> 41.7 | 2157 -> 1778 | 2 -> 0 |
| 11 street | 21.6 -> 14.8 | 39.4 -> 32.9 | 64.4 -> 36.0 | 297.8 -> 40.0 | 882 -> 801 | 9 -> 0 |
| 11 rooftop | 29.0 -> 16.7 | 39.0 -> 34.7 | 52.1 -> 37.1 | 54.6 -> 49.0 | 1208 -> 1064 | 7 -> 0 |
| 23 street | 39.5 -> 21.8 | 60.1 -> 39.0 | 81.9 -> 50.0 | 327.9 -> 54.3 | 1072 -> 951 | 33 -> 3 |
| 23 rooftop | 37.5 -> 16.4 | 52.7 -> 40.1 | 58.4 -> 52.1 | 63.3 -> 56.4 | 1679 -> 1141 | 19 -> 4 |

In a quieter window (load average about 4 to 7, single runs, not repeated) seed 7 street read p50 4.2 ms / p99 13.8 ms / max 39.5 ms after, against p50 14.3 / p99 35.7 / max 371.9 before. Treat that as indicative only.

## What was wrong, and what changed

Found by profiling (`tools/city-perf.mjs --cpu`, a per-frame wrapper around `Object3D.updateMatrixWorld`, and a render-time probe that logged programs compiled per hitch):

1. **Matrix walk (26 % of CPU self time).** three r187 visits every node each frame; `matrixWorldAutoUpdate = false` only skips the multiply for that node, so the city's "frozen" buildings, far cars and hidden people were still walked (about 25 000 nodes, 12 000 of them under `entities`). `src/core/subtreeskip.js` cuts a subtree out of the walk (the root keeps its own matrix, descendants are refreshed once on thaw). Used for the batched city chunks, every district entity, far cars, far people and the editor placeholders. `updateMatrixWorld` calls counted over 2 s (one street view, about 20 fps while measuring) fell from about 1.5 M to 0.27 M, and the matrix functions from 26 % to 8 % of CPU self time.
2. **Shader-compile hitches of 100-250 ms.** Every time a street lamp light switched on or off, the number of visible lights changed and three recompiled every material. `lightpool.js` now keeps its 6 point and 2 spot lights visible at intensity 0 (and drops an idle spot's shadow map), and `CityCull.gather` compiles all programs once while the city starts. Frames over 60 ms in a 12 s walk: 3-5 before, 0 after.
3. **People: 20 meshes, 6 materials each (40 draw calls with the shadow pass).** People beyond 30 m now draw as a three-part silhouette (legs, jacket, head) tinted with their own clothes: three instanced draw calls for everybody up to 90 m (`city/farpeople.js`). The full character stays within 30 m (hysteresis 4 m).
4. Detailed car model distance 36 m -> 30 m.

Not changed: physics (about 1.6 ms of step time per frame with 31 of 318 dynamic bodies awake), generation (planner 5 ms, `biome.build` 0.7 s once).

## Regression budget

`npm run test:city-perf` (seeds 7 and 23, 4 s per view) fails when draw calls, triangles, geometries, textures or heap exceed `tools/fixtures/city-perf-budget.json`. Frame-time limits in the same file are checked only with `--frames` on a real GPU, because they depend on what else the machine is doing. A software-GL run (`--gpu=sw`) is labelled as such in its JSON and never checked against frame times.

## Cost of the CC0 assets (PR assets on top of the perf work)

Measured on the same Apple M2 / Metal, 8 s seeded walk, perf-only build against the assets build, alternating, machine load 3 to 20 (not idle, so treat as indicative):

| view | draw calls p50 | frame p50 ms | frame p95 ms | frame p99 ms |
| --- | --- | --- | --- | --- |
| seed 7 street, perf | about 1010 | 5.8 to 11 (bimodal across runs) | 13.5 to 15.6 | 18 to 23 |
| seed 7 street, assets | about 1145 | 10.2 to 10.9 | 14.0 to 16.1 | 18 to 30 |
| 6 views, 3 runs, medians | +5 to +14 % | within noise except seed 7 street | within about 2 ms | within about 6 ms |

The extra draw calls come from the instanced model parts (the hydrant alone is ten materials) and the interior furniture. The terrain detail shader was switched off in the page and made no measurable difference to frame time, so the PBR texture cost is in the noise at this resolution. The structural budget was raised to 1.4 M triangles and 76 textures for the models.
