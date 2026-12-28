# Selected-part matte plate (geometric coverage only)

Baseline 151adc2b83a9ae87b09019dcf91766692c85a708, reconciled after #657. No dependencies or CLI owner-gate changes. Native example validated using the official authorized CLI, with no credential in artifacts.

## Why this matters
Material colour or Parts palettes cannot be used as masks. AA blends adjacent ownership, lighting changes the displayed RGB, and isolating a selected object changes both frame and occluders. Existing CPU photo renderer already holds nearest triangle ownership per raster sample after exact perspective and section clipping. The opt-in matte resolves selected names against the existing full-scene rendered parts, then maps nearest covered samples to one linear-coverage grayscale RGB plate; no shadows/lighting/tone, no new rasterizer. Values are round(255 * covered / AA²). Background and other nearest surfaces are black. Fully selected samples white. Fractional edges are 1/4 or 1/9 steps quantized to RGB8, not an exact analytical area or full Cryptomatte.

## User and agent contract
- Use mode matte with one or more comma-separated dotted branch/part selectors. Branch prefix matches only dot-separated descendants, not similarly prefixed names. Selectors do not alter visibility, focus, or camera: normal focus/only/hide/section/ortho/target/span still behave as before. To preserve visual alignment always use identical explicit camera, frame and AA on beauty and matte.
- RGB 8-bit coverage data, not RGBA; no transparent/labels/caption/multi-view sheet options. PNG values are coverage, not sRGB brightness to gamma-correct. Existing renderer supports one matte in the API photoSheet and tile path with the same frame. Existing PHOTO_MODES enumeration remains stable for existing material-channel/shot workflows; PHOTO_VIEW_MODES adds matte for explicit CLI and macro view. Browser inspector's Part matte uses selected branch in nearby context (or isolated scope when context off), AA2 and opaque RGB canvas.
- Glass and transparent mesh *own* nearest geometric samples. The coverage plate intentionally does not transmit through selected/unselected glass, account for opacity contribution, produce holdout shadows, export EXR/Cryptomatte IDs or retain all depth layers. User may separately hide a transparent layer using existing hide, but this explicitly changes the view. This contract prevents treating opacity as arbitrary fake object coverage.
- Returned metadata matteParts and mattePolicy='nearest-geometric-surface'; one-file plates in JSON plus cameraFrames/renderedParts. Tiled renderer uses zero AO halo, same cached projection, bounded tiles and atomic PNG output.
- User's owner gate unchanged; use current protected CLI only via root's authorization, not any direct alternate command.

## Acceptance evidence
7 focused source tests (tools/model-matte-test.mjs) passed: selection and occlusion; camera/branch; exact 3x higher-res independent single-sample raster matching every fractional AA3 pixel; perspective section regional tile parity; glass geometry ownership; invalid option errors/legacy modes; browser macro no mutations; actual tiled 269x181 6-tile RGB PNG with every decoded sample matching full-frame output. No CLI invocation was required to test these pure source fixtures. 20/20 default PNG bytes + metadata equal exact baseline photoSheet across all ten pre-existing modes, both opaque and transparent; See the accompanying parity-proof JSON. Source syntax checks clean.

## Owner-authorized example
LAGOON original desk organizer, note tray, assembly pull handle; no copied brand/design or functionality. Edit native recipe matte-plate-example.pipe. Select `handle` for handle branch; `note_ochre,note_rose` for paper material grouping. Build/review through authorized current CLI, then use one camera/angle/zoom and exact same size/AA for each plate and beauty, for example:
  view <recipe> --view hero --size 1200x900 --aa 2 --out beauty.png
  view <recipe> --view hero --size 1200x900 --aa 2 --mode matte --matte handle --out handle.png --json
  view <recipe> --view hero --size 1200x900 --aa 2 --mode matte --matte note_ochre,note_rose --out notes.png --json
Actual original LAGOON model exported and rendered: 1200×900 AA2 beauty, handle plate, notes plate, identical camera frames. Both grayscale plates contain only their named nearest geometric surfaces. Inspected contact sheet. 35/35 integrated tests passed, two official builds matched exact output bytes. Browser visual GPU verification remains separate. Example recipe is supplied next to this note.
