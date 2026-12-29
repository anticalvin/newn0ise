# Character Builder R&D — built-in garment graphics invalidate the character's own export
**P1: Character transfer, reimport and MZANZI player identity · docs-only · 2026-12-28.**

Reviewed exact main `3d0939b6519a5979fc28a19a293a4b31e37e9b6c` (merge of #612 real-surfaces). All 25 actual native source imports and inputs in the supplied probe match this Git tree byte-for-byte; their Git blob hashes are in the JSON. Open PR #695's listed files contain no Figure/Human/Character source changes, so it does not directly address this defect. The earlier character-file import-transaction report addressed raw-look format and failed-import rollback; this report instead covers the newly expanded, first-party graphic catalog and the existing Core/MZANZI selection gate, with its own independently measured reproduction. Do not undo the new art, wardrobe, hair or surface work.

## What a player sees

1. In Character Builder, use a compatible plain tee or other front, open **Outfit → Logo or graphic → Graphic** and choose an original built-in design, e.g. Protea, City lights, Palm club or Number 27.
2. Choose **Looks → Files → Export .n0character**. The app generates its own v3 file and reports it was saved.
3. Use **Import a character file** on that exact file. The native importer rejects it with **A decal is not an inline PNG, JPEG or WebP image.**
4. There is a more consequential gameplay path: the same native file is what the builder sends through its custom MZANZI launch and its Send to Core workflow. Core's `userLook()` rejects it too; Story/Roam can fall back to the prior valid stored look or a reference character, while Online can select default Sienna instead. That can silently make a perfectly valid customized player appear to have been lost. In the controlled test both stored slots contain the exact newly exported look, so Story/Roam return null and Online returns Sienna. The fixture does not assert a browser screenshot or actual loss of the user's historical characters.

## Exact mechanism

- `src/art.js:3` has ten original built-in graphic IDs. Its comment explicitly says that a look stores the name in `S.decal.art`. The new Figure graphic action at line 639 sends `H.setDecal({slot, art:k, x:.5, y:.5, scale:1.15, rot:0, opacity:1})`.
- `src/human.js:832` deliberately writes either `{art: d.art}` **or** `{img: d.img}`. Its material path (around lines 812–819) handles catalog art and inline image separately.
- `src/human.js:996–1005`: native exporter creates `look:S2` and mirrors `S2.decal` in `decals`. Both carry `art`, not `img`, for native graphics. This is the correct compact representation.
- `src/human.js:1006–1011`: stale validator only accepts a decal with a string inline PNG/JPEG/WebP `img`, so it rejects every catalog graphic before calling `load2`. The image-only check itself is also used for MZANZI custom launch, because `src/core/builderchars.js:101` requires the native character validator to return no errors before selecting a custom or sent look. The ordinary builder action at Figure 899 persists a native export in the custom launch slot.

The native validator's contract must include both inputs. Merely adding a graphic ID to the rendering whitelist, or stripping the decal from the native export, cannot solve the round trip while retaining the chosen outfit.

## Native measured fixture

`builtin-graphic-roundtrip-probe.mjs` executes exact extracted Human `setDecal`, `exportCharacter`, `validateCharacter`, `importCharacter`, and Core `userLook` functions. It imports actual Human DEFAULT and age function, ART catalog, native garment-library normalization, packed base + wardrobe manifests, and native MZANZI profile/storage parsing and presets. The scene refit and storage interfaces are instrumented with local, synthetic state; no real save, account, geometry render, game browser or network is exercised.

| Case | Native import | Story / Roam | Online |
|---|---|---|---|
| Each of all ten catalog graphics, adult male and female defaults (20 files) | **20/20 rejected**, zero load/refit | 40/40 null under same-invalid-slot fixture | 20/20 fallback to Sienna |
| Inline PNG control, both body presets (2 files) | 2/2 exact editable look | 4/4 exact custom look | 2/2 exact custom look |
| No graphic control, both body presets (2 files) | 2/2 exact editable look | 4/4 exact custom look | 2/2 exact custom look |

Twenty-four native export/import cases, seventy-two native selection cases. Three additional malformed-shape observations: unregistered art is rejected, external image URL is rejected, and simultaneous art+img is currently accepted if the image looks inline (ambiguity must be resolved deliberately). The image payload here is a local one-pixel PNG marker; actual decoding is not exercised.

The source fixture uses a standard compatible tee with fixed position, scale, rotation, opacity and distinct synthetic seed. It confirms exported `decals[0]` and `look.decal` match. It exercises source guards and selection only; no claim that all visual placement or clothing UVs are correct.

## Implementation contract / release gates

- Make the native decal contract explicit: no decal; or **exactly one** recognized own-property catalog `art` ID (e.g. `Object.hasOwn(ART,id)`, a string); or safe inline image of the currently supported MIME types. Never permit arbitrary external URLs or inherited object property names as graphic IDs; preserve the existing file-size/content safeguards at image load. Unknown art should produce a truthful, specific error, not fall back into a different appearance.
- Validate the effective `look.decal` (which drives rendering and reload) as well as the mirrored `decals` list. When both are present require a consistent canonical representation; handle old legitimate image-only files/optional legacy metadata deliberately. Validate transforms, slot, type/ranges and finite numeric values according to the renderer's existing bounds. Do not silently rewrite an invalid import into a new saved character; preserve the earlier transaction/recovery contract.
- Existing native art-ID exports should become loadable without converting every catalog graphic into a large inline image or losing the user's color, fit, position, rotation, scale, opacity or other appearance settings.
- Test all ten catalog designs on both body presets, with a real browser export → fresh builder import → same visible graphic, including at least one transferred custom character loaded in Story, Roam, and private Online. Assert identity/seed and material/decals are unchanged across launch and native reimport. Check a distinct older valid local look does not silently substitute for a valid new session custom look. Retain no-art, uploaded inline PNG/JPEG/WebP, and legacy native v1–v3 valid controls.
- Test unknown IDs (including inherited names), dual payloads, external URLs, bad transforms, missing/mismatched mirrored metadata and malformed nested look data before mutating the editable draft. Recheck refresh, GLB native editable metadata path if applicable, Save look/Send to Core and MZANZI recovery separately. Generic mesh-only GLB restoration is not part of this fix.
- Keep renderer behavior unchanged unless a separate visual regression is actually reproduced. This is a validator/ownership contract, not an invitation to rasterize or discard the new artwork.

Run from a complete checkout:
```sh
node docs/character-quality-2026-12-27/builtin-graphic-roundtrip-probe.mjs . > /tmp/builtin-graphic-roundtrip-observed.json
```
For a source-only staging folder containing source/js files but not the packed metadata, pass a second argument `/path/to/exact-checkout/assets`. It reads only `human/human.json` and `human/library.json` there. The recorded run used exact Git blobs for those two metadata files; no copied model assets should be added to this docs-only handoff. The fixture asserts the **current broken behavior**, so after repair invert rejected-case assertions as the release regression test. Reconcile against current main before applying changes.
