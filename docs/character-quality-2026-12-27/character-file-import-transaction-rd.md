# Character Builder — file import must preserve the last valid character

**P1 save integrity and editable round-trip · docs-only.** Reviewed main `8b482fff544f15f0f010e46bf1f54d3825d66e00`. This is separate from #582 (asynchronous preset/slider draft recovery) and #590 (GLB export rejection latching the save guard). Keep those fixes and all current hair, skin, clothing and tattoo behavior intact.

## 1. Two first-party file paths disagree

The visible **Save look** button emits the raw current editable look `character.n0human.json`; the Files section in Saved looks emits a versioned `character.n0character.json` when the user chooses **Export .n0character**. Reopening the first file through **Import a character file** rejects it as “Not an n0ise character file,” even though the same application just wrote it. The second kind imports successfully in the controlled clean-load case.

Use a shared, version-aware adapter for both first-party file formats. Do not mistake a geometry-only GLB for a native editable look. Keep old files usable without renaming files, guessing body shape, or stripping gear, garment, morph, skin, decal or other editable settings.

## 2. Rejected and interrupted imports can overwrite the valid draft

The file handler calls `H.importCharacter` directly, bypassing the revision, ownership and busy-save guard used by `replaceLook`. Native validation currently checks the envelope, broad version range, presence of an object look and optional decal images. It does not validate required nested look records. `load2` clones the incoming state, then mutates the live editable object before completing wardrobe migration. The asynchronous path subsequently awaits refit and outfit work and invokes pose/expression and gear hooks. If any stage fails, the file handler displays a refusal but does not restore the old state; pagehide can still commit that unvalidated incoming state.

This is a concrete ordinary player workflow issue, not a claim about an actual lost user model or a full browser render.

## Exact current source

The following nine blobs were verified independently against main and the local fixture inputs, including the actual packed 163-bone base manifest and wardrobe metadata.

| File | Git blob SHA-1 | Relevant implementation |
|---|---|---|
| character.html | e20dbfb33f0e7fcce172c216b1c21492592b3d5b | Save look control, line 120 |
| src/figure.js | adcd340663f5f8f79f477ddfbc22a76b83f85140 | 131–137 draft writer/pagehide; 630–631 file controls; 683–696 native look queue; 804 raw save |
| src/human.js | 9a25293986752392133f3fc04bd517c398fd5d85 | 970–983 mutable load and migration; 988–1003 native format, validation/import |
| src/character-draft.js | 985aaee825e9fdd0b6e5b5dba5f39b8814273595 | Editable test, current draft, stage/backup and commit |
| src/hx/wardrobe-migrate.js | cd564765908c1c84f19fae8d4953dda8fbbfac5d | Existing migration and default outfit |
| src/separates.js | 1e01324f5c72ac1eff59766d37636e7eee971cb0 | Shared wardrobe aliases |
| src/hairgen.js | 0948dee8d9f4b0b83d9c37b37bb6475e7a336c58 | Groom eligibility |
| assets/human/human.json | a1471f65f12ee7aafa15523e3439a045523ee372 | Native base metadata (base SHA a8bc2d54ff0ac92e78ff71431b1023eda42bf482) |
| assets/human/library.json | 2ff2546c79d7896ca303b30a98710a2b4aec401a | Native wardrobe library metadata |

## Deterministic reproduction

Use the exact source file event callbacks, actual extracted export/load/validate/import functions, native draftStore, actual default adult state, migration and packed human/wardrobe manifests. The harness uses synthetic source-owned adult looks (25 and 45 years, seed 111 old / 222 incoming), Map-only storage, DOM event adapters, and deterministic successful, rejected or held asynchronous refit. Render/body geometry, external network, real account/storage, gear behavior and actual browser startup are not exercised. The fixture generates its raw and v3 files from the shipped functions; it does not assume a guessed file format.

