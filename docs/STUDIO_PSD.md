# Photoshop, Illustrator and other design files in Studio

Studio (`/studio`) opens `.psd` and `.psb` as layers, opens PDF-compatible `.ai` and `.svg`, and saves a layered `.psd`. Nothing is uploaded; everything runs in the browser.

Code: [`studio-app/psd-io.js`](../studio-app/psd-io.js). Library: [ag-psd](https://github.com/Agamnentzar/ag-psd) 34.2.3 (MIT, with pako and base64-js), vendored as `studio-app/vendor/ag-psd.min.js` (minified by esbuild from the package's own `dist/bundle.js`, no code changed), licences in [`licenses/ag-psd/`](../licenses/ag-psd), listed in [THIRD_PARTY.md](../THIRD_PARTY.md). It is loaded only when a PSD is opened or saved. PDF and `.ai` use the existing pinned pdf.js (Apache-2.0).

Test: `node tools/psd-test.mjs` (headless Chrome; builds a PSD, opens it, saves it, reads it again).

## Opening a PSD

| In the file | In Studio |
|---|---|
| Layers, order, names | Image layers in the same order. Hidden layers stay hidden. |
| Opacity (and fill opacity) | Layer opacity (the two are multiplied). |
| Blend modes | All 27 that Studio has. "Pass through" groups become normal (isolated) groups. Anything else is shown as Normal and reported. |
| Groups | Studio groups. Studio groups are one level deep, so a group inside a group is merged into the outer one (reported). |
| Raster layer masks | Kept as bitmap masks. Disabled masks are left off (reported). |
| Text | Editable Studio text when it is plain: one font, size and colour, horizontal, not warped. Fonts are replaced by the nearest Studio font, so widths can differ. Mixed-style, vertical or warped text becomes pixels (reported). |
| Smart objects, shape layers | Pixels, as Photoshop last rendered them. They are not re-editable (reported). |
| Large files | Larger than 4096 px a side or 8.4 MP: scaled down (reported). The file is first read for structure only; if the layers would not fit the device's memory budget (about 300 MB on phones, 1.1 GB on computers; files over 120 MB / 500 MB are refused), the merged picture opens instead, with a message. |
| Colour | CMYK, grey, 16 and 32 bit are converted to 8-bit RGB without the colour profile (reported). |

**Not carried over** (the report lists what applied to your file): adjustment layers, layer styles (shadows, strokes, glows), clipping masks, vector masks, 3D and video layers. When any of those affect the look, Photoshop's own merged picture is added as the top layer, **hidden**, so you can switch it on to compare.

`.psb` (large documents) goes through the same reader; it has not been tested with a real PSB here.

## Saving a PSD (Export > Export for Photoshop)

Each Studio layer is rendered alone and trimmed to its pixels. Kept: layer names and order, groups, opacity, visibility, blend modes (28 names map both ways), masks as Photoshop layer masks, text as Photoshop text (with its pixels), PPI, and the merged picture.

Baked or lost on the way out: looks and layer styles are baked into each layer's pixels (not live in Photoshop); adjustment layers, the CRT stage, node graphs, motion and the timeline appear only in the merged picture; 3D and procedural layers are their pixels. The Studio project file (Save project) keeps everything live; PSD is for handing work to Photoshop.

**Not verified in real Photoshop** (none was available): the file reads back correctly with ag-psd and the writer is the same one used widely for this, but Photoshop may show "update text layers" if a font is missing, and may render text slightly differently from Studio.

## Illustrator, SVG, EPS

- `.ai` saved with "Create PDF Compatible File" (the default) is a PDF: it opens through the PDF importer (pick the page, optional editable text). An `.ai` without PDF content gets a message telling you to re-save with that option, or export SVG or PDF.
- `.svg` opens as a picture layer (Studio's existing SVG image import, 5 MB limit). Paths are not converted to editable Studio paths yet, and Lab does not import SVG yet.
- `.eps` is not supported: PostScript needs an interpreter and the complete ones are AGPL.
- Sketch and Figma files were not added: Sketch is a zip of JSON with its own layer model and Figma's file format is closed; export PNG, SVG or PDF from them.
