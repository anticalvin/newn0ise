# Decorative UI geometry in Model and the headless model kit

The **Decorative status panel** Model example is a real model, not a picture of a panel.
Its static, editable source is also at `tools/model-fixtures/decorative-status-panel.pipe`.
It builds named parts and their PBR materials, including raised lettering, genuine filled
SVG paths with openings and a cut geometric mark on the top edge.

To use the same workflow in the editor: open **3D → Model → Examples → Decorative status panel**.
Change the text, palette or SVG coordinate numbers, Build, inspect the front and sides,
then Add to scene or export GLB. A Bundle keeps the native editable script.
To author your own visual layout, design paths on a shared SVG viewBox. Convert fonts,
arcs, shorthand curves and open strokes to closed outline paths before copying the
individual filled path data. This is not a general SVG file import or live UI engine.

The same source can be built and inspected from a terminal:

```sh
node tools/n0.mjs model build tools/model-fixtures/decorative-status-panel.pipe --out sign.glb
node tools/n0.mjs model view tools/model-fixtures/decorative-status-panel.pipe --view front,hero,top --out sign.png
node tools/n0.mjs model review tools/model-fixtures/decorative-status-panel.pipe
```

## Multi-material decorative vector layout

`svg_panel(viewbox,layers,width,depth)` uses **one physical width for all paths**, rather
than fitting every individual path to a new centre and size. For example:

```text
gold = material("ochre", "#e3a744", metallic=0.7, roughness=0.4)
badge = svg_panel([0,0,100,50], [
  ["M10 10 H90 V40 H10 Z M30 20 H70 V30 H30 Z",gold],
  ["M30 20 H70 V30 H30 Z","steel",0.001]
],0.20,0.002)
```

- `viewbox=[minX,minY,width,height]` is in the design's coordinate system.
- Each layer is `[path,material]` or `[path,material,rise]`. Give material a named
  library look or a defined material. Width, depth and rise are model units.
- The layer's back begins at its rise on the +Z-facing graphic. SVG Y points down.
- Hole outlines are real empty geometry. Paths may nest but may not self-intersect,
  cross or touch other outlines within one layer. Separate overlapping layers
  are allowed; give ordered raised layers an explicit rise and check their join.
- This supports closed absolute M/L/H/V/C/Q/Z paths with the shared existing
  deterministic curve tessellation. Unsupported path syntax, malformed outlines,
  artwork outside the viewBox, tiny collapsed faces and excess work are refused.

## Place or engrave decorative art

```text
faceplate = box(0.4,0.2,0.04) | mat("steel")
label = text3d("WELCOME",0.03,0.003) | face_art(faceplate, at=[0,0.03], lift=0)
  | mat(gold)
```

The graphic's own XY origin is kept; pass `center=true` only when you want its
bounds centred automatically. `at=[horizontal,vertical]` is a coordinate on the
selected face viewed from outside; face can be front/back/left/right/top/bottom.
The body is unchanged. `depth=0` keeps the artwork thickness, `lift=0` seats
its back at the surface. On a curved body this is geometric sampled projection,
not an exact texture bake: use a smaller `detail` value (maximum source edge
length) or separate sharply bent surfaces. Missing or steep support and
discontinuous sampled depths are errors. Tiny unsampled features remain a
limitation; always inspect the close-up/section and avoid bridging holes.
With `mode="engrave"` the return value is a decorative closed cutter; apply the
existing `cut()` to a body. Use a same-depth outline for engraving and retain
the original body if projecting a separate inlay. CSG and final mesh checks
still apply. Use declarations only for actual intended overlaps/contact, not
to conceal accidental gaps.

All visible content is static geometry. This does not execute markup, create
live interface behavior, simulate cameras or controls, or import external
graphics automatically.
