# P0: GLB export failure must not disable future Character saves

**For the active implementation agent — urgent, 27 Dec 21:24 SAST.** Reconciled actual main 9c9ac49c3b0e923fab811eb65ec90fb2f9ff5682, after your #588 Character update and #589 notes. Runtime marker in repo 0bd42704c9. Preserve the valuable new skin/cloth work and merged draft recovery #582. This is a newly reproduced **source failure path**, not proof it caused the creator's previous actual lost character; no private storage inspected.

## Repro and root cause
In [current src/figure.js](https://github.com/anticalvin/newn0ise/blob/9c9ac49c3b0e923fab811eb65ec90fb2f9ff5682/src/figure.js#L686-L688), GLB export waits for pending look/groom then runs save(), sets exporting=true, releases preview, clears and switches hair, and awaits H.skinLayers.bake() for the new export atlas. That await occurs **before** the outer export cleanup finally. The local bakeFull flag has its own finally, but exporting does not.

Exact method fixture with safely injected atlas rejection: H.bakeFull returns false, exporting remains true; subsequent writeLook and pagehide paths skip saves due to exporting guard. A later user edit can be lost even though the export error was shown. No real filesystem or user data needed to reproduce. Other setup calls before the old outer try (preview, hair mode, pose, snapshot) should also be covered.

## Minimal fix and acceptance
One export transaction owns everything from setting exporting through all setup/bake/export, with an unconditional outer finally that always restores flags and prior render state, even if the first awaited bake rejects. Capture prior pose/living performance, eye shell visibility, hair/preview mode and material/skin state before altering them. Restore only the state that was actually changed, safely in nested finally if cleanup itself throws. Do not start a new pose or bake after unmount. Reset exporting no matter which phase fails; preserve the last successful native draft and let the ordinary guarded save path work again. Keep the current successful full-resolution GLB texture path and #582 stale-tab/ownership protection. No general rollback or disabling the quality changes.

Test actual method with a valid fixture and inject one failure at each relevant phase (groom/atlas/GLTF exporter/pose or hair setup). After every rejection:
1. exporting=false and bakeFull=false; no visual state leak; error shown, no false file success.
2. Make a new synthetic editable change. save() writes the expected owned state; pagehide works. Reopen the fixture and verify the new look exactly; no stale tab overwrite or deletion.
3. Retry successful GLB and native JSON export; verify the native character and authored appearance remain correct, including previous successful saved looks. Test standalone and MZANZI entry, active and neutral pose.
4. Failed save/export never silently navigates or overwrites another saved character. Actual prior lost character remains unverified.

Do not ship new feature work that assumes exports cannot fail. This is a narrow quality/safety fix for the local coding agent, not a request to overwrite its branch. The broader reconciliation follows.

[Exact source-method probe](character-export-failure-probe.mjs): run with absolute checkout path. It extracts glb(), writeLook() and pagehide from actual source, injects only rejection/counting storage. Observed baseline: reason Synthetic atlas rejection; exporting true; bakeFull false; before 1 commit, after rejected export 2, after subsequent edit 2, after pagehide 2; subsequentEditSkipped true, pagehideSkipped true. Convert expected failure into passing assertion for the repaired candidate.
