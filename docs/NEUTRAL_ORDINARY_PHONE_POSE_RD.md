# Ordinary phone pose study: native size, source-digit occupation, bounded authored chains

This is a separate optional local visual diagnostic built on the [phase9 native scale and source material study](NEUTRAL_NATIVE_GRIP_STUDY.md). It uses the real stock adults Sienna and Jules, their generated native-size static arm/hand and sleeve geometry, the existing native High skin/cloth materials, and a static ordinary handset shell. It does not change Character, Motion Study UI, gameplay, input, player/device camera, saves, account, any actual user look or real device permissions.

## Source audit

The existing anatomical hand pose helper in `src/hx/hands.js` derives each finger's local bend axis from the fitted rest skeleton and uses three segment curl values plus spread/opposition. It is a general articulated character system. The **ordinary handset** cut in `src/core/phone/grip.js`, however, is a separate one-off static extraction: it maps wrist-to-middle-knuckle (nominal 92 mm before the phase9 visual study), poses each segment toward authored absolute target directions, and bakes real skin/sleeve geometry to a plain mesh. It has no explicit phone collision or per-character joint/contact solve.

Phase9 reversed that 92 mm normalization for both stock rigs and retained material/UV/source fields. The native Jules hand visibly crossed the screen at original handset placement; phase9's reversible translation study cleared the display but had remaining strict interior points. To identify which actual parts drive that, this study labels every retained source vertex by the greatest aggregate skin weight for each digit (1 thumb, 2 index, 3 middle, 4 ring, 5 little, 0 other hand/forearm). That is a conservative skin-influence attribution, not a texture mask or precise anatomical segmentation.

| Original handset placement at native scale | Sienna | Jules |
|---|---:|---:|
| Total screen-front skin vertices | 0 | 41 |
| Thumb / index among front vertices | 0 / 0 | 10 / 31 |
| Total strict rounded case-slab interior vertices | 116 | 92 |
| Thumb / index / middle among interior vertices | 21 / 95 / 0 | 5 / 85 / 2 |
| Exact native wrist-to-middle-knuckle | 95.9633 mm | 116.6367 mm |

The prior bounded shell-only translations leave Sienna 1 strict interior point (thumb influence) and Jules 64 (12 thumb, 52 index), with both displays clear. The same native unmodified finger geometry and shader coordinates are the reference for this experiment.

## Candidate design and reproducibility

No source look is altered, no hand/arm scale is changed, and no new pose is authored for any other activity. Use the existing ordinary phone grip extractor with a deep copy of that phone's target directions. Rotate the existing **index chain** toward the handset rear by at most 18 degrees and the **thumb chain** toward rear, outside, or a rear-outside diagonal by at most 15 degrees. A chain rotation uses a single inferred base-axis quaternion applied to all three target directions so the downstream relative segment angles do not fan independently. Wrist, palm, forearm, knuckle anchor, and digits 3–5 remain byte-for-byte unchanged. This is a small visual pose family, not a medically validated anatomical joint-limit solver or exact live skeleton retarget. The existing stock extractor still computes its original native bone transforms and the phase9 adapter restores the exact body-specific scale and material partitions.

The 111 nonzero combinations use index angles 0–18° in 3° increments and thumb 0 or 3–15° in 3° increments for the three permitted directions. Each candidate is evaluated twice against a **fixed** handset: (1) original placement and (2) where available, the identical previously measured bounded translation. Neither candidate search moves the phone to create a deceptive gap. To qualify:
- zero projected screen-front skin vertices;
- strictly fewer interior slab vertices than the matching native reference;
- three or more index-dominant vertices near the exterior rear surface and three or more thumb-dominant vertices near the side surface (at most 1.5 mm away);
- nearest exterior rear skin vertex less than 0.3 mm away;
- all 15 legacy marker segment lengths must match the native baseline to within 0.35 mm (markers are rounded to 0.1 mm before the inverse scale correction).

Rank by fewer strict interior points, lower max depth, smaller change in target direction, and more index rear-near points. This keeps two distinct support sites rather than minimizing overlap by separating the entire prop from the hand. Vertex counts and nearest-point proximity remain **proxies**: they do not certify triangle/solid contact, physical forces, full anatomical articulation or no self-intersections. Raw/skin vertex-shader effective position methods follow phase9. A null candidate is retained as an explicit failure and no adjusted image is produced.

```sh
npm ci
node --test tools/neutral-native-grip-study-test.mjs tools/neutral-hand-pose-study-test.mjs

PLAYWRIGHT_MODULE=playwright CHROME=/absolute/path/to/chromium \
  N0_STOCK_MODE=pose N0_STOCK_EVIDENCE=/tmp/n0-ordinary-phone-pose \
  node tools/neutral-stock-grip-probe.cjs
```

