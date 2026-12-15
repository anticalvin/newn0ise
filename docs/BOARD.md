# Board

An infinite, local-first canvas for notes, images, shapes and sketches. `board.html`, code in `src/board/`, styles in `ui/board.css`.
Linear: N0I-48 (v1), N0I-65 (shared document and asset infrastructure), follow-ups N0I-49, N0I-50, N0I-51. No build step: `board.html` loads ES modules directly.

## Decisions

**Renderer (N0I-45, pragmatic call).** Custom Canvas2D plus a small packed R-tree (`rtree.js`, Sort-Tile-Recursive, own code). No dependency was added, so nothing is new in `THIRD_PARTY.md`.
Why: the object set is small and ours (text, shapes, images, ink, groups), the phone budget is tight, and a library would add weight, a licence line and a pinned version to review.
tldraw is not used (licence). Konva and Excalidraw are heavier than the job. perfect-freehand (MIT) and RBush (MIT) are the first things to adopt if our own ink smoothing or index stops being enough; both must be pinned and listed in `THIRD_PARTY.md` first.
Culling uses the index, so drawing cost follows what is on screen. The test suite checks the index against a brute-force scan on 5000 boxes.

**Header entry.** Board takes the slot of the Nodes shortcut (`#nodes-link` on Effects, Lab and 3D) and joins each other page's launcher host (`[data-n-launch]`: Studio, Nodes; `#top` on Character).
One module does it: `ui/board-entry.js`, loaded by `ui/kit.js` after first paint, so pages carry no copy and the eager bundle did not grow. Board is also in the tool switcher, the command palette and the hub (they all read `PAGES` in `kit.js`).
Nodes is not removed: `nodes.html` works as before and is still listed in the switcher, palette and hub, and in the desktop launcher (it only leaves the desktop dock). Studio still sends to it.
Longer term Nodes is the natural "wiring view" of a Board (N0I-50, linked objects). Until then it stays a separate page.
Inside a desktop window the Board button asks the desktop to open the Board app (`n0.app.open` message, same origin, known app ids only, acknowledged with `n0.app.opened`) and falls back to navigating the window.
Phones are launcher-only (`ui/device.js`). Board is a normal launcher app: it is not `desktopOnly`, so it is listed and opens on a phone.

## Document model (`doc.js`)

`{format:'n0board-doc', v:1, name, bg:'dots'|'grid'|'plain', camera:{x,y,z}, order:[ids], objects:{id: object}}`.
Objects: `text`, `rect`, `ellipse`, `line` (optionally an arrow), `image` (by asset hash), `ink` (points `[x,y,pressure]` relative to the box), `group` (logical: `kids`, kids point back with `parent`; transforms apply to the leaves).
Common fields: `x y w h r(rotation) stroke fill sw opacity locked`. Pressure is stored with every ink point already (N0I-49 draws with it).
Edits go through transactions (`begin`/`commit`/`transact`): a gesture is one undo step, history is 200 deep, unchanged transactions leave nothing behind.
`validateDoc` returns a clean copy of untrusted data: number clamps, id pattern, colour pattern, size caps (20000 objects, 20000 ink points a stroke), group cycles broken, unknown types dropped, warnings listed. `migrateDoc` runs the version chain (`MIGRATIONS[n]` upgrades n to n+1; v0 is the pre-release array shape and is covered by a test). A newer version is refused with a message.

## Library (`store.js`, `idb.js`)

Stores in IndexedDB `n0ise-board`: `meta` (boards and nested folders: name, parent, favourite, trashed, thumbnail, searchable text), `docs`, `drafts`, `assets`, `prefs`. The backend is a four-method key-value interface, so tests run on a `MemoryKV`.
- Autosave: every commit writes a draft after 160 ms and the full document, thumbnail and metadata after 900 ms of quiet; `visibilitychange` and `pagehide` write the draft. On open, a draft newer than the saved document wins ("Restored your last unsaved changes").
- Storage full is reported ("Storage full. Export to keep your work"), the last good copy stays, saving retries.
- Images: stored once per SHA-256 (`putAsset`), shared by duplicates, collected when the last board using them is purged. Intake accepts PNG, JPEG, WebP, GIF, AVIF by magic bytes (not by name or declared type, and never SVG), re-encodes anything over 4096 px or 9 MB, limit 24 MB.
- Library: recents, nested folders (a folder cannot move into itself), favourites, search over names and board text, trash with restore, purge and empty trash, rename, duplicate (also folders), move.

