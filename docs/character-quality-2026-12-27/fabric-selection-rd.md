# Character wardrobe: Fabric/Print selector resets to Top on redraw

**R&D only.** This is a distinct interaction bug in the existing per-garment Fabric/Print tools, not the separate dye/pattern architecture or shared normal-map transform issue. It affects the standalone Character panel and any MZANZI entry point using the same panel. No player data, production code or new material art was changed.

## Reproduction with actual source controls

`src/figure.js`, Clothes panel, Fabric block: `let fs='top'` lives inside the tab's renderer. Clicking the Garment chip runs `fs=SL[n];show(3,true)`. `show` destroys the panel DOM (`PANEL.innerHTML=''`) and calls `TABS[tab](PANEL)` again. The new closure initializes `fs` to `top`. The old chip's callback updates aria-pressed on the now-detached nodes, not the visible controls. The next Fabric, Print or Roughness edit therefore mutates `H.S.mat.top`. Print also calls `show(3,true)`, so selection must survive that redraw too.

The attached executable probe extracts the production `el`, `chips`, `slider`, `show`, and exact Fabric/Print section plus real `FABRICS` and `PRINTS` registries. It executes native DOM events in Chromium on an isolated local fixture with five intentionally distinct seeded material slots. Material/geometry application, save and look change effects are instrumented; this does not assert full GPU appearance or actual persisted user data. It captures the actual displayed pressed chips, state writes and the snapshot passed to Save.

| Requested Garment | Display after click | Satin/Print/Roughness owner | Selection after Print |
|---|---|---|---|
| Top | Top | top | Top |
| Bottom | Top | top | Top |
| Outerwear | Top | top | Top |
| Outfit | Top | top | Top |
| Shoes | Top | top | Top |

Each fixture chooses the requested garment, then Satin, Shweshwe and Roughness 0.12. All four non-top choices modify Top instead, while the requested slot keeps its seeded fabric and roughness. Top is the positive control. All five are repeated with a **test-only** persistent UI variable replacing local `fs` on redraw: each visible choice stays selected and writes only its intended slot, including after Print redraw. No saved look schema change or new third-party assets are needed. The proof is isolated UI/state, not a rendered material comparison or a full end-to-end MZANZI test.

## Implementation guidance for the local coding agent

1. Keep the garment picker in panel/UI-owned state similar to `wkState.slot` or `PSEL`. The actual material remains in the existing `H.S.mat[slot]`. Resolve the current selection once per redraw, then have every attached handler use that exact slot. Do not store ephemeral focus in the exported look or make the tab render itself mark history dirty merely by reading a config.
2. Keep selection for Fabric, Roughness, Weave scale, Print and Print size across redraw, tab away/back, responsive/controller navigation and a compatible current look. If the selected slot has no current garment, clearly disable or label it, rather than implicitly editing a different slot. A new selection must never inherit a previous garment ID's future design/mask override. A slot selection is view state, not a garment edit or an undo step.
3. Scope material controls to the native renderer's supported slots. The fixture proves selection ownership only; shoe materials may not support the cloth print shader. Present capabilities honestly. Existing Top/Bottom/Outer/Outfit pattern compatibility, texture transforms and true colorways remain separate R&D in `garment-material-variants-rd.md`. Do not reinterpret old tints or removed `pat` fields.
4. Test that full real UI (mouse, touch, keyboard/controller) changes only the intended slot's material, that visible aria-pressed/focus reflects state, and that queued texture work cannot repaint a different garment after switching. Test a real top plus bottom and an outer layer with distinctive original material, then suit/shoes, print toggles and resize. Preview, undo/redo, native .n0character reopen, export and MZANZI should agree. Compare before/after UV and mesh/index/weight hashes and verify untouched material colors/texture transforms. Retain current saves, existing presets, tattoos, hair, and authored garments; do not reset previously saved material overrides.
5. Avoid changing runtime or claiming a fix from this diagnostic. The actual material resolver, GPU capture and platform input need review on current main.

## Repeat the probe

`node docs/character-quality-2026-12-27/fabric-selection-probe.mjs /path/to/repo /path/to/chromium-or-headless-shell`

Three actual production source blob IDs are embedded in the observed JSON. The probe exits nonzero if a native source anchor moves or a tested assertion changes; if the local agent fixes it, update the expected native behavior rather than forcing this historical regression to remain. The positive-control variation is only in ephemeral fixture code. No external web pages or network services are accessed.
