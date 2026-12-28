# 3D detail engine art benchmarks

Independent original visual collectibles, not game runtime assets or physical engineering designs. Each archive contains self-contained editable Model Script, a standard GLB and validation. Actual views are from the headless CPU renderer. These are intentionally nonfunctional decorative art and have no interactive targeting or weapon mechanisms.

| Model | Native archive | Actual preview | Detail |
|---|---|---|---|
| Kelp Loom | [ZIP](KELP-LOOM.zip) | [hero](kelp-loom-hero.png) | 18 parts, 143,924 triangles, sculpted shell, enamel, ornamental brass and cabochon |
| Auric Weft | [ZIP](AURIC-WEFT.zip) | [hero](auric-weft-hero.png) | 17 parts, 141,572 triangles, ornamental petal loops and ceramic |
| Star Pop | [ZIP](STAR-POP.zip) | [both faces](star-pop-both.png) | 25 parts, 192,406 triangles, sealed brightly colored fantasy arcade collectible; code-authored static decorative SVG panels and relief |

Kelp and Auric reproduce exact GLBs on the shared 3D detail engine Phase 1 candidate (#613). Star Pop requires the subsequent shared SVG Panel/Face Art functions to rebuild the editable script; the static GLB itself can be opened in other GLB-capable software. All three have independently checked finite indexed meshes, no degenerate triangle references or invalid indices, and byte-identical native reexports on the respective candidate. A few visual thin-relief print heuristics are retained in the reports. No physical device render, game integration, rigging, real mechanics, or performance/LOD claim.

For the civilian minibus benchmark of the first tool tranche, see [Karoo Link](../south-africa/references/SA-KAROO-LINK-HERO-DETAIL.md).

## Phase 2: detail beyond standard previews

- [Sewn soft props native source + GLB](SOFT-PROPS.zip), [actual modeled seams and gathered wrinkles](SOFT-PROPS-ACTUAL-PREVIEW.png): two closed meshes, 106,240 triangles. Real hole in the ring; entirely visual geometry, not a pressure/strength/buoyancy simulation.
- [Tiled proof sheet](tiled-native-inspection-proof.jpg), [actual 7680x4320 native albedo capture](cage-8k-albedo.png), [full-model 4K capture preview](karoo-hero-4k-preview.jpg): a single consistent camera, computed in tiles with verified exact ordinary-render parity, never upscaled.
- [KASI WAVE radio hero](KASI-WAVE-hero.png), [dial macro](KASI-WAVE-dial-macro.png), [native compact pack and acceptance notes](../south-africa/references/SA-KASI-WAVE-HERO-DETAIL.md): real geometric illustrations and openings, 68 parts/162,172 triangles, no music or radio functionality.
