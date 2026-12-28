# Texture review: count the texture cost in the actual GLB

High-detail props may have small compressed GLBs while requiring many more megabytes of decoded/mipmapped texture storage. This read-only audit inspects an already exported self-contained native GLB. It does not regenerate the model, fetch images, recompress/deduplicate the file, change material maps, modify the runtime, or recommend arbitrary reductions.

~~~bash
node tools/n0.mjs model texture-review camera.glb --json
node tools/n0.mjs model texture-review scooter.glb --sizes 128,256,512,1024 --target-density 1024 --out NEW-report.json
node tools/n0.mjs model texture-review lod-pack/lod2.glb --sizes 256,512 --target-density 1024
~~~

**Input and estimates.** The supported schema is n0ise's own current static GLB with embedded PNGs, native meshes, an acyclic node tree and ordinary native material extensions; unsupported external images, animated/skinned/morph/extended geometry or different generator schemas are refused. No third-party decoder or external network is used. If the source contains the historical combined LOD/collision roots, the audit counts all reachable mesh/material references; inspect independent files made by [lod-pack](MODELING_LOD_PACK.md) for a one-level budget.

The report includes:

- Each embedded PNG's actual encoded byte count and SHA-256, dimensions, bit depth and stored channel count from IHDR, unfiltered sample bytes implied by the header, exact full mip dimensions (including odd axes and 1×1), approximate RGBA8 base/full-mip bytes.
- Each texture object, referenced image and sampler (wrap and min/mag filters), each reachable material binding with native glTF material/texture/image indices, shader slot, expected channels and transfer class, and count of unbound objects.
- Exact identical **image payloads** and redundant encoded bytes. Separately, compatible estimated GPU resource reuse groups use the actual image index (authored) or payload hash (potential reuse), sampler state, transfer class and semantic role (normal versus scalar data versus color). Two clearcoat channels using the same texture are counted as one resource. The same PNG bytes with different transfer/sampler/role are **not** automatically counted as a compatible GPU duplicate.
- Approximate RGBA8 allocations with actual sampler mip requirements and a conservative compatible-payload-sharing estimate. These are not measured resident VRAM: drivers, compression, texture formats, streaming, native image decode, mip generation and importer caching can differ. Encoded bytes, hypothetical GPU bytes and per-material referenced bytes are separate quantities. Per-material numbers overlap when shared; don't sum them.
- Actual world-transformed triangle surface area and absolute UV0 triangle area; area-weighted p10/p50/p90 area-equivalent repeats/metre. Scale those by the actual square root of image pixel area for projected texels/metre. Reports include zero-UV and unmapped area, plus material and named-node breakdowns. This is not a per-axis density guarantee, screen-space resolution, proof of nonoverlapping UVs, or texture quality score.
- Optional square-resolution plans and a user-selected positive texels/metre threshold. The fraction of mapped surface at/above the target and the smallest listed size whose p10 meets it help compare choices. The estimate assumes the same UV layout and an RGBA8 texture at each requested size; it does not rebake the image or preserve fine micro-patterns automatically. Inspect actual map channels and matched in-engine close/distant crops before changing production resolution.

`--sizes` takes 1–5 distinct integer axes from 64–2,048 (default 128,256,512,1024); `--target-density` is optional. `--limit` sets 1–40 material rows in the text summary; JSON includes all. `--out` writes a new .json file exclusively; input remains untouched. Bounds: 512 MiB GLB input, 512 images/materials, 10,000 nodes, 1.5M triangle references, image headers up to 8,192 pixels per axis. Use an independent selected native model/LOD for larger scenes.

## Measured current art, all original 512×512 PNGs

| Art | Triangle refs | Actual images / unique payloads | Active channel bindings | Encoded image bytes | Approx RGBA8 incl mips |
|---|---:|---:|---:|---:|---:|
| Stoep Light field camera | 223,576 | 18 / 18 | 18 | 3,720,273 | 25,165,800 B (24 MiB) |
| Koppie Run scooter RevB | 310,376 | 35 / 33 | 37 | 3,841,386 | 48,933,500 B (46.67 MiB) |
| Block Line barber station | 198,388 | 38 / 38 | 40 | 2,275,999 | 53,127,800 B (50.67 MiB) |

The scooter contains two exact, same-sampler/linear-normal pairs: honey ochre fleet accent / smoked green inset fairing normals, and brushed silver trim / warm anodised trim normals. They retain distinct color/material properties; their identical embedded normal PNGs could theoretically share two resources, saving 78,630 encoded payload bytes and approximately 2,796,200 RGBA8 mip bytes. No duplicate texture data was found in the tested camera/barber. The extra bindings on scooter/barber come from the actual packed clearcoat map sharing its R/G channels, not additional image uploads.

## Real resolution changes: same authored geometry, rebaked maps

The camera and barber native sources were reevaluated and exported at new texture resolutions. Every named source mesh's position, normal/tangent, UV and index accessor payload and material-name assignment matched the corresponding delivered 512 reference exactly. No simplification or appearance map loss was silently attributed to geometry.

| Art / map size | Actual GLB bytes | Actual encoded images | Approx RGBA8 sampler mips |
|---|---:|---:|---:|
| Camera 512 | 11,548,300 | 3,720,273 B | 25,165,800 B |
| Camera 256 | 8,851,232 | 1,023,291 B | 6,291,432 B |
| Camera 128 | 8,100,168 | 272,241 B | 1,572,840 B |
| Barber 512 | 8,138,020 | 2,275,999 B | 53,127,800 B |
| Barber 256 | 6,492,512 | 630,576 B | 13,281,912 B |

The approximate GPU texture storage falls by 75% at half the image axis, but total file bytes fall much less because the hero geometry remains. At an illustrative 1,024 texels/m threshold the camera polished crown's area-weighted p10 is ~7,127 texels/m at 512; a 128 image would still exceed that threshold. Conversely scooter forest fleet paint is ~903 texels/m at 512, and barber checker lino ~492 texels/m at 512, each halving at 256. The localized drawer atlas is ~1,433 texels/m at 512 and ~717 at 256. Those are different art use cases, not one global resolution decision.

Actual decoded PNG inspection makes the caveat concrete: 128 loses the warm saddle leather roughness pore/crease pattern and the polished crown's finest brushed normal stripes even where the geometric density threshold appears comfortable; the principal drawer wear zones remain recognizable at 256. The raw-map comparisons use the same normalized crop, nearest enlargement for inspection and explicit contrast on the normal X channel, not fake renders or a claim about runtime texture filtering. Use distinct chosen material families/resolutions or approved shared maps only after real visual and runtime benchmarks. This read-only report is the measurement step, not an automatic texture optimizer.
