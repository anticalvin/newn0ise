# Character · direct manipulation, natural details and per-garment fit

**Forward development roadmap — after the current P0 visual quality, stability, and performance work.**  
Source reconciliation: main `2594472f4da91b965fdd91af8405bdb930925c2a`. Implementation brief, not a runtime patch. Reconcile against the latest branch before changing anything.

## Product goal

Both standalone Character and MZANZI use the same character builder and saved appearance. Select a face or body region and drag directly, or use the existing precise controls. The two paths must produce the exact same character, not incompatible sets of morphs. People should be able to give an adult avatar subtle individual features, tattoos and marks, and choose how existing clothes fit. In MZANZI this works when creating a character AND adjusting owned clothing through the wardrobe/mirror. The full custom clothing design and creation studio is a separate later project; no new garment designer is required here. For textile colors, material variants and pattern masks see the companion `garment-material-variants-rd.md`.

Ship in small reversible changes with identical current presets when new controls are at their original/default values.

## 1. Direct manipulation — extend Face Sculpt, don't invent another sculptor

### What exists and what actually fails

- `src/facesculpt.js:14–27` already maps four face regions (jaw/chin, nose, eyes, brows) to existing detail morphs. Selection/reframing, directional drag after an 8-pixel threshold, 140 pixels per unit, parameter rows and keyboard adjustments already update `H.S.detail` via its edit lifecycle.
- `facesculpt.js:44–50` classifies points only in horizontal/vertical bands relative to eye spacing. **Source-level reproduction:** with an eye midpoint at (0, 1.6, 0), 0.06 eye spacing, both front point (0, 1.545, +0.065) and rear point (0, 1.545, −0.105) classify as “nose.” This proves the classifier does not distinguish front from back; it is not a claim that a particular live camera click was tested.
- `facesculpt.js:58–91` raycasts the body and captures pointer input for the selected region. Outside drag orbits; cancellation currently uses the release path. Edit starts on pointer-down, so deduplicate no-change gestures and explicitly handle cancellation/exit. Preserve arrow increments and Shift fine steps.
- `src/bodysculpt.js:12–26,54–106` defines body regions, existing morph IDs, measurements, per-side linkage, Normal/Extreme bounds. It is fundamentally a slider panel. Reuse its region and range dictionary.
- `src/human.js:104–108` creates left/right target pairs where the asset supports them. Do not extrapolate bilateral capability to every facial or body parameter.
- `src/parts.js:111–122` resolves known targets and applies managed part presets. Manual changes must not silently reapply or clear a preset snapshot. Preserve untouched details and label modified presets correctly.
- `src/figure.js:127–133,164–168` generic slider changes use a 700ms history debounce, unlike Face Sculpt's explicit edit transaction. **Source-level reproduction:** drive one sustained change through two `touch()` calls separated by the debounce; two history snapshots are recorded (0 and 0.3) in a logical drag to 0.7. Correct this at the shared gesture boundary, not by globally changing unrelated draft timers.

### Implementation shape

1. Make a shared semantic picker for existing sculpt modes. Associate visible surfaces with anatomical regions using bind-space landmarks, front/back/side eligibility, surface normal and nearest valid hit. Prefer actual skinned surfaces (or visible garments mapped to the body region), not invisible geometry behind clothing. Hair, glasses, camera crop and orbit angle must not accidentally map to the opposite side. Object-local left/right stays stable while the camera rotates. Only expose regions with real authored targets.
2. Hover shows a restrained outline or point guide and explicit region/parameter label. Click/tap selects; press and move adjusts the active region via existing morph IDs and clamps. Existing rows and measurements update immediately. Map drags to appropriate width/depth/height controls. Preserve linkage, original limits and authored shape combinations; no arbitrary vertex or bone deformation.
3. One captured pointer, one edit transaction. Distinguish click from drag; suspend orbit and retain the camera/mapping until release. Commit one meaningful change on release; click/no-op creates no undo. Cancellation, lost capture, disconnect, switching modes or Escape restores the before snapshot and releases controls. Provide Reset region. Repeated continuous adjustment should not create a history entry every frame.
4. Keep exact keyboard/controller and slider alternatives. `src/gamepad.js:89–107,280` already drives a virtual cursor and focused slider steps. Integrate one semantic focus/activate/adjust action so virtual pointer and DOM events never double-commit. Controller can choose a region in a list and adjust named parameters without pixel-perfect aiming. Large targets, numeric entry, fine adjustment, focus outlines, text labels, reduced motion and clear cancel/back make this usable with mouse, touch, keyboard and controller.
5. Keep a single persisted look. `figure.js:649–667` serializes look replacement and draft staging; `human.js:824–835` coalesces expensive shape work. Coalesce preview changes during a gesture; final apply and draft commit must correspond to its final revision. Face Sculpt's `persisted()` protects borrowed pose/expression and Before-state (`facesculpt.js:164–165`). Extend that contract if body mode borrows a pose or uses comparison. Never save/export a temporary editing pose accidentally.

