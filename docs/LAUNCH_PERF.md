# Home, room and launcher: load path and the Rust engine

What changed, what was measured, and what is **not** verified. Status words are literal: **Done**, **Beta**, **Not done**.

## What was there

| Piece | Code | Cost before |
|---|---|---|
| Home page (the "room") | `index.html` + `src/room/*` → `assets/room.js` (three.js, EffectComposer, GTAO, bloom; 900 KB, 251 KB gzip) | One blocking module: nothing was interactive until the whole room had been parsed, built and had compiled its shaders. The Enter button stayed disabled until then. Props (Poly Haven GLB + textures, ~7 MB cold) started downloading at load. |
| Launcher | `hub.html` (five doors, inline CSS/JS, `assets/gp.js`) and the desktop icons on the room's monitor (`src/room/crt.js`) | Light already (88 KB cold), but no prefetch: opening an app started from zero. |
| Service worker | `sw.js` | Pre-cached ~20 MB at install (Core alone is 5 MB). Every navigation went to the network (`no-cache`). Registered only from the hub and two apps. |
| Rust engine | `engine/` → `assets/engine/*.wasm` (CPU module + WebGPU module), used by Core only; `src/core/rsrender.js` (`?rs=render`) can draw a three.js scene with the Rust wgpu renderer | Room used none of it. |

## What changed

1. **Home paints from static HTML; the room is off the critical path.** `index.html` has a small inline boot module. The splash (title, Enter, Skip to the apps, Graphics, Sound) is live immediately. The room bundle is `modulepreload`ed when the page is idle (not on Save-Data / 2g / 3g) or the moment the visitor shows intent (hover, focus or touch on Enter), and *evaluated* when they press Enter or arrive by a deep link (`?room`, `?skip`). The Graphics and Sound buttons work before the room exists (they save to the same keys the room reads). A failed load shows a message and a retry, and the apps stay reachable. **Done.**
2. **Props load on Enter** (or after ~2.5 s idle on a good connection), not at page load. Visitors who skip to the apps never download them. **Done.**
3. **Launcher prefetch** (`ui/launch.js`, 3.6 KB, shared by home and hub): hover, focus or touch on an app link fetches that app's page and `modulepreload`s its own module scripts (found by reading the page, so hashes never go stale); Core also gets the engine `.wasm` once. On idle (not Save-Data) the app used last is prefetched fully and every app's page and CSS are prefetched. The monitor's desktop icons use the same function. **Done.**
4. **Service worker**: precache is the launcher shell only (home, hub, styles, helper, icon: ~70 KB). Files with a `?v=<hash>` URL, models and fonts are cache-first; home and hub are stale-while-revalidate; everything else is network-first with a conditional request. The engine `.wasm` and glue are network-first on purpose (they are not hashed yet, so a cached old `.wasm` must never meet new glue). Registered from `ui/launch.js`, so every launcher page has it. **Done.**
5. **Rust engine in the room** (`src/room/rust.js`, `engine/crates/n0-scene/src/ambient.rs`, `N0Ambient` in `n0-wasm`): **Done**
   - dust-mote drift runs in WASM (same motion as the JS loop, scaled by `dt` so it no longer speeds up or slows down with the frame rate; the JS loop stays as the fallback);
   - hit testing: the broad phase (ray against every interactive object's box, nearest first) runs in WASM, and three.js only does the exact triangle test on the few boxes that were hit; the JS test against everything stays as the fallback. `tools/room-check.mjs` compares both on a 234-point grid: **0 mismatches** (3 runs);
   - the engine loads by URL after first paint (8 to 170 ms on this machine), is not inside `room.js`, and a failure to load changes nothing visible.
6. **Rust wgpu renderer for the room: Beta, opt-in.** The splash shows a "Rust GPU (beta)" toggle only when a real WebGPU adapter is returned (`requestAdapter()`, with a timeout), or use `?gpu=1`; `?gpu=0` forbids it. It reuses Core's `RsRender` (three.js stays the scene graph; each frame's meshes, instances and lights are packed into three typed arrays and `N0Frame.render` draws them). Any failure (no adapter, module fails, a render error) falls back to the three.js path with a toast and the reason in `N0ISE_ROOM.rust()`. **Off by default** because the Rust renderer has no textures yet (posters, wall, CRT screen are flat colour), skips custom shader materials (sky dome; Rust draws its own sky) and glass, and has not been looked at on a real GPU. Screenshot: `docs/launch/room-after-gpu.png`.

## Numbers

Method: `tools/launch-bench.mjs` (headless Chrome over CDP, gzip local server, cold = cache disabled, warm = second reload). "Phone" is **an emulation on a desktop Mac**: 390×844 @3x, touch, CPU ×4 slowdown, 4 Mbps / 150 ms. The machine was heavily loaded (load average 10 to 60 during runs) and has no GPU in headless mode (software GL / SwiftShader), so the room's own init and frame times are far worse than on any real device and noisy. Read the *shape* (what blocks, how many bytes) rather than the absolute seconds. Raw data: `docs/launch/before.json`, `docs/launch/after.json` (before = `HEAD` of this branch's base served from a clean export; baseline of the first pass is `docs/launch/baseline.json`).

Home page, landing on `index.html` (what a visitor sees first):

