# Neutral handset study: preserve native scale, source surface channels and material partitions

Builds on [the actual two-character stock grip probe](NEUTRAL_STOCK_GRIP_RD.md). This is an **opt-in standalone High-tier WebGL visual experiment** in the existing local diagnostic, not a new gameplay mode or an integration into the Motion Study page. No changes to Character, Device, gameplay input, recording, save data, avatar appearance, or project/account state.

The measured Character source blobs are the same ones documented in the stock study. This phase was prepared on the phase8 source checkout at `1f0f41e47f4662994b77cd10f916a1505a3ba92c` with its standalone phase8 stock-probe additions. The actual observed source and asset Git-blob hashes are included in the companion report.

## Reproduce

```sh
npm ci
node --test tools/neutral-native-grip-study-test.mjs

# Optional: provide a verified local copy of committed assets/human via
# N0_STOCK_ASSETS; the default is the actual repository's assets.
PLAYWRIGHT_MODULE=playwright CHROME=/absolute/path/to/chromium \
  N0_STOCK_MODE=native N0_STOCK_EVIDENCE=/tmp/n0-native-grip \
  node tools/neutral-stock-grip-probe.cjs
```

Without `N0_STOCK_MODE=native`, the existing phase8 Low-tier fixture remains the default. The opt-in High-tier diagnostic compares nominal baseline skin and sleeve extraction from the same actual stock source with the native-size, shader-restored adapter. Both use fixed, matched camera poses and light, including a macro view. It creates two independent browser contexts and only allows requests to the local static test server. Both file output and preview are temporary, explicitly launched, and no persistence API is used.

## Native visual contract

The actual ordinary handset extractor poses a cutout of the arm/hand once and uniformly normalizes wrist to middle knuckle to 92 mm (see `src/core/phone/grip.js`). The tool-only adapter in `tools/neutral-native-grip-study.mjs` uses that existing extractor, not a duplicate finger-pose solver. It verifies the native source index/UV ordering; restores the actual fitted wrist-to-knuckle scale with the inverse uniform factor about the original nominal knuckle anchor; and remaps source attributes and source material partitions to the exact selected mesh vertices and faces. The source body, garments, rig, pose constants, Device and production bundles are not modified.

1. Source triangle iteration reconstructs the exact cut mapping (a face is retained only when all three vertices meet the existing arm-weight threshold). Any wrong index count/order or source UV correspondence stops the experiment. No nearest-position guesses or material reassignment based on a screenshot.
2. Preserve the actual source material slots and retained ranges, including implicit single material. Material groups cover all retained indices exactly. The 5 Node tests cover ordered two-material ranges, partial-face rejection at an exact 0.5 weight, implicit group restoration, and rejection of corrupt same-count index, UV and vertex mappings. The two actual stock fixtures have single material slots per extracted mesh; multiple material range behavior is the synthetic unit test, not a claim about stock multi-material draws.
3. Use `cloneMaterial` for owned skin and cloth shaders/uniforms, keeping maps read-only. Preserve source face coordinates, beard/skin-region fields, cavity and tuck attributes, and clothing-edge/rest fields with the remapped values. If the inactive cloth-under or cloth-edge scalar does not exist on the source preview, explicitly fill zero. The native cloth shader uses its fitted positions when `clRest` is absent: copy that source position fallback into the baked grip rather than using posed static phone-space positions. For skin, add exact source rest position/normal attributes so triplanar pore/dye detail stays in original fitted metric space while actual rendered geometry remains in posed coordinates. Source polygon order, UV, fields, and group counts are independently checked. This is the existing High shader with its existing hero fill on the cloned stock material, not a new skin aesthetic or a promise of high-quality results on every browser.
4. The existing nominal pose is not automatically a correct real-size grip for every adult. Restoring source scale alone is deliberately **not a collision or ergonomics fix**. If higher-detail rendering exposes existing sleeve/head/body fit artifacts, record them; never hide them by shrinking the character's hand. Contact diagnostics measure raw mesh vertices and the baked skin vertex-shader tuck/cloth displacement (not fragment normal detail). They are conservative rounded slab samples with a margin and do not test all triangle crossings or physical force. See the phase8 study for bounds and definitions.

## Measured original and native scale

