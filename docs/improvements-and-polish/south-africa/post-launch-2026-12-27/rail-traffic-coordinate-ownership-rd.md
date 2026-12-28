# South Africa R&D: railway approach state collides with traffic render interpolation
28 December 2026; P2 actual source and native CPU transform fixture, **not** a live city observation. Documentation only. Main baseline `df2fd5899979072e4c19c1e4a3da24e1d7f470ba`, runtime source from integrated brand release. Distinct from #682 repeat stop-memory, #680 resale destination, #678 bicycles, #661 foot contact, #654 forecourt, #652 boarding.

## Defects

- `projects/templates/open-world/trains.js`, `Trains.stop(T)` line 114: the crossing logic reads `a.px` as a previous perpendicular distance, then overwrites it with that distance. Native `sim.js` lines 389/398/404–405 instead read/write it as previous **world X**; `Sim.render` line 464 interpolates this world coordinate. Absolute region X therefore determines an unrelated crossing hold, and a valid hold can corrupt the rendering coordinate. These are two direct effects of one field collision.
- `manager.js` line 948 updates trains before the native traffic update+render sequence on line 990. Medium traffic updates its previous coordinate only on each simulation tick, at four Hz. Intervening frames consume the overwritten `px`. Near traffic overwrites the previous world X every tick, masking the visual problem but not the gate decision.
- Existing test `tools/trains-test.mjs`: the crossing mock actor has no `px`, no live Sim update and no instance rendering. All eight existing tests pass; this regression is beyond their scope.

## Reproducible evidence

Run `node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/rail-traffic-coordinate-ownership-probe.mjs . > /tmp/rail-rd.json`. Node 24 with repo dependencies. The actual native Three/Sim object and fleet geometry are instantiated. Synthetic road, rail chain and explicit crossing station, flat terrain, same actor and geometry, three whole-world translations; near and medium, train crossing active/inactive. Invoke native Trains.stop, then Sim.update and Sim.render in the real manager order. Read final world X from the actual instance matrix. Neither GPU image nor real city geometry evaluated, nor crossing-discovery quality. No real user data. 85 source/extra files independently verified as exact Git blobs on the baseline; current open #611/612 checked changed filenames and manager patches, neither touches the responsible code/order. No other agent runtime branches edited.

| Region translation | Tier | Native active hold expiry from t=2 | Native active render-X error |
| --- | --- | ---: | ---: |
| -1000 m | Near | 0 (absent) | 0 m |
| 0 m | Near | 2.6 | 0 m |
| +1000 m | Near | 2.6 | 0 m |
| -1000 m | Medium | 0 (absent) | +600.400024 m |
| 0 m | Medium | 2.6 | -199.599998 m |
| +1000 m | Medium | 2.6 | -999.599976 m |

At the first gate substep all rows have the same fixture separation and the same valid movement history. After native `Trains.stop`, their logical X is unchanged but prior X changes to the same small local number; current near-tier update overwrites it with actual X, medium tier does not on this intervening frame. **Six inactive controls** preserve coordinates, remain unheld, and render correctly. Three additional probe-only controls restore the previous render-coordinate field immediately after the native gate call; all three instance readbacks recover exactly (0 m error), while the wrong negative-region hold stays wrong. This isolates the render corruption without claiming a gate fix. Native `tools/trains-test.mjs` 8/8 green. Observed JSON repeated byte-identically: SHA256 `787846720cee9beb74af6ed3d9a557ab22b08d5c5146385963039a816595290c`.

## Local-agent implementation requirements

