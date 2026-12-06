# Imported models in 3D: textures, collision, cars

Models from Browse models, the Models tab or Import files. Code: `src/gltfplus.js` (loading), `src/meshcollide.js` + `src/walk.js` (collision), `src/carimport.js` + `src/mechanics.js` (cars). Test: `node studio-app/test/serve.cjs 8792 &` then `BASE=http://127.0.0.1:8792/ node studio-app/test/import-models.cjs` (generated GLB files from `studio-app/test/glb-fixtures.cjs`: textured hollow hall with a door, a four-wheel car).

## Why models came in white

three.js r187 removed `KHR_materials_pbrSpecularGlossiness`, the material type many older Sketchfab downloads still use. Without it the loader builds a default material, so a warehouse arrives flat white. `src/gltfplus.js` registers a plugin that turns the diffuse colour and texture back into a standard material (sRGB), and attaches a KTX2 reader. Texture files that cannot be found (a `.gltf` picked without its folder) now raise a toast naming them, and texture names match case-insensitively with spaces and `%20`.

## Collision

Walking and driving used one bounding box per object, so a hall was a solid block. Imported models now carry `meta.collide`: `mesh` (default), `box` or `none`, set in the inspector under Collision. `mesh` bakes every visible mesh into world space (scale, turn and per-part edits included) in a ground grid and tests the character (three spheres, step height to head height) against the triangles. Floors are found by looking straight down (double sided, steeper than 60 degrees counts as a wall), so doorways, rooms and stairs are walkable; a ceiling stops a jump. Rebuilt only when the object, one of its parts or its vertices change. Fixed imported models are also a triangle mesh in Rapier (Simulate), so things fall into their rooms. Show colliders (World button, or the Collision section) draws the triangles green and boxes orange.

## Cars

Select an imported model, Role: Car. Wheels are found by name (wheel, tyre, tire, rim, not steering wheel), else by shape (thin, round, low, outboard), or tap them with Pick wheels. The model is turned so its length lies along Z and its front points to -Z; it guesses glTF's +Z front, so Turn 90° / Flip front fix the rest. Drive here puts you beside it in World. In World walk up and press Drive or E; E or Get out leaves, on the side that is not inside a wall. Setup is `meta.car` (plain JSON) and is saved with the project.

| Part | Status | Notes |
|---|---|---|
| Textures: embedded glb, `.gltf` + bin + images, legacy spec/gloss, KTX2 reader wired | Working | Tested with generated files, including spec/gloss and a folder with spaces. KTX2 is wired but not tested with a real `.ktx2` file. |
| Spec/gloss: specular colour and glossiness map | Approximated | Glossiness becomes roughness, metalness 0, so shiny metals look satin. |
| Real-geometry collision for walking | Working | Tested: door, far wall, wall beside the door, scale 2x and 90 degree turn, floor height. |
| Real-geometry collision for driving | Approximated | Three footprint circles tested with small spheres, flat ground only: a car cannot climb ramps or floors above 0.4 m. |
| Collision on very heavy models | Approximated | Baking costs about 36 bytes per triangle and a second per 300k triangles on a laptop; not timed on a phone. Skinned meshes are ignored. |
| Rapier trimesh for fixed imported models | Working | Static only; moving bodies still use box, hull or primitives. Over 400k triangles falls back to a box. |
| Collider debug view | Working | World button and Collision section. Thinned to about 90k triangles per model. |
| Mark as car, wheel detection, fit, Drive / Get out | Working | Tested on a generated car. Not tested on real downloads. |
| Wheels in a car baked into one mesh | Approximated | No wheels to turn; it glides. |
| Suspension, ramps, jumping, damage for imported cars | Planned | The vehicle lab has damage; imported cars do not use it yet. |
| Doors that open, getting in animation | Planned | |
