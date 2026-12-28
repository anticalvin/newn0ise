# Face Sculpt: establish a read-only Before view and one authored history owner

**Priority P2 (editor state correctness).** Native Face Sculpt can show a changed Before reference, then silently discard the displayed adjustment. Undo invoked against Before consumes history without changing the editable or saved look. No actual user save has been accessed or demonstrated lost. This is different from the hair-regrow debounce audit: all operations here settle normally.

Baseline `67c2ba4a8dee86f402e66cc1ba5f2eac1a798f78`; the probe records exact Git blob IDs for Figure, Face Sculpt and draft store. Run from a checkout with dependencies installed:

    node docs/character-quality-2026-12-27/face-compare-ownership-probe.mjs . /path/to/chromium

The test extracts the actual Figure save, history, replaceLook and DOM builder functions; imports the actual Face Sculpt implementation and draft store into local headless Chromium with Three.js camera/landmarks, synthetic adult seed 111, in-memory isolated stores, and instrumented/no-op mesh apply and outfit. This is a state/DOM test, not a full GPU render, appearance claim, or physical controller/touch test. Two runs matched byte for byte; result SHA-256 `e21472319f1986905ff89c8aca6866ae520e297610fcf8791dd196a5bc1633e4`.

## Measured
Enter Face Sculpt, select Jaw and chin; initial width .20/height .25. Edit width to .65 (saved and visible), then click Before. Before correctly displays .20/.25 while committed after remains .65/.25.

| Action while Before selected | Displayed state following action | Persisted / restart | Return After | History (undo,redo) |
|---|---|---|---|---|
| no edit | .20/.25 | .65/.25 | .65/.25 | 1,0 |
| drag slider to .90 | .90/.25 | .65/.25 | .65/.25 | 2,0 |
| type 90 | .90/.25 | .65/.25 | .65/.25 | 2,0 |
| Reset jaw and chin | 0/0 | .65/.25 | .65/.25 | 2,0 |
| Undo | .20/.25 | .65/.25 | .65/.25 | 0,1 |
| Undo then Redo | .65/.25 in Before | .65/.25 | .65/.25 | 1,0 |

Before must show an immutable reference as documented in docs/FACE_SCULPT.md; the actual pointer and keyboard handlers already block editing while Before but range, numeric, label double-click and region reset don't. The callback mutates H.S.detail (currently reference copy). persisted() deliberately returns st.afterDetail, so writes and history diverge. Figure restore() invokes replaceLook while the mode still owns st.afterDetail, so even when actual H.load(state) restores earlier detail, cur() commits the stale comparison snapshot. This can create phantom undo steps and consume real history; not a loss of the saved after-look in these fixtures.

## Recommended implementation/acceptance
- Keep a frozen reference and separate authoritative editable detail. Before is explicitly read-only (disabled range/number/reset, visible hint "Switch to After to edit"). Keep camera/view/expression preview usable. Guard callbacks as well as disabling controls so programmatic and keyboard inputs cannot write.
- On global undo/redo, finish an in-progress comparison transition; return to After before applying the history snapshot, or update its sole authored owner atomically. Persist actual restored detail only after successful refit; do not let stale comparison or publish timers override it. Identify what happens when switching preset or importing while sculpt mode is active.
- Keep selection, authored pose and expression, comparison camera and draft ownership stable. Do not change existing morph values, mesh, hair, eyebrow or save schema. Protect the last known valid state.
- An isolated diagnostic made range/number read-only and no-op reset/label actions in Before and returned to After before Undo/Redo. All six paired cases pass: no phantom history for three blocked actions; Undo returns After .20/.25 with saved/restart .20/.25, Redo returns .65/.25. This tests the proposed policy only, not a drop-in patch or actual asynchronous full-geometry validation. Add a pending-transition/rejected-apply test plus full-face actual front/profile render and both standalone/MZANZI entry points, mouse/keyboard/controller/touch and pagehide. Undo after editing normally in After must still work.
- Workaround until implemented: always switch to After before editing, resetting a region, or undo/redo. Never change/remove stored looks as a workaround.

Docs-only R&D for the active implementation agent; no runtime change.
