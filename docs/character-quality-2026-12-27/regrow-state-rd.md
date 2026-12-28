# Character: delayed slider edits survive reset or cross into another look

**Priority:** P2 editor integrity; distinct from the earlier whole-look asynchronous save and file-import audits. The risk is limited to fast operations inside the 140 ms deferred edit window; not evidence of the user's previously lost character or an entire draft disappearing.

Baseline main `72c09923147a6707704bfeca21b526bf0c84156e` (asset-only Wave 56). Exact Figure `adcd340663f5f8f79f477ddfbc22a76b83f85140`, Human `9a25293986752392133f3fc04bd517c398fd5d85`, draft store `985aaee825e9fdd0b6e5b5dba5f39b8814273595`.

## What the real controls do

- In Figure's shared `slider` (`src/figure.js`, around line 177), a range input changes the shown numeric value and calls `set(v)`. Preview controls then schedule `save()` in a microtask.
- `regrow` (around 405–406) wraps the setter itself in an independent 140 ms timer. The immediate save therefore captures the previous value; the timer changes the editable look later. This is a state ownership defect, not merely an expensive groom.
- Hair length, fullness, volume, parting, sideburns and hairline height closures capture the previous hair object. Reset Hair deletes `c.fx` but does not cancel existing timers; the pending closure can recreate it.
- Brow fullness/thickness/length and lash length dynamically address `H.S` when the timer fires. Native `Human.load2` replaces nested state during preset/undo but keeps `H.S` itself stable. Those callbacks can mutate the *next* character. Replacing the panel does not cancel timer callbacks.
- Native pagehide reuses `writeLook`, which cannot persist a slider value not yet in the editable model. Existing draft-generation protections correctly protect whole-look writes but do not own the independent regrow timers.

## Reproduced fixture

Actual extracted native DOM callbacks, hairline/brow panels, native load2, save/pagehide, undo/redo/replaceLook and draftStore, run in Chromium on two synthetic adult looks (seeds 111 and 222). Only application/material/geometry / scene hooks were instrumented; no personal state, live renderer or new shader work. A deterministic injected clock advances to 30 ms and 150 ms, retaining the actual timer logic. The pagehide fixture samples the exact recovery state that would be present if execution ceased then; it does not claim to execute a full browser refresh.

| Scenario | Native result | Isolated immediate-model control |
|---|---|---|
| Normal settle 150 ms | length 1.6, sideburn .75 saved (positive control) | same |
| Navigate away at 30 ms | controls read 1.6/.75/1.35/1.1; recovered look retains 1/0/1/.5 length/sideburn/brow/lash | all four match displayed values |
| Select another preset at 30 ms | seed 222 initially has .8 brow/.4 lash; at 150 ms saves 1.35/1.1 from seed 111. Hair length and sideburn from new look remain .75/.15 | seed 222 retains its complete values |
| Reset hair at 30 ms | reset briefly shows fullness 1, sideburn 0; timer later restores 1.5/.75 and saves it | reset remains 1/0 |
| Undo then redo quickly | redo does not restore authored brow 1.35; final 1 | redo restores 1.35 |

Five matched rows per mode, two byte-identical runs. The probe includes real normal settled control and explicitly verifies old nested hair refs did not alter the new preset. Save snapshots, restart, and live model values are separately recorded.

## Recommended implementation (not a production patch)

1. Authoritative **editable value must update synchronously** on input before draft persistence. Treat grooming, topology/refitting, material application, and redraw as asynchronous derived work rather than deferring the source value.
2. Coalesce the expensive work per look generation and derived domain, not per detached DOM element. Cancel obsolete timers when replacing look, Reset Hair, switching render/preset, undo/redo or disposing the panel; guard completions with revision and current look identity.
3. For lash length separate the pure value setter from `refit()` so it cannot issue a new fit on every slider motion. The immediate-model diagnostic is intentionally NOT a drop-in patch because it would do that. Preserve the existing responsive GPU and card fallback, including current hair coverage/ear lines.
4. Commit a validated editable checkpoint immediately; publish to Core only after the matching accepted revision/geometry is ready. Keep preexisting cross-tab generation and backup checks; never clear a save or revive a stale callback.
5. Review the adjacent Outfit Physics Looseness/Freedom `slow` timers under the same rule; not executed here, so not a confirmed reproduction.

Acceptance: replicate all five fixture scenarios with real mouse, keyboard numeric and controller if supported, rapid multi-slider edits and double-click reset, two look seeds and Low/High/Cinematic; ensure visible numeric state, current/pending/recovered state, final groom and generated geometry all agree. Verify no old revision publishes or mutates after switch; keep undo/redo single gesture semantics and measure regrow/refit counts under continuous edit. Native skin/wardrobe unaffected; actual neutral all-angle look comparison required before implementation ships.

Run `node docs/character-quality-2026-12-27/regrow-state-probe.mjs . /path/to/chromium`. Exact evidence `regrow-state-observed.json` SHA-256 `a7bc8c1cc9456840cc1d66c3462c5cada1a3eff18d50ba4c353f44bc63d46f07`.
