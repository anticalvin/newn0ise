# Inspect a detailed model (3D & CLI, no GPU required)

The existing model kit already supports lit views, named-part framing, cutaways and a four-view blueprint. For larger detailed objects, a single overview is not adequate evidence. The CPU camera now supports explicit target positions, physical frame sizes, orthographic projection, material channel diagnosis and paged part-level evidence. All of these are read-only views of the same evaluated mesh used to export GLB and load into 3D.

## A workflow for any vehicle, environment prop or sculpture

1. Build the editable script and review silhouette from multiple angles. Use the same script for all comparisons.

   ```sh
   node tools/n0.mjs model view vehicle.pipe --view hero,hero_back,front,right,top --size 1920x1600 --out overview.png
   node tools/n0.mjs model inspect vehicle.pipe --json > inspection.json
   ```

   The report lists bounds and candidate camera centres in the **script's source units**, physical dimensions and surface area in metres, exact triangle counts, source topology, material area, estimated texture density at the chosen texture size, and the centres of the five worst-conditioned triangles per part. Slivers (triangle quality below 0.01, equilateral = 1) are a diagnostic, not a universal failure: bevel caps and thin details often deliberately contain narrow triangles. Edge counts refer to the evaluated source mesh, not the duplicated smoothing/UV vertices of an exported GLB.

2. Render detailed screenshots of selected parts in separate files.

   ```sh
   node tools/n0.mjs model inspect vehicle.pipe --only door,roof,cage --out part-views --view hero,hero_back --size 1200x900
   node tools/n0.mjs model inspect vehicle.pipe --out all-views --limit 12 --offset 0
   node tools/n0.mjs model inspect vehicle.pipe --out all-views --limit 12 --offset 12
   ```

   Names can select a part or a dotted assembly prefix. Files list their actual rendered dimensions, part name, views and camera data in `report.json` or the page-numbered report. The text table shows one page; JSON inventory includes every selected part. A maximum of 64 images can be rendered per page (12 default), and only matching output filenames can be overwritten with `--force`.

3. Inspect an exact coordinate region, including on a large continuous part where splitting it would make no sense.

   ```sh
   # In this example the model is in metres; inspect 12 cm of vertical frame.
   node tools/n0.mjs model view vehicle.pipe --target 0.2,1.1,-0.5 --span 0.12 --ortho --view front --size 1400x1000 --aa 2 --out door-seam.png
   node tools/n0.mjs model view vehicle.pipe --target 0.2,1.1,-0.5 --span 0.12 --az 40 --el 15 --size 1000x800 --out oblique-seam.png
   ```

   (Use an object-appropriate coordinate from the report. For `units("mm")`, a 12 cm field is `--span 120`.) `--span` is the *vertical* field in source units at the target plane. Orthographic camera preserves that physical field throughout the scene. Perspective camera uses the equivalent field at the target, with natural depth foreshortening. The older `--zoom` multiplier still works. A large triangle crossing the near plane is clipped with preserved barycentric coordinates, not thrown away. This matters in exact close-ups of long panels.

4. Inspect actual material channels separately before diagnosing a render.

   ```sh
   node tools/n0.mjs model view vehicle.pipe --focus door --mode albedo --out base.png
   node tools/n0.mjs model view vehicle.pipe --focus door --mode roughness --out roughness.png
   node tools/n0.mjs model view vehicle.pipe --focus door --mode metallic --out metal.png
   node tools/n0.mjs model view vehicle.pipe --focus door --mode uv --out uv-grid.png
   node tools/n0.mjs model view vehicle.pipe --focus door --mode wire --out triangles.png
   node tools/n0.mjs model view vehicle.pipe --section z=0 --mode depth --json --out depth.png
   ```

   Albedo is unlit RGB. Roughness and metallic values are unlit scalar greyscale (0 = black, 1 = white). UV displays the procedural pattern projection used to make the exported texture coordinates: gold/blue repeats and dark repeat boundaries. Purple means the face has no assigned repeating pattern; grey averages unresolved repeats at a distance. This is not a generic arbitrary-UV-layout inspector for third-party imported models. Depth is normalised to the actual visible camera-axis min/max **per image**, with the numerical depth range in `--json`; do not compare greyscale values across frames unless their ranges agree. The existing normal, clay and parts modes remain useful. Depth and channel views treat geometry as opaque, so use lit view for glass/transmission. Sections are visual cutaways, not new geometry or a manufacturing-grade capped section.

5. Review full images at 100%, not just thumbnail appearance. Diagnose a single thing, fix it in the script and re-run identical camera options. Record exact image, dimensions and affected part, not a subjective score. Verify the editable source and actual exported GLB separately. CPU-rendered previews approximate appearance; GPU material/lighting and physical device validation remain separate.

## Shared API for the 3D page / agents

```js
const audit = N0Model.inspect(script, { only: ['door'], textureSize: 1024 });
const view = N0Model.photo(script, {
  view: 'front', orthographic: true, target: [0.2, 1.1, -0.5],
  span: 0.12, width: 1000, height: 800, mode: 'uv'
});
if (view.ok) console.log(view.url, view.cameraFrames);
```

This is the browser-facing N0Model API, not a new editor panel; the CLI and app API use the same source. No WebGL or browser service is required. Maximum 2400 pixels per image axis, 1–3 AA samples per side and at most 6 million per-image samples / final sheet pixels protect memory. Very large close-ups should be separate frames, not a crowded contact sheet. The example 1400×1000 macro at AA 2 uses 5.6 million samples. Changing rendering options does not modify model source, project, or GLB data.
