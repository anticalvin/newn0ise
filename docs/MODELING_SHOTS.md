# Named, replayable headless detail audits

For a complex asset, do not keep inventing new screenshot settings while sculpting it. A named shot set makes the hero view, edge, seam, open mesh, material finish, rear hardware and sectional views repeatable between revisions. It produces **actual CPU-rendered PNGs**, an overview contact page, and a machine-readable report.

```sh
node tools/n0.mjs model shots component.pipe shots.json --out baseline-audit --json
# After editing source, use the emitted locked plan, NOT a fresh automatic fit:
node tools/n0.mjs model shots revised.pipe baseline-audit/locked-shots.json --out revised-audit --json
# Compare exact evaluated geometry/material and an individually chosen matched view too:
node tools/n0.mjs model diff component.pipe revised.pipe --details --json > diff.json
```

## Manifest

Use schema `n0ise.model-shots.v1`. Every shot has a stable, unique lowercase slug (1–28 chars); image filenames are `<shot>--<channel>.png`. Cameras in the plan **always use metres**, even if the model script uses millimetres or centimetres.

```json
{
  "schema": "n0ise.model-shots.v1",
  "shots": [
    {
      "id": "hero",
      "view": "hero",
      "size": [1200, 900],
      "channels": ["lit", "clay"]
    },
    {
      "id": "seam",
      "view": "front",
      "az": 0,
      "el": 0,
      "target_m": [0.16, 0.1, 0.01],
      "span_m": 0.12,
      "size": [1000, 800],
      "aa": 1,
      "channels": ["lit", "wire", "albedo", "normal", "roughness", "metallic", "uv"]
    },
    {
      "id": "isolated-panel",
      "view": "hero",
      "only": ["panel"],
      "section_m": ["x", 0.16, "+"],
      "channels": ["clay", "parts", "depth"]
    }
  ]
}
```

- `view`: a preset from `model tools --json`; `az` / `el` override it in degrees.
- `projection`: default `orthographic`; `perspective` requires explicit `target_m` and `span_m`; `fov` defaults to 28 degrees.
- `target_m`, `span_m`: physical camera centre and vertical field at the target. Supply both or neither. Without them, orthographic auto-fit uses the selected/focused geometry's physical bounds and resolves a conservative diagonal field into the locked plan before rendering anything. It does not change per channel.
- `only`, `hide`, `focus`: optional arrays of full part names or dotted assembly prefixes. Selection and every listed selector are validated before rendering. `focus` fits the camera to the named subset without suppressing context; `only`/ `hide` affect the actual selected geometry.
- `section_m`: `[axis, coordinate-in-metres, side-to-cut]`; e.g. `["x",0.16,"+"]` removes the higher-X half, preserving the other half. `"-"` reverses it.
- `size`: exact image pixel dimensions, each 96–2400, default 800×600; `aa` integer 1–3 samples per side, default 1. These are native renders, not upscaled images.
- `channels`: any distinct existing photo modes, default `lit,clay,albedo,roughness`. Add `wire` for visible geometry edges, `normal` for shading relief, `metallic` and `roughness` for material checks, `uv` for mapping density, `depth` for visible depth range, `parts` for separation.
- `floor`: optional boolean, default false (clean stage for technical comparison).
- `allowEmpty`: default false. An actual zero-coverage frame aborts the audit without publishing partial results; opt in for a deliberately empty camera.

All camera/channel controls belong in the manifest rather than CLI overrides. Shot IDs, unknown fields, selector typos and render budgets fail early. The manifest file is capped at 256 KiB, 24 shots, 48 images, 6 million antialiasing samples per image and 36 million total samples per run. Split particularly large audits. Regular native resolution is capped at 2400 px per axis; for 4K/8K, reuse a locked physical camera with `model view --tiled` and convert metre coordinates to that script's units. These limits do not promise particular run times: expensive geometry and procedural materials still take longer.

## Output and review discipline

- `locked-shots.json`: ordinary valid input manifest, containing explicit target/span and all resolved camera options. Running it against the same evaluated model produces the same image bytes. Against a sculpt revision, orthographic frame position, scale, axes and target remain fixed; the eye distance along the optical axis may change to keep geometry in front of the camera, without changing orthographic projection. Perspective camera distance is fixed by the explicit target field and FOV.
- `report.json`: evaluated source SHA-256 (for CLI script inputs), source units, full physical camera record, selected part names, each image's real dimensions and SHA-256, coverage, pixel bounds, frame-touch flag, and visible depth range where available. Pixel bounding boxes are `[left,top,rightExclusive,bottomExclusive]`. Coverage is derived from the renderer's geometric alpha sample mask, **not optical transparency**, and selected names are not a claim that every selected part is visible. At-target mm/px is constant in orthographic projection; for perspective it applies only at the target plane. A frame-touch warning is normal for some deliberate macro shots. Depth values are camera-axis metres; the grayscale depth image is normalized per frame and is not an absolute between-revision comparison.
- `contact-01.png`, etc.: index pages of labelled reductions of the actual full native frames. The tiles and their exact original-file mapping are recorded in the report. A small input is never upscaled into a tile. Inspect individual PNGs at native resolution to assess fine detail; thumbnails are only navigation aids.
- Full-resolution `<id>--<channel>.png` files: opaque RGB so wire and material diagnostics remain intact.

The command builds the model once, renders channels sequentially, holds only the current contact page, and stages output until all shots succeed. It requires a **new output directory**, never overwrites an existing file or symlink, reserves the output exclusively and copies `report.json` last as the completion marker. If the command is interrupted during publication, an output without that report is incomplete; use a new directory on retry. Render failures (including unexpectedly empty macro shots) leave no published partial audit.

Use these audits with `inspect` topology/part reports and `diff --details` exact evaluated payload comparisons. A pleasing render or matching visible pixels is not evidence of watertightness, legal solid geometry, invisible-layer clearance, GPU shading parity, or film-renderer quality. Check the specific acceptance condition rather than claiming that a screenshot proves every property.