The default Low-tier stock diagnostic remains available; `N0_STOCK_MODE=native` retains the phase9 High native-size comparison. The new `pose` mode uses the native High shader source and renders actual matched front/profile/rear/macro views for the two fixed-placement scenarios and any qualifying pose candidate. It writes only explicit local evidence. Every nonlocal browser request is blocked. The report captures source mesh and clone digest checks; the browser context is isolated from all existing accounts, saves, storage and user appearance.

### Root-only study and second support gate

The first actual root-only run found a Sienna original-placement candidate (index rear 18°, thumb outward 6°), reducing interior points 116→37 while keeping the screen clear and providing index/side near points. However, the profile image exposed an elevated distal index. The vertex total alone is insufficient. The small Jules candidate at the previously bounded shell (index rear 3°, thumb rear 3°) reduced interior 64→44 with zero screen-front points and 18 index near rear / three thumb near side, but did not solve all contact. No root-only qualifying Jules original-placement or Sienna bounded-placement candidate was observed.

The refined proof adds source-influence labels for **which segment** dominates each vertex, not just which digit. In addition to the 111 root-only probes, 90 controlled index-middle counter-bend probes add 6°, 12° or 18° middle-chain return toward the rear shell to 6°, 12° or 18° root rear tilt with smaller thumb variants. The two downstream index targets turn together, so their distal relative angle is unchanged; only the intended middle-joint relative angle can change within the 18° bound. Crucially, eligibility now also requires at least one **middle/distal** vertex near the rear for the index and at least one middle/distal vertex near the side for the thumb. This is a stronger anti-floating support check and still only a measured geometric proxy. The aim is to stop lifting an entire straight finger away merely to game the overlap count.

## Actual refined result and visual decision

| Measured fixed-placement scenario | Qualifying numeric variants | Selected result |
|---|---:|---|
| Sienna original shell | 60 / 201 | 15° rear index-root tilt; 0° middle/0° thumb; screen 0→0, interior 116→43 |
| Sienna earlier bounded shell | 0 / 201 | No improvement satisfying both support sites; retain no candidate |
| Jules original shell | 0 / 201 | Screen-through fit remains unresolved at native scale |
| Jules earlier bounded shell | 0 / 201 | No candidate satisfying distal thumb-side support and remaining constraints |

The selected Sienna origin numerical candidate has 12 index near-rear vertices (only one middle/distal), five thumb near-side vertices (one middle/distal), closest exterior rear point 0.114 mm and max strict interior depth 4.16 mm. The source index-root direction changes 15° while its intersegment angles are preserved to floating-point precision. The actual matched profile image **still shows the index tip lifting away**. It is therefore an experimental numeric candidate, not accepted as a realistic final phone contact. The baseline had 16 middle/distal index near-rear vertices. A one-point minimum is still too weak for an actual comfortable-looking support.

The stronger label analysis showed that Jules' earlier bounded shell still has three exterior thumb-side-near vertices but **zero** middle/distal thumb-side-near vertices; the index has 14 middle/distal rear-near points. None of the 201 variants resolves that while satisfying screen and overlap gates. The earlier aggregate-support 3°/3° result does remain useful as a clearly labelled **prior experimental visual comparison**: its display is clear and 64→44 strict interior points, but it is not accepted under the strengthened support criterion. The actual matched front/profile/back images show its small change rather than an artificial scale shrink.

Both experiments used the same real native stock models under the same camera and lighting; the original root-only run emitted 34 actual 960×800 High WebGL screenshots, and the stricter run emitted 30. The stricter run reported 201 tested candidates per character, zero rejected marker-length tests, maximum rounded segment difference 0.150 mm (Sienna) and 0.146 mm (Jules), unchanged source/stock clone at every render, and matching first/final rigid-motion frame hashes. 134 served asset Git blobs and 11 source blobs match the exact repository baseline. No browser warnings/errors, missing requests, external requests or storage keys.

The companion [neutral-ordinary-phone-pose-report.json](neutral-ordinary-phone-pose-report.json) includes the exact strict observed metrics, source-weight segment counts, selected authored target arrays, relative-angle and segment checks, before/after render hashes, and the earlier root-only observed candidates and matched render hashes. The regular `pose` mode reproduces the final stricter selection; the earlier aggregate-support observations are retained as historical experiment evidence, not a claim that the stricter mode accepts them. The screenshots are generated on demand by the standalone local probe.

**Recommendation:** stop here rather than loosen the acceptance condition or hide the larger stock hand by normalizing dimensions. This bounded directional family cannot guarantee comfortable ordinary phone contact on both stock rigs. A real neutral authored pose tool needs actual individual finger-base and local middle/distal hinges from fitted wrist/hand anatomy, preserved native size, contact constraints against an ordinary handset surface, triangle/solid checks and continuous grip support reviewed across real front/profile/rear views. The existing local hinge definitions are a good source-aware starting point; the ordinary handset visual cut should not become another independent approximate anatomical system. Keep this work isolated from production gameplay and existing saved projects.
