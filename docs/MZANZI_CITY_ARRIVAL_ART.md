# MZANZI city arrival artwork

Three original artworks delivered to the owner in chat are used at the existing `Life.arrive()` region transition, not as loading scenes or new gameplay state. The original source PNGs are archived unchanged in `assets/core/city-arrival/source/`; the game ships full-resolution, uncropped 1672×941 WebP conversions at quality 87 (Pillow/libwebp, method 6). Only the arrival city's image loads, with no startup loading dependency. The normal three-second queue still governs timing, pause/phone state, and same-region deduplication. Towns, missions and unrecognized locations retain the existing text card. The title and regional subtitle remain text in a polite, atomic status region; the graphic is decorative to assistive technology because it repeats the city title. Missing/slow images display the existing title immediately, and late completions cannot overwrite a newer card. The upper-screen artwork preserves its full aspect ratio with noninteractive pointer behaviour and reduced-motion support.

| Artwork | Original PNG SHA-256 | WebP bytes | WebP SHA-256 |
| --- | --- | ---: | --- |
| Cape Town | 140415d88b06e6b44821aba668e8e1c3a78fbf68136bd913e29fbe1564436ad4 | 327868 | 66199a84b52cd5e863f65dae4375430a907bbea5e64acf70ca7aed8c5274a4ff |
| Johannesburg | 1d73273c6822188a351bdad65436ecc3eda8e26e978a79c88faa5e9fbda69559 | 489404 | 80a001fada98e7d94c1bce82a44fa5f801718716a3ace542fb83de9fc5b3d4ef |
| Durban | a8d08cf377c3885894499592e76e7d065870513386f5e7ee9f518d4d992c2ee8 | 444412 | c82b65a6a904b3c69b2e9df77afdbcd66d9739cc92cac5d8b3559cd4d0cc20f5 |

The three WebPs total 1,261,684 bytes (13.6% of the 9,250,473 original bytes), or at most 489,404 bytes fetched for a single arrival. No external artwork or asset library used.

Verification: `CHROME=/path/to/chromium node tools/mz-city-arrival-browser.mjs` drives real `Life.arrive()` and `Shell` DOM/queue/render methods with a lightweight region fixture, not an independently reimplemented UI. All three images decode at the source dimensions and fit without cropping at desktop 1280×720, portrait 390×844, and landscape 844×390; input hit-tests reach the underlying play surface, same-region tile updates do not queue more cards, smaller-town/mission fallback, forced failed HTTP decode, reduced-motion, screen-reader attributes and phone queue behaviour all pass. Adjacent native HUD/pause/welcome/launcher tests pass 19/19, with the exact tracked packed room fixture. This is a native UI/region-state test, not a full mapped-world game session or physical-device accessibility certification.

## Revised transparent bumper stickers

The owner's follow-up requested retro, transparent bumper-sticker silhouettes instead of full rectangular posters. The previous WebPs above stay intact as archived artwork; the real arrival queue now requests only the matching `assets/core/city-arrival/stickers/*.webp`. The source PNGs provided separately to the owner are archived without modification in `assets/core/city-arrival/stickers/source/`. The archived poster PNGs and WebPs are not requested by this runtime. The revised runtime uses a silhouette drop shadow (not rectangular card shadow), natural per-city aspect ratio, no background/border and no opaque caption box. Text fallback, original subtitle, pointer passthrough, queue duration, same-region suppression, accessibility and reduced-motion semantics remain. Desktop and portrait/landscape sizing keep the art above the playable centre.

Runtime WebPs retain original dimensions and byte-identical decoded alpha channels, encoded with Pillow/libwebp quality 87, method 6, alpha quality 100. The three source PNGs total 4,491,406 bytes; only 585,130 compressed bytes in total (13.0%) can be requested over three separate arrivals. Source PNGs are not requested by the runtime.

| Sticker | Dimensions | Original PNG SHA-256 | Runtime WebP bytes | Runtime WebP SHA-256 |
| --- | --- | --- | ---: | --- |
| Cape Town | 2172×724 | 5df9764eff35619a4b1ad24bfb3b7460ae020bdfc19c00a6130caab44902878d | 186412 | b34ecab09fe7bd69bd6f9cc4b1e949bda56c75e5d2404d0d343786a0b12b793b |
| Johannesburg | 1920×819 | 9a7702d2f8249e92b03fc8efe16e405111e897f53da1b617b7b8c660067f5614 | 163814 | 0cf758d445fd4801e36371918054a58448ca292a4975534e77c491f9e7c13617 |
| Durban | 2172×724 | 8b80454fe2d6531e94d08efef421815acc4e684ce84a3755efb1bb77890ad9a8 | 234904 | 509d69cefc1023442e0a188c071998e013c72196ce2dbd50b5a05674ff8b416e |

Native Chromium rerun proves actual `Life.arrive()` and `Shell` overlays at 1280×720, 390×844 and 844×390 using bright/day and dark/night fixture backgrounds. Each decoded image exposes genuine transparent pixels (sampled 30–40% fully transparent); card, artwork and caption computed backgrounds are transparent and art has no rectangular shadow or border. The test checks native dimensions/ratio, position above centre, no control interception, live-region accessibility, reduced motion, fallback on a forced HTTP failure, plain town/mission titles, no repeat on 50 same-region updates and existing phone queue behavior. Adjacent HUD, welcome, mode and launcher regressions passed 19/19 with exact packed-room fixture. These are UI-compositing screenshots with controlled backgrounds, not production-world screenshot captures.
