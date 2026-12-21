# n0ise · December build notes

This is a dated delta, not a replacement for the [feature and code map](PRODUCT_STATUS.md). **Public build checked December 21, 2026:** [build marker](https://n0ise.art/version.json) `7f8b6e42ba`. The public Core bundle contains the new export action. The checks below distinguish a verified deployment from a fresh production playthrough.

## 01 / Available now

| Workspace | What exists | What changed in #286 |
| --- | --- | --- |
| Studio & Library | Layers, raster/vector tools, masks/adjustments, editable text, artboards, timeline, graph, project save and exports. Supported Library images and graphs can be linked. | A stale linked save cannot overwrite a newer source. **Save as new** keeps a variant. Verified on the deployed site using two scratch graph instances. |
| Lab, Effects & Camera | p5/parameter playground, procedural vectors, live looks, and sample/camera workflows. Support varies by source and graphics capability. | Lab PNG requests no longer compete with gallery thumbnails; Effects gives clearer capture feedback; Camera can recover to Effects after permission denial. |
| 3D, Sigil & Character | Object/part editing, lighting, shaders, procedural models, material authoring, Sigil drawing and character setup. Graphics-heavy preview requires a compatible browser. | Copy/rename preserves primitive identity in native saves. Exact entry is keyboard-accessible. Character and HUMAN show an error and Retry instead of silently hanging at startup. |
| Board, Hub, Room & Orchard OS | Reference canvas, launcher, interactive Room and windowed desktop-web shell. Browser-local files are separate from exported files. | Styling is scoped to the selected object; Hub handles controller events; Room keeps an exit if WebGL cannot start. |
| Core | Blank/editor, playable templates, sequencer, streamed South Africa and portable project/player paths. **Still beta.** | Repeated project duplication keeps distinct IDs and save slots. The existing crossbar exposes project braking, inheritance and undo; checked in local Chromium on Blank and Cape Town. The routes do **not** yet share a driving controller. |

### Core: saved project to playable HTML

[PR #294](https://github.com/anticalvin/newn0ise/pull/294) adds **Projects → Export saved project as HTML** for saved local projects. The file opens on the project’s selected start scene and lets the player switch scenes from the pause menu. In the release test, a separate Chromium session with networking disabled opened the UI-downloaded HTML on Street, then switched to Shop. The test used a synthetic two-scene project, not a real Cape Town neighborhood.

This exports saved **starting scenes**, not current Play progress. Streamed maps, automatic mission transitions and checkpoint resume are not included. Some optional visuals and audio use a fallback offline. [The separate Core draft (#289)](https://github.com/anticalvin/newn0ise/pull/289) is not part of this release.

## 02 / In review or in development

| Status | Work | Verified / still missing |
| --- | --- | --- |
| **Open PR; not released** | [iPhone Xcode developer preview (#287)](https://github.com/anticalvin/newn0ise/pull/287) | Project and shared scheme supplied. Loads the hosted editors; no Xcode compile, physical iPhone validation, native export or offline bundle yet. |
| **Prototype, not on the public site** | After-dark homepage, Lab Vector canvas, Sigil tray, Studio grouped SVG, and Orchard Files scoped reads | Targeted Chromium and source tests were run on prototypes. Physical-device accessibility, supported SVG transforms and broader export coverage are separate gates. |
| **Prototype, not on the public site** | Cape Town road-height and raised-canopy collision fixes; Room skate reset and push/landing feel | Geometry/simulation evidence, not a real route drive or physical controller test. Directional falls and the rooftop secret are not release features. |
| **Design and implementation in progress** | Last Bout, editable suite handoffs, and Core production benchmarks | The story is outlined; the yacht opening and persistent city routines are not shipped. Robben Island is terrain-only on the documented world baseline. See [World](WORLD.md), [Direct](DIRECT.md) and [Core capabilities](CORE_CAPABILITIES.md). |

## 03 / Release gates

- **Creative workflow:** New project → edit a real design → export PNG and editable SVG where supported → reopen the native source. Failure or raster fallback must be visible, never silent.
- **iPhone:** Repeat creative and 3D flows in Safari and the app on physical phones, portrait and landscape. Test keyboard, VoiceOver, reduced motion, Files/Share, GPU fallback and interruption recovery before calling it ready.
- **Core:** Blank → two scenes → Play and export with matching behavior → save and resume at the same objective. Compare a repeatable streamed route on named hardware, tracking slow frames, memory, and correctness, not average FPS alone.

For contributor commands and file formats start at [Developer entry points](../AGENTS.md). For licenses and asset provenance see [third-party credits](../THIRD_PARTY.md).