| Case | Live state | Persisted primary / next startup | Observed outcome |
|---|---|---|---|
| First-party raw Save look → import | 111 | 111 / 111 | Rejected “Not an n0ise character file”; zero apply/outfit |
| Native v3 clean | 222 | 222 / 222 | Loaded; one apply, outfit, pose, expression |
| Native envelope with head record null, before pagehide | 222, head null | 111 / 111 | Validator returns no errors, load throws before apply with “Could not load that file…” |
| Same rejected file after pagehide | 222, head null | **222/head null / 222** | No stage or backup exists; invalid incoming becomes the next startup look |
| Valid file with controlled refit rejection, before pagehide | 222 | 111 / 111 | One apply, zero outfit and refusal toast |
| Same refit rejection, after pagehide | 222 | **222 / 222** | Rejected native look becomes persisted without verified outfit completion |
| Valid file held mid-refit, before pagehide | 222 | 111 / 111 | One apply, zero outfit, no completion toast |
| Same held mid-refit, after pagehide | 222 | **222 / 222** | No pending/backup; incoming committed before completion |
| Unsupported version 99, including pagehide | 111 | 111 / 111 | Refused, zero apply, valid current state retained |

The broken-file test changes only a nested headwear record to null; there is no user character here. The async failure is injected deliberately, not a claimed actual asset outage. Both refusal-message and durable-state results are separately asserted. All test files are metadata or synthetic state, never actual personal looks.

## Implementation handoff

1. Route raw and native inputs through one versioned adapter that validates an integer supported version and expected nested record types, finite/range-sensitive numbers, safe image payloads and shape constraints **before mutating live state**. Run migration against a detached clone. Preserve backward compatibility with legacy omitted records and existing garment/asset aliases; don't replace valid old states with defaults needlessly.
2. Treat file import as a revision-scoped look replacement. Keep the previous certified editable state, previous draft ownership and existing gear separately; run the native import transaction under busy/autosave/Core publication guards and existing queue/coalescing protections. A rejected, cancelled or superseded import must leave the prior valid state recoverable; don't call the old direct commit on pagehide while import is incomplete.
3. Only after the current revision completes migration, refit, outfit, animation and gear restoration, and relevant rig/asset checks, promote the validated result and publish it to Core. Truthful failure restoration should recover the previous live state before re-enabling save. If rollback fails, retain the prior durable certified checkpoint, explain retry/recovery and never default to a failed candidate. A process interruption must reopen previous accepted state or an explicit *validated* recoverable pending candidate, never blindly commit the incoming edit.
4. Keep favourite, ordinary slider/preset/undo, GLB/sculpt export, MZANZI character launch and automatic gameplay publication semantics. Avoid clearing browser storage or deleting ambiguous older records. Add tests with two rapid imports, stale tabs, a failure during outfit/gear, pagehide mid-apply, migration failure, native malformed records, unsupported and noninteger versions, and actual successful raw/v3 imports. Assert live appearance/gear and durable revision ownership remain coherent.
5. Actual browser acceptance (not covered here): export both buttons on a distinctive synthetic look with hair/tattoo and outfit settings, reopen each through the same file control, orbit and compare, refresh/reopen and verify the exact edited parameters. Intentionally use a rejected file on a disposable scratch state, then repeat with a controlled refit failure; previous valid editable look and Core publication stay intact. Verify both Character Builder and its MZANZI entry. Test physical device background behavior separately.

Interim safe practice: for a portable editable backup, **Saved looks → Files → Export .n0character** (the raw Save look file does not round-trip through the visible importer yet). Keep an independent saved favourite and native export before trying new imports, don't refresh while an import is rebuilding, and do not treat a refusal toast as proof the current unsaved state is unchanged. GLB is not a replacement for an editable native look.

## Run

```sh
node docs/character-quality-2026-12-27/character-file-import-transaction-probe.mjs . assets/human
```

Exact source extraction verifies anchors so future entry-point changes make the fixture fail visibly rather than replay stale copies. The observed JSON documents the current failures; its assertions characterize this audited baseline and should be inverted/replaced by positive integrity assertions when the actual implementation is repaired. Independent repeated Node v24.24.0 runs produced SHA-256 `1be648e95a30ea23897facf6bdf215fa4f3cd0ed051312807182c1ed1c79154e`. No production files, user data, account, native user save or mutable game state were changed.