**First vertical slice:** jaw, nose, eyes, brows plus shoulder width, waist, hip and torso through existing supported IDs. Match the slider result exactly before exposing more regions.

## 2. Skin and marks — a single inspector for the details already supported

### Reuse the existing pigment system

`src/skinlayers.js` is substantially ahead of the UI:
- Placements and designs (`35–63`) define planar, wrapped cylinder and face presets. `makeShader` (`135–146`) reads saved tattoo placement, design, color, opacity, scale, rotation, position-related fields, mirror and text/image references. Ink already affects skin color and roughness rather than floating geometry.
- Existing UI in `figure.js:517–527` is thin: choose a placement/design, Add, Remove. Expose fields that genuinely work as a selected-mark inspector instead of creating duplicate tattoo sliders.
- `skinlayers.js:86–99` handles imported images and mono/full-color ink. Audit its cache key (currently image ID) when changing interpretation; mode/image revision must not reuse the wrong prepared bitmap.
- Face placement does not apply the same `dx/dy` as planar/cylinder branches. Implement and test offsets in the correct face frame or disable unsupported placement sliders. Never display a slider that silently does nothing.
- Existing scars (`213–217`) carry position, length, rotation, kind and opacity; there are procedural seeded moles, freckles and veins. There is no equivalent full authoring inspector for individual scars/birthmarks.

### Add a clean “Skin & marks” tab

- Tattoo list: choose, duplicate/delete, edit actual ink color, opacity, rotation, scale, position and mirror when supported. Reset to the preset's defaults. Ink reads as pigment following pore texture/curvature, with natural fading. No sticker edge, accidental emission or plastic gloss. Changes remain in existing `S.tattoos` / `S.skinx` state.
- Scars / birthmarks / moles: create and select small individual marks. Start with authored existing scar variants plus natural birthmark/mole shapes; constrained size, softness, opacity, hue, position and rotation. Stable IDs and bind-space surface anchors (triangle+barycentric position or appropriate authored anatomical/UV anchor), not absolute posed world coordinates. Marks follow morph, expression, pose and animation. Surface placement is a separate selected tool, not an ambiguous sculpt gesture.
- Natural adult anatomical pigment details, including subtle nipple/areola tone/variation, belong in the same neutral material editor, not sexualized presentation or a second mesh system. Use existing material/atlas with an anatomically localized pigment mask calibrated relative to the avatar's chosen skin tone, not a uniform red/dark stamp. Optional adult customization may be saved in the shared appearance state. Use authoritative resolved age before enabling/applying adult-specific controls; the visible Age slider is insufficient (existing presets/imports can contain younger characters). Do not automatically undress avatars, expose covered parts or add suggestive camera framing. On underage presets/imports, adult-only controls remain unavailable and their new pigment detail inactive. Appropriate covered wardrobe remains the MZANZI default; shared storage is not an instruction to reveal covered anatomy.
- Personal art import stays local under existing dimension/data/format limits; do not upload source images automatically or publish them to other players. Validate parameter and image inputs and show quota/unsupported-format feedback. Preserve old looks.

### Render/export contract

The existing UV bake (`skinlayers.js:265–304`) works in chunks and dilates UV islands. Retain the same atlas, seam logic and material pipeline. Broaden its revision/cache key so shape, ink image/mode, pigment, marks, quality tier and appearance cannot publish stale textures. Use lower-cost previews during motion where justified, finish the matching bake after release and keep the last valid map visible. Export waits for the correct revision. Compare actual rendered texture and mesh at fixed camera/light; marks should not swim or duplicate across mirrored UV seams.

## 3. Fit and limited positioning — BOTH Character and MZANZI

### Existing foundations

- `src/wear.js` already has Fitted/Regular/Relaxed ease presets and a Tee beta using drafted garment geometry, rib collar and body-dependent refit sequence. `src/garment.js:162+,199,221–236` calculates body profile and garment/chest ease. Reuse those semantics where applicable.
- Cloth simulation controls in `figure.js:554–557` and `src/hx/cloth-live.js` change dynamic constraint looseness/ease and material behavior. This is **not** durable per-item fit on its own.
- Default wardrobe proxies adapt to the body through `src/human.js` proxy-update paths. A native garment fit improvement belongs in this shared path, not one-off scale. Preserve UV seams, weld groups, skeleton weights, authored materials and body mask coherence.
- In MZANZI, `projects/templates/open-world/belongings.js:79–86` has outfit/mirror preview and Keep/Cancel; `daily.js:147–158` merges outfit/tint/hair into the look and swaps serialized character template. `src/core/builderchars.js:73–86` loads matching builder geometry in runtime. This is the seam for basic clothing customization; no duplicate inventory system.
- Character and launcher already have a native look handoff (`figure.js:823–825`, `n0.mzanzi.custom.v1`) and `builderchars.userLook` uses the saved look. Place supported fit semantics in it.

### The feature

