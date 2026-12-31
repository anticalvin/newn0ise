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
| New document | First screen: presets, or Custom with width, height, unit (px, in, mm, cm), PPI for physical units, an optional aspect ratio that drives the other side, and the resulting pixel size and megapixels (flagged when outside 64 to 8192 px or 16.8 MP). Changing unit keeps the pixel size. PPI is saved with the project (`ppi`); PNG export does not embed it yet. Same controls when resizing the canvas. |
| Colour profile | Studio works in sRGB only, so there is no selector: the screen states that sRGB is assigned, nothing is converted, and exports carry no profile. Assign versus convert is not offered until the pipeline supports another profile. |
| Image → Mode | RGB, Grayscale, Bitmap (threshold). A document-level final stage on preview and PNG export (`StudioAdjust.applyMode`), stored as `mode` and `bitmap.level`. Layers keep their colour, vectors, effects and transparency, so RGB restores the picture exactly. One undo step. Gray is Rec. 709 luma. Bitmap output is black and white pixels in an ordinary RGBA PNG, **not** a 1-bit indexed file. SVG export keeps colour and vectors. Mode is also in the Document section of the inspector. |

## Working (PR 1, third commit: catalogue, groups, blend button, eyedropper)

| Area | What it does |
| --- | --- |
| Adjustments catalogue | Image → Adjustments, grouped Tone / Colour / Stylise / Filters, each a shared definition used by adjustment layers and (where noted) Graph nodes. **Tone:** Brightness/contrast, Levels, Curves, Exposure (linear-light EV, offset, gamma), Shadows/highlights (local, radius in px), Equalize. **Colour:** Vibrance, Hue/saturation, Color balance (shadows, midtones, highlights, preserve luminosity), Black & white (six colour sliders), Photo filter, Channel mixer, Color lookup, Gradient map, Replace colour, Desaturate. **Stylise:** Invert, Threshold, Posterize. **Filters:** Unsharp mask (amount, radius px, threshold). Colour parameters use a shared colour control with reset. Maths is 8-bit sRGB; tests prove each does what it says and that Layers and Graph match pixel for pixel. |
| Groups | Layer → Group layers (Ctrl/⌘ G), Ungroup (Shift Ctrl/⌘ G), also in the right-click menu. A group is a header layer with its members directly below; it renders its members on their own surface, then applies its own opacity, blend and visibility (so an adjustment inside a group only affects that group). Collapse in the layer list, drag a layer above a member to join the group or elsewhere to leave it, delete takes the members, duplicate copies them, merge visible and flatten bake them. Saved in the project (`type: group`, `group`, `collapsed`); old projects are unchanged. SVG export embeds a grouped document as one image and says so. |
| Blend mode | One button showing the current mode; it opens the list (tick on the current one). |
| Eyedropper | New pipette icon with a chip of the current colour. The magnifier now follows the pointer on desktop before you click, and you can sample **All layers** or only the **Selected layer**. Press-and-hold magnifier on touch, sample size, arrow keys and Esc are unchanged. |

## Working (PR 1, fourth commit: text warp and plugins)

| Area | What it does |
| --- | --- |
| Editable text warp | Text layers get a **Warp** control: Arc, Arch, Bulge, Flag, Wave, Rise, Fisheye, plus one Bend slider (-100 to 100). The layer stays live text: change the words, font, size or fill later and the warp follows; None removes it. Stored as `warp:{style,bend}` on the layer, one undo step per slider drag. Rendering re-samples the live text in one-pixel columns (`render.js` `drawWarped`). |
| Plugins | File → Plugins: install from a file or pasted JSON, turn on or off, export, remove; shows name, id, version, author, licence and a content hash. Installed plugins add an adjustment under Image → Adjustments → Plugins and a node in the Graph's Plugins group, both from one definition. |
| Plugin format | The existing `.n0fx` container gets `"kind":"adjustment"`: slider params plus three formulas (`adjustment.pixel.r/g/b`) in a small expression language (`src/adjexpr.js`). Versioned (`n0fx`, `apiVersion`), validated by the same `validatePlugin` as Effects and `tools/n0fx-validate.mjs`. Effects ignores these files. |
| Trust boundary | No plugin code runs: formulas are parsed and evaluated by Studio, with limits on size and depth. A plugin sees pixels, its own values and the layer size only. Nothing installs on open; `?safe=1` turns every plugin off. |
| Missing plugins | A project that uses an absent, off or blocked plugin opens with a notice. Adjustment layers keep their id and settings and pass the picture through; Graph nodes are held in `graph.extra` and saved unchanged; the inspector and File → Plugins say what is missing; installing or enabling it reconnects everything without reopening. |
| Starter kit | `plugins/templates/studio-adjustment.n0fx`, the example `plugins/examples/studio.mattewarm.n0fx`, and the guide `docs/STUDIO_PLUGINS.md`. |

