# Additional open-source candidates (brief section 03)

Status key: **in CORE** already used; **candidate** not fetched, nothing integrated; licences are from general knowledge of the projects and must be re-verified from the source before adoption.

| Area | Candidate | Licence (to verify) | Status |
|---|---|---|---|
| Physics | Rapier (rapier3d-compat) | Apache-2.0 | in CORE (physics world); keep |
| Physics | Jolt + jolt-physics WASM | MIT | candidate; not adopted, a second physics world is forbidden by the brief |
| Navigation | recast-navigation-js | MIT | in CORE (PR #164) |
| Geometry | meshoptimizer, Draco, KTX2/Basis, three-mesh-bvh | MIT / Apache / Apache / MIT | candidate; check which CORE already loads before adding |
| Geo | CesiumJS, MapLibre | Apache-2.0 / BSD-3 | candidate; CORE has its own OSM tile pipeline (docs/WORLD.md), adoption would need a benchmark |
| Roads | OpenDRIVE | spec, not a library | candidate; low value over OSM graph |
| Splats | Gaussian-Splat-Lite (WilliamLiu-1997) | unknown | not fetched; licence unverified; out of scope for slice 1 |
| Animation | motion matching, IK, retargeting libs | various | candidate; CC0 clips already merged (PR #165) |
| Audio | Web Audio PannerNode | platform | in CORE (ui/sound.js, synthaudio.js) |
