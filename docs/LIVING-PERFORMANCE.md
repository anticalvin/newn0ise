# Living world: performance on the benchmark route

Route (same every pass): shop, street encounter, gym, home, garage, radio drive, save and reopen, on the Cape Town block. Baseline = `main` at `f8b1caf` (before PR #129 and the world-services PR). After = the world-services branch.
Hardware: Apple M2 (MacBook), macOS, Node 22.17 for the kernel numbers, the Claude desktop app's built-in browser pane for the one display run. Target: 60 FPS desktop. Phone: **not measured** (no device; emulation would not be a phone number).

## 1. Simulation kernel (reproducible: `node tools/route-bench.mjs [root]`)

CPU cost of one fixed 1/60 s step with no rendering, 5 route runs after 2 warm-ups, milliseconds. Budget per frame is 16.7 ms.

| Phase | before p50 / p95 / p99 / max | after p50 / p95 / p99 / max |
|---|---|---|
| shop | 0.018 / 0.023 / 0.033 / 0.96 | 0.022 / 0.027 / 0.039 / 1.02 |
| street encounter | 0.018 / 0.022 / 0.027 / 0.60 | 0.022 / 0.029 / 0.040 / 0.13 |
| gym (activity played) | 0.019 / 0.023 / 0.026 / 0.62 | 0.022 / 0.027 / 0.035 / 0.80 |
| home | 0.018 / 0.022 / 0.026 / 0.09 | 0.022 / 0.026 / 0.030 / 0.15 |
| garage (customised) | 0.018 / 0.022 / 0.026 / 0.60 | 0.022 / 0.026 / 0.032 / 0.20 |
| radio drive | 0.019 / 0.022 / 0.027 / 1.27 | 0.022 / 0.026 / 0.030 / 0.19 |

* The living-world layer adds about **0.004 ms (4 microseconds) per step** at the median, roughly 0.03% of a 16.7 ms frame. Spikes: at most one step per route over 1 ms (the 1.0 ms shop max is a one-off JIT/GC blip; the baseline has the same kind: 0.96 and 1.27).
* Radio: polling the notes for everything audible costs about 0.11 ms per 600 polls (0.0002 ms each).
* Save: 1.8 KB before, 5.1 KB after (people memory, progression, garage, inbox, radio); save 0.13 ms, reopen 4.2 ms (3.8 ms before).

## 2. Display frame time (the built-in browser pane, 1024x768, device pixel ratio 1)

One valid run of the **after** build: 2,761 frames over about 46 s across all seven phases (including a real garage, gym press, encounter key press, drive with the W key held and a save and reopen):
60.0 FPS, p50 16.7 ms, p95 18.3 ms, p99 18.6 ms, max 18.7 ms, **0 frames over 33 ms, 0 over 50 ms**; every phase individually had the same figures. JS heap fell from 123 MB to 84 MB (garbage collection, no growth).

**Not obtained: the matching baseline display run.** After that first run the pane stopped being shown in the app window, and the browser throttled its animation frames to about 1.5 per second for both builds, so those runs are invalid and discarded (they are not evidence that either build is slow). So there is no like-for-like display comparison. Frame time is also pinned to the display refresh (60 Hz), so a vsync-capped 60 FPS run can only show "no frame was missed", not headroom. For headroom, rely on section 1: the added CPU is negligible, and rendering cost changed only by two small seat blocks and three wheel-meshes' scale per car, plus a per-car rim material.

Not measured: cold vs warm load time, memory under stress, a 120 s soak. Re-run on a displayed pane with the script in this PR's description before treating the display numbers as more than a single sample.
