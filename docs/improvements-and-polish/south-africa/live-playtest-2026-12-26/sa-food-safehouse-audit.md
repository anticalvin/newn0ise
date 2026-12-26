# Food access, owned-home eating and neighbourhood retail — audit
**Main revision reviewed:** 745cbb3bebf611bad6f453ad16c83d63443fc357. Read-only source review, not a live gameplay reproduction or patch. Paths below relative to `projects/templates/open-world/`; line numbers refer to this revision. Reconcile against current implementation branch before edits.

## P0: Eating in one's own safehouse
The user can own food but cannot eat it at home. This is a concrete routing gap, not a missing nutrition system.

- `daily-rules.js:12–31` already defines priced food, health effects, bite counts, food geometry keys and regional menus.
- `daily.js:39–58` implements bag-to-hand transfer, food meshes and bite animation/timing (~1.15 seconds per bite), health restoration and gym nutrition callbacks. Reuse it.
- `daily.js:111–117,143` implements the home fridge; collecting food can put it straight into the player's hand. Home team also has refrigerator points for Joburg and Durban (`homes.js:107`, `homeplan.js:19,23`).
- **Broken connection:** `daily.js:149–152` returns `homeAim()` for the home branch before reaching `aimFoot()`, whose line 158 is the only normal Eat affordance. `life.js:55` permits E inside only for a home-kind target; `life.js:58` defines ready as requiring !w.home, and `life.js:208` exits early if not ready. H/X keyboard dispatch uses this ready guard; `daily.js:165` additionally restricts X in home. Thus simply adding an Eat prompt will not fix every entry path.
- Existing body pose and food animation are already connected (`manager.js:1005` and Daily's pose method). Do not invent a separate apartment-only food system.

**Implementation contract:** expose a semantic consume-held-food action wherever the player is in an appropriate voluntary playable context, including an owned apartment. Keep the street-ready guard for street systems; introduce a separate context-aware food eligibility check. Resolve held-food action consistently in keyboard/controller, item wheel, and inventory paths. Preserve fridge, lift, bed, TV and sitting interactions, modal focus, KO/recovery, vehicles and swimming exclusions; avoid the consume button accidentally activating a lift. Show a real Eat prompt, the hand mesh, each bite and correct health/nutrition changes. Food selection and consumption should be possible without moving outside. A fridge selection is about ownership transfer, not a special food recipe.

**Existing transactional risks worth fixing with this change:**
- `daily.js:39–58`: giving food adds bag stock then holds it; fit precheck allows free hands even with a full bag; hold can make a visual mesh even without a real food record. Verify actual bag-to-hand reservation before creating geometry.
- The same code's away(keep) retains untouched food only; partly eaten units disappear when put away. If full, its fallback can put food into a fridge even from elsewhere. Preserve a partially consumed unit and remaining bites, or explicitly communicate deliberate discard. Never teleport food to an unrelated container. `goods.js:41–53` currently migrates hand back to bag on load; preserve partial-bite metadata through that migration if adding it.
- `daily.js:99` / `life.js:116` spend before giving; require atomic price/stock/capacity transfer (or rollback), with no phantom hand mesh. Capacity is about distinct stack slots, so a full bag may still accept an existing stack.
- `daily.js:117,143` fridge view lists six while storage can hold more. Provide scroll/page/full inventory access instead of inaccessible stored food.

## P1: Food shops and street stalls feel scarce or unusable
These are separate from the home routing defect. The generator already has actual food counters and sellers, not just decorative scenery.

| Current source | What exists / likely gap |
|---|---|
| daily-rules.js:12–31 | Food menus include provincial food, spaza, food amenities and actual mapped shops. The issue is reachable coverage and appropriate inventory, not a blank item list. |
| market.js:7–21 | Fruit, vegetable, braai, vetkoek and coffee stalls with buying metadata. Fruit + veg = generic greengrocer; braai + vetkoek = generic fast-food. Food kinds total 64% of baseline TRADE weighting, but this is chance, not a guarantee of useful street access. |
| daily.js:156,164 | Counter availability checks menu(d.k,'GP'); menu resolution subsequently uses province. Stall specialization is lost through generic category keys: braai/vetkoek may offer generic regional takeaway rather than their visible products; fruit/veg share a generic menu. |
| streetlife.js:39–40,86–96,123 | Predictable clusters near ranks/markets/shopping centres, budgets 380 urban/90 national, walkable verges, slope checks and stage site claims. Busy-street random placement is sparse; commercial competition and geometry constraints can yield no reachable stall. Mesh open hours and vendor record hours differ (visual from+.8/to-.9 versus recorded from/to). |
| stalls.js:76–96,120–123 | Seeded roadside spazas require eligible street class/length, tile margins, slope and clearance with 78m spacing; count capped at nine, dependent on candidate edge count. Planning only within 420m and model publish within 380m, one tile per pass. No district-level access guarantee. |
| life.js:217–218,243 | Fictional shop discovery uses currently loaded stall records; phone list caps some stall types. A nearby shop not listed may be a streaming limitation rather than absent from deterministic plans. |

### Recommend
1. Evaluate location availability as a gameplay metric: count actual accessible open food purchase points in representative Cape Town CBD/Woodstock, Soweto, Johannesburg and Durban walkable neighbourhood routes. Record candidates rejected by clearance, slope, duplicate claim, road classification, streaming, schedule, shop interaction and menu assignment. Distinguish zero nearby from not loaded. Do not globally spray extra stalls across roadways or private property.
2. Give the district opportunity planner a minimum **reachable** food coverage target in selected busy urban/residential nodes; use mapped shops first, compact legitimate fallback stores and vendor sites second. Dense corridors can have clusters; quiet residential and rural areas should differ. Place into existing validated sites and existing asset library. Shops have signs, reachable interaction point, vendor identity, stock and opening hours, not decorative-only placement.
3. Preserve type-specific menu identity (`marketKind`, actual visible product categories) rather than flattening all to generic fast-food. Add data-driven menu support for the existing original groceries/takeaway and street goods art; map existing item IDs first, review new catalogue keys against duplicates. Examples: the modeled braai stand offers meals matching visible cooking props; vegetable, fruit, coffee and vetkoek stalls correspond to their visual products. Shared inventory/economy and regional variations, never a second economy.
4. Align mesh/open/closed/interaction hours and stock state. Phone/map search should distinguish closed, open, known-but-not-rendered and unknown; show a reasonable shopping list beyond a tiny cap where necessary. No need to spawn a vendor inside camera range on menu open.
5. For fictional game shop availability generally, use the same deterministic opportunity/discovery contract for already-defined game store categories. Keep any fictional weapon-shop category subject to game progression, content rules and purposeful placement; no real-world vendor, purchase, or acquisition details. Food and ordinary legal shopping should always remain independently viable in free roam.

## Regression and playtest matrix
Run focused `tools/daily-test.mjs`, `tools/goods-test.mjs`, `tools/streetlife-test.mjs`, `tools/homes-test.mjs` if present in current checkout; add integration cases. Unit tests alone cannot establish physical interaction and streaming quality.

1. Buy food, go inside Cape Town home, equip from inventory/item wheel; Eat prompt and animation visible; HP/nutrition increase exactly once per designed bite. Repeat Joburg and Durban.
2. Put item in home fridge, collect it, eat immediately without leaving. Store at least seven distinct products; every stored product selectable. Test max storage and full bag.
3. Real controller and keyboard parity: select food, commit wheel, consume at home, cancel correctly; shared semantic routing. Fridge/bed/TV/exit interactions still work and never steal consume input.
4. Part-eat multi-bite food, unequip or switch weapon, reload, reselect; remaining portion consistent, no duplicated healing, no surprise remote fridge delivery. Ineligible contexts cannot consume or accidentally lose owned food.
5. Test sale full bag, existing stack, insufficient cash, rapid double-confirm and inventory save/reload: exact once stock/cash transfer; no mesh without the item. Failure explains why and no charge.
6. Seeded walk/drive of Woodstock Victoria Road/CBD, a Soweto neighbourhood, Gauteng urban corridor, Durban market edge at two opening/closing times; list actual reachable visible counters, menu/product matches and count zero-coverage gaps. Repeat crossing streaming boundary and save/reload with no duplicate stalls.
7. Verify the actual vendor can sell from a valid pedestrian approach, not through a road/fence/wall; shop geometry and product stock agree. Preserve collision/terrain clearance and unrelated traffic/nav.
8. Closed shop visual, interaction and phone status agree before/after opening. Different provinces remain distinct without forcing a citywide uniform selection. Include day/night and controller prompts.
9. Check ordinary shop discovery from outside loaded radius; diagnostic distinguishes known/unloaded/no mapped store. Fictional shop availability follows game world rules, no real-world sourcing.
10. Do a complete food journey: choose shop on phone, reach it, buy, walk home, put food into fridge, consume later; no load-induced loss, duplicate cash or broken home interaction. Repeat after save/quit.

Deliver evidence: pinned revision, changed paths, before/after actual reachability counts, seeded screenshots, actual physical controller test if available (otherwise explicitly unverified), and performance delta. This audit has not edited gameplay or reproduced live visual results.
