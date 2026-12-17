# The .n0world file format

A `.n0world` describes a room, level or small game: objects, prefabs, materials, lights, cameras, rules and looks. The world itself is JSON (schema: [`worlds/n0world.schema.json`](../worlds/n0world.schema.json), prefab and rule catalogues: [`docs/creator-kit/`](creator-kit/README.md)). This page is about the **file**: how that JSON is wrapped so a phone, a computer and other software can do something useful with it.

Reference implementation: [`src/n0world-file.js`](../src/n0world-file.js) (pure JavaScript, runs in browsers and Node). Tests: `node --test tools/n0world-file-test.mjs`.

## Two shapes, both valid

1. **Plain JSON.** The original format: one JSON object, `"format": "n0ise-world"`, `"version": 1`. Easy for an AI to write and for people to diff. Still read everywhere.
2. **Package (what n0ise saves now).** A ZIP archive with the same JSON inside, plus a picture, a manifest and standard exports.

A reader tells them apart by the first two bytes: `PK` is a package, `{` (after an optional BOM and whitespace) is JSON.

## Package layout

```
mimetype                    "application/vnd.n0ise.world+zip" (first entry, stored, no extra field)
manifest.json               what this package is (below)
world.json                  the world document (format "n0ise-world", version 1)
thumbnail.png               up to 256 px, for lists and previews
Thumbnails/thumbnail.png    the same picture, where OpenDocument-style readers look
preview.png                 up to 1280 px picture of the world as it was when saved
export/scene.glb            the scene as binary glTF (optional)
assets/...                  reserved for later versions (kept if present, ignored by version 1)
```

It is a normal ZIP (deflate or stored, UTF-8 names, no ZIP64, no encryption), so renaming the file to `.zip` and opening it works on every OS. This is the same family as `.docx`, `.odt`, `.ora` and `.kra`.

### manifest.json

```json
{
 "format": "n0ise-world-package",
 "container": 1,
 "mimetype": "application/vnd.n0ise.world+zip",
 "app": "n0ise", "appVersion": "", "created": "2026-12-17T21:55:24.000Z",
 "title": "Night station",
 "world": {"file": "world.json", "format": "n0ise-world", "version": 1},
 "stats": {"objects": 77, "rules": 3, "lights": 8, "materials": 30},
 "preview": {"file": "preview.png", "width": 566, "height": 424},
 "thumbnail": {"file": "thumbnail.png", "width": 256, "height": 192},
 "exports": [{"file": "export/scene.glb", "type": "model/gltf-binary", "note": "…"}]
}
```

`container` is the package layout version (now 1). `world.version` is the world document version (now 1). They change independently. Unknown manifest keys must be ignored.

## Reading rules (for third parties)

- Read `world.json`. Everything else is optional. Missing `manifest.json` means an older package (the first `tools/n0world-pack.mjs` wrote just `world.json` and `assets/`, stored without compression).
- Ignore entries whose names start with `/` or contain `..`. Check CRC-32 and sizes. n0ise refuses entries over 48 MB, packages over 64 MB, and entries that expand more than 200 times (decompression bombs).
- `world.json` over 4 MB is not a world (n0ise's own limit is 1 MB of JSON for hand-written worlds).
- A world with a `version` higher than the reader knows must be refused with a clear message, not half-read. n0ise says "This file is version N but this app reads version 1".

## Versioning and migration

- `validateWorld()` in [`src/world-schema.js`](../src/world-schema.js) is the migration adapter. It accepts a missing `format` or `version` (treated as version 1, and says so), repairs what is safe to repair (clamps, defaults, renames), drops what it cannot use **with a reason** and never silently. The report is shown to the person and can be pasted to an AI.
- New world versions add fields; the reader for version N keeps reading versions 1..N. Old fixtures live in [`worlds/fixtures/`](../worlds/fixtures) and run in the test on every change: plain JSON, the old stored ZIP with and without assets, and a file with no version.
- Opening a file never changes it. Saving writes a new file. If a package holds something n0ise does not understand (extra assets), it is preserved on a round trip only by tools that copy them; n0ise version 1 reports them as ignored.

## What opens it where (honest list)

| Where | What happens |
|---|---|
| n0ise 3D and Core | Open the `.n0world` (picker, drop, or the installed app's file handler). |
| `/n0world` viewer page | Shows preview, title, counts and the file list, then opens it in 3D or Core. Works on phones. Nothing is uploaded. |
| Any OS, any ZIP tool | Rename to `.zip`: `preview.png`, `thumbnail.png`, `world.json` and `export/scene.glb` are plain files. |
| Blender, Windows 3D Viewer, game engines | Use **For Blender (.glb)** (the same file is `export/scene.glb`). It has the geometry, materials and lights glTF supports. Rules, prefab parameters and physics are n0ise-only and are not in it. |
| Photoshop, Illustrator, Krita, GIMP | They cannot open a custom format and a 3D world has no 2D layers. Open `preview.png` for a flat picture. Layered files come from n0ise Studio (**Export for Photoshop (.psd)**), not from a world. |
| macOS Quick Look, iOS Files, Android Files, Windows Explorer | Show a generic icon. A native thumbnail for a custom extension needs an OS-level plug-in (a Quick Look generator, a thumbnail provider), which a web app cannot install. The picture is in the file so that such a plug-in, or `unzip -p file.n0world preview.png`, can show it. On phones, **Share** sends the world and its preview picture together so a chat or Messages shows the picture. |

USDZ and OBJ are not written: GLB covers the interchange need today, and a permissive USDZ writer was not worth adding yet.

## MIME type, extension, handlers

- Extension `.n0world`; MIME type `application/vnd.n0ise.world+zip` for packages (plain JSON files are `application/json`).
- Installed web app (`manifest.webmanifest`): `file_handlers` opens `.n0world` at `/n0world`; `share_target` accepts a shared `.n0world` (POST to `n0world-share`, handled by the service worker, which then opens the viewer). File handling and share targets need a Chromium-based browser with the app installed. Safari and Firefox do not support them: use **Choose a file** on `/n0world`, or 3D/Core's Open.

## Writing one

```js
import {packWorld} from './src/n0world-file.js';
const {bytes} = await packWorld({doc, title: doc.scene.name, stats: {objects: 3},
  thumb: {bytes: thumbPng, width: 256, height: 192}, preview: {bytes: previewPng, width: 1280, height: 960}, glb: glbBytes});
```

`node tools/n0world-pack.mjs world.json out.n0world [assetsDir] [--preview=picture.png]` does the same from a terminal. `node tools/n0world-validate.mjs file.n0world` checks plain or packaged files.

Size: world JSON compresses about 5 to 10 times; PNG and GLB entries are stored as given (GLB is deflated when it helps). Duplicated pictures are avoided: only a 256 px thumbnail is stored twice.