| | Before (desktop) | After (desktop) | Before (phone emu) | After (phone emu) |
|---|---|---|---|---|
| Time until the Enter button works, cold | 102.6 s | 0.72 s | 77.4 s | 0.23 s |
| Same, warm | 64.4 s | 0.14 s | 40.8 s | 0.52 s |
| Main-thread script time at that point | 101.6 s | 6 ms | 74.7 s | 16 ms |
| First contentful paint, cold | not reached before the room finished | 0.18 s (warm) | 2.6 s | 0.14 s |
| Bytes on the wire at +1.5 s, cold | 7.5 MB (room 251 KB gz + props) | 69 KB | 1.3 MB | see note |
| JS heap at +3 s | 12.5 MB | 1.6 MB | 11.8 MB | 1.7 MB |

Note: after the first run the service worker (now registered on the home page) answers from cache, so later "cold" runs on the same Chrome profile show 0 wire bytes; the first cold run (desktop, 69 KB) is the honest cold number. The room bundle (251 KB gzip) is then fetched on idle or on intent, not at load.

Hub (launcher): unchanged by design (it was already light): first contentful paint 0.3 to 0.8 s before and after, 88 KB cold before, +3.6 KB (`launch.js`) after, p50 frame 16.7 ms both. Differences between the two sets are within the noise on this machine.

What the room costs **after you press Enter** is unchanged in kind: the same three.js scene is built and shaders compiled (room-check: 51 to 165 s under software GL on a loaded machine, tens of ms of real work on a GPU; not measured on a real GPU). The win is that the visitor, the apps and the hub are no longer behind it.

Bundle facts (gzip): `room.js` 251 KB (three.js is 723 KB of its 900 KB minified; the project's own room code is ~150 KB, so splitting it further would not change the critical path); engine CPU `.wasm` 129 KB (+14 KB for `N0Ambient`), GPU `.wasm` 195 KB, loaded only when the Rust renderer is chosen.

## Tests

- `npm run test:ui` now also runs `node --test tools/launcher-test.mjs` (8 tests: room not on the critical path, eager weight budget, deep links kept, every app still linked, prefetch hooks, service-worker precache budget and strategies, JS fallbacks kept, and the real WASM kernels loaded in Node: dust stays in bounds, picks are ordered, a ray pointing away hits nothing). `tools/ui-check.mjs` has two new pages, `home` and `hub`, at phone and desktop sizes with a budget in `tools/ui-budget.json`.
- `cargo test -p n0-scene ambient` (3 tests).
- `node tools/room-check.mjs [--phone] [--gpu]`: splash is ready before the room bundle is requested, Enter loads the room, Rust ambient comes up, Rust-assisted and plain hit testing agree, WebGPU state is reported.
- `tools/fixtures/gpu-probe.html`: the smallest start-up check of `N0Frame` (one mesh, one frame). Passes in headless Chrome with software WebGPU (14 draw calls recorded for the frame).

## Not done / not verified

- **Real phones and real GPUs were not tested.** Every browser run here is headless Chrome with software rendering. Frame times on device are unknown; the Rust renderer's speed advantage is unproven.
- **Rust wgpu room renderer** is Beta and off by default (no textures, no shader materials, no glass, photo snapshots read the hidden three canvas). It started and drew the room under software WebGPU (`room-after-gpu.png`).
- **KTX2/Basis and meshopt glTF: not done.** No encoder (`gltfpack`, `toktx`, `basisu`) is installed here, and the room's props are third-party Poly Haven files fetched at runtime, so there was nothing local to measure. The bytes that matter (props, ~7 MB) are now deferred and skippable instead. A packed binary prop set is the next step if they stay on the critical path of the Enter animation.
- **Room geometry and animation are still built in JS**, only dust and hit testing moved to WASM. Moving the world builder to the engine needs the Rust renderer to have textures first.
- **Engine `.wasm` is not content-hashed**, so it is network-first (a conditional request) rather than immutable. Hashing it needs the glue loaders (`rustcore.js`, `rust.js`) to take the hash.
- The room's backdrop behind the splash is now plain black (the old splash blurred the live room). Design change, noted.
- The Rust toolchain on this machine produced a different `.wasm` than the committed one (about 14 KB larger for the CPU module, with the new kernels) and `assets/core.js` was rebuilt because it bundles the glue. `node tools/core-smoke.mjs engine:` (all 12 tests) and `node tools/ui-check.mjs` (every app page at phone and desktop sizes, zero console errors) pass on it.

## Follow-up (PR: launcher in Rust)
- **Rust renderer textures (Beta, still off by default):** `N0Frame` gained a 16-layer 512x512 sRGB atlas (`tex_set`), per-mesh UVs (`mesh_set_uv`) and `kind = 2 + layer` instances; `RsRender` copies a material's `map` into a layer and re-copies on version change (`?rstex=0` disables). Posters and window blinds now show in `docs/launch/room-gpu-textured.png` (software WebGPU only). Approximated: no repeat/offset, no mips, no normal/roughness maps, no custom shaders or glass. Not yet default: needs a real-GPU look first.
- **New kernels** (`n0-scene::launcher`): prefetch routing (`N0Launcher`), cache class of a URL (mirrors `sw.js`), critically damped springs (`N0Springs`, hub door parallax), room animation (`N0RoomAnim`: lava lamp, blinds, drawer, keyboard). JS fallbacks kept everywhere.
- Checks run: `node tools/engine/lint.mjs` (fmt, clippy -D warnings, native and wasm32), `core-smoke engine:`, `ui-check` home/hub/core-start, `launcher-test` (10 tests). Bench numbers: `docs/launch/after2.json`.
- **Not done:** meshopt/KTX2 (no encoder installed; props are runtime third-party downloads; installing one needs your OK), room geometry building in Rust, SW cannot call wasm, so its rules stay in JS (kept in step by a test), icon springs on the room monitor.
