# Render a spin from the command line

An agent or creator can reuse the same native renderer as [3D → Export → Turntable](3D-TURNTABLE.md) on any supported local editable n0ise 3D project. You don't need a running web server.

```sh
node tools/spin.mjs "Fern Vault.n03d.zip" --list-views
node tools/spin.mjs "Fern Vault.n03d.zip" --view "Open vault" \
  --format portrait --edge 1920 --seconds 6 --fps 24 --out "Fern Vault portrait.webm"
```

The second command reopens the project, recalls its exact saved camera, chooses 9:16 and writes **1080 × 1920 / 144 frames / 6 seconds**. Omit `--view` to use the project's saved camera. `--format view` preserves viewport framing; `square`, `wide` and `portrait` fit the subject across the full orbit. Run `node tools/spin.mjs --help` for the supported sizes and frame rates.

Use a checkout with its shipped 3D bundle and the repo's dependencies installed. The CLI uses your existing Playwright/Chromium, not a cloud renderer; it doesn't install anything. An existing Playwright installation can be supplied via `PLAYWRIGHT_MODULE`, and an installed Chromium executable via `CHROME`. If a headless machine cannot start WebGL 2 on its GPU, try `--software`. A slower renderer takes longer but doesn't drop orbit angles.

The session is temporary. Only this repo’s local 3D assets and its pinned Three.js installation can load. A scene requiring an external-only plugin, lookup or texture needs those dependencies made available locally first. If the project loader reports skipped/missing objects, the CLI stops instead of exporting a partial scene. Existing output files are never overwritten. The native media is a silent VP8 WebM, not a renamed MP4.
