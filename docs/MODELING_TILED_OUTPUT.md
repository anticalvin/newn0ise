# Native large-format headless inspection

Use the regular `view` command for everyday overview and contact sheets. Use **`view --tiled`** when an entire model needs a large, zoomable output without losing small details. The renderer samples a full-resolution frame directly; it does not upscale smaller pictures or make a collage of independently reframed tiles.

```sh
# A true UHD overview, then an exact 8K material macro, without WebGL:
node tools/n0.mjs model view vehicle.pipe --tiled --size 3840x2160 --aa 1 --view hero --out vehicle-4k.png
node tools/n0.mjs model view vehicle.pipe --tiled --size 7680x4320 --aa 1 --view front \
  --ortho --target 0.2,1.1,-0.5 --span 0.35 --mode albedo --transparent --out seam-8k.png --json

# Memory-constrained machine? Smaller core tiles keep buffers smaller:
node tools/n0.mjs model view vehicle.pipe --tiled --size 4096x3072 --aa 1 --tile-size 512 --out detail.png
```

Coordinates/span use the script's existing units just as in ordinary view. Choose an appropriate target from `inspect --json`. All tiles share one exact camera, material scale, geometry, shadow map and full-frame pixel coordinates. Contact shade uses an overlapping halo (72 output pixels) which is discarded before compositing; grain, shadows and cutaway hatch do not reset on tile boundaries. The exported PNG is streamed scanline bands through zlib and renamed into place only after writing completes. A failed render does not replace a prior output.

## Limits and formats

- Single camera view per large file. Render separate images for different views; existing ordinary multi-view contact sheets are unchanged.
- 96–8192 pixels per frame axis, maximum 72 million **core** samples (before overlap); choose AA 1 for 8K square. AA 1–3 samples per side as work limits permit.
- A tile is sized automatically to at most 1.8 million samples including necessary halo. Explicit `--tile-size` can choose a smaller core side (the accepted maximum depends on AA and mode). The JSON result lists exact frame size, tile grid, completed tile count, sample bounds, maximum uncompressed scanline-band size and existing camera metadata. This bounds raster buffers, not the total process RAM: evaluated geometry, acceleration/corner normals, textures, zlib and runtime allocations consume memory too.
- Supported modes: lit, clay, parts, normal, albedo, roughness, metallic and UV. RGB and transparent RGBA are supported. Wire overlays, labels, captions, and depth's whole-image range are deliberately rejected rather than producing inconsistent tile seams. Use a standard view for those diagnostics.
- Native CPU render, with the same camera/material approximation as the ordinary headless view. This is not path tracing or a physical-device/WebGL validation. More pixels do not automatically add missing geometry or texture density.
- `--tiled` is only available on `view`: build/watch, inspect contact sheets and old flag-form commands keep their prior behaviour. `--out` must be PNG.
- If a process is forcibly interrupted, an incomplete dot-prefixed `.partial-…` file may remain next to the requested output; it is not the final image and can be removed.

## Seam acceptance

Tests compare **every decoded output pixel** to the existing single-frame renderer at smaller resolutions across multi-tile boundaries, including AA2 weathered paint/glass/contact shade; orthographic cuts and floor shadows; AA3 clay/parts; and all supported material channels. Exact bytes, alpha, camera metadata and actual rendered part lists must match, not merely appear similar in a thumbnail.

The native high-resolution path is for complex asset inspection: render an assembled model's whole scene at one camera, then use separate precise views to check small metal openings, seams, face details or material variations. A whole-frame high-resolution output does not change editable source or geometry.
