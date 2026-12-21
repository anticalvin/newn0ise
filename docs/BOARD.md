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
Nodes is not removed: `nodes.html` works as before and is still listed in the switcher, palette and hub, and in the desktop launcher. Both Board and Nodes have dock entries. Studio still sends to Nodes.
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

## Board v2

**Immersive.** `board.html` is meant to feel like an app, not a page: `viewport-fit=cover`, no page zoom (`user-scalable=no`), `overscroll-behavior:none` (no pull to refresh or rubber banding), no text selection or long-press callouts outside text fields, every control inside the safe areas. It has its own `board.webmanifest` (`display: standalone`, `fullscreen` preferred, `start_url: board.html`, scope `./`, the n0ise icons), so "Add to Home Screen" opens Board with no browser bar; the iOS standalone meta tags do the same on Safari. The board menu has Full screen (Fullscreen API, hidden where the browser refuses) and Switch tool (the shared tool switcher), so the rest of n0ise stays one tap away. `ui/update.js`, `version.json` and the root manifest are untouched; the service worker is unchanged (Board files cache on first use, offline works).

**Hold to add, hold to act.** A half-second hold on empty canvas opens the Add menu at that point (Text, Sticky, Rectangle, Ellipse, Triangle, Diamond, Line, Arrow, Frame, Image, Draw, Highlight, Paste here, Select several, Unlock all) and whatever you choose lands exactly where you held, with a haptic tick. A hold on an object opens its menu (Unlock or Lock, Edit text, Duplicate, Copy, Group, Order, Open link, Delete). Mouse: right click does the same. Any movement, a second finger or lifting before the timer cancels the hold, so pan, pinch and drag are unchanged.

**Locks cannot trap you.** Locked objects stay selectable and inspectable but do not move; a lock badge sits on every locked root and one tap unlocks it. Unlock is also in the hold menu, in the selection bar (a labelled chip), in the inspector, in the Objects list (a lock toggle per row) and as Unlock all (Add menu, Objects list, board menu, Shift Cmd U). Locking a group locks its members, and every lock change is one undo step.

**Tools.** Text: sans, editorial (serif) or mono, size, regular, medium or bold, italic, alignment, line height, letter spacing, colour, highlight, bullets or numbers, link (http, https, mailto only). Shapes: rectangle, ellipse, triangle, diamond with fill, stroke, width, solid, dashed or dotted, corner radius and opacity. Lines and arrows can curve and, when an end is dropped on a shape, attach to it and follow it. Pen and highlighter (a second tap on the pen tool switches; the highlighter is flat, wide and translucent), smoothed while you draw. Sticky notes (wrapped text, six colours), frames with titles that carry their contents when moved, groups, duplicate, order, copy and paste (also at the held point), multi-select (marquee, shift, or the Select several mode for touch), align and distribute, snapping with guides to neighbours (hold Alt or turn it off in the board menu), undo and redo.

**The demo.** "Try the demo" on the library opens a nine-frame board built in code (`demo.js`) that uses all of it: text styles, shapes, attached connectors, stickies, pen and highlighter strokes, locked items, groups and align, an image, and a gesture guide. It is created once and reopened afterwards, and it is a normal board you can edit, export or delete.

### Compared with Apple Freeform

| | Freeform | n0ise Board |
|---|---|---|
| Connectors | Lines that attach to shapes | Straight or curved arrows that attach, follow when shapes move, and detach cleanly if the target is deleted |
| Locking | Locked items are inert and can be hard to find again | Locked items stay selectable; a badge, a hold menu, the selection bar, the Objects list and Unlock all all undo it; every lock is an undo step |
| Sections | Frame-like boards only on the iPad and Mac apps | Frames carry what is inside them, with titles, anywhere |
| Input parity | Touch and Mac feel different | One pointer-events system: hold to add or act, pinch, pan, fling; the same actions are on keys, right click and menus |
| Where it lives | Apple devices and iCloud | Any browser, installable, offline first, nothing leaves the device until you export |
| Files | Opaque board file | `.n0board`: versioned JSON, images deduplicated by hash, validated on import |
| Automation | None | `Board` is DOM-free: `add`, `set`, `group`, `align`, `reroute`, `transact` are plain functions that tests and scripts call (see `window.n0board` and `src/board/demo.js`) |
| Cost of getting out | Export as PDF | `.n0board` and PNG |

## Tests

- `node --test tools/board-test.mjs`: index vs brute force, history, grouping, picking, hit testing, validation, migration, archive round trip and rejections (traversal, prototype keys, fake images, bad checksums, oversize), library rules, crash recovery, quota.
- `node --test tools/board-entry-test.mjs`: the shared header entry, desktop dock entry, launcher wiring.
- `node tools/board-e2e.mjs [--shots dir]`: real Chrome at phone size: create, edit, touch drag, pinch, close, reopen, crash recovery, export, import, offline reload. Then Board v2 on the demo board at 390 px with touch and at 1280 px with a mouse: immersive shell and manifest, hold on empty canvas places a sticky under the finger, hold on an object, lock badge, locked objects refusing to move, Unlock from the chip, the menu and the Objects list, every text style and shape style through the inspector, connectors following a dragged shape, snapping, align and distribute, group and ungroup, pen and highlighter, copy and paste at a point, undo and redo, export and import keeping the new features, and the demo reopening as the same board.
- Also run: `node tools/build.mjs`, `npm run check:cycles`, `npm run check:projects`, `node --test tools/desktop-test.mjs` (test 11, the room monitor wiring, fails on `main` independently of Board), `node tools/launcher-test.mjs`.

## Not yet (design notes for the follow-ups)

- N0I-49: eraser, minimap, snap to equal spacing, named nested Spaces and camera bookmarks. The model already has groups, stable ids and per-point pressure; Spaces are expected to be a `space` object type holding a camera rect and children, moved or duplicated with their contents like a group.
- N0I-50: living objects. An `image` object is the static adapter; a `live` object would reference a Studio, Lab, Effects or 3D project by id plus a revision and render a thumbnail from the shared asset registry (`src/handoff.js`, `assetlink`). Missing sources must render a placeholder like a missing image does today.
- N0I-51: palettes, lineage and presentation sit on top of the same ids and groups; the structured AI command adapter should be a small set of transactions (`add`, `set`, `group`, `remove`) over `Board`, which is already DOM-free.
- N0I-65: one shared asset registry and migration runner for Board, Studio and Core saves. Board's asset store and archive code are written to be lifted out unchanged.
- Send to Board: Board receives one picture from `src/handoff.js` under the key `board` when opened as `board.html?from=handoff`. Studio does not send yet (kept out of Studio internals while that code is changing).