## `.n0board` (`archive.js`)

One JSON file: `{format:'n0board', version:1, app, created, folders[], boards[{id,name,folder,doc}], assets:{<sha256>:{mime,size,name?,data:<base64>}}}`.
JSON rather than zip on purpose: nothing to unpack, so no path traversal and no zip bombs, and it is easy to inspect. A zip container (stored images, no base64 overhead) is a candidate for version 2 under N0I-65; `ARCHIVE_MIGRATIONS` is where a v1 reader/upgrader hooks in.
Import is defensive: file cap 160 MB, 500 boards, 1500 images, 24 MB an image, 400 MB of images; image ids must be hex hashes and are checked against the bytes; every image is sniffed (a fake PNG or an SVG is skipped); folder ids are validated and cycles broken; board ids from the file are never trusted (new ids are always made, nothing is overwritten); missing images stay placeholders with a warning. Errors say what is wrong and what to do.
On phones, export uses the share sheet when files can be shared ("Save to Files"), else a download.

## Interaction

Pointer events only. One finger: select, move, handles (rotate sticks at right angles), pen, text, shapes; on empty canvas a touch pans (with a short fling) and a long press starts a marquee; mouse drags a marquee, space or middle button pans. Two fingers always pan and zoom together and cancel whatever the first finger started. Wheel and trackpad: pinch zooms, scroll pans, a mouse wheel zooms. After an Apple Pencil is seen, touch only pans and zooms for 2.5 s (palm rejection). Keys: V H P T R O L, Cmd or Ctrl Z, Shift Z, D, G, Shift G, A, C, V, S, arrows, Delete, 0 fits.
Text is auto-sized (newlines only, no wrapping) so it renders identically on every device.

## Tests

- `node --test tools/board-test.mjs`: index vs brute force, history, grouping, picking, hit testing, validation, migration, archive round trip and rejections (traversal, prototype keys, fake images, bad checksums, oversize), library rules, crash recovery, quota.
- `node --test tools/board-entry-test.mjs`: the shared header entry, desktop dock entry, launcher wiring.
- `node tools/board-e2e.mjs [--shots dir]`: real Chrome at phone size: create, edit, touch drag, pinch, close, reopen, crash recovery, export, import, offline reload.
- Also run: `node tools/build.mjs`, `npm run check:cycles`, `npm run check:projects`, `node --test tools/desktop-test.mjs` (test 11, the room monitor wiring, fails on `main` independently of Board), `node tools/launcher-test.mjs`.

## Not yet (design notes for the follow-ups)

- N0I-49: eraser, snapping and guides, connectors that follow their shapes, inspector, minimap and outline, named nested Spaces and camera bookmarks. The model already has groups, stable ids and per-point pressure; Spaces are expected to be a `space` object type holding a camera rect and children, moved or duplicated with their contents like a group.
- N0I-50: living objects. An `image` object is the static adapter; a `live` object would reference a Studio, Lab, Effects or 3D project by id plus a revision and render a thumbnail from the shared asset registry (`src/handoff.js`, `assetlink`). Missing sources must render a placeholder like a missing image does today.
- N0I-51: palettes, lineage and presentation sit on top of the same ids and groups; the structured AI command adapter should be a small set of transactions (`add`, `set`, `group`, `remove`) over `Board`, which is already DOM-free.
- N0I-65: one shared asset registry and migration runner for Board, Studio and Core saves. Board's asset store and archive code are written to be lifted out unchanged.
- Send to Board: Board receives one picture from `src/handoff.js` under the key `board` when opened as `board.html?from=handoff`. Studio does not send yet (kept out of Studio internals while that code is changing).
