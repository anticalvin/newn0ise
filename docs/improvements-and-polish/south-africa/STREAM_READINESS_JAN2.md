# High-speed street readiness (Jan 2)

The 1 km world loader previously ranked the full tile build ahead of a ready
street's dressing, even when several forecast tiles all had distance zero.
Street dressing was started only in the near facade band; entire-tile stage
layout and parked-car/roadside batches thus often started too late. Parked
cells refreshed on time alone, without a forward corridor, and were initialized
invisible. Complete opaque buildings also waited behind population jobs to
replace their packed proxy.

Changes: signed bounded request corridor includes national sparse-map lookup;
unchanged tile cap, geometry and facade LOD. At speed, imminent missing roads
remain first, then nearby prep/dressing before distant optional work. Prepare
street props in a separate 690 m predicted band (850 m hysteresis), with normal
walking and facade LOD unchanged. Schedule prep in the frame budget; prefetch
the existing street kit while map loading. Publish completed opaque shells
and shop lightmap atomically before population. Stage prewarms cheap absent
proxies before speculative full mesh upgrades. Parked car and small fixture
visibility includes a bounded forward window (2.2 s, 110 m cap), refreshes by
travel distance, and retains exact instance identity and collision. Shared
porch meshes and canceled pending builds do not accumulate stale instances.

Proof: 17/17 focused Node tests, including existing real Cape sign refresh,
mapped wall warmup and impact contracts. Actual Cape Town -1_4 data produces
727 parked cars, 1640 small street fixtures, 158 trees with the map/raster
fixture. Native WebGL test (actual map and authored car/fixture meshes,
not a full playthrough) shows parked proxies at 60 m before the previous
visibility ring and small fixtures 95 m before theirs at 44 m/s. Exact
instance matrices/record count stable; one skyline owner before/after even
while population still builds. Matched close camera aggregate pixels equal,
no GL errors. The bounded additional visible approach cells necessarily
raise tested draw calls (123→153 at proxy approach, 106→123 at fixture
approach, 57→68 at close sample); this is an explicit visibility-vs-work
tradeoff, not a frame-rate claim. Hardware driving and complete-country
coverage remain to be tested. No graphics or shadow-resolution reduction.
