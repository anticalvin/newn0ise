# South Africa — Improvements & Polish

A living, additive design and engineering handoff for agents working on the open-world South Africa experience. These notes communicate the creator's playtest feedback, desired outcomes, verified source limitations and candidate architecture. They are **not** a record of implemented fixes and do not require replacing stable existing systems indiscriminately.

## Start here

**Latest gameplay R&D (27 Dec after online launch):** [Driver-fare continuity and real boarding](post-launch-2026-12-27/taxi-driver-fare-rd.md) (new source-method proof; not the earlier passenger taxi issue), and [Online co-presence → first meaningful shared activity](post-launch-2026-12-27/online-next-player-journeys.md). #598 is live as bounded outdoor markers, not shared career/combat; preserve current Claude/Character and local Story saves.

**Character visual R&D V2 (27 Dec evening):** [Creator critique and measured visual acceptance](../../character-quality-2026-12-27/2026-12-27-character-visual-critique-v2.md), with [curl-tip](../../character-quality-2026-12-27/hair-tip-rd.md) and [garment fit](../../character-quality-2026-12-27/garment-fit-handoff.md) follow-ups. Coordinate with the local implementing agent; prototypes are optional evidence, not active runtime code.

**Taxi ride continuity (27 Dec evening):** [Paid trip arrival, save, cancellation and city-life pilot](taxi-trip-2026-12-27/taxi-trip-continuity.md) — source-method tests reproduce an incorrect final player position and three async/payment failures. Fix these before expanding shared taxi careers.

**Character Builder (27 Dec evening):** [AAA quality, real eight-angle review and repair handoff](../../character-quality-2026-12-27/character-builder-aaa-brief.md) — applies to standalone and MZANZI builder; preserve current assets, prioritize hair coverage, beard/clean-shaven, lips, brows, neck and sane preset poses.

**P1 — CREATOR PLAYTEST BLOCKER (27 Dec 15:31 SAST):** [Actual mapped EishBank ATMs, discoverable Cash Confusers, and indoor cash HUD clearance](2026-12-27-urgent-banking-resale-hud.md). The creator still cannot find ATMs or resale branches and the indoor menu obscures the rand balance. Source audit against #562: banking runtime missing, resale exists but is sparse/stream-limited, layout seam needs visible proof. Implementation merged in #567 and release marker verified; actual mapped destinations, transactions and indoor HUD still need playable proof. Do not close on art or docs alone.

**Astra Max post-leap audit (27 Dec evening):** [Six coordinated gameplay lanes and four release jumps](2026-12-27-mzanzi-gameplay-max.md) — current merged #567 source, reproducible state failures, six companion briefs and runnable probes. Start here for implementation priorities.

**Gameplay overhaul (27 Dec evening):** [MZANZI: next-generation gameplay direction and four release jumps](2026-12-27-mzanzi-gameplay-overhaul.md). Start with the playable payday loop; then cinematic action/continuity, meaningful businesses/life, and verified co-op. Companion [Rockstar Online feature matrix](gameplay-overhaul-2026-12-27/rockstar-feature-matrix.md), [RP systems catalogue](gameplay-overhaul-2026-12-27/2026-12-27-roleplay-systems-catalogue.md), [controller-first input and feel](gameplay-overhaul-2026-12-27/2026-12-27-mzanzi-input-and-feel-overhaul.md), and [engine/system integration audit](gameplay-overhaul-2026-12-27/2026-12-27-system-integration-audit.md). Source-tested input ownership and event-state issues; no runtime changes. Reconciled against merged #567 in the post-leap audit above; compare current main before editing.

**After Midnight (27 Dec):** [24 new action, nightlife, possession and income missions; typed fictional consumables and safe recovery](2026-12-27-after-midnight-action-and-consumables.md) — source audit of current FOOD/shop/clock/health/recovery seams, distinct accessible visual profiles, physical rewards and game consequences. Build after the urgent banking/resale/HUD fixes and shared state integrity.

**True-crime drama (27 Dec):** [A Country of Consequences: research and 14 original mission chapters](2026-12-27-true-crime-dramatic-missions.md) — judicial and public-source context, fictional characters and venues, dynamic consequences, authored action and lawful/free-roam alternatives. Build after urgent playtest blockers and shared mission integrity.

**Living Campaign (27 Dec):** [Fix-first action, 48 solo/co-op mission concepts, businesses and a shared mission spine](2026-12-27-mzanzi-living-campaign.md) — three fresh source audits on current main, physical cargo, taxi/nightclub ownership, progression and gated online architecture. Reconcile #560 improvements before implementation.

