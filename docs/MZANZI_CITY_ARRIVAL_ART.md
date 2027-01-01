# MZANZI city arrival artwork

Three original artworks delivered to the owner in chat are used at the existing `Life.arrive()` region transition, not as loading scenes or new gameplay state. The source PNGs were retained unchanged outside the release; the game ships full-resolution, uncropped 1672×941 WebP conversions at quality 87 (Pillow/libwebp, method 6). Only the arrival city's image loads, with no startup loading dependency. The normal three-second queue still governs timing, pause/phone state, and same-region deduplication. Towns, missions and unrecognized locations retain the existing text card. The title and regional subtitle remain text in a polite, atomic status region; the graphic is decorative to assistive technology because it repeats the city title. Missing/slow images display the existing title immediately, and late completions cannot overwrite a newer card. The upper-screen artwork preserves its full aspect ratio with noninteractive pointer behaviour and reduced-motion support.

| Artwork | Original PNG SHA-256 | WebP bytes | WebP SHA-256 |
| --- | --- | ---: | --- |
| Cape Town | 140415d88b06e6b44821aba668e8e1c3a78fbf68136bd913e29fbe1564436ad4 | 327868 | 66199a84b52cd5e863f65dae4375430a907bbea5e64acf70ca7aed8c5274a4ff |
| Johannesburg | 1d73273c6822188a351bdad65436ecc3eda8e26e978a79c88faa5e9fbda69559 | 489404 | 80a001fada98e7d94c1bce82a44fa5f801718716a3ace542fb83de9fc5b3d4ef |
| Durban | a8d08cf377c3885894499592e76e7d065870513386f5e7ee9f518d4d992c2ee8 | 444412 | c82b65a6a904b3c69b2e9df77afdbcd66d9739cc92cac5d8b3559cd4d0cc20f5 |

The three WebPs total 1,261,684 bytes (13.6% of the 9,250,473 original bytes), or at most 489,404 bytes fetched for a single arrival. No external artwork or asset library used.

Verification: `CHROME=/path/to/chromium node tools/mz-city-arrival-browser.mjs` drives real `Life.arrive()` and `Shell` DOM/queue/render methods with a lightweight region fixture, not an independently reimplemented UI. All three images decode at the source dimensions and fit without cropping at desktop 1280×720, portrait 390×844, and landscape 844×390; input hit-tests reach the underlying play surface, same-region tile updates do not queue more cards, smaller-town/mission fallback, forced failed HTTP decode, reduced-motion, screen-reader attributes and phone queue behaviour all pass. Adjacent native HUD/pause/welcome/launcher tests pass 19/19, with the exact tracked packed room fixture. This is a native UI/region-state test, not a full mapped-world game session or physical-device accessibility certification.
