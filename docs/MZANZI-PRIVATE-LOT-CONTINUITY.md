# Private inferred lot boundary continuity

The map's yard ownership is an inferred flood from actual building footprints, not surveyed cadastral records. Purchasing/deeding a home does not change this shared map geometry. The old generator randomly created an alley along 13% of eligible narrow home-to-home boundaries even if two distinct owners shared that ground. The same boundary could be split into separate cleanup runs by width bands; a central-zone pair of actual homes could be rejected by the commercial open-front heuristic. Together these explain visibly merged backyards and isolated panels.

A shared home/home ownership chain stays a private boundary now: no random alley, one settlement run ID across width changes, not a shopfront. The existing wall model, deterministic region-dependent material, clearance, door/corridor, gates, roads, real public paths, rail checks, slope, and collision still apply. No change to lot flood/ownership, inferred lot extents, purchased IDs, structures, entrances, driveway geometry, or shop/business alley rules. It cannot invent a fence through another structure or public path; unsafe leftover segments are still discarded. This does not promise surveyed plot limits or a fully enclosed yard where the real map has an open edge or absent parcel data.

Compared baseline/new direct survey on original SHA-verified packed tiles:
- Cape Town 1_5: 54 → 0 randomly open private pairs (978 m of old lane chains), 96 other lanes unchanged; example 966465896/966465894 now 22 m of boundary.
- Cape Town 2_-9: 35 → 0 (631 m), 1 other lane unchanged; example 914773315/914773223 now 45 m.
- Johannesburg -3_-6: 21 → 0 (340 m), 1 other lane unchanged; example 1506751946/1506751943 now 26 m.
- Durban 0_-6: 30 → 0 (457 m), 5 other lanes unchanged; example 1186802040/1186802039 now 16 m.
Owner-cell arrays were byte-for-byte identical in each comparison. Test uses actual previously missing named-ID pairs at all four locations, exact SHA verification, and checks linked segments share one cleanup run. Existing full native layout tests verify actual wall bounds, gate axis/clearance, drive and footpath safety (not a fresh in-game purchase flow).
