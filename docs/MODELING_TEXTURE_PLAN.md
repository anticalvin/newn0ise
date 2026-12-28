# Deliberate per-material texture bake resolutions

Use [texture-review](MODELING_TEXTURE_REVIEW.md) to measure the real asset's embedded-map budget and pixel density first. Texture size is an art choice: a small prop can have extremely high projected texels per metre while still losing fine brushed stripes or skin/leather relief if a procedural tile is under-sampled. This option therefore never automatically changes any material.

The headless exporter accepts an **explicit, optional** JSON plan with exact existing material names and a size for each selected material's procedural maps. Materials not listed retain the existing `--textures` resolution (normally 512). A plan may increase size as well as decrease it.

Example plan.json:

~~~json
{
  "schema": "n0ise.texture-plan.v1",
  "materials": [
    {"name": "fine charcoal rubber", "size": 256},
    {"name": "thumb-worn rubber texture", "size": 128}
  ]
}
~~~

Examples:

~~~bash
node tools/n0.mjs model build camera.pipe --textures 512 --texture-plan plan.json --out camera-selective.glb
node tools/n0.mjs model texture-review camera-selective.glb --target-density 1024 --out NEW-report.json
node tools/n0.mjs model lod-pack camera.pipe --lods .5,.2 --textures 512 --texture-plan plan.json --out NEW_PACK_FOLDER
~~~

The plan is an array, so duplicate material names are detected rather than silently overwritten by a JSON object's repeated key. Entries must name uniquely identified **used materials with baked patterns** in the exported source (including the current `lod-pack --only/--hide` selection). Unknown, unused, ambiguous, duplicate, untextured or malformed entries are rejected before writing. Size and base size must be integers 64–2,048; up to 256 entries, exact material names up to 256 characters, and 64 KiB CLI manifest files. A conservative 80-million map-texel work cap covers the complete selected material set including unlisted base sizes. A plan cannot be combined with disabled textures. `build --texture-plan` takes GLB output(s) only; `lod-pack` applies the same plan to every emitted independent level and its optional collision candidate, recording it in the manifest. Existing build options and ordinary unplanned GLB files retain their legacy output exactly.

Every existing map **for a selected material** is rebaked at the selected size: base color, packed metallic/roughness, normal when present, and the existing weather coating coverage/roughness channels when applicable. The material names/IDs, channel assignments, sRGB versus linear data interpretation, clearcoat extension, texture sampler/wrapping, UV projection, atlas zones, anisotropy and geometry are not changed. Existing maps on unlisted materials are byte-identical. The data model and interactive renderer do not use this option automatically; it only changes an explicitly requested GLB export. Native source remains intact.

The pure exporter API accepts the same object in `toGLB(result,{textureSize:512,texturePlan:plan})`. The public plan schema is identical to the CLI file. A plan specifying the same size as the base returns the same GLB bytes as no plan.

## Actual selective camera proof

The original Stoep Light field camera uses six distinct patterned materials, each with three maps at 512². The trial plan retains all maps for warm saddle leather, satin pewter shell, polished alloy crown and deep ink body at 512. Only fine charcoal rubber (small palm/rear grip surfaces, p10 ~13,899 texels/m at 256) changes to 256, and the tiny thumb-worn rubber patch (~0.000089 m², p10 ~2,223 texels/m at 128) changes to 128. The two target materials have high projected density, but their close-up microrelief still warrants visual review.

| Measurement | Original 512 throughout | Selective test |
|---|---:|---:|
| GLB bytes | 11,548,300 | 10,207,164 |
| Actual encoded image bytes | 3,720,273 | 2,379,188 |
| Approx RGBA8 with sampler mips | 25,165,800 | 18,087,912 |
| Mesh nodes | 59 | 59 |
| Triangle references | 223,576 | 223,576 |
| Material count / embedded images | 23 / 18 | 23 / 18 |

The selective trial saves 1,341,136 actual file bytes and an estimated 7,077,888 RGBA8 mip bytes (6.75 MiB, 28.125%). Native geometry/material descriptors, node placement, sampler state and all 197 accessor payloads are exact matches; 12 retained PNG payloads are byte-identical. The only six changed PNGs are the explicitly named color/roughness/normal triples at their selected sizes. The unplanned current export also matches the delivered original exactly. The previous legacy baseline and unplanned exporter matched across 103 material/atlas/anisotropy GLBs.

The figures are neither a GPU residency measurement nor a promise that a lower texture resolution looks identical at macro distances. Use the camera grips at actual near-view distances and inspect the changed channels before accepting a production plan. The full leather and main metal texture detail is unchanged by this specific trial; its source itself is not being repaired or simplified. Independent LOD selection, shader variants, geometry budget, device performance and compression remain separate issues.


### Visual review caught an overly aggressive choice

An independently imported, matched-camera GLB macro test shows why the tiny 128-pixel thumb-worn patch should not be blindly reduced: the texture above the FIELD 01 badge becomes visibly soft/blocky even though the example density target is met. That trial is a measurement, not a quality-approved production change. Two deliberately more conservative alternate plans were also built from the same source:

| Option | Changed map triples | Actual GLB bytes | Approx RGBA8 mip bytes |
|---|---|---:|---:|
| Grip only, thumb patch retained | fine charcoal rubber 256; other five 512 | 10,988,292 | 22,020,072 |
| Both at 256 | fine charcoal rubber and thumb-worn rubber 256; other four 512 | 10,348,064 | 18,874,344 |
| Aggressive test | fine rubber 256, thumb-worn patch 128; other four 512 | 10,207,164 | 18,087,912 |

The first keeps the special thumb-worn effect intact, saving 3 MiB of estimated texture allocation; the second saves 6 MiB and needs macro review. All three preserve 197 original accessor payloads and exact material/texture/sampler descriptors. Keep a special local-wear/detail map at 512 whenever close-up appearance calls for it. The exporter neither chooses nor enforces either alternative automatically.

The matched macro review found that even 256 visibly softened the special thumb-worn patch. The grip-only candidate preserves that localized detail and is the more conservative close-view choice pending in-engine testing.
