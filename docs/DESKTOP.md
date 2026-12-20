# Orchard OS

Right-click the wallpaper, a file, a title bar or a shortcut for actions. Drag desktop icons to arrange them. Core uses a local beta prompt on each desktop load. This is a UI gate only. Direct links and project data remain public to anyone who can access them. Run `node tools/orchard-check.mjs` to verify drag, persistence and the prompt.

Press Cmd/Ctrl + K to switch windows, find projects, change wallpaper, toggle dark mode or create a note.

`desktop.html` is the one desktop for n0ise. It is what the room's monitor shows, available from the hub, and it works on its own in any browser (phone first).
Code: `src/desktop/*` (ES modules, bundled by `node tools/build.mjs` to `assets/desktop.js`), `ui/desktop.css`. The window look is ported from the Rotten Orchard demo.

## Modules
| File | Job |
|---|---|
| `apps.js` | The curated app list and the sandbox policy (`needs` -> `sandbox` tokens, `perms` -> `allow`). One place to change what an app may do. |
| `wm.js` | Window manager: z-order, focus, drag, 8-way resize, snap zones, minimise, zoom, close. Transform-only movement, one rAF per pointer burst, no per-frame work while idle. |
| `snap.js` | Pure geometry (snap zones, clamping, resize). Unit tested. |
| `frame.js` | Sandboxed `<iframe>` window content with a loading state, an error state ("Try again", "Open in a new tab"), a 30 s timeout and a same-origin 404 check. Only local relative URLs resolve. |
| `store.js` | Versioned localStorage (`n0ise.desktop`, v1): sanitises everything it reads, debounced saves, tolerates quota and private mode, never overwrites a newer version. |
| `files.js` | Read-only views of what the other apps keep: Core projects and save slots (IndexedDB `n0ise-core`), the node hub's latest creations (`n0ise-hub`), Core game saves (`n0.save.*`), starter templates. It never creates or writes a database. |
| `builtins.js` | Files, Notes, Settings, About (drawn natively, no iframe). |
| `shell.js` | Menu bar, desktop icons, dock, launcher (Ctrl/Cmd + K), menus, dialogs, keyboard routing, room protocol, persistence of the layout. |

## The app set
Make: Studio, Effects, Camera, Lab, 3D, Character, Nodes. Play: Core, After Hours. System: Files, Notes, Settings. Dropped or hidden, and why, is in the PR description.

## Sandbox rules
Every n0ise tool runs in an `<iframe sandbox>`. Default is `allow-scripts allow-pointer-lock`. Extra tokens come only from a declared need, and Settings lists what each app got:
- `storage` -> `allow-same-origin`. First-party pages that keep projects in localStorage/IndexedDB **need** it (a sandboxed origin has no storage and cannot load module scripts from its own site). It is never granted to third-party or user-generated code; there is none in this desktop. A test (`tools/desktop-test.mjs`) fails if `allow-same-origin` appears without a declared storage need.
- `downloads`, `modals`, `popups`, `forms` -> the matching tokens; each is backed by a call in that app's source (export buttons, `confirm()`, `window.open`).
- Never `allow-top-navigation*`. A test enforces it.
- Camera, microphone, fullscreen, clipboard, gamepad and autoplay are delegated per app with `allow`. The room's monitor frame delegates the same set one level up.

## Focus and keys
Each app is its own document, so keys typed in an app never reach the desktop and desktop shortcuts never fire while an app has focus. Desktop shortcuts (when the desktop itself has focus): Ctrl/Cmd+K search, Alt+W close, Alt+M minimise, Alt+Enter zoom, Alt+arrows snap, Alt+[ ] switch window, Esc closes a menu, then returns to the room. Clicking into an app raises its window on the same click (focus is detected, no shield that eats the first click).

## Room protocol (same origin only)
desktop -> room: `n0.desktop.ready`, `n0.desktop.exit`, `n0.desktop.title`. room -> desktop: `n0.desktop.active {active}`, `n0.desktop.open {app, arg}`. The room preloads `desktop.html` when idle, so the monitor opens onto a finished screen, and one click zooms in (no separate power-on stage).

## Checks
`node --test tools/desktop-test.mjs` (store, snap, sandbox policy, wiring) and `node tools/desktop-check.mjs [--shots=dir] [--only=boot,wm,apps,keys,persist,phone,room]` (real Chrome).
