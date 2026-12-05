# Body customization (Character > Body)

Source: `src/bodysculpt.js`, per-side targets built in `src/human.js`. Tests: `studio-app/test/body-custom.cjs` (headless Chromium, software GL, **not a real device**). Compare sheets: `docs/body-custom/compare-male.png`, `compare-female.png`.

| Feature | State |
|---|---|
| 7 regions (Torso, Waist and hips, Neck, Arms, Hands, Legs, Feet), about 60 sliders, region order differs per base body | **Working** |
| Left and right limbs separately (id@L / id@R from the sided shape targets), Linked / Separate switch; older looks migrate onto both sides | **Working** |
| Presets: male Lean, Athletic, Bodybuilder, Stocky, Heavy, Tall and slim; female Slim, Athletic, Hourglass, Pear, Apple, Plus. Randomise, Reset body | **Working**, tuned by eye |
| Live measurements from the mesh: height, chest, waist, hips, waist to hip, shoulder width | **Working** (ellipse perimeters of the torso silhouette, not tape-measure accurate) |
| Extreme range (160 percent) | **Working**, can stretch clothes and fold the mesh |
| Breast: size and firmness (MakeHuman macro blend of 16 female targets per age, muscle and weight), height, spread, point, upper to lower fullness, nipple size and point (`breast/*`) | **Working** (Phase 1; female share only, so a male body is unaffected) |
| Pelvis tone (`pelvis/*`), always on as a body shape | **Working** |
| Genital targets (`genitals/*`, `pelvis/bulge`): the Anatomy region | **Working, off by default**: only visible when the unclothed view is on, and that switch is available for ages 18 or older only |
| Unclothed view (`H.S.nude`) | **Working**: explicit switch in Body, Anatomy; default off, so the default view is clothed; forced off for under 18 whatever a saved file says. Garment, suit and cloth sim are skipped while on |
| Authored anatomy (sculpted, subdivided breast and pelvis meshes) | **Planned**: needs Blender-level authoring, out of scope. These are the CC0 MakeHuman targets, driven procedurally |
| Solving a body for a typed measurement | **Planned** |

## Part looks and shapers (branch `character-eyes-parts`)

Every body part now has **sliders** (Body tab, per region, both genders; limbs per side) and **looks** (Body looks / Face looks chips, strength 0.3–1.6, one reset per part).
A look is a recipe, not a scaled copy: different looks of one part mix different targets (the nose test asserts they are not scaled copies, cosine 0.86 at most).

**Shapers** (`src/shapers.js`) cover what the MakeHuman targets do not: upper chest, collarbones, trapezius, deltoid, biceps, triceps,
forearms, wrists, abs, love handles, lower belly, glute lift/width/projection, quads, hamstrings, inner/outer thigh, knees, calf bulge, ankles, Adam's apple.
Each is a landmark on the rig, a ray to the skin, and a falloff push or radial scale, applied before the skeleton rebuild. Values are stored as `sh/<id>` (or `sh/<id>@L` / `@R`).
They are sculpting aids, not anatomy simulation, and extreme values can fold the mesh.

| Part | Sliders (both genders) | Looks |
|---|---|---|
| Face shape, Eyes, Brows, Nose, Lips, Jaw and chin, Cheeks, Ears, Forehead | per-feature targets | 5–11 each (face 60) |
| Neck | width, length, Adam's apple | 7 |
| Shoulders and Chest | shoulder width, trapezius, deltoid, V-taper, pecs, upper chest, collarbones, chest depth | 8 + 9 |
| Bust | size, firmness, height, spread, point, upper to lower, nipple size and point (real breast targets, since Phase 1; the old `sh/bust-*` shapers were removed) | 10 |
| Waist, Hips, Abs | waist, hips, abs, love handles, lower belly, navel | 7 + 6 + 7 |
| Glutes | volume, lift, width, projection | 10 |
| Arms and Hands | upper/forearm size, biceps, triceps, deltoid, forearm and wrist thickness (per side) | 11 + 8 |
| Thighs, Knees, Calves, Feet | quads, hamstrings, inner/outer thigh, knee, calf, ankle (per side) | 11 + 3 + 9 + 6 |

Total 182 looks in 23 parts. Region order puts male-relevant controls first for male (Torso, Shoulders, Arms) and female-relevant first for female (Waist and hips, Bust, Glutes).
Tests: `studio-app/test/parts-eyes.cjs` (16 checks, incl. shaper looks finite, moving, reset-exact, left/right independent).
Phase 1 test: `studio-app/test/anatomy.cjs` (numeric vertex checks: breast targets move vertices, macro blend is monotonic, male body unaffected, genital targets do nothing while the switch is off or the age is under 18, default clothed). It writes no unclothed screenshots.
Verified only in headless software GL, not on a device.
