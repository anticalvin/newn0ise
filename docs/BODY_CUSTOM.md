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
