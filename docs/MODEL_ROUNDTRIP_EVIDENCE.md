# Lab → 3D → CLI round trip: what was checked, and how to repeat it

Everything below was run on one Mac (Apple silicon, Node 22.17, the in-app browser pane). "Emulated" means the pane's viewport was set to 390×664 with a touch user agent; it was not a real iPhone, not WebKit, and the GLB was not opened in Blender.

## Phone workflow (emulated 390×664, no code typed)
Lab closed path → **Make 3D body** → rounded body selected in 3D → Model tab: **Add eye** (inset), **Add plus** (raise, sits on the eye), **Mirror** the eye → **Dither the body only** → move the key light → **Fit to circle**, **Save PNG**.
Observed: 3 parts (cloth, eye, plus), eyes and plus solid while the cloth dithered; PNG 512×512 with transparent corners and 0 opaque pixels outside the inscribed circle; moving the key light changed 21,075 pixels and the light-dot share went 61% → 25%. The preview stayed visible above the inspector throughout. Not covered: pinch/drag on a real touchscreen, WebKit.

## Reciprocal workflow
1. Build the bundle in Lab (Create in 3D) or with the CLI (`node tools/model.mjs bundle.json --project out.zip`), reopen the project (`__studio.loadProject`, or the 3D page's Open): same parts, same ids. Covered by `tools/model-handoff-test.mjs`.
2. Change fold depth or the outline in Lab (**Update linked object**): the 3D page shows **New outline from Lab** with the size change and any attachments that no longer fit; nothing has changed until **Apply update**. Place, camera, colours and looks stay put (object position was changed by hand before the update and stayed). Covered by `tools/model-update-test.mjs` and checked in the browser.
3. Edit one eye by hand (its sliders, or tap to place), then press undo once: the whole update goes back (outline, script and attachments) and redo brings it forward. Checked in the browser (outline 1.1 → 1.155 → 1.1 → 1.155).

What survives each output:
| Output | Keeps | Loses |
|---|---|---|
| Native project (.zip) | script, volume settings, held attachments and their reasons, object place, looks (Surface shader incl. parts), part ids | the transient Lab tab (not needed) |
| PNG from Square picture | what the viewport draws incl. Dither, transparent background | everything editable |
| Plain GLB | meshes, node names (part ids), material colours, shared geometry | Surface shader looks, inserts as editable shapes, update links |

## Scale: the kitchen example (`npm run evidence:model`)
One edit (chair leg 0.04 → 0.07 in the shared chair definition) thickens all four chairs (frame volume 5.57 → 15.20 L each); a local override on `chair_2` (`mat("red chair", …)`) stays on that chair only, before and after. Sharing builds 12 meshes instead of 22. Timings on this machine: cold build ≈ 25 ms, linked change rebuild ≈ 25 ms, the same script again from the agent cache 0 ms, GLB export ≈ 6 ms (66 KB). The nothing-shared variant builds in about the same time at this size, so the saving shown is geometry (10 fewer meshes) and the cache hit, not seconds. No before/after against the pre-assembly code was taken (it is merged; a second checkout would cost disk).

## Regression gates (exact commands)
```
PATH=$HOME/.nvm/versions/node/v22.17.0/bin:$PATH
npm run test:model          # 97 tests: handoff, volume, inserts, surface scope, updates, assemblies, lint
npm run check:cycles
node tools/model-evidence.mjs
```
Mapped gates: numeric-leading and duplicate names (`model-handoff-test`: `p_01_…`, `name 2`); invalid contours (`model-volume-test`: open, bowtie, zero area, too few points); missing anchors (assembly tests); last-good preview on a failed build (`model-update-test`, panel keeps the last good shape); saved file reopening (`model-handoff-test`); unsupported viewport/shader (`?gl=off` on the 3D page: object still created, Square picture and Render explain themselves).

## Short capture set (to re-take by hand)
1. 390×664: Lab path → Make 3D body (Front and Three-quarter views). 2. Eye + plus + mirror. 3. Dither the body only, with the Applies-to line. 4. Fit to circle with the guide, then the saved PNG on a checkerboard. 5. New outline from Lab card with one attachment held. 6. After undo.
