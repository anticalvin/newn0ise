# Character expression ownership in Living preview

28 December 2026. Source-only reproduction on main 4197200bc827408c4bc9856fe9ed01c5d3b3b5bc; six synthetic composed adult fixtures, no personal characters. The default Living preview evaluates the native face driver after the selection chips apply the authored expression, and replaces authored target weights with a procedural blend that does not include the selected expression.

## Reproduction and measured effect

Select Smile, Frown, Surprise, Kiss or Smirk in Character Builder (Pose/Expression). The chip writes `H.S.expr` and calls native `H.expr()` in figure.js. Then the rendered animation frame calls `preview.tick()` and creator-preview.js calls `face.update()`; that driver starts from new AU weights and overwrites native morph influences and crease uniforms. The saved expression object is restored in a finally block, but the final render inputs are not restored. The UI/save can therefore still report the chosen expression while the evaluated face differs. This is separate from dental anchoring, brow coverage and skin shading.

The probe extracts the exact committed Human expression/morph functions, loads real packed morph targets and native rigs, uses the actual createPreview and native face driver, and compares CPU local morph position buffers at first Living tick against the authored expression. Six fixtures (male/female defaults, ages 25/45/65). Delta is local geometry displacement at UV-expanded vertices, not unique base vertices, actual user avatars or a rendered face.

| Preset | Max authored→Living displacement | UV-expanded vertices above 1mm |
|---|---:|---:|
| Smile | 13.341 mm | 628 |
| Kiss | 16.342 mm | 716 |
| Frown | 6.763 mm | 470 |
| Surprise | 31.087 mm | 1208 |
| Smirk | 4.757 mm | 358 |

The authored Smile has mouth-corner-puller 1/elevation .4, crease 1; next Living tick retains a .08 lid influence on each side, dropping deliberate mouth/brow channels. Smile's 929 affected UV-expanded vertices lose the intended mouth shape; mouth region exactly neutral in fixture. Results repeat across all six as actual shared morph deltas are the same, not six separately authored poses. Reselecting preset restores it then next tick erases it; switching Still restores every authored influence, crease and local displacement exactly. Neutral Living retains subtle .816mm lid motion. Positive diagnostic overlays actual authored nonzero channels on the first live weights and calls native H.expr once: Smile/Kiss mouth exactly retained, Frown/Surprise/Smirk maxima .365/.816/.704mm, zero vertices >1mm, neutral lid motion retained. Diagnostic only: do not simply sum antagonistic sparse morphs.

## Implementation recommendation

Separate authored look snapshot, live procedural expression layer, and final evaluated morph weights; compose once per preview frame across skin, brows/lashes, dental fit and crease uniforms. Respect explicit authored channels and an intentional conflict policy for blink versus eyelid, jaw and lip antagonists. Keep saved look, draft, Still/Live toggles, UI selected state and export/thumbnail intent distinct. Avoid changing global face driver's Lab behavior if a Character-specific optional compositor suffices.

Acceptance: all expression chips remain intentionally visible after many Living ticks; authored state and save never acquire procedural values; neutral gaze/blink and breathing stay; Still→Living→Still, changing expressions, performance preview, exports and actual screenshot agree. Test a wider range of eyes, lips, face shapes and poses from real directions; no loss of previous hair/skin quality. Visual browser/GPU verification is separate, no runtime fix here.

**Current workaround:** set Pose → Preview → Still while authoring expressions.

## Reproduce

`node docs/character-quality-2026-12-27/expression-preview-probe.mjs <repo-root> <packed-human-assets-directory> <repo-root>/docs/character-quality-2026-12-27/ear-jewel-fit-probe.mjs [fallback-assets-directory]`

Root independently repeated the final probe, output SHA-256 75dfb414d1a365cdf152bf73176b7945c055949784715fccaa058bc5e9bb3f54 exactly. The JSON records direct source and packed target hashes; all eight source hashes plus 29 morph target inputs matched current source. No live user data, GPU/browser claim or runtime changes.