- Reserve `px/pz` solely for traffic interpolation. Dedicated, stable **fictional simulation** crossing visit state (actor, crossing/run identity, prior world sample or local approach progress) must not share unrelated fields with render/actor histories. Reconstruct duration and eligibility in the crossing coordinate frame, not absolute world axis values. Distinguish stopped/waiting from departing, and discard old claims when the simulated train leaves or the crossing/actor is no longer relevant.
- Do not suppress the gate or replace it with cosmetic barriers. Coordinate crossing-hold ownership with the existing `stopT` (other events also cause it), and ensure clearance doesn't erase holds created by other gameplay systems. Protect medium/near rebase and streaming transitions; avoid global camera interpolation changes.
- Reuse current `Trains`, `Sim`, graph, crossing render, not a parallel traffic simulator. Regression: identical native synthetic approach in each translation gets same hold and world-position matrix relative to origin; same actor through repeated simulated train intervals; departing actor and no active crossing control; nearby parallel road/bridge/layer negative control. Preserve eight train tests, traffic-flow and #682 ordinary stop regressions. Add instrumented live-browser gate test, measure actual instances vs actor and frame frequency, verify no transient jump or wrong hold. This source fixture does not test discovery, all traffic interactions, release of gate, animation or player collision; those remain acceptance work.

## Local ordinary-life proposals (not implemented)

1. **Station approach**: Cape Town's official [Salt River station precinct improvement](https://www.capetown.gov.za/Media-and-news/City%20paving%20the%20way%20at%20the%20Salt%20River%20station%20precinct) describes walking access between rail, bus and minibus. Inspired by this, a fictional commuter transfer journey on a verified sidewalk network, clear crossing and drop-off bay rather than another teleport. Reuse `places`, `work`, `rides` and `stalls`; show arrival only at actual access node (align #680). Test route and repeat stable NPC trip, separate stop/traffic state. Article is historical project evidence, not current construction status.
2. **Parcel handoff**: the City's [central-city strategy](https://resource.capetown.gov.za/documentcentre/Documents/City%20strategies%2C%20plans%20and%20frameworks/Annexure%20N%20CCDS%20POP%20DOC_opt.pdf#page=23) identifies multimodal station interchange. A publicly accessible fictional newspaper/parcel stall can receive a local courier's carried box on street-side receipt, no operational rail access; depot → physical parcel → counter, reuse existing `haul` and mission ledger. Test once-only reward after placement and save/reload; no active path blocked by decorative prop. Historical strategy, not current timetables.
3. **Morning legibility**: same Salt River accessibility evidence; add one coherent fictional station plaza with sheltered benches, plain transit wayfinding and walking-path clearance, staged daily stall opening and nearby short-layby pickup. No real operator branding or private travelers. Use stable tile IDs and existing `walkway`/`stage`/merchant hours, low-cost LOD and no blocking access; validate both pedestrians and repeated driving route before increasing density.

Official design cadence reference: Rockstar's [legitimate Odd Jobs](https://www.rockstargames.com/newswire/article/o39kk138351118/make-an-honest-living-in-three-new-gta-online-odd-jobs) and [Taxi Work](https://www.rockstargames.com/newswire/article/17384a7312771k/take-on-a-new-side-hustle-with-the-taxi-at-the-downtown-cab-co/) are published repeatable service loops. Inspiration only; no claim Rockstar uses n0ise's approach and no copying mechanics/assets.

**Five optional original shop identities**, not mapped aliases, for future commercial storefront art (availability not checked, no real logos; existing EishBank/Eish Energy/Cash Confusers untouched): 
- **Platform Nine-ish** — warm terracotta/cream, interrupted double chevron, “A rough estimate of departure.” Independent coffee counter only, not an official sign.
- **Folio & Fare** — dark teal/mustard two stacked sheets, “The morning folded neatly.” Newsstand receipt and reusable paper props.
- **Last Mile & A Bit** — white/rust charcoal stepped original glyph, “Just around another corner.” Local fictional parcel collection/label.
- **Pending Arrival Snacks** — sage/coral sandglass composed from wrappers, “Good things take a queue.” Compact shop/can art.
- **Right Here Tailors** — indigo/linen split spool mark, “Altered while you wait. Sometimes.” Station-adjacent independent shop, clothing repair errand.

Do not alter real station/operator names or safety signage. Keep proposals separate from source fixture and runtime brand mapping.