**EishBank ATMs (27 Dec):** [Physical fictional bank, separate cash and account balance, HUD clearance](2026-12-27-eishbank-atms.md) — current ledger, placement and menu source seams; acceptance tests and forthcoming modular art.

**Action first (27 Dec):** [Cinematic encounters, pursuit, consequences, traversal and responsive controls](2026-12-27-action-first-gameplay.md) — latest creator direction; preserve the current encounter improvements and implement alongside the morning playtest.

**27 Dec newest playtest:** [Accessible doors, vehicle cargo, bicycles and persistent NPC drops](2026-12-27-playtest-doors-cargo-bicycles-drops.md) — four source-method diagnostics, current source limitations, independent implementation and end-to-end acceptance. Includes a [food checkout and working streets follow-up](2026-12-27-food-checkout-and-working-streets.md).

**Mzanzi online alpha:** [shared-city implementation gates](2026-12-26-mzanzi-shared-city.md) and [Supabase lobby backend](../../../supabase/README.md) — optional accounts, private host/join, and a safe isolated online-world roadmap. Do not overwrite the existing local Story/Roam save.

**City action director:** [10× action through taxi careers, fictional crew stories, police and private security](2026-12-26-city-action-director.md) — a shared event ledger, stable actors, 12 scene families and staged acceptance.

**Precinct V2:** [one game-hour or skip, revised visual door and holding scene](2026-12-26-precinct-holding-v2.md) — builds on the [precinct destination handoff](2026-12-26-precinct-destination.md); one custody outcome, no clock double count.

**Online and RP-inspired original life systems:** [20 feature families and four living-city loops](2026-12-26-online-rp-life-systems.md) — primary-source design research, current source seams, phased local-first implementation and creator activities.

**Occupied fictional venues:** [Country-scale authored activity and exploration](2026-12-26-occupied-fictional-venues.md) — reuse existing story art, scale meaningful game encounters and persistent items.

**Perception & recovery clearances:** [Fictional NPC perception continuity](2026-12-26-perception-continuity.md) and [ambulance/carrier clearance](2026-12-26-rescue-clearance.md) — preserve the praised pickup and hospital flow, prevent impossible visibility and collision/teleport inconsistencies.

**Final live-playtest follow-up:** [Helen Suzman road-ground mesh, Saint Bede’s visibility example, and injury/custody state](2026-12-26-road-recovery-followup.md) — reproduced source failures, fictional encounter animation and recovery tests, preserve smooth gameplay.

**Cash Confusers physical venues:** [Existing brand art, runtime registration and map discovery](2026-12-26-cash-confusers-runtime.md) — five Wave21 original packs, ordinary game resale/capacity contract, map waypoint and multi-city pilot.

**Latest doorway and laptop feedback:** [Portal integrity & tangible laptops](2026-12-26-interior-door-laptop-followup.md) — Church Street reproduction, world-wide open-portal clearance and reuse of the existing physical carry system.

**Latest live playtest follow-up:** [Live playtest: systemic fixes, wheel, world integrity and NPCs](live-playtest-2026-12-26/README.md) — source-backed observations, preserve smooth gameplay, distinct from the narrow reversible wheel repair.

**Visual fidelity & technical R&D:** [Twelve rendering techniques, quality gates and earlier Scout tool index](2026-12-26-visual-fidelity-and-tool-index.md) — source-reconciled Three/Rust rendering capabilities, grounding, material-map parity, lighting, water, quality tiers, ten practical research experiments and comprehensive candidate navigation. Documentation only.

**26 Dec reconciliation:** [Five new source-backed continuity and living-world opportunities](2026-12-26-regression-reconciliation.md) — actual #486–490 code reconciliation, streamed parcel seams, recovery arrival transaction, item-wheel click/controller modal focus, lawful first-home discovery and deed eligibility; separate [brand & satire supplement](2026-12-26-brand-continuity.md). [Parcel diagnostic](2026-12-26-parcel-seam-probe.mjs) and [pinned result](2026-12-26-parcel-seam-result.json).

**Crime-drama scale (latest):** [48 fictional venue candidates and 12 story families](2026-12-26-crime-drama-scale.md) — current Dens/Turf/Incidents bottlenecks, existing art integration, country-scale progression and release tests. [Authoring matrix](2026-12-26-fictional-venue-matrix.csv).

**Crime-drama design:** [Real context, fictional story venues and consequences](2026-12-26-crime-drama-and-fictional-story-venues.md) — national source research, twelve authored art families, original story phases and engine acceptance.

