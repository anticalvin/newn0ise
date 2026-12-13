# Core streaming

Shared systems in `src/core/stream/` that every Core world plugs into, taken from how GTA III fitted Liberty City into 32 MB: only the neighbourhood around you exists in detail, far things are cheap stand-ins, a few model types stay resident, and the player is never allowed to outrun the loader.

| file | what it is | pure (node-tested) |
| --- | --- | --- |
| `grid.js` | sector grid, the moving window around several foci (camera, player, a point ahead of travel), hardware profiles (phone, laptop, desktop), caps | yes |
| `queue.js` | prioritised load queue with a per-frame millisecond budget; generator jobs are sliced across frames; unloads first; `BundleCache` for spatially packed fetches | yes |
| `pools.js` | `ModelSlots` (N resident model types with priorities, eviction and fallback), `InstancePool` (reuse, never allocate), `Arena` (equal slots in one typed array) | yes |
| `outrun.js` | outrun guard: drag when heading into unloaded ground, safe floor, void rescue | yes |
| `fade.js`, `fadeshader.js` | 4x4 ordered-dither fade: real model and impostor draw complementary pixels (no blending, no sorting) | maths yes |
| `proxy.js` | merges big structures into one low-poly, textureless impostor mesh per sector | no |
| `runtime.js` | `Streaming` (`app.streaming`): owns sectors, plans the window, runs the queue, fades, guards, reports | no |
| `overlay.js` | debug overlay (sector map, queue, memory, pools, rescues): `?debug=1`, `?stream_overlay=1` or `stream.overlay` | no |
| `testworld.js` | a synthetic 1.5 km streamed city (576 sectors, towers, bridges, cranes, cars, pedestrians) | no |
| `cityprovider.js` | the generated city as a streaming world: impostor skyline and faded chunks | no |

## How a world plugs in

A world is `{id, size, bounds?, ground(x,z), buildProxy?(sx,sz), *buildFull?(sx,sz,done), colliderFloor?, tick?}`; `app.streaming.attach(world)`. A sector's resource is `{obj, bytes?, dispose?, setFade?}`; the runtime adds `obj` to the scene when it is ready and, on unload, disposes geometries, materials and textures under it (mark shared ones `userData.shared`). Worlds without sectors call `attachGeneric()`, which still gives them void rescue and the overlay.

## Commands

`stream.status`, `stream.overlay {on}`, `stream.profile {name}`, `stream.testworld {eager?, extent?, profile?}`.

## Tests

`node --test tools/stream-test.mjs` (pure logic), `node tools/stream-bench.mjs --check` (browser: flies the test world, asserts no void falls, bounded counts, no leaks, pools reused). Numbers and the list of what is applied where: see the PR description and the section below.
