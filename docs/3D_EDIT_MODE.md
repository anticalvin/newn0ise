# 3D: edit mode and scene tools

Select an object and press **Edit** (or Tab). Choose **Faces**, **Edges** or **Points**, tap to select, then drag the handles or pick a tool. Everything works by touch, and Undo steps back one change at a time.

| Tool | What it does |
| --- | --- |
| Box, All, None, Invert, Grow, Linked, Loop | Ways to select. Loop follows an edge as long as it runs nearly straight on |
| Move, Turn, Size (W, E, R) | Handles for the selection |
| Extrude, Inset, Bevel, Push, Divide, Flatten, Flip | For faces. **Amount** changes the last step while you watch |
| Slice X, Y, Z | A cut all the way round. Amount moves it. **Keep both** switches to keeping one closed half |
| Bridge | Opens two faces and joins them with a tunnel |
| Join, Smooth, Delete | For points and edges |
| Fill holes | Closes every open rim |

Scene → Objects has **Pick several** (line up, space evenly, side by side, stack, grid, ring), **Show only this** and **Measure**. View has Front, Right, Top, Back, Left, Bottom and **Flat view**; the keys are 1, 3, 7 and 5.

Limits: meshes over 120,000 points and characters with a skeleton cannot be edited here. Flat view is a very long lens, so parallel lines are parallel to within a few percent. An edited shape loses its old texture coordinates.

The geometry is plain JavaScript in `src/polyedit.js` (tests: `tools/polyedit-test.mjs`). The page side is `src/editmode.js` and `src/scene-tools.js` (test: `studio-app/test/3d-edit-tools.cjs`).

## Draw a shape

**Scene, Draw a shape** opens a pad: tap to add points, drag to move them, tap a point to remove it. **Spin it** turns the outline round the dashed axis (vases, wheels,
chess pieces); **Push it out** gives it thickness (signs, gears, arches). The result is a generated object with sliders: turn angle, twist and flutes for a spin; thickness,
rounded edge, twist, end size and bend for a push. Select it and press **Draw a shape** again to change the outline of the same object.

Agents can call `await __studio.drawShape('spin' | 'push', [[x, y], ...], {name, closed})` in metres, y up. For a spin, x is the distance from the axis.
