# MZANZI • 31 December 2026 early-hours playtest handoff

Source: Calvin's direct live playtest report. These are observed symptoms, not yet proven root causes. Treat them as real regression cases; no blanket geographic edits or claims that an address has been fixed without reproducing the defect. The engine-wide distant building material correction in PR #725 is a separate verified native rendering improvement, not a fix for every below symptom.

## Critical travel, collision and topology
1. **N1 motorway** — some sections appear to cut through other roads or terrain. At merges, surfaces become transparent and cars can fall through. Reproduce with real packed data, ramp/bridge grade and the actual collision mesh; test road seams under streaming forward, reverse and across tile boundaries. Do not raise every road or flatten all terrain as a workaround.
2. **N1 and other highways** — barrier runs disappear mid-drive or become inconsistent at transitions. Verify roadway class, real datum/height, near/far LOD, and active physics continuity. A single anonymous fence at an isolated dead-end looks accidental; author coherent boundaries where appropriate, not universal solid barriers that block exits.
3. **Rahima Moosa Street** (R-A-H-I-M-A M-O-O-S-A), Johannesburg — buildings encroach on road/ground. Check actual building footprints versus road ribbons, sidewalk widths, packed feature type and height sampling. Preserve mapped identity and use geometry clipping/offsets only where demonstrably valid.
4. **Railways** — houses spawn in train tracks. Audit actual rail right-of-way occupancy, feature exclusion, physical and visible track clearance, and building placement. Preserve legitimate station buildings.
5. **Ground tiles and interior floor systems** — tiles sometimes merge through terrain / each other; seated characters can intersect tile surfaces. Test actual scene floor elevations, layered surfaces, seating and collision. Resolve coplanarity without losing physical support.

## Rendering, textures and placement
6. **Distant skylines** — sky, lights and buildings become unrealistic/too bright with distance. Keep shared calibrated PBR, correct surface normals and actual geometric silhouettes; investigate low-frequency terrain/atmosphere, material LOD and stable fade. Rendering visibility and physics residency are separate. Never retire support beneath a moving player. Preserve known world coordinates and test floating-origin continuity.
7. **Untextured objects/surfaces** — snack displays, exteriors, fences, ground, walls, garage stopping areas, rooftop views and skyline. Audit material tags, valid UVs, normal and roughness, near/far atlas/fallback and color-space treatment; reuse existing material library. No generic all-over texture.
8. **Graffiti** — very late pop-in, poor visual quality, some floating graffiti where a building is invisible (including police-station examples). Verify host geometry existence, correct outward facing/normal, deterministic host-bound placement, view-distance/LOD fade, and occlusion; delete orphaned decals only after proof.
9. **Walls** — some face wrong direction or intersect buildings. Reproduce winding/one-sided visibility and actual placement collision, preserving intentional masonry and entrances.
10. **Garages and rooftop structure** — check landing/stopping surfaces, boundaries and texture continuity from actual occupied camera angles; validate normal proximity and far transitions.

## Embodiment
11. First-person laptop held indoors does not look actually held. Verify native hand socket, item orientation, animation, camera-intersection and pose in actual first-person view; protect native human and basic rigs. This is separate from vehicle/bag changes.

## Acceptance
- Capture exact road/address, map coordinates or packed tile, view, mode, vehicle, direction, and before/after source build.
- Reproduce with existing production datasets (verify downloaded authorized public map manifest hashes if sparse checkout); distinguish synthetic contract tests from actual packed tiles and physical browser drives.
- Test road/mesh topology, actual Rapier support, native material/LOD stability, performance budgets, lossless save/reopen and existing direct/online pathways where affected.
- Report unresolved symptoms honestly; escalate helper precision only where an exact location cannot be recovered from the supplied address/route. Keep regression evidence and screen captures under tracked docs.

## Follow-up creative direction
- All vehicle families: physically dimensional rims, lamp reflectors/housings, realistic recessed shut panel gaps, shared detailed paint/tyre/cloth/metal surfaces; keep door hinges, seat positions, collision and native interactions. Original fictional badges and recognizable era shapes, no unlicensed models. Add actual NPC occupants and local in-game vehicle access/lock interaction, with game-only abstract fictional interactions; lock state must be authoritative and occupants/ownership not duplicated.
- Fast driving: shared restrained peripheral speed effect and subtle grain; sharp centre and HUD, reduced-motion/lean settings; test both MZANZI and Neural-Net native drive. Keep effects proportional to actual velocity, clear on transition. Real road undulations and suspension response rather than arbitrary camera shake or snapping. Prevent source geometry/LOD entering view late at speed.
- Ground-level city density: actual inventory of existing native models; meaningful street litter and branded posters/signs, rooftop/garage/fence/wall materials. Apply façade/window/balcony geometry and surface response across the entire regional pipeline while preserving district identity and performance. Distinct calm Cape Town, humid Durban and Highveld Johannesburg atmosphere/grade, no uniform paintover.
- Storefronts: real open/closed schedule reflected by physical shutter doors, not painted shut texture alone; preserve entrance accessibility, local shop inventory and opening hours. Varied nightly room occupancy/light states, stable by room/night rather than blinking random, not fictional claim of fully simulated occupants until native NPC integration is tested.
- Character carry: keep new crossbody bag, add a separate duffel appearance sharing the existing saved ledger and upgrades; verify native fitted rig and basic fallback. Preserve one real inventory.
- Audit artificial sharpness/edge halos in current compositing path, capture matching scenes, fix actual filtering/tonemapping cause rather than blanket softening.
