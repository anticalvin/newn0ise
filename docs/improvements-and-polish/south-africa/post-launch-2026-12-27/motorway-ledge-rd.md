# Motorway sidewalk ledge: source-proven defect and candidate trajectory
Read-only R&D against merged #657 source snapshot live-playtest-polish. No runtime files changed, no CLI. No release patch: motion prototype clears our fixture but does not yet have runtime-safe streamed/dynamic blocker handling. This is an implementation handoff, not a claim the public game is fixed.

## Native reproduction
Generate an actual 60m straight motorway with sidewalk=both, flat terrain. Native roadGeometries/Decks.paint gives center x=108.66, base .03, actual Jersey profile half-width .29m, top .85m. Decks.push uses plan segments and foot threshold .62m above baseline. Life.boxes/GeoWorld.near omits these deck walls, so normal traverse never sees the barrier.

Fixture uses actual Walker, actual Decks.push and StreetFloor support, native Character procedural skeleton and actual mesh triangles. At z=130 extract all 8 rendered cross-section points, sort convex boundary; every Character mesh triangle (shoes, shins, arms, hips, torso etc) transformed by matrixWorld, then clipped against eight convex extruded section planes. Interior clipped polygon centroid signed depth >2mm counts. This is much stronger than checking only the collision root or vertices. We sample 30/60/120Hz; this is not an exact continuous collision-time proof between samples. Native block rig with extra motion/clip-locomotion disabled for isolation; native generic vault action still used from Walker.climbing(). Not an imported avatar or browser playtest.

Eighteen cases each, both directions x three distances (.38/.65/1m) x three frame rates, one explicit jump press and forward movement. Start pose settled before jump. Landing requires crossing onto actual floor with ground contact.

| Candidate | Landed | Geometry intersection cases | Max measured clipped depth |
|---|---:|---:|---:|
| Native baseline | 1/18 | 17/18 | 150.8mm shoe/shin |
| Generic OBB supplied to near/traverse | 18/18 | 6/18 | 87.9mm shoe |
| Isolated local arc prototype | 18/18 | 0/18 above 2mm | 0mm measured above threshold |

The generic OBB also triggers an unsafe fallback onto the barrier when the far landing is blocked, since barrier .58m depth exceeds generic .55m fallback threshold. Do NOT expose all motorway barriers to generic near/traverse, raise global jump height, shrink wall collision or allow elevated parapet hops.

## Candidate motion feasibility (NOT integrated)
A bounded .9s local trajectory with ~1.15m lift relative to start/end support and smooth horizontal transfer from phase .16 to .84 clears native full-body fixture in all 18 cases. Native free-jump/air pose drives actual Character mesh, not a new animation system. Final root support is exact: inner floor ~.12m; outer floor 0. Observed peak root 1.204–1.218m. Normal free jump remains native ~.654m peak. Validate real camera/animation, vertical speed and foot tuck before implementation.

Prototype planner only accepts the explicitly tagged synthetic fixture. Separate negative controls reject both directions for real oriented box obstructing landing (native boxPush overlap), actual ordinary tall box wall on route (native boxPush), actual generated elevated motorway deck (4.09m road and 4.85m barrier top), and ordinary primary street (518 native vertices). Ordinary free jump still lands normally. Destination patch support checked at 9 samples. The old proxy elevated flag merely forces clear=false to demonstrate unsafe generic fallback; the separate negative controls generate actual elevated geometry. Local arc uses actual Character but motion is applied by the probe, not actual Walker update: it has not exercised dynamic blockers, loaded-tile transitions, future-position collision, cancellation or game integration. Do not ship it as-is.

## Implementation gates
1. roads.js emit typed at-grade motorway hop run alongside existing native Jersey geometry and exact footing, into tile-local Decks. Only explicit at-grade tagged motorway, no bridge/elevated deck/rail, no steep drop. Preserve geometry and all shared collision.
2. Use a read-only dedicated ordinary route query in manager.js only on explicit jump at such a surface, with valid perpendicular-ish heading, same-floor support both sides, distal footprint clear and terrain continuity. Reject pending tiles, seams lacking full clearance, inappropriate game mode, other obstruction and unsupported destinations. No generic fallback onto barrier.
3. Validate swept clearance against ordinary solids, nearby cars/pedestrians, other barriers, building geometry and support; allow only the specific selected barrier along the accepted path, never blanket-remove wall collision. GeoWorld.resolve and Life.push currently read present walker.y; querying a future x,z via them without explicit height is not predictive clearance. Provide a non-mutating query at candidate height and distinguish the specific obstacle from all other geometry. Life.cars only returns standing/crawling traffic; fast traffic has separate collision and must remain active. Revalidate during motion for newly loaded/changed destination. If invalidated, settle or return safely; don't snap to far side.
4. Integrate bounded dedicated hop later, no global strengths, speed, climb limits, controller bindings or current generic parkour edits. Preserve save/state and online isolation. Clear incompatible authored states safely; no running auto-hop here.
5. Repeat exact full-body test on runtime-integrated branch plus curved/slope segments, tile seams, moving blockage, mid-hop cancellation, imported generated characters and varied shoes/body scales. Use continuous collision or conservative swept geometry, not frame sampling alone; actual browser/physical controller game validation. Retain #657 shallow paver/rock changes.

## Reproduce
node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/motorway-ledge-inspect.mjs .
node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/motorway-ledge-probe.mjs . > /tmp/motorway-results.json

Exact content hashes of live-playtest-polish source snapshot (plain directory, not Git checkout; not independent remote commit verification):
- roads.js 26ad0acd08897acfdb84d6eafa57d72a6573e22d
- decks.js 24bc588deada9dbf81176a207a7143b715732c89
- parkour.js 78b7132a7963dd2651d667a3801de7c934d27bd2
- walker.js 3aed31d5fa9b4c23fe4cd0d910462747fa1960ce
- manager.js e948c464a817847188ed1ab4b71d6dda45b42039
- solid.js 56e8192f7d2fe670f8d28f172e7dcabb33001108
- life.js ab39fcb97b12580d8b1ed6e97b6f467b925d602f
- src/core/character.js 91c6e281697c2648a1478244350620774e4712a1
- src/core/charmotion.js 4bb4952c8126c1d082706254852bafc3329cd003

Root independently ran the unchanged fixture logic against the exact merged #657 runtime and verified the nine source blob hashes against main 324ba09d; identical JSON SHA-256 97061d46ebda7b4c08dbbf0b31b92813f808a1bff2f32379cb72ac0061178802. The candidate is intentionally not shipping until the implementation gates pass.