Tests: `studio-app/test/plugins.test.mjs` (formula parser and evaluator, rejected syntax, limits, validator, shipped files) and `studio-app/test/plugins.cjs` (browser: install, refusal of a hostile file, layer and Graph node from one file, same pixels in both, off and on again, missing-plugin round trip, text warp styles, edit text after warping, one undo per bend change; desktop and emulated iPhone).

## Working (pro tools: vector, type, finder, your space, export)

| Area | What it does | Where |
| --- | --- | --- |
| Live shapes | 20 shapes (polygon, star, badge, gear, ring, pie, arrow, bubble, heart, spiral, wave…) that keep their numbers: sides, corner radius (one or four), inner size, thickness. Edit points turns one into a path. | `vectorkit.js` |
| Fill | Colour, linear, radial and angle gradients with draggable stops and stop opacity, and six patterns, on shapes, closed paths and text. | `vectorart.js`, `pro.js` |
| Stroke | Centre, inside or outside; corners, ends, dashes, arrowheads, width along the line, outline stroke. | same |
| Path tools | Unite, minus front, intersect, exclude, divide, trim; offset, simplify, smooth, reverse, split, join, blend, repeat (grid, circle, steps). Text is outlined on the way in, inside the same undo step. | `registry-vector.js` |
| Type | Italic, underline, strike, capitals, wrap width, text on a circle, arch, wave, slope or any path. | same |
| Arrange | Align to each other, the first picked or the canvas; even or exact gaps; flip, slant, 90 degree turns. | `pro.js` |
| Colours | Every colour in the artwork, each one swappable everywhere; shift them all. | `pro.js` |
| Trace | A picture becomes one editable path per colour, stacked so there are no gaps. Best on logos and flat art. | `pro.js` `traceColours` |
| Pixel selection | Freehand marquee; the wand can fill on tap. | `app.js` |
| Finder | `/` or Search: every tool, shape, menu command, adjustment and registry command, with pins. | `pro.js` |
| Your space | Pinned quick tools, canvas surround, button size, names on or off, side the tool row starts. Kept on the device. | `pro.js` |
| Export | PNG, JPG, WebP and one-page PDF, 0.5x to 4x (limited by the device), quality, see-through background, whole artboard or just the selection, share sheet. The exact file size is shown first. | `pro.js` |

Limits: PDF export holds a picture, not vectors (use SVG for those). Angle gradients, and gradients on curved text, are rasterised in SVG. Paths that follow another path keep a copy of it, so moving the original does not move the text.

Tests: `npm run test:pro` (browser, phone and desktop), `vectorkit.cjs`, `registry-vector.test.mjs`.

## Partial

- **Painting into the empty layer.** Studio has no raster paint tool yet. Brush, Pen and Eraser create vector strokes on their own layers. The empty layer is ready to hold pixels (and can receive imported or merged pixels) but cannot be painted on directly.
- **Not shipped from the brief's next batch:** Selective Color (its 36 CMYK-by-range controls are not built), Match Color (needs a reference-image input Studio does not have yet) and HDR Toning (the pipeline is 8-bit, so there is no real extended range to tone). They are not in the menu.
- **Unsharp mask is Layers only:** Graph evaluates at its own preview size, so a pixel radius would differ between preview and export.
- **Text warp** is a display effect: the selection box, snapping and hit tests use the unwarped text bounds, and warped text exports to SVG as an embedded image rather than vector text. Styles are the seven listed; per-line or per-character warp is not offered.
- **Plugins are formulas only.** No neighbourhood filters (blur, sharpen), no colour or curve parameters, no tools or panels from plugins yet. Plugins live in this browser's storage (the same list as the Effects app); there is no remote catalogue, signing or auto-update. Formula speed is a plain per-pixel loop, so a very heavy plugin on a very large layer is slower than a built-in.
- **Groups:** transforming a group header is not supported (move or scale its members); groups do not nest; the legacy whole-composition CRT chain applies to the finished picture, not per group.
- **Graph Color lookup** offers the built-in film LUT library only. Loading your own `.cube` is on adjustment layers.
- The phone inspector shows the n0body card above the adjustment controls; the controls lead the rest of the inspector.

## Planned (later PRs)

Other colour profiles and 1-bit indexed PNG export, and embedding PPI in PNGs. Dithered Bitmap. Plugin colour and curve parameters, neighbourhood filters, a plugin catalogue and signing.

The Image menu's colour profile entry explains the sRGB-only limit rather than pretending.

## Professional layer blend modes

The Blend menu groups 27 layer modes plus Erase. The standard Canvas modes include Color, Hue, Saturation and Luminosity, preserving underlying texture when recolouring. Additional modes (Dissolve, Linear Burn, Darker/Lighter Color, Vivid/Linear/Pin Light, Hard Mix, Subtract and Divide) use a CPU RGBA compositor. Linear Dodge keeps the existing Add operation and legacy saved ID. The browser's sRGB compositing and deterministic dissolve are not an exact Photoshop or CMYK colour-management emulation. Group and adjustment layers use the same compositor. Native project files keep modes editable; SVG exports flatten custom-mode compositions to an embedded image to preserve their appearance. Profile CPU modes on physical mobile hardware before making performance claims.
