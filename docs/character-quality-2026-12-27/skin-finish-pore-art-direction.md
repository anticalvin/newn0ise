# Character R&D — beautifully finished skin, not peppered skin
**Agent handoff only. No runtime patch.** Audited source at main `5dec84ee1b3f5dba47dc90a1bf76ca0ec6e513d2` (#591, documentation), identical `src/` to #588 runtime merge `8d3c2c2c2c68dde82218802ef783e19f751b3aae`, version `0bd42704c9`. Do not roll back #588 or apply older R&D prototypes wholesale. Reconcile with the active local implementation agent's current branch first. P0 draft/save/recovery and export-failure notes remain higher priority.

## The visual brief

Let the creator intentionally choose between **Smooth**, **Dewy** (glassy, editorial), and **Detailed Pores** (realistic but polished, believable game character). These are finish options for the same person, not different identities or quality tiers. A clean portrait should show subsurface color, soft transitions, depth in the nose/cheek/lips, varied local roughness, and fine texture where the camera resolves it. A close-up should reveal small relief when light grazes across it, not tattoo-like black dots set in every millimetre of the face. Dewy should look luminous, not sweaty plastic or an oily wax mannequin. Smooth can be fine-grained and flattering without blurring identity, face shape, age, freckles, moles, facial hair, scars, makeup or tattoos. Dark and light skin are equally entitled to all styles; this is style, not skin tone or ethnicity.

The creator describes visible dark pore dots / much gloss in some lighting; this is the report, not an observed independent face render in this lane. Source and isolated actual texture measurements below show why this appearance *can* occur. Evaluate actual current screenshots with the local agent before tuning, and keep their unmodified capture alongside each candidate.

## 1. What the current engine actually does

| Source | Current behaviour | Design implication |
| --- | --- | --- |
| `src/portrait.js:15–55` `skinDetailTex` | 45 mm repeatable deterministic RGBA tile, reference spacing 1.05 mm; pore pits R, furrow/plate G, lines B, pore cavity A. `512` and `1024` tile textures with mipmaps, linear filtering, anisotropy 8, NoColorSpace. Close texture density is already high. | Do not simply add millions of pores or a heavier texture. The issue is perceived contrast and coordinated layers. |
| `portrait.js:62–94` | Per-vertex `skinZone` strength and scale. Head largely strength 1, nose +6%, cheek +6%, forehead finer, lid attenuation up to 90%, neck taper. Body default .5; scale .9–1.12 in facial regions. The old approximate lip mask is multiplied by zero intentionally-ish after canonical lip mask moved into new shader; do not revive that old, misplaced mask. | Need nuanced chin/nose/inner cheek vs outer cheek/temple variation, not uniform pepper on whole face. Preserve the canonical `faceBase` lip/eye/scalp masks. |
| `portrait.js:109–135,172–184,191` | Same cavity `skCav` debits diffuse RGB, darkens local specular, increases roughness, suppresses coat; the height channels also perturb the normal. A separate mesh cavity `vCav` adds more warm shadow to base and reduces direct + indirect light. | Separate pore coloration from relief and roughness rather than deleting the texture. The structural concavities belong to the mesh; nostrils and creases still need depth. |
| `portrait.js:131,173,191`; `human.js:180–184,887–918` | High/Cinematic hard-code roughness .56, sheen .14, clearcoat .10, coat roughness .36, depth .42 mm, oil map lowers roughness by up to 24% and raises clearcoat coefficient. Broad noise changes roughness ±17% before pores. Low hard-codes roughness .55, sheen .60, coat .06 and skips procedural detail. | Finish is currently not a creator choice. It is also not synonymous with Low/High/Cinematic. A lighting or quality toggle rewrites these parameters. |
| `skinlayers.js:252–263,286` | `S.skinx.smooth` (default .85) is an existing internal, body-space *coarse photographic-albedo tonal correction*. Fine residual is kept, clamped ±26 sRGB code values; red-area logic and targeted lip neutralization. | Do not repurpose it as the user-facing finish control. It cannot remove procedural pore-cavity contrast; blur would strip intended pigment. Coarse stain correction from #588 is useful. |
| `skinlayers.js:128–245,271–308` | Real age wrinkles, freckles, blemishes, veins, moles, blush, liner, body hair, scars, nails, tattoos and roughness layer map; lower shader tier/file uses baked pigment for selected features. Current default rough map starts at 1, then specific cosmetic regions adjust. | Surface finish must not alter any feature settings or flatten the resulting atlas. Preserve mouth/nails/tattoo-specific roughness compositing and data. |
| `figure.js:517–527` | Skin tone swatches, freckles/body hair sliders, lipstick colors, liner, tattoos. No Skin Finish selector; no explicit facial detail/dew selector. Lips have `lipGloss` plumbing but separate domain. | Add one meaningful Skin Finish control near skin tone in the existing UI, no new editor page. |
| `figure.js:66–85` | Portrait soft 11/Showroom soft 10 plus key, rim/back/environment; Dusk key 1.7/soft 3.8, Groom lights designed for portraits; Grazing key 3.2, env .14, exposure 1.30. Desktop defaults Cinematic, phone High. | A close bright light can make an otherwise acceptable face look too shiny. Lock exposure for A/B; don't solve this by globally lowering every light. Eye-glass issue has separate prior audit. |
| `core/builderchars.js:83`, `human.js:918` | Actual game builder invokes lowercase 'low', falls back High, as previous reconciliation established. `matclone.js` #588 preserves per-look shader hooks and independent uniform values. | Confirm intended game tier with agent. Use current supported High/Low setters and cloned per-look finish state. Do not rely on incidental case bug. |

### Measured, not inferred: why the dots can read very dark

Run from this directory:
```text
node skin-finish-pore-probe.mjs ../character-reconcile-9c9 > skin-finish-pore-observed.json
```
Companion probe checks exact source expressions and executes the actual `skinDetailTex(THREE,512/1024)` against native Three.js, then evaluates current shader cavity equations for resolved texel centers, one dominant projection, pore strength = 1. No light model, no face render or mipmapped screen sample; no user storage/state touched; not a claim about human biology.

| close, strength 1 | High 512 | Cinematic 1024 |
| --- | ---: | ---: |
| texels per reference pore spacing | 11.95 | 23.89 |
| cavity p95 | .35878 | .35933 |
| cavity p99 | .48663 | .48678 |
| blue linear albedo reduction p95 | 21.53% | 21.56% |
| blue linear albedo reduction maximum | 39.88% | 41.05% |
| separate cavity specular-color reduction p99 | 29.20% | 29.21% |
| roughness p95 (oil=1, broad-noise neutral, no roughness map) | .54776 | .54795 |

Current shader:
```glsl
skCav=clamp(.5-tx.g,0.,.3)*ff.y*.7+tx.a*ff.x*.62;
base*=1.-vec3(.42,.56,.6)*clamp(skCav,0.,1.)*skStr;
roughnessFactor *= (1.-.24*skinOil)
                  *(1.+clamp(skCav,0.,1.)*skStr*.8)
                  *(1.+uDetail*.34*(skNoise(vSP*46.)-.5));
// cavity also reduces specularF90 up to .7, specularColor up to .6;
// surface normals perturb using uDepth=.00042 metres.
```
So at the strongest cavity observed, approximately 40% of blue/37% green/28% red linear albedo can be subtracted, *even before lighting*, with simultaneous suppression of highlights in the same spots. Actual full pigment differs with zone/distance/lighting. These factors are not a final RGB multiplication; don't label them finished image darkness. Relief amplitude alone isn't the explanation. Mesh cavity map has independent purpose and should remain. The base photographic albedo already retains high-frequency residual, so layered contrast is another plausible contributor. Compare actual Tex/Uniform debug views to allocate the cause before changing both.

Roughness near smooth skin, neutral noise, nominal T-zone oil=1, = .56*.76=.4256. Across non-pore theoretical oil/noise extrema .353248–.6552 (before rough-map multiplication). Coat has another oil multiplier. Three clearcoat's normal is an 80% mix toward perturbed skin normal. Bright reflected card + local oils + coat can create bright face outside that desired dewy mode. Not all gloss is bad: change art direction via finish, keep eye shells/cornea, lip gloss and nail lacquer independent.

### Source-level detail stability defect to inspect

- `B` channel lines frequency `fq=round(N/70)` yields **7 vs 15** for 512/1024, despite same physical 45 mm tile. The quality tier thus doubles a line frequency rather than only increasing sampling; use physical-frequency constants so the same material is zoomed, not resynthesized differently. Preserve seed and test resampled tile similarity.
- Different layer fades have correct conceptual thresholds. At .95 mm/projected pixel `skFade` returns [0,0,.6349]: pore fine fade gone but line fade still .635. Yet the normal branch gated by `sf.x>.001` skips **all** three relief layers. At 1.1 mm/pixel line fade remains .432 (see JSON). Fix logic only after measuring screen transitions: gate each channel individually or on max active weights; use per-projection footprint for triplanar samples instead of solely `skCF` front. Do not bring single pores back into low resolution shots. This is a source-test hypothesis for camera stability, not a measured profile defect.

## 2. What I would ask the implementation agent to build

One shared material **finish recipe** in a pure helper, not three shaders or skin texture selections. Existing `S.skinx` is serialized with the full editable look and already travels in character payload; add a clearly named bounded enum (e.g. `finish: 'natural'|'smooth'|'dewy'|'detailed'`) and optional normalized artistic controls only if valuable. Missing/old field maps to explicit **Current/Natural** baseline, so old saved characters don't suddenly look different. Preserve existing default initially; make Detailed Pores the beautiful realistic *choice*, not global forced change. Make Smooth/Dewy/Detailed mutually exclusive tiles with optional advanced pore/dew controls, direct preview (undoable), normal input/controller and keyboard navigation. Use `touch()/save()/bump()` through the current draft journaling contract, not a new localStorage key. See earlier P0 export failure note: ensure any touched export/save paths remain safe even when asynchronous rendering fails.

Start with three artist-tunable recipes; the numeric bounds are prototype goals, **not measured physical skin constants**. Use locked renders to choose final values. The example pore pigment gain is multiplier of present cavity diffuse coefficient; pore-highlight suppression separate is multiplier of present cavity spec suppressor; not scale complexion.

| Controls (starting ranges) | Smooth | Dewy | Detailed Pores |
| --- | --- | --- | --- |
| Pore relief relative to present uDepth | .25–.45 | .30–.55 | .65–.9 |
| Pore albedo darkening gain | .10–.20 | .10–.20 | .20–.35 |
| Pore highlight suppression gain | .20–.35 | .20–.35 | .35–.55 |
| dry-area base roughness | .58–.65 | .48–.56 | .55–.62 |
| face oil-response minimum | softly .50–.55 | locally .38–.46 | .44–.52 |
| coat intensity (art starting point) | .03–.08 | .10–.20 local | .04–.10 |
| coat roughness | .42–.55 | .30–.44 | .38–.50 |
| broad noise contrast | restrained; fine grain | restrained/local gloss | distinct subtle roughness microstructure; no painted pepper |
| Desired read | polished, softly diffused face | soft reflectance with coherent highlights on bridge/forehead/cheek, never global varnish | gentle relief in side light, recognizable pores close, clean at conversation distance |

At the measured current worst albedo coefficient .41, a Detailed gain .35 would bound that isolated maximum to ~14.4% blue loss, not 41%; most spots much less. Start around 8–12% maximum if close-up still peppered, increase *relief* instead of painting darker dots. Evaluate separately dark skin (especially sparse black spots) and very light skin (especially orange-red spots). Never add a hard universal skin-albedo floor or gray tint to hide pores. Maintain some natural local roughness and color microvariance in Smooth and Dewy, do not zero all detail.

**Implementation order:**
1. Under same geometry/light/exposure and `S.skinx`, debug one frame showing base atlas, procedural cavity mask, diffuse pigment only, normal-only, roughness-only, coat-only and combined. If black spots are still there with procedural cavity pigment disabled, isolate base atlas texture vs explicit moles/freckles/beard/geometry shadow. Fix the layer causing them, don't erase user-designed marks.
2. Expose existing controls in uniform/state rather than multiplying them all together. Consider a vec for pore pigment/relief/spec contrast/zone response and one for finish coat/dryness/oil. `uDetail` remains Quality on/off, `uCav` structural cavity untouched. Keep canonical lip/eye/beard masks intact (per-pixel #588); add smooth localized oil controls on nose, forehead, chin, inner cheeks, gentler on temple/outer jaw. Anatomical features have their own material ownership: lip gloss/nail/liner/tattoo, hair roots and beard retain identity. User can choose dry vs dewy regardless of complexion or age. Use consistent soft mask and bounded roughness, no hard face/body seam or bald shiny scalp.
3. Fix per-tier physical sampling difference and detail fades only if close-to-far sequence identifies unstable lines/shimmer; retain mipmaps and projected-footprint fades. Adjust broad normal/roughness power to avoid aliasing at mid-distance; optionally variance-based specular antialias. Keep quality-tier performance separate: Low may simplify relief but should preserve diffuse/roughness/coat look; High/Cinematic use same physical-scale detail. Do not add one new texture per preset/actor or re-generate pore tiles each click.
4. `portraitSkin()` currently sets material constants; apply resolved recipe on every tier/load/shape change. Shader uniforms per-look clones from #588 should remain independent; static deterministic detail tile immutable shared. Avoid gratuitous full `skinLayers` rebuild on simple finish or detail slider, avoid setting material.needsUpdate per drag unless compile definition changes. Immediate uniforms for finish, durable state save after ordinary interaction. `skinx.smooth` coarse photo patch correction stays untouched. Only rebake when an existing baked property changes; keep #582 journaling/latest-look guard and independent previous maps available on failure.
5. For portable GLB, custom shader is not exported. At least scalar dry roughness/coat and corresponding existing roughness map output must remain meaningful; test current exporter supports and downstream renderer displays KHR_materials_clearcoat. If exact microrelief required, optional **separate later** normal/roughness baked export experiment (scene shader is triplanar in object metres; don't pretend its tile is UV-aligned). Do not darken pores in diffuse to fake missing shader. Preserve editable .n0character state, old GLB workflow and licensing, and clearly label any lower-fidelity portable export. Be careful #588 export guard issue (#590 handoff): a rejected full-atlas bake must not keep exporting=true or suppress subsequent save/pagehide. Test native re-open/editor restore independent of renderer.

## 3. Concrete screenshot and acceptance matrix

Existing main reference folder has eye/lighting/source reconciliation; use those fixed cameras where applicable. Actual assets Sienna + Jules + dark/medium/light warm & cool custom skin tones, plus a mature adult preset and an older adult. No face reshaping or different makeup/hair between comparisons. Save a no-makeup/no-beard control and a marked-up character (explicit freckles/moles/tattoo/scar, eyeliner, lip gloss, stubble) to ensure no other channels changed. Keep character location, face geometry, expression (neutral then smile), camera lens, render scale, light positions/intensity, tone mapping, environment source (HDR ready vs fallback logged), eye light and exposure locked. Capture identical front and profile close crops, chest portrait, full-body/normal conversation. Use Dusk, Portrait, Grazing, Showroom and Outdoor existing presets; actual in-game daylight and street night with the same custom look. Don't use only an extreme macro or only ring lighting.

**P1 quality gates**
- Smooth: no pepper field, blotch or uniform solid mask; eyes/lips still readable, ordinary texture present, no loss of age and marks. Dewy: highlight read is intentional and region-bound, never whole-face hard foil or white blown patch. Detailed: pores softly visible under Grazing; less contrast in soft daylight, disappear naturally when unresolved. In standard game camera distance the rendering looks like a face, not patterned/dirty cloth. Skin depth survives all three options and tones. No hard seams at scalp/hairline/ears, nose-mouth transition, eyelid, jaw or neck. Prior independently identified camera eye catchlight issue remains separate, no dewy eye change.
- Inspect identical cheek/nose/forehead/lid/lip/neck patches. Isolate fine detail vs pigment after masking explicit features. Compare submillimetre local luminance high-pass RMS and extreme dark pixel count against same-pose Current. Use source/pixel tests rather than global beauty score; smooth low-frequency identity and complexion should remain approximately unchanged in a diffuse-only channel. Starting goal detailed pigment contrast from proposed recipe around ≤15% worst-case isolated cavity over a resolved patch, with normal relief visible when lit. Set final aesthetic threshold via real renders, not just numeric target.
- Zoom and rotate continuously, normal in-game walking camera, high/low/Cinematic changes, no moiré/flicker/abrupt loss of lines or moving freckles/scars. Quality switch should not change seed, density or complexion; log intended sampling changes. Test front and profile, no sudden severe detail change at triplanar blend.
- Preserve user feature controls exactly; no changes to mesh/morph, brow/lash/eyes, `skinTex`, `skin`, tone, age, shape/pose, existing tattoo coordinates, lip shade or freckles placement. Two separately built actor templates and one custom player with different finishes should retain independent uniforms after builder reuse. Test normal export and failure, correct undo, draft journal saved+refresh, .n0character roundtrip, local game launch from Character and MZANZI, clear legacy fallback if no finish state. Verify GLB reopened in a standard viewer vs same pre-export look with candid approximation limitations.
- Performance: use current runtime on target desktop + mobile, same lights and viewport; warm up compile, sample fixed orbit 10 s and actual normal gameplay route and compare median/p95/p99 frame times, shader count/draw count, CPU atlas queue/pending time and GPU memory against current branch. New finish click target next frame (no full atlas bake); avoid an increase in texture residents, duplicated mutable textures or shader variant explosion. If needed use existing quality/distance LOD rather than default disable detail. Report actual browser and device capabilities, no unobserved visual or performance claim.

**Deliverable to creator:** side-by-side locked light front/profile and in-world sheet of Current, Smooth, Dewy, Detailed Pores for the same looks, not promotional renders. Document the decisions and test state; local agent chooses the recipe that looks best with actual GPU evidence. The ambition is three compelling finishes, not one universal material "fix". 
