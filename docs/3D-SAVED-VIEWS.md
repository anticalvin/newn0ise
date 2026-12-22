# Saved views in n0ise 3D

Orbit to a view you want to keep. Open **Views** on desktop or **View** on touch. Type a name if you have one and choose **Save current view**. Select any saved name to recall the camera and return to the artwork. This does not move the model or change the selected object.

Each view remembers camera position, aim, lens and clipping. Lights, materials and layer visibility still belong to the scene, so one light edit updates every angle. Export a PNG from a matching saved camera and the angle name is part of its filename. If you orbit away, the next PNG gets the usual unnamed export filename.

**Edit** next to a saved view shows **Rename**, **Use current** (replace its camera without changing its name), and **Remove**. View edits are undoable. Up to twelve views travel in a native 3D project; older project files open without any saved views. The project format stays backward compatible.

The selected-object toolbar stays in its own lane below the View, Frame and Grid controls. Starting a manual orbit or opening View also stops a queued narrow-screen auto-frame from moving a camera you are already setting up.

## Verify

- `node --test tools/camera-views-test.mjs` checks pose validation, compatibility, independent IDs, names and matching export filenames.
- Run `studio-app/test/3d-camera-views.cjs` against the existing local 3D test server and Playwright, or as part of `npm run test:3d`. It uses the real View controls to test two angles, rename, delete/Undo, native download and reopen on desktop and touch layouts. Browser emulation does not replace physical iPhone testing.
