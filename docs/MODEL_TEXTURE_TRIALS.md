# Near-view selective texture trials: rank kiosk and service van

The original hero assets were audited with [texture-review](MODELING_TEXTURE_REVIEW.md). Candidate GLBs use the explicit [texture plan](MODELING_TEXTURE_PLAN.md) implementation over the phase-9 evaluator baseline (424ace1d19f7). Original native recipes, hero GLBs, runtime and default exports were not changed. These are calculated RGBA8 sampler-mip allocations, **not measured VRAM or frame-rate savings**.

| Asset / candidate | Original → candidate GLB bytes | Estimated texture storage (B) | Exact geometry and retained images |
|---|---:|---:|---|
| NEXT STOP rank kiosk — aged paper stock only at 256² | 10,862,364 → 10,685,528 (176,836 saved) | 43,341,100 → 40,195,372 (3 MiB saved) | 110 mesh nodes, 276,700 tris, 360 accessor payloads exact; 28 PNGs retained / 3 rebaked |
| Kleinwerk service van — blue & amber molded parts trays at 256² | 22,350,804 → 21,452,912 (897,892 saved) | 69,905,000 → 63,613,544 (6 MiB saved) | 250 nodes, 507,372 tris, 908 accessors exact; 44 PNGs retained / 6 rebaked |

Both candidates preserve the original full GLB node/mesh/accessor/material/texture/sampler descriptor values, UVs, normal/tangent/position/index bytes and all unlisted image bytes. All unlisted materials remain 512². The kiosk plan is `{"schema":"n0ise.texture-plan.v1","materials":[{"name":"aged paper stock","size":256}]}`.

**Recommended close-view candidate: kiosk paper only.** The paper stock covers ~0.2365 m² and retains an area-weighted p10 density of ~2,051 texels/m at 256. In independent matched Blender Cycles imports of the actual GLBs, the close counter paper blocks showed no visible finish/edge or printed-cover degradation in this tested view (940×620, 72 samples, fixed camera/light/seed). Whole-frame mean absolute RGB delta was 0.0126/255; exposed left/right paper-face region means 0.089/0.095. This is a conservative art candidate after a successful matched macro, not a device-wide quality certification. Large timber, sheet metal, roof, laminate and localized wear remain full-size.

**Service van trial:** the two tray plastics have higher projected density than large body surfaces, but their normal map micrograin is more sensitive to rebaking. Raw embedded-map comparison (256 rebake bilinearly sampled on the 512 grid, unit tangent-space normal angle; not a render or hardware mip comparison) gave mean/p95 angle differences of 2.815°/5.927° on each tray versus 0.356°/0.898° for kiosk paper. The matched 940×620 Cycles cargo macro had a close overall appearance, but the fine tray grain was subtly softer: whole-frame mean absolute RGB delta 0.392/255, blue/amber inner-tray region means 1.491/1.205. Hold the 6-MiB trial out of the recommended close-view plan until additional grazing-light and in-engine checks; consider it a distant/mid-view option. No blanket 256-size plan is endorsed; even at full 512 the van localized corner/step wear p10 densities are only ~342/311 texels/m, and the kiosk lower wear sheet ~459. Preserve those maps.

Exact duplicate normal PNGs also exist independently of resolution: kiosk spruce sheet/lower ribs (62,455 redundant encoded bytes, 1,398,100 B approximate compatible resource reuse); van ice/deep marine paint and blue/amber tray pairs (514,573 encoded bytes, 2,796,200 B potential compatible reuse). This review does not implement deduplication or change default export sizes.

## Evidence fingerprints

The locally generated review artifacts are identified by base name / SHA-256; no original assets or candidate GLBs are included in this documentation change.

- Kiosk native source: `bb388a0f7fe7d82cf0e04e408e516f1f696f0399a6e187e0fd5688c9102a5c94`; original GLB `cd0ea107514a8bd4716a8b1c28b65b7fcff44a07d307698d4b3d663c345b1bb9`; selective GLB `afda53b83b421e50d9b64f3e51d75504e7ad57c70812cf941cc8461449e91589`.
- Van native source: `b127726d0886fda64e59743c528fcf0096e6aa51ef56f03764108575470d7f5a`; original GLB `788b99ddd42f31d0f127be2e5d00ead10151109a095491393651c647ee3bd7d3`; selective GLB `663646d8dbfd025c91af7c25b2dc5db69d4ddaa25a90993eca75b5386407daf9`.
- `kiosk-proof.json` — `326d16cb75d698c9a801af13ff2560f1a326d36b5e1565675641c04e46868f9d`.
- `van-proof.json` — `6a051561c27387485823ccd9325680354771e42ed49e04262afda059837efcc9`.
- `kiosk-render-difference.json` — `6e99b533d004e4d9a07569b271dc80facffd5e42995bde42d633438172ae9cf8`.
- `raw-map-resample-observation.json` — `17d1bc418e2990c9e789de3c5f7b26e3dc0f95d43daf390a668731129b6d04ba`.

- `van-render-difference.json` — `537381cdfcfdebbff6a0d5c2280d5b76533c8f653a7287669ce82e327dc0c6c2`.
- `kiosk-paper-unscaled-ab.png` — `e0051bb0bc17792a3543754c754c35056a035c74ab9fa3485da75550fe9d589c`.
- `van-tray-unscaled-ab.png` — `f106a46a3c21cba94cd9a668a02a46b7169337513b21e4f643c8f60d581c10b0`.
