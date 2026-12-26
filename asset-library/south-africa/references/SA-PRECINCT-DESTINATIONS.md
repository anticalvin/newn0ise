# Fictional Precinct Destinations — Wave 37

100 original editable GLB candidates: four regionally different civic precinct exteriors with public visitor parking, three furnished public-reception cutaways, seven isolated cinematic holding-room set pieces and reusable scenery. All are original fictional game art and generic public civic architecture, not exact actual facilities or operational layouts. Actual native sources, render previews, per-pack source/rights ledger and validator records included.

| Family | GLBs | Hero art / selection |
|---|---:|---|
| 288 Cape Central | 11 | `03-cape-central-precinct-campus` (482 modeled parts) or `01-cape-central-precinct-exterior` + `02-cape-public-visitor-forecourt`; two-storey cast-stone civic exterior, layered sash frames, planting and canopy |
| 289 Jozi Civic | 12 | `01-jozi-civic-precinct-hero` or `02-jozi-precinct-exterior-shell` + `03-jozi-public-forecourt`; three-storey facebrick and concrete bays, central glazing and public shade |
| 290 Durban Baylight | 12 | `01-baylight-campus` or `02-baylight-building-shell` + `03-baylight-public-forecourt`; coastal Deco-inspired stucco, teal louvres, canopy |
| 291 Holding-room scenery | 14 | `12-sage-vignette`, `13-warm-vignette`, `14-blue-vignette`: independent open-sided decorative room studies plus bedding, walls, bench, wash ledge and light visual props |
| 292 Public reception | 14 | `01-cape-public-lobby`, `01-jozi-public-lobby`, `01-durban-public-lobby`: three separate public-facing reception/waiting cutaways with 11 fixtures; no secured routes |
| 293 Civic visitor details | 20 | Ordinary information boards, seating, civic desks, paper props, lamp, cabinet, water dispenser, public shade and forecourt details |
| 294 Dorp Police | 8 | `03-dorp-precinct-campus` or `01-dorp-police-exterior` + `02-dorp-public-forecourt`; modest single-storey facebrick/sandstone, shaded stoep |
| 295 Holding room variations | 9 | Four distinct isolated set pieces: `06-narrow-rest-study`, `07-wide-waiting-study`, `08-wash-and-patina-study`, `09-shared-rest-study`; five reusable furnishing/patina models |
| Total | 100 | Original game-specific visuals only |

Reference [exact asset index](SA-WAVE37-MODEL-INDEX.csv). Extract every numbered part in families 290 (2), 292 (4), 293 (2) together. Use either campus master art or its separate shell and public forecourt—not both. Components use consistent metre-like Y-up anchors, +Z public front, x±12/z[-12,4] building, finished threshold y=.15; public forecourt extends in +Z. Use matching public-reception candidate as separate scene or selectively merge only nonduplicating visible walls/floor and furnishings; confirm shared geometry before creating collision. The exterior upper-storey shells are unfurnished. For Dorp use selected small-scale public facing props/rooms rather than force an oversized interior. The holding sets are stand-alone fictional cinematic visuals, not connected or functional confinement designs.

**Validated:** 100 byte-exact native model rebuilds, 2,017,402 independently inspected indexed triangle references, zero nonfinite and degenerate geometry. Authored exterior/public reception packs report 608 sampled static public entrance/corridor clearance checks in total (Cape 48, Jozi 55, Durban 225, Dorp 40, reception 240). Art layering and contact advisories are intentional or documented in the pack-specific reports. Actual navigation, performance, lighting, collision and gameplay are not yet integrated or tested.

**Gameplay agent:** see [precinct destination and custody vignette handoff](../../../docs/improvements-and-polish/south-africa/2026-12-26-precinct-destination.md). Preserve existing conscious custody vs recovery ownership and one-time in-game payment/arrears; stage a brief fictional arrival and holding-room vignette, then safe release. Keep existing protected public venue roles, map identity and interiors; never use the actual interior/security plan of a real place. Asset library only, no runtime or public release change.

**Preferred holding scene update:** [Holding Room V2](../revisions/holding-room-v2/README.md) supersedes the partial scenic front in Wave37 family 291 (sage/warm/blue heroes). The new separate visual door and full-width bars support the proposed [one game-hour wait or skip](../../../docs/improvements-and-polish/south-africa/2026-12-26-precinct-holding-v2.md). All other precinct packs remain available unchanged. The ten revision outputs are maintained separately, not added to the Wave37 catalog count.
