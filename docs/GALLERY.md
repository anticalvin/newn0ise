# n0ise / product gallery

Real examples from n0ise projects and repository QA. **Archived screenshots can show an earlier UI revision.** Phone-sized captures are browser emulation unless noted. Model renders are labeled separately; this is not a claim of feature coverage or device validation.

[← README](../README.md) · [Current build notes](DECEMBER_BUILD.md)

## Featured · VESPER-07

[![The complete VESPER-07 instrument in its Open vault view, with a brass cage, ferns, glowing indicators, and the draped porcelain n0body.](media/vesper-07-hero.webp)](media/vesper-07-open-vault.webp)

**The Fern Vault · Native n0ise 3D render · Open vault · 3600 × 2936.** Click the preview for the full-size WebP, encoded from the native PNG export.

### How it was made

1. **Build the vault.** A [n0ise Model CLI](MODELING_AGENT.md) recipe made the brass enclosure, rings, and instrument deck as named geometry. The finished model has 406 parts and 130,548 triangles, including ten fronds with 202 curved leaflets.
2. **Finish the surfaces in [n0ise 3D](https://n0ise.art/3d).** The ghost keeps the silhouette first traced in Lab. Its folded porcelain body, three carbon-black eye pads, and three ivory plus inlays stay editable as seven meshes. **Surface → Dither** affects only the body; the table uses the native velvet sheen. The two inner hoops were moved clear of the drape; a geometry check confirmed separation even where the shapes cross in the image.
3. **Light, frame, and render.** An authored key, fill, and rim light shape the satin folds. **Open vault** is the saved view for the full instrument; **Porcelain core** closes in on the body’s grain and the eye inlays. Both are actual PNG exports from n0ise 3D.

![A close view of n0body’s dark eye pads, ivory plus inlays, and fine dither on the porcelain folds, framed by copper and ferns.](media/vesper-07-porcelain.webp)

**Porcelain core.** Resized gallery preview of the second native 3D render.

## Featured · AFTERIMAGE / Receiver 03

[![AFTERIMAGE running in live n0ise Lab, with the signal rings and editable p5 code visible.](media/afterimage-lab.jpg)](media/afterimage-lab.jpg)

**Live capture:** The original sketch running on [n0ise.art Lab](https://n0ise.art/lab), with 27 rings and a 60-band meter. [Open the p5 source](media/afterimage-lab.js).

| The edition poster | The receiver from four angles |
| --- | --- |
| [![A plum and ivory AFTERIMAGE poster with the three-eyed n0body.](media/afterimage-poster.png)](media/afterimage-poster.png) | [![Front, side, top and three-quarter CLI views of Receiver 03.](media/afterimage-receiver-cli.png)](media/afterimage-receiver-cli.png) |
| Raster preview rendered from the companion vector graphic, not a Studio screenshot. | Genuine n0ise CLI preview of a 35-part editable model made with the original seven n0body meshes. No GPU dither preview or fabrication-readiness claim. |

## 01 · Studio

[Open Studio](https://n0ise.art/studio) · Archived editor screenshot

[![A n0body poster with editable layers and the selected mark in the inspector.](ui/after-studio/design-opened-in-studio.png)](ui/after-studio/design-opened-in-studio.png)

A n0body poster with editable layers and the selected mark in the inspector.

## 02 · 3D

[Open 3D](https://n0ise.art/3d) · Current-source browser capture

[![The selected n0body Reference Sculpt has three plus eyes and dithered folds, with a transform gizmo and the 3D inspector visible.](media/3d-reference-sculpt.jpg)](media/3d-reference-sculpt.jpg)

The editable n0body Reference Sculpt, reopened in the native 3D editor with Dither active.

## 03 · Core Blank / Editor

[Open Core Blank / Editor](https://n0ise.art/core) · Archived editor screenshot

[![A sparse editor fixture on the grid with a placed object. This is not the streamed South Africa demo.](ui/xmb/desktop-3-editor.png)](ui/xmb/desktop-3-editor.png)

A sparse editor fixture on the grid with a placed object. This is not the streamed South Africa demo.

## 04 · Lab

[Open Lab](https://n0ise.art/lab) · See the [AFTERIMAGE Lab capture and editable p5 source](#featured--afterimage--receiver-03) above.

## 05 · Effects

[Open Effects](https://n0ise.art/effects) · Current-source browser capture

[![The n0body specimen sheet recolored with Cross Process beside the shadow tint, highlight tint and contrast controls.](media/effects-ghost-preview.jpg)](media/effects-ghost-preview.jpg)

The n0body Specimen 003 sheet, imported as an image and graded in Effects.

## 06 · Camera

[Open Camera](https://n0ise.art/effects?cam=1) · Archived entry screenshot; no camera footage

[![The camera start screen with a way to try the experience without using a webcam.](ui/after/camera-desktop.png)](ui/after/camera-desktop.png)

The camera start screen with a way to try the experience without using a webcam.

## 07 · Sigil

[Open Sigil](https://n0ise.art/3d) · Current-source browser capture

[![A chrome n0body contour with three eye marks in Sigil, with Draw selected and its brush and material controls visible.](media/sigil-ghost-drawing.jpg)](media/sigil-ghost-drawing.jpg)

A chrome n0body contour drawn stroke by stroke in Sigil.

## 08 · Character

[Open Character](https://n0ise.art/character) · Current-source browser capture

[![The Sienna preset wearing a textured red sweater, framed beside the Character body and pose controls.](media/character-sienna-full.jpg)](media/character-sienna-full.jpg)

Sienna in a three-quarter view, with the body presets and framing controls open.

## 09 · HUMAN

[Open HUMAN](https://n0ise.art/human) to explore Portrait, Profile, and Body views and compare grooming presets. No screenshot is included here.

## 10 · Board

[Open Board](https://n0ise.art/board) · Archived phone-sized browser screenshot

[![A moodboard with references, notes and swatches on the canvas.](mobile-pass/after/board-320.jpg)](mobile-pass/after/board-320.jpg)

A moodboard with references, notes and swatches on the canvas.

## 11 · Nodes

[Open Nodes](https://n0ise.art/nodes) · Archived phone-sized browser screenshot

[![A compact cross-workspace link view, not a live shader editor.](mobile-pass/after/nodes.jpg)](mobile-pass/after/nodes.jpg)

A compact cross-workspace link view, not a live shader editor.

## 13 · Room

[Open Room](https://n0ise.art/?room) · Archived rendered Room capture

[![Inside the interactive room: CRT, spray wall, and the miniature world.](launch/room-gpu-textured.png)](launch/room-gpu-textured.png)

Inside the interactive room: CRT, spray wall, and the miniature world.

## 14 · Tool launcher

[Open Tool launcher](https://n0ise.art/hub) · Archived browser screenshot

[![An earlier capture of the tool entrance. The after-dark redesign is not shown here.](launch/shots-after2/hub-desktop.png)](launch/shots-after2/hub-desktop.png)

An earlier capture of the tool entrance. The after-dark redesign is not shown here.

## 15 · Studio Graph

[Open Studio Graph](https://n0ise.art/studio) · Archived editor screenshot

[![The composition and procedural node graph are visible together.](ui/after-studio/poster-split-1280x800.png)](ui/after-studio/poster-split-1280x800.png)

The composition and procedural node graph are visible together.

## 16 · Orchard OS

[Open Orchard OS](https://n0ise.art/desktop) · [Desktop workspace guide](DESKTOP.md). A browser desktop with the tools in windows; this is not a native macOS screenshot or build. A workspace capture is not included yet.

## 17 · Midnight Mischief: from CLI to 3D

An original n0body bedroom modeled through the n0ise CLI. This lit presentation uses the CLI-generated geometry in an external renderer. It is **not** a screenshot of the n0ise 3D viewport.

![Midnight Mischief cutaway with plum bedding, an ivory ghost and a moonlit vanity.](media/midnight-cutaway.webp)

![Four raw n0ise CLI views of the same bedroom model.](media/midnight-cli.webp)

[Explore the 3D workspace](https://n0ise.art/3d) · [Model CLI guide](MODELING_AGENT.md)