**Regional R&D:** [Three cities: real public places and connected activities](regional-rd-2026-12-26/README.md) — 48 source-grounded opportunities in Cape Town, Johannesburg/Gauteng and Durban/KZN; concrete shared-system and art deltas.

**New follow-up:** [Consequences, working items & tangible goods](2026-12-26-world-depth-followup.md) — source-audited controller and item issues, persistent reputation outcomes, fictional story encounters and expanded everyday goods. Read alongside the previous Boxing Day regression brief.

**Latest playtest priority:** [Boxing Day — encounters, continuity & tangible streets](2026-12-26-encounters-continuity.md): police vehicle/wall collisions, persistent NPCs and knockouts, umbrella flicker and silhouette-preserving LOD, proper hospital arrival, active stalls, real storefronts, physical props, fence/room clearance and faster vehicles countrywide. Start here for the current reported issues; reconcile older notes against current code.

1. [Christmas playtest V2: Backyards, Alleys & Encounters](2026-12-25-christmas-playtest.md) — 18 reported defects/requirements; prioritize recurring knockout, occlusion, input lock, parcel quality and interior tactility.
2. [The 100× living world roadmap](2026-12-25-living-world-roadmap.md) — the new NPC, world-life, physical economy and blank-space proposal, including the single-boundary rule; first prove a whole Woodstock block.
3. [SOMA Flow](soma-flow/START-HERE.md) and [acceptance matrix](soma-flow/ACCEPTANCE.md) — original movement research and regression contract, not a current bug list. PR #435 landed significant new movement behavior after that snapshot. Check current source before claiming anything is missing. [Portable probe](soma-flow/soma-flow-probe.mjs) and [historical baseline](soma-flow/baseline-probe.json) are retained for comparison, not production tests; run only against a compatible checkout.
4. [Six deeper systems audits (25 Dec)](deep-audit-2026-12-25/README.md) — detailed code-based limitations, shared system contracts, identity, population, parcels, economy, interaction and continuity; a research supplement, not implemented features.
5. [Recognition, reputation & intelligent crowds](2026-12-25-reputation-and-crowds.md) — new player observations about running in place and lane wandering, open-source navigation leads, evolving personal reputation and crime-campaign/free-roam distinction.
6. [Earlier feedback carry-forward index](earlier-briefs-summary.md) — prior Master V5, AAA, visual identity, housing, controls and world-integrity requirements, with historical status caveats.
7. [Asset library](../../../asset-library/south-africa/README.md): reusable model catalog, previews, placements and regional research. It is a design-time library; pull selected assets and integrate through the existing runtime, not wholesale.

8. [Courts, physical items & spray painting](2026-12-25-courts-items-spray.md) — newer playtest feedback and source-backed court hard-surface/vegetation, actual basketball, Items wheel and held-can alignment contracts.
9. [RotOS phone icon refresh](2026-12-25-rotos-phone-icon-refresh.md) — 16 original icons with [editable artwork and candidate Canvas integration](rotos-phone-icon-refresh.zip), no runtime edits.

10. [Rock-road clearance](2026-12-25-rock-road-clearance.md) — real mesh scale vs fixed radius, reproduced synthetic intrusion, shared geometry and streaming acceptance tests.

11. [Second-hand item life and Cash Confusers](2026-12-25-secondhand-item-life.md) — fictional store flow, finite carry, persistent physical possessions and home display, reusing Goods/market; original art in Wave21.

12. [Woodstock street grit & industrial afterlife](2026-12-25-woodstock-grit.md) — new player feedback, source-only graffiti coverage probe, layered wall and gutter dressing, fictional encounter separation and runtime acceptance. [Probe](graffiti-coverage-probe.mjs), [result](GRAFFITI-PROBE.json).

## How to use
- Treat player-reported observations as evidence of experienced bugs, not automatically verified root causes. Capture live build/reproduction and compare source, gameplay and render.
- Preserve user-approved experiences: real terrain and road feel, instant first-person interiors and darker lighting, TV/radio, controller mapping, established save and economy, recent regional asset variation. Fix systemic defects instead of bypassing or flattening them.
- Resolve blockers first, then implement meaningful incremental checkpoints in parallel only when surfaces are truly independent. Demonstrate real gameplay paths and preserve release checks.
- Add dated briefs here when new playtest feedback or useful source-backed research warrants it. Link an earlier note rather than copying unchanged briefs again. Distinguish current verified code from proposals and historical baselines. Do not include private user information, third-party copyrighted assets or unlicensed reference imagery.

Latest baseline when these notes were assembled: main through merge #440. The folder and included diagnostic are documentation/authoring only; no runtime integration.
