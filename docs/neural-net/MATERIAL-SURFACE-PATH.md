# Authored surface continuity

Shared Film live and GLB writer previously diverged on authored ORM-only UV:
live treated it as procedural layout, and neither scaled authored UV like the
Rust tracer. Normal scale zero was treated as one on GLB export (and discarded
on import). The shared materialUV helper recognizes any explicit map slot
(albedo, normal, ORM, emission) and scales the geometry's existing coordinates
without mutating shared texture repeat. Unmapped procedural surface projection
is unchanged. This is a targeted fix for the shared Film path used by Core,
3D and Neural-Net, not a declaration that every app's renderer is identical.

Sulphur's actual authored After/Line news kiosk and planter previously discarded
all per-surface physical factors, applied a made-up vertical color gradient,
and used one cel material. Their bounded static props now retain decoded
albedo, metalness, roughness, normals and emissive factors as a grouped
MeshStandardMaterial mesh. The generic native static batch retains UV if
present, rejects mapped surfaces without UV, preserves current positions
and normals, borrows texture handles, and limits total geometry to 16,000
triangles and 32 distinct materials per prop. The existing fallback remains
visible if loading, geometry/material validation or collision-proxy fit fails.
Assets remain static and material-only; no new texture ingestion or public
scripts. Existing scene cel shapes and stylistic screen grade stay unchanged.

Tests: node --test tools/film-material-uv-test.mjs tools/neural-net-sulphur-art-test.mjs
Source browser: CHROME=<chromium path> MATERIAL_BASE_REPO=<checkout> node tools/neural-net-material-browser.mjs
Compare the same Sulphur news kiosk from the same camera/lighting, including
bounds, triangle count and original scene stats. This does not add ray-traced
local reflections or universally redesign the world; existing rendering mode,
light, exposure, and world art direction remain in control.
