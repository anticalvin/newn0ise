# Character wardrobe — preset and shared outfit ownership

**Baseline:** main `6f3caa8708ab32e21cd8eea9647c8872e5297630`, 28 December 2026. Documentation and diagnostic only; no runtime change. Distinct from the previously documented Fabric selection issue (#679): this probe tests the actual Outfit code and Presets contract, not selection of the active fabric slot.

## Reproduced

Run from a checkout with the listed exact source blobs and Node 22+:

```sh
node docs/character-quality-2026-12-27/outfit-code-ownership-probe.mjs . > observed.json
```

The diagnostic extracts the native Figure `outfitCode`, `applyCode` and `applyOutfit`, native Human DEFAULT, native nearestReal migration and native addSeparates using the real 235-entry library. It tests male and female adult-base synthetic states, both clean and differently customised recipients. The expensive H.outfit and save boundary are instrumented; there is no GPU, live user state, actual logo image or visual claim. Two deterministic outputs have SHA-256 `4c39ec0cb56bdc22e6495df7f3db702da730f6394f29bb8b597a1d29d4c68660`.

| Native result | Cases |
|---|---:|
| Same copied outfit code has the same IDs, colours and authored fabric/print but different recipient logo state | 4/4 |
| Street / Smart / Summer / Winter / Evening retain the recipient's old material and logo | 10/10 |
| Valid base64 JSON containing an empty object, array or unrelated object is accepted, refit and saved as a changed default outfit | 6/6 |
| Diagnostic explicit plain/no-logo policy and invalid-shape rejection meets corresponding state assertions | 20/20 |

The sender's valid Shweshwe print and silk (roughness .2) travel with the code. A clean recipient retains null logo; another recipient retains their own old logo marker, not the sender's. The prior leather/check material (.92 roughness, print scale 2.1) carries into a fresh Street, Smart, Summer, Winter and Evening selection, as does the prior top logo, even when the fitted garment ID changes. On invalid objects the code falls back to actual default male cut_tee_crew and trousers, including on the female recipient. Native successfully calls the save boundary and doesn't throw; this is not a claim of actual loss of a user's look. A malformed base64 string is a different case (JSON parse throws; not reproduced here).

## Cause and visual impact

- `src/figure.js` lines 266–299: OUTFIT_KEYS includes mat but excludes decal. applyOutfit overwrites all garment records, sets mat **only when supplied**, and never changes decal. applyCode accepts any non-null JS object, including arrays, with no slot or material validation. The UI reports Outfit applied after success. The whole-outfit description does not disclose these ownership decisions.
- `src/human.js` lines 787–824: the active garment consumes S.mat[slot] for roughness, fabric normal and native print uniforms, and S.decal for a composited chest material. Therefore these differences are relevant to appearance; not simply dormant metadata. The logo needs a valid decoded image and chest panel to render. A preset's intrinsic source textile or tailoring should remain distinct from an explicit authored overlay.
- `src/prints.js`: the chosen Shweshwe and Check are valid live print IDs, not invented labels. Legacy `pat` is removed intentionally by wardrobe v2 migration; do not re-enable the retired procedural cut system or confuse it with live `print`.

## Acceptance/implementation brief

1. Define ownership rather than adding more reset calls. A full Outfit Preset is a garment-selection transaction and should either reset prior slot overrides to deliberate preset values, or expose a clear **keep my custom fabric/logo** option. Default plain should mean no *added overlay*, not removal of an authored plaid/print baked into an asset.
2. Shared outfit import should be independent of recipient state for the fields it promises. Keep n0fit1 backwards-compatible, document that it currently shares garment IDs/colours and live material settings only. A versioned n0fit2 could use explicit optional logo inclusion (never silently disclose a private uploaded image), validated bounded local data bytes and placement. No logo should mean absent by design, not resurrect prior unrelated chest art. Explicit opt-in for carrying the recipient's own logo, if offered. Do not include body, face, seed or private account details in an outfit code.
3. Validate decoded structure before touching the editor or history: plain object, supported keys, valid IDs (or explicitly supported legacy aliases), valid material/print fields, finite bounds, no contradictory one-piece and separates unless resolved predictably. Reject unsupported/malformed input with useful error. Do not silently dress users in defaults, clear their wardrobe or publish to Core. Stage changes, await successful refit and texture decode, then persist and publish only the committed revision; rollback preserves prior and Undo.
4. Give a preview of imported codes/presets and one Undo boundary. Verify both genders and varied bodies in Character and MZANZI, preserve gender-neutral cross-body fitting, existing real assets and authored base texture. Test the same code applied to two recipients with different prior fabric, logos, and garment selections; compare native material uniforms and actual front/profile/back screenshots for each. Test plain vs patterned vs intentionally retained overlay and invalid inputs, save/restart, Undo/Redo, legacy code and export. Do not infer image parity from this state probe.
5. This diagnostic's `explicit-no-logo-control` only demonstrates an alternative state contract and a minimal malformed-input gate; it intentionally clears logos and does not implement optional sharing, legacy schema, comprehensive validation, atomic refits or visual correctness. **Not a drop-in patch.**

Artifacts: outfit-code-ownership-probe.mjs, outfit-code-ownership-observed.json. Source hashes recorded in observed data. No screenshots or personal file contents collected.
