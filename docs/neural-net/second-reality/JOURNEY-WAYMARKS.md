# Interline and Green Distance: the journey itself is an experience

This change enriches the existing places rather than expanding the destination count. The Interline remains 256 bounded, deterministic indexed rooms (not literal infinity or seamless streaming). The Green Distance remains a local driving region with real Core Car, bounded recycled chunks and a session-local parked return. Existing room IDs, directionality, opt-out doors, First Light return and vehicle physics stay the same. A versioned parked snapshot preserves longitudinal progress across the new road profile.

## Interline

Eight named chapters (32 rooms each) now orient a traveler through the repeated architecture. Forward door signage identifies the next actual address. Thirty-three optional physical memory alcoves (every eighth room and the final room) hold four original recurring objects: the Waiting Clock, Unsent Letters, Hollow Horizon and Folded Light. Their material, placement, lighting and body-scale geometry are distinct from the existing shell. Each small side-wall station affords reading an original note at physical reach through the existing local/server-validated survey action. The note points to the next waymark or the return. No automatic teleports, mandatory rewards, foreign assets, secret progress tracking or account mutation. The nearby seats and both existing door lanes remain.

The chapters subtly shift the local grade and asymmetrical lantern rhythm. This is a longer, consciously paced encounter with familiar signs, not 256 arbitrary new rooms or an invented story about a particular visitor.

## Green Distance

The prior two-sine road is replaced by a shared pure `src/core/road-stream.js` seeded two-scale profile, with random-access signed knot coordinates. Quintic interpolation has continuous centre, heading and curvature at knots, and bounded lateral envelope; both left/right curves occur without a fixed repeating loop or an ever-growing mesh. The actual road strips, ground, shoulder rules, collision and Core Car all sample the same profile. The visible renderer keeps seven chunks and the terrain cache stays bounded at eleven.

Continuous seeded climate changes from woodland through dry scrub to desert and back through varied dryland regions. Tree density, scale, native dry grass, existing bare-tree asset variants, stone abundance, dune relief, warm sand palette and local warm mist vary continuously by absolute distance. No hard biome seam or wholesale replacement of the existing authored asset kit.

Parked record v2 identifies the seeded route. Legacy v1 records migrate once by preserving absolute z and journey distance, old lane-relative x and heading; a now obstructed migrated off-road position is recovered to the road center. New v2 snapshots restore exactly. No persistent ownership data is touched.

A deterministic waymark is positioned every four 72m chunks at stable signed world coordinates (288m cadence). The four recognizable motifs recur on this road using real sculpted geometry, a readable original sign, protected shoulder clearance and collision bins. A physical stopped car at a marked area offers an optional first Read action. Another Use action enters the existing First Light dream door; the player may also drive on. The ordinary stop anywhere near the road still exposes the original door. The note and collision envelope do not change the current parked snapshot or force a destination.

A continuous coordinate-driven local mist phase changes the depth while driving, without modifying world time, the Core renderer, road collision, vehicle handling, loading or network. All marker resources are disposed with the existing chunk cache. No public multiplayer car synchronization or literal infinity is claimed.

## Verification

- Existing Interline/Forest suites: 11/11 passed unchanged. All 256 room IDs and reciprocal anchors resolved; consenting two-player traverse 15 forward and 15 backward; source floor/body-height/exit intersection probes stayed clear in the first 15 rooms. Real Car physics drove 3,398.5m across 47 chunks with cache 11 and exact parked return.
- `tools/neural-net-journey-test.mjs`: 3/3 passed. All eight chapters and 33 stations, four motifs, stable IDs, compiled finite geometry, reach rejection and private note, signed deterministic forest collision, clear road/shoulder, exact snapshot shape/round trip and continuous mist across boundaries.
- `tools/neural-net-road-stream-test.mjs` + existing Forest and station suites: 12/12 passed. Real Core Car drove 4,521.90m through 62 sampled chunks, peak 37.44m/s, max lane deviation 5.198m, left and right curvature, woodland/scrub/desert, cache 11, exact v2 parked return. Separate old regression drove 3,398.9m/47 chunks at 37.43m/s, same bounds. At the measured woodland/desert samples: 335→11 trees, 13→30 stones. C² signed seam, route seed, climate and v1 migration checks passed.
- `tools/neural-net-forest-browser.mjs`: actual Game.live/use, real reusable Core Car, native rendered woodland and optional physical waymark read.
- `tools/neural-net-journey-render.mjs`: matched baseline versus revised original Film/Rapier/Three/Paint camera and absolute coordinates. Pre-change source is loaded from ee2046c via an isolated build, not reconstructed from screenshots.

The real browser route test covered 2,415.55m in 75 simulated seconds across 34 chunks to desert, reached 37.41m/s, kept seven visual chunks and cache 11, and returned to the exact parked v2 state. Initial instanced geometry was 1.246M triangles and the desert earlier render 437,081, showing the climate-driven reduction rather than a growing mesh. Waymark read and ordinary reservoir return passed.

This is a visual/interaction milestone, not a claim of persistent multiplayer world simulation or an actual physical-device certification.
