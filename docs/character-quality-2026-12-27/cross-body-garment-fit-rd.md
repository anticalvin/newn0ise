# Neutral garment shape, individual body support — cross-body trousers fit
**2026-12-27 · Implementation-agent handoff / R&D only**

## User's design contract
Every person should be able to wear the same men's/women's separates. The authored clothing must not include an anatomical projection that assumes a particular pelvis; the **current individual's body geometry** should supply support. The garment should retain the actual cut, material thickness/ease, placket, stitched seams, crease, folds and drape. On a different body, these must fit naturally. Do not force everyone to one flattened pelvis, substitute a gendered garment, add a binary male/female toggle, reduce anatomical variation, shrink the entire garment, or use a body mask to hide a bad outer silhouette. Treat garment geometry as neutral in itself, not as a model of anatomy. This is nonsexual fashion/fit work.

## 1. Current code and actual assets audited
Pinned source **9c9ac49c3b0e923fab811eb65ec90fb2f9ff5682** (merged #588/#589), `src/human.js` git blob **46beb74571dd4b33a5448cec245166fb4a1a0619**. The audit used that exact source, not a stale runtime. This checkout was sparse, so the packed assets came from an existing full checkout with identical `assets/human` tree **6af4432fe855c4d5975a8bcbb29b04d1ccc32fed** and clean asset paths; the packed library identifies all 235 items. Source and models unchanged.

Representative affected `punkduck_male_classic_jeans` (existing packed author/credit record is the source authority), alongside `elvs_male_trouser`, `elvs_male_trouser_short_1`, and optional neutral comparison `elvs_jeans_straight_leg`. All distinct imported fitted meshes. IDs are exact; use their existing packed records, don't make new inventory items.

### Two causes, not a hair/body shader or simply a clothing texture
- L147–166 `weights(S)`: the clothed body already gets a continuous morphology-weighted front support target `pelvis/bulge-incr` proportionally to `g.male` (not a selection of men's trousers). Actual probes on g=0, .5, 1 report no weight, .5, and 1 respectively. This explains natural differences in underlying support geometry, but **cannot explain an excess front shell on a g=0 body**. User's request is no baked projection in clothes; preserve body state and the person's individual morphology, not extra pants volume keyed to gender. Do not add another gender-coded modifier. If a future detailed body support control is needed, that is a separate body-system design, not a clothing patch.
- L390–423 `bindTo` / `shapeOf` / `keepShape`: original `A.off` and fitted weights follow body vertices, but they retain local authored garment offset features. `shapeOf` treats all positive source body-normal clearance `d0` as minimum retained clearance (`min(max(d0,.012),.05)`, values in dm) regardless of which clearance is intentional ease and which is anatomical imprint. `keepShape` smooths positional deformation, then pushes vertices outward if they are below that minimum; no analogous relief for surplus original shape. Details/rigid connected pieces need preservation, but the front panel with anatomical imprint does not deserve an unconditional volume floor.
- L389 typo remains: `loadFitRefs(){ … age:25 … }` despite source ages normalized to 0..1 (`ageFromYears(25)===.5`). It causes each of these four garment types to choose reference 0 (generic base) rather than a proper young adult reference. This is a valid isolated bug to resolve later **with cross-layer testing**. The proposed age-only probe below shows it helps 3 cuts and worsens one; cannot be a blanket fix.
- L466–540 `proxyUpdate`: binding to actual morph P → shape preservation → opening relaxation → conversion into metres → shirt-over-waist logic → normals/shell lift. These stages can change an originally exaggerated front contour. Existing 4.2 mm shell lift (unless asset override) and local opening factor are separate; don't delete them globally to hide this issue.
- L563 `bodyHide()`: hides covered faces with a three-ring skin tuck, not outer garment geometry. At the specific sampled front plane in all 96 fixtures below, visible-body triangles never project in front of the pants by more than 2 mm; the measured odd shape is the clothed surface. Removing more body faces cannot fix it. Grid absence of visible protrusion is not proof throughout limbs/waist/cuffs.

## 2. Actual reproducible evidence in a no-WebGL, real-source fixture
`cross-body-fit-evidence/probe.py` bundles actual createHuman and its three.js skinning; data-only headless Chromium uses real packed assets, no gameplay mocks. Instrumentation captures raw proxy binding, post-`keepShape`, final rest and posed mesh vertices, exact triangle indices, current full versus hidden body faces, chosen ref index and actual bone landmarks. The fully clothed fixture wears existing tucked T-shirt `toigo_basic_tucked_t-shirt` and existing low sneakers `punkduck_comfortable_sneakers`, deliberately bypassing untucked waist rule to isolate the pants. Neutral adult 175cm matched gender=0, .5, 1 (all other weight/muscle/age/etc fixed), each wears all four bottoms; real Sienna and Jules also wear classic jeans and shorts. 16 combinations × 3 actual Normal/A-pose/Walk poses = **48 baseline exports** and **48 age-reference-only measurements**, all 16+16 rig validations successful; not a GPU-render or controller test.

Metric is forward Z depth separation from actual body triangle intersection at the same XY ray in the central 72 mm fabric panel across 25 pelvis-relative heights. 7 central samples per height (175 in fully sampled A-pose), neighboring +/-70 mm panels compare intentional fullness. It is **projected cloth clearance, not a physical nearest-point or anatomy size measurement**. For posed samples use actual posed hip anchors and mesh positions; for raw vs kept, use exact rest-frame cloth and body. Exclude points covered by top in final query. Center-vs-side metric subtracts mean bilateral adjacent clearance at the same height. Greater central surplus than adjacent panel is evidence of localized imprint, not a universal threshold or proof all loose clothes are bad.

### Baseline A-pose p95 clearance, mm (larger is not inherently wrong; compare same cut)
| Actual body | Male classic jeans | Male plain trouser | Male shorts | Straight-leg comparison |
|---|---:|---:|---:|---:|
| 175cm female morph (g=0) | **64.2** | 28.3 | 30.0 | 28.6 |
| 175cm intermediate (g=.5) | **58.2** | 25.7 | 28.2 | 25.7 |
| 175cm male morph (g=1) | **51.4** | 24.3 | 24.0 | 24.3 |
| Sienna | **63.4** | not sampled | 30.6 | not sampled |
| Jules | **50.4** | not sampled | 23.9 | not sampled |

For classic jeans the localized center-vs-side p95 excess is 26.2 / 19.0 / 14.4 mm for female/intermediate/male. Sienna 29.6 mm, Jules 12.5 mm. On Sienna individual max forward clearance 75.2mm. These are substantial cut-specific surplus front panel measurements on actual g=0 and g=1 bodies alike. Positive controls other cuts look different without changing body or top. All 48 baseline poses have zero sampled visible underlying-body protrusions after hide masks. Changing body shape from g=0 to g=1 is not the solution.

### Source-stage comparison isolates contribution
| Same classic-jeans case | Raw bind p95 | Post-keepShape p95 | Final actual garment p95 |
|---|---:|---:|---:|
| Neutral 175cm female | **46.2** | 59.3 | **64.2** |
| Neutral 175cm intermediate | 48.9 | 53.3 | 58.2 |
| Neutral 175cm male | **51.1** | 45.8 | 51.4 |
| Sienna | 45.6 | 58.3 | 63.4 |
| Jules | 51.3 | 45.2 | 50.4 |

Raw source has surplus before the generic shape-preservation stage; shape preservation adds further local clearance on cross-fit female morph. Final shell adds further clearance but is not primary cause. Same female body's ordinary trousers raw p95 18.7, post keep 23.8, final 28.3; shorts raw 19.9, post keep 23.9, final 30.0. Classic jeans' greater surplus is asset-specific, NOT reason to erase all positive garment clearance.

Classic jeans p95 persists across actual Normal/Walk (female 63.5/64.5, intermediate 58.0/57.3, male 51.1/51.6; Sienna62.8/63.2). No basis to patch animation or body opacity. Face normals/materals not tested by this metric.

**Visual evidence:** `actual-clothed-fit-contact.png` shows the actual posed, fully clothed meshes (same body/garment IDs, matched front/profile, neutral clay CPU renderer and stable camera; only post-hide visible body faces, no intrinsic support geometry rendered). Classic jeans carry the central forward contour and crease independent of avatar; same female body with straight-leg comparison demonstrates markedly different panel fit. This is geometric QA, not current live WebGL material fidelity, not a corrected release.

### Isolated age-reference candidate: held, not a fix
Separate bundled run changed precisely `age:25` to `age:ageFromYears(25)` inside `loadFitRefs` only. Corrected ref index switches from 0 to 2 for classic, plain trousers, straight jeans; shorts choose 1. Same 48 cases, all validated.

| Case | Before p95, mm | Age-only p95, mm |
|---|---:|---:|
| Female classic jeans | 64.2 | 50.3 |
| Intermediate classic jeans | 58.2 | 44.0 |
| Male classic jeans | 51.4 | 37.0 |
| Sienna classic jeans | 63.4 | 51.3 |
| Jules classic jeans | 50.4 | 37.0 |
| Female shorts | 30.0 | **34.9** |
| Intermediate shorts | 28.2 | **31.9** |
| Male shorts | 24.0 | **28.3** |
| Sienna shorts | 30.6 | **35.2** |
| Jules shorts | 23.9 | **27.6** |

Age-reference fix helps some contours but worsens localized front excess for the whole tested shorts group (male p95 excess versus sides 10.0→14.0mm). Prior age-only waist/jeans/cuff campaign also found real new garment/garment intersections. No recommendation to land global age normalization alone or to choose generic ref 0 deliberately forever. No patch produced.

## 3. Implement in small, auditable layers — agent task, not runtime change here
**A. Start with true neutral fitted source for one cut.** Identify/retain exact raw assets and license linkage for `punkduck_male_classic_jeans`. In native Blender/MPFB edit the local front fabric panel on non-anatomically sculpted neutral reference (use neutral pelvis support envelope, not a baked "female" replacement). Preserve crease direction, fly/zip seam, button/pockets, fabric width/pleat/drape, waistband/hips/thigh/cuff and seam topology. Keep material/sewing allowance. Compare both sides of panel; no blanket flatten or removal of crease. Re-export the same true fitted MHCLO/OBJ shape via MakeClothes, rebind weights/offsets, preserve UVs and authored look, exact ID and existing outfit selection, upstream attribution and modified version. This is authored garment correction, no hidden anatomy-specific geometry in either men's or women's clothing. Start one model, then shared intake quality rule on all shorts/trousers/other pants whose actual shape fails; not gender-based exclusion or substitution, no mass edit before evidence.

**B. Make fit reference and clearance policy describe fabric, not gender.** Keep geometry that is intentional: waistband, seat, crotch seam, fly, pockets, pleat, rise, leg width; encode local reviewed front ease/relief region on garment mesh (vertex-weight mask in welded source ID space, matching interior/outer seam vertices together) and minimum nonnegative fabric clearance, optional authored ease envelope. At refit, compare predicted neutral cloth to *actual current local body geometry* from morph P, using closest surface/triangle normals with valid reference and coherent boundaries. Use contact to prevent penetration (one-sided support) and retain authored fabric ease/drape away from contact. If the neutral front panel is still unsupported above plausible ease, allow localized inward relief on weighted region, bounded by actual body+cloth clearance. Never force inward beyond actual support or shrink flank/seat/cuffs/waist; use actual closest surfaces and explicit ease field, not `gender===female`, `base`, a body-size guess, forced anatomical target value, or hard global distance cap. Rigid buttons/fly details follow corrected parent panel; update normals welded across UV splits; preserve per-piece offset/material-specific construction.

**C. Separate ref age bug and existing layer fixes.** Fix reference age in an independent experiment with correct normalized age, not the first repair. Evaluate actual mesh pairing before merge. Keep previous proven narrow waist-layer correction candidate separate; rejected cuff radial-expansion trial remains rejected. Do not change skin, portrait shader, mask defaults, beard, hair, pose, crouch/play state, or unrelated defaults to obtain one nicer screenshot. Preserve user character edits and persistent item IDs.

**D. In the larger clothing expansion** accept newly imported men/women separates as genuinely cross-fit if the actual chosen body supports the item without baked anatomy-dependent projection. Add fit/ease review to import pipeline, per-item native source garment support classification, not male/female blocking, and compare multi-body geometry before publishing catalog entries. No global transformation inferred from garment name or sex tag.

## 4. Test gate for the implementation agent
- Re-run the exact 16 × 3 baseline cases after a single asset correction, plus same men's shorts/trouser and straightleg negatives, Sienna/Jules, neutral intermediate, lean/broad/heavy, tall/short, distinct hip proportions. At least add seated and walking animation frames, A-pose, Normal. Test positive support (body locally larger) and negative (smaller) within same garment; smooth interpolation on continuous morph changes, no sharp divide.
- Local anatomy-imprinted projection should disappear on *all* bodies. Compare actual mesh central excess and body-normal clearance against the item's authored neutral panel/reference, preserve cut-specific looseness. Ensure no new intersections with actual body, no extra hidden body triangles in visible areas. Watch full-triangle overlaps and samples around center/flank/seams, not just vertices. Quantitative target for this specific classic-jeans audit: materially reduce localized unsupported center excess across all bodies, with no increase in other regions' intersections and preserve intentionally loose fit; do not hardcode the comparison cut's 20–30mm values as universal limit. Center gap measured along rays, not true perpendicular cloth separation. Keep measurement and full front/profile/rear actual rendered checks.
- Pair shirt/jeans and shoe/cuff configurations: tucked fixture isolates this diagnosis, then real untucked `elvs_male_logo_tshirt1`, `elvs_crude_t-shirt_male`, short/cropped/open top, jacket and both low/high footwear. Test no changed silhouette/position beyond intentionally edited garment region, no UV weld split, no material loss. Verify waist, hem, cuffs and shoes do not newly intersect; don't compensate by changing body or neighboring geometry. Use previous true triangle pair tooling, not all-points waist shrink. Keep boots and cuff style unchanged.
- Save/reopen previous Jules and Sienna looks; choose same pants, adjust body continuously, remove/re-equip, rapid changes, export, Custom and MZANZI launcher/player. New source keeps old IDs/texture appearance and original author credit. If actual browser with WebGL is available, inspect native material and animations. Offline mesh exports prove geometry; they do not prove app/controller rendering/final gameplay comfort. User's experience is release gate, not just passing `validate()` skeleton.

## 5. Reproduction and delivery
Companion files under `cross-body-fit-evidence/`:
- `probe.py` (read-only source, instrumentation in its own esbuild bundle; optional age-fixed mode for diagnostics only)
- `profile-metrics.py`, `metrics-before.json`, `metrics-age-fixed.json` (compact)
- `render-clothed-fit.py`, `actual-clothed-fit-contact.png` (neutral actual geometry only)

Run on a complete intended source checkout with same assets and Python Playwright/NumPy/PIL + repo esbuild/three dependencies; Chromium path optional if Playwright installed its own. For a sparse source tree, provide matching complete asset checkout:
```bash
export CLOTH_ASSET_ROOT=/path/to/full-checkout
export CLOTH_CHROME_BIN=/path/to/chrome-headless-shell   # optional
# TMPDIR can be a private local writable workspace directory, especially on constrained cloud computers.
mkdir -p /tmp/garment-workdir
TMPDIR=/tmp/garment-workdir python -u cross-body-fit-evidence/probe.py /path/to/source before
TMPDIR=/tmp/garment-workdir python -u cross-body-fit-evidence/probe.py /path/to/source age-fixed
python cross-body-fit-evidence/profile-metrics.py before > cross-body-fit-evidence/metrics-before.json
python cross-body-fit-evidence/profile-metrics.py age-fixed > cross-body-fit-evidence/metrics-age-fixed.json
python cross-body-fit-evidence/render-clothed-fit.py
```
Initial browser run filled shared /tmp and stopped after two fixtures; remaining ran in private workspace temp dir with no other files deleted, all 16 completed. All actual data-only geometry tests ran, live app browser/WebGL not exercised. **Do not commit generated raw pose JSONs, temporary bytes, native-bundle.js, or browser profiles**. Compact results, brief, probe script and diagnostic clothed contact sheet are enough. No actual source/asset edits, runtime patch, commit, push, or release made by R&D.
