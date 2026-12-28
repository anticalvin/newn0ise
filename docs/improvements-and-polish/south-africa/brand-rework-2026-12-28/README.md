# MZANZI fictional businesses — December 28 brand rework

The creator wants recognizable South African commercial culture transformed into original in-game businesses, while geographical and civic names stay authentic.

- **Cash Confusers:** old Cash Converters and related pawn-chain aliases should resolve to the existing fictional identity and search aliases, retaining old deterministic branch identities, POI IDs, location and resale save keys. No external retail/resale integration.
- **EishBank:** all mapped financial kinds receive fictional sponsor names; unknown or unnamed financial sites use the game-owned EishBank identity. The existing in-game balance, deposits, withdrawals and save rollback remain the single source of truth. No real banking.
- **Retail design:** 317 verified commercial identities mapped to original names (including existing canon), 17,127 named commercial occurrences in 4,212 city/country source files; 36,929 noncommercial named occurrences unchanged. These are overlapping mapped occurrences, not unique business counts. Unverified independent or arbitrary locations remain unchanged; street and place labels are not blanket-renamed.
- **Visual source:** 16 original advert identities, 64 SVGs and corresponding fascias/marks, editable source, rights ledger and append-only four-row atlas. Distinct original fuel palettes, and consistent runtime styles for all observed alias identities. Prior fictional EishBank/Cash Confusers art and 40 old billboard atlas cells remain intact.
- **Scope:** ordinary commercial displays, map/phone search, explicit storefront and forecourt names, partner bank markers and existing game account. Genuine real radio station names, open-license credits and authentic geographic/civic names are separate from commercial parody. Active 120 poster/mural/advert cells inspected without observed target brand leaks. Some geometry-only background packaging surfaces remain for visual QA.

## Deliverables

- [Visual source kit (ZIP)](MZANZI-FICTIONAL-BRAND-VISUALS.zip)
- [Aggregate mapped commercial occurrence audit](commercial-occurrence-audit.json)
- [Alias design and scope](alias-audit.md)
- [Active non-POI surfaces](active-runtime-brand-audit.md)
- [Source integration and search contract](integration-surfaces.md)

The source kit is static art/engineering evidence, not a statement that this version is deployed. Runtime integration must preserve base releases and pass all applicable checks. Never expose real-world financial services, rewrite raw geographic data, use real logos or imply affiliation. Original fictional names and designs are for in-game use; no universal trademark clearance claimed.
