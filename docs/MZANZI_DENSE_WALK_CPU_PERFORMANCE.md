# Dense-city walking CPU audit
Baseline integrated local source 37e51e1580b37c5de0c1d3ea7884ce1312188c52 (tree b5a4b8e230a806e3e2d8b32bd536c356960a5e5e).

Native fixture walks at 1.4m/s beside the mapped Strand Street way 4263033 across a 13-tile Cape Town graph, production city population caps (4,344 actor records), real Sim update/contact/CPU-side render submission and a perspective camera. 18 nearby full-rig ownership placeholders exercise the existing render handoff; the actual physical Human solver and GPU rendering are not benchmarked. 900 measured frames after 300 warm-up frames.

The baseline CPU profile identifies Sim.update, Sim.render, advance/place, repeated edgeOf lookup, roadUnder and contact work as material CPU contributors (self-time profiling is approximate and includes warm-up). This checkpoint changes only:
- Current-route edge lookup is weakly cached for each actor, with live node membership checked before reuse. A streamed edge removal/replacement invalidates naturally; serializable actor state is unchanged.
- Cars' exact crossing/impact geometry and timing reject impossible pairs before expensive terrain/deck height queries. Same-level gate remains on every real crossing/impact outcome; no collision or law rule changes.
- Full-rig-owned pedestrians and already-exhausted proxy slots skip redundant proxy floor/pose preparation. Their owning rig, visibility, population, animation, shadows and real proxy outputs are not removed.

Same mapped replay counts: 3,909,600 actor-frame records, 41,899 near actor-frames, 8,845 moving near car-frames and 29,444 near pedestrian-frames. Height queries fell 18,805→4,813 (74.4% fewer); full-rig-owned duplicate proxy floor preparations 10,921→0; same visible owner/contact counts. Exact route-cache fixture reduces 1,000 unchanged lookups to one adjacency scan, then verifies tile reload invalidation. Timing on the shared CPU was noisy and the after run had worse worst-case timings, so no FPS or overall wall-time gain is claimed. Full native walking/physical Human and target GPU profiling remain necessary.

Checks: node --test tools/mz-dense-walk-performance-test.mjs tools/street-contact-test.mjs tools/mz-road-sign-contact-test.mjs tools/mz-ped-sweep-test.mjs tools/mz-drive-stream-performance-test.mjs (29 passed). CPU trace: node tools/mz-dense-walk-cpu-bench.mjs.
