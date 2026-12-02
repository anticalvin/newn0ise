# Studio fundamentals: status

Living status for the "make the fundamentals feel professional" brief. Honest columns: **Working**, **Partial**, **Planned**.

## Working (PR 1)

| Area | What it does | Where |
| --- | --- | --- |
| New layer | **Empty layer (transparent)** adds a fully transparent raster at document size (an image layer, so it saves, merges and exports like any other). No visible pixels. **Solid colour** is a separate action. Existing "Blank layer" rectangles in saved projects are untouched. | `app.js` `addEmptyLayer` |
| Menus | File, Edit, Image and Layer on a desktop menu bar. On phones the same four sit at the top of the `···` menu. Existing shortcuts and menus are unchanged. | `studio-app.html` `#menubar`, `app.js` `commandMenus` |
| Merge / flatten | Layer → Merge down, Merge visible, Flatten image. Each is one undo step, uses the canvas compositor (so blends, opacity and adjustments are baked as shown), keeps the lower layer's blend and opacity on merge down, and asks before discarding hidden layers on flatten. 3D, video and CRT layers refuse with a reason. Saving the project is unaffected: it always writes the editable layers. | `app.js` `mergeLayers` |
| Shared adjustments | One definition per adjustment (parameters, ranges, defaults, maths) in `adjust.js`, used by adjustment layers and Graph nodes. Levels, Threshold, Posterize, Curves (RGB + per channel) and **Color lookup** (the existing `.cube` LUT path, with the film library or a loaded file). | `adjust.js` |
| Controls | Slider + exact number entry + range + unit + reset, on adjustment layers and on every numeric Graph parameter. Preview while dragging, one undo step on release. Curves keeps its curve editor. Adjustment layers also get **Hold to compare** (not recorded in history) and **Reset adjustment**. | `adjust.js` `control` |
| Graph | New Levels, Posterize and Color lookup nodes next to Curves. Same maths as the layers (tested for identical pixels). | `procgraph.js` |

Tests: `studio-app/test/adjust.test.cjs` (maths and Layers == Graph), `studio-app/test/fundamentals.cjs` (browser: empty layer leaves every pixel unchanged, merge/flatten undo, one undo step per slider drag, compare, Graph control; desktop and an emulated iPhone with touch).

## Working (PR 1, second commit: document setup and Image mode)

| Area | What it does |
| --- | --- |
| New document | First screen: presets, or Custom with width, height, unit (px, in, mm, cm), PPI for physical units, an optional aspect ratio that drives the other side, and the resulting pixel size and megapixels (flagged when outside 64 to 4096 px or 8 MP). Changing unit keeps the pixel size. PPI is saved with the project (`ppi`); PNG export does not embed it yet. Same controls when resizing the canvas. |
| Colour profile | Studio works in sRGB only, so there is no selector: the screen states that sRGB is assigned, nothing is converted, and exports carry no profile. Assign versus convert is not offered until the pipeline supports another profile. |
| Image → Mode | RGB, Grayscale, Bitmap (threshold). A document-level final stage on preview and PNG export (`StudioAdjust.applyMode`), stored as `mode` and `bitmap.level`. Layers keep their colour, vectors, effects and transparency, so RGB restores the picture exactly. One undo step. Gray is Rec. 709 luma. Bitmap output is black and white pixels in an ordinary RGBA PNG, **not** a 1-bit indexed file. SVG export keeps colour and vectors. Mode is also in the Document section of the inspector. |

## Working (PR 1, third commit: catalogue, groups, blend button, eyedropper)

| Area | What it does |
| --- | --- |
| Adjustments catalogue | Image → Adjustments, grouped Tone / Colour / Stylise / Filters, each a shared definition used by adjustment layers and (where noted) Graph nodes. **Tone:** Brightness/contrast, Levels, Curves, Exposure (linear-light EV, offset, gamma), Shadows/highlights (local, radius in px), Equalize. **Colour:** Vibrance, Hue/saturation, Color balance (shadows, midtones, highlights, preserve luminosity), Black & white (six colour sliders), Photo filter, Channel mixer, Color lookup, Gradient map, Replace colour, Desaturate. **Stylise:** Invert, Threshold, Posterize. **Filters:** Unsharp mask (amount, radius px, threshold). Colour parameters use a shared colour control with reset. Maths is 8-bit sRGB; tests prove each does what it says and that Layers and Graph match pixel for pixel. |
| Groups | Layer → Group layers (Ctrl/⌘ G), Ungroup (Shift Ctrl/⌘ G), also in the right-click menu. A group is a header layer with its members directly below; it renders its members on their own surface, then applies its own opacity, blend and visibility (so an adjustment inside a group only affects that group). Collapse in the layer list, drag a layer above a member to join the group or elsewhere to leave it, delete takes the members, duplicate copies them, merge visible and flatten bake them. Saved in the project (`type: group`, `group`, `collapsed`); old projects are unchanged. SVG export embeds a grouped document as one image and says so. |
| Blend mode | One button showing the current mode; it opens the list (tick on the current one). |
| Eyedropper | New pipette icon with a chip of the current colour. The magnifier now follows the pointer on desktop before you click, and you can sample **All layers** or only the **Selected layer**. Press-and-hold magnifier on touch, sample size, arrow keys and Esc are unchanged. |

## Partial

- **Painting into the empty layer.** Studio has no raster paint tool yet. Brush, Pen and Eraser create vector strokes on their own layers. The empty layer is ready to hold pixels (and can receive imported or merged pixels) but cannot be painted on directly.
- **Not shipped from the brief's next batch:** Selective Color (its 36 CMYK-by-range controls are not built), Match Color (needs a reference-image input Studio does not have yet) and HDR Toning (the pipeline is 8-bit, so there is no real extended range to tone). They are not in the menu.
- **Unsharp mask is Layers only:** Graph evaluates at its own preview size, so a pixel radius would differ between preview and export.
- **Groups:** transforming a group header is not supported (move or scale its members); groups do not nest; the legacy whole-composition CRT chain applies to the finished picture, not per group.
- **Graph Color lookup** offers the built-in film LUT library only. Loading your own `.cube` is on adjustment layers.
- The phone inspector shows the n0body card above the adjustment controls; the controls lead the rest of the inspector.

## Planned (later PRs)

Other colour profiles and 1-bit indexed PNG export, and embedding PPI in PNGs. Dithered Bitmap. Editable text warp, and the Plugins section. `adjust.js` already has `register()` for plugin adjustments; the manifest, discovery UI and trust boundary are not built.

The Image menu's colour profile entry explains the sRGB-only limit rather than pretending.
