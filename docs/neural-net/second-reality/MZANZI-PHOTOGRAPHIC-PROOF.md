# Actual Cape Town photographic renderer witness

Isolated snapshots: exact ninth 0ba3d92 and tenth 8bb4d34; all 14 changed relevant source blobs individually matched Git hashes. No root checkout modification. Exact tracked Cape Town t_-2_4 packed dataset and existing city/surface/relief atlases, actual heightfield, rasterized surfaces, roads, 94 nearby source-generated buildings (47,728 base triangles), 539 generated street lamp records and original player plus deliberately held second Car model. Same held street camera and region pose (-1440.784,29.521,4397.040); tenth also adds 19,992 native near detail triangles (430 frame units, 34 bands, 40 rooftop units), base triangle count identical.

Actual full streamed cinematic render policy and createPost composer: Ambient, Air, Clouds, Bloom, Grade, native sky PMREM, dual directional shadow logic, mirror at night, no portrait lens in driving; existing Cape Town palette/grade and Daylight exposure. Tenth photographic output active, ninth Film output active. Tenth exactly one actual 270-intensity near player spotlight shadow enabled at night; all practical lights zero by day. Both 23:00 exposure 1.02, hemi .33, moon .3174, environment .1296; both 14:00 exposure .89, hemi 1.401258, sun 5.601678, environment .560447. Full composer WebGL screenshot verification passed no shader/GL/type errors. Native software raster 760×456 with bounded visible geometry; camera far clipped to 450m, not full map/cloud horizon. No live world UI, streaming, simulated NPCs, full regional mountains or terrain occlusion outside tile. The held second car is a repeatable comparator, not a claimed traffic event. No actual GPU/mobile performance certification.

## Display pixel metrics (JPEG display luminance Y', 0..255, not physical photometry)
| Metric | Ninth | Tenth |
|--|--:|--:|
| Day mean Y' | 116.68 | 118.53 |
| Day road sample mean | 143.27 | 142.68 |
| Day 99th percentile Y' | 221.17 | 208.51 |
| Day peak channel ≥252 pixels | .086% | .005% |
| Night mean Y' | 39.63 | 46.85 |
| Night road sample mean | 29.99 | 40.51 |
| Night 99th percentile Y' | 175.88 | 169.56 |
| Night peak channel ≥252 pixels | .122% | .039% |
| Night held-car highlight ROI, peak channel ≥252 | 29.54% | 9.67% |

This is ninth-to-tenth, not the earlier brighter pre-night-calibration world. New result lifts shadows/midtones while compressing highlights. Day road tone is effectively unchanged and highlights less blown; night is modestly *brighter in the shadows* than ninth, not globally darker. Headlamp-lit second car retains yellow/cream pigment rather than going white; actual shadow planner is active, but this wide view does not isolate each shadow's pixel contribution. The stronger independent practical-light on/off fixture remains complementary evidence. No claim of photorealism/AAA.

`previews/long-street-photographic-comparison.jpg` is a simple labeled layout of exact native screenshots, `...-headlamp-highlight-detail.jpg` explicitly enlarged crop rather than separate camera render. All four raw images retained. Browser script `tools/photographic-long-street-browser.mjs`, input tile/atlases symlinked to existing retrieved authentic project assets.
