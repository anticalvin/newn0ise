# Optional neutral motion study browser bench

Open **`/neutral-study.html`** directly on a built n0ise checkout (or start a local static server). There is no homepage/navigation or gameplay integration. It is an optional, independent authoring bench for the [versioned neutral prop study API](NEUTRAL_PROP_STUDY.md).

```sh
npm ci
npm run build
python -m http.server 8791
# open http://localhost:8791/neutral-study.html
```

The optional page uses its own local, fully vendored Three/OrbitControls/RoomEnvironment bundle. It does not load the production editor, Core, account SDK, persistence, or CDN resources. Import/export happens through native local file controls. If WebGL 2 is unavailable, the page states that explicitly and can still inspect numeric samples; it does not claim a rendered preview.

## Use

- Choose the original, deliberately stylized **Phone**, **Compact camera**, or **Parcel** fixture. Camera artwork is static; no real recording, device permissions, or targeting. Each uses the same independent articulated sleeve/palm rig with its own versioned prop identity and support marker.
- Play/pause, scrub exact milliseconds, jump between authored keys, select speed and loop. The clock is absolute, not accumulated frames. Playback is paused when the document becomes hidden.
- Orbit or pinch the isolated real preview; use named orthographic hero/front/side/back/top or a fixed grip macro. Frame all returns to the standard fixed field. A grip macro targets the current first support marker and stays fixed while scrubbing. Up to two authored contacts can be visualized together.
- Inspect current marker error and peak over 121 clip samples. A red readout or peak warning indicates an authored support discrepancy, not a hand-fit/collision solve. The colored marker overlay can be hidden to judge the actual mesh.
- At a scrub time, enter prop placement in **mm**, rotation in degrees, and a selected named bone's local rotation. Write key inserts or replaces that exact timestamp using the existing seven-number pose snapshot. Unedited axes and bone positions are retained. Changes commit only when the key is written. Remove any intermediate key; Undo/Redo and Reset (itself undoable) are local to each fixture in this tab. Switching fixture preserves its local document.
- Export editable versioned JSON. Reimport a valid clip for one of the included fixture identities. Unknown schema/asset/rig, malformed data and files over 1 MiB are rejected without replacing the current clip. Export before leaving the page; no autosave or project-library integration is implied.

## Verification

```sh
node --test tools/neutral-study-test.mjs
# Use a locally installed Playwright module and real Chromium/headless shell.
# Specify an actual executable (a system launcher wrapper alone may not work).
PLAYWRIGHT_MODULE=playwright CHROME=/absolute/path/to/chromium \
  node tools/neutral-study-browser.cjs
```

The browser harness serves the built checkout locally, launches Chromium with software WebGL/SwiftShader flags, blocks HTTPS, and verifies all resource requests are local. Optional `N0_STUDY_EVIDENCE=/path/to/directory` saves desktop and phone-sized screenshots. It checks real render counts, changed canvas pixels at different poses and byte-identical reverse-seek canvas capture, named angles and grip frame, playback and touch controls, actual prop and bone edits/undo/redo/removal, exported JSON/reimport, invalid import rejection, all three neutral fixtures, source-clone invariants, and existing local/session-storage sentinel values. The bundled Three dependency is why this page does not depend on a working CDN.

The original phase6 phone CPU fixture adapter still imports the identical browser-shared fixture maker. The original native phone rendered sheet and report were verified byte-for-byte after the refactor. Additional camera and parcel tests use the actual cloned mesh and a fixture-specific front-plane **vertex** audit, not general triangle collision. The neutral illustrations do not claim photorealistic anatomy, IK, live phone behavior, real device recording, project persistence or gameplay. Actual physical-device browser tests remain separate from desktop or touch emulation.