| Actual source | Sienna | Jules |
|---|---:|---:|
| Source rig | 163 bones / 1.660 m | 163 bones / 1.810 m |
| Wrist-to-middle-knuckle source distance | 95.9633 mm | 116.6367 mm |
| Uniform normalization reversed by | 1.0430795× | 1.2677902× |
| Exact selected body indices | 10,980 | 10,980 |
| Exact selected sleeve indices | 1,491 | 5,607 |
| Material ranges per extracted body/sleeve | 1 / 1 | 1 / 1 |
| Nominal static extraction skin / cloth shader | absent / absent | absent / absent |
| Native adapter skin / cloth shader | present / present | present / present |
| Native source-mapped body region/cavity/rest/normal fields | retained | retained |

The actual High source renders complete. The hand and sleeve are the real generated stock source geometry and material pipeline. The visual change in size is modest for Sienna (4.3% larger than normalized) and pronounced for Jules (26.8% larger). The matched front and rear macro images make the geometry differences obvious, including a visibly crossed screen on Jules. Texture/relief is not magically photorealistic and the isolated sleeve cut is still not a full posed upper arm.

The first measured native-scale raw envelope proxy for Sienna rises from 104 to 116 strict interior skin vertices; Jules falls from 105 to 92 but now has **41 screen-front skin vertices (previously zero)** and legacy `covers()` reports approximately 32.38 mm. The one-direction +0.25 to +6 mm placement sweep cannot produce a qualifying native Jules result. Any absent candidate is deliberately not rendered as an adjusted success. The restored skin shader includes its existing displacement fields; measure them separately before attempting to attribute visual intersections to a shader.

## Additional bounded phone-art placement experiment

The native adapter adds a separate translation-only grid (nothing changes in the posed hands or garments). Grid: x/y = -4, -2, 0, 2, 4 mm; forward z = 0–8 mm at 0.5 mm increments; keep only total displacement ≤9 mm. Require zero display-front vertices, fewer strict interior vertices, at least three exterior rear and three exterior side skin vertices within 1.5 mm, and the closest outside rear point <0.3 mm. Prioritize fewer interior vertices, then lower maximum interior depth, more rear-near points and shortest displacement. All tests use the actual static positions plus the existing skin vertex-shader tuck/cloth offset; both stock hand cuts had zero vertex displacement.

| Measured native-scale result | Sienna | Jules |
|---|---:|---:|
| Grid points tested / eligible | 409 / 279 | 409 / 41 |
| Chosen handset translation in local mm | -4, 0, +8 | -2, 0, +8 |
| Display-front vertices | 0 → 0 | 41 → 0 |
| Strict rounded slab interior vertices | 116 → 1 | 92 → 64 |
| Max strict interior vertex depth | 4.18 → 1.16 mm | 4.23 → 4.17 mm |
| Near exterior rear skin vertices | 27 → 13 | 19 → 21 |
| Near exterior side skin vertices | 5 → 3 | 1 → 3 |
| Closest outside rear vertex | 0.216 → 0.068 mm | 0.031 → 0.093 mm |

The genuine matched Jules front image shows the display visibly clear with the bounded translation compared to the large crossing at the native original placement. The other views confirm that the handset remains close to the actual fingers, but its contacts are **not solved**. Sienna's 1 remaining interior vertex does not certify no crossing; Jules still has substantial inner penetration, despite a clear front screen. Both candidates hit the upper z bound, which is evidence for authored contact geometry instead of continuously pushing the handset away. The view with the isolated forearm edge also reveals a sleeve cutoff; a complete character/arm pose or intentional camera framing is still needed.

The complete run wrote 40 actual 960×800 Chromium WebGL screenshots (21 Sienna, 19 Jules; no pretend successful one-axis adjusted Jules shot). Hero, front, right, back, rear macro and matched bounded-candidate views allow honest inspection of the ordinary prop from multiple angles. Baseline and native rigid lift/lower first and final screenshots each matched their own PNG hashes. The two actual stock rigs and their clones remained unchanged in the tested digest at every frame. The largest Float32 position rescale error against the exact analytic inverse normalization was 14.9 nm, not a statement about posed contact accuracy. All 134 requested Character asset blobs matched the captured repository commit; no missing requests, browser warnings/errors, external network requests or storage entries.

The companion [neutral-native-grip-report.json](neutral-native-grip-report.json) has all observed per-part attributes, groups, contact proxies, source scale factors, bounded search outcomes, source/asset Git blobs and actual render hashes. Screenshots are emitted by the explicit local diagnostic rather than duplicated in the repository.

**Next:** introduce a genuinely size-aware authored ordinary-handset grip drawing from the stock rig with per-digit hand support, actual triangle/solid clearance and multiple view acceptance, only in an isolated neutral visual study. A rigid translation is not a substitute for that. Keep full Character rig and source materials independently owned, preserve the original scale, and integrate nothing into the live player or Device until all visual and geometric tests can pass.
