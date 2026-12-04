# Body customization (Character > Body)

Source: `src/bodysculpt.js`, per-side targets built in `src/human.js`. Tests: `studio-app/test/body-custom.cjs` (headless Chromium, software GL, **not a real device**). Compare sheets: `docs/body-custom/compare-male.png`, `compare-female.png`.

| Feature | State |
|---|---|
| 7 regions (Torso, Waist and hips, Neck, Arms, Hands, Legs, Feet), about 60 sliders, region order differs per base body | **Working** |
| Left and right limbs separately (id@L / id@R from the sided shape targets), Linked / Separate switch; older looks migrate onto both sides | **Working** |
| Presets: male Lean, Athletic, Bodybuilder, Stocky, Heavy, Tall and slim; female Slim, Athletic, Hourglass, Pear, Apple, Plus. Randomise, Reset body | **Working**, tuned by eye |
| Live measurements from the mesh: height, chest, waist, hips, waist to hip, shoulder width | **Working** (ellipse perimeters of the torso silhouette, not tape-measure accurate) |
| Extreme range (160 percent) | **Working**, can stretch clothes and fold the mesh |
| Bust / breast shape, genital targets, solving a body for a typed measurement | **Not available**: no targets in the body data; needs new morphs |

## Part looks and shapers (branch `character-eyes-parts`)

Every body part now has **sliders** (Body tab, per region, both genders; limbs per side) and **looks** (Body looks / Face looks chips, strength 0.3–1.6, one reset per part).
A look is a recipe, not a scaled copy: different looks of one part mix different targets (the nose test asserts they are not scaled copies, cosine 0.86 at most).

**Shapers** (`src/shapers.js`) cover what the MakeHuman targets do not: bust size/projection/height/spread/upper/lower, upper chest, collarbones, trapezius, deltoid, biceps, triceps,
forearms, wrists, abs, love handles, lower belly, glute lift/width/projection, quads, hamstrings, inner/outer thigh, knees, calf bulge, ankles, Adam's apple.
Each is a landmark on the rig, a ray to the skin, and a falloff push or radial scale, applied before the skeleton rebuild. Values are stored as `sh/<id>` (or `sh/<id>@L` / `@R`).
They are sculpting aids, not anatomy simulation, and extreme values can fold the mesh.

| Part | Sliders (both genders) | Looks |
|---|---|---|
| Face shape, Eyes, Brows, Nose, Lips, Jaw and chin, Cheeks, Ears, Forehead | per-feature targets | 5–11 each (face 60) |
| Neck | width, length, Adam's apple | 7 |
| Shoulders and Chest | shoulder width, trapezius, deltoid, V-taper, pecs, upper chest, collarbones, chest depth | 8 + 9 |
| Bust | size, projection, height, spread, upper, lower | 10 |
| Waist, Hips, Abs | waist, hips, abs, love handles, lower belly, navel | 7 + 6 + 7 |
| Glutes | volume, lift, width, projection | 10 |
| Arms and Hands | upper/forearm size, biceps, triceps, deltoid, forearm and wrist thickness (per side) | 11 + 8 |
| Thighs, Knees, Calves, Feet | quads, hamstrings, inner/outer thigh, knee, calf, ankle (per side) | 11 + 3 + 9 + 6 |

Total 182 looks in 23 parts. Region order puts male-relevant controls first for male (Torso, Shoulders, Arms) and female-relevant first for female (Waist and hips, Bust, Glutes).
Tests: `studio-app/test/parts-eyes.cjs` (16 checks, incl. shaper looks finite, moving, reset-exact, left/right independent).
Verified only in headless software GL; no genital targets exist.