For an existing clothing item, Fitted / Original / Relaxed, optional fine slider, a few **garment-specific** limited adjustments: e.g. waistband rise/hem height, sleeve length, cuff position, or small sensible placement offsets where the asset supports them. Not arbitrary translate/rotate/scale through the body. Do not expose controls unsupported by a particular garment.

Store optional bounded per-item/asset and wardrobe-slot fit data (ease, allowed position fields). Stable garment instance/wardrobe key + asset ID ensure distinct owned items don't accidentally change together. Semantic ease/offset tied to garment and body profile, not actor scale. Absent optional data = exact current silhouette. New controls affect fit only, never body measurements, ownership, inventory quantity or style design.

- In both standalone builder and MZANZI create-character route, select item and preview fit/position in shared UI. In game add simple fit controls to existing wardrobe/mirror, save only on Keep. Cancel restores exactly. Controller/keyboard reach every supported option.
- Existing proxy-derived clothing and alternate drafted Tee are separate existing geometry backends under one fit-value contract. Do not force the Tee beta or live cloth solver onto every garment. Static fit must work in game/export without new cloth simulation for every NPC.
- Resolve collar/neck, waistband/shirt and jeans/shoe/cuff stacking together in a bounded layer-aware pass. Retain tucked/untucked silhouettes; handle tall boots and open garments. Test actual triangle crossing, pinning and seams in Normal and motion poses. Never “solve” intersections with body inflation, global offsets, UV tears or deletion of visible garment pieces. Previous age/fit experiments regressed elsewhere; require full outfit/body-shape comparisons, not one overlap metric.
- Complete custom fabric/pattern drafting, new clothes, arbitrary pattern panels and creation tools are a **separate future milestone**, not an exclusion of the basic fit tools in MZANZI.

## 4. One saved model and one set of tests

Native `.n0character` v3 `H.exportCharacter()` (`human.js:922–939`) includes an authoritative full look. Existing import/load, draft and character swap carry the optional fields. Migrate older saves with defaults; sanitize public payloads, supported IDs and values. Existing file/preset semantics and game ownership remain. Native JSON is editable; GLB should bake the correct visual outcome/geometry, but is not fully editable native data unless that data is actually included/imported. Existing GLB export (`figure.js:686–688`) waits look/groom readiness; extend it to the correct preview-independent fit/skin revision.

### Ship ordering and gates

| Stage | Deliverable | Evidence before moving on |
|---|---|---|
| P0 prerequisite | Current graphics, stability, pose, hair, outfit and input work | Same matched-camera renders and baseline frame/interaction quality; unresolved live save/handoff defects first |
| P1 | Expand Face Sculpt to shared face/body picker + edit transactions | Actual front/profile/rear targeting, gesture = slider, one undo/redo per drag, correct cancel/no-op |
| P2 | Shared Skin & marks inspector exposing tattoo controls first, then anchored scar/birthmark/pigment detail | Native save/import/preview/GLB, anchors follow morph and pose, age guard, material and personal art limits |
| P3 | Existing-garment fit/position in BOTH contexts, mirror Keep/Cancel | Neutral/motion outfit matrix, no increased intersections/seam breaks, same fit after new city/restart/export/import |
| P4 research | Wider region coverage, localized material/garment refinement | Measured improvement, distinct presets remain, no performance cliff; custom garment creation remains separate |

### Regression script and visual acceptance

- Freeze two defaults plus different body-shape presets, neutral and motion poses, original/changed appearance, tier, camera and light. Front, left/right profile, 3/4 and rear; close views of marks and collars/waist/cuffs; inspect real runtime and actual exported geometry. Low fallback/offline geometry diagnostic is not a high-tier browser screenshot.
- 3-second drag crossing debounce, tap/no-op, direction change, cancel, lost pointer, mode exit, controller disconnect/reconnect, page/viewport interruption, undo/redo. Exactly one history edit and same morph values as numeric sliders. Desktop, 390px/touch, keyboard and controller; no double-commit or unwanted orbit.
- Front and rear hit tests on same screen-height target. Side-aware picker follows anatomy, not screen axes. Blocked surfaces don't unexpectedly select hidden anatomy. Verify linked/unlocked controls and both bounds.
- Create/edit several ordinary tattoo/mark variants, rotate/fade, change shape/expression/pose, save/reopen, export/re-import native. Test image tint/full-color cache and stale async completions. New adult-only controls disabled/inactive on younger states; normal adult appearance/clothing stay intact.
- Change fit on separate wardrobe items, Keep one and Cancel another, switch outfit/city, reload and return from MZANZI to shared editor. Fit of same item survives; another item/player body unchanged. At original/default exact baseline geometry/materials remain. No increased crossings, colliding collar/waist/cuff, disconnected seams or body exposure at tested morph/pose extremes.
- Compare frame timings, input-to-preview delay and rebuild count against same current device/tier. Coalesce interactive geometry/material work and verify final bake; don't claim arbitrary targets without measurement. Existing launcher, save and recovery flows pass baseline tests.

One phase at a time in small owned PRs. Source and automation tests are necessary but not a substitute for actual browser/device/controller QA. Each phase should be reversible without losing existing appearances.
