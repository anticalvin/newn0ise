# Character R&D — Soaked must preserve independently authored hair and skin
**P1 appearance-state integrity · docs-only · 2026-12-28**

Reviewed latest Git main `e84aaf968746881cd7626dc6ecf3d21643ff0e18`. All 22 imported/read source blobs in the native fixture match that tree. Open #695's changed file list has no Figure, Human, skin, cloth or hair source. This is separate from the built-in-graphic native export regression (#698), prior hairline/strand/tip geometry work, pore/eye shaders, and haircut-regrow ownership. Do not disturb the current improved hairstyles, curl quality, materials, user draft recovery or underlying cloth wet appearance.

## Why this matters
Soaked is an attractive full-character wet look feature. However, the control permanently replaces separately chosen **Clumping**, **Hair Wetness**, and **Sweat** settings. Returning to zero or double-clicking the Soaked label to reset does not restore the previous appearance. An innocent lighting/style experiment therefore alters the saved character, including the curl clumping that the user specifically praised and fine-tuned. The dedicated hair and skin sliders can also display old values immediately after Soaked modifies their underlying values.

This is not a claim that the artistic wet look is poor. Keep it beautiful and coordinated; separate the effect from the user's authored appearance.

## Exact current mechanism
- `src/figure.js:188–195` defines the shared slider: range input, numeric field and double-click reset run the same setter. It calls `writeLook()` before awaited non-preview apply, then `save()` and bump. The draft writer at 135–142 commits the current editable state.
- `src/figure.js:461,467,471` sets individual Hair Wetness and Clumping within `hair.fx`, using current HAIRFX defaults when absent. The separate Sweat slider at 589 writes `skinx.sweat`.
- `src/figure.js:584`, the new Soaked callback, writes `S.wet=v`, replaces `skinx.sweat=v*.9`, and copies `hair.fx` with `wet:v` and `clump:Math.max(HAIRFX.clump??0,v*.85)`. The latter uses the **default** .3, not the chosen clumping baseline. No mask or recovery layer exists; turning it off writes `wet=0, clump=.3, sweat=0`. Existing slider elements are not updated or rebuilt by this callback.
- `src/hx/hair-gpu.js:14,119` defines HAIRFX clump=.3 and wet=0; the native effective FX merge reads the overwritten values. At 417–428 the strand shader already adjusts curl, frizz, volume, shine and the effective clump using wetness itself; don't accidentally apply its wet-dependent grouping twice.
- `src/human.js:802` passes `S.wet` into cloth `clWet`. At 957, skin shader `uLife` uses clamped `skinx.sweat`. `src/clothshade.js:94,100,103` applies variable color darkening, lower roughness and less fuzz; `src/portrait.js:155–157` computes wet film/beads. The art can remain unchanged while ownership is repaired.

## Native measured test
The accompanying probe executes the exact Figure slider implementation and Soaked, individual Wetness/Clumping, Sweat callbacks; actual imported Human DEFAULT, HAIRFX and native GPU `fxOf`; the exact Human cloth/skin shader-input expressions; actual source `writeLook`/`save` and native `draftStore` with simulated storage, including a fresh store startup after each operation. DOM controls and Human apply/render sinks are instrumented, not an actual browser/GPU or existing user storage. Two body presets, identical tests each. No real user edits or stored characters are accessed.

| Scene input (wet/clump/sweat) | Soaked=1 | Reset Soaked=0, reopened native draft |
|---|---|---|
| Light custom: .12/.08/.16 | 1/.85/.90 | **0/.30/0** (all three changed) |
| Heavy custom: .38/.92/.70 | 1/.85/.90 | **0/.30/0** (all three changed) |
| Default: 0/.30/0 | 1/.85/.90 | 0/.30/0 (visual default retained, explicit fields now written) |

Both light and heavy custom inputs keep unrelated Curl, Frizz and Freckles intact. At full soak the instrumented native UI range values for the individual three exposed controls still read their initial values even as shader inputs/state change; the native callback neither refreshes nor invalidates them. That is a stale-widget observation in the source fixture, not a full page/browser claim.

Second path: Soaked=.8 via numeric field, then individual Clumping=.15, Wetness=.05 and Sweat=.1. Cloth uniform remains .8, skin input=.1, hair inputs=.05/.15, with Soaked still .8. Sending the **same** .8 Soaked range input then replaces all three user edits: hair .8/.68 and skin .72, and the changed look reopens from the draft. The fixture checks both body presets, three gesture methods (range, numeric, double-click), actual write/save counters, and fresh native startup. Eight recorded scenario rows; four custom reset losses, two default controls, two same-value reapply losses.

## Implementation ownership and acceptance
1. Treat Soaked as a separate persisted whole-character modifier, not a destructive preset. Retain manual hair wet/clump and skin sweat as independently authored base values. Resolve the effective appearance once where the renderer consumes them; bound values to supported ranges. The full-soak target should maintain the coordinated original art and preserve intrinsic high clumping rather than reduce it. The native shader already receives wetness when computing grouping, lighting and shape, so calibrate in side-by-side renders; avoid stacking duplicated wet contributions.
2. When Soaked returns to zero, every manual value and unrelated visual setting must match the original exactly. If a user changes manual settings while soaked, those updated underlying choices should survive drying. Label the independent sliders accurately (base vs effective), show the current effective state if useful, keep range and numeric input consistent, support undo/redo per gesture and prevent stale values.
3. Use one shared effective-state resolver across preview, portrait, Core/MZANZI material clones, cloth and rest/current-pose GLB workflows where wet appearance is supported. If a tier lacks wet shading, it must retain manual settings without silently changing them. Keep all appearance fields and the global overlay serializable; no giant baked texture just to transfer a numeric modifier.
4. A legacy look only stores already-modified values; do not guess what a prior user's dry hair/clump/sweat had been. Preserve that look on migration; establish explicit future ownership and make reset meaning transparent. Exercise older saved looks, refresh while soaked, change manual controls after reload, dry, export/reimport, and original skin/hair/wardrobe preservation with current draft revision protections.
5. Release gate: both body types, short and long curly/tied hair, high and phone/low tiers, several cloth materials; sample Soaked 0/.25/.8/1 against manually low/high/default clump and independent hair wet/sweat. Actual browser screenshots front, profile and back under studio and harsh lighting. Verify original controls, skin tint, freckles, curl geometry, hairline and garment material settings survive. Test draft startup and current native file roundtrip; no full appearance rebuild from a stale asynchronous slider. This issue does not justify a global hair or cloth shader rewrite.

Reproduce from a checkout with Node 24:
```sh
node docs/character-quality-2026-12-27/wet-look-ownership-probe.mjs . > /tmp/wet-look-ownership-observed.json
```
The supplied probe asserts present broken behavior; invert the four loss and two same-value assertions after the fix and enforce the intended ownership contract instead. The source-only run used `penthouse-release` as the checkout argument; all imports were independently compared to current main, not assumed from its folder name. JSON contains the exact Git blob SHA-1 values. This is a documented native source reproduction, not a visual QA pass.
