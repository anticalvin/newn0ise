# 3D scene kit

Code: `src/scenekit.js` (scale, layers, Models tab), `src/launch3d.js` (start-screen scene), floor shader in `src/studio3d.js`. Test: `node studio-app/test/3d-scene-kit.cjs` (needs `node studio-app/test/serve.cjs 8791`).

| Feature | Status | Notes |
|---|---|---|
| Live 3D space behind the start screen, X closes into a blank scene | Working | Own small renderer, freed on close; one still frame under reduced motion. Falls back to the old 2D drawing without WebGL. |
| Blank scene floor | Working | Anti-aliased shader grid (1 m, 5 m, axes) replaces thin GL lines that disappeared at the viewport render scale. Options card can be dismissed. |
| Scale: proportion lock, X/Y/Z factors, size in metres, steps, floating scale bar | Working | 100% is the size the object was added at. Lock also governs the gizmo drag. Touch gizmo drag is covered by an event-level test, not a real finger. |
| Character height presets (Child to Giant) | Working | Applies to any object detected as a character (Human, Player). Uniform. |
| Models tab (Sketchfab browser inline) | Working | Same code as Browse models. Search is public; import needs your own token. Tested with Sketchfab mocked. |
| Layers: list, show/hide, isolate, rename, per-part move/turn/scale, material colour/glow/roughness/metalness/opacity/double-sided/wireframe, make unique | Working | Saved with the project for imported .glb. Other formats keep edits only while open. |
| Pick a layer by tapping it in the viewport | Planned | Select from the list for now. |
| Delete or duplicate a single layer | Planned | Hide it instead. |
| Layer edits in undo/redo | Approximated | Reset part / Reset layers instead. |

Imported models (textures, real-geometry collision, cars): see [3D_IMPORTED_MODELS.md](3D_IMPORTED_MODELS.md).
