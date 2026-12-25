# SOUTH AFRICA / Wave 16 — The things people live with

**Original art and integration guide only.** Source inspection at main #443 (5fa2252), not a gameplay change. In the fictional game, possessions support shopping, display, household life, collections, and authored narrative interactions. These models are ordinary static visual props, not advice about real-world taking/targeting objects. Regional context is art direction, never a threat or item-worth classifier.

## Existing item mapping
The current projects/templates/open-world/insides.js household item pools refer to 42 unique IDs (including special contents outputs and three food names). goods.js defines abstract item metadata and a single inventory record/location; belongings.js goodMesh(def) visualizes them. The same model should be available for normal shop display, physical possession, furnishing and supported game interactions, not a separate item registry. The explicit art IDs in each pack's manifest/ledger map existing and proposed definitions; check current source before adopting new item IDs.

| Existing game IDs | Preferred visual domain |
|---|---|
| speaker, console, radio, camera, headphones, tablet, laptop, phone | household tech, use actual product silhouettes, not generic boxes |
| key, glasses, perfume, torch, cufflinks, ring, chain, watch, earrings, brooch, goldcoin | personal effects and decorative visual tokens; no real access mechanism or real currency |
| linen, greentrack, ochre, charcoal, jacketblue, handbag | folded/display garments and bag; preserve existing wearables separately, static art not rigged |
| novel, atlas, jazz, kwaito, stamps, photo, pen, painting | original fictional printed works and visual-only media (no licensed art/audio), office/cultural keepsakes |
| kettle, plate, silver, mixer, Loaf of bread, Cold drink, Biltong | ordinary kitchen/tableware and food |
| lamp, ball | ordinary household/leisure objects; reuse earlier catalog where it matches exact appearance |

Cash remains the existing fictional wallet transaction; a generic invented visual prop can show that interaction but must not create a second item, real money likeness, or duplicate payment. No actual financial values or private household data are used here.

## Make each home a place with character, not a repeated loot template

Develop a deterministic **household aesthetic and activity profile**. Start from building/room program, living space, household age/activities, owner choices, architectural context and existing local palette; not demographic inference. Mix static furniture, ordinary daily objects, decor and special meaningful keepsakes, with stable item/slot IDs. Use consistent colors/materials and several plausible clusters, while varying the exact inventory from house to house. Keep homes lived-in at all conditions, rather than presenting a generic empty property.

- Reserve paths/door swing/accessible reach. Select furniture fit first, then attach objects to authored or measured display surfaces. Use actual real-scale bounds from the model index. Keep furniture, contents, and interaction objects separate, especially articulated doors/drawers and handheld items; static models alone do not animate or confer gameplay functionality.
- Model an item definition separately from each persistent item instance. goodMesh or the shared registry should instantiate variants appropriate to its definition and condition without changing the item ID when saved, carried, displayed or moved. New variants can reuse current IDs; only mint new IDs for meaningful distinct goods whose gameplay/inventory definitions are deliberately authorized by the coding agent.
- Make visual ownership and interactions understandable. Use generic prompted interaction, physical item preview and visible state changes (open/closed, present/absent). Keep real inventory transfer and payment exactly once, with bounded saved deltas rather than resampling on each visit.
- Preserve existing first-person seamless entry, indoor lighting, flashlight concept, camera, controller parity, wardrobe/clothing, legitimate commerce and established save migration. Preserve the role of lawful careers and shops; no association between household identity and threat. No real-world access, lock, evasion or theft guidance.
- Use pack previews and native models for artistic critique. All source ledgers are public links only; brand identities and illustrations are original fictional designs. Static model validation is not in-game verification; fit bounds, actual colliders, pivots/anchors, animation, performance and state in the engine.

## Acceptance
1. Six contrasting representative home interiors: good arrangement/lighting, distinct everyday props and meaningful visual clutter; no duplicated generic sets, no objects floating/in furniture walls and no blocked passages.
2. Inspect a visual item, take/move it legitimately in a controlled fixture, carry it, store/display it, sell/purchase where supported; same persistent ID and one ownership transaction.
3. Open furniture in an authored test room, verify actual parts animate with correct pivots, no clipped contents or collider mismatch. Empty room/furniture states remain coherent.
4. Save/reopen, exit/reenter, stream away/back. Previously moved object remains moved and no duplicate appears. New ordinary household activity shouldn't overwrite player-owned storage.
5. Actual runtime performance and addressable meshes: small objects use selective loading and distance LOD, don't instantiate hundreds of unseen interior props countrywide. Check several house scales and materials against the real renderer. Catalog is a design-time library, not imported wholesale.

Read docs/improvements-and-polish/south-africa/ for the Christmas V2, recognition/crowds and living-world integration contracts. This pack is an artistic supplement, not a substitute for those design decisions.
